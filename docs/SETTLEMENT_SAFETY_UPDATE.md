# Settlement safety and usability follow-up

Baseline: public release commit `11a866c` (Feedback Update + Visual Refinement).
Feedback source: AI-assisted evaluator feedback provided by the project owner. This is not a human participant, and the supplied ratings must not be included in human usability metrics.

| Reported finding | Design response |
| --- | --- |
| Rewording the same ₹1,000 payment could bypass duplicate checks. | The deterministic ledger rejects same-person, same-amount descriptions that match after case, punctuation, word order and common connecting-word normalization. This also applies to provider request validation. Earlier payment amount, description and expense allocations appear immediately beside a separate-payment confirmation. A matching entry cannot be overridden by checking the box. |
| Switching payment direction reset the provisional balance. | Both direction workspaces retain their own confirmed payments, corrections, unresolved entries and mounted draft form state while the trip is open; their ledgers are independent. No discard warning on a tab switch. Reset/change trip still explicitly discards session data. |
| Recorded amount appeared above the new result. | Result removes the original context header; the selected expense's provisional amount and your trip total are identified separately. Overview leads with the local preview if changed and labels the earlier recorded amount. |
| Incoming balance for the same friend was absent from payment review. | Show separate opposite-direction amount and expenses for that recipient, using the other workspace's current local preview where applicable. Do not net or apply a debt offset. |
| Group total wording was ambiguous. | Your total for this trip, with the direction stated. |
| Missing reduction amount disabled the action without explanation. | Required-to-apply label and specific reason show what to supply; leave unknown adjustments unresolved. |
| Kasol note was prefilled. | All review notes start empty with a short placeholder. |
| Evaluator data was visible to testers. | Evaluator and raw-data download are not rendered in ordinary and hosted sessions. Research access requires local loopback URL with `?evaluator=1`. This is a presentation restriction, not an access-control system. |

## Limits
No bank, payment-provider or shared-group verification. Text-based duplicate matching is conservative, not a proof of payment identity; entirely different paraphrases and misreported details can still be ambiguous. Users must compare receipts and independently confirm a genuinely different payment. The prototype is session-only: refresh, reset or leaving a trip may discard local data. Original recorded balances and integer-paise arithmetic remain authoritative; no automatic offset or money movement. Live provider calls remain disabled on the public release. No new dependencies, deployment, live provider requests, or participant data collection are included in this change.

## Verification completed locally

- Lint, TypeScript and production build passed.
- Unit checks: 109/109 passed, including three new duplicate-identity/confirmation regression checks.
- Browser sweep: 103/104 passed initially (mobile and desktop Chromium viewport emulation). All ten new safety/usability browser cases passed. One existing trip-change test timed out waiting for a deliberately delayed local response. Its observer now handles either response completion or request cancellation from dispatch, while requiring the new trip's note, findings and balance to remain clean. Both viewport variants passed on the focused rerun (2/2). Therefore all 104 distinct browser checks have passing results across the sweep and focused rerun, not a single uninterrupted 104/104 run.
- The actual screenshots were inspected: the Goa hotel balance after ₹1,000 is ₹2,500; your trip total is ₹3,400; Aarav's separate incoming balance is ₹250. The duplicate review shows the earlier payment and disables the duplicate override.
- Installation tested on the reconstructed prior release with simulated Windows line endings: incompatible file refused without any writes, all 17 intended files verified byte-for-byte, and reinstall was idempotent.
- No real-user feedback or settlement outcomes were measured in these engineering checks. No live AI inference, Git push, or production deployment.
