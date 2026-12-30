import test from "node:test";
import assert from "node:assert/strict";
import { reviewSummary } from "../lib/reviewSummary";
const a = { id:"H1", recorded:350000, correction:0, adjustment:100000, remaining:250000, readiness:"Agreed and current" as const };
const b = { id:"H2", recorded:90000, correction:0, adjustment:0, remaining:90000, readiness:"Unknown" as const };
test("selected-expense handoff keeps recorded and remaining separate and omits other expenses",()=>{
  const text = reviewSummary([a],true,false,{trip:"Goa",expense:"Hotel"});
  assert.match(text,/Recorded outstanding: ₹3,500/);
  assert.match(text,/User-confirmed repayment applied: ₹1,000/);
  assert.match(text,/Provisional remaining: ₹2,500/);
  assert.doesNotMatch(text,/₹3,400|H1|H2/);
  assert.match(text,/not a payment receipt/);
  assert.match(text,/No bank verification, money movement, group-wide settlement or app sync/);
});
test("aggregate handoff does not silently treat unresolved items as settled",()=>{
  const text = reviewSummary([a,b],false,true);
  assert.match(text,/2 reviewed expenses · Money owed to me/);
  assert.match(text,/Provisional remaining: ₹3,400/);
  assert.match(text,/Open checks remain. Unconfirmed items are not deducted/);
});
test("zero preview is not a whole-group closure claim",()=>{
  const text = reviewSummary([{...a,adjustment:350000,remaining:0}],true,true);
  assert.match(text,/Provisional remaining: ₹0/);
  assert.match(text,/not a payment receipt/);
});
