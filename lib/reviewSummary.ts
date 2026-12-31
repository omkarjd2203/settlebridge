import { money, type reconcile,type ReviewChange } from "./ledger";

type Line = ReturnType<typeof reconcile>["lines"][number];

// Only a read-only, user-initiated handoff. Do not include raw notes, transaction
// identifiers, personal names or other-direction balances. Label every proposal.
export function reviewSummary(
  lines: readonly Line[],
  outgoing: boolean,
  hasOpenItems: boolean,
  demoContext?: { trip: string; expense: string; custom?:boolean; proposals?:ReviewChange[];questions?:string[];prior?:string[] },
) {
  const sum = (key: "recorded" | "correction" | "adjustment" | "remaining") =>
    lines.reduce((n, l) => n + l[key], 0);
  return [
    "SettleBridge — local review, not a payment receipt",
    ...(demoContext ? [(demoContext.custom?"Group: ":"Demo: ") + demoContext.trip + " · " + demoContext.expense] : []),
    "Hi, could you confirm whether this matches your records?",
    ...(demoContext?.prior?.length?["Payments already counted in the original amount for "+demoContext.prior.join(", ")+". Please check those records separately."]:[]),
    (lines.length === 1 ? "One expense" : lines.length + " reviewed expenses") +
      " · " + (outgoing ? "I owe money" : "Money owed to me"),
    "Recorded outstanding: " + money(sum("recorded")),
    "User-confirmed adjustment: " + money(sum("correction")),
    "User-confirmed repayment applied: " + money(sum("adjustment")),
    ...(demoContext?.proposals??[]).map(c=>"Proposed "+(c.kind==="payment"?"payment":"adjustment")+" of "+money(c.delta)+" ・ "+(c.state==="awaiting"?"awaiting confirmation":"unconfirmed")+" (not deducted)."),
    ...(demoContext?.questions?.length?["Please clarify: "+demoContext.questions.join(", ")+"."]:[]),
    "Provisional remaining: " + money(sum("remaining")),
    hasOpenItems
      ? "Open checks remain. Unconfirmed items are not deducted."
      : "Please compare this preview with the original expense and payment records.",
    "This is my local preview only. Nothing has changed in our shared records.",
    "No bank verification, money movement, group-wide settlement or app sync.",
  ].join("\n");
}
