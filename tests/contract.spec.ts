import { test, expect } from "@playwright/test";
import { check, blockers, output, inclusionChanges } from "../lib/ai";
import { snapshot } from "../lib/ledger";
import captured from "../docs/V2_GROQ_1.json";

test("mocked correction is visible and leaves the recorded balance untouched", async ({
  page,
}) => {
  const input = snapshot.parse(captured.input);
  const before = output.parse(captured.structuredOutput);
  Object.assign(before.candidates[0], {
    id: "P1",
    amountText: "₹2,800",
    included: "reported excluded",
  });
  const analysis = check(before, input);
  await page.route("**/api/analyze", async (route) => {
    expect(route.request().postDataJSON()).toEqual(input);
    await route.fulfill({
      headers: { "X-Offline-Replay": "true" },
      json: {
        mode: "live_ai",
        model: captured.model,
        version: "2.0",
        reason: "validated_with_corrections",
        analysis,
        blockers: blockers(analysis),
        inclusionCorrections: inclusionChanges(before, analysis),
      },
    });
  });
  await page.goto("/?evaluator=1");
  await page.getByRole("button", { name: "Kasol trip" }).click();

  for (const name of ["Transport", "Dinner"]) {
    await page.getByRole("button", { name: "Edit " + name }).click();
    await page.getByRole("button", { name: "Remove balance" }).click();
  }

  await page.getByRole("button", { name: /^View .* with / }).click();
  await page.getByRole("button", { name: "Review balance" }).click();
  await page.getByRole("radio", { name: /Something else/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("What happened").fill(input.note);
  await page.getByLabel(/I agree to send/).check();
  await page.getByRole("button", { name: "Check with basic rules" }).click();
  await expect(page.locator(".ai small")).toContainText("OFFLINE REPLAY");
  await expect(page.locator(".ai small")).toContainText("CORRECTED");
  await expect(
    page.getByText(/We can’t tell if this was counted/),
  ).toBeVisible();
  await page.locator(".ai .evaluator").click();
  await expect(page.locator(".ai pre")).toContainText("inclusionCorrections");
  await page.keyboard.press("Escape");
  await expect(page.locator(".review .total")).toHaveText("₹4,500");
  await expect(page.locator(".finding")).not.toHaveCount(0);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Change trip" }).click();
  await page.getByRole("button", { name: "Goa trip" }).click();
  await page.getByRole("button", { name: "View Hotel" }).click();
  await page.getByRole("button", { name: "Review balance" }).click();
  await page.getByLabel("Something else").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".finding")).toHaveCount(0);
  await expect(page.locator(".ai pre")).not.toContainText(
    "inclusionCorrections",
  );
  await expect(page.getByLabel("What happened")).toHaveValue("");
  await expect(page.locator(".review .total")).toHaveText("₹4,400");
});
