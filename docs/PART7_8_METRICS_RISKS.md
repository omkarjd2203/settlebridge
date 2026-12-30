# Part 7 | Define success and measurement
## North Star
**7-day full expense settlement rate** = 100 × number of eligible shared expenses whose every required share is actually paid in-app or accurately recorded as paid externally within 168 hours of original addition / number of eligible added expenses observed for the complete 168-hour window. Count each expense once, not members, transfers, review sessions or trips. Define eligibility (non-synthetic valid shared expenses, same cohort and cancellation protocol), hold out immature observations, do not reset the clock on edit, and separately report late/external recording lag. Actual payment date and recording date differ; an unverified external claim is unresolved. Report cancellations and missing outcomes rather than selectively excluding difficult expenses. Baseline unknown.

## Metric tree and hypothesis
The [existing Part 2 tree](https://gpay-customer-discovery.vercel.app/#kpi) separates understanding, confidence/agreement, readiness and completion. The interventions target the first two and accurate recording; readiness is outside scope.

    7-day full expense settlement rate (actual group outcome)
      ├── Correctly understood and agreed current obligation
      │     ├── Correct reconciliation with known facts
      │     ├── Relevant questions / appropriate abstention
      │     └── Time and effort to reach agreement
      ├── Actual settlement readiness and payment (not controlled by SettleBridge)
      └── Accurate recording of every share
            ├── Confirmed receipt, prior inclusion, allocation
            └── No duplicate, false adjustment or false closure

The mechanism: where uncertainty blocks action, a correct explanatory preview may reduce cross-checks. An optional user-copied review summary can support a manual conversation. In an integrated product, both sides would agree on a versioned proposal, independently check payment, and update the original expense only after verification; only actual timely payments for all shares change the North Star. These shared-system steps are future integration, not implemented. No automatic reminders, contacting people, netting, or transaction movement.

## Metrics dictionary
Targets below are proposed acceptance criteria, not measured outcomes or promised production thresholds.
| Type/metric | Calculation + population | Source / cadence | Target / interpretation |
| --- | --- | --- | --- |
| North Star | Definition above; entire mature eligible expense cohort | Authorized GPay group expense/payment telemetry weekly by original creation cohort; currently unavailable | Improve vs randomized holdout; no invented numeric baseline or lift |
| Review adoption | Unique eligible unclear expense reviews started / eligible unclear expenses exposed | Future aggregate events, weekly | Identify drop-off; never maximize AI calls or expose users to friction |
| Unaided task completion | Attempts finishing valid preview or correct unresolved decision without coaching / attempted tasks | Part 6 observation per task | Proposed 3/3 on small formative round; descriptive only |
| Correct reconciliation | Attempts with correct confirmed remainder OR correct unchanged unresolved result / attempts with adjudicated ground truth | Independent expected answer; per release | No wrong deductions in safety fixtures; test live human tasks |
| Confirmed agreement | Reconciled unclear expenses with independent agreement of required parties / reviewed unclear expenses | Future consented group workflow, weekly | Increase vs baseline; user self-confirmation not both-party evidence |
| Time to agreement | Median elapsed time from review start to documented agreement; report abandonment and censoring separately | Future group event timestamps, usability stopwatch as proxy | Less effort vs current workflow; no assumed baseline |
| External-record accuracy | Correctly linked, received, not previously counted repayments / independently verified eligible external repayments | Adjudicated cases, future receipts/authorized records | Avoid false positives; report missed links separately |
| Acknowledged share completion | Confirmed fully settled shares / all required shares in mature expenses | Future original expense ledger, weekly | Diagnostic, not equivalent to full-expense closure |
| AI evidence validity | Responses accepted by semantic validators / requested LLM responses; separate provider, schema, evidence and abstention | Model logs on synthetic inputs; every run | Track accepted extraction, not implementation accuracy; historical 1/3 across revisions, not stable accuracy |
| AI field/ambiguity quality | Correct amount, actor, obligation and inclusion fields / evaluated labelled fields; correct unresolved decisions / ambiguous cases; distinct questions relevant / asked | Gold cases and genuine model output; before releases, stratify by scenario | Target correct fields and abstain if uncertain; no unsupported facts |
| Guardrail: wrong deduction / duplicate | Incorrect deductions or double-counts / adjudicated attempts | Unit/browser and manual ground truth | 0 in test suite; real-world not proven |
| Guardrail: false settlement | Claims of settled without all shares verified / tested expenses | Evaluation and future ledger audit | 0 in safety cases |
| Guardrail: unnecessary AI | Clean or funds-only flows that call LLM / such flows | Provider count and routing checks | 0 by design |
| Guardrail: privacy and cost | Sensitive inputs transmitted, consent violations, unexpected provider calls / tested requests; paid spend | Security test and billing verification | 0 intentional transmissions/unauthorized calls/paid spend under approved policy; filters are incomplete |
| Guardrail: friction and trust | Median clicks/time vs baseline; abandonment; comprehension of local preview / participants | Formative tasks, future controlled test | No added steps for clean balances; track comprehension explicitly |

## Validation design, no causal overclaim
First run ≥3 real tasks, record manual-vs-assistance effort and known answers. Then seek permission for a larger prospective group-level controlled trial: randomize eligible groups (not individuals within group), control sees normal workflow, treatment receives optional review. Prespecify exposure/eligibility, window, sample size using real baseline and minimum meaningful effect, and intention-to-treat analysis; report absolute percentage-point lift with uncertainty, noncompliance and harm guardrails. Track 168-hour completion only from mature original expenses and distinguish reported from verified external payments. No actual GPay telemetry or sample-size calculation exists. The current prototype can validate mechanism/proxies, not seven-day uplift.

# Part 8 | Risks and mitigation register
Ratings qualitative planning judgment, not observed incident probability. Stop immediately on financial/consent breach; disable live mode if model evidence validation, privacy or budget controls fail.
| Risk | Priority | Implemented mitigation | Remaining action / trigger |
| --- | --- | --- | --- |
| Incorrect payable balance/hallucination | High | Evidence/identity/schema validation, immutable recorded ledger and paise arithmetic, explicit confirmations | Adjudicated messy examples, fail closed. Any unauthorized deduction blocks release. |
| Duplicate external payment | High | Normalized same-person/amount text check, previous record comparison and confirmation | Text heuristic cannot identify every transaction; receipts/integration needed. Stop on discovered wrong deduction. |
| Ambiguous actor/expense or prior inclusion | High | Allowed references, unknown/clarification, no auto-apply | Measure false positive/rejection; keep unknown until verified. |
| Confusing local agreement with shared proof | High | Provisional copy, no bank receipt or sync, original unchanged | User tests must demonstrate comprehension; future independent consent/version conflict control before shared writeback. |
| Privacy leakage / prompt injection | High | Consent, anonymous labels, bounded inputs, validation and no provider tools | PII filters incomplete; public live disabled; synthetic-only protected evaluation, restricted logs, expiry/retention controls. Do not share raw transcripts. |
| Quota/cost and reliability | High | Default off, production blocked, bounded tokens, timeout and no retries | Fresh owner approval, verify free plan, authenticated reviewer access and durable atomic quota; serverless process limiter alone insufficient. |
| Session loss and inconsistent group state | Medium/high | Direction tabs preserve work; deliberate reset warning; optional manually copied summary | Refresh/leave lose data; local copy is not shared state. Future secure storage and versioned group approval only if required. |
| Social pressure / visibility | Medium/high | No automated nudges, nonjudgmental states, user-initiated copy only | Monitor discomfort; no shame rankings or broad publication of debt. |
| Added effort / low adoption | Medium | Clean/funds bypass, compact guided workflow | Compare time and help; remove steps not needed for reconciliation. |
| False attribution of impact | High | Mature-window definition, no baseline claim, clear research/sample boundaries | Controlled group outcome experiment; report limitations and negative outcomes. |
| Product-specific transferability | Medium/high | Evidence scope tagging and conservative selection | GPay-focused interviews/test cases and independently verified new evidence; no relabeling competitor records. |
