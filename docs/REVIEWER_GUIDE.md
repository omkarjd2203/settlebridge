# SettleBridge — graduation review and evidence map

> Start with the [current local report](FINAL_ITERATION_REPORT.md), [pilot controls](AI_USER_FLOW_ARCHITECTURE.md) and [evaluation plan](AI_EVALUATION_PROTOCOL.md). Four unmarked narratives remain unverified. No verified interviews or supervised sessions are counted here. Historical links below describe earlier releases.
Prepared 30 December 2026 against release commit 489cbd9 and the existing discovery site. This is an unpublished correction package until the owner installs and deploys it. Research evidence and engineering tests are not human MVP test outcomes.

## Start here
- [Public discovery engine](https://gpay-customer-discovery.vercel.app/#overview)
- [Screened evidence](https://gpay-customer-discovery.vercel.app/#evidence)
- [Metric tree (Part 2)](https://gpay-customer-discovery.vercel.app/#kpi)
- [AI evidence log and human/AI agreement](https://gpay-customer-discovery.vercel.app/#ai-log)
- Reviewer-only evidence route: https://settlebridge-iota.vercel.app/reviewer (available only after this update is deployed; not linked from consumer screens).
- [Public SettleBridge usability release](https://settlebridge-iota.vercel.app/)
- [SettleBridge source](https://github.com/omkarjd2203/settlebridge)
- [Part 3–4 source-checked survey and narrative audit](RESEARCH_BRIDGE_PROVISIONAL.md)
- [Part 5 actual system prompt and live evidence](AI_IMPLEMENTATION_EVIDENCE.md)
- [Part 6 real task protocol and results sheet](PART6_USER_TESTING.md)
- [Part 7 metrics and Part 8 risk register](PART7_8_METRICS_RISKS.md)

## Status against review
| Concern | Verified status | Next closure gate |
|---|---|---|
| Hosted LLM | Ordinary visitors use rules. Hosted reviewer cases 1–2 previously produced one pass and one inclusion failure. The separate 7cc53ff local run had four full and two partial results. Ordinary tester access awaits live verification. | Separately approved protected hosted evaluation; do not claim public fallback is live AI. |
| Primary research limits | Supplied workbook: 29 submissions, 27 eligible, 10 trip respondents; 18 narratives, 14 explicitly simulated-labelled; no complete assignment rubric or original interview recordings. | Resolve interview provenance and publish anonymized survey evidence in discovery source when available. |
| Evidence/solution gap | Discovery shows 46 app/UX vs 19 split dispute + 8 manual match of 131 friction-tagged records; only 2/50 travel records linked to settlement versus 50/89 regular friends. | Explain targeted, tractable problem using primary evidence and counterexamples, not claim largest population burden. |
| Seven-day link | Local confirmation only, no payment/sync; original balance remains unchanged. | User-controlled read-only copyable review summary in this update can support manual reconciliation; persistence and all-share settlement measurement are separate future integration requirements. |
| Parts 2, 6, 7, 8 | Part 2 KPI tree is already live; Part 6 genuine post-update observations unavailable; Part 7 and 8 definitions/register provided in this package. | Collect at least three genuine target-user tasks; fill actual observed outcomes and source artifacts; run prospective validation before claiming impact. |
| AI work | Current prompt and scoped schema in code; discovery AI log already documents 20 holdout rows, 17 fields, errors and defaults. Original three synthetic Groq responses are retained in private archive. | Make the historical workflow and limits easy to find; validate new model cases only with fresh approval. |

## Product boundary
The intervention is after expense addition and before payment or external-payment recording. It is not a replacement for basic bill splitting. The customer can choose to copy a local preview for manual clarification; SettleBridge sends nothing, does not move money, does not verify receipts or alter group records, and does not establish seven-day closure. Clean balances bypass AI. No debtor reminders, rewards, or rail changes.

## Prior graduation package verification (superseded by new build results)
Lint, typecheck and production build passed; /reviewer generated as a static route. 112 unit tests passed (109 preserved + 3 new), using Node's TSX import runner because the sandbox disallows the TSX CLI IPC socket. Built HTML verified reviewer evidence is separate from the landing page. Four new browser cases (2 each, mobile/desktop) are included but not executed here because the current environment's Chromium binary is unavailable. The previous release browser tests are not evidence that the new pages have passed. Confirm clipboard behavior and navigation on the owner's local browser before public deployment. Verified installer refused mismatch without modifying files, then installed exact content using Windows-style line endings, preserved environment sentinel and was idempotent. No provider call, dependency operation, push, deployment or research-data modification.
