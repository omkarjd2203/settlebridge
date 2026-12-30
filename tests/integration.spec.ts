import { test, expect, type Page } from "@playwright/test";
function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
async function next(page: Page, name: RegExp) {
  await page.getByRole("radio", { name }).check();
  await button(page, "Continue").click();
}
async function hotel(page: Page) {
  await page.getByRole("button", { name: /Pondicherry trip/ }).click();
  await page.getByRole("button", { name: /View Hotel/ }).click();
  await button(page, "Review balance").click();
}
async function lunch(page: Page) {
  await hotel(page);
  await next(page, /didn't participate/);
  await page.getByLabel("What should be excluded").fill("Lunch");
  await page.getByLabel("Proposed reduction").fill("2000");
}
async function readable(page: Page) {
  const metrics = await page.evaluate(() => {
    const visible = (selector: string) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
        (x) => x.getClientRects().length,
      );
    const sizes = (q: string) =>
      visible(q).map((x) => parseFloat(getComputedStyle(x).fontSize));
    return {
      fits: document.documentElement.scrollWidth <= innerWidth,
      head: sizes("h1")[0],
      inputs: sizes(
        "input:not([type=radio]):not([type=checkbox]),select,textarea",
      ),
      actions: visible("button,summary,.check,.choices label").map(
        (x) => x.getBoundingClientRect().height,
      ),
    };
  });
  expect(metrics.fits).toBe(true);
  expect(metrics.head).toBeGreaterThanOrEqual(24);
  expect(metrics.head).toBeLessThanOrEqual(28);
  expect(metrics.inputs.every((n) => n >= 16)).toBe(true);
  expect(Math.min(...metrics.actions)).toBeGreaterThanOrEqual(48);
  await expect(page.locator("body")).not.toContainText("Manual review only");
  expect(await page.locator("body").innerText()).not.toMatch(
    /\b(?:H1|F1|P1|D1|T1|2\.0)\b/,
  );
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});
test("Tracker hands the original expense to SettleBridge and returns to it", async ({
  page,
}) => {
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/analyze")) calls++;
  });
  await readable(page);
  await expect(page.getByText("Simulation", { exact: true })).toBeVisible();
  await hotel(page);
  await expect(page.locator(".context")).toContainText("Hotel · Aarav");
  await expect(page.locator(".context")).toContainText("Agreed and current");
  await expect(page.locator(".context")).toContainText("₹4,500");
  await readable(page);
  await next(page, /amount is correct/);
  await button(page, "View balance").click();
  await expect(page.locator("h1")).toHaveText("Current balance");
  await button(page, "Return to expense").click();
  await expect(page.locator("h1")).toHaveText("Hotel");
  await expect(page.locator(".detail")).toContainText(
    "Outside this simulation",
  );
  await expect(page.locator(".detail")).toContainText("₹4,500");
  expect(calls).toBe(0);
});
test("Explicitly included and agreed lunch changes the preview, never the original", async ({
  page,
}) => {
  await lunch(page);
  await readable(page);
  const scope = page.getByLabel("Was lunch included in this expense?");
  await expect(scope).toHaveValue("");
  await scope.selectOption("yes");
  const agree = page.getByLabel(/Everyone affected/);
  const excluded = page.getByLabel(/This reduction/);
  await expect(agree).not.toBeChecked();
  await expect(excluded).not.toBeChecked();
  await agree.check();
  await excluded.check();
  await page.getByLabel("Proposed reduction").fill("2001");
  await expect(agree).not.toBeChecked();
  await expect(excluded).not.toBeChecked();
  await page.getByLabel("Proposed reduction").fill("2000");
  await agree.check();
  await excluded.check();
  await button(page, "Apply agreed correction").click();
  await expect(page.locator("h1")).toHaveText("Your updated balance");
  await expect(page.locator(".review .total")).toHaveText("₹2,500");
  await expect(page.locator(".selected")).toContainText(
    "Agreed adjustment ₹2,000",
  );
  await readable(page);
  await button(page, "Return to expense").click();
  await expect(page.locator(".detail .total")).toHaveText("₹4,500");
  await expect(page.locator(".detail")).toContainText("₹2,500 remaining");
});
for (const value of ["no", "unknown", "yes"]) {
  test(
    "Without full confirmation lunch stays unresolved for scope " + value,
    async ({ page }) => {
      await lunch(page);
      await page.getByLabel(/Was lunch/).selectOption(value);
      if (value === "yes") {
        await page.getByLabel(/Everyone affected/).check();
        await button(page, "Apply agreed correction").click();
        await expect(page.getByLabel(/This reduction/)).not.toBeChecked();
      } else
        await expect(button(page, "Apply agreed correction")).toBeDisabled();
      await button(page, "View balance").click();
      await expect(page.locator("h1")).toHaveText("Current balance");
      await expect(page.locator(".review .total")).toHaveText("₹4,500");
      await expect(page.locator(".why")).toContainText(
        value === "no"
          ? "another expense"
          : value === "unknown"
            ? "original bill"
            : "confirmation",
      );
    },
  );
}
test("A lunch note can be clarified locally but never overrides a trip mismatch", async ({
  page,
}) => {
  await hotel(page);
  await next(page, /Something else/);
  const note = page.getByLabel("What happened");
  await note.fill("I skipped lunch worth 2000");
  await expect(page.getByLabel(/Was lunch/)).toBeVisible();
  await expect(page.getByLabel("Proposed reduction")).toHaveValue("");
  await note.fill("I skipped lunch in Goa with Friend B");
  await expect(page.getByLabel(/Was lunch/)).toBeHidden();
  await expect(page.locator(".ai [role=alert]")).toBeVisible();
  await button(page, "View balance").click();
  await expect(page.locator(".review .total")).toHaveText("₹4,500");
});
test("Evidence and export are separate from the consumer journey", async ({
  page,
}) => {
  await page.goto("/?evaluator=1");
  await hotel(page);
  await next(page, /not sure/);
  await page.getByLabel("What happened").fill("I paid Friend A for the hotel");
  await page.getByLabel(/I agree to send/).check();
  await button(page, "Help me check this").click();
  await expect(page.locator(".ai small")).toHaveText("Local check · no live AI");
  await expect(page.locator(".ai pre")).toBeHidden();
  await readable(page);
  await button(page, "Evaluator view").click();
  const modal = page.getByRole("dialog");
  await expect(modal).toContainText("H1");
  await expect(modal).toContainText("F1");
  await expect(modal).toContainText("validation");
  await button(page, "Close").click();
  await button(page, "View balance").click();
  await expect(page.getByText("Download summary (JSON)")).toBeHidden();
  await button(page, "Evaluator view").click();
  await expect(modal.getByText("Download summary (JSON)")).toBeVisible();
});
