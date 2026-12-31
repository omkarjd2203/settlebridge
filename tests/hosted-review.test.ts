import test from "node:test";
import assert from "node:assert/strict";
import {POST} from "../app/api/analyze/route";
import {approvedReviewCase, reviewCases} from "../app/reviewCases";
import {hostedConfig, reviewerAuthorized} from "../lib/hostedReview";
import {snapshot, reconcile, type Snapshot} from "../lib/ledger";
import {gate} from "../lib/triage";
const code = "a".repeat(64), origin = "https://test.example";
const env = {AI_LIVE_ENABLED:"true",AI_HOSTED_REVIEW_ENABLED:"true",AI_REVIEW_ACCESS_CODE:code,
  AI_REVIEW_ORIGIN:origin, AI_REVIEW_RUN_ID:"test-run-001",AI_REVIEW_MAX_REQUESTS:"2",
  GROQ_API_KEY:"offline-double",GROQ_MODEL:"openai/gpt-oss-20b",
  UPSTASH_REDIS_REST_URL:"https://test.upstash.io",UPSTASH_REDIS_REST_TOKEN:"offline-double",VERCEL:"1"};
function input(i=0): Snapshot {
  const c=reviewCases[i]; return snapshot.parse({mode:c.mode,role:c.role,rows:c.rows,note:c.note,events:[],answers:[],consent:true,concern:false});
}
test("all six frozen scenarios are valid and reach review, no initial deductions",()=>{
  for (let i=0;i<reviewCases.length;i++) {
    const v=input(i); assert.equal(approvedReviewCase(v)?.id,reviewCases[i].id);
    assert.equal(gate(v),"review");
    assert.equal(reconcile(v.rows,v.events).total,v.rows.reduce((n,r)=>n+r.amount,0));
  }
});
test("allowlist rejects added private context, altered rows, answers and prior events",()=>{
  const v=input();
  for(const modified of [
    {...v,note:v.note+" extra"}, {...v,rows:[{...v.rows[0],amount:12300}]},
    {...v,rows:[{...v.rows[0],recorded:"anonymous payment"}]},
    {...v,role:"I am reviewing money owed to me" as const},
    {...v,answers:[{id:"Q1",question:"Previously included?",answer:"No"}]},
    {...v,concern:true}, {...v,mode:"Before I settle" as const},
    {...v,corrections:[{id:"H1",amount:100,reason:"Agreed exclusion" as const,agreed:true as const,excluded:true as const}]},
  ]) assert.equal(approvedReviewCase(modified),undefined);
});
test("hosted route requires configuration, exact origin, secret, approved data and durable reservation",async()=>{
  const prev={...process.env}, old=global.fetch;
  let storage=0, providers=0, active=false, count=0;
  const used=new Set<string>();
  const send=async(v:Snapshot=input(),access=code,from=origin)=>{
    const r=await POST(new Request(origin+"/api/analyze",{method:"POST",
      headers:{"Content-Type":"application/json","Origin":from,"X-SettleBridge-Review":access},
      body:JSON.stringify(v)}));
    return r.json();
  };
  try {
    Object.assign(process.env,env);
    assert.ok(hostedConfig());
    assert.equal(reviewerAuthorized(new Request(origin,{headers:{Origin:origin,"X-SettleBridge-Review":code}}),hostedConfig()!),true);
    global.fetch=async(url,opts)=>{
      if(String(url).includes("upstash.io")) {
        storage++;
        const args=JSON.parse(String(opts?.body));
        assert.equal(args[0],"EVAL");
        assert.match(args[3],/^settlebridge:review:/);
        if(args.length===6) {
          if(active || count>=Number(args[4]) || used.has(args[5])) return Response.json({result:0});
          active=true; count++; used.add(args[5]); return Response.json({result:1});
        }
        active=false;return Response.json({result:1});
      }
      providers++;
      assert.equal(String(url),"https://api.groq.com/openai/v1/chat/completions");
      const body=JSON.parse(String(opts?.body));
      assert.equal(body.model,"openai/gpt-oss-20b");
      assert.equal(body.response_format.json_schema.strict,true);
      assert.ok(!JSON.stringify(body).includes(code));
      // First response intentionally fails: no automatic retry or lock release.
      return Response.json({error:"mock failure"},{status:502});
    };
    assert.equal((await send(input(),"wrong")).reason,"private_only");
    assert.equal((await send(input(),code,"https://other.example")).reason,"private_only");
    assert.equal((await send({...input(),note:"Other private text"})).reason,"review_synthetic_only");
    assert.equal(storage,0);assert.equal(providers,0);
    assert.equal((await send({...input(4),note:""})).mode,"no_ai_needed");
    assert.equal(storage,0);
    process.env.UPSTASH_REDIS_REST_URL="https://evil.example";
    assert.equal(hostedConfig(),null);
    assert.equal((await send()).reason,"private_only");
    process.env.UPSTASH_REDIS_REST_URL=env.UPSTASH_REDIS_REST_URL;
    assert.equal((await send()).reason,"provider_error");
    assert.equal((await send(input(1))).reason,"review_budget_or_stopped");
    assert.equal(providers,1); assert.equal(count,1); assert.equal(active,true);
  } finally {
    global.fetch=old;
    for(const k of Object.keys(env)) {if(prev[k]===undefined) delete process.env[k]; else process.env[k]=prev[k];}
  }
});

test("archived valid reply unlocks the global reservation, duplicate case and exhausted cap fail closed", async()=>{
  const prev={...process.env}, old=global.fetch;
  const {default:captured}=await import("../docs/HISTORICAL_GROQ_3_SANITIZED.json");
  let active=false,count=0,provider=0,storageDown=false;
  const used=new Set<string>();
  try {
    Object.assign(process.env,env);
    process.env.AI_REVIEW_MAX_REQUESTS="1";
    global.fetch=async(url,opts)=>{
      if(String(url).includes("upstash.io")) {
        if(storageDown) throw Error("offline");
        const args=JSON.parse(String(opts?.body));
        if(args.length===6) {
          if(active || count>=Number(args[4]) || used.has(args[5])) return Response.json({result:0});
          active=true; count++;used.add(args[5]);return Response.json({result:1});
        }
        assert.equal(active,true);active=false;return Response.json({result:1});
      }
      provider++;
      return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(captured.structuredOutput)}}]});
    };
    const send=async(i:number)=>(await POST(new Request(origin+"/api/analyze",{method:"POST",headers:{"Content-Type":"application/json","Origin":origin,"X-SettleBridge-Review":code},body:JSON.stringify(input(i))}))).json();
    storageDown=true;
    assert.equal((await send(0)).reason,"review_budget_or_stopped");assert.equal(provider,0);
    storageDown=false;
    const good=await send(0);
    assert.equal(good.mode,"live_ai");assert.equal(good.reason,"validated");
    assert.equal(good.analysis.candidates[0].included,"unknown");assert.equal(active,false);
    assert.equal((await send(0)).reason,"review_budget_or_stopped");
    assert.equal((await send(1)).reason,"review_budget_or_stopped");
    assert.equal(provider,1);assert.equal(count,1);
  } finally {
    global.fetch=old;
    for(const k of Object.keys(env)) {if(prev[k]===undefined) delete process.env[k]; else process.env[k]=prev[k];}
  }
});

test("Vercel HTTPS proxy request can use exact host only with valid browser origin and code",()=>{
  const prev={...process.env};
  try {
    Object.assign(process.env,env);
    const c=hostedConfig()!;
    const headers={"Origin":origin,"X-SettleBridge-Review":code,"Host":"test.example",
      "X-Forwarded-Host":"test.example","X-Forwarded-Proto":"https"};
    const proxied=(h:Record<string,string>)=>new Request("http://localhost:3000/api/analyze",{headers:h});
    assert.equal(reviewerAuthorized(proxied(headers),c),true);
    assert.equal(reviewerAuthorized(proxied({...headers,Origin:"https://other.example"}),c),false);
    assert.equal(reviewerAuthorized(proxied({...headers,Host:"other.example"}),c),false);
    assert.equal(reviewerAuthorized(proxied({...headers,"X-Forwarded-Host":"other.example"}),c),false);
    assert.equal(reviewerAuthorized(proxied({...headers,"X-Forwarded-Proto":"http"}),c),false);
    assert.equal(reviewerAuthorized(proxied({...headers,"X-SettleBridge-Review":"b".repeat(64)}),c),false);
    delete process.env.VERCEL;
    assert.equal(reviewerAuthorized(proxied(headers),c),false);
  } finally {
    for(const k of Object.keys(env)) {if(prev[k]===undefined) delete process.env[k]; else process.env[k]=prev[k];}
  }
});

test("preflight verifies authorization and budget without reservation or provider call",async()=>{
  const {POST:preflight}=await import("../app/api/reviewer/access/route");
  const prev={...process.env}, old=global.fetch;
  let calls=0;
  let storage:unknown=[null,null];
  try{
    Object.assign(process.env,env);
    global.fetch=async(url,opts)=>{
      assert.equal(String(url),"https://test.upstash.io/");
      assert.deepEqual(JSON.parse(String(opts?.body)),["HMGET","settlebridge:review:test-run-001","count","active"]);
      calls++;
      return Response.json({result:storage});
    };
    const send=async(access=code,source=origin)=>{
      const res=await preflight(new Request(origin+"/api/reviewer/access",{method:"POST",headers:{Origin:source,"X-SettleBridge-Review":access}}));
      assert.equal(res.headers.get("cache-control"),"no-store");
      return res.json();
    };
    assert.equal((await send("b".repeat(64))).reason,"access_code");
    assert.equal((await send(code,"https://other.example")).reason,"origin");
    assert.equal(calls,0);
    assert.deepEqual(await send(),{ok:true,reason:"ready",remaining:2});
    storage=["1",null];
    assert.deepEqual(await send(),{ok:true,reason:"ready",remaining:1});
    storage=["1","regression"];
    assert.equal((await send()).reason,"stopped");
    storage=["2",null];
    assert.equal((await send()).remaining,0);
    storage=["garbage",null];
    assert.equal((await send()).reason,"storage");
    storage=["0","regression"];
    assert.equal((await send()).reason,"storage");
    process.env.AI_HOSTED_REVIEW_ENABLED="false";
    assert.equal((await send()).reason,"disabled");
    assert.equal(calls,6);
  }finally{
    global.fetch=old;
    for(const k of Object.keys(env)) {if(prev[k]===undefined) delete process.env[k]; else process.env[k]=prev[k];}
  }
});
test("concurrent synthetic requests retain the lock on evidence, schema and corrected responses",async()=>{
  const previous={...process.env},original=global.fetch;
  const {default:capture}=await import("../docs/HISTORICAL_GROQ_3_SANITIZED.json");
  try {
    Object.assign(process.env,env);
    for(const expected of ["invalid_amount","invalid_source","duplicate_candidate","material_change","validated_with_corrections"]){
      const wire=structuredClone(capture.structuredOutput);
      wire.facts[0].excerpt=input(1).note;
      wire.candidates[0].match="candidate";
      if(expected==="invalid_amount")wire.candidates[0].amountText="2800";
      if(expected==="invalid_source")wire.facts[0].source="missing";
      if(expected==="duplicate_candidate")wire.candidates.push({...wire.candidates[0]});
      if(expected==="material_change")wire.questions[0].question="Is the final charge known?";
      if(expected==="validated_with_corrections")wire.candidates[0].included="reported excluded";
      let reserved=false,calls=0,releases=0;
      global.fetch=async(url,options)=>{
        if(String(url).includes("upstash.io")){
          const command=JSON.parse(String(options?.body));
          if(command.length!==6)releases++;
          if(reserved)return Response.json({result:0});
          reserved=true;
          return Response.json({result:1});
        }
        calls++;
        return Response.json({providerPrivate:"never-display",choices:[{finish_reason:"stop",message:{content:JSON.stringify(wire)}}]});
      };
      const send=async(i:number)=>(await POST(new Request(origin+"/api/analyze",{method:"POST",
        headers:{"Content-Type":"application/json",Origin:origin,"X-SettleBridge-Review":code},body:JSON.stringify(input(i))}))).json();
      const results=await Promise.all([send(1),send(1)]);
      const output=results.find(r=>r.reason!=="review_budget_or_stopped");
      assert.equal(output.diagnostic??output.reason,expected);
      assert.equal(results.filter(r=>r.reason==="review_budget_or_stopped").length,1);
      assert.equal((await send(2)).reason,"review_budget_or_stopped");
      assert.equal(calls,1);
      assert.equal(releases,0);
      assert.ok(!JSON.stringify(results).includes(code));
      assert.ok(!JSON.stringify(results).includes("never-display"));
    }
  } finally {
    global.fetch=original;
    for(const key of Object.keys(env)){
      if(previous[key]===undefined)delete process.env[key];
      else process.env[key]=previous[key];
    }
  }
});
