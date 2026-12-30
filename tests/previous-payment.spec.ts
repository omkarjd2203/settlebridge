import { test, expect, type Page } from "@playwright/test";

const click = (p: Page, name: string) =>
  p.getByRole("button", { name }).click();
const amount = (p: Page) => p.getByLabel(/How much did you/);
const person = (p: Page) => p.getByLabel(/Who did you pay|Who paid you/);
const apply = (p: Page) => click(p, "Apply to preview");
const total = (p: Page) => p.locator(".review .total");
async function start(p: Page, trip = "Kasol", expense = "Accommodation") {
  await click(p, trip + " trip");
  await click(p, "View " + expense);
  await click(p, "Review balance");
  await p.getByLabel(/already (paid|received) some money/).check();
  await click(p, "Continue");
}
async function details(p: Page, n = "4000", description = "during lunch time") {
  await amount(p).fill(n);
  await p.getByLabel("Identify").fill(description);
}
async function confirmFacts(p: Page, included = "yes") {
  await p.getByLabel(/friend receive|Did you receive/).selectOption("yes");
  await p.getByLabel(/Has this payment/).selectOption(included);
  await p.getByLabel(/I confirm/).check();
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});
test("Kasol original shares, payer, progress and version-free branding", async ({
  page: p,
}) => {
  await expect(p).toHaveTitle("SettleBridge");
  await expect(p.locator("header")).toContainText("SettleBridge");
  const group = p.getByRole("button", { name: /Kasol trip/ });
  await expect(group).toContainText("4 members");
  await group.click();
  await click(p, "View Accommodation");
  await expect(p.locator(".group-status")).toContainText("₹18,000");
  await expect(p.locator(".group-status")).toContainText(
    "Paid originally by Friend A",
  );
  const rows = p.locator(".share-row");
  await expect(rows).toHaveCount(4);
  for (const [i, label] of [
    "Friend A",
    "Friend B",
    "Friend C",
    "You",
  ].entries()) {
    await expect(rows.nth(i)).toContainText(label);
    await expect(rows.nth(i)).toContainText("₹4,500");
    await expect(rows.nth(i)).toContainText(
      ["Own share covered", "Recorded paid", "Recorded paid", "Outstanding"][i],
    );
  }
  await expect(p.getByRole("progressbar")).toHaveAttribute("value", "3");
  await expect(p.getByRole("progressbar")).toHaveAttribute("max", "4");
  expect(await p.locator("body").innerText()).not.toMatch(
    /2\.0|\bH1\b|SettleBridge v/i,
  );
});
test("Custom records do not fabricate group progress", async ({ page: p }) => {
  await click(p, "Review my own trip");
  await p.getByLabel("Trip name").fill("Kasol");
  await click(p, "Review a balance");
  await p.getByLabel("Expense", { exact: true }).fill("Accommodation");
  await p.getByLabel("Amount still owed").fill("4500");
  await click(p, "Save balance");
  await click(p, "View Accommodation");
  await expect(p.locator(".group-status")).toContainText(
    "Original payer · Unknown",
  );
  await expect(p.locator(".group-status")).toContainText("progress · Unknown");
  await expect(p.getByRole("progressbar")).toHaveCount(0);
});
test("Payment during lunch is timing, with a reviewed proposal and unchanged group history", async ({
  page: p,
}) => {
  await start(p);
  await details(p);
  await expect(person(p)).toHaveValue("Friend A");
  await expect(p.getByLabel(/Accommodation.*Friend A.*still owed/)).toHaveValue(
    "4000",
  );
  await expect(p.getByLabel(/Does lunch/)).toHaveCount(0);
  await expect(p.getByLabel(/I confirm/)).not.toBeChecked();
  await confirmFacts(p);
  await apply(p);
  await expect(p.locator(".selected")).toContainText("Recorded ₹4,500");
  await expect(p.locator(".selected")).toContainText(
    "Confirmed repayment ₹4,000",
  );
  await expect(p.locator(".selected")).toContainText(
    "Provisional balance ₹500",
  );
  await expect(total(p)).toHaveText("₹3,000");
  await click(p, "Return to expense");
  await expect(p.locator(".detail .total")).toHaveText("₹4,500");
  await expect(p.locator(".group-status")).toContainText(
    "3 of 4 shares covered",
  );
  await expect(p.locator(".share-row").last()).toContainText("Outstanding");
});
for (const counted of [false, true]) {
  test(
    counted
      ? "Already counted payment stays out"
      : "Receipt missing leaves original intact",
    async ({ page: p }) => {
      await start(p, "Pondicherry", "Hotel");
      await details(p);
      if (counted) await confirmFacts(p, "counted");
      await apply(p);
      const reason = counted ? /already counted/ : /was received/;
      await expect(p.locator(".payment [role=alert]")).toContainText(reason);
      await click(p, "Leave unresolved");
      await expect(p.locator(".why")).toContainText(reason);
      await expect(total(p)).toHaveText("₹4,500");
    },
  );
}
test("Wrong person and other trips cannot be disguised by a timing phrase", async ({
  page: p,
}) => {
  await start(p);
  for (const desc of [
    "I paid Friend C during lunch",
    "Goa payment during lunch",
    "Paid for lunch",
  ]) {
    await details(p, "4000", desc);
    await confirmFacts(p);
    await apply(p);
    await expect(p.locator(".payment")).toContainText("different payment");
    await expect(total(p)).toHaveText("₹7,000");
  }
  await person(p).selectOption("other");
  await expect(p.getByRole("button", { name: "Apply to preview" })).toHaveCount(
    0,
  );
  await expect(p.locator(".payment")).toContainText("no recorded balance");
});
test("Lunch as an expense requires clarification, not an inferred allocation", async ({
  page: p,
}) => {
  await start(p, "Pondicherry", "Hotel");
  await details(p, "4000", "lunch");
  await expect(p.getByLabel(/Does lunch/)).toBeVisible();
  await p.getByLabel(/Does lunch/).selectOption("expense");
  await confirmFacts(p);
  await apply(p);
  await expect(total(p)).toHaveText("₹4,500");
  await expect(p.locator(".payment")).toContainText(
    "review that expense separately",
  );
});
test("Currency validation, recipient changes and numeric multi-expense allocations", async ({
  page: p,
}) => {
  await start(p);
  for (const value of ["forty", "-1", "1.234"]) {
    await amount(p).fill(value);
    await expect(p.locator(".payment [role=alert]")).toContainText(
      "positive rupee",
    );
  }
  await details(p, "4500");
  await confirmFacts(p);
  await person(p).selectOption("Friend B");
  await expect(amount(p)).toHaveValue("");
  await expect(p.getByLabel(/I confirm/)).not.toBeChecked();
  await expect(p.locator(".assignment")).toHaveCount(2);
  await details(p, "1000", "Monday cash");
  const cab = p.getByLabel(/Transport.*still owed/),
    meal = p.getByLabel(/Dinner.*still owed/);
  await cab.fill("cash");
  await expect(p.locator(".payment [role=alert]")).toContainText(
    "positive rupee",
  );
  await cab.fill("700");
  await meal.fill("400");
  await expect(p.locator(".payment")).toContainText("₹100 more");
  await meal.fill("300");
  await confirmFacts(p);
  await apply(p);
  await expect(total(p)).toHaveText("₹6,000");
  await click(p, "Return to expenses");
  await expect(p.locator(".expense").first()).not.toContainText(
    "local adjustment",
  );
  await expect(p.locator(".expense").nth(1)).toContainText("₹800 remaining");
  await expect(p.locator(".expense").nth(2)).toContainText("₹700 remaining");
});
test("Unassigned remainder requires its own explicit acknowledgment", async ({
  page: p,
}) => {
  await start(p);
  await details(p, "5000");
  await expect(p.getByLabel(/Accommodation.*still owed/)).toHaveValue("4500");
  await confirmFacts(p);
  await apply(p);
  await expect(p.locator(".payment")).toContainText(
    "₹500 will stay unassigned",
  );
  await expect(total(p)).toHaveText("₹7,000");
  await p.getByLabel(/Leave ₹500 unassigned/).check();
  await apply(p);
  await expect(total(p)).toHaveText("₹2,500");
  await expect(p.locator(".pending")).toContainText("₹500 unallocated");
});
test("Changing recipient changes the obligation, never the opposite direction", async ({
  page: p,
}) => {
  await start(p, "Goa", "Hotel");
  await person(p).selectOption("Friend C");
  await expect(p.locator(".context")).toContainText("Cab · Friend C");
  await details(p, "100", "Monday cash");
  await confirmFacts(p);
  await apply(p);
  await expect(p.locator(".selected")).toContainText(
    "Provisional balance ₹400",
  );
  await click(p, "Return to expense");
  await expect(p.locator(".directions-total")).toContainText("₹4,400");
  await expect(p.locator(".directions-total")).toContainText("₹250");
});
