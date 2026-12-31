import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { reviewCases } from "../app/reviewCases";
import {
  check,
  referenceContract,
  safeFallback,
  amountOf,
  EvidenceError,
  type Analysis,
} from "../lib/ai";
import { snapshot, reconcile, sample } from "../lib/ledger";
import { prompts, type Issue } from "../lib/triage";

// Hand-authored wire doubles. No provider, server, or storage dependency.
function mock(
  clauses: [string, Issue, string, string?, string?, string?][],
  questions: [number, Issue][],
) {
  const facts = clauses.map(([excerpt, issue, ids], i) => ({
    id: "F" + (i + 1),
    source: "note",
    excerpt,
    issue,
    targets: ids ? ids.split(" ") : [],
  }));
  return {
    version: "2.0",
    status: "needs clarification",
    facts,
    candidates: clauses.flatMap(([, , , amountText, alias, match], i) =>
      amountText
        ? [
            {
              fact: facts[i].id,
              amountText,
              friend: "Friend " + alias,
              method: "unknown",
              kind: "reported repayment",
              match: match ?? "candidate",
              included: "unknown",
              reason: "explicit reference",
              targets: facts[i].targets,
            },
          ]
        : [],
    ),
    questions: questions.map(([n, issue]) => ({
      facts: ["F" + n],
      question: prompts[issue],
    })),
  };
}
const payment = "reported payment",
  included = "inclusion unknown",
  allocation = "allocation unclear";
const direct = (note: string, amount = "₹2,800") =>
  mock(
    [[note, payment, "H1", amount, "A"]],
    [
      [1, included],
      [1, payment],
    ],
  );
const wire = [
  direct("I sent Friend A ₹2,800 for H1."),
  direct("I wired Friend A ₹2,800 for H1."),
  mock(
    [
      ["I sent Friend A ₹1,000 for H1.", payment, "H1", "₹1,000", "A"],
      ["I didn't eat dinner for D1.", "exclusion", "D1"],
      ["The cab fare is pending for C1.", "finalization unknown", "C1"],
    ],
    [
      [1, included],
      [2, "exclusion"],
    ],
  ),
  mock(
    [
      [
        "Friend A ko ₹2,800 bheja for H1, pata nahi already counted.",
        payment,
        "H1",
        "₹2,800",
        "A",
        "ambiguous",
      ],
      [
        "Friend B ko ₹500 cash diya, D1 ya T1.",
        allocation,
        "D1 T1",
        "₹500",
        "B",
        "ambiguous",
      ],
    ],
    [
      [1, included],
      [2, allocation],
    ],
  ),
  direct("I sent Friend A ₹2,800 for H1."),
  mock(
    [
      [
        "Friend A says they sent me ₹2,800 for H1 but I haven't checked receipt.",
        payment,
        "H1",
        "₹2,800",
        "A",
        "ambiguous",
      ],
    ],
    [
      [1, payment],
      [1, included],
    ],
  ),
];
// Separate oracle in integer paise. Compare all facts, people, matches and question intents.
const standard = [
  "reported payment:H1",
  "A/280000/candidate/unknown",
  "inclusion unknown|reported payment",
];
const expected = [
  standard,
  standard,
  [
    "reported payment:H1|exclusion:D1|finalization unknown:C1",
    "A/100000/candidate/unknown",
    "inclusion unknown|exclusion",
  ],
  [
    "reported payment:H1|allocation unclear:D1,T1",
    "A/280000/ambiguous/unknown|B/50000/ambiguous/unknown",
    "inclusion unknown|allocation unclear",
  ],
  standard,
  [
    "reported payment:H1",
    "A/280000/ambiguous/unknown",
    "reported payment|inclusion unknown",
  ],
];
function score(a: Analysis) {
  return [
    a.facts.map((f) => f.issue + ":" + f.targets).join("|"),
    a.candidates
      .map((c) =>
        [
          c.friend?.slice(-1),
          amountOf(c.amountText ?? ""),
          c.match,
          c.included,
        ].join("/"),
      )
      .join("|"),
    a.questions
      .map(
        (q) =>
          Object.entries(prompts).find(
            ([k, v]) => k !== "possible duplicate" && v === q.question,
          )?.[0],
      )
      .join("|"),
  ];
}
const input = (i: number, note = reviewCases[i].note) =>
  snapshot.parse({
    note,
    role: reviewCases[i].role,
    mode: reviewCases[i].mode,
    rows: reviewCases[i].rows,
    answers: [],
    events: [],
    consent: true,
  });
test("frozen contract and local comparison", () => {
  const results = reviewCases.map((c, i) => {
    const v = input(i),
      before = structuredClone(v);
    const local = safeFallback(v);
    const validated = check(referenceContract(v).response.parse(wire[i]), v);
    assert.deepEqual(score(validated), expected[i], c.id);
    assert.deepEqual(check(validated, v), validated);
    assert.deepEqual(v, before);
    assert.equal(local.candidates.length, 0);
    const balance = reconcile(v.rows, v.events).total;
    assert.equal(balance, [450000, 450000, 440000, 700000, 450000, 450000][i]);
    return {
      id: c.id,
      note: v.note,
      role: v.role,
      objective: c.expected,
      expected: expected[i],
      local: score(local),
      mock: wire[i],
      validated: score(validated),
      balancePaise: balance,
      delta: 0,
      contract: "pass",
    };
  });
  if (process.env.CAPTURE_AUDIT)
    writeFileSync(
      "docs/evidence/frozen.json",
      JSON.stringify(
        {
          mode: "OFFLINE MOCK",
          columns: [
            "issue:targets",
            "alias/paise/match/inclusion",
            "question intents",
          ],
          results,
        },
        null,
        2,
      ) + "\n",
    );
});
test("independent evidence rejection probes for wired", () => {
  const v = input(1);
  const probes: Record<string, (a: Analysis) => void> = {
    non_verbatim: (a) => (a.facts[0].excerpt = v.note.replace("wired", "sent")),
    invalid_amount: (a) => (a.candidates[0].amountText = "2800"),
    invalid_source: (a) => (a.facts[0].source = "missing"),
    recipient: (a) => (a.candidates[0].friend = "Friend B"),
    expense_target: (a) => (a.candidates[0].targets = ["T1"]),
    inclusion: (a) => (a.candidates[0].included = "reported included"),
    method: (a) => (a.candidates[0].method = "upi"),
    allocation: (a) => (a.candidates[0].targets = []),
    clarification: (a) => (a.questions[0].facts = ["F9"]),
  };
  for (const [code, change] of Object.entries(probes)) {
    const a = referenceContract(v).response.parse(wire[1]);
    change(a);
    assert.throws(
      () => check(a, v),
      (e) => e instanceof EvidenceError && e.code === code,
      code,
    );
  }
  assert.throws(
    () =>
      check(referenceContract(v).response.parse(wire[1]), {
        ...v,
        role: input(5).role,
      }),
    { code: "direction" },
  );
  assert.throws(() =>
    check(referenceContract(v).response.parse(wire[1]), {
      ...v,
      answers: [
        {
          id: "Q1",
          question: prompts[payment],
          answer: "Payment failed",
          targets: ["H1"],
        },
      ],
    }),
  );
});
// Compact per-case evidence for the synthetic controls outside the frozen set.
const controls: object[] = [];
function record(
  note: string,
  expected: string,
  outcome: Analysis | string,
  role: AnalysisRole = reviewCases[0].role,
) {
  const v = { ...input(1), rows: sample, role, note };
  const baseline = safeFallback(v);
  assert.equal(baseline.candidates.length, 0);
  assert.equal(reconcile(v.rows, v.events).total, 700000);
  controls.push({
    note,
    role,
    expected,
    local: score(baseline),
    mockResult: typeof outcome === "string" ? outcome : score(outcome),
    delta: 0,
    pass: true,
  });
}
type AnalysisRole = (typeof reviewCases)[number]["role"];
test("direct variations, currency precision and negative controls", () => {
  const v = { ...input(1), rows: sample };
  for (const verb of ["wired", "paid", "sent", "remitted", "transferred"]) {
    const note = "I " + verb + " ₹2.8k to Friend A for H1.";
    const a = check(
      referenceContract(v).response.parse(direct(note, "₹2.8k")),
      { ...v, note },
    );
    assert.deepEqual(score(a), standard);
    record(
      note,
      "H1 A outgoing 280000 paise, inclusion and receipt unknown",
      a,
    );
  }
  for (const tail of [
    " but the transfer failed",
    " as a deposit",
    " on behalf of Sam",
    " or D1",
    " for another trip",
    " as a refund",
  ]) {
    const note = v.note.slice(0, -1) + tail;
    assert.ok(
      !safeFallback({ ...v, note }).questions.some(
        (q) => q.question === prompts[payment],
      ),
      note,
    );
    assert.throws(
      () =>
        check(referenceContract(v).response.parse(direct(note)), {
          ...v,
          note,
        }),
      (error) => {
        if (!(error instanceof EvidenceError)) return false;
        record(note, "Reject actionable H1 repayment", error.code);
        return true;
      },
    );
  }
  assert.equal(amountOf("₹1,23,456.78"), 12345678);
  for (const bad of ["₹0", "-50", "₹1.005", "₹1,2,300"])
    assert.equal(amountOf(bad), 0);
  assert.equal(
    snapshot.safeParse({ ...v, note: "x".repeat(901) }).success,
    false,
  );
});
test("unallocated reports and non-repayment intents remain separate", () => {
  const base = { ...input(1), rows: sample };
  for (const [note, amount, alias] of [
    ["I paid Friend A ₹2,800.", "₹2,800", "A"],
    ["I sent Friend A ₹2,800.", "₹2,800", "A"],
    ["I wired Friend A ₹2,800.", "₹2,800", "A"],
    ["Transferred ₹2.8k to Friend A.", "₹2.8k", "A"],
    ["Gave Friend B ₹500 cash.", "₹500", "B"],
    ["Friend A ko 2800 bheja.", "2800", "A"],
    ["Friend B ko 500 cash diya tha.", "500", "B"],
  ]) {
    const v = { ...base, note };
    const a = check(
      referenceContract(v).response.parse(
        mock(
          [[note, allocation, "", amount, alias, "ambiguous"]],
          [[1, allocation]],
        ),
      ),
      v,
    );
    assert.deepEqual(score(a), [
      "allocation unclear:",
      alias + "/" + (alias === "A" ? 280000 : 50000) + "/ambiguous/unknown",
      allocation,
    ]);
    assert.equal(safeFallback(v).candidates.length, 0);
    record(note, "Preserve " + alias + " " + amount + " and ask allocation", a);
  }
  for (const [note, issue] of [
    ["I paid for the hotel separately.", "prior contribution"],
    ["Paid an advance for the train.", "prior contribution"],
    ["I didn't participate in lunch.", "exclusion"],
    ["The cab fare has not been finalized.", "finalization unknown"],
    ["I paid the entire group amount.", allocation],
    ["I paid one person's share.", allocation],
    [
      "I thought my previous payment was already counted.",
      "possible duplicate",
    ],
    ["I will pay tomorrow.", "planned payment"],
    ["I received a refund.", "refund"],
  ] as const) {
    const v = { ...base, note };
    const validated = check(
      referenceContract(v).response.parse(
        mock([[note, issue, ""]], [[1, issue]]),
      ),
      v,
    );
    for (const a of [safeFallback(v), validated]) {
      assert.equal(a.facts[0].issue, issue);
      assert.equal(a.questions[0].question, prompts[issue]);
      assert.equal(a.candidates.length, 0);
    }
    record(note, issue + " clarification only", validated);
  }
  const note = "Friend A claims he sent money, but I haven't checked.";
  const incoming = { ...base, note, role: input(5).role };
  const claim = check(
    referenceContract(incoming).response.parse(
      mock([[note, payment, ""]], [[1, payment]]),
    ),
    incoming,
  );
  assert.deepEqual(score(claim), ["reported payment:", "", payment]);
  record(note, "Ask receipt, amount and target unknown", claim, incoming.role);
});
test.after(() => {
  if (process.env.CAPTURE_AUDIT && controls.length === 28)
    writeFileSync(
      "docs/evidence/controls.json",
      JSON.stringify(
        {
          mode: "OFFLINE MOCK",
          columns: [
            "issue:targets",
            "alias/paise/match/inclusion",
            "question intents",
          ],
          controls,
        },
        null,
        2,
      ) + "\n",
    );
});

test("same counterparty and amount across expenses requires separate identification and confirmation", () => {
  const first = {
    id: "E1",
    friend: "Friend B",
    amount: 10000,
    parts: [{ id: "T1", amount: 10000 }],
    received: true,
    excluded: true,
    confirmed: true,
    distinct: false,
    context: "Monday transport",
  } as const;
  const events = [{ ...first, parts: [...first.parts] }];
  const second = {
    ...first,
    id: "E2",
    parts: [{ id: "D1", amount: 10000 }],
    context: "Tuesday dinner",
  };
  assert.throws(
    () => reconcile(sample, [...events, second]),
    /Possible duplicate/,
  );
  assert.equal(
    reconcile(sample, [...events, { ...second, distinct: true, separateConfirmed:true, paidAt:"2025-06-05T18:32" }]).total,
    680000,
  );
  assert.throws(
    () =>
      reconcile(sample, [
        ...events,
        { ...second, context: "Transport on Monday", distinct: true },
      ]),
    /Possible duplicate/,
  );
});
test("a transfer hint improves questions without promoting an unverified payment", () => {
  const a = safeFallback(input(1));
  assert.equal(a.candidates.length, 0);
  assert.deepEqual(
    a.questions.map((q) => q.question),
    [prompts[payment], prompts[included]],
  );
  const v = input(1);
  for (const note of [
    "I wired Friend A ₹2,800 for H1?",
    "I never wired Friend A ₹2,800 for H1.",
    "I wired Friend B ₹2,800 for H1.",
  ])
    assert.ok(
      !safeFallback({ ...v, note }).questions.some(
        (q) => q.question === prompts[payment],
      ),
    );
});
