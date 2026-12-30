import { useState } from "react";
import {
  money,
  correction,
  type Row,
  type Correction as Change,
} from "../lib/ledger";
import { inputPaise } from "./amountInput";
export default function Correction({
  rows,
  guided,
  exclusion,
  item,
  lunch,
  report,
  save,
}: {
  rows: Row[];
  guided: boolean;
  exclusion: boolean;
  item: string;
  lunch: boolean;
  report: (s: string) => void;
  save: (c: Change) => void;
}) {
  const [id, select] = useState(rows.length === 1 ? rows[0].id : ""),
    [text, amount] = useState(""),
    [reason, choose] = useState(exclusion ? "Agreed exclusion" : ""),
    [belongs, answer] = useState("");
  const canApply = belongs === "yes" && (!guided || !!item.trim());
  const row = rows.find((r) => r.id === id),
    n = inputPaise(text);
  const valid = row && n > 0 && n <= row.amount;
  const form = (
    <>
      <p>
        Only subtract an item if it was included in this bill and everyone affected agrees.
      </p>
      <form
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
          if (canApply && valid && c.success) save(c.data);
        }}
      >
        <label hidden={rows.length === 1}>
          Affected balance
          <select
            required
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
                {r.label} · {r.friend}
              </option>
            ))}
          </select>
        </label>
        <label hidden={exclusion}>
          Reason
          <select
            required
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
          Proposed reduction (₹, if known)
          <input
            required
            inputMode="decimal"
            value={text}
            onChange={(e) => {
              amount(e.target.value);
              if(belongs!=="no"&&belongs!=="unknown")report(
                "The proposed reduction hasn’t been confirmed. Check the amount and agreement.",
              );
            }}
          />
        </label>
        {row && (
          <label>
            {lunch
              ? "Was lunch included in this expense?"
              : "Was this item included in this expense?"}
            <select
              required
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
          <p role="status">
            {valid
              ? "If confirmed, " + money(row.amount - n) + " would remain."
              : "Check the price. Enter a positive amount within this expense to continue."}
          </p>
        )}
        {canApply && (
          <div key={JSON.stringify([id, text, reason, belongs, item])}>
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
