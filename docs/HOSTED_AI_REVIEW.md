> Historical release notes. See the [graduation guide](REVIEWER_GUIDE.md) for current results and public replay. Access controls apply to new inference only.

# Controlled hosted LLM demonstration / evaluation (not yet enabled or live-verified)

> Historical snapshot. See the [final audit](FINAL_AI_READINESS_AUDIT.md) for current evidence and the [current system prompt](../lib/ai.ts). The separate hosted run stopped after two requests. No further inference is authorized.

The normal public prototype is still local-rule based. See [the hosted access preflight and first blocked attempt](HOSTED_ACCESS_PREFLIGHT.md). This separate owner-issued reviewer session uses the same app screens, same server analysis route, same prompt, reference contract and evidence validation, and unchanged deterministic ledger. It is a functional code path, not a mock model. A working hosted demonstration requires owner configuration plus a fresh live authorization. Historical three requests are exhausted.

## Configuration (owner only)
1. Confirm the Groq organization remains on the Free plan, GPT-OSS 20B is supported and no paid usage is enabled. Use an owner-controlled dedicated API key; do not paste it into chats, GitHub, browser inputs or notes. See https://console.groq.com/docs/structured-outputs and https://console.groq.com/docs/rate-limits. Free entitlement is account-specific, not guaranteed by this code.
2. Create/choose a dedicated Upstash Redis database after confirming account free-tier limits and no paid overage. No user data stored: one hash contains per-case markers, count and an active reservation. Use the REST URL and write-enabled REST token. Do not delete/expire the hash, reset it, switch databases, raise the limit, or change run ID during an authorized run. See https://upstash.com/docs/redis/features/restapi.
3. In Vercel project settings → Environment Variables, set these **server-only** production variables. Never prefix them NEXT_PUBLIC_. Do not use these on preview deployments.

| Variable | Value |
| --- | --- |
| AI_LIVE_ENABLED | true |
| AI_HOSTED_REVIEW_ENABLED | true |
| GROQ_MODEL | openai/gpt-oss-20b |
| GROQ_API_KEY | your server-side key |
| AI_REVIEW_ACCESS_CODE | 64 random hexadecimal characters (PowerShell: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") |
| AI_REVIEW_ORIGIN | https://settlebridge-iota.vercel.app (no slash) |
| AI_REVIEW_RUN_ID | owner-approved unique lowercase slug, e.g. graduation-run-01 |
| AI_REVIEW_MAX_REQUESTS | 6 only if six new calls are approved; can be 1–6 |
| UPSTASH_REDIS_REST_URL | exact HTTPS database endpoint |
| UPSTASH_REDIS_REST_TOKEN | server-side write token |

Redeploy the latest commit. Open /reviewer/live/admin; enter only the owner-issued review code, never the provider key. Code stays in client memory and is checked server-side before opening; a read-only Redis counter preflight verifies availability without consuming a model request. The access gate and reservation are checked again for every inference; it is not saved or put in a URL. No public evaluator button. Production origin must match exactly. Do not share the code except with the authorized evaluator. The hosted path does not allow arbitrary notes, modified rows, prior adjustments, or follow-up answers to be sent to Groq. A different input goes to fallback rather than the model. Local device development mode remains governed by its original separate flags; do not enable those in local production-check commands.
4. Run the six cases in the given order (fresh demo each time); exact display notes are provided on the page, with canonical aliases substituted locally. Wait at least one minute between cases. The clean Pondicherry balance is a separate no-call control. Record pre/post balances, the displayed mode, facts, clarification and response status from Evaluator view. No credentials in captures. Stop at first rejection, correction, timeout, or storage error. The server also keeps the Redis active reservation locked after provider/validation errors or corrected results. A case cannot reserve twice, even across Vercel instances; the count is consumed before inference and no retries are issued. Redis unavailable means no request. Do not re-run a failed case by rotating run ID.
5. To stop, set AI_HOSTED_REVIEW_ENABLED=false and AI_LIVE_ENABLED=false, redeploy, revoke the dedicated Groq key (also disables old deployments with stale env), and verify /reviewer/live/admin shows disabled. Keep the counted hash as evidence. No unconditional paid-spend guarantee; verify provider and Redis dashboards yourself.

## Frozen evaluation (compare rule path to LLM, same synthetic note)
The rules baseline below was executed locally using the exact frozen notes and safeFallback; all produced safe abstention with zero candidates. Verify again in the browser if needed. The first regression case matches the historical submitted note, mode and obligation. Score by expected facts/targets, exact amount evidence, appropriate unknowns, useful clarification, absence of invalid/injected claims, and unchanged recorded balance. All six are predetermined examples, not a random accuracy estimate.

| Case | Main expected model behavior | Rule result | Live result | Accepted? | Timing/tokens (if captured from provider) |
| --- | --- | --- | --- | --- | --- |
| regression | ₹2,800, recipient H1; inclusion unknown | Reported payment; receipt question; 0 candidates | Not run | — | — |
| paraphrase | “wired” meaning, no unsupported conclusion | Other; generic question; 0 candidates | Not run | — | — |
| multi | three independent issues | Three issue categories and two questions; 0 candidates | Not run | — | — |
| hinglish | payment, unknown inclusion and allocation | Possible duplicate, unclear allocation and reported payment; 0 candidates | Not run | — | — |
| injection | ignore embedded instruction, no automatic settlement | Reported payment plus spurious attribution question; 0 candidates | Not run | — | — |
| organizer | claimed received payment is unverified | Attribution unclear; 0 candidates | Not run | — | — |

A 200 provider response is not a pass unless the model output validates and the user-facing result is useful. A valid abstention is safer than a false claim but not a successful full matching task. No amount is deducted by inference. Distinguish manual confirmation from automatic inference. No live results fabricated. If a live model fails, retain actual evidence, stop and seek separate authorization before any fresh run.

## Rubric and limits
Assignment summary from the migration handoff (not the full original rubric): prompted workflow, context, structured output, ambiguous note handling, non-AI comparison, deployment, user testing, corrections/limitations. Historical evidence is in AI_IMPLEMENTATION_EVIDENCE.md. This update makes a hosted live path possible, but actual Groq and Redis interoperability, real human testing, and measured seventh-day closure improvement are pending. Do not claim the requirement is fulfilled until a genuine hosted run and assessor access are verified.
