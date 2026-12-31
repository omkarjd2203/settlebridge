import {createHmac,timingSafeEqual} from "node:crypto";
import type {Snapshot} from "./ledger";
import {eligibleDemo} from "./testerScope";
import {campaignConfig,command,validOrigin} from "./hostedReview";

export function tester(req:Request){
 const config=campaignConfig(true);
 if(!config||!validOrigin(req,config)||req.headers.has("X-SettleBridge-Review"))return null;
 const access=req.headers.get("X-SettleBridge-Tester")??"";
 if(!/^[a-f0-9]{64}$/i.test(access)||!timingSafeEqual(Buffer.from(access.toLowerCase()),Buffer.from(config.access.toLowerCase())))return null;
 return config;
}
type Config=NonNullable<ReturnType<typeof tester>>;
const available=String.raw`
local count = tonumber(redis.call('HGET',KEYS[1],'count') or '0')
if not count or count < 0 or count >= tonumber(ARGV[1]) or redis.call('HEXISTS',KEYS[1],'active') == 1 then return 0 end
`;
export function availableTester(c:Config){
 return command(c,["EVAL",available+"return 1","1",c.key,String(c.limit)]);
}
export async function reserveTester(c:Config, v:Snapshot){
 if(!v.consent||!eligibleDemo(v))return null;
 // Canonical identity makes reordering rows and changing case/whitespace ineffective.
 const fingerprint=createHmac("sha256",c.access).update(JSON.stringify([v.role,
 v.rows.map(r=>[r.id,r.friend,r.amount,r.date]).sort(),v.note.normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim()])).digest("hex");
 const reserved=await command(c,["EVAL",available+`
if redis.call('HEXISTS',KEYS[1],ARGV[2]) == 1 then return 0 end
redis.call('HINCRBY',KEYS[1],'count',1)
redis.call('HSET',KEYS[1],ARGV[2],1,'active',ARGV[2])
return 1`,"1",c.key,String(c.limit),fingerprint]);
 if(!reserved)return null;
 return ()=>command(c,["EVAL",`
if redis.call('HGET',KEYS[1],'active') ~= ARGV[1] then return 0 end
redis.call('HDEL',KEYS[1],'active')
return 1`,"1",c.key,fingerprint]);
}
