# SettleBridge

Independent graduation simulation for reviewing shared expenses. No affiliation with Google Pay. Use fictional data only. No bank verification, external balance updates or money movement occurs. Explicit confirmation affects only the provisional local preview.

[Customer Discovery Engine](https://gpay-customer-discovery.vercel.app/) · [MVP](https://settlebridge-iota.vercel.app/) · [Reviewer dashboard](https://settlebridge-iota.vercel.app/reviewer) · [Six-case replay](https://settlebridge-iota.vercel.app/reviewer/live) · [GitHub](https://github.com/omkarjd2203/settlebridge)

On 31 December 2026, six real Groq requests from an automated local production browser run produced four full validations, one partial interpretation and one safe rules fallback. All six financial checks passed with zero unauthorized deductions and 8,585 tokens consumed. The replay reads saved results without credentials or inference. Public note analysis uses rules.

See the [graduation guide](docs/REVIEWER_GUIDE.md), [supervised report](docs/FINAL_SUPERVISED_AI_EVALUATION.md) and [release checks](docs/GRADUATION_READINESS.md). Hosted links reflect the deployed revision. The replay requires this revision to be deployed.

The survey had 27 eligible responses from 29 submissions. The owner confirms that the original interview inputs were genuine and subsequently refined using AI. Original dated notes were unavailable for independent verification. Of 18 archived narratives, 14 carry simulation labels and four are unmarked. Use them for scenario design only. No verified interview count or verbatim quotations are claimed. Human MVP task results and seven-day group settlement lift remain unverified.

## Local verification
Use Node.js 24.x and npm. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build. Run npm start for the production build. For browser tests leave port 3000 free. After building, run `npm run e2e` with Playwright Chromium installed or `BROWSER_CHANNEL=chrome` for installed Chrome. Playwright starts and stops its own loopback production server with inference disabled.

## Hosting

Reuse the existing Next.js deployment. Public review requires no provider configuration. Keep live inference disabled and secrets server-side. Preserve durable counters and existing administrative protections. See [visual credits](docs/VISUAL_REFINEMENT.md) and [settlement safeguards](docs/SETTLEMENT_SAFETY_UPDATE.md).
