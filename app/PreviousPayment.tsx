import { useState } from "react";
import {
  money,
  earlierMatchingPayment,
  reviewChange,
  type ReviewChange,
  sensitive,
  type Row,
  type Payment,
  type Correction,
  type reconcile,
} from "../lib/ledger";
import { outsideScope } from "./trips";
import { inputPaise } from "./amountInput";
import {useDemoNames} from "./DemoNames";

type Props = {
  trip: string;
  outgoing: boolean;
  rows: Row[];
  current?: Row;
  friend: string;
  review: ReturnType<typeof reconcile>;
  events: Payment[];
  corrections: Correction[];
  opposite: { row: Row; remaining: number }[];
  changeFriend: (s: string) => void;
  save: (payment: Omit<Payment, "id">) => void;
  leave: (amount: number, reason: string, changes: ReviewChange[]) => void;
};
const currencyError =
  "Enter a positive rupee amount, such as ₹4,000 or 400.50, below ₹1 crore.";

export default function PreviousPayment({
  trip,
  outgoing,
  rows,
  current,
  friend,
  review,
  events,
  corrections,
  opposite,
  changeFriend,
  save,
  leave,
}: Props) {
  const {name: displayName, canonical} = useDemoNames();
  const [paid, setPaid] = useState("");
  const [description, identify] = useState("");
  const [method, setMethod] = useState("");
  const [allocations, allocate] = useState<Record<string, string>>({});
  const [timing, clarify] = useState("");
  const [error, warn] = useState("");
  const amount = inputPaise(paid);
  const recipients = [...new Set(rows.map((r) => r.friend))];
  const matches = rows.filter(
    (r) => r.friend === friend && (!current || current.id === r.id),
  );
  const single = matches.length === 1;
  const fields = matches.map((r) => {
    const remaining = review.lines.find((l) => l.id === r.id)!.remaining;
    const suggested =
      single && amount && remaining
        ? String(Math.min(amount, remaining) / 100)
        : "";
    const text = allocations[r.id] ?? suggested;
    const value = inputPaise(text);
    return { r, remaining, text, value };
  });
  const parts = fields
    .filter((f) => f.value)
    .map((f) => ({ id: f.r.id, amount: f.value }));
  const assigned = parts.reduce((n, p) => n + p.amount, 0);
  const rest = amount - assigned;
  const invalid = fields.some(
    (f) => f.text !== "" && (!f.value || f.value > f.remaining),
  );
  const recipientsRows = fields.filter((f) => f.value).map((f) => f.r);
  // Interpret only explicit timing phrases here. Preserve the original identifier
  // for the ledger's duplicate check and keep the existing scope guard on all other text.
  const purpose = canonical(description).replace(
    /\b(?:during|at|around|before|after)\s+(?:(?:my|our|the)\s+)?(?:breakfast|lunch|dinner)(?:\s*time)?\b/gi,
    " ",
  );
  const meal = (purpose.match(/\b(?:breakfast|lunch|dinner)\b/gi) ?? [])
    .map((m) => m.toLowerCase())
    .find((m) =>
      !new RegExp("\\bfor\\s+(?:(?:the|our|my)\\s+)?" + m + "\\b", "i").test(purpose) &&
      !matches.some((r) => new RegExp("\\b" + m + "\\b", "i").test(r.label)),
    );
  const ambiguous = !!meal;
  const checkText =
    meal && timing === "time"
      ? purpose.replace(new RegExp("\\b" + meal + "\\b", "gi"), " ")
      : purpose;
  const wrong = outsideScope(
    checkText,
    trip,
    recipientsRows.length ? recipientsRows : matches,
  );
  const previous = events.filter(e => e.friend === friend).sort((a,b) => Number(b.amount === amount) - Number(a.amount === amount));
  const matching = amount && description.trim()
    ? earlierMatchingPayment(previous, friend, amount, canonical(description)) : undefined;
  const priorCorrections = corrections.filter(c => rows.some(r => r.id === c.id && r.friend === friend));
  const priorRecords = rows.filter(r => r.friend === friend && r.recorded.trim());
  const oppositeMatches = opposite.filter(x => x.row.friend === friend);
  const distinct =
    previous.length > 0 ||
    priorCorrections.length > 0 || priorRecords.length > 0;
  function problem(f: FormData) {
    if (!matches.length)
      return "Choose an existing person and expense. A payment to someone else cannot reduce this balance.";
    if (!amount || invalid) return currencyError;
    if (!description.trim() || sensitive(description))
      return "Use a short payment description without private details.";
    if (ambiguous && timing !== "time")
      return "Check which expense the payment covered. If it was for " + meal + ", review that expense separately.";
    if (wrong)
      return "Check the trip, person and expense. A different payment cannot reduce this balance.";
    if (!assigned) return "Choose an expense and enter the amount it covered.";
    if (rest < 0) return "The amounts assigned exceed the payment.";
    if (f.get("included") === "counted")
      return "This payment was already counted. It cannot be deducted again.";
    if (f.get("receipt") !== "yes")
      return "Check that the payment was received. The recorded amount stays unchanged until receipt is confirmed.";
    if (f.get("included") !== "yes")
      return "Check whether the payment is already counted. Only a payment left out of the recorded balance can reduce it.";
    if (matching) return "Possible duplicate: this amount and description match an earlier payment. Rewording the same payment cannot reduce the balance again.";
    if (distinct && !f.has("distinct"))
      return "Confirm that this is a separate payment.";
    if (rest && !f.has("remainder"))
      return "Confirm that " + money(rest) + " will stay unassigned.";
    if (f.get("confirm") !== "yes")
      return "Confirm the payment and the expense amounts before applying them.";
    return "";
  }
  return (
    <form
      className="payment"
      autoComplete="off"
      noValidate
      onChange={() => warn("")}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const issue = problem(f);
        if (issue) return warn(issue);
        save({
          friend,
          amount,
          parts,
          context: canonical(description),
          received: true,
          excluded: true,
          confirmed: true,
          distinct: f.has("distinct"),
        });
      }}
    >
      <label>
        {outgoing ? "Who did you pay?" : "Who paid you?"}
        <select
          value={friend}
          required
          onChange={(e) => changeFriend(e.target.value)}
        >
          <option value="">Choose a person</option>
          {recipients.map((name) => (
            <option key={name} value={name}>{displayName(name)}</option>
          ))}
          <option value="other">Someone else</option>
        </select>
      </label>
      {!matches.length ? (
        <p role="status">
          {friend === "other"
            ? "There’s no recorded balance for that person. Return to the group to check the right expense."
            : "Review each person’s payment separately."}
        </p>
      ) : (
        <>
          {oppositeMatches.length > 0 && (
            <aside className="opposite-balance" aria-label="Separate balance in the other direction">
              <b>Separate balance · {outgoing ? displayName(friend) + " owes you" : "You owe " + displayName(friend)} {money(oppositeMatches.reduce((sum,x) => sum + x.remaining,0))}</b>
              {oppositeMatches.map(({row,remaining}) => <p key={row.id}>{row.label} · {money(remaining)}{remaining !== row.amount && " local preview (recorded " + money(row.amount) + ")"}</p>)}
              <p>Not deducted from this payment. Review {outgoing ? "Money owed to me" : "I owe money"} separately from the trip.</p>
            </aside>
          )}
          <div className="payment-fields">
            <label>
              {outgoing ? "How much did you pay?" : "How much did you receive?"}{" "}
              (₹)
              <input
                name="paid"
                inputMode="decimal"
                required
                value={paid}
                aria-invalid={!!paid && !amount}
                onChange={(e) => {
                  setPaid(e.target.value);
                  if (single) allocate({});
                }}
              />
            </label>
            <label>
              Method (optional)
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="">Optional</option>
                <option>Cash</option>
                <option>Bank transfer</option>
                <option>UPI</option>
                <option>Other</option>
              </select>
            </label>
          </div>
          {paid && !amount && <p role="alert">{currencyError}</p>}
          <label>
            Identify this payment · when or how
            <input
              required
              maxLength={60}
              name="context"
              placeholder="Monday, during lunch"
              value={description}
              onChange={(e) => {
                identify(e.target.value);
                clarify("");
              }}
            />
          </label>
          <p>No real names or payment IDs.</p>
          {ambiguous && (
            <label>
              Does {meal} describe the time or the expense?
              <select value={timing} onChange={(e) => clarify(e.target.value)}>
                <option value="">I’m not sure</option>
                <option value="time">When the payment happened</option>
                <option value="expense">I paid for {meal}</option>
              </select>
            </label>
          )}
          {wrong && (!ambiguous || timing) && (
            <p role="alert">
              Check the trip, person and expense. If this was for another
              expense, leave it unresolved.
            </p>
          )}
          <h3>Which expense was this payment for?</h3>
          <p>
            {single
              ? "Suggested allocation — edit if needed."
              : "Enter a share for each expense this payment covered. Leave the others blank."}
          </p>
          {fields.map(({ r, text, value, remaining }) => (
            <div key={r.id}>
              <label className="assignment">
                <span>
                  {r.label} · {displayName(friend)}
                  <small>{money(remaining)} still owed</small>
                </span>
                <input
                  inputMode="decimal"
                  name={r.id}
                  placeholder="₹"
                  value={text}
                  aria-invalid={!!text && (!value || value > remaining)}
                  onChange={(e) =>
                    allocate({ ...allocations, [r.id]: e.target.value })
                  }
                />
              </label>
              {text && !value ? (
                <p role="alert">{currencyError}</p>
              ) : (
                value > remaining && (
                  <p role="alert">
                    Use no more than {money(remaining)} for {r.label}.
                  </p>
                )
              )}
            </div>
          ))}
          {rest < 0 && (
            <p role="alert">
              You’ve assigned {money(-rest)} more than the payment. Reduce the
              expense amounts.
            </p>
          )}
          {rest > 0 && !invalid && (
            <p className="caution">
              {money(rest)} isn’t assigned to an expense and won’t reduce your
              balance.
            </p>
          )}
          {amount > 0 && assigned > 0 && rest >= 0 && !invalid && !wrong &&
            (!ambiguous || timing === "time") && description.trim() &&
            !sensitive(description) && !matching && (
              <div className="payment-proposal" role="status">
                <b>Proposed adjustment · not applied</b>
                {fields.filter((f) => f.value > 0).map((f) => (
                  <div className="line" key={f.r.id}>
                    <span>{f.r.label} · {money(f.remaining)} − {money(f.value)}</span>
                    <strong>{money(f.remaining - f.value)} remaining</strong>
                  </div>
                ))}
                <p>Nothing has changed yet.</p>
              </div>
            )}
          <div
            key={JSON.stringify([
              paid,
              description,
              method,
              timing,
              allocations,
            ])}
          >
            <div className="checks">
              <label>
                {outgoing
                  ? "Did your friend receive this payment?"
                  : "Did you receive it?"}
                <select name="receipt">
                  <option>Unknown</option>
                  <option value="yes">Yes</option>
                  <option>No</option>
                </select>
              </label>
              <label>
                Has this payment already been counted in the recorded balance?
                <select name="included">
                  <option>Unknown</option>
                  <option value="yes">No, it was left out</option>
                  <option value="counted">Yes</option>
                </select>
              </label>
            </div>
            {distinct && (
              <div className="duplicate-review" aria-label="Earlier payment and balance records">
                <b>Check against earlier records</b>
                {previous.map(e => (
                  <article key={e.id} className={e === matching ? "matching-payment" : ""}>
                    <div className="line"><strong>{money(e.amount)}</strong><small>{e === matching ? "Same payment description" : e.amount === amount ? "Same amount" : "Earlier payment"}</small></div>
                    <p>{displayName(e.context)} · Already applied to this local preview</p>
                    <p>{e.parts.map(p => (rows.find(r => r.id === p.id)?.label ?? "Expense") + " · " + money(p.amount)).join("; ")}</p>
                  </article>
                ))}
                {priorCorrections.map(c => <p key={c.id}>Agreed correction · {rows.find(r => r.id === c.id)?.label} · {money(c.amount)}</p>)}
                {priorRecords.map(r => <p key={r.id}>{r.label} · Recorded payment note: {displayName(r.recorded)}</p>)}
                {matching ? <p className="caution">This looks like the same payment, even if the words were reordered. It cannot be applied again. Check your earlier entry or identify a genuinely different payment.</p> :
                  <p>Check the original receipts before confirming a separate payment. Do not rename the same payment to count it again.</p>}
                <label className="check distinct">
                  <input type="checkbox" name="distinct" disabled={!!matching} />I checked this is a
                  separate payment.
                </label>
              </div>
            )}
            {rest > 0 && (
              <label className="check">
                <input type="checkbox" name="remainder" />
                Leave {money(rest)} unassigned for review.
              </label>
            )}
            <label className="check">
              <input type="checkbox" value="yes" name="confirm" />I confirm this{" "}
              {method ? method.toLowerCase() + " " : ""}payment{" "}
              {amount ? "of " + money(amount) : ""} for {trip} and the amounts
              assigned above.
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary">Apply to preview</button>
        </>
      )}
      <button
        type="button"
        onClick={(e) => {
          const f = new FormData(e.currentTarget.form!);
          const changes = amount && assigned && rest >= 0 && !invalid && !wrong &&
            (!ambiguous || timing === "time") && description.trim() &&
            !sensitive(description) && !matching && f.get("included") !== "counted"
            ? fields.flatMap(({r, remaining, value}) => {
                const c = reviewChange(r, remaining, value, "payment",
                  f.get("receipt") !== "yes" ? "awaiting" : "proposed",
                  new Date().toISOString(), canonical(description));
                return c ? [c] : [];
              }) : [];
          leave(amount, problem(f) || "This payment was left open for review.", changes);
        }}
      >
        Leave unresolved
      </button>
    </form>
  );
}
