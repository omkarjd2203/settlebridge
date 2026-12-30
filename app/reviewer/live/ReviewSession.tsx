"use client";
import {useState} from "react";
import Link from "next/link";
import Home from "../../Home";
import AnalysisMode from "../../AnalysisMode";
import {reviewCases} from "../../reviewCases";
export default function ReviewSession() {
  const [code,setCode] = useState("");
  const [active,setActive] = useState("");
  const [remaining,setRemaining] = useState<number|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function unlock() {
    if (busy || !/^[a-f0-9]{64}$/i.test(code)) return;
    setBusy(true);setError("");
    try {
      const resp=await fetch("/api/reviewer/access",{method:"POST",
        headers:{"X-SettleBridge-Review":code},cache:"no-store",signal:AbortSignal.timeout(10000)});
      const detail=await resp.json();
      if (resp.ok && detail.ok===true && detail.reason==="ready" && Number.isInteger(detail.remaining) && detail.remaining>0 && detail.remaining<=6) {
        setRemaining(detail.remaining);setActive(code);setCode("");
      } else {
        const message:Record<string,string>={
          access_code:"The access code does not match Vercel. Use the exact saved code and latest deployment.",
          origin:"This request did not come through the approved HTTPS production domain. Open the production link.",
          disabled:"Live evaluation is disabled or configuration is incomplete.",
          storage:"The Redis request counter is unavailable or invalid. No live request was made.",
          stopped:"The authorized run is stopped or the budget is exhausted. No live request was made."};
        setError(message[detail.reason]??"Access could not be verified. No live request was made.");
      }
    } catch {setError("Access could not be verified. No live request was made.");}
    finally {setBusy(false);}
  }
  return <>
    <aside className="reviewer-page controlled-review">
      <header><strong>Controlled LLM evaluation</strong><Link href="/reviewer">Research evidence</Link></header>
      <p>Only approved fictional cases may reach Groq. Real expenses, edited rows and follow-up answers use local rules. No money moves. Each case is allowed at most once; a rejected response stops the run.</p>
      {!active ? <form onSubmit={e=>{e.preventDefault();void unlock();}}>
        <label>Owner-issued review access code<input type="password" value={code} autoComplete="off" onChange={e=>setCode(e.target.value)} minLength={64} maxLength={64} required pattern="[a-fA-F0-9]{64}"/></label>
        <button className="primary" disabled={busy}>{busy?"Checking access…":"Verify access and open prototype"}</button>
        {error && <p role="alert">{error}</p>}
        <p>This first check verifies your access and the request counter only. It cannot send a note to Groq. Do not enter your Groq API key.</p>
      </form> : <>
        <p role="status">Access and counter verified · {remaining} requests available at session opening. No inference used to unlock.</p>
        <button onClick={()=>{setActive("");setRemaining(null);}}>End reviewer session</button>
        <details open><summary>Approved test cases and expected behavior</summary>
          <p>Open the listed demo trip → expense (or review across expenses) → review balance → Something else → Continue. Use the exact note below, then give consent and select Help me check this. Start with a fresh trip each time; wait at least one minute between calls. Do not enter personal data. Stop after a fallback or corrected result.</p>
          <ol>{reviewCases.map(c=><li key={c.id}><strong>{c.trip} · {c.scope}</strong><p>{c.display}</p><button onClick={()=>void navigator.clipboard.writeText(c.display)}>Copy note</button><p>Expected: {c.expected}</p></li>)}</ol>
        </details>
      </>}
    </aside>
    {active && <AnalysisMode live reviewCode={active}><Home/></AnalysisMode>}
  </>;
}
