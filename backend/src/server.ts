import { server, connect, close } from "./app";
import { refreshSources } from "./imports";
import { Users } from "./db";
async function start() {
  if (process.argv.includes("--test-db")) {
    for (const k of [
      "SMTP_URL",
      "GEMINI_KEY",
      "S3_BUCKET",
      "SEARCH_KEY",
      "JUDGE_URL",
    ])
      delete process.env[k];
  }
  await connect(process.argv.includes("--test-db"));
  if (process.argv.includes("--admin")) {
    const user = await Users.findOneAndUpdate(
      { email: process.env.ADMIN_EMAIL || "", verified: true },
      { $set: { role: "admin" } },
    );
    if (!user) throw Error("Set ADMIN_EMAIL to a verified account");
  }
  if (process.argv.includes("--admin") || process.argv.includes("--seed"))
    await close();
  else {
    if (process.env.SEARCH_KEY && process.env.SEARCH_URL)
      setInterval(
        () =>
          refreshSources().catch(() =>
            console.warn("Scheduled import unavailable"),
          ),
        86400000,
      ).unref();
    server.listen(Number(process.env.PORT || 5000), () =>
      console.log("Practica API ready"),
    );
  }
}
start().catch((e) => {
  console.error(e.name, e.code || "Startup failed");
  process.exit(1);
});
