const { setTimeout: delay } = require("node:timers/promises");
async function waitForAPI() {
  for (let i = 0; i < 1200; i++) {
    try {
      const response = await fetch(
        "http://127.0.0.1:" + (process.env.PORT || 5000) + "/api/catalog",
        { signal: AbortSignal.timeout(4000) },
      );
      await response.body?.cancel();
      if (response.ok) return;
    } catch {}
    await delay(1000);
  }
  throw Error("Practica API startup timed out");
}
waitForAPI();
