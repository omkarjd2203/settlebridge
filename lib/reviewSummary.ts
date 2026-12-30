import { money, type reconcile } from "./ledger";

type Line = ReturnType<typeof reconcile>["lines"][number];

// Only a read-only, user-initiated handoff. Do not include raw notes, transaction
// identifiers, personal names, other-direction balances, or unconfirmed amounts.
export function reviewSummary(
  lines: readonly Line[],
  outgoing: boolean,
  hasOpenItems: boolean,
  demoContext?: { trip: string; expense: string },
) {
  const sum = (key: "recorded" | "correction" | "adjustment" | "remaining") =>
    lines.reduce((n, l) => n + l[key], 0);
  return [
    "SettleBridge — local review, not a payment receipt",
    ...(demoContext ? ["Demo: " + demoContext.trip + " · " + demoContext.expense] : []),
    (lines.length === 1 ? "One expense" : lines.length + " reviewed expenses") +
      " · " + (outgoing ? "I owe money" : "Money owed to me"),
    "Recorded outstanding: " + money(sum("recorded")),
    "User-confirmed adjustment: " + money(sum("correction")),
    "User-confirmed repayment applied: " + money(sum("adjustment")),
    "Provisional remaining: " + money(sum("remaining")),
    hasOpenItems
      ? "Open checks remain. Unconfirmed items are not deducted."
      : "Please compare this preview with the original expense and payment records.",
    "Please check and agree on the figures before settling separately in the original app.",
    "No bank verification, money movement, group-wide settlement or app sync.",
  ].join("\n");
}
