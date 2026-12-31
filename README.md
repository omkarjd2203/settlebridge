# SettleBridge

[Current local iteration](docs/FINAL_ITERATION_REPORT.md) · [Supervised pilot](docs/AI_USER_FLOW_ARCHITECTURE.md) · [Matched evaluation](docs/AI_EVALUATION_PROTOCOL.md). Public review defaults to basic rules. The separate fictional tester campaign is disabled by default. Same-person repeat amounts need distinct structured evidence and explicit local confirmation. The survey has 27 eligible responses. Four unverified and 14 simulated narratives establish no verified interview count. Human validation remains pending. Earlier release notes follow.

[Final readiness audit, offline scorecard and stopped hosted evaluation](docs/FINAL_AI_READINESS_AUDIT.md) supersedes deployment and verification status in earlier notes.
Independent student research prototype exploring closure of shared-expense obligations.
Not affiliated with Google Pay and does not initiate or move money, verify banks, or change external balances.

## Hosted usability release
- Use synthetic sample data or anonymous aliases only. Do not enter real names, bank details, transaction identifiers, credentials, private chats or personal payment information.
- Public hosted analysis uses basic rules. A separately gated, default-off synthetic reviewer session can use live Groq only with explicit owner configuration and a durable atomic budget.
- All financial adjustments are provisional local previews and require explicit confirmation. No group-wide settlement claim.
- The exact audited application, core logic and test files are included, as are two minimized synthetic regression fixtures required by the tests. The original historical reports, source Git history, screenshots, private credentials and personal research evidence are retained only in the original development project. Neither of the two included JSON files is a complete historical evaluation record.

## Local verification
Use Node.js 24.x and npm. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build. Run npm start for the production build. For browser tests leave port 3000 free. After building, run `npm run e2e` with Playwright Chromium installed or `BROWSER_CHANNEL=chrome` for installed Chrome. Playwright starts and stops its own loopback production server with inference disabled.

## Deployment
Import the private repository on Vercel as Next.js; select Node.js 24.x, root directory ./, build npm run build. Set server environment AI_LIVE_ENABLED=false and do not configure any Groq key. Do not add analytics or collecting participant data by default. Test the deployed link signed out using synthetic input before inviting participants. Actual participant research, live inference and seven-day impact validation remain distinct tasks.

This source snapshot matches the independent audited code (previously 180/180 automated tests and 132/132 additional finite journey checks); that original release was subsequently deployed. This feedback update is not yet deployed.

## Feedback-driven refinement (local source update)
- Distinguish the original recorded outstanding, proposed adjustment, awaiting friend confirmation, and user-confirmed local preview.
- Show a session-only review history with the recorded amount, amount before the change, reduction, resulting/proposed balance, local review time and anonymous note. This is neither a bank ledger nor a shared confirmation service. Unknown/missing agreements do not change the math.
- Public note-check consent and status disclose rule-based assistance; browser requests are bounded and safely fall back to local rules. Private development can still use the separately gated Groq path. No live provider requests were made for this update.
- Added mixed INR input/paise precision tests and selected English/Hinglish idiom tests. Phrase recognition remains heuristic and never authorizes a deduction.

## Contextual visual refinement
Demo trips now use real destination photographs (with license and source credits), fictional Indian participant names, an original SettleBridge mark, and specific questions for unclear sample balances. The app remains an independent simulation, visibly separate from Google Pay; no actual GPay sync or transaction is implied. See [visual refinement notes and image credits](docs/VISUAL_REFINEMENT.md).

## Settlement safety follow-up
Duplicate descriptions are checked despite reordering, punctuation and common connecting words, earlier payments are shown for comparison, and direction tabs preserve the separate review workspaces until the trip is reset or closed. See [settlement safety update](docs/SETTLEMENT_SAFETY_UPDATE.md). The diagnostic evaluator is local opt-in only: use `http://127.0.0.1:3050/?evaluator=1` when running the prototype locally; testers do not see an evaluator button.

## Graduation reviewer evidence and handoff
See the [reviewer guide](docs/REVIEWER_GUIDE.md) for direct links to the existing discovery KPI tree and AI evidence log, the current prompt and genuine historical evaluation, the provisional primary-research bridge, the human task protocol, metrics and risk register. Part 6 outcomes are not invented, and the survey summary was checked against the supplied workbook; interview provenance remains pending. The participant-facing result now offers an optional copyable local balance summary; it sends nothing and does not certify payment, group agreement or settlement. Unrestricted public inference remains disabled. See the [controlled assessor setup](docs/HOSTED_AI_REVIEW.md); no live calls were authorized or executed in this update.
