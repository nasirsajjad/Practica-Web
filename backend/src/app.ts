import "dotenv/config";
import { storeFile, readFile, removeFile } from "./storage";
import { refreshSources } from "./imports";
import express, { Router } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { createServer } from "http";
import { Server } from "socket.io";
import { Catalog, Records, Users, Logs, Sessions } from "./db";
import { auth, check, origin, identify, str, random } from "./auth";
import { ai, extract, run } from "./services";
import { guided, explanations } from "./questions";
export { connect, close } from "./db";
export const app = express(),
  server = createServer(app);
const io = new Server(server, { cors: { origin, credentials: true } });
const api = Router();
app.use(
  helmet(),
  cors({ origin, credentials: true }),
  express.json({ limit: "1mb" }),
  cookieParser(),
);
app.use("/api", api);
const publicLimit = rateLimit({ windowMs: 60000, limit: 120 });
const accountLimit = rateLimit({
  windowMs: 60000,
  limit: 240,
  keyGenerator: (req: any) => req.user.id,
});
const authLimit = rateLimit({ windowMs: 60000, limit: 120 });
api.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (req.method !== "GET")
    check(req.headers.origin === origin, 403, "Untrusted request origin");
  if (req.method === "POST" && !req.is("multipart/form-data")) {
    if (req.body === undefined) req.body = {};
    check(req.body && typeof req.body === "object" && !Array.isArray(req.body));
  }
  next();
});
api.get("/catalog", publicLimit, async (_req, res) => {
  res.set("Cache-Control", "public, max-age=30, must-revalidate");
  res.json(
    await Catalog.find({
      kind: { $in: ["fields", "tasks", "cards"] },
      published: true,
    })
      .select("-key")
      .lean(),
  );
});
api.use(
  ["/login", "/forgot", "/register", "/reset", "/resend"],
  rateLimit({ limit: 15, windowMs: 600000 }),
);
api.use(
  [
    "/session",
    "/login",
    "/logout",
    "/refresh",
    "/register",
    "/reset",
    "/verify",
    "/forgot",
    "/resend",
    "/password",
    "/logout-all",
    "/profile",
    "/me",
  ],
  authLimit,
);
api.use(auth);
api.use(accountLimit);
async function owned(owner: string, id: string) {
  const x = await Records.findOne({ _id: str(id), owner });
  check(x, 404, "Record unavailable");
  return x;
}
function view(x: any) {
  const { key, file, ...rest } = x.toObject();
  return { ...rest, now: Date.now() };
}
const personal = [
  "notes",
  "plans",
  "cards",
  "bookmarks",
  "configurations",
  "focus",
  "daily",
];
function options(b: any) {
  const s: any = {};
  for (const k of [
    "type",
    "field",
    "subject",
    "topic",
    "role",
    "level",
    "experience",
    "difficulty",
    "examiner",
    "mode",
    "language",
    "document",
    "cv",
    "job",
    "task",
    "link",
    "retry",
  ])
    if (b[k]) s[k] = str(b[k], 500);
  for (const [k, max] of [
    ["minutes", 240],
    ["count", 50],
  ] as const)
    if (b[k] != null) {
      const n = Number(b[k]);
      check(Number.isInteger(n) && n > 0 && n <= max);
      s[k] = n;
    }
  return s;
}
api.get("/records", async (req: any, res) => {
  const filter: any = { owner: req.user.id };
  if (req.query.kind) filter.kind = str(req.query.kind);
  res.json(
    await Records.find(filter)
      .sort({ pinned: -1, updatedAt: -1 })
      .skip(Math.max(0, Number(req.query.page) || 0) * 100)
      .limit(100)
      .select("-file -key -versions -drawing")
      .lean(),
  );
});
api.get("/records/:id", async (req: any, res) => {
  res.json(view(await owned(req.user.id, req.params.id)));
});
api.post("/records", async (req: any, res) => {
  const b = req.body;
  check(personal.includes(b.kind));
  const x = b.id
    ? await owned(req.user.id, b.id)
    : new Records({ owner: req.user.id, kind: b.kind });
  check(x.kind === b.kind);
  Object.assign(x, {
    title: str(b.title, 2000),
    text: b.text ? str(b.text, 50000) : "",
    tag: b.tag ? str(b.tag) : "",
    due: b.due ? str(b.due) : "",
    done: !!b.done,
    pinned: !!b.pinned,
    settings: options(b.settings || {}),
  });
  res.json(view(await x.save()));
});
api.delete("/records/:id", async (req: any, res) => {
  const x = await owned(req.user.id, req.params.id);
  await removeFile(x.file);
  await x.deleteOne();
  res.json({ ok: true });
});
api.post(
  "/upload",
  rateLimit({ windowMs: 60000, limit: 12 }),
  multer({ limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single("file"),
  async (req: any, res) => {
    const text = await extract(req.file).catch(() => {
      check(false, 400, "Unable to read this document");
    });
    const x = await Records.create({
      owner: req.user.id,
      kind: "documents",
      title: req.file.originalname.replace(/[^\w .-]/g, "_"),
      file: await storeFile(req.user.id, req.file.buffer),
      text,
    });
    res.json(view(x));
  },
);
api.get("/file/:id", async (req: any, res) => {
  const x = await owned(req.user.id, req.params.id);
  check(x.file);
  res.attachment(x.title).send(await readFile(x.file));
});
api.post(
  "/run",
  rateLimit({ windowMs: 60000, limit: 10 }),
  async (req, res) => {
    res.json(await run(req.body));
  },
);
async function nextQuestion(x: any, last?: any) {
  const s = x.settings,
    i = x.answers.length;
  if (x.kind === "mock") {
    if (i >= s.count) {
      x.done = true;
      return;
    }
    const pool = await Catalog.find({
      ...(s.retry ? { title: s.retry } : {}),
      kind: "mock",
      published: true,
      title: { $nin: x.answers.map((a: any) => a.question) },
    });
    const q = pool[Math.floor(Math.random() * pool.length)];
    if (!q) {
      x.done = true;
      return;
    }
    x.question = q.title;
    x.key = q.key;
    x.choices = [...q.choices].sort(() => Math.random() - 0.5);
    return;
  }
  const references = await Promise.all(
    [s.document, s.cv, s.job].filter(Boolean).map(async (id) => {
      const r = await owned(x.owner, id);
      check(r.kind === "documents");
      return r.text?.slice(0, 4000);
    }),
  );
  const doc = references.join(" ");
  const solution = x.linked
    ? (await owned(x.owner, x.linked)).text?.slice(0, 3000)
    : "";
  const generated = await ai({
    settings: s,
    document: doc,
    solution,
    history: x.answers.slice(-4),
    latest: last,
  });
  if (generated && last?.text)
    Object.assign(last, {
      feedback: generated.feedback,
      improved: generated.improved,
      evaluation: "Gemini",
    });
  if (i >= s.count) {
    x.done = true;
    return;
  }
  if (
    generated &&
    !x.answers.some((a: any) => a.question === generated.question)
  ) {
    x.question = generated.question;
    x.source = "Gemini";
    return;
  }
  const pool = await Catalog.find({
    kind: "questions",
    field: s.field,
    published: true,
  }).sort({ _id: 1 });
  check(pool.length, 400, "No questions published for this field");

  const base = pool[(i + s.offset) % pool.length];

  x.question = guided(s, i, base, doc || "", solution || "");
  if (last?.text && !solution)
    x.question =
      "You said “" +
      last.text.replace(/\s+/g, " ").slice(0, 112) +
      "”. " +
      x.question;

  x.source = "Guided practice · " + base.source;
}
api.post(["/interviews", "/mock", "/tasks"], async (req: any, res) => {
  const s = options(req.body),
    owner = req.user.id,
    kind = req.path.slice(1);
  s.minutes ??= 15;
  s.count ??= 5;
  if (kind === "mock") {
    const available = await Catalog.countDocuments({
      kind: "mock",
      published: true,
      ...(s.retry ? { title: s.retry } : {}),
    });
    check(available > 0, 404, "No published questions");
    s.count = Math.min(s.count, available);
  }
  const x = new Records({
    owner,
    kind,
    title: s.subject || s.field || "Mock test",
    settings: s,
  });
  if (kind === "tasks") {
    const task = await Catalog.findOne({
      _id: s.task,
      kind: "tasks",
      published: true,
    });
    check(task);
    x.title = task.title;
    x.question = task.brief;
    if (s.link) {
      const parent = await owned(owner, s.link);
      check(
        parent.kind === "interviews" &&
          parent.paused &&
          !parent.done &&
          task.field === parent.settings.field,
      );
    }
  } else {
    if (kind === "interviews") {
      const f = await Catalog.findOne({
        kind: "fields",
        published: true,
        title: str(s.field),
      });
      check(
        f &&
          (!s.subject || f.subjects.includes(s.subject)) &&
          (!s.role || f.roles.includes(s.role)),
      );
    }
    s.offset = await Records.countDocuments({ owner, kind, title: x.title });
    x.settings = { ...s };
    await nextQuestion(x);
  }
  x.started = Date.now();
  x.deadline = x.started + s.minutes * 60000;
  res.json(view(await x.save()));
});
api.post("/action/:id", async (req: any, res) => {
  const x = await owned(req.user.id, req.params.id),
    b = req.body,
    now = Date.now();
  check(
    ["tasks", "interviews", "mock"].includes(x.kind) && !x.done,
    409,
    "Session has ended",
  );
  const left = x.deadline - now;
  if (b.action === "pause" && left > 0) {
    check(!x.paused);
    x.paused = left;
    if (typeof b.text === "string") x.text = b.text.slice(0, 50000);
  } else if (b.action === "resume") {
    check(x.paused);
    x.started += now + x.paused - x.deadline;
    x.deadline = now + x.paused;
    x.paused = 0;
  } else if (b.action === "end" || (!x.paused && left <= 0)) x.done = true;
  else {
    check(
      !x.paused && b.index === x.answers.length,
      409,
      "Refresh this session",
    );
    const text = typeof b.text === "string" ? b.text.slice(0, 50000) : "";
    if (b.action === "draft" || b.action === "submit") {
      if (x.kind === "tasks") {
        if (x.text && x.text !== text)
          x.versions = [...x.versions.slice(-9), { text: x.text, at: now }];
        check(
          !b.language ||
            ["JavaScript", "Python", "Java", "C++"].includes(b.language),
        );
        x.language = b.language || "JavaScript";
        x.drawing = String(b.drawing || "").slice(0, 500000);
        x.tag = String(b.notes || "").slice(0, 4000);
        if (b.attachment === "") x.attachment = undefined;
        if (b.attachment) {
          const doc = await owned(x.owner, str(b.attachment));
          check(doc.kind === "documents");
          x.attachment = doc.id;
        }
        if (b.action === "submit") {
          check(text.trim());
          if (x.title === "Peak traffic" && process.env.JUDGE_URL) {
            const results = [];
            for (const [input, expected] of [
              ["3 -5 4 2", "6"],
              ["-5 -1", "0"],
              ["1 2 -1 4", "6"],
            ]) {
              const result = await run({ input, text, language: x.language });
              results.push({
                input,
                expected,
                ...result,
                passed:
                  String(result.output).trim() === expected &&
                  result.status === "Accepted",
              });
            }
            x.answers = results;
          }
          x.done = true;
        }
      } else check(b.action === "draft");
      x.text = text;
    } else {
      check(b.action === "answer" && x.kind !== "tasks");
      const a: any = {
        question: x.question,
        source: x.source,
        text,
        seconds: Math.round((now - x.started) / 1000),
      };
      if (x.kind === "mock") {
        check(!text || x.choices.includes(text));
        a.correct = text === x.key;
        a.feedback =
          "Correct response: " + x.key + ". " + (explanations[x.key] || "");
        a.evaluation = "Answer key";
      } else {
        a.evaluation = "Structure check";
        a.feedback = !text
          ? "Skipped. Try identifying one concrete assumption."
          : /because|therefore|since/i.test(text)
            ? "You signalled a reason. Check that the evidence supports it."
            : "State why your choice works and give a measurable example.";
      }
      x.answers.push(a);
      x.text = "";
      await nextQuestion(x, a);
      x.answers[x.answers.length - 1] = a;
      x.markModified("answers");
      x.started = Date.now();
    }
  }
  await x.save();
  if (x.kind === "mock" && b.action === "answer") {
    const missed = x.answers.at(-1);
    if (missed && !missed.correct)
      await Records.updateOne(
        { owner: x.owner, kind: "cards", title: missed.question },
        {
          $setOnInsert: {
            tag: req.user.field,
            text: missed.feedback,
            pinned: true,
          },
        },
        { upsert: true },
      );
  }
  if (x.done && x.kind === "tasks" && x.settings.link && x.text) {
    const p = await owned(x.owner, x.settings.link);
    if (!p.done) {
      p.linked = x.id;
      p.text = "";
      await nextQuestion(p);
      await p.save();
    }
  }
  io.to(x.owner).emit("update", {
    id: x.id,
    done: x.done,
    index: x.answers.length,
    deadline: x.deadline,
    paused: x.paused,
    action: b.action,
    now: Date.now(),
  });
  res.json(view(x));
});
io.use(async (socket, next) => {
  try {
    check(socket.handshake.headers.origin === origin);
    const t =
      socket.handshake.headers.cookie?.match(/(?:^|; )access=([^;]+)/)?.[1] ||
      "";
    socket.data.token = t;
    socket.data.owner = (await identify(t)).id;
    next();
  } catch {
    next(Error("Unauthorized"));
  }
});
io.on("connection", (socket) => {
  socket.join(socket.data.owner);
  const timer = setInterval(async () => {
    try {
      await identify(socket.data.token);
      socket.emit("clock", Date.now());
    } catch {
      socket.disconnect();
    }
  }, 15000);
  socket.on("disconnect", () => clearInterval(timer));
});
api.use("/admin", (req: any, _res, next) => {
  check(req.user.role === "admin", 403, "Administrator required");
  next();
});
api.post("/admin/imports", async (_req, res) => {
  res.json(await refreshSources());
});
api.get("/admin/:kind", async (req, res) => {
  const kind = req.params.kind;
  if (kind === "analytics") {
    res.json([
      {
        users: await Users.countDocuments(),
        sessions: await Records.countDocuments({ kind: "interviews" }),
        completed: await Records.countDocuments({
          kind: "interviews",
          done: true,
        }),
      },
    ]);
    return;
  }
  const model = kind === "users" ? Users : kind === "logs" ? Logs : Catalog;
  const filter: any = model === Catalog ? { kind } : {};
  if (req.query.q)
    filter[model === Users ? "email" : model === Logs ? "action" : "title"] = {
      $regex: str(req.query.q).replace(/[^\w @-]/g, ""),
      $options: "i",
    };
  res.json(
    await model
      .find(filter)
      .select("-hash -reset -verify")
      .sort({ createdAt: req.query.sort === "asc" ? 1 : -1 })
      .skip(Math.max(0, Number(req.query.page) || 0) * 25)
      .limit(25),
  );
});
api.post("/admin/:kind", async (req: any, res) => {
  const b = req.body,
    kind = req.params.kind;
  if (kind === "users") {
    check(b.id !== req.user.id);
    check(typeof b.disabled === "boolean");
    const changed = await Users.updateOne(
      { _id: str(b.id), role: "candidate" },
      { $set: { disabled: b.disabled } },
    );
    check(changed.matchedCount, 404, "Account unavailable");
    if (b.disabled) {
      await Sessions.deleteMany({ owner: b.id });
      io.in(b.id).disconnectSockets(true);
    }
  } else {
    check(
      ["questions", "fields", "tasks", "cards", "mock", "sources"].includes(
        kind,
      ),
    );
    if (b.remove) await Catalog.deleteOne({ _id: str(b.id), kind });
    else
      for (const item of (Array.isArray(b.items) ? b.items : [b]).slice(
        0,
        100,
      )) {
        const title = str(item.title, 2000);
        const data: any = {
          title,
          kind,
          published: !!item.published && !b.items,
        };
        for (const k of [
          "field",
          "brief",
          "source",
          "license",
          "key",
          "difficulty",
          "skill",
        ])
          if (item[k]) data[k] = str(item[k], 3000);
        for (const k of ["subjects", "roles", "choices"])
          if (item[k])
            data[k] = str(item[k], 3000)
              .split(",")
              .map((s: string) => s.trim());
        if (data.published) {
          if (kind === "fields")
            check(data.subjects?.length && data.roles?.length);
          if (kind === "mock")
            check(data.choices?.length >= 2 && data.choices.includes(data.key));
          if (["tasks", "cards"].includes(kind))
            check(data.brief && data.field);
          if (kind === "questions") check(data.field);
          if (kind === "sources")
            check(
              data.source?.startsWith("https://") && data.field && data.license,
            );
        }
        if (item.id)
          await Catalog.updateOne({ _id: str(item.id), kind }, { $set: data });
        else
          await Catalog.updateOne(
            { title, kind },
            { $setOnInsert: { ...data, slug: random() } },
            { upsert: true },
          );
      }
  }
  await Logs.create({
    owner: req.user.id,
    action: kind,
    target: b.id || "create",
  });
  res.json({ ok: true });
});
api.use((_req, res) => {
  res.status(404).json({ error: "Unknown route" });
});
app.use((err: any, _req: any, res: any, _next: any) => {
  const code =
    err.code === "LIMIT_FILE_SIZE"
      ? 413
      : err.name === "VersionError"
        ? 409
        : err.code === 11000 ||
            ["CastError", "ValidationError", "MulterError"].includes(err.name)
          ? 400
          : err.status >= 400 && err.status < 600
            ? err.status
            : 500;
  if (code === 500) console.error(err.name);
  res.status(code).json({
    error:
      code === 500
        ? "Operation failed"
        : err.status && code !== 400 && !err.type
          ? err.message
          : "Check your input and try again",
  });
});
