import test from "node:test";
import assert from "node:assert/strict";
import { reconcile, paymentDescriptionKey, samePaymentDescription, type Payment, sample, snapshot } from "../lib/ledger";

const first: Payment = {
  id: "E1", friend: "Friend A", amount: 100000,
  context: "UPI Monday", parts: [{id:"H1", amount:100000}],
  received:true, excluded:true, confirmed:true, distinct:false,
};
test("reordered or reformatted payment description cannot be applied even with distinct confirmation", () => {
  assert.equal(paymentDescriptionKey("UPI Monday"), paymentDescriptionKey("Monday, UPI"));
  for (const context of ["Monday UPI", "MONDAY-UPI", "UPI  Monday", "UPImonday", "ＵＰＩ Monday", "Paid on Monday via UPI"]) {
    assert.ok(samePaymentDescription(first.context,context));
    const second = {...first,id:"E2",context,distinct:true};
    assert.throws(()=>reconcile(sample,[first,second]),/Possible duplicate/);
    assert.equal(snapshot.safeParse({mode:"Before I settle",role:"I owe money",rows:sample,
      note:"",answers:[],events:[first,second],consent:true}).success,false);
  }
  assert.equal(reconcile(sample,[first]).total,600000);
});
test("genuinely different same-amount payment requires distinct confirmation", () => {
  const second = {...first,id:"E2",context:"UPI Tuesday"};
  assert.throws(()=>reconcile(sample,[first,second]),/Possible duplicate/);
  assert.throws(()=>reconcile(sample,[first,{...second,distinct:true}]),/Possible duplicate/);
  assert.equal(reconcile(sample,[first,{...second,distinct:true,separateConfirmed:true,receiptTag:"blue slip"}]).total,500000);
});
test("matching payment text and amount do not merge unrelated counterparties or amount",()=>{
  const separate = {...first,id:"E2",friend:"Friend B",parts:[{id:"T1",amount:100000}]};
  assert.equal(reconcile(sample,[first,separate]).total,500000);
  const different = {...first,id:"E2",amount:50000,parts:[{id:"H1",amount:50000}]};
  assert.equal(reconcile(sample,[first,different]).total,550000);
});
