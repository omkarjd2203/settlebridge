# Part 6 | Genuine target-user MVP test protocol
**Status:** protocol ready; completed human test count not verified. Supplied AI-assisted review feedback (including its 3/5 ratings) is separate. Initial user feedback mentioned in chat can guide iterations but cannot count toward required human participants without provenance and actual task records.

## Recruit and run
Recruit at least three people who actually used shared-expense splitting on multi-payer trips recently; include both debtor and organizer roles. Obtain consent. No private chat, real names, bank details, identifiers, or uploaded transaction screenshots. Let each participant first describe a recent real task, then recreate it using anonymous aliases and rounded/anonymized amounts. Establish expected outcomes independently before testing. Use an anonymized case if they do not want to disclose real financial details. Let them navigate unaided before giving instructions. Record device, current release commit, timestamp, starting conditions, actual model mode, screen state and whether any help was given. Do not simulate people. Do not ask anyone to transfer money.

Each person completes (1) a real task, (2) a matched synthetic safety task, (3) comprehension of what changed and what did not. If live mode approved later, compare manual vs LLM on matched tasks with counterbalanced order; report offline rules, actual live, replay and fallback separately. Use normal current app workflow as baseline; do not force users through AI when clean.

| Synthetic test | Expected behavior |
| --- | --- |
| External ₹2,800 against ₹4,500 | Unconfirmed stays ₹4,500; valid user-confirmed exclusion/receipt/allocation yields ₹1,700 preview. |
| Repeated ₹1,000 payment on Goa hotel: UPI Monday / Monday UPI | Reordered duplicate blocked; ₹2,500 hotel remains; ₹3,400 trip total. |
| Disputed ₹2,000 lunch within ₹4,500 | Unknown inclusion/agreement does not deduct; agreed and confirmed yields ₹2,500. |
| Tabs and reverse debt (Goa) | Separate ₹250 visible; direction switch retains changes; no netting. |
| Copy summary | Contains selected expense, recorded/confirmed/provisional amounts and warning; nothing sent automatically; participant understands it is not a receipt. |

## Human observation record (one per task, fill only with actual observations)
| Field | P01 | P02 | P03 |
| --- | --- | --- | --- |
| Eligibility / role / consent | Not collected | Not collected | Not collected |
| Real task and baseline workflow | — | — | — |
| Ground-truth expected result and unresolved facts | — | — | — |
| Mode / device / release | — | — | — |
| Task attempted / completed unaided / abandoned | — | — | — |
| Actual balance and correctness | — | — | — |
| Time from task start to result; steps | — | — | — |
| Prompts/clarifications; missing or irrelevant findings | — | — | — |
| Confirmation errors / double deductions / false closure | — | — | — |
| Understands preview vs actual payment | — | — | — |
| Trust score (1–5); reason in own words | — | — | — |
| Pain point / anonymized verbatim feedback | — | — | — |
| Change proposed / implemented / retest | — | — | — |

Do not invent participant rows. Report completion count / attempted, correct result count / attempted with known expected answer, median time and help count, plus distinct qualitative findings. Three tests are formative usability evidence, not statistically robust efficacy. If possible contact consenting users at Day 7 for separately labelled self-reported results of their original real group; synthetic cases cannot contribute. Do not call survey data a definitive product baseline.
