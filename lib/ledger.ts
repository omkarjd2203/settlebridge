import { z } from "zod";
export const max = 999999999;
export function paise(s: string) {
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(s.trim());
  if (!m) return 0;
  return Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0"));
}
export function money(n: number) {
  return (
    "₹" +
    (n / 100).toLocaleString("en-IN", {
      minimumFractionDigits: n % 100 ? 2 : 0,
    })
  );
}
export const sensitive = (s: string) =>
  /@|\b(?:otp|password|passcode|pin|utr|ifsc|credentials?|api[ _-]?key|transaction id)\b|gsk_|(?:\d[\s().+-]*){9}|(?:account|a\/c|ifsc|otp|pin|password)\s*[:#=-]?\s*\w*\d|https?:\/\//i.test(
    s,
  );
const safe = (n: number) =>
  z
    .string()
    .max(n)
    .refine((s) => !sensitive(s));
const amount = z.number().int().positive().max(max);
const id = z.string().regex(/^[A-Z]\d{1,3}$/);
const friend = z.string().regex(/^Friend [A-Z]$/);
export const row = z.strictObject({
  id,
  friend,
  label: safe(40).refine((s) => !!s.trim()),
  amount,
  date: z
    .union([z.literal(""), z.iso.date()])
    .refine(
      (d) => d <= new Date(Date.now() + 19800000).toISOString().slice(0, 10),
    ),
  recorded: safe(120),
  ready: z.enum([
    "Unknown",
    "Agreed and current",
    "Needs clarification",
    "Funds unavailable",
  ]),
});
const tagKey=(text:string)=>text.normalize("NFKC").toLowerCase().replace(/\b(?:google\s*pay|gpay)\b/g,"upi").replace(/\bgrey\b/g,"gray").replace(/\bcolour\b/g,"color").replace(/[^a-z0-9]/g,"");
export function validReceiptTag(value:string){
 return /^[a-z][a-z0-9 ._-]{2,23}$/i.test(value) && !sensitive(value) &&
   tagKey(value).length>=3 && !/\d{5}/.test(tagKey(value)) && !/^(?:none|unknown|upi|cash|gpay|receipt|test|na)$/.test(tagKey(value));
}
const event = z.strictObject({
  id,
  friend,
  amount,
  context: safe(60).refine((s) => !!s.trim()),
  received: z.literal(true),
  excluded: z.literal(true),
  confirmed: z.literal(true),
  distinct: z.boolean(),
  scope: z.strictObject({ group: z.uuid(), direction: z.enum(["owed","incoming"]) }).optional(),
  method: z.enum(["UPI","Cash","Bank transfer","Other"]).optional(),
  recordedAt: z.iso.datetime().optional(),
  paidAt: z.iso.datetime({local:true,precision:-1}).refine(s => !s.endsWith("Z") && Date.parse(s)<=Date.now()).optional(),
  receiptTag: safe(24).refine(validReceiptTag).optional(),
  separateConfirmed: z.literal(true).optional(),
  parts: z.array(z.strictObject({ id, amount })).min(1).max(10),
});
export type Row = z.infer<typeof row>;
export type Payment = z.infer<typeof event>;
// Descriptions identify a payment only within a recipient and amount. Formatting
// and reordered words must not create a new payment identity.
export function paymentDescriptionKey(text: string) {
  const normalized = text.normalize("NFKC").toLowerCase()
    .replace(/\b(?:gpay|google\s*pay)\b/g,"upi")
    .replace(/\b(mon|tue|wed|thu|fri|sat|sun)\b/g,d=>({mon:"monday",tue:"tuesday",wed:"wednesday",thu:"thursday",fri:"friday",sat:"saturday",sun:"sunday"}[d]??d));
  const words = normalized.match(/[\p{L}\p{N}]+/gu) ?? [];
  const filler = new Set(["i", "we", "on", "via", "by", "through", "paid", "sent", "received", "payment", "the", "a"]);
  const meaningful = words.filter(word => !filler.has(word));
  return (meaningful.length ? meaningful : words).sort().join(" ");
}
export function samePaymentDescription(a: string, b: string) {
  const compact = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const key = paymentDescriptionKey(a);
  return compact(a) === compact(b) || (!!key && key === paymentDescriptionKey(b));
}
export function earlierMatchingPayment(
  events: Payment[], friend: string, amount: number, context: string,
) {
  return events.find(e => e.friend === friend && e.amount === amount &&
    samePaymentDescription(e.context, context));
}


type PaymentIdentity = Pick<Payment,"friend"|"amount"|"context"|"scope"|"receiptTag"|"paidAt">;
function sameScope(a: PaymentIdentity,b: PaymentIdentity){
 return a.scope?.group===b.scope?.group && a.scope?.direction===b.scope?.direction;
}
// An event belongs to one session ledger. A row allocation never changes its identity.
export function duplicateRisk(events:Payment[], next:PaymentIdentity){
 const person=events.filter(e=>sameScope(e,next)&&e.friend===next.friend);
 const sameTag=(e:Payment)=>!!next.receiptTag&&!!e.receiptTag&&tagKey(next.receiptTag)===tagKey(e.receiptTag);
 const related=person.filter(e=>e.amount===next.amount||sameTag(e));
 const match=related.find(e=>sameTag(e)|| (!!next.paidAt&&next.paidAt===e.paidAt) ||
    (next.context.trim()&&samePaymentDescription(e.context,next.context)));
 return {person,related,match,high:related.length>0,
   distinguished:!match&&!!(next.paidAt||next.receiptTag)};
}

export const correction = z.strictObject({
  id,
  reason: z.enum(["Agreed exclusion", "Prior contribution"]),
  amount,
  agreed: z.literal(true),
  excluded: z.literal(true),
});
export type Correction = z.infer<typeof correction>;
export function reconcile(
  rows: Row[],
  events: Payment[],
  corrections: Correction[] = [],
) {
  const remaining = new Map(rows.map((r) => [r.id, r.amount]));
  const used = new Set<string>();
  const prior: Payment[] = [];
  if (
    !z.array(row).min(1).max(10).safeParse(rows).success ||
    remaining.size !== rows.length
  )
    throw Error("Check labels, original dates and recorded amounts.");

  const revised = new Set<string>();
  for (const c of corrections) {
    const n = remaining.get(c.id);
    if (
      !correction.safeParse(c).success ||
      n === undefined ||
      revised.has(c.id) ||
      c.amount > n
    )
      throw Error(
        "Check agreement, prior inclusion and reduction. Only one correction per balance.",
      );
    revised.add(c.id);
    remaining.set(c.id, n - c.amount);
  }
  if (events.length > 20) throw Error("Review up to 20 payments.");
  const pending = events.map((e) => {
    if (!event.safeParse(e).success || used.has(e.id))
      throw Error("Check payment details and confirmations.");
    used.add(e.id);
    if(prior.length&&!sameScope(prior[0],e))throw Error("Review only one group and direction at a time.");
    const risk=duplicateRisk(prior,e);
    if(risk.match)throw Error("Possible duplicate. This payment matches an earlier record.");
    if(risk.high&&(!e.distinct||!e.separateConfirmed||!risk.distinguished))
      throw Error("Possible duplicate. Confirm a different payment with its date and time or separate receipt label.");
    if (
      (e.parts.some((p) => revised.has(p.id)) ||
        rows.some((r) => r.friend === e.friend && r.recorded.trim())) &&
      !e.distinct
    )
      throw Error("Possible duplicate. Check existing records and identify a separate payment.");
    prior.push(e);
    let left = e.amount;
    const targets = new Set();
    for (const p of e.parts) {
      const balance = remaining.get(p.id);
      if (
        balance === undefined ||
        targets.has(p.id) ||
        rows.find((r) => r.id === p.id)?.friend !== e.friend ||
        p.amount > balance ||
        p.amount > left
      )
        throw Error(
          "Check the friend and amounts. Stay within the payment and available balance.",
        );
      remaining.set(p.id, balance - p.amount);
      left -= p.amount;
      targets.add(p.id);
    }
    return left;
  });
  const lines = rows.map((r) => ({
    id: r.id,
    recorded: r.amount,
    correction: corrections.find((c) => c.id === r.id)?.amount ?? 0,
    adjustment:
      r.amount -
      remaining.get(r.id)! -
      (corrections.find((c) => c.id === r.id)?.amount ?? 0),
    remaining: remaining.get(r.id)!,
    readiness: r.ready,
  }));
  return { lines, pending, total: lines.reduce((s, r) => s + r.remaining, 0) };
}
export const snapshot = z
  .strictObject({
    mode: z.enum(["Before I settle", "Reconcile a payment already made"]),
    role: z.enum(["I owe money", "I am reviewing money owed to me"]),
    rows: z.array(row).min(1).max(10),
    note: safe(900),
    corrections: z.array(correction).max(10).optional(),
    concern: z.boolean().optional(),
    answers: z
      .array(
        z.strictObject({
          id: z.string().regex(/^Q[1-6]$/),
          question: safe(180),
          targets: z.array(id).max(10).optional(),
          answer: safe(160).min(1),
        }),
      )
      .max(6)
      .refine((a) => a.every((q, i) => q.id === "Q" + (i + 1))),
    events: z.array(event).max(20),
    consent: z.literal(true),
  })
  .refine((v) => {
    try {
      reconcile(v.rows, v.events, v.corrections);
      for (const { targets } of v.answers) {
        if (
          targets &&
          (new Set(targets).size !== targets.length ||
            targets.some((id) => !v.rows.some((r) => r.id === id)))
        )
          return false;
      }
      return true;
    } catch {
      return false;
    }
  });
export type Snapshot = z.infer<typeof snapshot>;
export const sample: Row[] = ["Accommodation", "Transport", "Dinner"].map(
  (label, i) => ({
    id: ["H1", "T1", "D1"][i],
    friend: i ? "Friend B" : "Friend A",
    amount: [450000, 150000, 100000][i],
    label,
    date: "",
    recorded: "",
    ready: "Unknown",
  }),
);
export const example =
  "I sent A 2.8k towards hotel, and gave B ₹500 cash, might be taxi or dinner. I don't know if cash was included. I agreed to the original shares but waiting for final driver charge.";


// Session-only audit information. These are display records, not ledger
// adjustments, and are deliberately not part of the provider snapshot.
export type ReviewState = "proposed" | "awaiting" | "confirmed";
export type ReviewChange = {
  rowId: string;
  kind: "payment" | "correction";
  state: ReviewState;
  original: number;
  before: number;
  delta: number;
  after: number;
  at: string;
  note: string;
  actionId?: string;
};
export const reviewStateLabel: Record<ReviewState, string> = {
  proposed: "Proposed adjustment",
  awaiting: "Awaiting friend confirmation",
  confirmed: "Agreed · local preview",
};
export function reviewChange(
  r: Row,
  before: number,
  delta: number,
  kind: ReviewChange["kind"],
  state: ReviewState,
  at: string,
  note = "",
  actionId?: string,
): ReviewChange | undefined {
  if (
    !row.safeParse(r).success ||
    !Number.isInteger(before) || before < 0 || before > r.amount ||
    !amount.safeParse(delta).success || delta > before ||
    !z.iso.datetime().safeParse(at).success ||
    !safe(120).safeParse(note).success
  ) return;
  return { rowId: r.id, kind, state, original: r.amount, before, delta,
    after: before - delta, at, note: note.trim(), actionId };
}
