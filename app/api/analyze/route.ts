import { z } from "zod";
import { snapshot } from "../../../lib/ledger";
import {
  envelope,
  EvidenceError,
  diagnostic,
  reasonCode,
  system,
  referenceContract,
  inclusionChanges,
  type InclusionCorrection,
  context,
  check,
  safeFallback,
  blockers,
  type Analysis,
} from "../../../lib/ai";
import {
  extractionContract,
  extractionPrompt,
  interpret,
} from "../../../lib/extraction";
import {tester,reserveTester} from "../../../lib/tester";
import { gate } from "../../../lib/triage";
import { liveConfigured } from "../../../lib/liveMode";
import { approvedReviewCase } from "../../reviewCases";
import {
  hostedConfig,
  reviewerAuthorized,
  reserveReview,
  finishReview,
} from "../../../lib/hostedReview";

const fail = () =>
  Response.json(
    { error: "Check size, amounts, consent and anonymous details." },
    { status: 400 },
  );
let recent: number[] = [];
async function read(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 32000) {
      void reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
export async function POST(req: Request) {
  if (
    req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    Number(req.headers.get("content-length")) > 32000
  )
    return fail();
  const parsed = snapshot.safeParse(await read(req).catch(() => null));
  if (!parsed.success) return fail();
  const v = parsed.data,
    decision = gate(v);
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  function reply(
    mode:
      "no_ai_needed" | "manual_review" | "live_ai" | "deterministic_fallback",
    reason: z.infer<typeof reasonCode>,
    status = 200,
    analysis: Analysis | null = null,
    requested = false,
    inclusionCorrections?: InclusionCorrection[],
    detail?: z.infer<typeof diagnostic>,
  ) {
    return Response.json(
      envelope.parse({
        mode,
        reason,
        diagnostic: detail,
        version: "2.0",
        model: requested ? model : null,
        analysis,
        inclusionCorrections,
        blockers: analysis ? blockers(analysis) : [],
      }),
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (decision !== "review")
    return reply(
      decision === "clarify" ? "manual_review" : "no_ai_needed",
      decision,
    );
  const local = (
    reason: z.infer<typeof reasonCode>,
    status: number,
    requested = false,
    detail?: z.infer<typeof diagnostic>,
  ) =>
    reply(
      "deterministic_fallback",
      reason,
      status,
      safeFallback(v),
      requested,
      undefined,
      detail,
    );
  if (v.answers.length >= 6) return local("answer_limit", 200);
  if (process.env.AI_LIVE_ENABLED !== "true" || !process.env.GROQ_API_KEY)
    return local("disabled_or_missing_key", 503);
  const url = new URL(req.url);
  const hosted = hostedConfig();
  const review =
    hosted && reviewerAuthorized(req, hosted)
      ? approvedReviewCase(v)
      : undefined;
  const testing=req.headers.has("X-SettleBridge-Tester");
  let release:(()=>Promise<boolean>)|null=null;
  if(testing){
    const c=tester(req);
    if(!c||req.headers.get("X-Tester-Consent")!=="fictional-only")return local("private_only",403);
    release=await reserveTester(c,v);
    if(!release)return local("tester_unavailable",429);
  }else if (hosted && reviewerAuthorized(req, hosted)) {
    if (!review) return local("review_synthetic_only", 403);
    if (!(await reserveReview(hosted, review.id)))
      return local("review_budget_or_stopped", 429);
  } else {
    if (
      !liveConfigured() ||
      !["localhost", "127.0.0.1"].includes(url.hostname) ||
      (req.headers.get("origin") && req.headers.get("origin") !== url.origin)
    )
      return local("private_only", 403);
    const now = Date.now();
    recent = recent.filter((t) => now - t < 60000);
    if (recent.length >= 5 || recent.some((t) => now - t < 10000))
      return local("cooldown", 429);
    recent.push(now);
  }
  try {
  const legacy = referenceContract(v);
  const schema = review || testing ? extractionContract(v).schema : legacy.schema;
  let res;
  try {
    res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.GROQ_API_KEY,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model,
        max_completion_tokens: 3500,
        messages: [
          { role: "system", content: review || testing ? extractionPrompt : system },
          { role: "user", content: JSON.stringify(context(v)) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "settlement_v2", strict: true, schema },
        },
      }),
    });
  } catch {
    return local("timeout_or_unavailable", 504, true);
  }
  if (!res.ok)
    return res.status === 429
      ? local("quota", 429, true)
      : local("provider_error", 502, true);
  let raw;
  try {
    const choice = (await res.json()).choices[0];
    if (choice.finish_reason !== "stop") return local("incomplete", 422, true);
    raw = JSON.parse(choice.message.content);
  } catch {
    return local("malformed", 422, true);
  }
  if (testing || (hosted && review && raw?.version !== "2.0")) {
    try {
      const { analysis, issues } = interpret(raw, v);
      if (issues.length)
        return reply(
          "live_ai",
          "partial",
          200,
          analysis,
          true,
          undefined,
          review?issues[0]:undefined,
        );
      const result = reply("live_ai", "validated", 200, analysis, true);
      if (hosted && review && !(await finishReview(hosted, review.id)))
        return local("review_budget_or_stopped", 503, true);
      return result;
    } catch (error) {
      const detail =
        error instanceof EvidenceError ? error.code : "unsupported_claim";
      return local(
        detail === "schema_violation" ? "schema" : "evidence",
        422,
        true,
        review?detail:undefined,
      );
    }
  }
  const parsedOutput = legacy.response.safeParse(raw);
  if (!parsedOutput.success) {
    const path = parsedOutput.error.issues[0].path;
    const detail = path.includes("source")
      ? "invalid_source"
      : path.includes("targets")
        ? "expense_target"
        : path.includes("friend")
          ? "recipient"
          : "schema_violation";
    return local("schema", 422, true, review ? detail : undefined);
  }
  try {
    const analysis = check(parsedOutput.data, v);
    if (review) {
      const links = analysis.candidates.map((c) => c.fact);
      if (new Set(links).size !== links.length)
        return local("evidence", 422, true, "duplicate_candidate");
      for (const f of analysis.facts) {
        const refs = f.excerpt
          .match(/\b[A-Z]\d{1,3}\b/gi)
          ?.map((id) => id.toUpperCase());
        if (refs && f.targets.some((id) => !refs.includes(id)))
          return local("evidence", 422, true, "expense_target");
      }
    }
    const changes = inclusionChanges(parsedOutput.data, analysis);
    // Release only after fully validated inference. Corrected outputs are
    // visible but halt the hosted run for owner inspection.
    if (hosted && review && !changes.length) {
      if (JSON.stringify(analysis) !== JSON.stringify(parsedOutput.data))
        return local("review_changed", 422, true, "material_change");
      if (!(await finishReview(hosted, review.id)))
        return local("review_budget_or_stopped", 503, true);
    }
    return reply(
      "live_ai",
      changes.length ? "validated_with_corrections" : "validated",
      200,
      analysis,
      true,
      changes.length ? changes : undefined,
    );
  } catch (error) {
    const detail =
      error instanceof EvidenceError ? error.code : "unsupported_claim";
    return local("evidence", 422, true, review ? detail : undefined);
  }
  } finally {
    // Count and fingerprint are permanent. Only release this request's mutex.
    if(release) await release();
  }
}
