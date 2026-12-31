import { test, expect } from "@playwright/test";
test("offline fallback, two rounds, manual correction, undo and role", async ({
  page: p,
}) => {
  await p.goto("/?evaluator=1");
  await p.getByRole("button", { name: "Kasol trip" }).click();
  await p
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await p.getByRole("radio", { name: /Something else/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();

  await p
    .getByLabel("What happened")
    .fill("I skipped dinner D1; prior contribution; already paid cash");
  await p.getByLabel(/I agree to send/).check();
  await p.getByRole("button", { name: "Check with basic rules" }).click();
  await expect(p.locator(".ai small")).toHaveText("Basic rules");
  await expect(p.locator(".ai")).toContainText("disabled or missing key");
  await expect(p.locator(".review .total")).toHaveText("₹7,000");
  await p
    .getByRole("button", { name: /Keep open/ })
    .first()
    .click();
  await p.getByLabel(/Question 1 ·/).fill("Unclear");
  await p
    .getByRole("button", { name: "Update analysis" })
    .click({ timeout: 16000 });
  await expect(p.locator(".ai")).toContainText("Unclear");
  await p.getByLabel(/Question 3 ·/).fill("Unknown");
  await p
    .getByRole("button", { name: "Update analysis" })
    .click({ timeout: 16000 });
  await expect(p.locator(".ai")).toContainText("Unclear");
  await expect(p.locator(".ai")).toContainText("Question 3 ·");
  await p.locator(".ai .evaluator").click();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await p.keyboard.press("Escape");
  await p.getByLabel("Review manually").check();
  await p.getByText("Review an agreed reduction").click();
  await p.getByLabel("Affected balance").selectOption("D1");
  await p.getByLabel("Reason").selectOption("Agreed exclusion");
  await p.getByLabel("Proposed reduction").fill("200");
  await p.getByLabel(/Was this item/).selectOption("yes");
  await p.getByLabel(/Everyone affected/).check();
  await p.getByLabel(/This reduction/).check();
  await p.getByText("Apply agreed correction").click();
  await expect(p.locator(".review .total")).toHaveText("₹6,800");
  await expect(p.locator(".ai small")).toHaveText("Review without AI");
  await expect(p.locator(".review")).toContainText("Unconfirmed");
  await p.getByText("Undo reduction").click();
  await expect(p.locator(".review .total")).toHaveText("₹7,000");
  await p.getByRole("button", { name: "Back" }).click();
  await p.getByRole("button", { name: "Back" }).click();
  await p.getByRole("button", { name: "Money owed to me" }).click();
  await p.getByRole("button", { name: "Add recorded balance" }).click();
  await p.getByLabel("Expense", { exact: true }).fill("Dinner");
  await p.getByLabel("Amount still owed").fill("400");
  await p.getByRole("button", { name: "Save balance" }).click();
  await p.getByRole("button", { name: /^View .* with / }).click();
  await p.getByRole("button", { name: "Review balance" }).click();

  await p.getByRole("radio", { name: /already received/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();

  await expect(p.locator(".active-session").getByLabel(/Did you receive/)).toHaveValue("Unknown");
});
test("ignore late response after note edit", async ({ page: p }) => {
  let finish!: () => void;
  const hold = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await p.route("**/api/analyze", async (r) => {
    await hold;
    await r.fulfill({
      json: {
        mode: "deterministic_fallback",
        version: "2.0",
        blockers: [],
        reason: "disabled_or_missing_key",
        model: null,
        analysis: {
          version: "2.0",
          status: "abstain",
          facts: [],
          questions: [],
          candidates: [],
        },
      },
    });
  });
  await p.goto("/");
  await p.getByRole("button", { name: "Kasol trip" }).click();
  await p
    .getByRole("button", { name: "Review balance across expenses" })
    .click();

  await p.getByRole("radio", { name: /Something else/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();

  await p.getByLabel("What happened").fill("I paid Friend A for hotel");
  await p.getByLabel(/I agree to send/).check();
  const req = p.waitForRequest("**/api/analyze");
  await p.getByRole("button", { name: "Check with basic rules" }).click();
  await req;
  await p.getByLabel("What happened").fill("New note");
  const done = p.waitForResponse("**/api/analyze");
  finish();
  await done;
  await p.waitForLoadState("networkidle");
  await expect(p.locator(".ai small")).toHaveCount(0);
  await expect(p.locator(".finding")).toHaveCount(0);
  await expect(p.getByLabel(/I agree to send/)).not.toBeChecked();
});
test("Pondicherry clean bypass and funds do not request AI", async ({
  page: p,
}) => {
  let calls = 0;
  p.on("request", (r) => {
    if (r.url().endsWith("/api/analyze")) calls++;
  });
  await p.goto("/");
  await p.getByRole("button", { name: "Review my own trip" }).click();
  await p.getByLabel("Trip name").fill("Weekend");
  await p.getByText("Review a balance").click();
  await p.getByLabel("Expense", { exact: true }).fill("Pondicherry");
  await p.getByLabel("Amount still owed").fill("4500");
  await p.getByLabel("Is this share").selectOption("Agreed and current");
  await p.getByText("Save balance").click();
  await p.getByRole("button", { name: /^View .* with / }).click();
  await p.getByRole("button", { name: "Review balance" }).click();

  await p.getByRole("radio", { name: /Yes, the amount/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();
  await expect(p.locator(".ai small")).toHaveText("AI NOT NEEDED");
  await p.getByRole("button", { name: "Back" }).click();
  await p.getByRole("button", { name: "Back" }).click();
  await p.getByRole("button", { name: "Back" }).click();
  p.once("dialog", (d) => d.accept());
  await p.getByRole("button", { name: "Edit Pondicherry" }).click();

  await p.getByLabel("Is this share").selectOption("Funds unavailable");
  await p.getByText("Save balance").click();
  await p.getByRole("button", { name: /^View .* with / }).click();
  await p.getByRole("button", { name: "Review balance" }).click();

  await p.getByRole("radio", { name: /Yes, the amount/ }).check();
  await p.getByRole("button", { name: "Continue" }).click();
  await expect(p.locator(".ai")).toContainText("Take the time");
  await expect(p.locator(".review .total")).toHaveText("₹4,500");
  expect(calls).toBe(0);
});
