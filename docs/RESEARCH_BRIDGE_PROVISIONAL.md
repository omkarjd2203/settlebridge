# Part 3–4 | Primary research and evidence-to-solution bridge (survey verified against supplied workbook; narrative provenance pending)
**Provenance:** Original response workbook and interview archive supplied 30 Dec 2026 were inspected locally. The workbook contains 29 submissions, 27 eligible after Q1 screening. Four trip narratives were not marked simulated; 14 of 18 narratives are explicitly labelled simulated/AI-prepared. The owner previously described the material as AI-expanded from genuine interviews, but original raw dated interview notes/recordings are not supplied. The four unmarked narratives have unverified provenance. Zero verified interviews can be counted from this archive; the 14 labelled narratives support scenario design only pending provenance. None of the AI-expanded prose is a verbatim participant quote. No raw personal materials are included in the public release. The attached competency scorecard is not the complete assignment rubric.

Current evidence boundary — 27 eligible survey responses. The latest supplied feedback is unverified. Software tests and model trials provide no human task counts. See [interview protocol](PART6_USER_TESTING.md).

## Part 1: What the public evidence establishes
Observed on the [discovery overview](https://gpay-customer-discovery.vercel.app/#overview) and [evidence explorer](https://gpay-customer-discovery.vercel.app/#evidence) on 30 Dec 2026.

- Audited records: 577 = 557 mapped + 20 separate manual holdout. Among 557 mapped: 271 clean candidates, 269 held/context, 17 excluded.
- 131/271 have friction tags. Breakdown: App Bug/UX 46/131 (35.1%); awkwardness 33/131 (25.2%); ignored/late 25/131 (19.1%); split dispute 19/131 (14.5%); manual match 8/131 (6.1%). The two targeted tags total 27/131 (20.6%); not the largest category.
- 67/271 have a settlement-link hypothesis tag; it is not an observed delay. Travel groups 2/50, regular friends 50/89. Travel is not the segment with the most linked tags.
- Reddit accounts for 199/271 (73.4%), and only 6/271 (2.2%) are tagged Google Pay-specific. 44 thread/listing clusters; without Reddit only 4/72 have settlement-linked tags. Public anecdotes are neither independent users nor representative demand. Competitor/general experiences suggest transferable hypotheses about fragmented notes, but not Google Pay-specific frequency, UX defects or causal effects.
- Do not infer a baseline from public data; only two clean records have specific timing and none has after-settlement detail. Competing explanations remain open.

## Part 3: Original survey workbook audit
| Source | Sample |
| --- | --- |
| Response workbook submissions | 29 |
| Eligible: Q1 Yes, shared expense in last 3 months | 27 (2 excluded) |
| Trip / vacation friends | 10 |
| Flatmates / roommates | 9 |
| Regular friend / hobby group | 3 |
| Family / colleagues / other | 2 / 2 / 1 |
| Interview narratives (not independently verified participants) | 18, including 9 trip-specific |
| Explicitly simulated-labelled / unmarked narratives | 14 / 4 |
Do not sum interview and survey counts as unique people; overlap unknown. Convenience sample, self-report, no identity or transaction audit.

| Survey measure | Eligible (n=27) | Trip subset (n=10) |
| --- | --- | --- |
| Q8 Easy to understand | 18 | 5 |
| Q10 Confident | 19 | 6 |
| Q11 Needed clarification | 7 | 5 |
| Q11 Disagreed | 2 | 0 |
| Q17 Awkward to remind others | 10 | 6 |
| Q18 Clearer calculation and expense proof | 8 | 3 |
| Q18 Agreement on individual shares | 5 | 3 |
| Q18 Easier payment or fewer transfers | 3 | 2 |
| Q18 Reminder or agreed deadline | 4 | 0 |
| Q18 Nothing | 4 | 1 |
| Q18 Other / uncertain | 3 | 1 |

**Timing cohort:** Q7 7–30 or 31–90 days ago (15); exclude 2 Q14 “Did not owe anyone”; 13 share payers remain. 9/13 (69.2%) report Q14 within 7 days; 4/13 late. Excluding one upfront payer who reports paying late gives 9/12 (75%). Trip-only matured sample: 3/4 timely, 1/4 late. Six recent trips have incomplete 7-day observation, and two report 8–30-day payment for an expense recorded under seven days ago. Eight eligible respondents selected a delay reason in Q12 despite timely Q14 payment. These are self-reported inconsistencies; do not use delay reason as verified causal data. Q3 typical group speed is not actual full expense closure. Baseline for the North Star remains unknown.

**Interpretation:** 13/27 prefer calculation/proof or agreement; 6/10 among trips. This is directional evidence for reconciliation design (not a statistically representative preference or causal effect). Awkwardness is a concern, not a justification for notifications or social pressure.

## Narrative-derived scenarios (not verified payments)
| Reported case | Mechanism | Implication / counterexample |
| --- | --- | --- |
| Kasol | ₹4,500 request, ₹2,800 external repayment, ₹1,700 remaining on that request, display stayed ₹4,500; ₹3,200 reportedly open on Day 24 at trip level | Match earlier transfers, but never confuse trip and expense totals. |
| Alibaug | Multi-payer, direct transfers, ₹6,000 reportedly open Day 21, reluctance to chase | Clear reconciliation can reduce repeated checking, not guarantee repayment. |
| Gokarna | ₹500 exclusion clarified; final ₹4,500 share paid Day 12 after payout | Clarification did not solve liquidity. |
| Udaipur | Two payers; clear pinned summary and progress updates; closure reported in five days | Multi-payer groups can settle quickly; not causal evidence. |
| Pondicherry | Straightforward four equal shares; closure reported by Day 4 | Avoid burdening clean expenses. |
| Goa | Unequal consumption, multiple payers, direct transfers, spreadsheet and messaging; ₹6,500 reportedly open Day 30 | Fragmentation plus financial and social constraints; not a single-cause problem. |

## Part 4: Why prioritize a smaller problem?
Decision: target people who have a visible but uncertain balance in complex multi-payer trips AFTER expense addition. Prioritize this not by raw complaint volume but because reconciliation can be addressed by grounded interpretation and confirmation within constraints. It plausibly has high consequence where it occurs (wrong payable amount, duplicate payment, disagreement) and lends itself to measured task-level validation. This is a product hypothesis, not a rank derived from survey percentages.

| Opportunity | Decision trade-off |
| --- | --- |
| App bugs/UX | Largest public category, often competitor-specific and heterogeneous; no Google Pay incident telemetry or verified fixes. Bound scope to reconciliation experience. |
| Awkwardness and late/ignored | Important, but reminders/incentives are prohibited and delay can be liquidity/readiness. Support neutral manually shared facts, not pressure. |
| Split dispute, prior/external payments | Smaller frequency; specific evidence-to-action mapping and potentially consequential errors. Test this selected segment first. |

**Problem statement:** A visible balance is not always a trustworthy current obligation when exclusions, previous contributions and external or partial repayments live across chat, receipts and trackers. Help a participant or organizer verify and agree on the current amount without double-counting or asserting receipt. Do not promise to solve liquidity, willingness or all-group coordination.

**Remaining validation:** Retrieve the exact assignment rubric and original anonymized interview index/notes to resolve provenance; establish consent for any quotations. Capture at least three real target-user task observations separately. Update the discovery engine with these anonymized aggregates when its current source is provided. Preserve raw research privately. No claims of seven-day lift, representative prevalence, or verified group closure.
### Private source integrity for reproducibility
Source SHA-256 (raw files remain private): survey workbook `71432e207a3f84333a3eeedd47e141edf134d3edbb51f7e66a63e001d8be2072`; interview archive `02b252e8e84cd67de45fb3348faa81419d65fa8b7d5b67aa8d963cbb70af119f`.
