import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("Keyboard payment review, selected zero balance, export, undo and reset", async ({
  page,
}) => {
  await page.goto("/?evaluator=1");
  await page.getByRole("button", { name: "Review my own trip" }).click();
  await page.getByLabel("Trip name").fill("Weekend");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const button = (name: string) => page.getByRole("button", { name });
  const task = button("Check a past payment");
  await expect(task).toBeFocused();
  expect(await task.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe(
    "solid",
  );
  await page.keyboard.press("Enter");
  await page.getByLabel("Expense", { exact: true }).fill("Train");
  await page.getByLabel("Amount still owed").fill("200.25");
  await button("Save balance").click();
  await page.getByRole("button", { name: /^View .* with / }).click();
  await page.getByRole("button", { name: "Review balance" }).click();

  await page.getByRole("radio", { name: /Something else/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Continue without AI").check();
  await button("Review a payment").click();
  await page.getByLabel("How much did you pay?").fill("200.25");
  await page.getByLabel("Identify").fill("Saturday cash");
  await page.getByLabel(/Train.*still owed/).fill("200.25");
  for (const select of [/friend receive/, /Has this payment/]) {
    const field = page.getByLabel(select);
    await expect(field).toHaveValue("Unknown");
    await field.selectOption("yes");
  }
  await expect(page.getByLabel(/I confirm/)).not.toBeChecked();
  await page.getByLabel(/I confirm/).check();
  await button("Apply to preview").click();
  const total = page.locator(".review .total");
  await expect(total).toHaveText("₹0");
  await expect(page.locator(".review")).toContainText(
    "does not establish whole-group settlement",
  );
  await page.locator(".review .evaluator").click();
  const pending = page.waitForEvent("download");
  await button("Download summary (JSON)").click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("settlebridge.json");
  expect(JSON.parse(await readFile(await file.path(), "utf8"))).toMatchObject({
    total: 0,
    lines: [{ recorded: 20025, adjustment: 20025, remaining: 0 }],
  });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Back" }).click();
  await button("Undo confirmation").click();
  await expect(total).toHaveText("₹200.25");
  page.once("dialog", (d) => d.accept());
  await button("Reset").click();
  await page.getByRole("button", { name: "Review my own trip" }).click();
  await expect(task).toBeVisible();
});
