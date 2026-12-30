import { test, expect } from "@playwright/test";
test("Back keeps payment drafts and edits clear all confirmations", async ({
  page,
}) => {
  await page.goto("/");
  const click = (name: string) => page.getByRole("button", { name }).click();
  await page.getByRole("button", { name: "Kasol trip" }).click();
  await page
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await expect(page.getByLabel("What happened")).toBeHidden();
  await page.getByLabel(/already paid some/).check();
  await click("Continue");
  await expect(page.getByLabel("What happened")).toBeHidden();
  await page.getByLabel("Who did you pay?").selectOption("Friend A");
  const amount = page.getByLabel("How much did you pay?");
  await amount.fill("250");
  await page.getByLabel("Identify").fill("Monday cash");
  await page.getByLabel(/Accommodation.*still owed/).fill("250");
  await click("Back");
  await expect(page.getByLabel(/already paid some/)).toBeChecked();
  await click("Continue");
  await expect(amount).toHaveValue("250");
  await expect(page.getByLabel("Identify")).toHaveValue("Monday cash");
  const receipt = page.getByLabel(/friend receive/),
    included = page.getByLabel(/Has this payment/),
    confirm = page.getByLabel(/I confirm/);
  await receipt.selectOption("yes");
  await included.selectOption("yes");
  await confirm.check();
  await amount.fill("300");
  await expect(receipt).toHaveValue("Unknown");
  await expect(included).toHaveValue("Unknown");
  await expect(confirm).not.toBeChecked();
  await click("Leave unresolved");
  await expect(page.getByText(/Local preview only/)).toBeVisible();
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  await expect(page.locator(".pending")).toContainText("₹300");
});
test("Correct amount hides payment inputs and leaves the balance alone", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Kasol trip" }).click();
  await page
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await page.getByLabel("Yes, the amount is correct").check();
  await page.getByText("Continue", { exact: true }).click();
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.getByLabel("What happened")).toBeHidden();
  await expect(page.getByLabel("How much did you pay?")).toBeHidden();
  await page.getByRole("button", { name: "View balance", exact: true }).click();
  await expect(page.locator(".review .total")).toBeVisible();
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  await page.getByText("Back", { exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Balance looks correct");
});
test("Back preserves a note and an agreed adjustment appears only after confirmation", async ({
  page,
}) => {
  const button = (name: string) => page.getByRole("button", { name });
  await page.goto("/");
  await button("Kasol trip").click();
  await button("Review balance across expenses").click();
  await page.getByLabel(/Something else/).check();
  await button("Continue").click();
  const note = page.getByLabel("What happened");
  await note.fill("I skipped dinner D1");
  await page.getByText("Review an agreed reduction").click();
  await page.getByLabel("Affected balance").selectOption("D1");
  await page.getByLabel("Reason").selectOption("Agreed exclusion");
  const reduction = page.getByLabel("Proposed reduction");
  await reduction.fill("200");
  await button("Back").click();
  await button("Continue").click();
  await expect(note).toHaveValue("I skipped dinner D1");
  await expect(reduction).toHaveValue("200");
  await expect(page.getByLabel(/I agree to send/)).not.toBeChecked();
  await button("View balance").click();
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  await button("Back").click();
  await page.getByLabel(/Was this item/).selectOption("yes");
  await page.getByLabel(/Everyone affected/).check();
  await page.getByLabel(/This reduction/).check();
  await button("Apply agreed correction").click();
  await button("View balance").click();
  await expect(page.locator(".review > dl")).toContainText(
    "Agreed adjustments₹200",
  );
  await expect(page.locator(".review .total")).toHaveText("₹6,800");
});
