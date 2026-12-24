import { test, expect } from "@playwright/test";
for (const width of [1440, 768, 375, 320])
  test("layout " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Job Seeker" }).click();
    await expect(page.locator("h1")).toContainText("next role");
    await page.screenshot({
      path:
        (process.env.PRACTICA_EVIDENCE || "test-results/") +
        "screens/home" +
        width +
        ".png",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.keyboard.press("Control+k");
    await page
      .getByPlaceholder("Search subjects, roles and your workspace")
      .fill("Data Analyst");
    await expect(
      page.getByText("Data Analyst", { exact: true }).first(),
    ).toBeVisible();
  });
test("registration to interview, report and task", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Practice Tester");
  await page.getByLabel("Email").fill("tester" + Date.now() + "@example.org");
  await page.getByLabel("Password", { exact: true }).fill("Temporary test 123");
  await page.getByLabel("Confirm password").fill("Temporary test 123");
  await page.getByLabel("Background").fill("Student");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Welcome, Practice Tester")).toBeVisible();
  await page.goto("/practice");
  await page.getByLabel("Questions", { exact: true }).fill("1");
  await page.getByText("Begin session").click();
  await page
    .locator("textarea")
    .fill("Compare two plans because writes take time.");
  await page.getByText("Draft saved").waitFor();
  await page.reload();
  await expect(page.locator("textarea")).toHaveValue(/Compare/);
  await page.getByText("Submit answer").click();
  await expect(page.getByText(/1 attempted/)).toBeVisible();
  await page.goto("/tasks");
  await page.getByText("query profiling", { exact: true }).click();
  await page.getByText("Start task").click();
  await page.locator("textarea").fill("Check latency and throughput.");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Submit solution").click();
  await expect(page).toHaveURL(/submissions/);
  await page.goto("/tasks");
  await page.getByText("Peak traffic", { exact: true }).click();
  await page.getByText("Start task").click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 15000,
  });
  await page.goto("/mock");
  await page.getByText("Start timed test").click();
  await page.locator(".room .btn").first().click();
  await page.getByText("Submit answer").click();
  await expect(page.getByText(/Question 2/)).toBeVisible();
});
