import { useState } from "react";
import {
  money,
  correction,
  reviewChange,
  sensitive,
  type ReviewChange,
  type Row,
  type Correction as Change,
} from "../lib/ledger";
import { inputPaise } from "./amountInput";
import {useDemoNames} from "./DemoNames";
export default function Correction({
  rows,
  guided,
  exclusion,
  item,
  lunch,
  report,
  draft,
  save,
}: {
  rows: Row[];
  guided: boolean;
  exclusion: boolean;
  item: string;
  lunch: boolean;
  report: (s: string) => void;
  draft: (c: ReviewChange | undefined) => void;
  save: (c: Change, note: string) => void;
}) {
  const {name, canonical} = useDemoNames();
  const [id, select] = useState(rows.length === 1 ? rows[0].id : ""),
    [text, amount] = useState(""),
    [reason, choose] = useState(exclusion ? "Agreed exclusion" : ""),
    [belongs, answer] = useState(""),
    [reference, setReference] = useState("");
  const canApply = belongs === "yes" && (!guided || !!item.trim()) && !sensitive(item) && !sensitive(reference);
  const row = rows.find((r) => r.id === id),
    n = inputPaise(text);
  const valid = row && n > 0 && n <= row.amount;
  const why = !row ? "Choose the affected expense." :
    !reason ? "Choose a reason for the correction." :
    guided && !item.trim() ? "Describe the item to be removed or corrected above." :
    !text.trim() ? "Enter the exact agreed reduction to apply. If it is unknown, use View balance to leave this unresolved." :
    !valid ? "Enter a positive amount no higher than the recorded outstanding balance." :
    sensitive(item) || sensitive(reference) ? "Use anonymous details without payment identifiers." :
    belongs !== "yes" ? "Confirm that this item was included in the expense before applying." : "";
  const form = (
    <>
      <p>
        Only subtract an item if it was included in this bill and everyone affected agrees.
      </p>
      <form
        onChange={(e) => {
          const f = new FormData(e.currentTarget);
          const r = rows.find(x => x.id === f.get("balanceId"));
          const n = inputPaise(String(f.get("reduction") ?? ""));
          const included = f.get("belongs");
          const ref = guided ? item : String(f.get("reference") ?? "");
          draft(r && f.get("reason") && !sensitive(ref) && (!guided || item.trim()) && included !== "no"
            ? reviewChange(r, r.amount, n, "correction",
                included === "yes" && !f.has("agreed") ? "awaiting" : "proposed",
                new Date().toISOString(), canonical(ref))
            : undefined);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const c = correction.safeParse({
            id,
            reason,
            amount: n,
            agreed: data.has("agreed"),
            excluded: data.has("excluded"),
          });
          if (canApply && valid && c.success) save(c.data, canonical(guided ? item : reference));
        }}
      >
        <label hidden={rows.length === 1}>
          Affected balance
          <select
            required
            name="balanceId"
            value={id}
            onChange={(e) => {
              select(e.target.value);
              answer("");
              report("");
            }}
          >
            <option value="">Choose</option>
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} · {name(r.friend)}
              </option>
            ))}
          </select>
        </label>
        <label hidden={exclusion}>
          Reason
          <select
            required
            name="reason"
            value={reason}
            onChange={(e) => {
              choose(e.target.value);
              answer("");
              report("");
            }}
          >
            <option value="">Choose</option>
            {correction.shape.reason.options.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Proposed reduction (₹) · required to apply
          <input
            required
            inputMode="decimal"
            name="reduction"
            value={text}
            onChange={(e) => {
              amount(e.target.value);
              if(belongs!=="no"&&belongs!=="unknown")report(
                "The proposed reduction hasn’t been confirmed. Check the amount and agreement.",
              );
            }}
          />
        </label>
        {!guided && <label>
          Reference or note (optional)
          <input maxLength={80} name="reference" value={reference}
            placeholder="For example, train advance"
            onChange={e => setReference(e.target.value)} />
        </label>}
        {!guided && sensitive(reference) && <p role="alert">Use an anonymous note without payment identifiers.</p>}
        {row && (
          <label>
            {lunch
              ? "Was lunch included in this expense?"
              : "Was this item included in this expense?"}
            <select
              required
              name="belongs"
              value={belongs}
              onChange={(e) => {
                answer(e.target.value);
                report(
                  e.target.value === "no"
                    ? "This item belongs to another expense. Return to the group and review that expense."
                    : e.target.value === "yes"
                      ? "The reduction still needs an agreed amount and confirmation."
                      : "The item may not belong to this expense. Check the original bill before deducting it.",
                );
              }}
            >
              <option value="">Choose</option>
              <option value="yes">Yes</option>
              <option value="no">No, it belongs to another expense</option>
              <option value="unknown">I&apos;m not sure</option>
            </select>
          </label>
        )}
        {belongs === "no" && (
          <p role="status">
            No deduction. Return to the group and review the other expense.
          </p>
        )}
        {belongs === "unknown" && (
          <p role="status">
            Nothing changes yet. Check the original bill first.
          </p>
        )}
        {row && belongs === "yes" && (
          <div className="payment-proposal" role="status">
            <b>Proposed adjustment · not applied</b>
            {valid ? <>
              <div className="line"><span>Recorded outstanding</span><strong>{money(row.amount)}</strong></div>
              <div className="line"><span>Share reduction</span><strong>−{money(n)}</strong></div>
              <p>{"If confirmed, " + money(row.amount - n) + " would remain."}</p>
              <p>Wait for everyone affected to agree before applying.</p>
            </> : <p>Check the price. Enter a positive amount within this expense to continue.</p>}
          </div>
        )}
        {canApply && (
          <div key={JSON.stringify([id, text, reason, belongs, item, reference])}>
            <label className="check">
              <input type="checkbox" required name="agreed" />
              Everyone affected agreed to this new amount.
            </label>
            <label className="check">
              <input type="checkbox" required name="excluded" />
              This reduction has not already been counted.
            </label>
          </div>
        )}
        {why && <p className="correction-requirement" role="status">{why}</p>}
        <button className="analyze" disabled={!valid || !canApply || !reason}>
          Apply agreed correction
        </button>
      </form>
    </>
  );
  return guided ? (
    form
  ) : (
    <details>
      <summary>Review an agreed reduction</summary>
      {form}
    </details>
  );
}
