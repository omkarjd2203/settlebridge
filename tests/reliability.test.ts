import test from "node:test";
import assert from "node:assert/strict";
import { check, context, fallback, envelope, type Analysis } from "../lib/ai";
import { sample, snapshot, reconcile, type Snapshot } from "../lib/ledger";
import { prompts } from "../lib/triage";
import { POST } from "../app/api/analyze/route";

const direct = "I wired Friend A ₹2,800 for H1";
const brother = "My brother sent Friend A ₹2,800 for H1.";
const received = "My brother received ₹2,800 from Friend A for H1.";
const uncertain = "not sure what cash to Friend B was for.";
const mixed = direct + "; " + uncertain;
const receipt = prompts["reported payment"];
const finalCharge = prompts["finalization unknown"];
function input(note: string, organizer = false): Snapshot {
  return {
    note,
    role: organizer ? "I am reviewing money owed to me" : "I owe money",
    mode: "Before I settle",
    rows: sample,
    consent: true,
    answers: [],
    events: [],
  };
}
function payment(excerpt: string): Analysis {
  return {
    version: "2.0",
    status: "review candidates",
    facts: [
      {
        id: "F1",
        source: "note",
        excerpt,
        issue: "reported payment",
        targets: ["H1"],
      },
    ],
    candidates: [
      {
        id: "P1",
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
    questions: [],
  };
}
function compound() {
  const a = payment(direct);
  a.facts.push({
    id: "F2",
    source: "note",
    excerpt: uncertain,
    issue: "allocation unclear",
    targets: [],
  });
  a.candidates.push({
    ...a.candidates[0],
    id: "P2",
    fact: "F2",
    amountText: null,
    friend: "Friend B",
    kind: "unclear",
    match: "ambiguous",
    targets: [],
  });
  return a;
}
const second = "I paid Friend B 500 for T1";
const pair = input(direct + "; " + second);
function questions() {
  const a = payment(direct);
  a.facts.push({ ...a.facts[0], id: "F2", targets: ["T1"], excerpt: second });
  a.questions = a.facts.map((f) => ({ facts: [f.id], question: receipt }));
  return a;
}
for (const [note, organizer] of [
  [brother, false],
  [received, true],
] as const)
  test("unresolved third party including clipped excerpt: " + note, () => {
    for (const quote of [note, note.slice(11)]) {
      const a = check(payment(quote), input(note, organizer));
      assert.equal(a.candidates[0].match, "ambiguous");
      assert.match(a.questions[0].question, /whose/i);
      assert.deepEqual(check(a, input(note, organizer)), a);
    }
  });
test("direct participant and organizer evidence remains eligible", () => {
  for (const [text, role] of [
    [direct, false],
    ["I received ₹2,800 from Friend A for H1.", true],
    ["Friend A sent me ₹2,800 for H1", true],
  ] as const)
    assert.equal(
      check(payment(text), input(text, role)).candidates[0].match,
      "candidate",
    );
});
test("isolate Friend B uncertainty without applying H1", () => {
  const a = check(compound(), input(mixed));
  assert.deepEqual(
    a.candidates.map((c) => c.match),
    ["candidate", "ambiguous"],
  );
  assert.equal(reconcile(sample, []).total, 700000);
});
test("same payment uncertainty and clipped negation remain unsafe", () => {
  for (const note of [
    "Not sure " + direct,
    "I never wired Friend A ₹2,800 for H1",
  ])
    assert.throws(() => check(payment(direct.slice(2)), input(note)));
});
test("same intent per obligation, including history and regenerated fact IDs", () => {
  const a = questions();
  assert.equal(check(a, pair).questions.length, 2);
  const answered = {
    ...pair,
    answers: [
      { id: "Q1", question: receipt, targets: ["H1"], answer: "Unknown" },
    ],
  };
  a.facts[0].id = "F8";
  a.questions[0].facts = ["F8"];
  a.candidates[0].fact = "F8";
  assert.deepEqual(check(a, answered).questions, [a.questions[1]]);
  assert.deepEqual(context(answered).clarifications[0].targets, ["H1"]);
  assert.ok(
    !snapshot.safeParse({
      ...pair,
      answers: [{ ...answered.answers[0], targets: ["Z9"] }],
    }).success,
  );
});
test("same obligation duplicate collapses while distinct intent survives", () => {
  const a = questions();
  a.questions[1] = { ...a.questions[0] };
  assert.equal(check(a, pair).questions.length, 1);
  a.questions[1].question = prompts["inclusion unknown"];
  assert.equal(check(a, pair).questions.length, 2);
});
test("local fallback retains repeated intent for two balances", () => {
  const v = input("I paid A for H1; I paid B for T1");
  const a = fallback(v);
  assert.deepEqual(
    a.questions.map((q) => q.question),
    [receipt, receipt],
  );
  assert.deepEqual(
    a.facts.map((f) => f.targets),
    [["H1"], ["T1"]],
  );
});
test("replace unrelated final charge question, retain grounded charge question", () => {
  const a = payment(direct);
  a.questions = [{ facts: ["F1"], question: finalCharge }];
  assert.equal(check(a, input(direct)).questions[0].question, receipt);
  a.facts.push({
    id: "F2",
    source: "note",
    issue: "finalization unknown",
    excerpt: "Final charge pending",
    targets: ["H1"],
  });
  a.questions[0].facts = ["F2"];
  assert.equal(
    check(a, input(direct + "; Final charge pending")).questions[0].question,
    finalCharge,
  );
});
test("mock API returns safe independent findings and relevant scoped questions", async () => {
  const original = global.fetch,
    now = Date.now;
  let t = now();
  try {
    Date.now = () => t;
    process.env.GROQ_API_KEY = "offline-double";
    process.env.AI_LIVE_ENABLED = "true";
    async function send(v: Snapshot, a: Analysis) {
      t += 11000;
      global.fetch = async () =>
        Response.json({
          choices: [
            { finish_reason: "stop", message: { content: JSON.stringify(a) } },
          ],
        });
      const res = await POST(
        new Request("http://localhost/api/analyze", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(v),
        }),
      );
      const data = envelope.parse(await res.json());
      assert.equal(data.reason, "validated");
      return data.analysis!;
    }
    for (const [note, role] of [
      [brother, false],
      [received, true],
    ] as const)
      assert.equal(
        (await send(input(note, role), payment(note))).candidates[0].match,
        "ambiguous",
      );
    assert.equal(
      (await send(input(mixed), compound())).candidates[0].match,
      "candidate",
    );
    const a = questions();
    a.questions[0].question = finalCharge;
    assert.deepEqual((await send(pair, a)).questions, questions().questions);
    assert.deepEqual(
      (
        await send(
          {
            ...pair,
            answers: [
              {
                id: "Q1",
                question: receipt,
                targets: ["H1"],
                answer: "Unknown",
              },
            ],
          },
          a,
        )
      ).questions,
      [a.questions[1]],
    );
  } finally {
    Date.now = now;
    global.fetch = original;
    delete process.env.GROQ_API_KEY;
    delete process.env.AI_LIVE_ENABLED;
  }
});

test("linked follow-up uncertainty stays open even across clauses", () => {
  for (const tail of [
    "not sure about H1",
    "not sure that transfer happened",
    "Friend A is unsure about this",
  ]) {
    const a = check(payment(direct), input(direct + "; " + tail));
    assert.equal(a.candidates[0].match, "ambiguous");
  }
});
test("unsupported finalization label cannot justify a charge question", () => {
  const a = payment(direct);
  a.facts.push({ ...a.facts[0], id: "F2", issue: "finalization unknown" });
  a.questions = [{ facts: ["F2"], question: finalCharge }];
  assert.equal(check(a, input(direct)).questions[0].question, prompts.other);
});
test("order of target IDs and changing fact IDs do not create another intent", () => {
  const a = questions();
  a.facts[0].targets = ["T1", "H1"];
  a.facts[1].targets = ["H1", "T1"];
  assert.equal(check(a, pair).questions.length, 1);
  assert.equal(
    check(a, {
      ...pair,
      answers: [
        {
          id: "Q1",
          question: receipt,
          targets: ["T1", "H1"],
          answer: "Unknown",
        },
      ],
    }).questions.length,
    0,
  );
});
