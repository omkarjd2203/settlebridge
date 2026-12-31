import { test, expect } from "@playwright/test";
import { approvedReviewCase, reviewCases } from "../app/reviewCases";
import { snapshot } from "../lib/ledger";

for (const c of reviewCases)
  test("expense screen submits frozen " + c.id, async ({ page }, info) => {
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name }).first();
    await button(c.trip + " trip").click();
    if (c.scope === "Across expenses")
      await button("Review balance across expenses").click();
    else {
      await button("View " + c.scope).click();
      await button("Review balance").click();
    }
    await page.getByRole("radio", { name: /Something else/ }).check();
    await button("Continue").click();
    await page.getByLabel("What happened").fill(c.display);
    await page.getByLabel(/I agree to send/).check();
    const request = page.waitForRequest("**/api/analyze");
    await button("Check with basic rules").click();
    const req = await request;
    expect(approvedReviewCase(snapshot.parse(req.postDataJSON()))?.id).toBe(
      c.id,
    );
    expect(req.headers()["x-settlebridge-review"]).toBeUndefined();
    await expect(page.locator(".ai small")).toContainText("Basic rules");
    await expect(page.getByText("Nothing applied.")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Evaluator view" }),
    ).toHaveCount(0);
    if (process.env.CAPTURE_AUDIT && c.id === "paraphrase")
      await page
        .locator(".ai")
        .screenshot({ path: "docs/evidence/" + info.project.name + ".png" });
  });

for (const choice of [
  "My share doesn't look right",
  "I'm not sure what is included",
]) {
  test("review without applying changes: " + choice, async ({ page }) => {
    await page.goto("/");
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: /\bKasol trip\b/ }).click();
    await click("View Accommodation with Aarav");
    await click("Review balance");
    await page.getByRole("radio", { name: choice }).check();
    await click("Continue");
    if (choice.startsWith("My")) {
      await expect(page.getByLabel("What should be corrected?")).toHaveValue(
        "",
      );
      await click("Help me check this");
    } else
      await expect(
        page.getByText("Which payment or charge might already be counted?"),
      ).toBeVisible();
    await expect(page.getByLabel("What happened")).toHaveValue("");
    await click("View balance");
    await expect(page.locator(".selected")).toContainText(
      "Provisional balance ₹4,500",
    );
    await expect(page.locator(".review .total")).toHaveText("₹7,000");
  });
}
