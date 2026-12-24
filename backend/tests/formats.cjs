process.env.NODE_ENV = "test";
const { test, before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  request = require("supertest");
const { app, connect, close } = require("../dist/app");
const a = request.agent(app),
  origin = "http://localhost:3000";
before(async () => {
  await connect(true);
  await a
    .post("/api/register")
    .set("Origin", origin)
    .send({
      email: "formats@example.org",
      password: require("crypto").randomUUID(),
      name: "Test",
      background: "Student",
      field: "Computer Science",
      level: "Junior",
    })
    .expect(200);
});
after(() => close());
const upload = () => a.post("/api/upload").set("Origin", origin);
for (const ext of [
  "pdf",
  "txt",
  "md",
  "csv",
  "pptx",
  "docx",
  "png",
  "jpg",
  "webp",
])
  test("extract and remove " + ext, async () => {
    const x = await upload()
      .attach("file", "tests/fixtures/sample." + ext)
      .expect(200);
    assert.match(x.body.text, /PROJECT DESIGN REVIEW/i);
    await a.get("/api/file/" + x.body._id).expect(200);
    await a
      .delete("/api/records/" + x.body._id)
      .set("Origin", origin)
      .expect(200);
    await a.get("/api/file/" + x.body._id).expect(404);
  });
test("oversize and unsupported format", async () => {
  await upload().attach("file", Buffer.alloc(5242881), "large.txt").expect(413);
  await upload()
    .attach("file", Buffer.from("sample"), "sample.bin")
    .expect(400);
});
