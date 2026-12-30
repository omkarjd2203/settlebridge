# Feedback-driven improvements
Source baseline: the previously deployed SettleBridge GitHub release archive. These fixes are based on the four observations supplied by the owner; no independent participant identities, timings or feedback were fabricated.

## Changes
1. Recorded outstanding remains immutable. A proposed adjustment or a pending friend confirmation is not a ledger event; only user-attested receipt, prior exclusion, allocation and/or agreement may update the provisional preview. No request is sent to any friend.
2. The local review history shows the recorded outstanding, balance immediately before the adjustment (if different), delta, proposed/confirmed balance, local timestamp and anonymous note. A real original share may be unavailable; we deliberately show the original recorded outstanding instead of fabricating the original share. Saved proposals are the latest review per expense and type; confirmed changes have their own entries. Undo removes the corresponding confirmation and its local history entry. Session reset discards the history; no external or multi-user sync.
3. The public build explicitly describes rule-based checks. The private live path remains gated and impossible in production or Vercel. The browser has an 8-second request timeout for rule-only sessions and 30 seconds when private live mode is configured. Unavailable or invalid responses fall back to safe local abstention or grounded local rule findings. No bank/GPay synchronization, no live API request made for this update.
4. Exact INR inputs accept ₹, Rs. and INR prefixes and properly grouped amounts. Tests cover one-paise arithmetic, uneven splits, over-allocation, invalid grouping, excessive decimal precision, mixed money expressions, cab/train/advance/split and selected Hinglish idioms. Local language detection remains limited and does not infer a payment or agreement.

## Test evidence
- Lint, TypeScript and production build passed.
- 104 unit tests passed (98 existing and 6 new). The standard npm test wrapper was prevented from creating its IPC socket in this sandbox; equivalent Node --import tsx --test tests/*.test.ts ran the actual test files successfully.
- Six newly added browser checks passed across 360×800 and 1280×920 viewports.
- Additional mobile spot-checks verified that the pending and confirmed summaries fit without horizontal overflow.
- Existing production release is not changed by this package. No live Groq API calls, paid use, deployment or Git push were performed.

This is engineering and usability readiness evidence only, not proof of genuine participant value or seven-day settlement improvement.

Full regression suite: 88/88 browser tests passed, including all 82 existing checks. Total 192/192 distinct automated unit/browser checks passed, zero failures or skips.
