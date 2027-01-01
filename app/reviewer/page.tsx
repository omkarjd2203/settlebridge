import Link from "next/link";
export const metadata = { title: "SettleBridge · Research evidence" };
const discovery = "https://gpay-customer-discovery.vercel.app/";
const source = "https://github.com/omkarjd2203/settlebridge/blob/main/docs/";
export default function Reviewer() {
  return (
    <main className="reviewer-page">
      <header>
        <strong>SettleBridge · Research evidence</strong>
        <Link href="/">Open prototype</Link>
      </header>
      <h1>Graduation project evidence</h1>
      <p className="reviewer-lead">
        Independent shared-expense research. The public prototype does not send
        money, verify bank payments or sync with Google Pay.
      </p>
      <section>
        <h2>Research and problem selection</h2>
        <div className="reviewer-stats">
          <div>
            <strong>271</strong>
            <span>Clean public records</span>
          </div>
          <div>
            <strong>131</strong>
            <span>Friction-tagged records</span>
          </div>
          <div>
            <strong>6</strong>
            <span>Google Pay-specific records</span>
          </div>
        </div>
        <p>
          46 app/UX, 19 split-dispute and 8 manual-match records among 131
          friction-tagged records. Reddit contributes 199 of 271. The selected
          reconciliation problem is tractable within the project constraints,
          not the most frequent complaint or a measured causal driver.
        </p>
        <p>
          <a href={discovery + "#evidence"}>Customer Discovery Engine</a> ·{" "}
          <a href={discovery + "#overview"}>
            Discovery findings and competing explanations
          </a>
        </p>
        <h3>Primary research · original survey workbook checked</h3>
        <div className="reviewer-stats">
          <div>
            <strong>29</strong>
            <span>Survey submissions</span>
          </div>
          <div>
            <strong>27</strong>
            <span>Eligible responses</span>
          </div>
          <div>
            <strong>10</strong>
            <span>Trip respondents</span>
          </div>
        </div>
        <p>
          13/27 selected clearer calculation and proof or agreement on
          individual shares as what would have helped settle sooner. In the trip
          subset, 5/10 needed clarification, 6/10 found reminding awkward, and
          6/10 selected calculation or agreement. These are descriptive
          self-reports, not causal effects.
        </p>
        <p>
          9/13 eligible share payers in the mature observation subset reported
          paying within seven days. That measures individual payment only, not
          entire group closure. Sample size, inconsistent timing answers and
          selection bias limit conclusions.
        </p>
        <p>
          The archive contains 18 narratives (9 trip-specific); 14 are
          explicitly labelled simulated. The owner confirms genuine original
          interview inputs were later refined with AI. Original notes are
          unavailable for independent verification. Treat labelled narratives as
          scenario design evidence, not verified primary interviews; the other
          four are unverified. No verified interviews are counted. No names or
          raw survey data are published.
        </p>
        <p>
          <a href={source + "RESEARCH_BRIDGE_PROVISIONAL.md"}>
            Source audit, denominators and research-to-solution bridge
          </a>
        </p>
      </section>
      <section>
        <h2>AI architecture and evaluation</h2>
        <p>
          <strong>Public usability mode: local rules, no live model.</strong>
        </p>
        <p>
          <Link href="/reviewer/live">
            Replay six Groq scenarios with prompts and responses
          </Link>
        </p>
        <p>
          31 December 2026 · Automated local browser evaluation with real quota
          storage. Six genuine requests, four fully validated interpretations,
          one partial and one safe rules fallback. 6/6 financial checks passed
          with zero unauthorized deductions. Total usage was 8,585 tokens.
        </p>
        <p>
          The model extracts observations from alias-only inputs. Strict
          structured output and deterministic checks for evidence, direction and
          allowed expense IDs replace model decisions about allocation. Only
          explicit user confirmation can change the local preview.
        </p>
        <p>
          Full validations rose from 1/6 on e77eed7 to 4/6 on 7cc53ff with
          simulated storage (two partials). On 6ce1c6e injection improved to
          full, Hinglish remained partial and incoming direction failed.
          Different environments and one trial per case limit comparisons.
        </p>
        <p>
          <a href={source + "FINAL_SUPERVISED_AI_EVALUATION.md"}>
            Supervised evaluation report
          </a>
        </p>
        <p>
          <a href={source + "AI_IMPLEMENTATION_EVIDENCE.md"}>
            Historical prompt and model failure log
          </a>{" "}
          ·{" "}
          <a href={source + "HISTORICAL_GROQ_3_SANITIZED.json"}>
            Archived synthetic response
          </a>{" "}
          ·{" "}
          <a href={discovery + "#ai-log"}>
            Discovery AI log and frozen holdout
          </a>
        </p>
      </section>
      <section>
        <h2>User feedback and iterations</h2>
        <p>
          Owner-supplied feedback led to separate recorded and proposed
          balances, local review history and clearer confirmation steps.{" "}
          <a href={source + "FEEDBACK_UPDATE.md"}>Iteration notes</a>
        </p>
        <h2>Success metrics and risks</h2>
        <p>
          Count each eligible real group once after 168 hours from first
          recording. Every required share through that deadline needs verified
          settlement by then. Missing evidence and partial payments stay in the
          denominator. False matches, duplicate payments and mistaken trust in
          provisional balances remain risks.
        </p>
        <p>
          <strong>North Star:</strong> percentage of eligible shared-expense
          groups fully settled within seven days of the first shared expense.
          Include unresolved disputes and use only mature cohorts. Baseline and
          lift unknown.
        </p>
        <p>
          Correct understanding → correct and agreed preview → manual check and
          payment/accurate recording → all-share closure. The prototype only
          addresses the earlier steps; no actual group settlement is measured.
        </p>
        <p>
          <a href={discovery + "#kpi"}>Part 2 KPI tree</a> ·{" "}
          <a href={source + "PART7_8_METRICS_RISKS.md"}>
            Part 7 definitions and Part 8 risks
          </a>{" "}
          ·{" "}
          <a href={source + "PART6_USER_TESTING.md"}>
            Part 6 target-user testing protocol
          </a>
        </p>
        <p>
          Genuine post-update human test outcomes: not verified here.
          Engineering and AI-assisted reviews are separate.
        </p>
      </section>
      <footer>
        <a href="https://github.com/omkarjd2203/settlebridge">
          GitHub repository
        </a>{" "}
        · Independent graduation prototype
      </footer>
    </main>
  );
}
