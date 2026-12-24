process.env.NODE_ENV = "test";
process.env.GEMINI_KEY = "";
process.env.JUDGE_URL = "";
const { test, before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest");
const { app, connect, close, server } = require("../dist/app"),
  { Users, Records, Sessions, Catalog } = require("../dist/db");
const client = request.agent(app),
  origin = "http://localhost:3000";
const post = (url, b = {}) =>
  client
    .post("/api/" + url)
    .set("Origin", origin)
    .send(b);
const get = (url) => client.get("/api/" + url);
const user = {
  name: "QA Candidate",
  email: "qa@example.invalid",
  password: require("crypto").randomUUID(),
  background: "Student",
  field: "Computer Science",
  level: "Senior",
};
let cookie;
before(async () => {
  await connect(true);
  const r = await post("register", user).expect(200);
  cookie = r.headers["set-cookie"].map((x) => x.split(";")[0]).join("; ");
  assert.ok(
    r.headers["set-cookie"].every(
      (x) => /HttpOnly/.test(x) && /SameSite=Lax/.test(x),
    ),
  );
});
after(async () => {
  server.close();
  await close();
});
test("database, indexes, profile persistence and login failures", async () => {
  const u = await Users.findOne({ email: user.email });
  assert.ok(await require("bcryptjs").compare(user.password, u.hash));
  assert.ok(
    (await Users.collection.indexes()).some((x) => x.key.email && x.unique),
  );
  assert.ok(
    (await Sessions.collection.indexes()).some(
      (x) => x.expireAfterSeconds === 0,
    ),
  );
  await post("register", user).expect(409);
  await post("login", { ...user, password: "incorrect" }).expect(401);
  await post("profile", { ...user, name: "Changed" }).expect(200);
  await post("logout").expect(200);
  const r = await post("login", user).expect(200);
  cookie = r.headers["set-cookie"].map((x) => x.split(";")[0]).join("; ");
  assert.equal(r.body.name, "Changed");
});
test("socket authenticates, receives update and reconnects", async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { io } = require("socket.io-client"),
    { once } = require("events");
  const socket = io("http://127.0.0.1:" + server.address().port, {
    extraHeaders: { Origin: origin, Cookie: cookie },
    transports: ["websocket"],
    autoConnect: false,
  });
  try {
    for (let i = 0; i < 2; i++) {
      socket.connect();
      await once(socket, "connect", { signal: AbortSignal.timeout(4500) });
      const r = await post("mock");
      const update = once(socket, "update", {
        signal: AbortSignal.timeout(4500),
      });
      await post("action/" + r.body._id, { action: "pause" });
      assert.equal((await update)[0].id, r.body._id);
      socket.disconnect();
    }
  } finally {
    socket.close();
  }
});
test("mock limit, automatic revision and invalid choice handling", async () => {
  const x = (await post("mock", { count: 1 })).body,
    raw = await Records.findById(x._id);
  await post("action/" + x._id, {
    action: "answer",
    index: 0,
    text: "not a choice",
  }).expect(400);
  const y = await post("action/" + x._id, {
    action: "answer",
    index: 0,
    text: x.choices.find((t) => t !== raw.key),
  }).expect(200);
  assert.equal(y.body.done, true);
  assert.ok(
    (await get("records?kind=cards")).body.some((c) => c.title === x.question),
  );
});
test("learning records CRUD and filtering", async () => {
  for (const kind of [
    "notes",
    "cards",
    "plans",
    "daily",
    "bookmarks",
    "focus",
    "configurations",
  ]) {
    const x = (await post("records", { kind, title: "First" }).expect(200))
      .body;
    await post("records", {
      kind,
      id: x._id,
      title: "Updated",
      done: true,
      pinned: true,
    }).expect(200);
    assert.ok(
      (await get("records?kind=" + kind)).body.some(
        (i) => i.title === "Updated" && i.done && i.pinned,
      ),
    );
    await client
      .delete("/api/records/" + x._id)
      .set("Origin", origin)
      .expect(200);
    await get("records/" + x._id).expect(404);
  }
});
test("missing fields, missing item and runner unavailable", async () => {
  await post("interviews", {}).expect(400);
  await get("records/000000000000000000000000").expect(404);
  await post("run", { language: "Python", text: "print(1)" }).expect(503);
});
const scenario = [
  ["Computer Science", "Operating Systems", "Academic Viva"],
  ["Computer Science", "System Design", "Technical Interview"],
  ["Graphic Design", "Typography", "Portfolio Review"],
  ["Marketing", "Brand Strategy", "Business Case"],
  ["Film Production", "Editing", "Practical Assessment"],
  ["Electrical Engineering", "Circuits", "Technical Viva"],
];
for (const [field, subject, type] of scenario)
  test(field + " " + subject, async () => {
    const f = await Catalog.findOne({ kind: "fields", title: field });
    assert.ok(f.subjects.includes(subject));
    const options = {
      field,
      subject,
      type,
      count: 3,
      minutes: 12,
      role: f.roles[0],
      examiner: "Strict",
      level: "Final year",
      experience: "Senior",
    };
    const { body: x } = await post("interviews", options).expect(200);
    assert.equal(x.deadline - x.started, 720000);
    const url = "action/" + x._id;
    await post(url, { action: "pause", text: "test draft" }).expect(200);
    assert.equal((await get("records/" + x._id)).body.text, "test draft");
    await post(url, { action: "resume" }).expect(200);
    const response = await post(url, {
      action: "answer",
      index: 0,
      text: "I would measure baseline variance because it affects the decision.",
    }).expect(200);
    assert.match(response.body.question, /baseline variance/);
    await post(url, { action: "answer", index: 1, text: "" }).expect(200);
    const { body: y } = await post(url, {
      action: "answer",
      index: 2,
      text: "Compare results.",
    }).expect(200);
    assert.equal(y.answers[2].text, "Compare results.");
    assert.ok(y.done);
    assert.notEqual(
      (await post("interviews", options)).body.question,
      x.question,
    );
  });
test("task versions, links, attachments and closed draft checks", async () => {
  const doc = await client
    .post("/api/upload")
    .set("Origin", origin)
    .attach("file", Buffer.from("Portfolio brief"), "brief.txt")
    .expect(200);
  const t = await Catalog.findOne({ kind: "tasks", field: "Graphic Design" });
  const r = await post("tasks", { task: t.id, minutes: 5 }).expect(200);
  const path = "action/" + r.body._id;
  const draft = {
    action: "draft",
    text: "First design",
    index: 0,
    attachment: doc.body._id,
  };
  await post(path, draft).expect(200);
  await post(path, { ...draft, text: "Second design" }).expect(200);
  const x = (await get("records/" + r.body._id)).body;
  assert.equal(x.versions[0].text, draft.text);
  await post(path, { ...draft, text: x.versions[0].text }).expect(200);
  assert.equal((await get("records/" + r.body._id)).body.text, draft.text);
  const result = await post(path, {
    ...draft,
    text: "https://example.org/design",
    action: "submit",
  }).expect(200);
  assert.equal(result.body.attachment, draft.attachment);
  await post(path, draft).expect(409);
});
test("preferences persist across devices and individual logout revokes one session", async () => {
  await post("preferences", { language: "Urdu", mode: "Voice" }).expect(200);
  const device = request.agent(app);
  const login = await device
    .post("/api/login")
    .set("Origin", origin)
    .send(user)
    .expect(200);
  assert.equal(login.body.language, "Urdu");
  assert.equal(login.body.mode, "Voice");
  await post("preferences", { language: "unknown", mode: "Voice" }).expect(400);
  const devices = (await get("devices").expect(200)).body;
  assert.equal(devices.filter((x) => x.current).length, 1);
  assert.ok(devices.every((x) => !x.token && !x.owner));
  const other = devices.find((x) => !x.current);
  await client
    .delete("/api/devices/" + other._id)
    .set("Origin", origin)
    .expect(200);
  await device.get("/api/me").expect(401);
  await get("me").expect(200);
});
test("expiry and single-use recovery", async () => {
  const crypto = require("crypto"),
    token = crypto.randomUUID(),
    hash = crypto.createHash("sha256").update(token).digest("hex");
  await Users.updateOne(
    { email: user.email },
    { $set: { reset: hash, resetUntil: new Date(Date.now() + 30000) } },
  );
  await Sessions.updateMany({}, { $set: { expires: new Date(0) } });
  await get("me").expect(401);
  const data = { token, password: crypto.randomUUID() };
  await post("reset", data).expect(200);
  await post("reset", data).expect(400);
  await post("login", { ...user, password: data.password }).expect(200);
});
