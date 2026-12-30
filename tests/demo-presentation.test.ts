import test from "node:test";
import assert from "node:assert/strict";
import {showName,canonicalName,demoNames} from "../app/DemoNames";
import {trips,recordedQuestion,outsideReference} from "../app/trips";
test("fictional display names round trip to canonical ledger aliases, disabled for custom trips",()=>{
  for(const [alias,display] of Object.entries(demoNames)){
    assert.equal(showName(alias,true),display);
    assert.equal(canonicalName(display,true),alias);
    assert.equal(canonicalName(display.toLowerCase(),true),alias);
    assert.equal(showName(alias,false),alias);
    assert.equal(canonicalName(display,false),display);
  }
  assert.equal(canonicalName("Aarav and Meera paid",true),"Friend A and Friend B paid");
  assert.equal(canonicalName("Aaravendra",true),"Aaravendra");
  const pond=trips.find(t=>t.name==="Pondicherry")!;
  assert.equal(outsideReference(canonicalName("Rohan paid for Hotel",true),pond.name,pond.owed),true);
  assert.equal(outsideReference(canonicalName("Aarav paid for Hotel",true),pond.name,pond.owed),false);
});
test("original fixture questions are specific; custom or edited rows do not inherit a fabricated issue",()=>{
  const alibaug=trips.find(t=>t.name==="Alibaug")!;
  const hotel=alibaug.incoming[0];
  assert.match(recordedQuestion(alibaug,hotel),/hotel advance/);
  assert.match(recordedQuestion(alibaug,{...hotel}),/No specific issue was recorded/);
  assert.match(recordedQuestion({...alibaug,scenario:""},hotel),/No specific issue was recorded/);
  assert.equal(recordedQuestion(alibaug,alibaug.incoming[2]),"");
});
