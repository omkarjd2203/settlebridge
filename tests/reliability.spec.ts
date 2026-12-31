import { test, expect } from "@playwright/test";
test("identical questions keep separate obligation labels and answer history", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Kasol trip" }).click();
  await page
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await page.getByRole("radio", { name: /Something else/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page
    .getByLabel("What happened")
    .fill("I paid Friend A for H1; I paid Friend B for T1");
  await page.getByLabel(/I agree to send/).check();
  await page.getByRole("button", { name: "Check with basic rules" }).click();
  await page
    .getByLabel(/Question 1 · Accommodation · Did the recipient/)
    .fill("Unknown");
  await page
    .getByLabel(/Question 2 · Transport · Did the recipient/)
    .fill("Yes");
  const sent = page.waitForRequest("**/api/analyze");
  await page
    .getByRole("button", { name: "Update analysis" })
    .click({ timeout: 16000 });
  expect(
    (await sent)
      .postDataJSON()
      .answers.map((a: { targets: string[]; answer: string }) => [
        a.targets,
        a.answer,
      ]),
  ).toEqual([
    [["H1"], "Unknown"],
    [["T1"], "Yes"],
  ]);
  await expect(page.locator(".ai")).toContainText(
    "Question 2 · Transport · Did the recipient confirm receiving this payment? Yes",
  );
  await expect(page.getByLabel(/Did the recipient confirm/)).toHaveCount(0);
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("third-party transfer remains open with no change in the provisional total", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Kasol trip" }).click();
  await page
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await page.getByRole("radio", { name: /Something else/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page
    .getByLabel("What happened")
    .fill("My brother sent Friend A ₹2,800 for H1.");
  await page.getByLabel(/I agree to send/).check();
  await page.getByRole("button", { name: "Check with basic rules" }).click();
  await expect(page.getByLabel(/Whose obligation/)).toBeVisible();
  await expect(page.locator(".review .total")).toHaveText("₹7,000");
  await expect(page.locator(".ai")).not.toContainText("ready for review");
});
