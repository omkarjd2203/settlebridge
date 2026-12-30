import { expect, test, type Page } from "@playwright/test";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name }).click();
async function review(
  page: Page,
  trip: string,
  expense: string,
  choice: RegExp,
) {
  await click(page, trip + " trip");
  await click(page, "View " + expense);
  await click(page, "Review balance");
  await page.getByRole("radio", { name: choice }).check();
  await click(page, "Continue");
  await expect(page.locator(".progress")).toContainText(trip);
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});
test("Kasol partial repayment requires all facts and updates only the selected balance", async ({
  page,
}) => {
  await review(page, "Kasol", "Accommodation", /already paid/);
  await expect(page.getByLabel("Who did you pay?")).toHaveValue("Friend A");
  await expect(page.getByLabel(/still owed/)).toHaveCount(1);
  await page.getByLabel("How much did you pay?").fill("2800");
  await page.getByLabel("Identify").fill("Monday transfer");
  await page.getByLabel(/Accommodation.*still owed/).fill("2800");
  await click(page, "Apply to preview");
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  await click(page, "Back");
  await click(page, "Back");
  await click(page, "Back");
  await expect(page.locator(".balance .total")).toHaveText("₹7,000");
  await click(page, "View Accommodation");
  await click(page, "Review balance");
  await click(page, "Continue");
  await expect(page.getByLabel("How much did you pay?")).toHaveValue("2800");
  await page.getByLabel(/friend receive/).selectOption("yes");
  await page.getByLabel(/Has this payment/).selectOption("yes");
  await page.getByLabel(/I confirm/).check();
  await click(page, "Apply to preview");
  await expect(page.locator(".selected")).toContainText("Recorded ₹4,500");
  await expect(page.locator(".selected")).toContainText(
    "Provisional balance ₹1,700",
  );
  await expect(page.locator(".review .total")).toHaveText("₹4,200");
  await click(page, "Return to expense");
  await click(page, "Back");
  await expect(page.getByText(/User-confirmed local adjustment/)).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await click(page, "Change trip");
  await click(page, "Goa trip");
  await expect(page.locator(".balance .total")).toHaveText("₹4,400");
  await expect(page.locator(".expense .confirmed")).not.toContainText(
    "local adjustment",
  );
});
test("Goa never nets directions and exclusion has no assumed price", async ({
  page,
}) => {
  await click(page, "Goa trip");
  await expect(page.locator(".active-session").locator(".expense")).toHaveCount(3);
  await expect(page.locator(".active-session").locator(".balance .total")).toHaveText("₹4,400");
  await click(page, "Money owed to me");
  await expect(page.locator(".active-session").locator(".balance .total")).toHaveText("₹250");
  await click(page, "I owe money");
  await click(page, "View Dinner");
  await click(page, "Review balance");
  await page.locator(".active-session").getByLabel(/didn't participate/).check();
  await click(page, "Continue");
  await click(page, "Help me check this");
  await page.locator(".active-session").getByLabel("What happened").fill("I skipped part of dinner D1");
  await page.locator(".active-session").getByLabel(/I agree to send/).check();
  const sent = page.waitForRequest("**/api/analyze");
  await page
    .locator(".active-session .ai")
    .getByRole("button", { name: "Help me check this" })
    .click();
  const data = (await sent).postDataJSON();
  expect(data.rows.map((r: { id: string }) => r.id)).toEqual(["D1"]);
  expect(JSON.stringify(data)).not.toContain("Goa");
  await expect(page.locator(".active-session").locator(".ai small")).toHaveText("Local check · no live AI");
  await expect(page.getByText("Check the proposed reduction")).toBeVisible();
  await expect(page.locator(".active-session").getByLabel("Proposed reduction")).toHaveValue("");
  await expect(
    page.locator(".active-session").getByLabel("Affected balance").locator("option"),
  ).toHaveCount(2);
  await click(page, "View balance");
  await expect(page.locator(".active-session").locator(".review .total")).toHaveText("₹4,400");
});
test("Wrong trip, missing expense and foreign code stay unresolved with no analysis", async ({
  page,
}) => {
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/analyze")) calls++;
  });
  await review(page, "Kasol", "Accommodation", /Something else/);
  for (const text of [
    "I paid Friend A for Goa H1",
    "I paid for flight tickets",
    "I paid Friend A for X9",
  ]) {
    await page.getByLabel("What happened").fill(text);
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "another trip",
    );
    await expect(
      page.getByRole("button", { name: "Review a payment" }),
    ).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Help me check this" }),
    ).toBeDisabled();
  }
  await click(page, "View balance");
  await expect(page.locator(".pending")).toContainText("Unresolved note");
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  expect(calls).toBe(0);
});
test("Clean Pondicherry and empty organizer direction bypass analysis", async ({
  page,
}) => {
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/analyze")) calls++;
  });
  await review(page, "Pondicherry", "Hotel", /amount is correct/);
  await expect(page.locator(".ai small")).toHaveText("AI NOT NEEDED");
  await click(page, "View balance");
  await click(page, "Return to expense");
  await click(page, "Back");
  await click(page, "Money owed to me");
  await expect(page.getByText(/No recorded expenses/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Review balance" }),
  ).toHaveCount(0);
  expect(calls).toBe(0);
});
test("Alibaug starts incoming and asks the organizer for receipt", async ({
  page,
}) => {
  await review(page, "Alibaug", "Hotel", /already received/);
  await expect(page.locator(".context")).toContainText("Money owed to me");
  await expect(page.getByLabel(/Did you receive/)).toHaveValue("Unknown");
  await expect(page.getByLabel(/still owed/)).toHaveCount(1);
  await expect(page.locator(".review .total")).toHaveText("₹6,650");
});
test("Changing trips cancels a review even with shared H1 and Friend A", async ({
  page,
}) => {
  let finish!: () => void;
  const hold = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route("**/api/analyze", async (r) => {
    const result = await r.fetch();
    await hold;
    await r.fulfill({ response: result });
  });
  await review(page, "Kasol", "Accommodation", /Something else/);
  await page.getByLabel("What happened").fill("I paid Friend A for H1");
  await page.getByLabel(/I agree to send/).check();
  // Either the held response arrives or the local timeout cancels the request.
  // Observe both from dispatch, so slow browsers cannot miss the terminal event.
  const settled = Promise.race([
    page.waitForResponse("**/api/analyze"),
    page.waitForEvent("requestfailed", {predicate: r => r.url().endsWith("/api/analyze")}),
  ]);
  const sent = page.waitForRequest("**/api/analyze");
  await page
    .locator(".ai")
    .getByRole("button", { name: "Help me check this" })
    .click();
  await sent;
  page.once("dialog", (d) => d.dismiss());
  await click(page, "Change trip");
  await expect(page.getByLabel("What happened")).toHaveValue(
    "I paid Friend A for H1",
  );
  page.once("dialog", (d) => d.accept());
  await click(page, "Change trip");
  await review(page, "Goa", "Hotel", /Something else/);
  finish();
  await settled;
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("What happened")).toHaveValue("");
  await expect(page.locator(".finding")).toHaveCount(0);
  await expect(page.locator(".ai small")).toHaveText("AI NOT NEEDED");
  await expect(page.locator(".review .total")).toHaveText("₹4,400");
});

test("Manual direction changes keep original entries and allow ten distinct expenses", async ({
  page,
}) => {
  await click(page, "Review my own trip");
  await page.getByLabel("Trip name").fill("Weekend");
  await click(page, "Review a balance");
  for (let i = 1; i <= 10; i++) {
    if (i === 2) {
      await click(page, "Money owed to me");
      await click(page, "I owe money");
    }
    if (i > 1) await click(page, "Add recorded balance");
    await page.locator(".active-session").getByLabel("Expense", { exact: true }).fill("Meal " + i);
    await page.locator(".active-session").getByLabel("Amount still owed").fill("100.01");
    await click(page, "Save balance");
  }
  await expect(page.locator(".active-session").locator(".expense")).toHaveCount(10);
  await expect(page.locator(".active-session").locator(".balance .total")).toHaveText("₹1,000.10");
  await expect(
    page.getByRole("button", { name: "Add recorded balance" }),
  ).toHaveCount(0);
});
