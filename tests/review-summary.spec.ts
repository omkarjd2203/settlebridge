import { expect, test } from "@playwright/test";
test("review summary is a user-initiated read-only handoff", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Goa trip" }).click();
  const a = page.locator(".active-session");
  const click = (name: string) =>
    a.getByRole("button", { name, exact: true }).click();
  await click("View Hotel with Aarav");
  await click("Review balance");
  await a.getByRole("radio", { name: /already paid/ }).check();
  await click("Continue");
  await a.getByLabel("How much did you pay?").fill("1000");
  await a.getByLabel("Identify").fill("Monday UPI");
  await a.getByLabel(/friend receive/).selectOption("yes");
  await a.getByLabel(/Has this payment/).selectOption("yes");
  await a.getByLabel(/I confirm/).check();
  await click("Apply to preview");
  await expect(a.locator(".selected")).toContainText(
    "Provisional balance ₹2,500",
  );
  await a.getByText("Copy a balance summary", { exact: true }).click();
  const payload = await a.getByLabel("Text to copy").inputValue();
  expect(payload).toContain("Provisional remaining: ₹2,500");
  expect(payload).not.toContain("Monday UPI");
  expect(payload).not.toContain("₹3,400");
  expect(payload).not.toContain("Aarav");
  expect(payload).toContain("not a payment receipt");
  await click("Copy summary");
  await expect(
    a.getByText("Copied. Share manually only if you choose."),
  ).toBeVisible();
  // Windows clipboard text uses CRLF. Textareas expose LF on every OS.
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.replaceAll("\r\n", "\n")).toBe(payload);
  await expect(a.locator(".selected")).toContainText(
    "Provisional balance ₹2,500",
  );
});

test("research evidence stays separate and does not pretend to be live or verified user outcomes", async ({
  page,
}) => {
  await page.goto("/reviewer");
  await expect(
    page.getByRole("heading", { name: "Graduation project evidence" }),
  ).toBeVisible();
  await expect(
    page.getByText("Public usability mode: local rules, no live model."),
  ).toBeVisible();
  await expect(
    page.getByText(/original survey workbook checked/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Part 2 KPI tree" }),
  ).toHaveAttribute("href", /kpi$/);
  await expect(
    page.getByText(
      /Genuine post-update human test outcomes: not verified here/,
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Archived synthetic response" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open prototype" }).click();
  await expect(
    page.getByRole("heading", { name: "Shared expense tracker" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Graduation project evidence" }),
  ).toHaveCount(0);
});

test("public replay exposes all six cases without API requests", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/") || r.url().includes("upstash.io"))
      requests.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Research and AI evidence" }).click();
  await page.getByRole("link", { name: /Replay six/ }).click();
  await expect(
    page.getByRole("heading", { name: "Recorded Groq evaluation" }),
  ).toBeVisible();
  await expect(page.locator("input,form")).toHaveCount(0);
  await page.getByText(/System prompt shared/).click();
  await expect(page.getByText(/Extract observations only/)).toBeVisible();
  for (const [i, result] of [
    "Full",
    "Full",
    "Full",
    "Partial",
    "Full",
    "Rules fallback",
  ].entries()) {
    const panel = page.locator("section").nth(i + 1);
    await panel.getByText("Replay case " + (i + 1) + " · " + result).click();
    const data = panel.locator("pre");
    await expect(data.nth(1)).toBeVisible();
    const record = JSON.parse(await data.nth(2).innerText());
    expect(record.before).toEqual(record.after);
    expect(record.unchanged).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(requests).toEqual([]);
  await page.getByRole("link", { name: "Public prototype" }).click();
  await expect(
    page.getByRole("heading", { name: "Shared expense tracker" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Evaluator view" }),
  ).toHaveCount(0);
});
