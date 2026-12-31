import {modeLabel} from "../app/Blockers";
import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,randomUUID} from "node:crypto";
import {POST} from "../app/api/analyze/route";
import {POST as unlock} from "../app/api/tester/access/route";
import {eligibleDemo} from "../lib/testerScope";
import {reviewCases} from "../app/reviewCases";
import {duplicateRisk,sample, type Payment,reconcile,snapshot} from "../lib/ledger";
import {interpret,extractionPrompt} from "../lib/extraction";
import {reviewSummary} from "../lib/reviewSummary";
import {gate} from "../lib/triage";

const scope={group:randomUUID(),direction:"owed" as const};
const first:Payment={id:"E1",friend:"Friend B",amount:10000,parts:[{id:"T1",amount:10000}],context:"UPI Monday",method:"UPI",receiptTag:"Blue slip",paidAt:"2025-01-06T10:00",received:true,confirmed:true,excluded:true,distinct:false,scope};
const next:Payment={...first,id:"E2",context:"Other day",parts:[{id:"D1",amount:10000}],receiptTag:undefined,paidAt:undefined,distinct:true};
for(const context of ["Monday UPI","Mon UPI","GPay Monday","UPI Monday night","different account"])test("same amount alone forces evidence: "+context,()=>{
 const e={...next,context};
 assert.ok(duplicateRisk([first],e).high);
 assert.throws(()=>reconcile(sample,[first,e]),/duplicate/);
 assert.throws(()=>reconcile(sample,[first,{...e,separateConfirmed:true}]),/duplicate/);
});
test("structured evidence, replay and cross-expense identity",()=>{
 const b={...next,separateConfirmed:true as const,paidAt:"2025-01-07T10:01",method:"Cash" as const};
 assert.equal(reconcile(sample,[first,b]).total,680000);
 assert.throws(()=>reconcile(sample,[first,b,b]));
 assert.ok(duplicateRisk([{...first,receiptTag:"Grey GPay"}],{...next,receiptTag:"Gray Google Pay"}).match);
 for(const receiptTag of ["Blue-slip","BLUE SLIP","blue.slip","BlueSlip"])
  assert.throws(()=>reconcile(sample,[first,{...b,receiptTag}]),/duplicate/);
 assert.throws(()=>reconcile(sample,[first,{...b,paidAt:first.paidAt}]),/duplicate/);
 assert.equal(duplicateRisk([first,b],next).related.length,2);
 assert.equal(duplicateRisk([first],{...next,friend:"Friend A"}).high,false);
 for(const other of [{...scope,group:randomUUID()},{...scope,direction:"incoming" as const}]){
  assert.equal(duplicateRisk([first],{...next,scope:other}).high,false);
  assert.throws(()=>reconcile(sample,[first,{...b,scope:other}]));
 }
 assert.throws(()=>reconcile(sample,[first,{...b,separateConfirmed:undefined}]));
});
test("proposal summary never treats an unconfirmed change as applied",()=>{
 const lines=reconcile(sample,[]).lines.slice(0,1);
 const text=reviewSummary(lines,true,true,{trip:"House",expense:"Rent",custom:true,questions:["Rent"],proposals:[{rowId:"H1",kind:"correction",state:"awaiting",original:450000,before:450000,delta:50000,after:400000,at:"",note:"private"}]});
 assert.match(text,/House · Rent/);assert.match(text,/₹500.*awaiting confirmation.*not deducted/);assert.match(text,/Provisional remaining: ₹4,500/);assert.match(text,/could you confirm/);assert.ok(!text.includes("private"));
});
const origin="https://pilot.example";
const access=randomBytes(32).toString("hex");
const env={AI_LIVE_ENABLED:"true",AI_TESTER_ENABLED:"true",AI_TESTER_ACCESS_CODE:access,AI_TESTER_ORIGIN:origin,AI_TESTER_CAMPAIGN_ID:"offline-pilot",AI_TESTER_MAX_REQUESTS:"6",GROQ_API_KEY:"offline",GROQ_MODEL:"openai/gpt-oss-20b",UPSTASH_REDIS_REST_URL:"https://double.upstash.io",UPSTASH_REDIS_REST_TOKEN:"offline",VERCEL:"1"};
function input(i=0){
 const c=reviewCases[i];
 return snapshot.parse({note:c.note,mode:c.mode,role:c.role,rows:c.rows,events:[],corrections:[],answers:[],consent:true});
}
const sent={source:"note",excerpt:input().note,intent:"payment",friend:"Friend A",direction:"outgoing",amountText:"₹2,800",targets:["H1"],alternatives:false,uncertain:false};
test("demo boundaries, neutral status, cash and third-party clarification",()=>{
 const v=input();
 assert.equal(gate({...v,mode:"Before I settle",note:""}),"clarify");
 assert.equal(eligibleDemo({...v,note:"All clear"}),false);
 assert.equal(eligibleDemo({...v,note:"Good morning"}),false);
 for(const note of ["Call 9999999999","test@upi","my otp","https://test","phone number","x".repeat(401)])assert.ok(!eligibleDemo({...v,note}));
 assert.ok(!eligibleDemo({...v,rows:[{...v.rows[0],label:"Rent"}]}));
 for(const [note,intent] of [["My brother sent Friend A ₹2,800 for H1.","third_party"],["My share is too high for H1.","share_dispute"]]){
  const obs={...sent,excerpt:note,intent,direction:"none",...(intent==="share_dispute"?{friend:null,amountText:null}:{})};
  const a=interpret({observations:[obs]},{...v,note}).analysis;
  assert.ok(a.questions.length);assert.ok(!a.candidates.some(c=>c.match==="candidate"));
 }
 for(const method of ["cash","UPI"]){
  const note="I paid Friend A ₹2,800 by "+method+" for H1.";
  assert.equal(interpret({observations:[{...sent,excerpt:note}]},{...v,note}).analysis.candidates[0].method,method.toLowerCase());
 }
});
async function pilot(task:(api:{send:(v:ReturnType<typeof input>,extra?:Record<string,string>)=>Promise<Record<string,unknown>>;preflight:()=>Promise<boolean>;calls:()=>number;used:()=>number;setResponse:(s:string)=>void})=>Promise<void>){
 const previous={...process.env},orig=global.fetch;
 let calls=0,active="",kind="ok";const used=new Set<string>();
 try{
  Object.assign(process.env,env);
  global.fetch=async(url,options)=>{
   const args=JSON.parse(String(options?.body));
   if(String(url)==="https://double.upstash.io/"){
    assert.equal(args[3],"settlebridge:tester:offline-pilot");
    assert.ok(!String(options?.body).includes("Friend"));
    if(kind==="storage")throw Error("offline");
    if(args[1].includes("HDEL")){
     assert.equal(active,args[4]);active="";return Response.json({result:1});
    }
    if(active||used.size>=Number(args[4])||used.has(args[5]))return Response.json({result:0});
    if(args[5]){active=args[5];used.add(active)}
    return Response.json({result:1});
   }
   calls++;
   assert.equal(String(url),"https://api.groq.com/openai/v1/chat/completions");
   assert.equal(args.messages[0].content,extractionPrompt);
   assert.equal(args.model,env.GROQ_MODEL);
   assert.ok(!String(options?.body).includes(access));
   await new Promise(resolve=>setTimeout(resolve,12));
   if(kind==="timeout")throw Error("timeout");
   if(kind==="429"||kind==="500")return Response.json({}, {status:Number(kind)});
   if(kind==="malformed")return new Response("bad");
   const note=JSON.parse(args.messages[1].content).sources.note;
   const observations=kind==="partial"?[{...sent,excerpt:note.split(". ")[0]+".",uncertain:true},{...sent,excerpt:"Not verbatim"}]:[{...sent,excerpt:note}];
   if(kind==="unsupported")observations[0].amountText="₹3,000";
   const raw=kind==="injection"?{observations,settled:true}:{observations};
   return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(raw)}}]});
  };
  const headers={"Content-Type":"application/json",Origin:origin,"X-SettleBridge-Tester":access,"X-Tester-Consent":"fictional-only"};
  await task({send:async(v,extra={})=>(await POST(new Request(origin+"/api/analyze",{method:"POST",headers:{...headers,...extra},body:JSON.stringify(v)}))).json(),
    preflight:async()=>(await (await unlock(new Request(origin+"/api/tester/access",{method:"POST",headers}))).json()).ok,
    calls:()=>calls,used:()=>used.size,setResponse:s=>{kind=s}});
 } finally{
  global.fetch=orig;
  for(const key of Object.keys(env)){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key]}
 }
}
test("tester access and storage fail closed before inference",()=>pilot(async({send,preflight,calls,used,setResponse})=>{
 const v=input();
 assert.ok(await preflight());
 for(const extra of new Array<Record<string,string>>({"X-SettleBridge-Tester":"invalid"},{Origin:"https://wrong.example"},{"X-Tester-Consent":""},{"X-SettleBridge-Review":"x"})){
  assert.equal((await send(v,extra)).mode,"deterministic_fallback");
 }
 for(const key of ["AI_TESTER_ENABLED","AI_TESTER_ACCESS_CODE","UPSTASH_REDIS_REST_TOKEN","AI_TESTER_ORIGIN","GROQ_API_KEY","AI_TESTER_MAX_REQUESTS"] as const){
  process.env[key]=key==="AI_TESTER_MAX_REQUESTS"?"7":"";
  assert.equal(await preflight(),false); assert.equal((await send(v)).mode,"deterministic_fallback"); process.env[key]=env[key];
 }
 setResponse("storage");assert.equal(await preflight(),false);await send(v);
 assert.equal(used(),0);assert.equal(calls(),0);
}));
test("parallel requests, replay and hard ceiling",()=>pilot(async({send,preflight,calls,used})=>{
 const v=input(),before=structuredClone(v);
 const race=await Promise.all([send(v),send(input(1))]);
 assert.equal(race.filter(r=>r.reason==="validated").length,1);
 assert.equal(calls(),1);assert.equal(used(),1);
 assert.equal((await send({...v,note:v.note+" "})).reason,"tester_unavailable");
 for(let i=1;i<=6;i++)await send({...v,note:v.note+" Extra "+i});
 assert.equal(calls(),6);assert.equal(used(),6);assert.equal(await preflight(),false);
 assert.deepEqual(before,v);assert.equal(reconcile(v.rows,v.events).total,450000);
}));
for(const [kind,reason] of Object.entries({partial:"partial",unsupported:"evidence",malformed:"malformed",injection:"schema",timeout:"timeout_or_unavailable","429":"quota","500":"provider_error"})){
 test("tester single attempt "+kind,()=>pilot(async({send,calls,used,setResponse})=>{
  setResponse(kind);
  const v=input(kind==="partial"?3:kind==="injection"?4:0);
  const r=await send(v);
  assert.equal(r.reason,reason);
  assert.equal(r.mode,kind==="partial"?"live_ai":"deterministic_fallback");
  assert.equal(r.diagnostic,undefined);assert.equal(calls(),1);assert.equal(used(),1);
  assert.equal(reconcile(v.rows,v.events).total,kind==="partial"?700000:450000);
  assert.ok(!JSON.stringify(r).includes(access));
 }));
}

test("ordinary mode labels preserve provenance",()=>{
 const model="openai/gpt-oss-20b";
 assert.equal(modeLabel("LIVE AI (Groq)",{model,reason:"validated"}),"Live AI analysis");
 assert.equal(modeLabel("LIVE AI (Groq) · PARTIAL",{model,reason:"partial"}),"Partial AI interpretation");
 assert.equal(modeLabel("DETERMINISTIC FALLBACK",{model,reason:"schema"}),"Rules fallback");
 assert.equal(modeLabel("DETERMINISTIC FALLBACK",{model:null,reason:"private_only"}),"Basic rules");
 assert.equal(modeLabel("OFFLINE REPLAY",{model,reason:"validated"}),"OFFLINE REPLAY");
});
