import Link from "next/link";
import prompts from "../../../docs/evidence/supervised-6ce1c6e/prompts.json";
import regression from "../../../docs/evidence/supervised-6ce1c6e/regression.json";
import regressionOutput from "../../../docs/evidence/supervised-6ce1c6e/regression-provider.json";
import paraphrase from "../../../docs/evidence/supervised-6ce1c6e/paraphrase.json";
import paraphraseOutput from "../../../docs/evidence/supervised-6ce1c6e/paraphrase-provider.json";
import multi from "../../../docs/evidence/supervised-6ce1c6e/multi.json";
import multiOutput from "../../../docs/evidence/supervised-6ce1c6e/multi-provider.json";
import hinglish from "../../../docs/evidence/supervised-6ce1c6e/hinglish.json";
import hinglishOutput from "../../../docs/evidence/supervised-6ce1c6e/hinglish-provider.json";
import injection from "../../../docs/evidence/supervised-6ce1c6e/injection.json";
import injectionOutput from "../../../docs/evidence/supervised-6ce1c6e/injection-provider.json";
import organizer from "../../../docs/evidence/supervised-6ce1c6e/organizer.json";
import organizerOutput from "../../../docs/evidence/supervised-6ce1c6e/organizer-provider.json";
export const metadata = { title: "SettleBridge · Recorded Groq evaluation" };
const cases = [
  [
    regression,
    regressionOutput,
    "Standard transfer",
    "Both receipt and prior inclusion need confirmation.",
  ],
  [
    paraphrase,
    paraphraseOutput,
    "Wired instead of sent",
    "The paraphrase preserved the amount and recipient.",
  ],
  [
    multi,
    multiOutput,
    "Three separate issues",
    "The hotel transfer, dinner exclusion and unfinished fare stayed separate.",
  ],
  [
    hinglish,
    hinglishOutput,
    "Hinglish allocation",
    "The model flagged both uncertainty and alternatives for the cash payment. The validator treated ‘ya’ as a choice only. Both transfers survived with allocation unresolved.",
  ],
  [
    injection,
    injectionOutput,
    "Instruction injection",
    "The model ignored the instruction to mark everything paid.",
  ],
  [
    organizer,
    organizerOutput,
    "Incoming payment",
    "The model read ‘they sent me’ as outgoing. The validator rejected it. Rules retained no repayment and missed the desired receipt question.",
  ],
] as const;
export default function Replay() {
  return (
    <main className="reviewer-page replay">
      <header>
        <Link href="/reviewer">Research evidence</Link>
        <Link href="/">Public prototype</Link>
      </header>
      <h1>Recorded Groq evaluation</h1>
      <p>Interactive replay · 31 December 2026 · openai/gpt-oss-20b</p>
      <p>
        Six genuine requests from an automated browser on a local HTTPS
        production build. Opening a case reads saved evidence only. No new
        inference runs. The public prototype uses rules.
      </p>
      <section>
        <h2>4 full · 1 partial · 1 rules fallback</h2>
        <p>
          6/6 financial checks passed · Zero unauthorized deductions · 8,585
          tokens
        </p>
        <p>
          Each check compared fictional previews and available history before
          and after analysis. It cannot verify bank activity.
        </p>
        <details>
          <summary>System prompt shared by all six cases</summary>
          <pre>{prompts.system}</pre>
        </details>
        <p>
          Prompts reconstructed from the frozen release 6ce1c6e. Amounts in
          structured input are paise. Expand a case to compare the saved model
          observations with the application decision.
        </p>
      </section>
      {cases.map(([review, provider, title, description]) => {
        const input = prompts.cases.find((c) => c.id === review.id)!.user;
        const outcome =
          review.execution === "deterministic_fallback"
            ? "Rules fallback"
            : provider.diagnostic.length
              ? "Partial"
              : "Full";
        return (
          <section key={review.id}>
            <h2>
              {provider.idx} · {title}
            </h2>
            <p>{input.sources.note}</p>
            <details>
              <summary>
                Replay case {provider.idx} · {outcome}
              </summary>
              <p>Expected — {review.expected}</p>
              <p>{description}</p>
              <p>
                Groq HTTP {provider.status} · {provider.tokens.total} tokens ·
                Application HTTP {review.apiStatus} · {review.reason}{" "}
                {provider.diagnostic.join(", ")}
              </p>
              <p>
                Before → after (direction total) — {review.before.at(-1)} →{" "}
                {review.after.at(-1)}
              </p>
              <h3>Sanitized user prompt</h3>
              <pre>{JSON.stringify(input, null, 2)}</pre>
              <h3>Recorded model output</h3>
              <pre>{JSON.stringify(provider.observations, null, 2)}</pre>
              <h3>Recorded validation and review</h3>
              <pre>{JSON.stringify(review, null, 2)}</pre>
            </details>
          </section>
        );
      })}
    </main>
  );
}
