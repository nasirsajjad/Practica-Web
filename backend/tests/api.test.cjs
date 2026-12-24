process.env.NODE_ENV = "test";
process.env.GEMINI_KEY = "";
const { test, before: beforeAll, after: afterAll } = require("node:test");
const assert = require("node:assert/strict");
const expect = (v) => ({
  toBe: (x) => assert.equal(v, x),
  toBeTruthy: () => assert.ok(v),
  toBeUndefined: () => assert.equal(v, undefined),
  toHaveLength: (n) => assert.equal(v.length, n),
});
const request = require("supertest");
const { app, connect, close } = require("../dist/app");
beforeAll(() => connect(true));
afterAll(() => close());
const a = request.agent(app),
  b = request.agent(app);
const user = {
  name: "Test User",
  email: "test@example.org",
  password: "Example only 112!",
  field: "Computer Science",
  background: "Student",
  level: "Junior",
};
const post = (client, url, data = {}) =>
  client
    .post("/api/" + url)
    .set("Origin", "http://localhost:3000")
    .send(data);
test("authentication and ownership", async () => {
  await a.post("/api/register").send(user).expect(403);
  await post(a, "register", {}).expect(400);
  await post(a, "register", { ...user, role: "admin" }).expect(200);
  await a.get("/api/admin/users").expect(403);
  await post(b, "register", { ...user, email: "other@example.org" }).expect(
    200,
  );
  const { body } = await post(a, "records", {
    kind: "notes",
    title: "Private",
  }).expect(200);
  await b.get("/api/records/" + body._id).expect(404);
  await post(a, "logout").expect(200);
  await a.get("/api/me").expect(401);
  await post(a, "login", user).expect(200);
  expect((await a.get("/api/records/" + body._id)).body.title).toBe("Private");
});
test("one question at a time", async () => {
  const { body } = await post(a, "interviews", {
    field: user.field,
    subject: "Database Systems",
    count: 5,
    minutes: 10,
  }).expect(200);
  expect(body.question).toBeTruthy();
  expect(body.questions).toBeUndefined();
  await b.get("/api/records/" + body._id).expect(404);
  for (let i = 0; i < 5; i++)
    await post(a, "action/" + body._id, {
      action: "answer",
      index: i,
      text: "I would compare the plans because the index may be expensive.",
    }).expect(200);
  expect((await a.get("/api/records/" + body._id)).body.answers).toHaveLength(
    5,
  );
});
test("file mismatch", () =>
  a
    .post("/api/upload")
    .set("Origin", "http://localhost:3000")
    .attach("file", Buffer.from("invalid"), "image.png")
    .expect(400));
test("upload, pause, linked task, follow-up and report", async () => {
  const file = (
    await a
      .post("/api/upload")
      .set("Origin", "http://localhost:3000")
      .attach("file", Buffer.from("Experience in query plans"), "resume.txt")
      .expect(200)
  ).body;
  await b.get("/api/file/" + file._id).expect(404);
  const s = (
    await post(a, "interviews", {
      field: user.field,
      document: file._id,
    }).expect(200)
  ).body;
  assert.match(s.question, /query plans/);
  await post(a, "action/" + s._id, { action: "pause" }).expect(200);
  const task = (await a.get("/api/catalog")).body.find(
    (x) => x.kind === "tasks",
  );
  const t = (
    await post(a, "tasks", { task: task._id, link: s._id }).expect(200)
  ).body;
  await post(a, "action/" + t._id, {
    action: "draft",
    index: 0,
    text: "Draft",
  }).expect(200);
  await post(a, "action/" + t._id, {
    action: "submit",
    index: 0,
    text: "Index both columns",
  }).expect(200);
  const r = (await post(a, "action/" + s._id, { action: "resume" }).expect(200))
    .body;
  assert.match(r.question, /Index both/);
  await post(a, "action/" + s._id, { action: "end" }).expect(200);
});
test("mock answers stay private until marked", async () => {
  const r = (await post(a, "mock", { count: 5 }).expect(200)).body;
  assert.equal(r.key, undefined);
  const result = (
    await post(a, "action/" + r._id, {
      action: "answer",
      index: 0,
      text: r.choices[0],
    }).expect(200)
  ).body;
  assert.equal(typeof result.answers[0].correct, "boolean");
});
test("admin moderation and account suspension", async () => {
  const { Users } = require("../dist/db");
  await Users.updateOne(
    { email: "other@example.org" },
    { $set: { role: "admin" } },
  );
  const admin = await b.get("/api/admin/users").expect(200);
  assert.ok(!admin.body.some((u) => u.hash));
  const id = admin.body.find((u) => u.email === user.email)._id;
  await post(b, "admin/questions", {
    items: [
      { title: "Test approval question", field: user.field, published: true },
    ],
  }).expect(200);
  const queue = await b.get("/api/admin/questions?q=approval").expect(200);
  assert.equal(queue.body[0].published, false);
  await post(b, "admin/users", { id, disabled: true }).expect(200);
  await a.get("/api/me").expect(401);
  await post(b, "admin/users", { id, disabled: false }).expect(200);
  await a.get("/api/me").expect(401);
  await post(a, "login", user).expect(200);
});
test("administrator edits, pending review, catalogue visibility and pagination", async () => {
  const adminPost = (kind, data) => post(b, "admin/" + kind, data).expect(200);
  const list = async (kind) =>
    (await b.get("/api/admin/" + kind + "?q=QAAudit").expect(200)).body;
  await adminPost("questions", {
    items: [
      { field: user.field, title: "QAAudit question" },
      { field: user.field, title: "QAAudit question" },
    ],
  });
  const pending = await list("questions");
  assert.equal(pending.length, 1);
  assert.ok(!pending[0].published);
  await adminPost("questions", {
    field: user.field,
    title: pending[0].title,
    id: pending[0]._id,
    published: true,
  });
  assert.ok((await list("questions"))[0].published);
  assert.equal(
    (await b.get("/api/admin/questions?page=1").expect(200)).body.length,
    25,
  );
  for (const [kind, data] of Object.entries({
    fields: { roles: "Writer,Director", subjects: "Media,Film" },
    tasks: { brief: "Measure output" },
    cards: { brief: "Try an example" },
    mock: { choices: "First,Second", key: "First" },
  })) {
    const input = {
      title: "QAAudit " + kind,
      field: user.field,
      published: true,
      ...data,
    };
    await adminPost(kind, input);
    const x = (await list(kind))[0];
    assert.ok(x);
    await adminPost(kind, {
      ...input,
      id: x._id,
      title: input.title + " updated",
    });
    const updated = (await list(kind))[0];
    assert.match(updated.title, /updated/);
    const visible = (await a.get("/api/catalog")).body.some(
      (t) => t.title === updated.title,
    );
    assert.equal(visible, kind !== "mock");
    await adminPost(kind, { id: x._id, remove: true });
    assert.equal((await list(kind)).length, 0);
  }
  assert.ok((await b.get("/api/admin/logs").expect(200)).body.length >= 10);
  const stats = (await b.get("/api/admin/analytics").expect(200)).body[0];
  assert.equal(stats.users, 2);
});
test("refresh rotation and global sign out", async () => {
  const first = await post(a, "refresh").expect(200);
  const cookie = first.headers["set-cookie"]
    .find((c) => c.startsWith("refresh="))
    .split(";")[0];
  await post(a, "refresh").expect(200);
  await post(request(app), "refresh").set("Cookie", cookie).expect(401);
  await post(a, "logout-all").expect(200);
  await a.get("/api/me").expect(401);
});
