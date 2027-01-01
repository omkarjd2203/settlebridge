import { test, expect } from "@playwright/test";
test("sample, manual review and fresh entry", async ({ page: p }, info) => {
  await p.goto("/");
  const click = (name: string) => p.getByRole("button", { name }).click();
  const fits = async () =>
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  await p.locator("h1").waitFor();
  await p.evaluate(() => document.fonts.ready);
  await fits();
  await p.screenshot({
    path: "test-results/" + info.project.name + ".png",
    fullPage: true,
  });
  await expect(p.getByText(/No live AI run/)).toBeVisible();
  await p.keyboard.press("Tab");
  await expect(
    p.getByRole("link", { name: "Research and AI evidence" }),
  ).toBeFocused();
  await p.keyboard.press("Tab");
  await expect(p.getByRole("button", { name: /Kasol trip/ })).toBeFocused();
  await p.getByRole("button", { name: "Kasol trip" }).click();
  await p
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await p.getByRole("radio", { name: /Something else/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();
  await expect(
    p.getByRole("button", { name: "Check with basic rules" }),
  ).toHaveCount(0);
  await click("Review a payment");
  await p.getByLabel("Who did you pay?").selectOption("Friend A");
  await p.getByLabel("How much did you pay?").fill("2800");
  await p.getByLabel("Identify").fill("Monday transfer");
  await p.getByLabel(/Accommodation.*still owed/).fill("2800");
  await click("Apply to preview");
  await expect(p.getByText(/Check that the payment/)).toBeVisible();
  await p.getByLabel(/friend receive/).selectOption("yes");
  await p.getByLabel(/Has this payment/).selectOption("yes");
  await p.getByLabel(/I confirm/).check();
  await click("Apply to preview");
  await expect(p.locator(".review .total")).toHaveText("₹4,200");
  await expect(p.locator(".review")).toContainText("₹1,700");
  await p.getByRole("button", { name: "Back" }).click();
  await click("Review a payment");
  await p.getByLabel("Who did you pay?").selectOption("Friend B");
  await p.getByLabel("How much did you pay?").fill("500");
  await click("Leave unresolved");
  await expect(p.locator(".review")).toContainText(
    "Meera · ₹500 · Unconfirmed",
  );
  await expect(p.locator(".review .total")).toHaveText("₹4,200");
  await fits();
  p.on("dialog", (d) => d.accept());
  await click("Return to expenses");
  await click("Edit Accommodation");
  await p.getByLabel("Amount still owed").fill("5000");
  await click("Save balance");
  await expect(p.locator(".review .total")).toHaveText("₹7,500");
  await click("Reset");
  await p.getByRole("button", { name: "Review my own trip" }).click();
  await p.getByLabel("Trip name").fill("Weekend");
  await click("Review a balance");
  await p.getByLabel("Expense", { exact: true }).fill("Taxi");
  await p.getByLabel("Amount still owed").fill("123.45");
  await p.getByLabel("Is this share").selectOption("Agreed and current");
  await click("Save balance");
  await p.getByRole("button", { name: /^View .* with / }).click();
  await p.getByRole("button", { name: "Review balance" }).click();
  await p.getByRole("radio", { name: /Yes, the amount/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();
  await expect(p.getByText(/existing payment flow/)).toBeVisible();
  await fits();
});
