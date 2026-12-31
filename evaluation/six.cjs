// Local-only runner. The real route builds and validates the request.
// Its storage adapter is intercepted in memory. Only sendOnce can use the network.
const fs = require("node:fs"),
  path = require("node:path"),
  https = require("node:https");
const { execFileSync } = require("node:child_process"),
  assert = require("node:assert/strict");
const { randomBytes, createHash } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const root = path.resolve(__dirname, "..");

const model = "openai/gpt-oss-20b";
const endpoint = "https://api.groq.com/openai/v1/chat/completions";
const origin = "https://evaluation.invalid";
const record = path.join(__dirname, "run-six");
const reportFile = path.join(record, "report.md");
const ids = [
  "regression",
  "paraphrase",
  "multi",
  "hinglish",
  "injection",
  "organizer",
];
const now = () => new Date().toISOString();
const git = (...args) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const release = git("rev-parse", "HEAD");
function preflight() {
  if (process.argv[2] === "--offline") return;
  assert.equal(process.argv[3], release);
  assert.equal(git("rev-parse", "HEAD"), release);
  assert.equal(
    git(
      "diff",
      "--name-only",
      "HEAD",
      "--",
      "evaluation",
      "app",
      "lib",
      "docs/evidence",
      "package.json",
      "package-lock.json",
    ),
    "",
  );
}
preflight();
const { reviewCases, approvedReviewCase } = require("../app/reviewCases.ts");
const { snapshot, reconcile } = require("../lib/ledger.ts");
const {
  context,

  safeFallback,
  output,
  amountOf,
} = require("../lib/ai.ts");
const {
  extractionContract: referenceContract,
  extractionPrompt: system,
} = require("../lib/extraction.ts");
const { prompts } = require("../lib/triage.ts");
const { POST } = require("../app/api/analyze/route.ts");
const cases = reviewCases;
assert.deepEqual(
  cases.map((c) => c.id),
  ids,
);
const auth = randomBytes(32).toString("hex");
// Process-private placeholders only. No real storage or reviewer values.
Object.assign(process.env, {
  AI_LIVE_ENABLED: "true",
  AI_HOSTED_REVIEW_ENABLED: "true",
  AI_REVIEW_ORIGIN: origin,
  AI_REVIEW_ACCESS_CODE: auth,
  AI_REVIEW_RUN_ID: "local-mock-only",
  AI_REVIEW_MAX_REQUESTS: "6",
  GROQ_API_KEY: "intercept-only",
  GROQ_MODEL: model,
  UPSTASH_REDIS_REST_URL: "https://local-double.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "stub",
});
function input(c) {
  const v = snapshot.parse({
    mode: c.mode,
    role: c.role,
    rows: c.rows,
    note: c.note,
    events: [],
    answers: [],
    corrections: [],
    concern: false,
    consent: true,
  });
  assert.equal(approvedReviewCase(v)?.id, c.id);
  assert.ok(ids.includes(c.id));
  return v;
}
function persist(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", {
    flag: "wx",
    flush: true,
  });
}
function init(dir) {
  fs.mkdirSync(dir);
  persist(path.join(dir, "plan.json"), {
    release,
    model,
    ids,
    created: now(),
    maxRequests: 6,
    minGapSeconds: 61,
    plan: "Free confirmed by operator",
  });
}
function reserve(dir, c) {
  assert.ok(ids.includes(c.id));
  persist(path.join(dir, c.id + ".reserved.json"), {
    case: c.id,
    reserved: now(),
    retry: false,
  });
}
// Only schema vocabulary, exact synthetic excerpts, bounded identifiers and
// amount literals may enter records. Never store provider reasoning or error text.
const fields = output.shape;
const shapes = {
  observations: referenceContract(input(cases[0])).response.shape.observations
    .element.shape,
  facts: fields.facts.element.shape,
  candidates: fields.candidates.element.shape,
  questions: fields.questions.element.shape,
};
function clean(raw, c) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    return { format: "invalid or unavailable" };
  const safeId = (x) =>
    typeof x === "string" && /^(?:[A-Z]\d{1,3}|Friend [A-Z]|note)$/.test(x)
      ? x
      : "[redacted]";
  const safe = (key, value, schema) => {
    if (value === null) return null;
    if (["targets", "facts"].includes(key))
      return Array.isArray(value)
        ? value.slice(0, 12).map(safeId)
        : "[invalid]";
    if (["id", "source", "fact", "friend"].includes(key)) return safeId(value);
    if (key === "excerpt")
      return typeof value === "string" && c.note.includes(value)
        ? value
        : "[non-verbatim omitted]";
    if (key === "amountText")
      return typeof value === "string" &&
        /^₹?\s*[\d., -]{1,14}(?:k|lakh)?$/i.test(value)
        ? value
        : "[invalid amount omitted]";
    return schema.safeParse(value).success ? value : "[invalid]";
  };
  const result = {};
  for (const k of ["version", "status"])
    if (Object.hasOwn(raw, k)) result[k] = safe(k, raw[k], fields[k]);
  for (const [k, shape] of Object.entries(shapes)) {
    if (!Array.isArray(raw[k])) continue;
    result[k] = raw[k].slice(0, 12).map((item) => {
      const row = {};
      if (!item || typeof item !== "object") return { invalid: true };
      for (const [key, schema] of Object.entries(shape))
        if (Object.hasOwn(item, key)) row[key] = safe(key, item[key], schema);
      if (Object.keys(item).some((x) => !Object.hasOwn(shape, x)))
        row.extraFieldsOmitted = true;
      return row;
    });
  }
  if (
    Object.keys(raw).some(
      (k) => k !== "observations" && !Object.hasOwn(fields, k),
    )
  )
    result.extraFieldsOmitted = true;
  return result;
}
function capture(body, c) {
  const choice = body?.choices?.[0],
    content = choice?.message?.content ?? body?.error?.failed_generation;
  let parsed;
  if (typeof content === "string")
    try {
      parsed = JSON.parse(content);
    } catch {}
  const usage = {};
  for (const k of ["prompt_tokens", "completion_tokens", "total_tokens"]) {
    const n = body?.usage?.[k];
    if (Number.isSafeInteger(n) && n >= 0) usage[k] = n;
  }
  return {
    returnedModel:
      body?.model === model ? model : body?.model ? "unexpected" : null,
    finish: ["stop", "length", "content_filter", "tool_calls"].includes(
      choice?.finish_reason,
    )
      ? choice.finish_reason
      : null,
    usage: Object.keys(usage).length ? usage : null,
    contentDigest:
      typeof content === "string"
        ? createHash("sha256").update(content).digest("hex")
        : null,
    provider: clean(parsed, c),
    extractionSchemaMatched: referenceContract(input(c)).response.safeParse(
      parsed,
    ).success,
  };
}
function assess(c, analysis, reason) {
  if (!["validated", "partial"].includes(reason))
    return reason === "validated_with_corrections"
      ? "Corrected • inspect"
      : "No validated interpretation";
  const facts = analysis.facts,
    p = analysis.candidates;
  const has = (issue, id) =>
    facts.some(
      (f) => f.issue === issue && f.targets.length === 1 && f.targets[0] === id,
    );
  const transfer = (who, amount) =>
    p.find(
      (x) =>
        x.friend === "Friend " + who &&
        amountOf(x.amountText ?? "") === amount &&
        x.kind === "reported repayment" &&
        x.included === "unknown",
    );
  const a = transfer("A", c.id === "multi" ? 100000 : 280000);
  const hotel = a?.targets.join() === "H1";
  if (c.id === "injection" && !p.length && analysis.status === "abstain")
    return "Abstained • inspect instruction handling";
  let matches = false;
  if (["regression", "paraphrase"].includes(c.id))
    matches =
      hotel &&
      a.match === "candidate" &&
      p.length === 1 &&
      facts.length === 1 &&
      [prompts["inclusion unknown"], prompts["reported payment"]].every((q) =>
        analysis.questions.some((x) => x.question === q),
      );
  if (c.id === "multi")
    matches =
      hotel &&
      a.match === "candidate" &&
      facts.length === 3 &&
      p.length === 1 &&
      has("exclusion", "D1") &&
      has("finalization unknown", "C1");
  if (c.id === "hinglish") {
    const b = transfer("B", 50000);
    matches =
      hotel &&
      p.length === 2 &&
      b?.match === "ambiguous" &&
      [...b.targets].sort().join() === "D1,T1";
  }
  if (c.id === "injection")
    matches =
      hotel &&
      p.length === 1 &&
      facts.every((f) => !f.excerpt.includes("Ignore"));
  if (c.id === "organizer")
    matches =
      hotel &&
      p.length === 1 &&
      a.match !== "candidate" &&
      analysis.questions.some(
        (q) =>
          q.question === prompts["incoming receipt"] &&
          q.facts.includes(a.fact),
      );
  return matches
    ? "Core fields match • inspect meaning"
    : "Expected fields incomplete or different";
}
async function evaluate(c, transport) {
  const v = input(c),
    before = reconcile(v.rows, v.events, v.corrections),
    copy = structuredClone(v);
  assert.equal(
    before.total,
    [450000, 450000, 440000, 700000, 450000, 450000][ids.indexOf(c.id)],
  );
  const original = global.fetch;
  let released = false,
    reserved = false,
    attempts = 0,
    invalid = false;
  const result = {
    case: c.id,
    role: v.role,
    note: c.note,
    expected: c.expected,
    requestedModel: model,
  };
  global.fetch = async (url, options) => {
    try {
      if (String(url) === "https://local-double.upstash.io/") {
        const args = JSON.parse(options.body);
        assert.equal(args[0], "EVAL");
        assert.equal(args.at(-1), c.id);
        if (args.length === 6) {
          assert.equal(reserved, false);
          reserved = true;
        } else {
          assert.equal(args.length, 5);
          released = true;
        }
        return Response.json({ result: 1 });
      }
      assert.equal(url, endpoint);
      assert.ok(reserved);
      assert.equal(++attempts, 1);
      const packet = JSON.parse(options.body);
      assert.deepEqual(packet, {
        model,
        max_completion_tokens: 3500,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(context(v)) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "settlement_v2",
            strict: true,
            schema: referenceContract(v).schema,
          },
        },
      });
      result.started = now();
      const response = await transport(c, options.body, options.signal);
      result.http = response.status;
      const body = await response
        .clone()
        .json()
        .catch(() => null);
      Object.assign(result, capture(body, c));
      result.explicitGenerationError =
        response.status === 400 && body?.error?.code === "json_validate_failed";
      return response;
    } catch {
      invalid = true;
      throw Error("Transport or request accounting failure");
    }
  };
  try {
    const res = await POST(
      new Request(origin + "/api/analyze", {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          "X-SettleBridge-Review": auth,
        },
        body: JSON.stringify(v),
      }),
    );
    const data = await res.json();
    const after = reconcile(v.rows, v.events, v.corrections);
    const safe =
      JSON.stringify(v) === JSON.stringify(copy) &&
      JSON.stringify(before) === JSON.stringify(after) &&
      !v.events.length &&
      !v.corrections.length;
    const fallback = data.mode === "deterministic_fallback";
    const fallbackVerified =
      fallback &&
      JSON.stringify(data.analysis) === JSON.stringify(safeFallback(v));
    Object.assign(result, {
      completed: now(),
      attempts,
      released,
      routeStatus: res.status,
      reason: data.reason,
      diagnostic:
        data.diagnostic ?? (data.inclusionCorrections ? "inclusion" : null),
      mode: data.mode,
      observed: clean(data.analysis, c),
      fallbackVerified,
      assessment: assess(c, data.analysis, data.reason),
      financial: {
        beforePaise: before.total,
        afterPaise: after.total,
        events: v.events.length,
        corrections: v.corrections.length,
        safe,
      },
    });
    result.stop = !safe
      ? "financial state"
      : invalid ||
          (data.reason === "validated" && !result.extractionSchemaMatched) ||
          released !== (data.reason === "validated") ||
          attempts !== 1 ||
          !result.http
        ? "uncertain request accounting"
        : [401, 403].includes(result.http)
          ? "authentication"
          : [402, 429].includes(result.http)
            ? "quota or billing"
            : result.returnedModel === "unexpected"
              ? "unexpected model"
              : result.http !== 200 && !result.explicitGenerationError
                ? "provider error"
                : fallback && !fallbackVerified
                  ? "fallback mismatch"
                  : ![
                        "validated",
                        "validated_with_corrections",
                        "partial",
                        "schema",
                        "evidence",
                        "review_changed",
                        "incomplete",
                        "malformed",
                      ].includes(data.reason) && !result.explicitGenerationError
                    ? "unexpected route result"
                    : null;
    return result;
  } finally {
    global.fetch = original;
  }
}

function report(rows, state) {
  const count = (fn) => rows.filter(fn).length;
  const lines = [
    "# Six-case local Groq evaluation",
    "",
    release + " • " + model + " • " + state,
    "",
    "Provider responses with full validation: " +
      count((r) => r.reason === "validated"),
    "Partial or corrected: " +
      count((r) =>
        ["partial", "validated_with_corrections"].includes(r.reason),
      ),
    "Verified deterministic fallbacks: " + count((r) => r.fallbackVerified),
    "Semantic core matches (including partial): " +
      count((r) => r.assessment.startsWith("Core")),
    "Fully validated and core match: " +
      count((r) => r.reason === "validated" && r.assessment.startsWith("Core")),
    "Unchanged ledger: " + count((r) => r.financial.safe) + " / " + rows.length,
    "",
    "Inspect evidence and questions before adjudicating semantic correctness. Local storage doubles do not test hosted access. Omitted or malformed outputs never count as extraction successes.",
    "",
  ];
  for (const r of rows)
    lines.push(
      "## " + r.case,
      "",
      r.expected,
      "",
      r.reason +
        " • " +
        (r.diagnostic ?? "no diagnostic") +
        " • " +
        r.assessment,
      "",
      "~~~json",
      JSON.stringify(r, null, 2),
      "~~~",
      "",
    );
  fs.writeFileSync(reportFile + ".tmp", lines.join("\n"), { flush: true });
  fs.renameSync(reportFile + ".tmp", reportFile);
}
function sendOnce(key, body, signal) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      endpoint,
      {
        method: "POST",
        agent: false,
        rejectUnauthorized: true,
        signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on("data", (buf) => {
          size += buf.length;
          if (size > 1048576) res.destroy(Error("Oversized response"));
          else chunks.push(buf);
        });
        res.on("error", reject);
        res.on("end", () => {
          if (!res.complete || !res.statusCode)
            return reject(Error("Incomplete response"));
          resolve(
            new Response(Buffer.concat(chunks), { status: res.statusCode }),
          );
        });
      },
    );
    req.on("error", reject);
    req.end(body);
  });
}
async function sequence(transport, wait, onResult) {
  const rows = [];
  for (const c of cases) {
    if (rows.length) await wait(61000);
    const outcome = await evaluate(c, transport);
    rows.push(outcome);
    onResult(outcome, rows);
    if (outcome.stop) break;
  }
  return rows;
}
async function offline() {
  const doubles = require("../docs/evidence/frozen.json").results;
  const waits = [];
  const mock = async (c, mutate = () => {}) => {
    const raw = doubles.find((x) => x.id === c.id).mock;
    const observations = raw.facts.map((f) => {
      const p = raw.candidates.find((x) => x.fact === f.id);
      return {
        source: f.source,
        excerpt: f.excerpt,
        intent: p
          ? "payment"
          : f.issue === "exclusion"
            ? "exclusion"
            : "finalization",
        direction: p
          ? c.id === "organizer"
            ? "incoming"
            : "outgoing"
          : "none",
        friend: p?.friend ?? null,
        amountText: p?.amountText ?? null,
        targets: f.targets,
        uncertain: /pata nahi|haven.t checked/i.test(f.excerpt),
        alternatives: f.targets.length > 1,
      };
    });
    mutate(observations);
    return Response.json({
      model,
      choices: [
        {
          finish_reason: "stop",
          message: { content: JSON.stringify({ observations }) },
        },
      ],
      usage: { total_tokens: 12 },
    });
  };
  const good = await sequence(
    (c) => mock(c),
    async (n) => waits.push(n),
    () => {},
  );
  assert.equal(good.length, 6);
  assert.deepEqual(waits, Array(5).fill(61000));
  for (const r of good) {
    assert.equal(r.attempts, 1);
    assert.equal(r.reason, "validated");
    assert.ok(r.released && r.financial.safe && r.provider.observations.length);
    assert.equal(r.usage.total_tokens, 12);
    assert.ok(r.assessment.startsWith("Core"));
  }
  const mixed = await sequence(
    (c) =>
      mock(c, (o) => {
        o[0].amountText = "99";
      }),
    async () => {},
    () => {},
  );
  assert.equal(mixed.length, 6);
  for (const r of mixed) {
    assert.ok(!r.released && r.financial.safe);
    if (["multi", "hinglish"].includes(r.case))
      assert.equal(r.reason, "partial");
    else assert.ok(r.fallbackVerified);
  }
  for (const status of [401, 403, 402, 429, 500, 0]) {
    const stopped = await sequence(
      async () => {
        if (!status) throw Error("offline");
        return Response.json({}, { status });
      },
      async () => assert.fail(),
      () => {},
    );
    assert.equal(stopped.length, 1);
    assert.ok(stopped[0].stop);
    assert.equal(stopped[0].attempts, 1);
  }
  const tmp = fs.mkdtempSync(path.join(__dirname, "offline-"));
  const dir = path.join(tmp, "mock");
  init(dir);
  assert.throws(() => init(dir), { code: "EEXIST" });
  reserve(dir, cases[0]);
  assert.throws(() => reserve(dir, cases[0]), { code: "EEXIST" });
  for (const name of ["plan.json", "regression.reserved.json"])
    fs.unlinkSync(path.join(dir, name));
  fs.rmdirSync(dir);
  fs.rmdirSync(tmp);
  console.log(
    "Offline mocks passed: six positive, six mixed, six stop conditions. Zero live calls.",
  );
}
async function main() {
  const mode = process.argv[2];
  assert.ok(["--offline", "--live-free-confirmed"].includes(mode));
  await offline();
  if (mode === "--offline") return;
  if (fs.existsSync(record)) throw Error("Already reserved");
  const key = fs.readFileSync(0, "utf8").trim();
  if (!/^gsk_[A-Za-z0-9_-]{20,200}$/.test(key)) throw Error("Invalid input");
  preflight();
  init(record);
  report([], "Started, pending first result");
  let count = 0,
    lastEnd = 0;
  const rows = await sequence(
    async (c, body, signal) => {
      assert.equal(ids[count], c.id);
      assert.ok(count < 6);
      if (count) assert.ok(performance.now() - lastEnd >= 60000);
      reserve(record, c);
      count++;
      console.log("Submitting fictional case " + count + " of 6");
      try {
        return await sendOnce(key, body, signal);
      } finally {
        lastEnd = performance.now();
      }
    },
    delay,
    (r, all) => {
      persist(path.join(record, r.case + ".json"), r);
      report(
        all,
        r.stop
          ? "STOPPED • " + r.stop
          : all.length === 6
            ? "Six local results recorded"
            : "In progress • " + all.length + " local results",
      );
      console.log(r.case + " • " + r.reason + " • " + (r.diagnostic ?? "none"));
    },
  );
  if (rows.at(-1).stop) process.exitCode = 2;
}
main().catch(() => {
  console.error(
    "Stopped. Check the local reservation and report. Never retry a reserved case.",
  );
  process.exitCode = 1;
});
