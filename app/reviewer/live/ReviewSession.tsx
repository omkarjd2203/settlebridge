"use client";
import {useState} from "react";
import Link from "next/link";
import Home from "../../Home";
import AnalysisMode from "../../AnalysisMode";
import {reviewCases} from "../../reviewCases";
export default function ReviewSession() {
  const [code,setCode] = useState("");
  const [active,setActive] = useState("");
  return <>
    <aside className="reviewer-page controlled-review">
      <header><strong>Controlled LLM evaluation</strong><Link href="/reviewer">Research evidence</Link></header>
      <p>Only approved fictional cases may reach Groq. Real expenses, edited rows and follow-up answers use local rules. No money moves. Each case is allowed at most once; a rejected response stops the run.</p>
      {!active ? <form onSubmit={e=>{e.preventDefault();if (/^[a-f0-9]{64}$/i.test(code)) {setActive(code);setCode("");}}}>
        <label>Owner-issued review access code<input type="password" value={code} autoComplete="off" onChange={e=>setCode(e.target.value)} minLength={64} maxLength={64} required pattern="[a-fA-F0-9]{64}"/></label>
        <button className="primary">Open controlled prototype</button><p>The server checks the access code before any model request. Do not enter your Groq API key.</p>
      </form> : <>
        <button onClick={()=>setActive("")}>End reviewer session</button>
        <details open><summary>Approved test cases and expected behavior</summary>
          <p>Open the listed demo trip → expense (or review across expenses) → review balance → Something else → Continue. Use the exact note below, then give consent and select Help me check this. Start with a fresh trip each time; wait at least one minute between calls. Do not enter personal data. Stop after a fallback or corrected result.</p>
          <ol>{reviewCases.map(c=><li key={c.id}><strong>{c.trip} · {c.scope}</strong><p>{c.display}</p><button onClick={()=>void navigator.clipboard.writeText(c.display)}>Copy note</button><p>Expected: {c.expected}</p></li>)}</ol>
        </details>
      </>}
    </aside>
    {active && <AnalysisMode live reviewCode={active}><Home/></AnalysisMode>}
  </>;
}
