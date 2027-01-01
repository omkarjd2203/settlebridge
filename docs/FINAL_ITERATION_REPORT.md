> Historical release notes. See the [graduation guide](REVIEWER_GUIDE.md) for current results and public replay. Access controls apply to new inference only.

# SettleBridge final local iteration

The baseline was main at 7cc53ff0154c2e69184fe5b11dbc844d84b8be81. SettleBridge is an independent simulation. No new live inference, hosted quota access, service configuration, push or deployment occurred during this iteration.

## What changed and how to check it

| Reported problem or gap | Implemented change | Verification |
|---|---|---|
| Rewording a payment could reduce the balance twice | Compare all events across expenses by session group, direction, counterparty and integer paise. Block known descriptions and reused labels or times. Require a separate decision, explicit confirmation and distinct structured evidence on high risk. Recheck in the ledger. | supervised.test.ts and settlement-safety.spec.ts cover receipt normalization, time, multiple matches, edits, repeated events, double click and tabs. Goa hotel ₹3,500 → ₹2,500 after one payment. Rewording leaves ₹2,500. A separate confirmed ₹1,000 with a new label leaves ₹1,500. |
| A new share looked disputed | Separate original recorded status from neutral, disputed, pending and locally confirmed review states. | pilot.spec.ts adds rent and internet, raises a rent issue and keeps an unconfirmed proposal out of the calculation. |
| Confusing note labels and execution modes | Explain inputs, use placeholders, name manual and rules options, separate uncertainty from next checks and label replay. | pilot, feedback, contract, frozen and v2 browser tests, plus mode mapping unit tests. |
| Summary did not explain what to confirm | Summarize original, applied, proposed and remaining amounts from the selected scope. Ask the recipient to compare. No auto-send. | Summary unit and browser tests cover unchanged proposals, copy success and failure with keyboard recovery. |
| Live AI previously isolated from ordinary users | Add supervised access within normal demo review. Reuse the existing extraction and evidence pipeline. Extend grounded handling of third parties, share disputes and payment method. | Mocked transport and storage tests cover validation, partial Hinglish, injection, errors, access, concurrency, replay and exhaustion. Browser tests mark intercepted inference as offline replay. |
| Customer and outcome evidence incomplete | Separate surveys, narratives, technical checks and future human tasks. Define seven-day closure at group level. | [Evidence audit](RESEARCH_BRIDGE_PROVISIONAL.md), [human study](PART6_USER_TESTING.md), [matched comparisons](AI_EVALUATION_PROTOCOL.md) and [metrics](PART7_8_METRICS_RISKS.md). |

## Local quality gates

The original checkout passed lint, typecheck, production build, 158 unit tests and 126 browser tests (284/284). The historical result is retained separately. Final run passed npm run lint, npm run typecheck, npm test (176/176), npm run build and npm run e2e (130/130). Chrome used two workers against the local production build with live services disabled. Phone 360×800 and desktop 1280×920 each passed 65 tests. Total 306/306, including 18 new unit cases and four new browser executions. Browser checks covered navigation, keyboard controls, error recovery, responsive layout and public rules. These are viewport simulations.

The first updated run exposed two overly specific phone test selectors. They were corrected to match the accessible controls. The existing journey tests now use the updated action names and require the stronger confirmation flow. No original journey was removed. The offline six-case harness additionally passed six positive, six mixed and six stop-condition checks. These are separate from npm test.

## Implemented, awaiting live configuration

[Activation and controls](AI_USER_FLOW_ARCHITECTURE.md) cover the disabled tester campaign. A facilitator must approve fictional text and obtain consent. The hard limit is six attempts for one campaign, shared across testers. Stored reservation state is authoritative. A stranded active marker requires investigation. Filters and exception keywords can miss sensitive data or reject valid language. Manual review remains available. Provider reliability, real quota behavior and the revised prompt have no new live result.

Confirmation remains local to a session. An entered timestamp or receipt nickname is user testimony. A person can supply incorrect information, matching descriptions can conservatively block distinct payments, and free-form historical payment notes may lack comparable structured data. Switching direction preserves work. Reloading or leaving can lose it. No bank check, shared write, actual payment or friend approval is implied.

## Historical evidence

- The earlier benchmark recorded one full validation and five fallbacks. Its hosted browser segment passed case 1 and rejected case 2 for inclusion. The remaining cases used a separate local harness.
- On 7cc53ff actual local Groq inference with storage doubles returned four full validations, two useful partial results and no complete fallback. Six core matches and six unchanged ledgers do not establish six full validations, hosted reliability or population accuracy. Both benchmarks predate the new behavior.
- Of 271 secondary records, 199 came from Reddit and six were Google Pay specific. Of 131 friction records, 46 concerned app bugs or UX, 19 split disputes and eight manual matching. This supports a targeted hypothesis without establishing prevalence.
- The workbook audit identified 27 eligible survey responses. Among 18 narratives, 14 were explicitly simulated or AI-prepared and four have unverified provenance. No verified interviews are counted from those narratives. Review ratings of ease 3.5/5, trust 4/5, clarity 4/5 and helps settle sooner 3/5 remain unverified.

## Pending human validation and future research

Run five consented interviews and at least three observed sessions, count overlap, report actual paired performance and follow up at day seven. Keep missing observations missing. Track copy and reported sending separately. Review the full graduation rubric against anonymized evidence and obtain separate approval for any live campaign. A future controlled group trial with verified payments and mature cohorts is required to estimate settlement impact. No uplift is claimed.
