"use client";
import { useState, useRef } from "react";
import { snapshot, type Snapshot } from "../lib/ledger";
import { gate } from "../lib/triage";
import {
  questionTargets,
  envelope,
  blockers,
  check,
  safeFallback,
  fallbackCopy,
  type Analysis,
  type InclusionCorrection,
} from "../lib/ai";
import {eligibleDemo} from "../lib/testerScope";
import Evaluator from "./Evaluator";
import { useLiveMode, useReviewCode } from "./AnalysisMode";
import { useDemoNames } from "./DemoNames";
import { Sparkles } from "lucide-react";
type Input = Omit<Snapshot, "answers" | "consent">;
type Run = {
  mode: string;
  reason: string;
  diagnostic?: string;
  model: string | null;
  analysis: Analysis;
  inclusionCorrections?: InclusionCorrection[];
};
const labels = {
  live_ai: "LIVE AI (Groq)",
  deterministic_fallback: "DETERMINISTIC FALLBACK",
};
export function modeLabel(badge:string,run?:Pick<Run,"reason"|"model">){
  if(badge===labels.deterministic_fallback)
    return run?.model||run?.reason==="local_request_failed"?"Rules fallback":"Basic rules";
  if(badge==="MANUAL REVIEW")return "Review without AI";
  if(badge==="UNRESOLVED")return "Needs clarification";
  if(badge.startsWith(labels.live_ai))return run?.reason==="validated"?"Live AI analysis":"Partial AI interpretation";
  return badge;
}
export default function Blockers({
  keep,
  kept,
  manual,
  setManual,
  input,
  write,
  adding,
  compact,
  mismatch,
  lunch,
  onAnswer,
}: {
  keep: (title: string) => void;
  kept: string[];
  manual: boolean;
  setManual: (b: boolean) => void;
  input: Input;
  write: (text: string) => void;
  adding: boolean;
  compact: boolean;
  mismatch: boolean;
  lunch: boolean;
  onAnswer: (texts: string[]) => void;
}) {
  const live = useLiveMode();
  const reviewCode = useReviewCode();
  const {name, canonical, enabled} = useDemoNames();
  const [tester,setTester]=useState("");
  const [checking,setChecking]=useState(false);
  const [consent, allow] = useState(false),
    [run, setRun] = useState<Run>(),
    [answers, setAnswers] = useState<Snapshot["answers"]>([]),
    [draft, setDraft] = useState<string[]>([]),
    [round, setRound] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [cool, setCool] = useState(false);
  const names = (ids: string[] = []) =>
    ids
      .map(
        (id) => input.rows.find((r) => r.id === id)?.label ?? "Unknown expense",
      )
      .join(", ") || "Expense unclear";
  const readable = (s: string) =>
    name(s.replace(/\b[A-Z]\d{1,3}\b/g, (id) => names([id])));
  const version = useRef(0);
  const decision = gate({ ...input, answers });
  const demoEligible=enabled&&!live&&eligibleDemo({...input,note:canonical(input.note),answers});
  const useTester=!!tester&&demoEligible&&!run;
  async function unlock(field:HTMLInputElement){
    const token=field.value.trim();
    field.value="";
    const id=++version.current;
    setChecking(true);allow(false);setError("");
    try{
      const res=await fetch("/api/tester/access",{method:"POST",cache:"no-store",redirect:"error",credentials:"omit",headers:{"X-SettleBridge-Tester":token},signal:AbortSignal.timeout(7000)});
      if(!res.ok||(await res.json()).ok!==true)throw Error();
      if(id===version.current){setTester(token);allow(false)}
    }catch{
      if(id===version.current)setError("Tester access is unavailable. Use basic rules or review manually.");
    }finally{setChecking(false)}
  }
  const analysis = run?.analysis;
  const items = analysis ? blockers(analysis) : [];
  const dirty = draft.some(Boolean);
  const badge = mismatch
    ? "UNRESOLVED"
    : manual
      ? "MANUAL REVIEW"
      : decision === "clean" || decision === "funds"
        ? "AI NOT NEEDED"
        : dirty
          ? "NOT RUN"
          : (run?.mode ?? "NOT RUN");
  function reset() {
    setTester("");
    onAnswer([]);
    version.current++;
    setBusy(false);
    setRun(undefined);
    setDraft([]);
    setAnswers([]);
    setRound(0);
    allow(false);
    setError("");
  }
  async function analyze() {
    if (mismatch||busy||checking||!consent) return;
    const history = [
      ...answers,
      ...(analysis?.questions ?? []).map((q, i) => ({
        id: "Q" + (answers.length + i + 1),
        question: q.question,
        targets: questionTargets(analysis!, q),
        answer: canonical(draft[i]?.trim() || "Unknown"),
      })),
    ];
    const parsed = snapshot.safeParse({ ...input, note: canonical(input.note), answers: history, consent });
    if (!parsed.success)
      return setError(
        "Check consent and remove personal or sensitive details.",
      );
    const id = ++version.current;
    setBusy(true);
    setError("");
    if (live) {
      setCool(true);
      setTimeout(() => setCool(false), 10000);
    }
    const v = parsed.data;
    let next: Run;
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",redirect:"error",credentials:"omit",
        headers: { "Content-Type": "application/json", ...(reviewCode ? {"X-SettleBridge-Review": reviewCode} : useTester?{"X-SettleBridge-Tester":tester,"X-Tester-Consent":"fictional-only"}:{}) },
        body: JSON.stringify(v),
        signal: AbortSignal.timeout(reviewCode||useTester ? 37000 : live ? 30000 : 8000),
      });
      const data = envelope.parse(await res.json());
      if (
        data.mode !== "deterministic_fallback" &&
        !(res.ok && data.mode === "live_ai" && (live || useTester || res.headers.get("X-Offline-Replay") === "true"))
      )
        throw Error();
      next = {
        mode:
          res.headers.get("X-Offline-Replay") === "true"
            ? "OFFLINE REPLAY" +
              (data.inclusionCorrections ? " · CORRECTED" : "")
            : data.reason === "partial" ? "LIVE AI (Groq) · PARTIAL" : data.inclusionCorrections
              ? "LIVE AI (Groq) · CORRECTED"
              : labels[data.mode],
        inclusionCorrections: data.inclusionCorrections,
        reason: data.reason,
        diagnostic: data.diagnostic,
        model: data.model,
        analysis: check(data.analysis, v),
      };
    } catch {
      next = {
        mode: labels.deterministic_fallback,
        reason: "local_request_failed",
        model: null,
        analysis: safeFallback(v),
      };
    }
    if (id !== version.current) return;
    if (round >= 3) {
      next.analysis.questions = [];
      next.analysis.status = "abstain";
    }
    if(useTester){setTester("");allow(false)}
    setRun(next);
    setAnswers(history);
    setDraft([]);
    setRound(round + 1);
    setBusy(false);
  }
  return (
    <section className="ai">
      <h2>
        {compact ? "Your share" : "Describe what happened"} {!compact && <Sparkles />}
      </h2>
      {(busy||badge!=="NOT RUN")&&<small role="status">{busy?"Checking…":
        modeLabel(badge,run)}</small>}
      {!busy &&
        (manual ? (
          <p>Analysis is off. Review changes below.</p>
        ) : dirty ? (
          <p>
            Update analysis to check your answers. Previous findings are hidden.
          </p>
        ) : badge === labels.deterministic_fallback ? (
          <p>{fallbackCopy(run?.reason ?? "")}</p>
        ) : badge.startsWith("OFFLINE REPLAY") ? (
          <p>Saved example. No live AI was used.</p>
        ) : badge.startsWith(labels.live_ai) ? (
          <p>
            {run?.reason === "partial" ? "Only some details could be supported. Check the original note before confirming." : "Groq interpreted your note. Verify each finding before confirming."}
          </p>
        ) : null)}
      {decision === "clean" && (
        <p>You can use your existing payment flow when ready.</p>
      )}
      {decision === "funds" && (
        <p>
          Funds unavailable. Take the time you need. Balances stay unchanged.
        </p>
      )}
      {decision === "clarify" && (
        <p>Describe what seems wrong or review changes yourself below.</p>
      )}
      {!compact && (
        <>
          <p>Explain what happened. Mention the payment amount, who paid and which expense it relates to, if known.</p>
          <label>
            What happened?
            <textarea
              autoComplete="off"
              maxLength={900}
              placeholder={
                input.role === "I owe money"
                  ? name("I paid Friend A separately…")
                  : name("Friend A paid me separately…")
              }
              value={input.note}
              onChange={(e) => {
                reset();
                write(e.target.value);
              }}
            />
          </label>
          <p>
            {enabled ? "Use the fictional names shown, or anonymous labels." : "Use anonymous nicknames."} Never enter financial identifiers, phone numbers, UPI addresses, credentials or private messages in the note. Filters may miss private details.
          </p>
          {input.rows.length > 1 && (
            <p>
              {input.rows.map((r) => r.label + " · " + name(r.friend)).join(" · ")}
            </p>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={manual}
              onChange={(e) => {
                reset();
                setManual(e.target.checked);
              }}
            />
            Review manually
          </label>
          {lunch && (
            <p>
              Check below whether lunch was part of this expense. No note was
              sent.
            </p>
          )}
          {mismatch && !lunch && (
            <p role="alert">
              This may refer to another trip, person or expense. Check your
              note, answers and recorded payments. Nothing was applied.
            </p>
          )}
          {answers.map((q) => (
            <p key={q.id}>
              Question {q.id.slice(1)} · {names(q.targets)} ·{" "}
              {readable(q.question)} {name(q.answer)}
            </p>
          ))}
          {!manual && !lunch && decision === "review" && (
            <>
              {demoEligible&&!run&&!tester&&<details className="tester-access">
                <summary>Supervised tester access</summary>
                <p>For authorised fictional demos only. Checking access sends no note. Edit the note to clear access.</p>
                <form onSubmit={e=>{e.preventDefault();void unlock(e.currentTarget.elements.namedItem("tester") as HTMLInputElement)}}>
                  <label>Tester code<input name="tester" type="password" autoComplete="off" required pattern="[a-fA-F0-9]{64}" maxLength={64} disabled={busy||checking}/></label>
                  <button disabled={checking||busy}>{checking?"Checking access…":"Verify tester access"}</button>
                </form>
              </details>}
              {useTester&&<button onClick={()=>{setTester("");allow(false)}} disabled={busy}>Use basic rules instead</button>}
              <p>
                {live||useTester ? "Get optional AI help checking which expense and payment may be affected." :
                  "Basic rules can flag unclear expenses or possible duplicate payments."}
              </p>
              {analysis && (
                <>
                  {!dirty && !mismatch && (
                    <>
                      {run?.inclusionCorrections?.map((x) => (
                        <p key={x.candidate}>
                          <b>We can’t tell if this was counted.</b> Check your
                          recorded balance.
                        </p>
                      ))}
                      <h3>
                        {analysis.status === "abstain"
                          ? "There isn’t enough information"
                          : "What the assistant understood"}
                      </h3>
                      <p className="caution">Nothing applied.</p>
                      <p>Check these details against your own records. Keep anything uncertain open.</p>
                      {[...input.rows.map((r) => r.id), "Unassigned"].map(
                        (id) => {
                          const group = items.filter((b) =>
                            b.targets.length
                              ? b.targets.includes(id)
                              : id === "Unassigned",
                          );
                          if (!group.length) return null;
                          const expense = input.rows.find((r) => r.id === id);
                          return (
                            <div className="finding" key={id}>
                              <h3>
                                {expense
                                  ? expense.label + " · " + name(expense.friend)
                                  : "Unassigned"}{" "}
                              </h3>
                              {group.map((b) => {
                                const f = analysis.facts.find(
                                  (f) => f.id === b.facts[0],
                                )!;
                                const title = [
                                  names(b.targets),
                                  b.type,
                                  readable(f.excerpt),
                                ].join(" · ");
                                return (
                                  <article key={b.id}>
                                    <b>{b.type}</b>
                                    <blockquote>
                                      “{readable(f.excerpt)}”
                                    </blockquote>
                                    {b.duplicate && (
                                      <p className="caution">
                                        Duplicate risk · check if this was
                                        already counted.
                                      </p>
                                    )}
                                    {analysis.candidates
                                      .filter((c) => c.fact === f.id)
                                      .map((c) => (
                                        <p key={c.id}>
                                          {input.role !== "I owe money" && c.kind === "reported repayment" ? "Reported incoming payment · receipt unverified" : c.kind} ·{" "}
                                          {name(c.friend ?? "Unknown friend")}
                                          <strong>
                                            {c.amountText ?? "Unknown amount"}
                                          </strong>
                                          {c.match==="ambiguous"?"Check who paid and which expense this covers.":c.match==="possible duplicate"?"Compare with your earlier record.":"Check this against your receipt."}
                                          <br />
                                          {c.included==="unknown"?"It’s unclear whether this was already counted.":c.included==="reported included"?"Reported as already counted.":"Reported as left out. Please verify."}
                                        </p>
                                      ))}
                                    <button
                                      disabled={kept.includes(title)}
                                      onClick={() => keep(title)}
                                    >
                                      {kept.includes(title)
                                        ? "Kept open"
                                        : "Keep open"}
                                    </button>
                                  </article>
                                );
                              })}
                            </div>
                          );
                        },
                      )}
                    </>
                  )}
                  {!!analysis.questions.length&&<h3>What’s still uncertain</h3>}
                  {analysis.questions.map((q, i) => (
                    <label key={answers.length + i}>
                      Question {answers.length + i + 1} ·{" "}
                      {names(questionTargets(analysis, q))} ·{" "}
                      {readable(q.question)}
                      <input
                        autoComplete="off"
                        disabled={busy}
                        maxLength={160}
                        value={draft[i] ?? ""}
                        onChange={(e) => {
                          const next = [...draft];
                          next[i] = e.target.value;
                          onAnswer(next);
                          setDraft(next);
                        }}
                        placeholder="Leave blank for Unknown / Skip"
                      />
                    </label>
                  ))}
                  {analysis.facts.length>analysis.questions.length&&<p>Review the remaining items below or update your answers for the next basic check.</p>}
                  <p>Next, review a payment or an agreed change below. Only your confirmation changes this preview.</p>
                  {!analysis.questions.length && (
                    <p>Review any unresolved items manually.</p>
                  )}
                </>
              )}
              <label className="check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    if (!e.target.checked && busy) reset();
                    allow(e.target.checked);
                  }}
                />
                {useTester?"I agree to send this fictional note and selected demo balances to Groq for one AI analysis. No real payment data. Follow-up answers use basic rules." : live
                  ? (reviewCode ? "I agree to send the approved fictional first-pass case to Groq for AI help. Other inputs stay in local rules." : "I agree to send anonymous balances, notes, answers and confirmations to Groq for optional AI help.")
                  : "I agree to send anonymous balances, notes and answers to the SettleBridge server for a rule-based check. No live AI or GPay sync."}
              </label>
              {adding && (
                <p>Finish reviewing your payment before analyzing again.</p>
              )}
              {analysis && !!analysis.questions.length && (
                <p>
                  Update analysis to submit answers. Blank answers count as
                  unknown.
                </p>
              )}
              <button
                className="analyze"
                disabled={
                  busy ||checking||
                  cool ||
                  mismatch ||
                  !consent ||
                  adding ||
                  (!!analysis && !analysis.questions.length)
                }
                onClick={analyze}
              >
                {busy
                  ? "Analyzing…"
                  : analysis
                    ? "Update analysis"
                    : live||useTester?"Analyse with AI":"Check with basic rules"}
              </button>
              {cool && (
                <p role="status">Please wait 10 seconds between checks.</p>
              )}
              {error && <p role="alert">{error}</p>}
            </>
          )}
        </>
      )}
      <Evaluator>
        <p>
          Mode · {badge} · {run?.reason.replaceAll("_", " ")}
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={manual}
            onChange={(e) => {
              reset();
              setManual(e.target.checked);
            }}
          />
          Compare without AI
        </label>
        <pre tabIndex={0} aria-label="Structured output and validation details">
          {JSON.stringify(
            {
              mode: badge,
              answers,
              obligations: input.rows.map(({ id, label, friend }) => ({
                id,
                label,
                friend,
              })),
              version: "2.0",
              reason: manual
                ? "manual"
                : dirty
                  ? "answers edited"
                  : (run?.reason ?? decision),
              diagnostic: dirty ? undefined : run?.diagnostic,
              model: dirty ? null : (run?.model ?? null),
              inclusionCorrections: dirty
                ? undefined
                : run?.inclusionCorrections,
              validation:
                analysis && !dirty
                  ? "Schema and evidence checks passed for displayed data. Meaning unverified."
                  : "Not run",
              confirmedPayments: input.events.map((e) => ({
                id: e.id,
                parts: e.parts,
                distinctChecked: e.distinct,
                receipt: e.received,
                notIncluded: e.excluded,
                confirmed: e.confirmed,
              })),
              agreedCorrections: input.corrections,
              duplicateReview: input.rows
                .filter((r) => r.recorded.trim())
                .map((r) => r.id),
              ...(!dirty && analysis ? { analysis, blockers: items } : {}),
            },
            null,
            2,
          )}
        </pre>
      </Evaluator>
    </section>
  );
}
