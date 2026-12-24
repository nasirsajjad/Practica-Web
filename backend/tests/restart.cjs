const { MongoMemoryServer } = require("mongodb-memory-server-core");
const { fork } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
if (process.send) {
  const { server, connect, close } = require("../dist/app");
  connect().then(() =>
    server.listen(0, "127.0.0.1", () => process.send(server.address().port)),
  );
  process.on("message", async () => {
    server.close();
    await close();
    process.disconnect();
  });
} else
  test("profile and note survive full backend process restart", async () => {
    const m = await MongoMemoryServer.create({ binary: { version: "8.0.12" } });
    const env = {
      ...process.env,
      MONGODB_URI: m.getUri("restart_test"),
      NODE_ENV: "test",
      JWT_SECRET: randomUUID(),
      APP_ORIGIN: "http://localhost:3000",
      SMTP_URL: "",
    };
    let child,
      base,
      cookie = "";
    async function launch() {
      child = fork(__filename, [], { env });
      const [port] = await once(child, "message", {
        signal: AbortSignal.timeout(60000),
      });
      base = "http://127.0.0.1:" + port + "/api/";
    }
    async function stop() {
      if (child?.connected) {
        const exit = once(child, "exit");
        child.send("shutdown");
        await exit;
      }
    }
    async function api(url, b) {
      const r = await fetch(base + url, {
        method: b ? "POST" : "GET",
        headers: {
          Origin: env.APP_ORIGIN,
          "Content-Type": "application/json",
          Cookie: cookie,
        },
        body: b ? JSON.stringify(b) : undefined,
      });
      assert.equal(r.status, 200);
      if (r.headers.has("set-cookie"))
        cookie = r.headers
          .getSetCookie()
          .map((x) => x.split(";")[0])
          .join("; ");
      return r.json();
    }
    try {
      await launch();
      const user = {
        email: "restart@example.invalid",
        name: "QA",
        password: randomUUID(),
        level: "Senior",
        field: "Computer Science",
        background: "Student",
      };
      await api("register", user);
      await api("profile", { ...user, name: "Persistent" });
      const note = await api("records", { kind: "notes", title: "Reopen me" });
      await stop();
      await launch();
      assert.equal((await api("me")).name, "Persistent");
      assert.equal((await api("records/" + note._id)).title, "Reopen me");
    } finally {
      await stop();
      await m.stop();
    }
  });
