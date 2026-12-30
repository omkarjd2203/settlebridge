import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
async function start(p: Page, trip = "Pondicherry", expense = "Hotel") {
  await p.goto("/");
  await p.getByRole("button", { name: trip + " trip" }).click();
  await p.getByRole("button", { name: "View " + expense }).first().click();
  await button(p, "Review balance").click();
}
async function choose(p: Page, name: RegExp) {
  await p.getByRole("radio", { name }).check();
  await button(p, "Continue").click();
}
test("Changing intent discards stale foreign-trip draft only after permission", async ({ page: p }) => {
  await start(p);
  await choose(p, /Something else/);
  await p.getByLabel("What happened").fill("I paid Friend B for Goa");
  await button(p, "Back").click();
  p.once("dialog", d => d.dismiss());
  // Click instead of check: the old selection must stay selected on cancellation.
  await p.getByRole("radio", { name: /already paid/ }).click();
  await expect(p.getByRole("radio", { name: /Something else/ })).toBeChecked();
  await button(p, "Continue").click();
  await expect(p.getByLabel("What happened")).toHaveValue("I paid Friend B for Goa");
  await button(p, "Back").click();
  p.once("dialog", d => d.accept());
  await choose(p, /already paid/);
  await expect(p.getByLabel("How much did you pay?")).toBeVisible();
  await expect(p.getByLabel("What happened")).toBeHidden();
  await expect(p.getByLabel("Identify")).toHaveValue("");
});
test("Packaged dinner deduction requires correct scope and explicit agreement", async ({ page: p }) => {
  await start(p);
  await choose(p, /didn't participate/);
  const item = p.getByLabel("What should be excluded");
  for (const wrong of ["Dinner in Goa", "Dinner with Friend B", "Dinner D9"]) {
    await item.fill(wrong);
    await expect(p.getByLabel("Proposed reduction")).toBeHidden();
    await expect(p.locator("[role=alert]").filter({hasText:"Check the trip, friend and expense"})).toBeVisible();
  }
  await item.fill("Dinner included in hotel package");
  await p.getByLabel("Proposed reduction").fill("₹1,000");
  await p.getByLabel(/Was this item/).selectOption("yes");
  await p.getByLabel(/Everyone affected/).check();
  await p.getByLabel(/This reduction/).check();
  await button(p, "Apply agreed correction").click();
  await expect(p.locator(".review .total")).toHaveText("₹3,500");
  await button(p, "Return to expense").click();
  await expect(p.locator(".detail .total")).toHaveText("₹4,500");
  await expect(p.locator(".local-result")).toContainText("₹3,500 remaining");
});
test("Clean choice doesn't introduce example note or ask for details", async ({ page: p }) => {
  await p.goto("/");
  await p.getByRole("button", { name: "Kasol trip" }).click();
  await button(p, "Review balance across expenses").click();
  await choose(p, /amount is correct/);
  await expect(p.locator("h1")).toHaveText("Balance looks correct");
  await button(p, "View balance").click();
  await expect(p.locator(".pending")).not.toContainText("Sample note");
  await expect(p.locator(".review .total")).toHaveText("₹7,000");
});
test("Formatted rupees and dinner timing show safe proposed remaining before confirmation", async ({ page: p }) => {
  await start(p);
  await choose(p, /already paid/);
  await p.getByLabel("How much did you pay?").fill("₹4,000");
  await p.getByLabel("Identify").fill("after dinner");
  await expect(p.locator(".payment-proposal")).toContainText("₹500");
  await expect(p.locator(".review .total")).toHaveText("₹4,500");
  await button(p, "Apply to preview").click();
  await expect(p.locator(".payment [role=alert]")).toContainText("was received");
  await p.getByLabel(/friend receive/).selectOption("yes");
  await p.getByLabel(/Has this payment/).selectOption("yes");
  await p.getByLabel(/I confirm/).check();
  await button(p, "Apply to preview").click();
  await expect(p.locator(".review .total")).toHaveText("₹500");
});
test("Organizer sees received-payment language and missing direction is not zero", async ({ page: p }) => {
  await p.goto("/");
  await expect(p.getByRole("button", { name: "Alibaug trip" })).toContainText("Not listed");
  await p.getByRole("button", { name: "Alibaug trip" }).click();
  await p.getByRole("button", { name: "View Hotel" }).click();
  await button(p, "Review balance").click();
  await expect(p.getByRole("radio", { name: "Their share doesn't look right" })).toBeVisible();
  await choose(p, /already received/);
  await expect(p.locator("h1")).toHaveText("Check received payment");
  await expect(p.getByLabel("Who paid you?")).toHaveValue("Friend A");
});
test("Review entry is visible within a phone viewport without hunting for it", async ({ page: p }) => {
  await p.goto("/");
  await p.getByRole("button", { name: "Kasol trip" }).click();
  await p.getByRole("button", { name: "View Accommodation" }).click();
  const bounds = await button(p, "Review balance").boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(p.viewportSize()!.height);
  await expect(p.locator(".group-status")).toContainText("3 of 4 shares covered");
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
