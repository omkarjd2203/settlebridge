"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  RotateCcw,
  Plus,
  Info,
  Trash2,
  Download,
} from "lucide-react";
import {
  sensitive,
  type Correction,
  money,
  reconcile,
  reviewChange,
  type ReviewChange,
  row,
  type Row,
  type Payment,
  type Snapshot,
} from "../lib/ledger";
import { trips, type Trip, outsideScope, outsideReference, recordedQuestion } from "./trips";
import { DemoNames, useDemoNames, PersonAvatar } from "./DemoNames";
import { DestinationPhoto, PhotoCredits } from "./Destination";
import { inputPaise } from "./amountInput";
import { gate } from "../lib/triage";
import GroupStatus from "./GroupRecord";
import PreviousPayment from "./PreviousPayment";
import Evaluator from "./Evaluator";
import Blockers from "./Blockers";
import CorrectionForm from "./Correction";
import ReviewHistory from "./ReviewHistory";
import ReviewSummary from "./ReviewSummary";
import { reviewSummary } from "../lib/reviewSummary";
const paths = ["Before I settle", "Reconcile a payment already made"] as const;
const tasks = ["Review a balance", "Check a past payment"];
const roles = ["I owe money", "I am reviewing money owed to me"] as const;
const blank: Row = {
  id: "",
  label: "",
  amount: 0,
  date: "",
  recorded: "",
  friend: "Friend A",
  ready: "Unknown",
};
function totalFor(rows: Row[]) {
  return rows.length ? money(reconcile(rows, []).total) : "Not listed";
}
type Direction = "owed" | "incoming";
type DirectionLedger = { events: Payment[]; corrections: Correction[] };
function emptyLedgers(): Record<Direction, DirectionLedger> {
  return { owed: {events: [], corrections: []}, incoming: {events: [], corrections: []} };
}
type OppositeBalance = { row: Row; remaining: number };

import { useReviewCode } from "./AnalysisMode";
export default function Home() {
  const reviewCode = useReviewCode();
  const [group,setGroup]=useState("");
  const [trip, setTrip] = useState<Trip>();
  const [direction, switchTo] = useState<Direction>("owed");
  const [own, setOwn] = useState(false);
  const [visited, setVisited] = useState<Direction[]>([]);
  const [ledgers, setLedgers] = useState(emptyLedgers);
  function visit(d: Direction) {
    setVisited(old => old.includes(d) ? old : [...old, d]);
    switchTo(d);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".active-session h1")?.focus({preventScroll:true}));
  }
  const [mode, start] = useState<Snapshot["mode"]>(paths[0]);
  function enter(next: Trip, path: Snapshot["mode"]) {
    setGroup(crypto.randomUUID());
    setTrip(next);
    const d = next.incoming.length && !next.owed.length ? "incoming" : "owed";
    setVisited([d]);
    setLedgers(emptyLedgers());
    switchTo(d);
    start(path);
    window.scrollTo(0, 0);
  }
  function leave() {
    if (
      !confirm(
        "Leave this trip? All entries, drafts and local changes will be discarded.",
      )
    )
      return;
    setTrip(undefined);
    setOwn(false);
    window.scrollTo(0, 0);
  }
  return (
    <main>
      <header>
        <strong>
          <span className="bridge-mark" aria-hidden="true"><i/><i/><i/></span>
          SettleBridge <span>Simulation</span>
        </strong>

        {trip && (
          <button onClick={leave}>
            <RotateCcw />
            Reset
          </button>
        )}
      </header>
      {trip ? (
        <DemoNames enabled={!!trip.scenario}>
          {visited.map(d => {
            const other = d === "owed" ? "incoming" : "owed";
            const oppositeRows = trip[other];
            const oppositeLines = oppositeRows.length
              ? reconcile(oppositeRows, ledgers[other].events, ledgers[other].corrections).lines : [];
            const opposite: OppositeBalance[] = oppositeRows.map((r, i) => ({ row: r, remaining: oppositeLines[i].remaining }));
            return <div key={d} hidden={d !== direction} inert={d !== direction}
              className={"direction-session" + (d === direction ? " active-session" : "")}>
              <Session group={group}
                trip={trip}
                mode={mode}
                direction={d}
                leave={leave}
                changeDirection={visit}
                saveRows={(rows) => setTrip(old => old ? { ...old, [d]: rows } : old)}
                events={ledgers[d].events}
                setEvents={(events) => setLedgers(old => ({ ...old, [d]: {...old[d], events} }))}
                corrections={ledgers[d].corrections}
                revise={(corrections) => setLedgers(old => ({ ...old, [d]: {...old[d], corrections} }))}
                opposite={opposite}
              />
            </div>;
          })}
        </DemoNames>
      ) : own ? (
        <section className="own">
          <button
            onClick={() => {
              if (confirm("Discard this trip name?")) setOwn(false);
            }}
          >
            <ArrowLeft />
            Back
          </button>
          <h1>Review my own trip expenses</h1>
          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const name = String(f.get("trip")).trim();
              if (!name || sensitive(name))
                return alert(
                  "Use a short trip nickname without private details.",
                );
              enter(
                { name, scenario: "", owed: [], incoming: [] },
                (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                  "value",
                ) === "1"
                  ? paths[1]
                  : paths[0],
              );
            }}
          >
            <label>
              Trip name
              <input
                required
                maxLength={40}
                name="trip"
                placeholder="Weekend away"
              />
            </label>
            <p>
              Use a nickname. Enter existing balances only. No requests will be
              sent.
            </p>
            {paths.map((path, i) => (
              <button className={i ? "" : "primary"} key={path} value={i}>
                {tasks[i]}
              </button>
            ))}
          </form>
        </section>
      ) : (
        <>
          <div className="home-heading">
            <h1>Shared expense tracker</h1>
            <p>Choose a trip to review balances and resolve unclear expenses.</p>
            <Link href="/reviewer" style={{ color: "var(--blue)", textDecoration: "underline" }}>
              Research and AI evidence
            </Link>
          </div>
          <h2 className="demo-title">
            Demo trips <small>{reviewCode ? "Synthetic data · controlled AI review" : "Synthetic data · No live AI run"}</small>
          </h2>
          <div className="trips">
            {trips.map((t, i) => {
              const all = [...t.owed, ...t.incoming];
              return (
                <button
                  key={t.name}
                  className="path"
                  onClick={() =>
                    enter(t, i === 0 || i === 3 ? paths[1] : paths[0])
                  }
                >
                  <DestinationPhoto trip={t} />
                  <span className="trip-card-content">
                    <span className="trip-title"><b>{t.name} trip</b><ChevronRight size={19}/></span>
                    <span className="trip-meta">
                      {t.groupRecords?.length === 1 ? t.groupRecords[0].shares.length + " members · " : ""}
                      {all.length} recorded {all.length === 1 ? "expense" : "expenses"}
                    </span>
                    <span className="trip-scenario">{t.scenario}</span>
                    <span className="dues">
                      <span>You owe <strong>{totalFor(t.owed)}</strong></span>
                      <span>Owed to you <strong>{totalFor(t.incoming)}</strong></span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <button className="sample primary" onClick={() => setOwn(true)}>
            <Plus />
            Review my own trip expenses
          </button>
        </>
      )}
      <footer>
        Independent student research prototype · No money moves or external
        records change. Session only. Not affiliated with Google Pay.
        {!trip && <PhotoCredits />}
      </footer>
    </main>
  );
}

function Session({
  trip,
  mode,
  direction,
  leave,
  changeDirection,
  saveRows,
  group, events, setEvents, corrections, revise, opposite,
}: {
  group:string;
  trip: Trip;
  mode: Snapshot["mode"];
  direction: Direction;
  leave: () => void;
  changeDirection: (d: Direction) => void;
  saveRows: (rows: Row[]) => void;
  events: Payment[];
  setEvents: (events: Payment[]) => void;
  corrections: Correction[];
  revise: (corrections: Correction[]) => void;
  opposite: OppositeBalance[];
}) {
  const { name, canonical } = useDemoNames();
  const reviewCode = useReviewCode();
  const demo = !!trip.scenario,
    rows = trip[direction],
    role = roles[direction === "owed" ? 0 : 1];
  const [step, setStep] = useState(0);
  const sessionRef = useRef<HTMLFieldSetElement>(null);
  const [selected, select] = useState("");
  const [choice, choose] = useState<
    "correct" | "paid" | "issue" | "excluded" | "share" | "included"
  >();
  const current = rows.find((r) => r.id === selected);
  const scope = current ? [current] : rows;
  const suggestedFriend =
    current?.friend ??
    (new Set(rows.map((r) => r.friend)).size === 1 ? rows[0]?.friend : "") ??
    "";
  const record = trip.groupRecords?.find((group) => group.expense === current);

  function go(n: number) {
    setStep(n);
    requestAnimationFrame(() => {
      sessionRef.current?.querySelector("h1")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  const [manual, setManual] = useState(false),
    [edit, setEdit] = useState<Row | undefined>(
      !demo && !rows.length ? blank : undefined,
    ),
    [adding, add] = useState(false),
    [friend, pick] = useState("Friend A"),
    [note, write] = useState(""),
    [epoch, bump] = useState(0),
    [err, error] = useState(""),
    [serial, inc] = useState(
      () =>
        1 +
        Math.max(
          0,
          ...rows.map((r) =>
            r.id.startsWith("O") ? Number(r.id.slice(1)) : 0,
          ),
        ),
    ),
    [open, setOpen] = useState<string[]>([]);
  const [history, setHistory] = useState<ReviewChange[]>([]);
  const [acknowledged,acknowledge]=useState<string[]>([]);
  const [raised,setRaised]=useState<string[]>([]);
  function shareState(r:Row){
    const changes=history.filter(c=>c.rowId===r.id);
    if(changes.some(c=>c.state==="awaiting"))return "Awaiting friend confirmation";
    if(changes.some(c=>c.state==="proposed"))return "Needs clarification";
    if(raised.includes(r.id))return "Needs clarification";
    if(acknowledged.includes(r.id)||changes.some(c=>c.state==="confirmed"))return "Confirmed locally";
    if(r.ready==="Unknown")return demo&&trips.some(t=>[...t.owed,...t.incoming].includes(r))?"Needs clarification":"Not yet confirmed";
    return r.ready;
  }
  const [draftChange, setDraftChange] = useState<ReviewChange>();
  function remember(changes: ReviewChange[]) {
    setRaised(old=>old.filter(id=>!changes.some(c=>c.rowId===id&&c.state==="confirmed")));
    setHistory(old => [...old.filter(c => !changes.some(n =>
      c.state !== "confirmed" && c.kind === n.kind && c.rowId === n.rowId &&
      (n.state !== "confirmed" || n.kind === "correction" || (c.delta === n.delta && c.note === n.note)))), ...changes]);
  }
  function removeChange(c: ReviewChange) {
    setHistory(old => old.filter(x => x !== c));
    if (draftChange?.rowId === c.rowId && draftChange.kind === c.kind) setDraftChange(undefined);
  }
  const review = rows.length ? reconcile(rows, events, corrections) : undefined;
  const total = rows.length ? reconcile(rows, []).total : 0;
  const [foreignAnswer, flagAnswer] = useState(false);
  function refresh() {
    propose("");
    setDraftChange(undefined);
    flagAnswer(false);
    bump((x) => x + 1);
    error("");
  }
  function changeRows(next: Row[]) {
    if (
      (events.length || corrections.length || open.length || history.length) &&
      !confirm(
        "Changing records clears corrections, open items and confirmations. Continue?",
      )
    )
      return;
    setEvents([]);
    revise([]);
    setRaised([]);
    acknowledge([]);
    setHistory([]);
    setOpen([]);
    explain("");
    help(false);
    saveRows(next);
    select("");
    write("");
    choose(undefined);
    go(0);
    refresh();
    setEdit(undefined);
    add(false);
    inc(serial + 1);
  }
  const paying = adding && choice === "paid";
  const concern = !!open.length || !!events.length || !!corrections.length || history.some(c => c.state !== "confirmed");
  const decision = gate({ mode, rows: scope, note, concern, answers: [] });
  const warning = err && <p role="alert">{err}</p>;
  const guided = choice === "excluded" || choice === "share";
  const [problem, explain] = useState("");
  const [showHelp, help] = useState(false);
  const [proposal, propose] = useState("");
  const issue = choice !== "correct" && choice !== "paid";
  const lunch = /\blunch\b/i.test(note);
  // A meal can be part of a hotel bill. Ask about inclusion locally.
  // Keep the full mismatch check for payment entry and AI requests.
  const checkItem = (text: string) =>
    outsideScope(canonical(text).replace(/\blunch\b/gi, ""), trip.name, scope);
  // A component of a selected bill may be any item, not just lunch.
  // Still block foreign trips, people and obligation IDs. Inclusion and agreement
  // must be explicitly confirmed before any correction is applied.
  const itemConflict = guided && outsideReference(canonical(problem), trip.name, scope);
  const conflict = foreignAnswer || checkItem(note);
  const mismatch = conflict || outsideScope(canonical(note), trip.name, scope);
  const clarifyLunch = lunch && !conflict && mismatch;

  const recordedConflict = scope.some((r) =>
    outsideScope(canonical(r.recorded), trip.name, scope),
  );
  const changed = current
    ? review?.lines.some((l) => l.id === selected && l.remaining !== l.recorded)
    : review && review.total !== total;
  const expenseName = (id: string) =>
    rows.find((r) => r.id === id)?.label ?? "Expense";
  const line = review?.lines.find((l) => l.id === selected);
  function discardDraft() {
    return (
      !(choice || adding || note || edit) ||
      confirm(
        "Discard the current review draft? Your recorded balances and confirmed changes will stay.",
      )
    );
  }
  function begin(id: string) {
    if (id !== selected || !choice) {
      if (id !== selected && !discardDraft()) return;
      explain("");
      help(false);
      select(id);
      choose(undefined);
      write("");
      add(false);
      refresh();
    }
    go(id ? 4 : 1);
  }
  return (
    <fieldset ref={sessionRef} className={step === 0 && !edit && review ? "wide" : ""}>
      <div className="line progress">
        {step > 0 ? (
          <button
            onClick={() =>
              go(step === 4 ? 0 : step === 1 && current ? 4 : step - 1)
            }
          >
            <ArrowLeft />
            Back
          </button>
        ) : (
          <button onClick={leave}>
            <ArrowLeft />
            Change trip
          </button>
        )}
        <small>
          {demo ? "Demo · " : ""}
          {trip.name}
          {demo ? " trip" : ""}
        </small>
        {step > 0 && <button onClick={leave}>Change trip</button>}
      </div>
      <h1 tabIndex={-1}>
        {
          [
            trip.name + (demo ? " trip" : ""),
            "What doesn't look right?",
            guided
              ? direction === "owed" ? "Check your share" : "Check their share"
              : paying
                ? direction === "owed" ? "Check your payment" : "Check received payment"
                : choice === "correct" ? "Balance looks correct" : "Tell us what happened",
            changed ? "Your updated balance" : "Current balance",
            current?.label,
          ][step]
        }
      </h1>
      {step === 4 && current && line && (
        <section className="detail">
          <div className="detail-heading">
            <div>
              <small>{direction === "owed" ? "Your recorded outstanding" : "Recorded amount owed to you"}</small>
              <p className="total">{money(current.amount)}</p>
              <h2 className="person-heading"><PersonAvatar person={current.friend}/>{direction === "owed" ? "You owe " + name(current.friend) : name(current.friend) + " owes you"}</h2>
              <p className="recorded-date">{current.date && new Date(current.date + "T12:00:00").toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric"})}</p>
            </div>
            <DestinationPhoto trip={trip} className="detail-photo" />
          </div>
          {shareState(current) === "Agreed and current"
            ? <p className="status-agreed">Recorded share agreed</p>
            : <div className="clarification-card">
                <b>{shareState(current)}</b>
                <p>{shareState(current)==="Confirmed locally"?"You confirmed this in the local preview only.":shareState(current)==="Not yet confirmed"?"Recorded · No discrepancy reported.":recordedQuestion(trip, current)}</p>
              </div>}
          {current.recorded && <p>Already counted · {name(current.recorded)}</p>}
          {line.remaining !== line.recorded && (
            <div className="local-result">
              <span>Agreed · local preview (not the original record)</span>
              <strong>{money(line.remaining)} remaining</strong>
            </div>
          )}
          <div className="detail-action">
            <p>{!["Needs clarification","Awaiting friend confirmation"].includes(shareState(current)) ? (direction === "owed" ? "Already paid separately or unsure about your share?" : "Already received a payment separately or unsure about their share?") : "Review the issue without changing the recorded balance."}</p>
            <button className="primary" onClick={() => go(1)}>
              Review balance <ArrowRight />
            </button>
          </div>
          <GroupStatus record={record} />
          <ReviewHistory rows={[current]} changes={history} remove={removeChange} />
          <div className="directions-total">
            <span>
              Trip · You owe <b>{totalFor(trip.owed)}</b>
            </span>
            <span>
              Owed to you <b>{totalFor(trip.incoming)}</b>
            </span>
          </div>
          <p className="outside">
            Outside this simulation,{" "}
            {direction === "owed" ? "pay" : "check receipts"} in the original
            app. No bank verification here.
          </p>
        </section>
      )}
      {step > 0 && step !== 4 && step !== 3 && (
        <div className="context">
          <div>
            <small>
              {trip.name}
              {demo ? " trip · Demo" : ""}
            </small>
            <b>
              {current
                ? current.label + " · " + name(current.friend)
                : "All expenses"}
            </b>
            <p>
              {direction === "owed" ? "I owe money" : "Money owed to me"} ·
              Recorded
            </p>
            {current && (
              <p>
                {shareState(current)}
                {current.recorded && " · Counted: " + name(current.recorded)}
              </p>
            )}
          </div>
          <strong>{money(current?.amount ?? total)}</strong>
        </div>
      )}
      <div className={!edit && review ? "overview" : ""} hidden={step !== 0}>
        <div className="directions" role="group" aria-label="My role">
          {(["owed", "incoming"] as const).map((d) => (
            <button
              key={d}
              aria-pressed={d === direction}
              onClick={() => {
                if (d === direction) return;
                changeDirection(d);
                window.scrollTo(0, 0);
              }}
            >
              {d === "owed" ? "I owe money" : "Money owed to me"}
            </button>
          ))}
        </div>
        {!edit && (
          <div className="summary balance trip-balance">
            <div>
              {direction === "owed" ? "You owe" : "Owed to you"} · {review && review.total !== total ? "local preview" : "recorded"}
              <p className="total">{rows.length ? money(review!.total) : "Not listed"}</p>
              {review && review.total !== total && (
                <p>Before adjustments · {money(total)}</p>
              )}
            </div>
            <DestinationPhoto trip={trip} className="balance-photo" />
          </div>
        )}
        {!edit && review && rows.length > 1 && (
          <div className="group-review">
            <p>{direction === "owed" ? "Already paid separately or unsure about your share?" : "Already received a payment separately or unsure about their share?"}</p>
            <button className="next" onClick={() => begin("")}>
              Review balance across expenses <ArrowRight />
            </button>
          </div>
        )}
        <section>
          {edit ? (
            <p>
              Enter what’s still owed after payments already counted. Use
              nicknames only.
            </p>
          ) : (
            <h2>
              {rows.length
                ? "Recorded expenses"
                : "No recorded expenses in this direction"}
            </h2>
          )}
          {!edit &&
            rows.map((r, i) => {
              const l = review!.lines[i];
              return (
                <article key={r.id} className="expense">
                  <div className="line">
                    <b>{r.label}</b>
                    <strong>{money(r.amount)}</strong>
                  </div>
                  <div className="expense-person"><PersonAvatar person={r.friend}/><span>{name(r.friend)}{r.date && " · " + new Date(r.date + "T12:00:00").toLocaleDateString("en-IN", {day:"numeric",month:"short",year:"numeric"})}</span></div>
                  {shareState(r) === "Agreed and current" ? <p className="status-agreed confirmed">Agreed amount</p> :
                    <div className="expense-question">
                      <b>{shareState(r)}</b>
                      <p>{shareState(r)==="Not yet confirmed"?"Recorded · No discrepancy reported.":shareState(r)==="Confirmed locally"?"Original record unchanged.":recordedQuestion(trip, r)}</p>
                    </div>}
                  {history.some(c => c.rowId === r.id && c.state !== "confirmed") && (
                    <p className="pending-label">{history.some(c => c.rowId === r.id && c.state === "awaiting")
                      ? "Awaiting friend confirmation" : "Proposed adjustment"} · not applied</p>
                  )}
                  {!!(l.correction || l.adjustment) && (
                    <p className="confirmed">
                      User-confirmed local adjustment · {money(l.remaining)}{" "}
                      remaining
                    </p>
                  )}
                  <div className="line">
                    <button
                      aria-label={"Edit " + r.label + " " + name(r.friend)}
                      onClick={() => {
                        if (discardDraft()) {
                          setEdit(r);
                          add(false);
                          error("");
                          refresh();
                        }
                      }}
                    >
                      Edit
                    </button>
                    <button
                      aria-label={"View " + r.label + " with " + name(r.friend)}
                      onClick={() => begin(r.id)}
                    >
                      Expense details <ChevronRight />
                    </button>
                  </div>
                </article>
              );
            })}
          {edit ? (
            <form
              autoComplete="off"
              key={edit.id}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const v = row.safeParse({
                  ...Object.fromEntries(f),
                  recorded: canonical(String(f.get("recorded") ?? "")),
                  amount: inputPaise(String(f.get("amount"))),
                  id: edit.id || "O" + serial,
                });
                if (!v.success)
                  return error(
                    "Use anonymous labels, a valid date and a positive amount below ₹1 crore.",
                  );
                changeRows(
                  edit.id
                    ? rows.map((r) => (r.id === edit.id ? v.data : r))
                    : [...rows, v.data],
                );
              }}
            >
              <div className="fields">
                <label>
                  Friend
                  <select name="friend" defaultValue={edit.friend}>
                    {Array.from("ABCDEFGHIJ", (x) => (
                      <option key={x} value={"Friend " + x}>{name("Friend " + x)}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Expense
                  <input
                    required
                    name="label"
                    defaultValue={edit.label}
                    placeholder="Hotel"
                    maxLength={40}
                  />
                </label>
              </div>
              <label>
                Amount still owed (₹)
                <input
                  required
                  inputMode="decimal"
                  name="amount"
                  defaultValue={edit.amount ? edit.amount / 100 : ""}
                />
              </label>
              <label>
                Is this share agreed?
                <select name="ready" defaultValue={edit.ready}>
                  {row.shape.ready.options.map((x) => (
                    <option key={x} value={x}>{x==="Unknown"?"Not yet confirmed":x}</option>
                  ))}
                </select>
              </label>
              <details>
                <summary>Original date & recorded payments</summary>
                <label>
                  Added on (if known)
                  <input
                    type="date"
                    name="date"
                    defaultValue={edit.date}
                    readOnly={!!edit.date}
                  />
                </label>
                <label>
                  Already counted · aliases only
                  <input
                    name="recorded"
                    maxLength={120}
                    defaultValue={name(edit.recorded)}
                  />
                </label>
              </details>
              {warning}
              <div className="actions">
                <button className="primary">Save balance</button>
                {!!rows.length && (
                  <button
                    type="button"
                    onClick={() => {
                      setEdit(undefined);
                      error("");
                    }}
                  >
                    Cancel
                  </button>
                )}
                {edit.id && (
                  <button
                    type="button"
                    aria-label="Remove balance"
                    onClick={() =>
                      changeRows(rows.filter((r) => r.id !== edit.id))
                    }
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            </form>
          ) : (
            rows.length < 10 && (
              <button
                onClick={() => {
                  if (!discardDraft()) return;
                  refresh();
                  setEdit(blank);
                  error("");
                  add(false);
                }}
              >
                <Plus />
                Add recorded balance
              </button>
            )
          )}
        </section>
      </div>
      {!edit && review && (
        <section
          hidden={step !== 1}
          className="choices"
          aria-label="Review balance"
        >
          {(
            [
              "paid",
              "excluded",
              "share",
              "included",
              "issue",
              "correct",
            ] as const
          ).map((value, i) => (
            <label key={value}>
              <input
                type="radio"
                name={"choice-" + direction}
                checked={choice === value}
                onChange={() => {
                  if (choice === value) return;
                  if (choice && (adding || problem.trim() || note.trim()) && !discardDraft()) return;
                  // A different intent must never inherit another intent's
                  // unconfirmed note, payment form, proposed reduction or consent.
                  if (choice) {
                    write("");
                  }
                  explain("");
                  add(false);
                  setManual(false);
                  choose(value);
                  help(false);
                  refresh();
                }}
              />
              {
                [
                  direction === "owed"
                    ? "I've already paid some money"
                    : "I've already received some money",
                  direction === "owed"
                    ? "I didn't participate in part of this expense"
                    : "Someone didn’t take part in this expense",
                  direction === "owed"
                    ? "My share doesn't look right"
                    : "Their share doesn't look right",
                  "I'm not sure what is included",
                  "Something else" + (reviewCode ? " · Optional AI help for fictional notes" : ""),
                  "Yes, the amount is correct",
                ][i]
              }
            </label>
          ))}
          <button
            className="primary"
            disabled={!choice}
            onClick={() => {
              if(current&&["excluded","share","included","issue"].includes(choice??""))
                setRaised(old=>[...new Set([...old,current.id])]);
              if(current&&choice==="correct"){
                setRaised(old=>old.filter(id=>id!==current.id));
                acknowledge(old=>[...new Set([...old,current.id])]);
              }
              if (choice === "paid" && !adding) {
                pick(suggestedFriend);
                add(true);
                error("");
              }
              go(2);
            }}
          >
            Continue <ArrowRight />
          </button>
        </section>
      )}
      {!edit && review && (
        <>
          <div hidden={step !== 2}>
            {choice === "correct" && (
              <section>
                <h2>You agree with the amount</h2>
                <p>
                  Recorded balance · {money(current?.amount ?? total)}. No new
                  changes will be added.
                </p>
                <p>
                  Earlier confirmations and open items stay in your preview.
                </p>
              </section>
            )}
            {choice === "paid" && adding && (
              <button onClick={() => {
                if (!discardDraft()) return;
                add(false);
                write("");
                explain("");
                choose("issue");
                refresh();
              }}>
                Get help with a different issue
              </button>
            )}
            {guided && !corrections.some((c) => c.id === selected) && (
              <section className="guided">
                <label>
                  {choice === "excluded"
                    ? "What should be excluded?"
                    : "What should be corrected?"}
                  <input
                    value={problem}
                    maxLength={80}
                    placeholder={
                      choice === "excluded"
                        ? "For example, lunch"
                        : "Describe the agreed change"
                    }
                    onChange={(e) => {
                      explain(e.target.value);
                      bump((x) => x + 1);
                      flagAnswer(false);
                      propose("");
                      setDraftChange(undefined);
                    }}
                  />
                </label>
                <p>Use a short description without personal details.</p>
                {itemConflict && (
                  <p role="alert">
                    Check the trip, friend and expense. Review the right expense
                    before making a change.
                  </p>
                )}
                <button
                  aria-expanded={showHelp}
                  onClick={() => help(!showHelp)}
                >
                  {showHelp ? "Hide optional help" : "Help me check this"}
                </button>
              </section>
            )}
            <div
              hidden={
                (guided && !showHelp) ||
                (!issue &&
                  !(
                    choice === "correct" &&
                    (decision === "clean" || decision === "funds")
                  ))
              }
            >
              {choice === "included" && (
                <p>Which payment or charge might already be counted?</p>
              )}
              <Blockers
                mismatch={mismatch || recordedConflict || itemConflict}
                lunch={clarifyLunch}
                onAnswer={(texts) =>
                  flagAnswer(
                    texts.some((t) => outsideScope(canonical(t), trip.name, scope)),
                  )
                }
                kept={open}
                keep={(title) => setOpen([...open, title])}
                manual={manual}
                setManual={setManual}
                key={epoch}
                input={{
                  mode,
                  role,
                  rows: scope,
                  note,
                  events: events.filter((e) =>
                    e.parts.every((p) => scope.some((r) => r.id === p.id)),
                  ),
                  corrections: corrections.filter((c) =>
                    scope.some((r) => r.id === c.id),
                  ),
                  concern,
                }}
                write={(s) => {
                  flagAnswer(false);
                  write(s);
                  propose("");
                  setDraftChange(undefined);
                  error("");
                }}
                adding={paying}
                compact={choice === "correct"}
              />
            </div>
            <section hidden={choice === "correct" || conflict || itemConflict}>
              {!paying && (
                <h2>
                  {guided || clarifyLunch
                    ? corrections.some((c) => c.id === selected)
                      ? "Agreed change"
                      : "Check the proposed reduction"
                    : "Review changes"}
                </h2>
              )}
              {corrections
                .filter((c) => scope.some((r) => r.id === c.id))
                .map((c) => (
                  <article key={c.id}>
                    {expenseName(c.id)} · {c.reason} · −{money(c.amount)} ·
                    Agreed adjustment
                    <button
                      onClick={() => {
                        add(false);
                        revise(corrections.filter((x) => x !== c));
                        setHistory(old => old.filter(x => !(x.kind === "correction" && x.rowId === c.id && x.state === "confirmed")));
                        refresh();
                      }}
                    >
                      Undo reduction
                    </button>
                  </article>
                ))}
              {guided &&
                current &&
                events.some((e) =>
                  e.parts.some((p) => p.id === current.id),
                ) && (
                  <p>
                    To change this share, undo its confirmed repayment first.
                  </p>
                )}
              {issue &&
                scope.some(
                  (r) =>
                    !corrections.some((c) => c.id === r.id) &&
                    !events.some((e) => e.parts.some((p) => p.id === r.id)),
                ) && (
                  <CorrectionForm
                    key={JSON.stringify([epoch, note, choice, problem])}
                    guided={guided || clarifyLunch}
                    exclusion={choice === "excluded" || clarifyLunch}
                    item={clarifyLunch ? "lunch" : guided ? problem : ""}
                    lunch={clarifyLunch || /\blunch\b/i.test(problem)}
                    report={propose}
                    draft={setDraftChange}
                    rows={scope.filter(
                      (r) =>
                        !corrections.some((c) => c.id === r.id) &&
                        !events.some((e) => e.parts.some((p) => p.id === r.id)),
                    )}
                    save={(c, reference) => {
                      reconcile(rows, events, [...corrections, c]);
                      const r = rows.find(x => x.id === c.id)!;
                      const entry = reviewChange(r, r.amount, c.amount, "correction",
                        "confirmed", new Date().toISOString(), reference || c.reason, c.id);
                      if (!entry) return error("Check the amount and use an anonymous note.");
                      remember([entry]);
                      revise([...corrections, c]);
                      if (guided || clarifyLunch) go(3);
                      refresh();
                    }}
                  />
                )}
              {!paying && issue && !guided && !clarifyLunch && (
                <p>
                  Keep anything uncertain open before confirming. Confirming
                  clears suggestions.
                </p>
              )}
              {events.map(
                (e, i) =>
                  (!current || e.parts.some((p) => p.id === current.id)) && (
                    <article key={e.id}>
                      <div className="line">
                        <span>
                          {name(e.friend)} · {money(e.amount)}
                          <p>
                            {name(e.context)} · Confirmed by user ·{" "}
                            {e.parts
                              .map(
                                (p) =>
                                  expenseName(p.id) + " " + money(p.amount),
                              )
                              .join(", ")}
                          </p>
                        </span>
                        <button
                          aria-label="Undo confirmation"
                          onClick={() => {
                            add(false);
                            setEvents(events.filter((x) => x !== e));
                            setHistory(old => old.filter(x => x.actionId !== e.id || x.kind !== "payment"));
                            refresh();
                          }}
                        >
                          Undo
                        </button>
                      </div>
                      {!!review.pending[i] && (
                        <p>Unallocated · {money(review.pending[i])}</p>
                      )}
                    </article>
                  ),
              )}
              {open.map((x, i) => (
                <div className="line" key={i}>
                  <p>Unresolved · {name(x)}</p>
                  <button
                    onClick={() => {
                      add(false);
                      setOpen(open.filter((_, j) => j !== i));
                      refresh();
                    }}
                  >
                    Dismiss
                  </button>
                </div>
              ))}
              {!paying && !guided && !clarifyLunch && (
                <button
                  onClick={() => {
                    propose("");
                    choose("paid");
                    if (!adding) pick(suggestedFriend);
                    add(true);
                    error("");
                  }}
                >
                  <Plus />
                  Review a payment
                </button>
              )}
              {adding && (
                <div hidden={!paying}>
                  <PreviousPayment
                    key={friend}
                    group={group}
                    trip={trip.name}
                    outgoing={direction === "owed"}
                    rows={rows}
                    current={current}
                    review={review}
                    events={events}
                    corrections={corrections}
                    opposite={opposite}
                    friend={friend}
                    changeFriend={(next) => {
                      const matches = rows.filter((r) => r.friend === next);
                      if (current)
                        select(matches.length === 1 ? matches[0].id : "");
                      pick(next);
                      write("");
                      explain("");
                      help(false);
                      refresh();
                    }}
                    save={(payment) => {
                      const next = [
                        ...events,
                        { id: "E" + serial, ...payment },
                      ];
                      try {
                        if(payment.scope?.group!==group||payment.scope.direction!==direction)throw Error("Payment scope changed. Review again.");
                        reconcile(rows, next, corrections);
                        const now = new Date().toISOString();
                        const changes = payment.parts.map(p => reviewChange(rows.find(r => r.id === p.id)!,
                          review.lines.find(l => l.id === p.id)!.remaining, p.amount,
                          "payment", "confirmed", now, payment.context, next[next.length - 1].id));
                        if (changes.some(c => !c)) throw Error("Check payment amount and note.");
                        remember(changes.filter((c): c is ReviewChange => !!c));
                        // Remove the generic open reminder only for the same
                        // fully allocated proposal, not unrelated payments.
                        if (payment.parts.reduce((sum,p) => sum+p.amount,0) === payment.amount &&
                            payment.parts.every(p => history.some(c => c.state !== "confirmed" &&
                              c.kind === "payment" && c.rowId === p.id && c.delta === p.amount &&
                              c.note === payment.context.trim()))) {
                          setOpen(old => old.filter(x => x !== payment.friend + " · " + money(payment.amount)));
                        }
                        refresh();
                        setEvents(next);
                        inc(serial + 1);
                        add(false);
                        go(3);
                        return true;
                      } catch (x) {
                        error((x as Error).message);
                        return false;
                      }
                    }}
                    leave={(amount, reason, changes) => {
                      remember(changes);
                      refresh();
                      propose(reason);
                      setOpen([
                        ...open,
                        (friend && friend !== "other"
                          ? friend
                          : "Unknown person") +
                          " · " +
                          (amount ? money(amount) : "Unknown amount"),
                      ]);
                      add(false);
                      go(3);
                    }}
                  />
                  {warning}
                </div>
              )}
            </section>
            {!paying && (
              <button
                className={guided || clarifyLunch ? "next" : "primary next"}
                onClick={() => {
                  if (draftChange && !conflict && !itemConflict && choice !== "correct") remember([draftChange]);
                  go(3);
                }}
              >
                View balance <ArrowRight />
              </button>
            )}
          </div>
        </>
      )}
      {!edit && review && (
        <section className="review" hidden={step !== 3}>
          <small>Local preview only · No money moved</small>
          {!changed && (
            <p className="why">
              {choice === "correct"
                ? "You agreed with the recorded amount. No changes were requested."
                : proposal ||
                  (conflict || itemConflict
                    ? "The note may refer to a different expense. Check the trip and person."
                    : choice === "paid"
                      ? "The payment is unconfirmed. Check receipt and whether it was already counted."
                      : guided || clarifyLunch
                        ? "No reduction was confirmed. Check the item, price and agreement before applying a change."
                        : "No payment or correction was confirmed. Review the open details with your records.")}
            </p>
          )}
          {changed && proposal && <p className="why">{proposal}</p>}
          {line && current && (
            <article className="selected">
              <h3>
                {current.label} · {name(current.friend)}
              </h3>
              <dl>
                <div>
                  <dt>Recorded </dt>
                  <dd>{money(line.recorded)}</dd>
                </div>
                {!!line.correction && (
                  <div className="confirmed">
                    <dt>Agreed adjustment </dt>
                    <dd>{money(line.correction)}</dd>
                  </div>
                )}
                <div>
                  <dt>Confirmed repayment </dt>
                  <dd>{money(line.adjustment)}</dd>
                </div>
                <div>
                  <dt>Provisional balance </dt>
                  <dd className={rows.length === 1 ? "total" : ""}>
                    {money(line.remaining)}
                  </dd>
                </div>
              </dl>
              {record && <p>The group’s recorded progress is unchanged.</p>}
            </article>
          )}
          {(!current || rows.length > 1) && (
            <div
              className={current ? "summary group-result" : "summary"}
              role="status"
            >
              {rows.length === 1
                ? "Provisional balance"
                : direction === "owed"
                  ? "Your total for this trip · You owe"
                  : "Your total for this trip · Owed to you"}
              <p className="total">{money(review.total)}</p>
            </div>
          )}
          {!current && (
            <dl>
              <div>
                <dt>Original amount owed</dt>
                <dd>{money(total)}</dd>
              </div>
              <div>
                <dt>Agreed adjustments</dt>
                <dd>
                  {money(review.lines.reduce((n, l) => n + l.correction, 0))}
                </dd>
              </div>
              <div>
                <dt>Confirmed repayments applied</dt>
                <dd>
                  {money(review.lines.reduce((n, l) => n + l.adjustment, 0))}
                </dd>
              </div>
              <div>
                <dt>Remaining</dt>
                <dd>{money(review.total)}</dd>
              </div>
            </dl>
          )}
          {rows.length > 1 && (
            <details>
              <summary>See each expense</summary>
              {review.lines.map((l, i) => (
                <article key={l.id}>
                  <h3>{rows[i].label}</h3>
                  <p>{name(rows[i].friend)}</p>
                  <dl>
                    <div>
                      <dt>Recorded outstanding</dt>
                      <dd>{money(l.recorded)}</dd>
                    </div>
                    <div className={l.correction ? "confirmed" : ""}>
                      <dt>Agreed correction</dt>
                      <dd>
                        {!!l.correction && "−"}
                        {money(l.correction)}
                      </dd>
                    </div>
                    <div className={l.adjustment ? "confirmed" : ""}>
                      <dt>Confirmed repayment</dt>
                      <dd>
                        {!!l.adjustment && "−"}
                        {money(l.adjustment)}
                      </dd>
                    </div>
                    <div>
                      <dt>Remaining</dt>
                      <dd>{money(l.remaining)}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </details>
          )}
          {!review.total && (
            <p>
              No remaining amount in this local preview. This does not establish
              whole-group settlement.
            </p>
          )}
          <ReviewHistory rows={scope} changes={history} remove={removeChange} />
          <div className="pending">
            <h3>Still to check</h3>
            {(conflict || recordedConflict || itemConflict) && (
              <p>Unresolved note · Check the trip, friend and expense.</p>
            )}
            {!mismatch &&
              !recordedConflict &&
              note.trim() && (
                <p>
                  Check any unresolved details in your note. Notes alone don’t
                  change the balance.
                </p>
              )}
            {open.map((x, i) => (
              <p key={i}>{name(x)} · Unconfirmed</p>
            ))}
            {rows.map(
              (r) =>
                !["Not yet confirmed","Confirmed locally","Agreed and current"].includes(shareState(r)) && (
                  <p key={r.id}>
                    {r.label} · {name(r.friend)}
                    <br />
                    {recordedQuestion(trip, r)}
                  </p>
                ),
            )}
            {review.pending.map(
              (n, i) => n > 0 && <p key={i}>{money(n)} unallocated</p>,
            )}
          </div>
          <p className="notice">
            <Info /> Only confirmed changes count. Check your records. We
            haven’t verified any bank payments.
          </p>
          <button className="primary" onClick={() => go(current ? 4 : 0)}>
            {current ? "Return to expense" : "Return to expenses"}
          </button>
          <ReviewSummary text={reviewSummary(
            line && current ? [line] : review.lines,
            direction === "owed",
            Boolean(conflict || recordedConflict || itemConflict || note.trim() || open.length ||
              (!changed && choice !== "correct") || history.some(c => c.state !== "confirmed"&&scope.some(r=>r.id===c.rowId)) ||
              (line && current ? [line] : review.lines).some(l => l.readiness !== "Agreed and current") ||
              review.pending.some(n => n > 0)),
            {trip: trip.name,expense:current?.label??"Selected direction",custom:!demo,
              proposals:history.filter(c=>c.state!=="confirmed"&&scope.some(r=>r.id===c.rowId)),
              questions:scope.filter(r=>shareState(r)==="Needs clarification").map(r=>r.label),
              prior:scope.filter(r=>r.recorded.trim()).map(r=>r.label)},

          )} />
          <Evaluator>
            <p>
              Local summary in paise. No bank verification or group-wide
              settlement measurement.
            </p>
            <pre tabIndex={0}>
              {JSON.stringify(
                {
                  review,
                  corrections,
                  reviewHistory: history,
                  events: events.map(
                    ({
                      id,
                      parts,
                      received,
                      confirmed,
                      excluded,
                      distinct,
                    }) => ({
                      id,
                      parts,
                      received,
                      confirmed,
                      excluded,
                      distinct,
                    }),
                  ),
                },
                null,
                2,
              )}
            </pre>
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob(
                    [
                      JSON.stringify(
                        {
                          scope:
                            "Selected balances only, provisional INR paise",
                          ...review,
                        },
                        null,
                        2,
                      ),
                    ],
                    { type: "application/json" },
                  ),
                );
                a.download = "settlebridge.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              <Download />
              Download summary (JSON)
            </button>
          </Evaluator>
        </section>
      )}
    </fieldset>
  );
}
