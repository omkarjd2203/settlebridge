import {hostedConfig, reviewerAuthorization, reviewBudget} from "../../../../lib/hostedReview";

export const dynamic = "force-dynamic";
export async function POST(req:Request) {
  // Never expose secrets, raw headers, origins or storage identifiers.
  const reply = (reason:string,status:number,remaining?:number) =>
    Response.json({ok:status===200,reason,...(remaining===undefined?{}:{remaining})},
      {status,headers:{"Cache-Control":"no-store"}});
  const c=hostedConfig();
  if (!c) return reply("disabled",503);
  const auth=reviewerAuthorization(req,c);
  if(auth!=="ok") return reply(auth,403);
  const budget=await reviewBudget(c);
  if(!budget) return reply("storage",503);
  if(budget.stopped || budget.remaining===0) return reply("stopped",409,budget.remaining);
  return reply("ready",200,budget.remaining);
}
