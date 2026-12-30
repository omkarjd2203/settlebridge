import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import captured from "../docs/V2_GROQ_1.json";
import {
  amountOf,
  blockers,
  check,
  envelope,
  inclusionChanges,
  output,
  providerOutput,
  providerResponse,
  system,
  type Analysis,
} from "../lib/ai";
import { snapshot, reconcile, sample } from "../lib/ledger";
import { prompts } from "../lib/triage";
import { POST } from "../app/api/analyze/route";

const v = snapshot.parse(captured.input);
const original = output.parse(captured.structuredOutput);
const exact = "₹2,800";
function fixture(note = v.note) {
  const a = structuredClone(original);
  a.facts[0].excerpt = note;
  Object.assign(a.candidates[0], {
    id: "P1",
    amountText: exact,
    included: "unknown",
  });
  return a;
}
function wire(a: Analysis) {
  return {
    ...a,
    candidates: a.candidates.map((c) => {
      const copy: Partial<typeof c> = { ...c };
      delete copy.id;
      return copy;
    }),
  };
}
test("original Groq failure remains rejected, with no change to H1", () => {
  const before = structuredClone(v);
  assert.equal(original.candidates[0].id, "C1");
  assert.throws(() => check(captured.structuredOutput, v));
  assert.equal(
    providerResponse.safeParse(captured.structuredOutput).success,
    false,
  );
  assert.throws(() => check(providerResponse.parse(wire(original)), v));
  assert.deepEqual(v, before);
  assert.equal(reconcile(v.rows, v.events).total, captured.remainingPaise);
});
test("strict Groq schema omits candidate IDs and keeps closed required objects", () => {
  const schema = z.toJSONSchema(providerOutput, { target: "draft-7" });
  const candidates = schema.properties!.candidates;
  assert.ok(typeof candidates === "object");
  const item = candidates.items;
  assert.ok(item && typeof item === "object" && !Array.isArray(item));
  assert.ok(!Object.hasOwn(item.properties!, "id"));
  assert.equal(item.additionalProperties, false);
  assert.deepEqual(
    item.required?.slice().sort(),
    Object.keys(item.properties!).sort(),
  );
  assert.match(system, /₹2,800/);
  assert.match(system, /Default included to "unknown"/);
});
test("IDs generated in order independently of fact IDs, without trusting arbitrary fields", () => {
  const a = fixture();
  a.candidates.push({ ...a.candidates[0], id: "P2" });
  const raw = wire(a);
  const parsed = providerResponse.parse(raw);
  assert.deepEqual(
    parsed.candidates.map((c) => c.id),
    ["P1", "P2"],
  );
  assert.deepEqual(providerResponse.parse(raw), parsed);
  assert.ok(
    check(parsed, v).candidates.every((c) => c.match === "possible duplicate"),
  );
  assert.ok(!providerOutput.safeParse(a).success);
  for (const extra of [
    { id: "C1" },
    { id: "P9" },
    { paid: true },
    { confirmed: true },
  ]) {
    const modified = structuredClone(raw);
    Object.assign(modified.candidates[0], extra);
    assert.ok(!providerResponse.safeParse(modified).success);
  }
});
test("normalized, currency-stripped, truncated and invented amounts fail independently", () => {
  for (const amountText of [
    "2800",
    "2,800",
    "₹2",
    "₹2,801",
    "₹ 2,800",
    "₹2,800.00",
  ]) {
    const a = fixture();
    a.candidates[0].amountText = amountText;
    assert.throws(() => check(a, v));
  }
  const altered = fixture(v.note.replace(exact, "2800"));
  altered.candidates[0].amountText = "2800";
  assert.throws(() => check(altered, v));
});
test("exact INR forms remain grounded and convert to integer paise", () => {
  for (const [text, paise] of Object.entries({
    "₹2,800": 280000,
    "₹ 2,800.10": 280010,
    "₹0.01": 1,
    "2.8k": 280000,
    "1.2 lakh": 12000000,
  })) {
    const note = v.note.replace(exact, text),
      a = fixture(note);
    a.candidates[0].amountText = text;
    const c = check(providerResponse.parse(wire(a)), { ...v, note })
      .candidates[0];
    assert.equal(c.amountText, text);
    assert.equal(amountOf(c.amountText!), paise);
  }
});
test("same friend and repeated amount do not justify a different obligation", () => {
  const rows = [...v.rows, { ...sample[1], friend: "Friend A" }];
  const note = "I sent Friend A ₹2,800 for H1; I sent Friend A 2800 for T1";
  const a = fixture(note.split(";")[0]);
  a.facts[0].targets = ["T1"];
  a.candidates[0].targets = ["T1"];
  assert.throws(() => check(a, { ...v, rows, note }));
  a.candidates[0].amountText = "2800";
  assert.throws(() => check(a, { ...v, rows, note }));
  const clipped = fixture("I sent Friend A ₹2,800 for hotel");
  assert.throws(() =>
    check(clipped, { ...v, rows, note: clipped.facts[0].excerpt + " T1" }),
  );
});
test("positive inclusion needs explicit evidence and cannot be a fresh candidate", () => {
  const a = fixture();
  const c = a.candidates[0];
  c.included = "reported included";
  assert.throws(() => check(a, v));
  c.match = "possible duplicate";
  assert.throws(() => check(a, v));
  const note = "I sent Friend A ₹2,800 for H1 already included in the balance.";
  a.facts[0].excerpt = note;
  const result = check(a, { ...v, note });
  assert.equal(result.candidates[0].included, "reported included");
  assert.ok(blockers(result)[0].duplicate);
  c.match = "candidate";
  assert.throws(() => check(a, { ...v, note }));
});
test("reported exclusion requires matching evidence, with an auditable downgrade", () => {
  const note = "I sent Friend A ₹2,800 for H1, not included in the balance.";
  const a = fixture(note);
  a.candidates[0].included = "reported excluded";
  const result = check(a, { ...v, note });
  assert.equal(result.candidates[0].included, "reported excluded");
  assert.deepEqual(inclusionChanges(a, result), []);
  a.facts[0].excerpt = v.note;
  const downgraded = check(a, v);
  assert.equal(downgraded.candidates[0].included, "unknown");
  assert.deepEqual(inclusionChanges(a, downgraded), [
    { candidate: "P1", from: "reported excluded", to: "unknown" },
  ]);
  assert.ok(blockers(downgraded)[0].duplicate);
  assert.equal(reconcile(v.rows, v.events).total, 450000);
});
test("claims cannot borrow another payment's exclusion or a clipped question", () => {
  const a = fixture();
  a.candidates[0].included = "reported excluded";
  assert.equal(
    check(a, { ...v, note: v.note + " T1 was not included." }).candidates[0]
      .included,
    "unknown",
  );
  const note = "I sent Friend A ₹2,800 for H1 not included?";
  a.facts[0].excerpt = note.slice(0, -1);
  assert.throws(() => check(a, { ...v, note }));
});
test("exact controlled copy repairs only relevant questions, stays unconfirmed", () => {
  const a = check(providerResponse.parse(wire(fixture())), v);
  assert.deepEqual(
    a.questions.map((q) => q.question),
    [prompts["reported payment"], prompts["inclusion unknown"]],
  );
  assert.equal(a.candidates[0].included, "unknown");
  assert.equal(blockers(a)[0].status, "clarification needed");
  assert.equal(reconcile(v.rows, v.events).total, 450000);
});
test("mock route replays stored failure and distinguishes semantic rejection, correction and clean evidence", async () => {
  const prev = global.fetch,
    now = Date.now;
  let t = now(),
    calls = 0;
  try {
    Date.now = () => t;
    process.env.AI_LIVE_ENABLED = "true";
    process.env.GROQ_API_KEY = "offline-double";
    process.env.GROQ_MODEL = captured.model;
    async function replay(raw: unknown) {
      t += 11000;
      global.fetch = async (_, options) => {
        calls++;
        const body = JSON.parse(String(options?.body));
        assert.equal(body.model, captured.model);
        assert.equal(body.response_format.json_schema.strict, true);
        assert.ok(
          !(
            "id" in
            body.response_format.json_schema.schema.properties.candidates.items
              .properties
          ),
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v),
        }),
      );
      return envelope.parse(await res.json());
    }
    const rejected = await replay(captured.structuredOutput);
    assert.equal(rejected.mode, "deterministic_fallback");
    assert.equal(rejected.reason, "schema");
    assert.deepEqual(rejected.analysis?.candidates, []);
    assert.equal((await replay(wire(original))).reason, "evidence");
    const a = fixture();
    a.candidates[0].included = "reported included";
    assert.equal((await replay(wire(a))).reason, "evidence");
    a.candidates[0].included = "reported excluded";
    const corrected = await replay(wire(a));
    assert.equal(corrected.reason, "validated_with_corrections");
    assert.equal(corrected.analysis?.candidates[0].included, "unknown");
    assert.equal(corrected.inclusionCorrections?.[0].candidate, "P1");
    assert.ok(
      !envelope.safeParse({ ...corrected, reason: "validated" }).success,
    );
    assert.equal((await replay(wire(fixture()))).reason, "validated");
    assert.equal(calls, 5);
    assert.equal(reconcile(v.rows, v.events).total, 450000);
  } finally {
    global.fetch = prev;
    Date.now = now;
    delete process.env.GROQ_API_KEY;
    delete process.env.AI_LIVE_ENABLED;
    delete process.env.GROQ_MODEL;
  }
});

test("exact INR boundary, malformed grouping, sub-paise and mixed amounts", () => {
  for (const [value, expected] of [
    ["₹9,999,999.99", 999999999],
    ["₹99,99,999.99", 999999999],
    ["₹333.34", 33334],
    ["₹333.33", 33333],
    ["0.01k", 1000],
    ["₹333.335", 0],
    ["₹1,00,00,000", 0],
    ["₹2,80.50", 0],
    ["₹1,000 and ₹500", 0],
  ] as const) assert.equal(amountOf(value), expected, value);
  const note = "I sent Friend A ₹2,800 for H1 and ₹500 for T1";
  assert.throws(() => check(fixture(note), {...v, rows:sample, note}));
});
test("public and disabled API never call the provider and return honest local results", async () => {
  const {fallbackCopy, safeFallback} = await import("../lib/ai");
  const before = {...process.env};
  const fn = global.fetch;
  let calls = 0;
  const send = (url: string) => POST(new Request(url, {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(v)
  }));
  try {
    global.fetch = async () => { calls++; throw Error("network not permitted"); };
    process.env.AI_LIVE_ENABLED = "false";
    const disabled = envelope.parse(await (await send("http://localhost/api/analyze")).json());
    assert.equal(disabled.reason, "disabled_or_missing_key");
    assert.equal(disabled.model, null);
    assert.match(fallbackCopy(disabled.reason), /Live AI is off/);
    process.env.AI_LIVE_ENABLED = "true";
    process.env.GROQ_API_KEY = "offline-double";
    process.env.VERCEL = "1";
    const hosted = envelope.parse(await (await send("https://example.test/api/analyze")).json());
    assert.equal(hosted.reason, "private_only");
    assert.equal(hosted.model, null);
    assert.equal(calls, 0);
    assert.deepEqual(hosted.analysis, safeFallback(v));
    assert.match(fallbackCopy("local_request_failed"), /server did not respond/);
    assert.match(fallbackCopy("evidence"), /No validated live AI result/);
    assert.equal(reconcile(v.rows, v.events).total, 450000);
  } finally {
    global.fetch = fn;
    for (const key of ["AI_LIVE_ENABLED", "GROQ_API_KEY", "VERCEL"]) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
});
