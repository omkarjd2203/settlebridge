import { test, expect, type Page } from "@playwright/test";
const active = (p:Page) => p.locator(".active-session");
const button = (p:Page,n:string) => active(p).getByRole("button",{name:n,exact:true});
async function start(p:Page,trip:string,expense:string, incoming=false) {
  await p.getByRole("button",{name:trip+" trip"}).click();
  await active(p).getByRole("button",{name:new RegExp("View "+expense)}).click();
  await button(p,"Review balance").click();
  await active(p).getByRole("radio",{name:incoming?/already received/:/already paid/}).check();
  await button(p,"Continue").click();
}
async function fill(p:Page,amount:string,note:string,incoming=false) {
  const a=active(p);
  await a.getByLabel(incoming?"How much did you receive?":"How much did you pay?").fill(amount);
  await a.getByLabel("Identify").fill(note);
  await a.getByLabel(incoming?/Did you receive/:/friend receive/).selectOption("yes");
  await a.getByLabel(/Has this payment/).selectOption("yes");
  await a.getByLabel(/I confirm/).check();
}
async function backToTrip(p:Page) {
  await button(p,"Return to expense").click();
  await button(p,"Back").click();
}
test.beforeEach(async({page})=>{await page.goto("/")});
test("reworded payment is blocked and earlier evidence appears beside distinct confirmation",async({page:p})=>{
  await start(p,"Goa","Hotel");
  await fill(p,"1000","UPI Monday");
  await button(p,"Apply to preview").evaluate(el=>{(el as HTMLElement).click();(el as HTMLElement).click()});
  await expect(active(p).locator(".selected")).toContainText("Provisional balance ₹2,500");
  await expect(active(p).locator(".review .total")).toHaveText("₹3,400");
  await expect(active(p).locator(".context")).toHaveCount(0);
  await expect(active(p).locator(".review")).toContainText("Your total for this trip");
  await button(p,"Return to expense").click();
  await button(p,"Review balance").click();
  await button(p,"Continue").click();
  for(const description of ["Mon UPI","GPay Monday","UPI Monday night","changed description"]){
    await fill(p,"1000",description);
    await expect(active(p).getByText(/Did you actually make a second Rs 1,000 payment to Aarav/)).toBeVisible();
    await button(p,"Apply to preview").click();
    await expect(active(p).locator(".payment [role=alert]")).toContainText("Possible duplicate");
    await expect(active(p).locator(".review .total")).toHaveText("₹3,400");
  }
  await fill(p,"1000","Monday UPI");
  const earlier=active(p).locator(".duplicate-review");
  await expect(earlier).toContainText("₹1,000");
  await expect(earlier).toContainText("UPI Monday");
  await expect(earlier).toContainText("Hotel · ₹1,000");
  await expect(active(p).getByLabel(/separate payment/)).toBeDisabled();
  await button(p,"Apply to preview").click();
  await expect(active(p).locator(".payment [role=alert]")).toContainText("Possible duplicate");
  await expect(active(p).locator(".review .total")).toHaveText("₹3,400");
  await fill(p,"1000","UPI Tuesday");
  await expect(active(p).getByLabel(/separate payment/)).toBeEnabled();
  await active(p).getByLabel(/separate payment/).check();
  await button(p,"Apply to preview").click();
  await expect(active(p).locator(".payment [role=alert]")).toContainText("Possible duplicate");
  await expect(active(p).locator(".review .total")).toHaveText("₹3,400");
  await active(p).getByLabel("Fictional receipt label").fill("Blue slip");
  await expect(active(p).getByLabel(/I confirm/)).not.toBeChecked();
  await fill(p,"1000","UPI Tuesday");
  await active(p).getByLabel(/Yes, I made a different payment/).check();
  await active(p).getByLabel(/separate payment/).check();
  await button(p,"Apply to preview").click();
  await expect(active(p).locator(".selected")).toContainText("Provisional balance ₹1,500");
  await expect(active(p).locator(".review .total")).toHaveText("₹2,400");
});
test("both directions preserve independent confirmed history and contextual opposite balance",async({page:p})=>{
  let warnings=0;
  p.on("dialog",async d=>{warnings++;await d.dismiss()});
  await start(p,"Goa","Hotel");
  const opposite=active(p).locator(".opposite-balance");
  await expect(opposite).toContainText("Aarav owes you ₹250");
  await expect(opposite).toContainText("Breakfast · ₹250");
  await expect(opposite).toContainText("Not deducted");
  await fill(p,"1000","Monday UPI");
  await button(p,"Apply to preview").click();
  await backToTrip(p);
  await expect(active(p).locator(".balance .total")).toHaveText("₹3,400");
  await button(p,"Money owed to me").click();
  await expect(active(p).locator(".balance .total")).toHaveText("₹250");
  await active(p).getByRole("button",{name:/View Breakfast/}).click();
  await button(p,"Review balance").click();
  await active(p).getByRole("radio",{name:/already received/}).check();
  await button(p,"Continue").click();
  await expect(opposite).toContainText("You owe Aarav ₹2,500");
  await fill(p,"100","Tuesday cash",true);
  await button(p,"Apply to preview").click();
  await expect(active(p).locator(".review .total")).toHaveText("₹150");
  await backToTrip(p);
  await button(p,"I owe money").click();
  await expect(active(p).locator(".balance .total")).toHaveText("₹3,400");
  await expect(active(p).locator(".balance")).toContainText("Before adjustments · ₹4,400");
  await active(p).getByRole("button",{name:/View Hotel/}).click();
  await expect(active(p).locator(".detail .change-history")).toContainText("Monday UPI");
  await button(p,"Review balance").click();
  await button(p,"Continue").click();
  await expect(opposite).toContainText("Aarav owes you ₹150");
  for(let i=0;i<3;i++) await button(p,"Back").click();
  await button(p,"Money owed to me").click();
  await expect(active(p).locator(".balance .total")).toHaveText("₹150");
  expect(warnings).toBe(0);
  expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("direction navigation preserves unsaved form input in both directions",async({page:p})=>{
  await p.getByRole("button",{name:"Goa trip"}).click();
  await active(p).getByRole("button",{name:/Edit Hotel/}).click();
  await active(p).getByLabel("Amount still owed").fill("3200");
  await button(p,"Money owed to me").click();
  await active(p).getByRole("button",{name:/Edit Breakfast/}).click();
  await active(p).getByLabel("Amount still owed").fill("200");
  await button(p,"I owe money").click();
  await expect(active(p).getByLabel("Amount still owed")).toHaveValue("3200");
  await button(p,"Money owed to me").click();
  await expect(active(p).getByLabel("Amount still owed")).toHaveValue("200");
});
test("blank note and no evaluator output in tester mode",async({page:p})=>{
  await p.getByRole("button",{name:"Kasol trip"}).click();
  await button(p,"Review balance across expenses").click();
  await active(p).getByRole("radio",{name:/Something else/}).check();
  await button(p,"Continue").click();
  await expect(active(p).getByLabel("What happened")).toHaveValue("");
  await expect(p.locator(".evaluator, dialog[aria-label='Evaluator view'], .ai pre")).toHaveCount(0);
  await button(p,"View balance").click();
  await expect(p.locator(".evaluator, dialog[aria-label='Evaluator view'], .review pre")).toHaveCount(0);
});
test("empty reduction states what is missing without deducting",async({page:p})=>{
  await p.getByRole("button",{name:"Pondicherry trip"}).click();
  await active(p).getByRole("button",{name:/View Hotel/}).click();
  await button(p,"Review balance").click();
  await active(p).getByRole("radio",{name:/didn't participate/}).check();
  await button(p,"Continue").click();
  await active(p).getByLabel("What should be excluded?").fill("Lunch");
  await active(p).getByLabel(/Was lunch/).selectOption("yes");
  await expect(active(p).getByLabel("Proposed reduction")).toHaveValue("");
  await expect(active(p).locator(".correction-requirement")).toContainText("Enter the exact agreed reduction");
  await expect(button(p,"Apply agreed correction")).toBeDisabled();
  await button(p,"View balance").click();
  await expect(active(p).locator(".review .total")).toHaveText("₹4,500");
});
