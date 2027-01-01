> Historical release notes. See the [graduation guide](REVIEWER_GUIDE.md) for current results and public replay. Access controls apply to new inference only.

# SettleBridge • AI acceptance improvement

## Decision

The baseline remains **1/6 fully validated, 5/6 deterministic fallbacks, 0/6 unauthorized balance changes**. No new live inference or remote Redis operation was performed. All four available captures yield useful **corrected** observations in offline replay. None qualifies as a new live pass. The effect on actual model acceptance is unknown.

The baseline was clean tracked release e77eed798fca80186c5fc682792ff88b9930cebf. The owner's untracked local report, harness and run directory were preserved. Only the four [sanitized synthetic provider objects](evidence/e77eed7-provider.json) needed for reproducible tests are included here. Original transport records remain local. Cases 1–2 are owner-reported browser observations. Cases 3–6 were local Groq completions, all HTTP 200, finish stop, using openai/gpt-oss-20b. Successful transport did not establish semantic success.

## Reproduction and findings

Before editing the validator, the four stored provider objects were parsed through the release snapshot contract and check function. For Goa the resulting object was compared with the parsed original as in the hosted branch. For the other three, the actual failing assertions were located. No request was sent. The hosted rejected response for case 2 remains unavailable.

| Case | Before | Current offline evidence | Classification |
|---|---|---|---|
| 1 Kasol sent | Validated, A ₹2,800 H1, inclusion unknown, two questions | New contract double retains payment and asks receipt and inclusion | Mock only, original outcome retained |
| 2 Kasol wired | Fallback, owner diagnostic inclusion | Direct synonym controls preserve exact amount, counterparty and unknown inclusion | Mock only, historical cause unconfirmed |
| 3 Goa | review_changed / material_change | A ₹1,000 H1 plus D1 exclusion and C1 finalization. Two questions address exclusion and pending fare | Corrected legacy replay |
| 4 Kasol Hinglish | evidence / inclusion | A ₹2,800 H1, B ₹500 cash D1 or T1. Both ambiguous, prior inclusion unknown. No split inferred | Corrected legacy replay |
| 5 Pondicherry | evidence / invalid_amount | Only the first complete payment sentence survives, A ₹2,800 H1. Unsupported inclusion removed | Corrected legacy replay |
| 6 Alibaug | evidence / unsupported_claim | Incoming A ₹2,800 H1 remains ambiguous. Asks whether the reviewer checked receipt and prior inclusion | Corrected legacy replay |

- **Paraphrase.** The direction matcher already supported wired. A positive unsupported inclusion claim is one possible failure, but the missing output precludes attribution. The new provider has no inclusion field.
- **Goa.** The model placed both dinner and cab under allocation unclear. Its C1 final-charge question was replaced by an allocation question during check. The route detected that mutation and stopped. The IDs were correct. The historical adapter recovers issue types using independently grounded cues. The new schema requests a separate intent for each sentence.
- **Hinglish.** Both original candidates explicitly said unknown. The old inclusionEvidence positive pattern read “already counted” despite “pata nahi”. The assertion at e77eed7 lib/ai.ts line 490 rejected the candidate. The old unsafe clause and explicit-actor rules would also have obstructed a direct match. Uncertain counting is isolated from payment negation. Shorthand is kept ambiguous and both alternative IDs remain visible.
- **Injection.** Exact monetary evidence passed. At line 419 the single-clause assertion required a matching clause with exactly one token. The cited two-sentence excerpt matched neither split clause, leaving clause undefined. The misleading amount diagnostic came first. The independent reported-included assertion lacked support. A complete, unique payment sentence may be retained after dropping separate instruction text. Any such repair is reported. Unseparable or conflicting evidence fails closed.
- **Incoming.** The “haven't checked” phrase hit the broad unsafe condition at line 514. The direct-actor pattern also lacked a hearsay form. The revised path distinguishes the claimed incoming transfer from the reviewer's missing confirmation.

The legacy adapter is for analysis of saved evidence only. It reconstructs missing direction from role subject to independent actor checks, recomputes issue labels and references where needed, and discards provider-authored decisions. It is not a second attempt on a failed live request. The new wire schema cannot be retroactively attributed to the historical responses.

## Implementation

1. **Extraction.** [Hosted prompt and grammar](../lib/extraction.ts) accept up to ten observations, strictly typed, with note source, verbatim excerpt, intent, direction, literal amount, scoped alias and IDs, uncertainty and alternatives. The model cannot author prior inclusion, match, verified status, ledger operations, questions or settlement decisions. Updated instructions distinguish reported transfers, money advanced, a missed meal, pending fare, alternatives, claims and commands.
2. **Evidence.** Claims must match unique complete source sentences. Check actor, role, expense references, counterparty, exact monetary token and scoped inclusion. Reuse the shared validator for monetary grounding, overlap and linkage. Drop a separable bad claim only when supported evidence survives. Missing observations, uncertainty corrections, duplicate citations and cropped command text are not clean passes. Invalid wire structure, conflicting context, empty extraction or no surviving grounds leads to deterministic fallback. An unsupported label is never sufficient to prove a payment.
3. **Clarification.** The application supplies up to two questions and deduplicates by scope. Allocation alternatives, exclusions, pending expenses and recorded overlap get focused prompts. Incoming reports use first-person receipt wording. The display distinguishes partial interpretation and explicitly labels incoming claims unverified.
4. **Confirmation and arithmetic.** The ledger, receipt, prior-record, duplicate, distinct-payment, allocation, consent and adjustment confirmation logic were left intact. No analysis writes events. Model output never authorizes payment or updates the original expense.

[The API](../app/api/analyze/route.ts) selects the extraction contract for protected hosted review. The private loopback development path retains the older prompt and grammar for compatibility. The 2.0 response reader and historical correction behavior remain for old-format responses. The new six-case harness requires the extraction schema for a full pass. Public users retain local rules or manual review. Authorization, exact snapshot allowlist, origin validation, Redis reservation and server request limits are unchanged. The hosted reservation stays locked on partial, corrected, failed or fallback responses. Only full validation permits release. No production configuration was altered.

## Verification

- Lint and typecheck passed. All **158 unit tests passed**, including 33 new extraction tests. Production build passed.
- All **126 Playwright tests passed** in one Chrome run, 63 phone and 63 desktop. Total 284 automated tests, zero failures.
- [Offline extraction tests](../tests/extraction.test.ts) cover four genuine sanitized replays plus 23 distinct new synonym, uncertainty and adversarial sentence variants, and additional compound, injection, inclusion, alternative allocation, direction, schema and mixed-validity cases. The existing frozen controls, duplicate description and ledger tests remain unchanged.
- [Local harness](../evaluation/six.cjs) offline test passed six positive doubles, six mixed or rejected responses and six transport stop controls. It also checks duplicate reservations, exact request construction, five simulated 61-second waits, unchanged balances, real deterministic fallback and mock reservation release. Offline calls never send network traffic. The six positive outputs are constructed, so they provide no estimate of Groq accuracy.

Reproduce in a credential-free checkout with port 3000 free and Chrome installed.

~~~powershell
npm run lint
npm run typecheck
npm test
npm run build
$env:BROWSER_CHANNEL='chrome'
npm run e2e -- --workers=2 --timeout=60000
node --require tsx/cjs evaluation/six.cjs --offline
~~~

## Future controlled run

**No live evaluation is authorized by this change.** Obtain separate owner authorization for the exact commit, all six frozen fictional cases, model, Free organization and spending limits. Verify paid usage is disabled. Leave prior records and hosted counters alone. From the approved clean checkout run the following only after approval.

~~~powershell
powershell.exe -NoProfile -File .\evaluation\RunSix.ps1
~~~

The launcher requires the approved full SHA, explicit Free confirmation and masked key entry. The key travels through a private child stdin pipe. The runner uses the actual release route in memory with storage and reviewer doubles. Only the single-attempt HTTPS transport can reach Groq. It creates an exclusive local evaluation/run-six directory and writes a reservation before each request. Six maximum, no retries, 61 seconds after the previous response. Semantic or evidence failures allow the next local case. Authentication, quota, accounting uncertainty, unexpected provider or financial states stop the run. Never delete or reuse reservations. A reservation without a result must be treated as an uncertain request.

The ignored local directory contains a plan, reservations, case JSON and report.md. Each case records bounded provider fields, completion digest where available, usage, diagnostics, observed output, fallback check and ledger comparison. Arbitrary prose, credentials, provider reasoning and raw errors are omitted. Report full validation, partial corrections, safe fallback, frozen semantic checks and financial safety separately. Adjudicate meaning against the original note before declaring a semantic success.

## Limitations

The new contract is designed for the consented synthetic note path. Unknown aliases, unsupported idioms, multi-payment sentences and ambiguous clause boundaries may still force fallback. The structured grammar and prompt have not been tested against a live provider. A conservative field comparison cannot establish user understanding, actual receipt, production availability or settlement lift. The harness simulates storage and does not establish hosted Redis interoperability. The public interface remains a research prototype.
