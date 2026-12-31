import {test,expect} from "@playwright/test";
import {randomBytes} from "node:crypto";
import {interpret} from "../lib/extraction";
import {blockers} from "../lib/ai";

test("neutral rent and internet, explicitly disputed rent and manual copy recovery",async({page:p})=>{
 await p.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw Error()}}}));
 await p.goto("/");
 const click=(name:string)=>p.getByRole("button",{name,exact:true}).click();
 await click("Review my own trip expenses");
 await p.getByLabel("Trip name").fill("Home");
 await click("Review a balance");
 const a=p.locator(".active-session");
 for(const name of ["Rent","Internet"]){
  if(name==="Internet")await click("Add recorded balance");
  await a.getByLabel("Expense",{exact:true}).fill(name);
  await a.getByLabel("Amount still owed").fill("1500");
  await click("Save balance");
 }
 await expect(a.locator(".expense")).toHaveText([/Not yet confirmed/,/Not yet confirmed/]);
 await expect(a).not.toContainText("Needs clarification");
 await a.getByRole("button",{name:/Edit Rent /}).click();
 await a.getByLabel("Is this share agreed?").selectOption("Needs clarification");
 await click("Save balance");
 await expect(a.locator(".expense").filter({hasText:"Rent"})).toContainText("Needs clarification");
 await a.getByRole("button",{name:/View Rent/}).click();
 await click("Review balance");
 await a.getByRole("radio",{name:/already paid/}).check();
 await click("Continue");
 await a.getByLabel("How much did you pay?").fill("500");
 await a.getByLabel("Identify").fill("Monday cash");
 await click("Leave unresolved");
 await expect(a.locator(".review")).toContainText("Awaiting friend confirmation");
 await a.getByText("Copy a balance summary").click();
 await expect(a.getByLabel("Text to copy")).toHaveValue(/Home · Rent[\s\S]*not deducted[\s\S]*₹1,500/);
 await click("Copy summary");
 await expect(a.getByText(/Copy failed/)).toBeVisible();
 await expect(a.getByLabel("Text to copy")).toBeFocused();
});

test("normal journey requires separate access and consent, replay cannot change money",async({page:p})=>{
 const token=randomBytes(32).toString("hex");
 let requests=0;
 await p.route("**/api/tester/access",async r=>{
  expect(r.request().postData()).toBeFalsy();
  await r.fulfill({json:{ok:r.request().headers()["x-settlebridge-tester"]===token}});
 });
 await p.route("**/api/analyze",async r=>{
  requests++;
  const v=r.request().postDataJSON();
  expect(r.request().headers()["x-tester-consent"]).toBe("fictional-only");
  expect(r.request().headers()["x-settlebridge-tester"]===token).toBeTruthy();
  expect(v.note).toContain("Friend A");
  const analysis=interpret({observations:[{source:"note",excerpt:v.note,intent:"payment",friend:"Friend A",direction:"outgoing",amountText:"₹1,000",targets:["H1"],alternatives:false,uncertain:false}]},v).analysis;
  await r.fulfill({headers:{"X-Offline-Replay":"true"},json:{mode:"live_ai",version:"2.0",model:"openai/gpt-oss-20b",analysis,blockers:blockers(analysis),reason:"validated"}});
 });
 await p.goto("/");
 const click=(name:string)=>p.getByRole("button",{name,exact:true}).click();
 await p.getByRole("button",{name:/Goa trip/}).click();
 await p.getByRole("button",{name:/View Hotel/}).click();
 await click("Review balance");
 await p.getByRole("radio",{name:/Something else/}).check();
 await click("Continue");
 const a=p.locator(".active-session");
 await a.getByLabel("What happened").fill("I sent Aarav ₹1,000 for H1.");
 await expect(a.getByText(/Never enter financial/)).toBeVisible();
 await expect(a.getByText("Check with basic rules")).toBeVisible();
 await a.getByText("Supervised tester access").press("Enter");
 await a.getByLabel("Tester code").fill(token);
 await click("Verify tester access");
 const submit=a.getByRole("button",{name:"Analyse with AI"});
 await expect(submit).toBeDisabled();
 expect(requests).toBe(0);
 await a.getByLabel(/I agree to send this fictional/).check();
 await submit.click();
 await expect(a.locator(".ai small")).toContainText("OFFLINE REPLAY");
 await expect(a.locator(".finding").first()).toBeVisible();
 await expect(a.locator(".review .total")).toHaveText("₹4,400");
 expect(requests).toBe(1);
 expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
