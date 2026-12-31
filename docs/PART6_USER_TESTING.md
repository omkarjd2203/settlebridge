# Part 6 | Genuine target-user MVP test protocol
No verified human task outcomes yet. Unverified review ratings were ease 3.5/5, trust 4/5, clarity 4/5 and helps settle sooner 3/5. Keep these outside the participant results.

## Five interviews and at least three observed sessions

Invite five distinct recent shared-expense users. Offer the [matched tasks](AI_EVALUATION_PROTOCOL.md) to at least three of them. Count unique people once and report interviews, usability completions and overlap separately. Ask permission for anonymous notes, explain purpose, optional questions, withdrawal and deletion, and agree a retention deadline. Obtain separate permission for recording, later contact and fictional Groq transmission. Declining AI does not exclude an interview. Store consent and contact details separately in restricted storage. Delete identifiers after follow-up and retain only consented aggregates.

1. Walk me through your most recent shared expense. What happened next?
2. What, if anything, delayed payment? How did uncertainty compare with other problems in the app?
3. How did you decide whether two similar payments were separate or already counted?
4. What checks or conversations took effort? How did they feel?
5. What would you do with this summary? Would you send it, change it or keep it private? Why?
6. Who would still need to agree? How would you tell?
7. Once the amount was clear, what else influenced when you paid?

Private evidence template — alias, consent scope, date, interviewer, role, recent incident, blocker, verification steps, effort, competing friction, counterexample, summary choice, other party's role, remaining barriers, evidence location and retention deadline. Separate observation, participant account and researcher interpretation. Publish no identifiable notes. At day seven, if permitted, ask what changed, whether any real summary was shared, whether others agreed and when payment happened. Log nonresponse and distinguish self-report from verified payment. Never solicit transaction proof.

## Recruit and run
Recruit at least three people who actually used shared-expense splitting on multi-payer trips recently; include both debtor and organizer roles. Obtain consent. No private chat, real names, bank details, identifiers, or uploaded transaction screenshots. Let each participant first describe a recent real task, then recreate it using anonymous aliases and rounded/anonymized amounts. Establish expected outcomes independently before testing. Use an anonymized case if they do not want to disclose real financial details. Let them navigate unaided before giving instructions. Record device, current release commit, timestamp, starting conditions, actual model mode, screen state and whether any help was given. Do not simulate people. Do not ask anyone to transfer money.

Each person completes (1) a real task, (2) a matched synthetic safety task, (3) comprehension of what changed and what did not. If live mode approved later, compare manual, rules and live assistance on matched tasks with counterbalanced order; report offline rules, actual live, replay and fallback separately. Use normal current app workflow as baseline; do not force users through AI when clean.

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
