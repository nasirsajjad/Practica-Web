import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test.beforeEach(async ({ page, baseURL }) => {
  const r = await page.request.post("/api/register", {
    headers: { Origin: baseURL! },
    data: {
      name: "Ayesha Ali",
      email: randomUUID() + "@example.invalid",
      password: randomUUID(),
      field: "Computer Science",
      level: "Senior",
      background: "Engineer",
    },
  });
  expect(r.ok()).toBe(true);
});
test("linked interview, practical submission and defence", async ({ page }) => {
  await page.goto("/practice");
  await page
    .getByRole("combobox", { name: "Subject", exact: true })
    .selectOption("Operating Systems");
  await page.getByLabel("Questions", { exact: true }).fill("1");
  await page.getByText("Begin session").click();
  await page.getByText("Save question").click();
  await page.getByText("Saved", { exact: true }).waitFor();
  await page.getByText("Open task", { exact: true }).click();
  await page.getByText("Start task", { exact: true }).click();
  await page
    .locator("textarea")
    .fill("Compare read latency and write overhead");
  await page.getByText("Draft saved").waitFor();
  await page.reload();
  await expect(page.locator("textarea")).toHaveValue(/read latency/);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Submit solution").click();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator(".room h3")).toContainText("read latency");
  await page
    .locator("textarea")
    .fill("I compared both plans because throughput matters.");
  await page.getByText("Submit answer").click();
  await expect(page.getByText(/1 attempted/)).toBeVisible();
  await expect(page.locator("pre").first()).toContainText("throughput");
});
test("notes, flashcard, focus and mobile menu", async ({ page }) => {
  await page.goto("/notes");
  await page.getByLabel("Title", { exact: true }).fill("Session reflections");
  await page.getByLabel("Details").fill("Mention a real example");
  await page.getByText("Add notes").click();
  await page.getByText("Edit", { exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Revised notes");
  await page.getByText("Update notes").click();
  await expect(page.locator("article")).toContainText("Revised notes");
  await page.goto("/flashcards");
  await page.locator(".flip").click();
  await page.getByRole("button", { name: /Difficult/ }).click();
  await expect(page.locator("article").first()).toContainText("Pinned");
  await page.goto("/focus");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.setViewportSize({ width: 375, height: 850 });
  await page.getByRole("button", { name: "Menu" }).click();
  await page.locator(".pop").getByText("Workspace", { exact: true }).click();
  await page.locator(".pop").getByText("Dashboard", { exact: true }).click();
  await expect(page.getByText("Welcome, Ayesha Ali")).toBeVisible();
});
test("all four coding language selections and input", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByText("Peak traffic", { exact: true }).click();
  await page.getByText("Start task").click();
  await page.locator(".monaco-editor").first().waitFor();
  for (const language of ["JavaScript", "C++", "Java", "Python"]) {
    await page
      .getByRole("combobox", { name: "Language", exact: true })
      .selectOption(language);
    await expect(
      page.getByRole("combobox", { name: "Language", exact: true }),
    ).toHaveValue(language);
  }
  await page.getByLabel("Standard input").fill("4 -1 8");
  await page.locator(".monaco-editor .view-lines").first().click();
  await page.keyboard.insertText("print(11)");
  await page.getByText("Run code").click();
  await expect(page.locator("main pre").first()).toContainText("Judge0");
});
test("preferences survive reload and populate the builder", async ({
  page,
}) => {
  await page.goto("/settings");
  await page
    .getByRole("combobox", { name: "Language", exact: true })
    .selectOption("Urdu");
  await page
    .getByRole("combobox", { name: "Answer mode", exact: true })
    .selectOption("Voice");
  await page.getByText("Save preferences").click();
  await page.getByText("Saved", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Signed-in devices").click();
  await expect(page.getByText("This browser")).toBeVisible();
  await page.goto("/practice");
  await expect(
    page.getByRole("combobox", { name: "Language", exact: true }),
  ).toHaveValue("Urdu");
  await expect(
    page.getByRole("combobox", { name: "Answer mode", exact: true }),
  ).toHaveValue("Voice");
});
