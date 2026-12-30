# SettleBridge – contextual visual refinement

Based on the previously applied Feedback Update in the GitHub-connected release folder. No change to ledger arithmetic, API routes, production live-mode policy, dependencies, payment safeguards, or historical research evidence.

## Consumer experience
- Original linked-bridge symbol, neutral canvas, blue actions, typography and named participant avatars; intentionally distinct from Google Pay.
- Actual photos on the demo trip chooser, overview and expense detail, stored locally with no third-party image request.
- Fictional Indian names (Aarav, Meera, Rohan, Ananya and others) in demo views, selectors, findings and review history. Canonical aliases remain internal. Typed fictional names are normalized for scope/evidence validation before analysis; custom trips remain anonymous.
- Specific sample questions for unclear expenses; a generic honest explanation for custom or edited rows without a recorded reason. The Alibaug hotel question is synthetic fixture context, not a statement of a real repayment.
- Unknown group information is not fabricated. Original recorded amounts and confirmation requirements are unchanged. No bank verification, group sync, payment or live AI activity.

## Destination photo credits
The images are resized from Wikimedia Commons source files for delivery and cropped in the interface. All four are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); these photo copies retain that license.

| Destination | Author | Original photo |
| --- | --- | --- |
| Kasol | rohhit verma | [Kasol-parvati valley, himachal pradesh](https://commons.wikimedia.org/wiki/File:Kasol-parvati_valley,_himachal_pradesh.jpg) |
| Goa | Satyajit Nayak | [Palolem beach](https://commons.wikimedia.org/wiki/File:Palolem_beach.jpg) |
| Pondicherry | Athulvis | [Pondicherry Beach view](https://commons.wikimedia.org/wiki/File:Pondicherry_Beach_view.jpg) |
| Alibaug | Rishi Darak | [Alibaug Beach](https://commons.wikimedia.org/wiki/File:Alibaug_Beach.jpg) |

Attribution is also accessible from the prototype's landing page footer. The photos themselves do not depict any of the fictional group members or events.

## Scope
Local synthetic and emulated-browser testing only; no participant outcome or physical-device validation. No Git push, Vercel deployment or paid API request. Review locally before publication.

## Verification results
- Lint, TypeScript and production build passed after final copy adjustment.
- 106/106 unit tests passed (including 2 new presentation/alias and fixture-context tests).
- All 94 distinct browser cases passed across the full run and subsequent retests. The initial full run exposed six UI assertions concerning the retained status marker and touch target/heading dimensions (88/94 passed). Both regressions were corrected; a subsequent targeted run passed all 46 cases. The final incoming-payment wording adjustment passed a further 6/6 targeted browser cases on desktop and phone viewports.
- Screenshots of home, trip overview and Alibaug expense detail were visually inspected at 360×800 and 1280×920. No live AI calls; browser note analysis is offline/local or mocked by test.
- Installer tested on expected release content and Windows-style line endings, idempotent reinstall and incompatible source refusal. The historical release and feedback source snapshots were preserved.
