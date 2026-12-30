import { money } from "../lib/ledger";
import type { GroupRecord } from "./trips";

export default function GroupStatus({ record }: { record?: GroupRecord }) {
  if (!record)
    return (
      <div className="group-status">
        <p>Original expense total · Unknown</p>
        <p>Original payer · Unknown</p>
        <p>Participant shares, payment status and progress · Unknown</p>
      </div>
    );
  const { payer, shares } = record;
  const covered = shares.filter(
    (s) => s.status === "Own share covered" || s.status === "Recorded paid",
  ).length;
  return (
    <div className="group-status">
      <div className="line">
        <b>Original expense total</b>
        <strong>{money(shares.reduce((sum, s) => sum + s.amount, 0))}</strong>
      </div>
      <p>Paid originally by {payer}</p>
      <div className="line">
        <b>
          {covered} of {shares.length} shares covered
        </b>
        <small>Demo records</small>
      </div>
      <progress
        aria-label="Recorded shares covered"
        max={shares.length}
        value={covered}
      />
      {shares.map((s) => (
        <div className="share-row" key={s.person}>
          <b>{s.person}</b>
          <span>{s.status}</span>
          <strong>{money(s.amount)}</strong>
        </div>
      ))}
      <p>Recorded status only. Local previews don’t change these shares.</p>
    </div>
  );
}
