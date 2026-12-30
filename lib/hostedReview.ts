import { createHash, timingSafeEqual } from "node:crypto";
import { reviewCases } from "../app/reviewCases";
const hash = (s:string) => createHash("sha256").update(s).digest();
export function hostedConfig() {
  const { AI_LIVE_ENABLED, AI_HOSTED_REVIEW_ENABLED, AI_REVIEW_ACCESS_CODE, AI_REVIEW_ORIGIN,
    AI_REVIEW_RUN_ID, AI_REVIEW_MAX_REQUESTS, GROQ_API_KEY, GROQ_MODEL,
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
      limit:Number(AI_REVIEW_MAX_REQUESTS), key:"settlebridge:review:"+AI_REVIEW_RUN_ID,
      access:AI_REVIEW_ACCESS_CODE};
  } catch { return null; }
}
type Config = NonNullable<ReturnType<typeof hostedConfig>>;
export function reviewerAuthorized(req:Request, c:Config) {
  const access = req.headers.get("X-SettleBridge-Review") ?? "";
  return access.length === 64 && timingSafeEqual(hash(access),hash(c.access)) &&
    new URL(req.url).origin === c.origin && req.headers.get("origin") === c.origin;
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
async function command(c:Config, args:string[]) {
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
