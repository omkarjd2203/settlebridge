import { sample, row, type Row } from "../lib/ledger";

export type GroupRecord = {
  expense: Row;
  payer: string;
  shares: {
    person: string;
    amount: number;
    status: "Own share covered" | "Recorded paid" | "Outstanding" | "Unknown";
  }[];
};
export type Trip = {
  groupRecords?: GroupRecord[];
  name: string;
  scenario: string;
  owed: Row[];
  incoming: Row[];
};
function expense(
  id: string,
  label: string,
  alias: string,
  amount: number,
  ready: Row["ready"],
  date: string,
) {
  return row.parse({
    id,
    label,
    friend: "Friend " + alias,
    amount,
    ready,
    date,
    recorded: "",
  });
}
export const trips: Trip[] = [
  {
    name: "Kasol",
    scenario: "Partial payment outside the group",
    owed: sample,
    // Match the original fixture object only. Edited and custom rows have no group record.
    groupRecords: [
      {
        expense: sample[0],
        payer: "Friend A",
        shares: [
          { person: "Friend A", amount: 450000, status: "Own share covered" },
          { person: "Friend B", amount: 450000, status: "Recorded paid" },
          { person: "Friend C", amount: 450000, status: "Recorded paid" },
          { person: "You", amount: 450000, status: "Outstanding" },
        ],
      },
    ],
    incoming: [],
  },
  {
    name: "Goa",
    scenario: "Different payers and unequal shares",
    owed: [
      expense("H1", "Hotel", "A", 350000, "Agreed and current", "2025-03-08"),
      expense("D1", "Dinner", "B", 40000, "Needs clarification", "2025-03-09"),
      expense("C1", "Cab", "C", 50000, "Unknown", "2025-03-10"),
    ],
    incoming: [
      expense(
        "B1",
        "Breakfast",
        "A",
        25000,
        "Agreed and current",
        "2025-03-10",
      ),
    ],
  },
  {
    name: "Pondicherry",
    scenario: "Agreed shares",
    owed: [
      expense("H1", "Hotel", "A", 450000, "Agreed and current", "2025-04-11"),
    ],
    incoming: [],
  },
  {
    name: "Alibaug",
    scenario: "Review payments as organizer",
    owed: [],
    incoming: [
      expense("H1", "Hotel", "A", 450000, "Needs clarification", "2025-05-16"),
      expense("D1", "Dinner", "A", 65000, "Unknown", "2025-05-17"),
      expense(
        "T1",
        "Transport",
        "B",
        150000,
        "Agreed and current",
        "2025-05-18",
      ),
    ],
  },
];

// Local scope check before analysis. Trip names never become snapshot fields.
export function outsideReference(text: string, trip: string, rows: Row[]) {
  const words = text.toLowerCase();
  const name = trip.toLowerCase().replace(/\s+trip$/, "");
  if (
    trips.some(
      (t) =>
        t.name.toLowerCase() !== name &&
        new RegExp("\\b" + t.name + "\\b", "i").test(words),
    )
  )
    return true;
  const rest = words.replaceAll(name, " ").replace(/\s+/g, " ");
  if (
    /\b(?:another|other|different|previous|last|wrong)\s+(?:trip|group)|\b(?:trip|group)\s+(?:to|in)\s+\w+|\b(?!this\b|our\b|the\b|my\b|a\b|for\b|on\b)[a-z]+\s+trip\b/i.test(
      rest,
    )
  )
    return true;
  if (
    (words.match(/\b[a-z]\d{1,3}\b/g) ?? []).some(
      (id) => !rows.some((r) => r.id.toLowerCase() === id),
    )
  )
    return true;
  if (
    (words.match(/\bfriend [a-z]\b/g) ?? []).some(
      (f) => !rows.some((r) => r.friend.toLowerCase() === f),
    )
  )
    return true;
  return false;
}

export function outsideScope(text: string, trip: string, rows: Row[]) {
  if (outsideReference(text, trip, rows)) return true;
  const words = text.toLowerCase();
  const groups = [
    ["hotel", "accommodation"],
    ["taxi", "cab", "transport", "driver"],
    ["dinner"],
    ["breakfast"],
    ["lunch"],
    ["flight", "airfare"],
    ["train"],
    ["bus"],
    ["fuel", "petrol"],
    ["tickets", "ticket"],
    ["boat", "ferry"],
    ["rental"],
    ["parking"],
  ];
  return groups.some(
    (group) =>
      group.some((x) => new RegExp("\\b" + x + "\\b").test(words)) &&
      !rows.some((r) => group.some((x) => r.label.toLowerCase().includes(x))),
  );
}

// Fixture-authored questions only. Never attach a reason to edited/custom rows.
const demoQuestions: Record<string, Record<string,string>> = {
  Kasol: {
    H1: "Was a separate hotel payment already counted in the recorded balance? Check the receipt and allocation.",
    T1: "Has the final driver charge been included in the transport share?",
    D1: "Was the reported cash payment for dinner or transport? Confirm the allocation.",
  },
  Goa: {
    D1: "Does your dinner share include items you didn't participate in?",
    C1: "Check the final cab fare and how it was split.",
  },
  Alibaug: {
    H1: "A hotel advance may have been paid separately. Check whether it was received and already counted.",
    D1: "Has the dinner share been agreed, or were some items excluded?",
  },
};
export function recordedQuestion(trip: Trip, expense: Row) {
  if (expense.ready === "Agreed and current") return "";
  const fixture = trips.find(t => t.name === trip.name);
  if (trip.scenario && fixture && [...fixture.owed, ...fixture.incoming].includes(expense)) {
    const question = demoQuestions[trip.name]?.[expense.id];
    if (question) return question;
  }
  if (expense.ready === "Funds unavailable") return "Funds are temporarily unavailable. Review the recorded amount when ready.";
  return "No specific issue was recorded. Check the share and any previous payments before making a change.";
}
