import { createHash, timingSafeEqual } from "node:crypto";
import { reviewCases } from "../app/reviewCases";
const hash = (s:string) => createHash("sha256").update(s).digest();
export function hostedConfig() {return campaignConfig(false);}
export function campaignConfig(isTester:boolean) {
  const AI_HOSTED_REVIEW_ENABLED=isTester?process.env.AI_TESTER_ENABLED:process.env.AI_HOSTED_REVIEW_ENABLED;
  const AI_REVIEW_ACCESS_CODE=isTester?process.env.AI_TESTER_ACCESS_CODE:process.env.AI_REVIEW_ACCESS_CODE;
  const AI_REVIEW_ORIGIN=isTester?process.env.AI_TESTER_ORIGIN:process.env.AI_REVIEW_ORIGIN;
  const AI_REVIEW_RUN_ID=isTester?process.env.AI_TESTER_CAMPAIGN_ID:process.env.AI_REVIEW_RUN_ID;
  const AI_REVIEW_MAX_REQUESTS=isTester?process.env.AI_TESTER_MAX_REQUESTS:process.env.AI_REVIEW_MAX_REQUESTS;
  if(isTester&&AI_REVIEW_ACCESS_CODE?.toLowerCase()===process.env.AI_REVIEW_ACCESS_CODE?.toLowerCase())return null;
  const { AI_LIVE_ENABLED,GROQ_API_KEY, GROQ_MODEL,
    UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN } = process.env;
  if (AI_LIVE_ENABLED !== "true" || AI_HOSTED_REVIEW_ENABLED !== "true" ||
      GROQ_MODEL !== "openai/gpt-oss-20b" || !GROQ_API_KEY ||
      !AI_REVIEW_ACCESS_CODE || !/^[a-f0-9]{64}$/i.test(AI_REVIEW_ACCESS_CODE) ||
      !AI_REVIEW_RUN_ID || !/^[a-z0-9-]{8,60}$/.test(AI_REVIEW_RUN_ID) ||
      !AI_REVIEW_MAX_REQUESTS || !/^[1-6]$/.test(AI_REVIEW_MAX_REQUESTS) ||
      !AI_REVIEW_ORIGIN || !UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN) return null;
  try {
    const origin = new URL(AI_REVIEW_ORIGIN), redis = new URL(UPSTASH_REDIS_REST_URL);
    if (origin.protocol !== "https:" || origin.origin !== AI_REVIEW_ORIGIN ||
        redis.protocol !== "https:" || !redis.hostname.endsWith(".upstash.io") ||
        redis.username || redis.password || redis.port || redis.pathname !== "/" ||
        redis.search || redis.hash) return null;
    return {origin:origin.origin, redis:redis.href, token:UPSTASH_REDIS_REST_TOKEN,
      limit:Number(AI_REVIEW_MAX_REQUESTS), key:(isTester?"settlebridge:tester:":"settlebridge:review:")+AI_REVIEW_RUN_ID,
      access:AI_REVIEW_ACCESS_CODE};
  } catch { return null; }
}
type Config = NonNullable<ReturnType<typeof hostedConfig>>;
// Match the public browser Origin and the actual HTTPS target. Vercel's
// reverse proxy can construct req.url from an internal host; in that case,
// require both platform host headers and HTTPS to match exactly. Do not
// accept arbitrary forwarded headers in non-Vercel environments.
export function validOrigin(req:Request,c:Config){
  const host = new URL(c.origin).host;
  const direct = new URL(req.url).origin === c.origin;
  const proxied = process.env.VERCEL === "1" &&
    req.headers.get("host") === host &&
    req.headers.get("x-forwarded-host") === host &&
    req.headers.get("x-forwarded-proto") === "https";
  return req.headers.get("origin")===c.origin && (direct||proxied);
}
export function reviewerAuthorization(req:Request, c:Config): "ok" | "origin" | "access_code" {
  if(!validOrigin(req,c))return "origin";
  const access = req.headers.get("X-SettleBridge-Review") ?? "";
  if (!/^[a-f0-9]{64}$/i.test(access) || !timingSafeEqual(hash(access.toLowerCase()),hash(c.access.toLowerCase()))) return "access_code";
  return "ok";
}
export function reviewerAuthorized(req:Request, c:Config) {
  return reviewerAuthorization(req,c) === "ok";
}
// Persistent single-flight reservation: monotonically consumes a slot and
// a scenario before requesting inference. On failure the run stays locked.
// No expiry, auto-reset, retry, or process-local counter for hosted requests.
const reserve = `
local count = tonumber(redis.call('HGET',KEYS[1],'count') or '0')
if not count or count >= tonumber(ARGV[1]) then return 0 end
if redis.call('HEXISTS',KEYS[1],'active') == 1 then return 0 end
if redis.call('HEXISTS',KEYS[1],ARGV[2]) == 1 then return 0 end
redis.call('HINCRBY',KEYS[1],'count',1)
redis.call('HSET',KEYS[1],ARGV[2],1,'active',ARGV[2])
return 1
`;
const release = `
if redis.call('HGET',KEYS[1],'active') ~= ARGV[1] then return 0 end
redis.call('HDEL',KEYS[1],'active')
return 1
`;
export async function command(c:Config, args:string[]) {
  try {
    const res = await fetch(c.redis,{method:"POST",headers:{Authorization:"Bearer "+c.token,"Content-Type":"application/json"},
      body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(4000)});
    if (!res.ok) return false;
    const body = await res.json();
    return body.result === 1 && !body.error;
  } catch { return false; }
}
type CaseId = typeof reviewCases[number]["id"];
export function reserveReview(c:Config, id:CaseId) {
  return command(c,["EVAL",reserve,"1",c.key,String(c.limit),id]);
}
export function finishReview(c:Config, id:CaseId) {
  return command(c,["EVAL",release,"1",c.key,id]);
}


// Read-only preflight: never reserves or resets a case and cannot call Groq.
// A malformed or unavailable counter fails closed before opening the UI.
export async function reviewBudget(c:Config) {
  try {
    const res = await fetch(c.redis, {method:"POST",
      headers:{Authorization:"Bearer "+c.token,"Content-Type":"application/json"},
      body:JSON.stringify(["HMGET",c.key,"count","active"]), cache:"no-store",
      redirect:"error", signal:AbortSignal.timeout(4000)});
    if (!res.ok) return null;
    const body = await res.json();
    if (body.error || !Array.isArray(body.result) || body.result.length !== 2) return null;
    const [count,active] = body.result;
    if (count !== null && (typeof count !== "string" || !/^\d+$/.test(count))) return null;
    if (active !== null && !reviewCases.some(c=>c.id===active)) return null;
    const n = count === null ? 0 : Number(count);
    if (!Number.isSafeInteger(n) || n<0 || (active !== null && n===0)) return null;
    return {remaining:Math.max(0,c.limit-n),stopped:active!==null};
  } catch { return null; }
}
