import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "node:crypto";
import { body, validationResult } from "express-validator";
import mail from "nodemailer";
import { Users, Sessions } from "./db";
import { rateLimit } from "express-rate-limit";
import { Router } from "express";
export const origin = process.env.APP_ORIGIN || "http://localhost:3000";
const secure = process.env.NODE_ENV === "production";
export const random = () => randomBytes(32).toString("hex");
const secret = process.env.JWT_SECRET || random();
if (
  secure &&
  (!process.env.APP_ORIGIN || !process.env.JWT_SECRET || secret.length < 32)
)
  throw Error("Configure origin and JWT secret");
export function check(
  value: any,
  status = 400,
  message = "Check the supplied information",
): asserts value {
  if (!value) throw Object.assign(Error(message), { status });
}
export function str(x: any, max = 200) {
  check(typeof x === "string" && x.trim() && x.length <= max);
  return x.trim();
}
const digest = (x: string) => createHash("sha256").update(x).digest("hex");
const profile = (u: any) => ({
  name: u.name,
  email: u.email,
  field: u.field,
  background: u.background,
  level: u.level,
  verified: !!u.verified,
  role: u.role,
  language: u.language,
  mode: u.mode,
});
async function issue(res: any, u: any, remember: boolean, previous?: string) {
  const token = random(),
    life = (remember ? 30 : 1) * 86400000;
  const data = {
    owner: u.id,
    token: digest(token),
    device: (res.req.get("user-agent") || "Unknown browser").slice(0, 160),
    remember,
    expires: new Date(Date.now() + life),
  };
  const s = previous
    ? await Sessions.findOneAndUpdate(
        { token: previous, expires: { $gt: new Date() } },
        data,
      )
    : await Sessions.create(data);
  check(s, 401);
  const options = { httpOnly: true, sameSite: "lax", secure, path: "/" };
  res.cookie(
    "access",
    jwt.sign({ sid: s.id, sub: u.id }, secret, { expiresIn: "15m" }),
    { ...options, maxAge: 900000 },
  );
  res.cookie("refresh", token, {
    ...options,
    ...(remember ? { maxAge: life } : {}),
  });
  res.json(profile(u));
}
export async function identify(token: string) {
  let payload: any;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    check(false, 401, "Sign in to continue");
  }
  check(
    await Sessions.exists({
      _id: payload.sid,
      owner: payload.sub,
      expires: { $gt: new Date() },
    }),
    401,
  );
  const u = await Users.findById(payload.sub);
  check(u && !u.disabled, 401);
  u.$locals.sessionId = payload.sid;
  return u;
}
async function send(u: any, type: "verify" | "reset") {
  const token = random();
  await Users.updateOne(
    { _id: u.id },
    {
      $set: {
        [type]: digest(token),
        [type + "Until"]: new Date(Date.now() + 3600000),
      },
    },
  );
  const link = origin + "/" + type + "#" + token;
  if (process.env.NODE_ENV === "test") return;
  if (process.env.SMTP_URL)
    await mail.createTransport(process.env.SMTP_URL).sendMail({
      from: process.env.MAIL_FROM,
      to: u.email,
      subject: "Practica account " + type,
      text: "Open within one hour: " + link,
    });
  else if (!secure && !process.argv.includes("--test-db")) {
    const fs = await import("node:fs");
    fs.mkdirSync(".data", { recursive: true });
    fs.appendFileSync(".data/mail.txt", u.email + " " + link + "\n");
  }
}
const password = async (x: any) => {
  check(
    typeof x === "string" && x.length >= 10 && Buffer.byteLength(x) <= 72,
    400,
    "Use 10 to 72 bytes for your password",
  );
  return bcrypt.hash(x, 12);
};
export const auth = Router();
auth.post(
  ["/login", "/register", "/forgot"],
  body("email").isString().isEmail(),
  async (req, res) => {
    check(validationResult(req).isEmpty());
    const b = req.body,
      email = b.email.toLowerCase();
    let u = await Users.findOne({ email });
    if (req.path === "/forgot") {
      if (u) await send(u, "reset");
      res.json({ sent: true });
      return;
    }
    if (req.path === "/register") {
      check(!u, 409, "Email already registered");
      u = await Users.create({
        email,
        name: str(b.name),
        hash: await password(b.password),
        field: str(b.field),
        level: str(b.level),
        background: str(b.background),
      });
      await send(u, "verify").catch(() =>
        console.warn("Verification mail unavailable"),
      );
    } else
      check(
        u &&
          !u.disabled &&
          typeof b.password === "string" &&
          (await bcrypt.compare(b.password, u.hash)),
        401,
        "Invalid credentials",
      );
    await issue(res, u, !!b.remember);
  },
);
auth.post("/refresh", async (req, res) => {
  const token = digest(str(req.cookies.refresh || "missing"));
  const s = await Sessions.findOne({ token });
  check(s, 401);
  const u = await Users.findById(s.owner);
  check(u && !u.disabled, 401);
  await issue(res, u, s.remember, token);
});
auth.post(["/reset", "/verify"], async (req, res) => {
  const k = req.path.slice(1);
  const u = await Users.findOneAndUpdate(
    { [k]: digest(str(req.body.token)), [k + "Until"]: { $gt: new Date() } },
    {
      $unset: { [k]: 1 },
      $set:
        k === "reset"
          ? { hash: await password(req.body.password) }
          : { verified: true },
    },
  );
  check(u, 400, "This link has expired or was used");
  if (k === "reset") await Sessions.deleteMany({ owner: u.id });
  res.json({ ok: true });
});
auth.get("/session", async (req, res) => {
  if (!req.cookies.access && !req.cookies.refresh) {
    res.json(null);
    return;
  }
  res.json(profile(await identify(req.cookies.access)));
});
const invalidSessions = rateLimit({
  windowMs: 60000,
  limit: 100,
  skipSuccessfulRequests: true,
});
auth.use(invalidSessions);
auth.use(async (req: any, _res, next) => {
  req.user = await identify(req.cookies.access);
  next();
});
auth.get("/me", (req: any, res) => {
  res.json(profile(req.user));
});
auth.post("/preferences", async (req: any, res) => {
  const { mode, language } = req.body;
  check(
    ["English", "Urdu"].includes(language) && ["Voice", "Text"].includes(mode),
  );
  Object.assign(req.user, { mode, language });
  await req.user.save();
  res.json(profile(req.user));
});
auth.get("/devices", async (req: any, res) => {
  const list = await Sessions.find({
    owner: req.user.id,
    expires: { $gt: new Date() },
  })
    .select("device createdAt expires")
    .sort({ createdAt: -1 });
  res.json(
    list.map((x) => ({
      ...x.toObject(),
      current: x.id === req.user.$locals.sessionId,
    })),
  );
});
auth.delete("/devices/:id", async (req: any, res) => {
  check(req.params.id !== req.user.$locals.sessionId);
  const result = await Sessions.deleteOne({
    _id: req.params.id,
    owner: req.user.id,
  });
  check(result.deletedCount, 404, "Session unavailable");
  res.json({ ok: true });
});
auth.post("/profile", async (req: any, res) => {
  for (const k of ["name", "field", "level", "background"])
    req.user[k] = str(req.body[k]);
  await req.user.save();
  res.json(profile(req.user));
});
auth.post("/resend", async (req: any, res) => {
  await send(req.user, "verify");
  res.json({ ok: true });
});
auth.post(["/logout", "/logout-all", "/password"], async (req: any, res) => {
  const u = req.user;
  if (req.path === "/password") {
    check(await bcrypt.compare(str(req.body.current), u.hash));
    u.hash = await password(req.body.password);
    u.reset = undefined;
    await u.save();
  }
  await Sessions.deleteMany({
    owner: u.id,
    ...(req.path === "/logout" ? { _id: req.user.$locals.sessionId } : {}),
  });
  res.clearCookie("access").clearCookie("refresh").json({ ok: true });
});
