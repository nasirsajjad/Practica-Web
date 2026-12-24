// Keep the production instance and the disposable QA frontend independent.
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
require("../assets.cjs");
for (const name of [
  "src",
  "public",
  "tsconfig.json",
  "postcss.config.mjs",
  "next.config.mjs",
]) {
  fs.cpSync("frontend/" + name, ".qa-web/" + name, { recursive: true });
}
execFileSync(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "build", ".qa-web", "--webpack"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      API_URL: "http://127.0.0.1:5201",
      NEXT_PUBLIC_SOCKET_URL: "http://localhost:5201",
    },
  },
);
