import mongoose, { Schema } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fields, angles } from "./catalog";
const required = { type: String, required: true };
function model(name: string, def: any, index?: any) {
  const schema = new Schema(def, {
    timestamps: true,
    optimisticConcurrency: true,
  });
  if (index) schema.index(index);
  return mongoose.model<any>(name, schema);
}
export const Users = model("User", {
  email: { ...required, unique: true },
  name: required,
  hash: required,
  field: String,
  level: String,
  background: String,
  role: { type: String, enum: ["admin", "candidate"], default: "candidate" },
  language: { type: String, enum: ["English", "Urdu"], default: "English" },
  mode: { type: String, enum: ["Voice", "Text"], default: "Text" },
  disabled: Boolean,
  verified: Boolean,
  reset: String,
  verify: String,
  verifyUntil: Date,
  resetUntil: Date,
});
export const Sessions = model("RefreshSession", {
  owner: required,
  token: { ...required, unique: true },
  device: String,
  remember: Boolean,
  expires: { type: Date, expires: 0 },
});
export const Records = model(
  "Record",
  {
    owner: required,
    kind: required,
    title: required,
    text: String,
    tag: String,
    pinned: Boolean,
    done: Boolean,
    due: String,
    settings: Object,
    answers: [Object],
    versions: [Object],
    question: String,
    source: String,
    deadline: Number,
    paused: Number,
    started: Number,
    attachment: String,
    linked: String,
    file: String,
    language: String,
    drawing: String,
    score: Number,
    choices: [String],
    key: String,
  },
  { owner: 1, kind: 1, updatedAt: -1 },
);
export const Catalog = model(
  "Catalog",
  {
    kind: required,
    title: required,
    field: String,
    subjects: [String],
    roles: [String],
    skill: String,
    brief: String,
    published: Boolean,
    source: String,
    key: String,
    choices: [String],
    difficulty: String,
    license: String,
    slug: { type: String, unique: true },
  },
  { title: "text", brief: "text" },
);
export const Logs = model("AuditLog", {
  owner: required,
  action: required,
  target: String,
  at: { type: Date, default: Date.now, expires: 7776000 },
});
let mongo: MongoMemoryServer | undefined;
// Reuse our local MongoDB when it is already running, so the data folder
// is never opened by a second MongoDB process.
async function existingLocalDatabase(
  dbPath: string,
): Promise<string | undefined> {
  const uri = "mongodb://127.0.0.1:27019/practica";
  const client = new mongoose.mongo.MongoClient(uri, {
    serverSelectionTimeoutMS: 700,
  });

  try {
    await client.connect();
  } catch (error) {
    await client.close();
    if (error instanceof mongoose.mongo.MongoServerSelectionError)
      return undefined;
    throw error;
  }

  try {
    const options = await client.db("admin").command({ getCmdLineOpts: 1 });
    const activePath = options.parsed?.storage?.dbPath;
    if (typeof activePath !== "string" || resolve(activePath) !== dbPath) {
      throw Error("Port 27019 is already used by a different MongoDB database");
    }
    return uri;
  } finally {
    await client.close();
  }
}

export async function connect(test = false) {
  let uri = test ? "" : process.env.MONGODB_URI;
  if (!uri) {
    if (!test && process.env.NODE_ENV === "production")
      throw Error("Set MONGODB_URI");
    const dbPath = resolve(".data/db");
    if (!test) mkdirSync(dbPath, { recursive: true });
    if (!test) uri = await existingLocalDatabase(dbPath);
    if (!uri) {
      mongo = await MongoMemoryServer.create({
        instance: test
          ? {}
          : { dbPath, storageEngine: "wiredTiger", port: 27019 },
        binary: { version: "8.0.12" },
      });
      uri = mongo.getUri(test ? "practica_test" : "practica");
    }
  }
  await mongoose.connect(uri);
  await Promise.all([Users.init(), Catalog.init(), Sessions.init()]);
  if (
    !(await Catalog.exists({ kind: "fields" })) ||
    process.argv.includes("--seed")
  )
    await seed();
}
export async function close() {
  await mongoose.disconnect();
  await mongo?.stop();
}
export async function seed() {
  const items: any[] = [];
  for (const f of fields) {
    const field = f.title;
    items.push(
      { ...f, kind: "fields" },
      { kind: "tasks", field, title: f.skill, brief: f.brief },
      {
        kind: "cards",
        field,
        title: "How would you demonstrate " + f.skill + "?",
        brief: f.brief,
      },
    );
    for (const angle of angles)
      items.push({ kind: "questions", title: f.brief + " " + angle, field });
  }
  items.push({
    kind: "tasks",
    field: "Computer Science",
    title: "Peak traffic",
    brief:
      "Read whitespace-separated integers from stdin. Print the largest contiguous sum, allowing an empty interval. Example input 3 -5 4 2. Expected output 6.",
  });
  for (const [title, key, ...choices] of [
    ["Which measure resists extreme outliers?", "Median", "Mean", "Range"],
    [
      "Which study best supports causal inference?",
      "Randomised controlled trial",
      "Convenience survey",
      "Single anecdote",
    ],
    [
      "Which operation undoes an uncommitted database transaction?",
      "ROLLBACK",
      "COMMIT",
      "SELECT",
    ],
    [
      "What checks a change against existing behaviour?",
      "Regression testing",
      "Deployment",
      "Formatting",
    ],
    [
      "Which chart compares categories directly?",
      "Bar chart",
      "Scatter plot",
      "Contour map",
    ],
  ])
    items.push({ kind: "mock", title, key, choices: [key, ...choices] });
  await Catalog.bulkWrite(
    items.map((x, i) => ({
      updateOne: {
        filter: { slug: "seed-" + i },
        update: {
          $setOnInsert: {
            ...x,
            published: true,
            source: "Practica editorial",
            license: "Original",
          },
        },
        upsert: true,
      },
    })),
  );
}
