import { money, reviewStateLabel, type ReviewChange, type Row } from "../lib/ledger";

import {useDemoNames} from "./DemoNames";

export function ChangeCard({ change, row, remove }: {
  change: ReviewChange; row: Row; remove?: () => void;
}) {
  const {name} = useDemoNames();
  return (
    <article className={"change-card " + change.state}>
      <div className="line">
        <b>{row.label} · {name(row.friend)}</b>
        <span className="change-state">{reviewStateLabel[change.state]}</span>
      </div>
      <dl>
        <div><dt>Recorded outstanding</dt><dd>{money(change.original)}</dd></div>
        {change.before !== change.original && <div><dt>Before this change</dt><dd>{money(change.before)}</dd></div>}
        <div><dt>{change.kind === "payment" ? "Repayment" : "Share reduction"}</dt><dd>−{money(change.delta)}</dd></div>
        <div><dt>{change.state === "confirmed" ? "Balance after this confirmation" : "Balance if confirmed"}</dt><dd>{money(change.after)}</dd></div>
      </dl>
      <p><time dateTime={change.at}>{new Date(change.at).toLocaleString("en-IN", {dateStyle:"medium", timeStyle:"short"})}</time>{change.note && " · " + name(change.note)}</p>
      <p>{change.state === "confirmed" ? "Confirmed by you, not synced." : "Not applied. No request sent."}</p>
      {remove && <button type="button" onClick={remove}>Dismiss proposal</button>}
    </article>
  );
}
export default function ReviewHistory({ rows, changes, remove }: {
  rows: Row[]; changes: ReviewChange[]; remove: (change: ReviewChange) => void;
}) {
  const matching = changes.filter(c => rows.some(r => r.id === c.rowId));
  if (!matching.length) return null;
  return <div className="change-history" aria-label="Local review history">
    <h3>Review history</h3>
    <p>Session only. Recorded amounts never change here.</p>
    {matching.map(c => <ChangeCard key={c.kind + c.rowId + (c.actionId ?? "")} change={c}
      row={rows.find(r => r.id === c.rowId)!} remove={c.state === "confirmed" ? undefined : () => remove(c)} />)}
  </div>;
}
