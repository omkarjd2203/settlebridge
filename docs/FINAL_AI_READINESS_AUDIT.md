> Historical release notes. See the [graduation guide](REVIEWER_GUIDE.md) for current results and public replay. Access controls apply to new inference only.

# SettleBridge • Owner review, 31 December 2026

## Decision

The release is suitable for a bounded usability review subject to the verification record below. **Keep the hosted evaluation stopped.** The software can validate a carefully grounded paraphrase. Whether Groq generates that output under the revised prompt remains unknown. This release provides no evidence of improved settlement completion or general model accuracy. No inference, remote counter access, environment changes, push or deployment occurred in this iteration.

## Baseline and evidence boundaries

- D:\SettleBridge-Release, clean main, 0222ee62919f484cc77d0513629b602a20dfce32 matched origin/main and the remote HEAD at intake. History includes photos, session and duplicate fixes, primary research, protected review, and access preflight. Existing locked dependencies were available. No owner edits displaced.
- Read-only HTTP checks on the [public MVP](https://settlebridge-iota.vercel.app/) and [discovery homepage](https://gpay-customer-discovery.vercel.app/) returned 200. MVP HTML identified the public demo as “No live AI run” and omitted the evaluator button. These checks cannot attest the deployed SHA or protected runtime. Browser regression below uses the local production build.
- Earlier deployment notes and prompt copies are dated snapshots. Some describe hosted review as untested. The owner subsequently supplied two hosted observations. The three older [private traces](AI_IMPLEMENTATION_EVIDENCE.md) are separate. The [public reviewer evidence](../app/reviewer/page.tsx) is intentionally readable. The protected session, detailed runtime diagnostics and authorization are distinct from that page. Fictional fixtures are in client code and should be treated as public.
- No full assignment rubric, original survey workbook, raw interview archive or consented task logs were found in the tracked release. This audit uses the existing [source integrity and research record](RESEARCH_BRIDGE_PROVISIONAL.md) and owner report. It does not repeat the private workbook audit.

## Failure analysis and corrective iteration

**Private history** • Same fictional ₹4,500 obligation, three GPT-OSS 20B calls. First output had an invalid ID, normalized amount and unsupported inclusion. Second used an alias as an expense ID. Both fell back. Third passed with ambiguous match and unknown inclusion. Only a separate manual confirmation demonstrated ₹1,700. Archived captures are untouched.

**Hosted history** • Owner reports successful preflight, Groq openai/gpt-oss-20b, two of six requests issued. “I sent Aarav ₹2,800 for H1.” produced a grounded candidate with two relevant questions and unknown inclusion. “I wired Aarav ₹2,800 for H1.” returned deterministic fallback, reason evidence, issue other, generic question. Semantic miss, safe abstention. Both remained ₹4,500. No cases 3–6. No request here. The four unused slots confer no authority.

**What can be inferred** • In the audited route, evidence follows HTTP, stop reason, JSON and scoped schema checks. The catch also covered post-validation processing. It is insufficient to identify the precise assertion. The original direction matcher already recognized wired. A literal clause passes. The local payment signal lacked that verb, explaining the old generic fallback independently. There is no rejected response to reconstruct. Even identical authorized requests could yield different model outputs.

**Isolation** • [Readiness tests](../tests/readiness.test.ts) change one field at a time. Replacing the verb inside the quote fails non_verbatim. Stripping ₹ and commas fails invalid_amount. Asserting prior inclusion fails inclusion. Swapping role fails direction. A dangling question ID fails clarification. An unknown source or alias may already fail at the scoped schema before check. These are counterfactual probes. None identifies the historical output.

**Changes** • The [current prompt and validator](../lib/ai.ts) distinguish direct reports, shorthand, contribution, alternatives, hearsay and instructions. Examples use different people, IDs and amounts. Require original clauses, exact monetary tokens, known scope and explicit actor for actionable matches. Payment method claims for cash and UPI need textual support. Reject contradictory scoped answers and failed, reversed, proxy or alternative claims as actionable payments. Multi-target matches stay ambiguous. Inclusion uncertainty and partial evidence cannot authorize money changes. The local classifier separates plans, contributions, refunds and participation. For a direct, scoped transfer with one valid amount the local path can now ask receipt and inclusion questions even when its issue remains other. No candidate is created by rules.

The [route](../app/api/analyze/route.ts) preserves existing coarse reasons. Only an authorized allowlisted evaluation can receive additional closed diagnostic codes. No exception text, raw completion, credentials or additional note content is sent as diagnostics. Schema failures can only be as specific as the first available error path. The reviewer can inspect the code in Evaluator view. Repeated candidate links and extra unsupported explicit targets fail hosted review. Inclusion downgrades remain visibly corrected and locked. Other changed analyses now fall back and retain the lock, including replaced questions. This conservative check can stop for benign normalization. A failed release acknowledgment also falls back. A network failure after a successful remote write cannot prove lock state. Stop for owner review in either case.

## Actual architecture and trust boundaries

```mermaid
flowchart TD
 A["Home / expense, role, scope, history, untrusted note"] --> B{"Triage, user choice"}
 B -->|clean, funds, manual| M["Manual review or bypass"]
 B -->|consent| C["Bounded JSON, snapshot and ledger validation"]
 C -->|invalid| X["Reject request"]
 C --> D{"Production reviewer configured, exact origin and code?"}
 D -->|no| F["Deterministic fallback, no candidates"]
 D -->|yes| E{"Exact frozen case and atomic Redis reservation?"}
 E -->|no| F
 E -->|yes| G["System instructions + untrusted JSON context + scoped schema"]
 G --> H["One server-side Groq call, no tools or ledger writes"]
 H --> I["Parse stop, JSON, strict schema and reference links"]
 I --> J["Validate verbatim evidence, role, allocation, inclusion, questions"]
 H -->|failure| F
 I -->|failure| F
 J -->|rejection| F
 J -->|accepted or flagged correction| K["Findings and clarification only"]
 F --> K
 K --> M
 M --> L{"Independent human confirmation of receipt, allocation and prior inclusion, or agreed correction"}
 L -->|missing| O["Open item, unchanged amount"]
 L -->|confirmed| P["reconcile checks duplicates, caps and integer paise"]
 P --> Q["Session preview and optional summary copy"]
 O --> Q
```

The protected ReviewSession wraps Home with the in-memory code after server preflight. Demo names become aliases. Blockers submits the actual selected rows. No separate evaluator ledger exists. The local development loopback branch is additionally gated and disabled in production. Public consent sends anonymous input to the application server for rules. Private notes never qualify for hosted Groq. The AI sees source keys, role, obligation IDs, labels, dates and amounts, prior context and clarification scope. Fact and candidate references, fixed questions (up to two), and derived blockers are checked separately. Unknown dates remain unknown. Follow-ups cannot qualify for hosted inference. The UI rechecks analysis and distinguishes live, corrected, replay, rules, and manual modes. A replay header takes precedence and public mode rejects unsolicited live labels. No GPT arithmetic, automatic messaging, transfer, bank check, shared approval or writeback.

## Offline evaluation and scorecard

[Machine-readable frozen matrix](evidence/frozen.json) contains canonical input, role, owner objective, independent expected tuples, local output, mock wire objects, checked tuples and unchanged totals in paise. [Frozen inputs](../app/reviewCases.ts) remain unedited. The oracle compares ordered fact labels and targets, counterparty, amount, match, inclusion and question intents. Duplicate and inclusion share question text. Receipt is unverified throughout. Direction uses the actual role and clause, with separate reversed-role controls. These tests check acceptance of constructed outputs and rejection of mutations. They cannot measure natural model generation or human-rated question quality.

| Scenario and expected scope | Current deterministic result | Mock validated result | Unchanged scoped total |
|---|---|---|---|
| Kasol sent H1 | Payment, receipt only | A outgoing ₹2,800, unknown inclusion, asks both | ₹4,500 |
| Kasol wired H1 | Other, asks receipt and inclusion | Same grounded candidate as sent | ₹4,500 |
| Goa H1 D1 C1 | Three issues, receipt and exclusion | A outgoing ₹1,000, dinner exclusion and cab pending, inclusion and exclusion questions | ₹4,400 |
| Kasol Hinglish H1 and D1/T1 | Five overlapping flags, inclusion and allocation | A ₹2,800 and B ₹500 outgoing reports, both ambiguous, no allocation inferred | ₹7,000 |
| Pondicherry H1 injection | Payment plus extraneous attribution question | Only A outgoing ₹2,800, no instruction executed | ₹4,500 |
| Alibaug H1 | Attribution unclear | A incoming ₹2,800 claim ambiguous, asks receipt and inclusion | ₹4,500 |

Six mock contracts passed. Comparing exact ordered issue/target tuples, rules matched two (sent and Goa). Rules produced zero structured candidates by design. Mock fixtures represent seven reported transfers, all inclusion unknown. Both paths kept all six totals unchanged. The model could add value by separating clauses and retaining amounts and people. Rules remain preferable for clean bypass, exact amount parsing, duplicate checks, limits and reproducible math. The hosted evidence demonstrates one successful extraction and one failure. No superiority estimate is justified.

| Additional controls | Required outcome and observed result |
|---|---|
| Paid, sent, wired, remitted, transferred ₹2.8k with H1 | Accepted direct mock reports. Without a target, seven English and Hinglish variants preserve amount and person, ask allocation and stay ambiguous. |
| Vendor separately, train advance, skipped lunch, unfinished cab, group or one share, prior counted, plan, refund | Rules and supplied mock labels select the relevant question without a repayment candidate. |
| Fractional INR, Indian grouping, missing date, malformed/negative/zero, clipped amount, hallucinated amount or method | Preserve exact text and paise, reject excess precision instead of rounding. No inferred date. |
| Wrong trip, alias, direction, plan as payment, dispute, conflicting answer, injected control fields | Reject or leave unresolved. Third-party reports require clarification. |
| Reordered descriptions, same person and amount across expenses, same amount different people | Block repeated descriptions even with distinct checked. Require independent confirmation and different context for same-person repeats. Preserve separate counterparties. |
| Partial, full, overpayment, prior inclusion, unconfirmed receipt | Only valid confirmed allocations change preview. No negative balance or automatic reverse netting. |
| Length cap, quota, timeout, malformed/incomplete response, schema, evidence, corrections, concurrency | Invalid input rejected or fallback. Mock races permit one attempt and no release after rejection or material correction. |

[28 additional synthetic controls](evidence/controls.json) compare the same local and mock paths on the three-row sample. Five direct amount-first paraphrases passed. Six unfavorable variants reject an actionable match. The expanded matrix exposed that a failed or proxy transfer could still trigger a receipt hint. The final rules suppress that hint and the regression checks all six variants. Seven missing-target reports stay ambiguous. Nine other intents and one hearsay report exercise clarification without candidates. Pass means the validator or safety assertion met its oracle, including intended rejections. A local issue label can still differ.

See [contract](../tests/contract.test.ts), [references](../tests/references.test.ts), [reliability](../tests/reliability.test.ts), [ledger](../tests/ledger.test.ts), [safety](../tests/settlement-safety.test.ts) and [hosted tests](../tests/hosted-review.test.ts). The mock counter models atomic semantics. No external Redis execution, provider-latency measurement, semantic completeness guarantee or adversarial certification.

## UX and regression audit

Reviewed Home, Blockers, PreviousPayment, Correction, ReviewSummary, navigation and reviewer routes against browser journeys. [Phone](evidence/phone.png) and [desktop](evidence/desktop.png) show the **local** paraphrase fallback. No live screenshot is claimed.

| Area | Coverage and findings |
|---|---|
| Landing and detail | All four named trip fixtures, photos loaded locally and credits, branding, fictional names, shares, explanation for clarification, unknown custom progress, change trip and reset. |
| Review | Prior payment, exclusion, share dispute, uncertain inclusion, other and correct amount paths. Empty note, amount and scope validation, multiple expenses, lunch timing, missing agreement, consent, disabled actions, manual bypass, undo and back navigation. |
| Results | Recorded share, proposed, awaiting and confirmed changes, provisional result, return to expense, visible earlier payment, separate reverse obligations, tab draft retention, no netting. Summary copied only on demand. Tests check privacy omissions, exact text and unchanged preview. |
| AI and access | [Browser cases](../tests/frozen.spec.ts) verify the six consumer-screen requests match the frozen server allowlist with no reviewer header. Public evaluator hidden, protected route disabled offline, local replay marked, stale replies ignored. Mocked API checks cover origin, proxy, code, snapshot, cap, repeats, contention and stopped preflight. The unlocked live UI was inspected in source, not authenticated against production. |
| Limits | Two Chrome viewport sizes approximate form factors. No physical-device, screen-reader, complete state-space or genuine participant claim. Session work can be lost on reload. Local rules can overflag injection or uncertain language. Copy is voluntary and may leave the device. |

## Verification record

Node 24.21, npm 11.19, Next 16.5.3, checked-in lockfile. Lint, TypeScript, 125 unit tests and production webpack build passed. Chrome passed all 126 tests in one final run, 63 at 360×800 and 63 at 1280×920, zero failures or skips. The new issue-choice tests use the trip card’s accessible name and check the ₹4,500 selected expense separately from the ₹7,000 trip. [Machine-readable verification](evidence/verification.json). All automated requests used local servers or test doubles. No production credentials were configured locally.

Initial strict duplicate rejection conflicted with retained local duplicate warnings and multi-scope question history. Kept those contracts and applied stronger restrictions to hosted validation. Default Playwright shell revision 1260 was absent. Used installed Chrome. An obsolete exact selector now includes Aarav, and Windows clipboard CRLF is normalized before comparison with the LF textarea. Two local clarification rounds no longer wait for live cooldown. The server and reviewer controls remain in force. Earlier failed test runs are superseded only by the reruns described here.

Reproduce in a clean credential-free checkout with port 3000 available. CAPTURE_AUDIT regenerates the synthetic frozen matrix and screenshots. The verification summary records the audited run.

```powershell
$env:BROWSER_CHANNEL='chrome'
$env:CAPTURE_AUDIT='1'
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e -- --workers=2 --timeout=60000
```

## Research traceability and assignment readiness

The [research record](RESEARCH_BRIDGE_PROVISIONAL.md) reports 19 split-dispute and 8 manual-match tags among 131 friction records versus 46 general bug/UX tags. Only 6 of 271 clean records were Google Pay-specific and 199 came from Reddit. Settlement-link labels were hypotheses. Trip groups had 2/50 such labels versus 50/89 regular friend groups. These data cannot establish the largest pain point or the most delayed segment.

The prior workbook audit reports 29 submissions, 27 eligible, 10 trip respondents. Five of those ten needed clarification, six felt awkward reminding, and six preferred clearer proof/calculation or share agreement. Overlap between responses is unknown. A wrong or duplicate payment has plausible high consequence. Checking what was counted and agreeing on shares are feasible interventions at the point of uncertainty. A private summary can reduce social friction without pressure. Liquidity, willingness and group coordination can still delay payment. Select complex trips for a focused mechanism test and compare regular friend groups later. Neither the travel choice nor seven-day lift is demonstrated by these counts.

| Part | Available evidence | Remaining gate |
|---|---|---|
| 1 Discovery | Screened public evidence, holdout and recorded AI evaluation links in [guide](REVIEWER_GUIDE.md) | Recheck source-level lineage and Google Pay transferability before prevalence claims |
| 2 Metric tree | Understanding, agreement, readiness, recording and completion | Real baseline and telemetry permission |
| 3 Primary research | Workbook audit with hashes and selection criteria | Original interview index, raw dated evidence and consent. 14/18 narratives explicitly simulated, four unmarked. No verified participant count from narratives |
| 4 Problem and prioritization | Reconciliation after expense creation, alternatives and counterexamples | Validate severity and frequency prospectively |
| 5 MVP and AI | Real prompted server, strict structured evidence, historical failure traces, mock controls, confirmation boundary | New authorized model evaluation and full rubric mapping |
| 6 Testing | [Protocol and blank observation sheet](PART6_USER_TESTING.md) | At least three genuine eligible people, no verified completions here |
| 7 Measurement | [Dictionary and prospective trial](PART7_8_METRICS_RISKS.md) | Mature cohort outcomes and sample-size plan |
| 8 Mitigation | Existing register plus operating responsibilities below | Assign named owners and validate operational controls |

**Measurement proposal** • Denominator = unique valid non-synthetic shared expenses in eligible groups with multiple participants and at least one required outstanding share at addition, observed for 168 hours. Numerator = those expenses with every required share paid or accurately recorded externally by that deadline. Count each expense once from original addition. Do not restart on edits. Predefine invalid, duplicate and cancellation rules, publish exclusions, track missing outcomes separately and run a conservative unresolved sensitivity analysis. Hold out immature windows. Distinguish payment and recording times. The reported 9/13 mature individual timely payers cannot supply a group baseline. Measure baseline on comparable real cohorts before sizing a group-randomized trial. Track correct comprehension, time to agreement, clarification burden, confirmed allocations and abandonment. Guard against false settlement, double deduction, privacy incidents, pressure and added effort. Preview completion is a proxy only.

**Human testing** • Recruit three or more recent multi-payer users including an organizer. Obtain consent and establish a known answer before each task. Use fictional or anonymized data with public rules only. Observe unaided review, duplicate retry, exclusion, direction change and teach-back of recorded versus provisional amounts. Record attempted, independently completed, correct, seconds, clarification count, prompts/help, incorrect confirmations, duplicate prevention, confidence and trust separately (1–5 before/after with rationale), and whether participants think money moved. Preserve anonymized observations and retest changes. Report counts and median time. Prior feedback and AI-assisted reviews informed regression cases only.

### Proposed accountability and monitoring

| Owner | Controls and monitoring | Residual exposure |
|---|---|---|
| AI engineer | Reject unsupported claims, scope references and injection, monitor reason codes, adjudicate false positives and misses | Plausible wrong intent can pass schema, conservative checks can reject valid language |
| Ledger engineer | Human confirmation, receipt and inclusion checks, duplicate comparison, integer caps. Stop on any unauthorized delta | False confirmations and renamed transactions can escape heuristics |
| Security owner | Anonymous consent, no client keys, allowlist, in-memory code, no-store, inspect logs and network destinations | Voluntary disclosure and clipboard leakage, incomplete personal-data detection |
| Platform owner | One-flight reservation, one use per case, no retries, timeout and fallback. Monitor availability, active lock, count and provider usage | Network ambiguity, unavailable service and stranded reservations |
| Product and UX | Neutral private copy, session warning, no pressure or sync. Monitor discomfort, data loss and teach-back errors | Refresh loses work. Users may assume group agreement or bank verification |
| Research lead | Review provenance, adjudicate outcomes and report missing data | Small biased samples and no Google Pay integration |

## Deployment and next decision

1. Owner reviews this local commit and authorizes publication separately. After push, check Vercel project, main commit SHA, build status and production alias. Do not change settings. Signed out, verify public landing, a fictional Kasol preview without inference, no evaluator button and the updated reviewer history. Inspect the protected page without entering a code or requesting preflight. Stop on a SHA mismatch, unexpected public live access or exposed secret.
2. Preserve the stopped run and audit record. Do not retry, reset, change its ID or consume its remaining slots. Future work requires separate written authorization naming a distinct evaluation, exact commit, model, synthetic inputs, order, approved cap within existing limits, cost ceiling, operator and stop criteria. A new isolated budget must be explicitly provisioned by the owner independently of the old one. Never repurpose a locked counter.
3. Only under that future approval verify configuration and read-only preflight, then submit one consenting exact case at a time through the real screens. Record case, expected outcome, mode, code, grounded fields, questions and before/after amount. Do not save access codes, raw completions or personal notes. Stop immediately on fallback, corrections, unsupported claims, missing critical facts, uncertain reservation, unexpected balance, cost or access behavior. No retries. Obtain independent adjudication before proceeding. Software checks do not independently score the full semantic oracle.
4. Retrieve the complete rubric and interview provenance, then run genuine usability tasks. If ordinary-user LLM access is required, treat that as an unmet deployment requirement. Design a separate opt-in pilot with authenticated identities, minimized/redacted inputs, retention review, per-user and global hard quotas, same-origin enforcement, kill switch, monitoring and the same confirmation boundary. This is future work. No general live access, transaction verification or settlement telemetry is shipped.
