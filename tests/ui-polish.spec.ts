import { expect, test } from "@playwright/test";
test("Keyboard navigation, session limits and optional materials", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("button", { name: "Search", exact: true });
  await search.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".pop input")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeFocused();
  const nav = page.locator("nav button").first();
  await nav.press("Enter");
  await expect(page.locator(".pop a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(nav).toBeFocused();
  for (const [goal, choice] of [
    ["Job Seeker", "Job Interview"],
    ["Presenter", "Project Defense"],
    ["Student", "Academic Viva"],
  ]) {
    await page.getByRole("button", { name: goal, exact: true }).click();
    await expect(page.locator(".session-summary small")).toHaveText(choice);
    await expect(page.locator(".practice-links a")).toHaveCount(6);
  }
  await page.getByText("Start practice", { exact: true }).click();
  await page.getByLabel("Questions", { exact: true }).fill("51");
  await expect(
    page.locator(".session-summary").getByRole("alert"),
  ).toContainText("1 to 50");
  const start = page.getByText("Begin session", { exact: true });
  await expect(start).toBeDisabled();
  await page.getByLabel("Questions", { exact: true }).fill("1");
  await page.getByLabel("Minutes", { exact: true }).fill("7");
  await expect(start).toBeEnabled();
  await expect(page.locator(".session-summary")).toContainText(
    "1 question · 7 min",
  );
  await page.locator(".attachments summary").press("Enter");
  await expect(
    page.getByRole("combobox", { name: "CV", exact: true }),
  ).toBeVisible();
  await page.locator(".attachments summary").press("Enter");
  await expect(
    page.getByRole("combobox", { name: "CV", exact: true }),
  ).toBeHidden();
  if (process.env.PRACTICA_EVIDENCE) {
    await page.locator(".practice-links").screenshot({
      path: process.env.PRACTICA_EVIDENCE + "screens/choices.png",
    });
  }
});
