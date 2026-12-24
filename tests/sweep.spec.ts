import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("isolated route matrix and evidence", async ({ page, baseURL }) => {
  test.skip(!process.env.QA_PASS, "Requires isolated QA fixtures");
  const root = process.env.PRACTICA_EVIDENCE || "test-results/",
    errors: string[] = [],
    matrix: any[] = [],
    bad: string[] = [];
  const evidence = () =>
    fs.writeFileSync(
      root + "matrix.json",
      JSON.stringify({ errors, matrix, bad }, null, 2),
    );
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 160));
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && ![401, 304].includes(r.status()))
      errors.push(r.status() + " " + new URL(r.url()).pathname);
  });
  page.on("requestfailed", (r) => {
    if (!r.failure()?.errorText.includes("ABORTED"))
      errors.push(new URL(r.url()).pathname);
  });
  const api = async (path: string, data?: any) => {
    const r = await page.request.fetch("/api/" + path, {
      method: data ? "POST" : "GET",
      headers: { Origin: baseURL! },
      data,
    });
    expect(r.ok(), path + " " + r.status()).toBeTruthy();
    return r.json();
  };
  const shot = async (name: string) =>
    page.screenshot({
      path: root + "screens/" + name + ".png",
      animations: "disabled",
    });
  const widths = [320, 375, 390, 430, 768, 1024, 1366, 1920, 1440];
  async function inspect(path: string, name: string) {
    await page.setViewportSize({ width: 1440, height: 930 });
    await page.goto(path, { waitUntil: "load" });
    await page
      .locator("main section, main form, main .hero")
      .first()
      .waitFor({ timeout: 10000 });
    if (name === "coding")
      await page.locator(".monaco-editor").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 600 ? 860 : 930 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(true)),
            ),
          ),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      if (overflow > 1)
        bad.push(
          name +
            " " +
            width +
            " +" +
            overflow +
            " " +
            (await page.evaluate(() =>
              Array.from(document.querySelectorAll("body *"))
                .filter((n) => n.getBoundingClientRect().right > innerWidth + 1)
                .slice(0, 3)
                .map((n) => n.tagName + ":" + n.getAttribute("class"))
                .join(","),
            )),
        );
      if (
        width === 375 &&
        ["home", "practice", "dashboard", "interview"].includes(name)
      )
        await shot(name + "-mobile");
    }
    await shot(name);
    matrix.push({
      name,
      widths,
      dom: await page.evaluate(() =>
        Math.round(
          (
            performance.getEntriesByType(
              "navigation",
            )[0] as PerformanceNavigationTiming
          ).domContentLoadedEventEnd,
        ),
      ),
    });
    evidence();
  }
  try {
    await inspect("/register", "authentication");
    await inspect("/dashboard", "protected");
    await inspect("/login", "login");
    await inspect("/forgot", "forgot");
    await inspect("/reset", "reset");
    await inspect("/verify", "verify");
    const credentials = {
      password: process.env.QA_PASS,
      email: "sweep@example.invalid",
    };
    await api("register", {
      ...credentials,
      name: "Samira Khan",
      background: "Student",
      field: "Computer Science",
      level: "Junior",
    });
    const setup = {
      field: "Computer Science",
      subject: "Operating Systems",
      examiner: "Strict",
      level: "Final year",
      count: 3,
      minutes: 25,
    };
    const r = await api("interviews", setup);
    for (const [index, text] of [
      "I would log the lock order because a circular wait prevents progress.",
      "Use the same resource order across both workers.",
      "",
    ].entries())
      await api("action/" + r._id, { action: "answer", index, text });
    for (const [kind, title] of [
      ["notes", "Lock ordering"],
      ["plans", "Review CPU scheduling"],
      ["bookmarks", "Explain circular wait"],
      ["configurations", "Operating Systems"],
    ])
      await api("records", {
        kind,
        title,
        settings: setup,
        due: new Date().toISOString().slice(0, 10),
      });
    const library = await api("catalog"),
      task = library.find((x: any) => x.title === "query profiling"),
      code = library.find((x: any) => x.title === "Peak traffic");
    const session = await api("interviews", setup),
      mock = await api("mock", {}),
      coding = await api("tasks", { task: code._id }),
      practical = await api("tasks", { task: task._id });
    await inspect("/", "home");
    await page.locator("nav button").first().click();
    await page.locator(".pop").waitFor();
    await shot("navigation");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await page.locator(".pop input").fill("Operating Systems");
    await shot("search");
    for (const name of [
      "dashboard",
      "catalog",
      "practice",
      "tasks",
      "daily",
      "flashcards",
      "mock",
      "plans",
      "focus",
      "notes",
      "bookmarks",
      "configurations",
      "progress",
      "history",
      "submissions",
      "settings",
      "documents",
    ])
      await inspect("/" + name, name);
    await page
      .locator("input[type=file]")
      .setInputFiles("tests/fixtures/sample.txt");
    await page
      .getByText("sample.txt", { exact: true })
      .first()
      .click({ timeout: 12000 });
    await expect(
      page.getByText("PROJECT DESIGN REVIEW", { exact: true }),
    ).toBeVisible();
    await shot("document-preview");
    await inspect("/interview/" + session._id, "interview");
    await inspect("/interview/" + mock._id, "mock-room");
    await inspect("/tasks/" + task._id, "brief");
    await inspect("/workspace/" + practical._id, "practical");
    await inspect("/workspace/" + coding._id, "coding");
    await inspect("/report/" + r._id, "report");
    await api("logout", {});
    await api("login", {
      email: "admin@example.invalid",
      password: process.env.QA_PASS,
    });
    for (const name of [
      "analytics",
      "users",
      "questions",
      "fields",
      "roles",
      "subjects",
      "tasks",
      "cards",
      "mock",
      "imports",
      "sources",
      "logs",
    ])
      await inspect("/admin/" + name, "admin-" + name);
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    evidence();
  }
});
