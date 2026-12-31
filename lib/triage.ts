import type { Snapshot } from "./ledger";
export function gate(
  v: Pick<Snapshot, "rows" | "note" | "mode" | "concern" | "answers">,
) {
  const text = v.note.trim();
  const issue =
    v.concern ||
    v.answers.length ||
    v.rows.some(
      (r) => r.recorded.trim() || r.ready === "Needs clarification",
    ) ||
    v.mode === "Reconcile a payment already made";
  if (
    !issue &&
    v.rows.some((r) => r.ready === "Funds unavailable") &&
    v.rows.every((r) =>
      ["Funds unavailable", "Agreed and current"].includes(r.ready),
    ) &&
    (!text || /^(no funds|funds unavailable|can['’]t pay)[.!]?$/i.test(text))
  )
    return "funds";
  if (
    !issue &&
    v.rows.every((r) => r.ready === "Agreed and current") &&
    (!text || /^(all clear|all agree and no discrepancy)[.!]?$/i.test(text))
  )
    return "clean";
  return text || v.rows.some((r) => r.recorded.trim()) ? "review" : "clarify";
}
export const prompts = {
  "attribution unclear":
    "Whose obligation did this transfer cover, and how were you involved?",
  "record overlap": "Which existing record includes this transfer?",
  "allocation choice": "Which of these expenses did the transfer cover?",
  "incoming receipt": "Have you checked that you received this payment?",
  "reported payment": "Did the recipient confirm receiving this payment?",
  "possible duplicate":
    "Is this payment already included in the outstanding amount?",
  "inclusion unknown":
    "Is this payment already included in the outstanding amount?",
  exclusion: "Which item and reduction did everyone agree to exclude?",
  "prior contribution":
    "How much of the prior contribution was agreed as a reduction?",
  "allocation unclear": "Which expense and friend does this relate to?",
  "finalization unknown": "Is the final charge known?",
  "conflicting information": "Which trip and friend does this relate to?",
  "planned payment": "Was this a completed payment or a plan?",
  refund: "Is the refund reflected in the current amount?",
  "agreement unclear": "What share was agreed?",
  other: "What is still unclear about this expense?",
  "funds or timing": "Is there a separate balance discrepancy?",
  "no blocker": "Is there a separate balance discrepancy?",
  adjustment: "What reduction was agreed?",
} as const;
export type Issue = Exclude<
  keyof typeof prompts,
  "incoming receipt" | "record overlap" | "allocation choice"
>;
export const signals: [Issue, RegExp][] = [
  ["possible duplicate", /already|counted|duplicate|included/i],
  [
    "exclusion",
    /exclude|skip|didn.t (?:eat|join|have|take|participate)|left out|wasn.t there|nahi (?:khaya|gaya|aaya|liya)|not part of/i,
  ],
  [
    "prior contribution",
    /paid for .+ separately|upfront|contribut|advance|\bdeposit\b/i,
  ],
  [
    "allocation unclear",
    /entire group|one person.s share|\b[A-Z]\d+ (?:or|ya) [A-Z]\d+|which|unclear|unknown|(?:taxi|cab|train)\s+(?:or|ya)\b|not sure|pata nahi|kaunsa|kis expense/i,
  ],
  [
    "finalization unknown",
    /not (?:been )?finali[sz]ed|final charge|final driver|(?:charge|bill|fare|cost) (?:is )?pending/i,
  ],
  [
    "agreement unclear",
    /\b(?:disagree with (?:my |the )?(?:share|split)|share doesn.t look right|share (?:is )?(?:too high|too low|unfair|incorrect|wrong)|wrong split|split (?:wrong|galat|incorrect)|share (?:wrong|galat|incorrect)|hisab galat|hisaab galat)\b/i,
  ],
  ["refund", /refund/i],
  ["planned payment", /\bwill\b|tomorrow|plan/i],
  ["funds or timing", /no funds|funds unavailable/i],
  [
    "reported payment",
    /\b(sent|paid|gave|received|transferred|cash|bheja|bhej diya|de diya|mila|upi kiya)\b/i,
  ],
];
