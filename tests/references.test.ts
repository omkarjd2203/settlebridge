import test from "node:test";
import assert from "node:assert/strict";
import Ajv from "ajv";
import first from "../docs/V2_GROQ_1.json";
import second from "../docs/V2_GROQ_2.json";
import {
  check,
  context,
  referenceContract,
  blockers,
  envelope,
  fallback,
  providerOutput,
} from "../lib/ai";
import { snapshot, sample, reconcile } from "../lib/ledger";
import { POST } from "../app/api/analyze/route";

const input = snapshot.parse(second.input);
const ajv = new Ajv({ allErrors: true });
// Synthetic control, independent of the two immutable live response fixtures.
function example() {
  return providerOutput.parse({
    version: "2.0",
    status: "review candidates",
    facts: [
      {
        id: "F1",
        source: "note",
        excerpt: input.note,
        issue: "reported payment",
        targets: ["H1"],
      },
    ],
    candidates: [
      {
        fact: "F1",
        amountText: "₹2,800",
        friend: "Friend A",
        method: "unknown",
        kind: "reported repayment",
        match: "candidate",
        included: "unknown",
        reason: "explicit reference",
        targets: ["H1"],
      },
    ],
    questions: [
      {
        question: "Did the recipient confirm receiving this payment?",
        facts: ["F1"],
      },
    ],
  });
}

function strictObjects(node: unknown): number {
  if (!node || typeof node !== "object") return 0;
  if ("type" in node && node.type === "object") {
    assert.ok(
      "properties" in node &&
        node.properties &&
        typeof node.properties === "object",
    );
    assert.ok(
      "additionalProperties" in node && node.additionalProperties === false,
    );
    assert.ok("required" in node && Array.isArray(node.required));
    assert.deepEqual(
      [...node.required].sort(),
      Object.keys(node.properties).sort(),
    );
  }
  return (
    Number("type" in node && node.type === "object") +
    Object.values(node).reduce<number>((n, v) => n + strictObjects(v), 0)
  );
}

for (let n = 1; n <= 10; n++)
  test("strict snapshot contract with " + n + " balances", () => {
    const rows = Array.from({ length: n }, (_, i) => ({
      ...sample[0],
      id: "O" + (i + 1),
      friend: "Friend " + String.fromCharCode(65 + i),
    }));
    const v = snapshot.parse({
      ...input,
      rows,
      note: "I sent Friend A ₹2,800 for O1.",
    });
    const { schema, response } = referenceContract(v);
    assert.equal(schema.type, "object");
    assert.equal(strictObjects(schema), 4);
    assert.ok(ajv.validateSchema(schema));
    const validate = ajv.compile(schema);
    const raw = example();
    raw.facts[0].excerpt = v.note;
    raw.facts[0].targets = ["O1"];
    raw.candidates[0].targets = ["O1"];
    assert.ok(validate(raw));
    assert.equal(check(response.parse(raw), v).candidates[0].id, "P1");
    // Every supplied item is structurally representable, with no stale H1.
    for (const r of rows) {
      raw.facts[0].targets = [r.id];
      raw.candidates[0].targets = [r.id];
      raw.candidates[0].friend = r.friend;
      assert.ok(validate(raw) && response.safeParse(raw).success);
    }
    assert.equal(validate(example()), false);
    raw.candidates[0].friend = "Friend Z";
    assert.equal(validate(raw), false);
    assert.equal(response.safeParse(raw).success, false);
    raw.candidates[0].friend = null;
    raw.facts[0].targets = [];
    raw.candidates[0].targets = [];
    raw.candidates[0].match = "unmatched";
    assert.ok(validate(raw));
    assert.ok(response.safeParse(raw).success);
  });
test("both genuine outputs fail without repair in current wire and local schemas", () => {
  for (const capture of [first, second]) {
    const v = snapshot.parse(capture.input),
      raw = capture.structuredOutput;
    const before = JSON.stringify(raw);
    const { schema, response } = referenceContract(v);
    assert.equal(ajv.compile(schema)(raw), false);
    assert.equal(response.safeParse(raw).success, false);
    assert.equal(JSON.stringify(raw), before);
    assert.equal(reconcile(v.rows, v.events).total, 450000);
  }
});
test("aliases, unknown IDs and wrong namespaces cannot mix into valid lists", () => {
  const { schema, response } = referenceContract(input),
    validate = ajv.compile(schema);
  for (const id of ["Friend A", "Friend Z", "Z9", "F1", "note", "Q1", "P1"]) {
    for (const field of ["facts", "candidates"] as const) {
      const raw = example();
      raw[field][0].targets.push(id);
      assert.equal(validate(raw), false);
      assert.equal(response.safeParse(raw).success, false);
      const legacy = {
        ...raw,
        candidates: [{ ...raw.candidates[0], id: "P1" }],
      };
      assert.equal(response.safeParse(legacy).success, false);
    }
  }
  for (const friend of ["H1", "Friend B", "unknown", "friend a"]) {
    const raw = example();
    raw.candidates[0].friend = friend;
    assert.equal(validate(raw), false);
    assert.equal(response.safeParse(raw).success, false);
  }
});
test("an ambiguous report needs neither a target nor a recipient", () => {
  const v = { ...input, note: "I might have given someone cash." };
  const raw = example();
  raw.facts[0] = {
    ...raw.facts[0],
    excerpt: v.note,
    targets: [],
    issue: "allocation unclear",
  };
  Object.assign(raw.candidates[0], {
    amountText: null,
    friend: null,
    targets: [],
    kind: "unclear",
    match: "ambiguous",
    reason: "insufficient context",
  });
  raw.questions = [];
  const { schema, response } = referenceContract(v);
  assert.ok(ajv.compile(schema)(raw));
  const a = check(response.parse(raw), v);
  assert.equal(a.status, "abstain");
  assert.deepEqual(blockers(a)[0].targets, []);
  assert.equal(a.candidates[0].friend, null);
  const empty = { ...raw, facts: [], candidates: [], status: "abstain" };
  assert.ok(ajv.compile(schema)(empty));
  assert.equal(check(response.parse(empty), v).status, "abstain");
});
test("allowed references do not establish payment direction, target, meaning or amount", () => {
  const v = { ...input, rows: [...sample, { ...sample[0], id: "H2" }] };
  const { schema, response } = referenceContract(v);
  const validate = ajv.compile(schema);
  for (const [id, friend] of [
    ["H1", "Friend B"],
    ["T1", "Friend A"],
    ["H2", "Friend A"],
  ]) {
    const raw = example();
    raw.facts[0].targets = [id];
    raw.candidates[0].targets = [id];
    raw.candidates[0].friend = friend;
    assert.ok(validate(raw));
    assert.throws(() => check(response.parse(raw), v));
  }
  const raw = example();
  assert.throws(() =>
    check(response.parse(raw), {
      ...v,
      role: "I am reviewing money owed to me",
    }),
  );
  raw.candidates[0].amountText = "₹2,801";
  assert.throws(() => check(response.parse(raw), v));
  const negated = "I never sent Friend A ₹2,800 for H1.";
  raw.facts[0].excerpt = negated;
  raw.candidates[0].amountText = "₹2,800";
  assert.throws(() => check(response.parse(raw), { ...v, note: negated }));
});
test("shared aliases permit multiple cited obligations, without defaulting to an equal amount", () => {
  const v = {
    ...input,
    rows: sample,
    note: "I sent Friend B ₹2,800 for T1 and D1.",
  };
  const raw = example();
  raw.facts[0].excerpt = v.note;
  raw.facts[0].targets = ["T1", "D1"];
  raw.candidates[0].targets = ["T1", "D1"];
  raw.candidates[0].friend = "Friend B";
  const { schema, response } = referenceContract(v);
  assert.ok(ajv.compile(schema)(raw));
  assert.deepEqual(check(response.parse(raw), v).candidates[0].targets, [
    "T1",
    "D1",
  ]);
  raw.candidates[0].targets = ["T1"];
  assert.throws(() => check(response.parse(raw), v));
});
test("fact definitions, source keys and links are separate from row IDs and aliases", () => {
  const { schema, response } = referenceContract(input);
  const validate = ajv.compile(schema);
  for (const ref of ["H1", "Friend A", "F13", "P1", "Q1"]) {
    for (const field of ["id", "fact", "facts", "source"]) {
      const raw = example();
      if (field === "id") raw.facts[0].id = ref;
      if (field === "fact") raw.candidates[0].fact = ref;
      if (field === "facts") raw.questions[0].facts = [ref];
      if (field === "source") raw.facts[0].source = ref;
      assert.equal(validate(raw), false);
      assert.equal(response.safeParse(raw).success, false);
    }
  }
  const missing = example();
  missing.candidates[0].fact = "F12";
  assert.ok(validate(missing));
  assert.throws(() => check(response.parse(missing), input));
  for (const refs of [["F2"], ["F1", "F1"]]) {
    const raw = example();
    raw.questions[0].facts = refs;
    assert.throws(() => check(response.parse(raw), input));
  }
});
test("answer and recorded-note scopes remain distinct for overlapping Q1 keys", () => {
  const rows = [sample[0], { ...sample[1], id: "Q1", recorded: "Recorded Q1" }];
  const v = snapshot.parse({
    ...input,
    rows,
    answers: [
      {
        id: "Q1",
        question: "Which expense?",
        targets: ["H1"],
        answer: input.note,
      },
    ],
  });
  assert.equal(context(v).sources["record:Q1"], "Recorded Q1");
  assert.equal(context(v).sources.Q1, input.note);
  const raw = example();
  raw.facts[0].source = "Q1";
  const { schema, response } = referenceContract(v);
  assert.ok(ajv.compile(schema)(raw));
  assert.equal(check(response.parse(raw), v).candidates[0].match, "candidate");
  raw.facts[0].source = "record:Q1";
  assert.throws(() => check(response.parse(raw), v));
  raw.facts[0].source = "Q1";
  assert.throws(() =>
    check(response.parse(raw), {
      ...v,
      answers: [{ ...v.answers[0], targets: ["Q1"] }],
    }),
  );
  assert.ok(
    fallback(v).facts.some(
      (f) => f.source === "record:Q1" && f.targets[0] === "Q1",
    ),
  );
});
test("provider cannot author blockers, corrections or ledger events", () => {
  const { schema, response } = referenceContract(input);
  const validate = ajv.compile(schema);
  for (const field of [
    "blockers",
    "corrections",
    "inclusionCorrections",
    "events",
    "paid",
  ]) {
    const raw = { ...example(), [field]: [{ id: "H1", amount: 450000 }] };
    assert.equal(validate(raw), false);
    assert.equal(response.safeParse(raw).success, false);
  }
  const a = check(response.parse(example()), input);
  const result = {
    ...second.route,
    mode: "live_ai",
    reason: "validated",
    analysis: a,
    blockers: blockers(a),
  };
  assert.ok(envelope.safeParse(result).success);
  assert.ok(
    !envelope.safeParse({
      ...result,
      blockers: [{ ...result.blockers[0], targets: ["Friend A"] }],
    }).success,
  );
  const correction = {
    candidate: "P1",
    from: "reported excluded",
    to: "unknown",
  };
  for (const changes of [
    [{ ...correction, candidate: "P2" }],
    [correction, correction],
  ]) {
    assert.ok(
      !envelope.safeParse({
        ...result,
        reason: "validated_with_corrections",
        inclusionCorrections: changes,
      }).success,
    );
  }
  assert.ok(
    !snapshot.safeParse({
      ...input,
      corrections: [
        {
          id: "Z9",
          reason: "Agreed exclusion",
          amount: 1,
          agreed: true,
          excluded: true,
        },
      ],
    }).success,
  );
});
test("route sends scoped strict schema, no retries or live success for either capture", async () => {
  const prev = global.fetch,
    now = Date.now;
  let t = now(),
    calls = 0;
  try {
    process.env.GROQ_API_KEY = "offline-double";
    process.env.GROQ_MODEL = second.model;
    process.env.AI_LIVE_ENABLED = "true";
    Date.now = () => t;
    for (const raw of [
      first.structuredOutput,
      second.structuredOutput,
      example(),
    ]) {
      t += 11000;
      const valid =
        raw !== first.structuredOutput && raw !== second.structuredOutput;
      global.fetch = async (_, opts) => {
        calls++;
        const request = JSON.parse(String(opts?.body));
        assert.equal(request.model, second.model);
        assert.equal(request.response_format.json_schema.strict, true);
        assert.equal(
          ajv.compile(request.response_format.json_schema.schema)(raw),
          valid,
        );
        return Response.json({
          choices: [
            {
              finish_reason: "stop",
              message: { content: JSON.stringify(raw) },
            },
          ],
        });
      };
      const res = await POST(
        new Request("http://localhost/api/analyze", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input),
        }),
      );
      const data = envelope.parse(await res.json());
      assert.equal(res.status, valid ? 200 : 422);
      assert.equal(data.mode, valid ? "live_ai" : "deterministic_fallback");
      assert.equal(data.reason, valid ? "validated" : "schema");
      if (!valid) assert.deepEqual(data.analysis?.candidates, []);
    }
    assert.equal(calls, 3);
  } finally {
    global.fetch = prev;
    Date.now = now;
    delete process.env.GROQ_API_KEY;
    delete process.env.AI_LIVE_ENABLED;
    delete process.env.GROQ_MODEL;
  }
});
