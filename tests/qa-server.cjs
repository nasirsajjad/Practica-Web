process.env.NODE_ENV = "test";
process.env.APP_ORIGIN = "http://localhost:3201";
for (const key of [
  "JUDGE_URL",
  "GEMINI_KEY",
  "SMTP_URL",
  "SEARCH_KEY",
  "S3_BUCKET",
])
  process.env[key] = "";
const { connect, server } = require("../backend/dist/app");
const { Users } = require("../backend/dist/db");
async function run() {
  await connect(true);
  await Users.create({
    name: "Studio Administrator",
    email: "admin@example.invalid",
    hash: await require("bcryptjs").hash(process.env.QA_PASS, 12),
    role: "admin",
    field: "Computer Science",
    level: "Senior",
    background: "QA",
  });
  server.listen(5201, "127.0.0.1");
}
run();
