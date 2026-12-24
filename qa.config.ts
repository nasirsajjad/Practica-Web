import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
process.env.QA_PASS ||= randomUUID();
export default defineConfig({
  testDir: "tests",
  testMatch: ["**/*.spec.ts"],
  workers: 1,
  timeout: 270000,
  outputDir: (process.env.PRACTICA_EVIDENCE || "test-results/") + "results",
  use: {
    baseURL: "http://localhost:3201",
    channel: "msedge",
    reducedMotion: "reduce",
  },
  webServer: [
    {
      command: "node tests/qa-server.cjs",
      url: "http://127.0.0.1:5201/api/catalog",
      timeout: 120000,
    },
    {
      command: "npx next start .qa-web -p 3201",
      env: { API_URL: "http://127.0.0.1:5201" },
      url: "http://localhost:3201",
      timeout: 120000,
    },
  ],
});
