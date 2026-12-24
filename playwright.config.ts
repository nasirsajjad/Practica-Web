import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://localhost:3000",
    channel: process.env.CI ? undefined : "msedge",
  },
  webServer: [
    {
      command: "node backend/dist/server.js --test-db",
      url: "http://127.0.0.1:5000/api/catalog",
      timeout: 120000,
    },
    {
      command: "npx next start frontend",
      url: "http://localhost:3000",
      timeout: 90000,
    },
  ],
});
