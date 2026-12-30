# SettleBridge
Independent student research prototype exploring closure of shared-expense obligations.
Not affiliated with Google Pay and does not initiate or move money, verify banks, or change external balances.

## Hosted usability release
- Use synthetic sample data or anonymous aliases only. Do not enter real names, bank details, transaction identifiers, credentials, private chats or personal payment information.
- Hosted analysis uses deterministic fallback. Live Groq is deliberately blocked in production and Vercel by the existing API route.
- All financial adjustments are provisional local previews and require explicit confirmation. No group-wide settlement claim.
- The exact audited application, core logic and test files are included, as are two minimized synthetic regression fixtures required by the tests. The original historical reports, source Git history, screenshots, private credentials and personal research evidence are retained only in the original development project. Neither of the two included JSON files is a complete historical evaluation record.

## Local verification
Use Node.js 24.x and npm. Run npm ci, npm run lint, npm run typecheck, npm test, npm run build. Run npm start for the production build. Browser tests: start the local production server on port 3000 in one terminal, then npm run e2e in another terminal with Playwright Chromium installed or BROWSER_CHANNEL=chrome for installed Chrome.

## Deployment
Import the private repository on Vercel as Next.js; select Node.js 24.x, root directory ./, build npm run build. Set server environment AI_LIVE_ENABLED=false and do not configure any Groq key. Do not add analytics or collecting participant data by default. Test the deployed link signed out using synthetic input before inviting participants. Actual participant research, live inference and seven-day impact validation remain distinct tasks.

This source snapshot matches the independent audited code (previously 180/180 automated tests and 132/132 additional finite journey checks); the published service has not yet been deployed or tested.
