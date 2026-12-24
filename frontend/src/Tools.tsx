"use client";
import Link from "next/link";
import { ArrowUpRight } from "./Iconsax";
import { Calendar, Insights } from "./Insights";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  Clock,
  Field,
  localDate,
  Select,
  useSave,
  useStudio,
} from "./core";
import { recordLink } from "./Studio";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
export default function Tools() {
  const { u, page, id, all, items, fields, params, notice, tasks, record } =
      useStudio(),
    save = useSave();
  const [q, search] = useState(""),
    [edit, set] = useState<any>(null),
    [field, choose] = useState(u?.field || fields[0]?.title || ""),
    [flip, turn] = useState(false),
    [index, next] = useState(0);
  const list = (kind: string) => all.filter((x: any) => x.kind === kind);
  const sessions = all.filter((x: any) =>
      ["interviews", "mock"].includes(x.kind),
    ),
    finished = sessions.filter((x: any) => x.done),
    answers = finished.flatMap((x: any) => x.answers);
  const submit = (data: any) =>
    save.mutate({ data }, { onSuccess: () => set(null) });
  const update = (x: any, patch: any) => submit({ ...x, id: x._id, ...patch });
  async function start(kind: string, data: any = {}) {
    if (!u) return location.assign("/login");
    try {
      const x = await api(kind, data);
      location.assign(
        (kind === "tasks" ? "/workspace/" : "/interview/") + x._id,
      );
    } catch (e: any) {
      notice(e.message);
    }
  }
  function rows(data: any[], modify = false) {
    return data.length ? (
      data.map((x) => (
        <article key={x._id}>
          <div>
            <small>
              {x.kind} · {new Date(x.updatedAt).toLocaleDateString()}{" "}
              {x.pinned && " · Pinned"} {x.done && " · Complete"}
            </small>
            <h4>
              {modify ? x.title : <Link href={recordLink(x)}>{x.title} ↗</Link>}
            </h4>
            {modify && (
              <p>
                {x.text} {x.tag} {x.due}
              </p>
            )}
          </div>
          {modify && (
            <div className="row">
              <button onClick={() => set(x)}>Edit</button>
              <button onClick={() => update(x, { pinned: !x.pinned })}>
                {x.pinned ? "Unpin" : "Pin"}
              </button>
              {x.kind === "plans" && (
                <button onClick={() => update(x, { done: !x.done })}>
                  Toggle completion
                </button>
              )}
              <button
                onClick={() =>
                  confirm("Remove this item?") &&
                  save.mutate({ url: "records/" + x._id, method: "DELETE" })
                }
              >
                Delete
              </button>
              {x.kind === "configurations" && (
                <Link href={recordLink(x)}>Load</Link>
              )}
              {x.settings?.task && (
                <Link href={"/tasks/" + x.settings.task}>Open task</Link>
              )}
            </div>
          )}
        </article>
      ))
    ) : (
      <p>
        Nothing saved here yet.{" "}
        <Link href="/practice">Start a practice session →</Link>
      </p>
    );
  }
  const filter = (
    <input
      placeholder="Search"
      value={q}
      onChange={(e) => search(e.target.value)}
    />
  );
  const select = (
    <Select
      label="Field"
      items={fields.map((x: any) => x.title)}
      value={field}
      onChange={(v: string) => {
        choose(v);
        next(0);
        turn(false);
      }}
    />
  );
  const kind = page === "flashcards" ? "cards" : page;
  function form() {
    return (
      <form
        key={edit?._id || "new"}
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          submit({
            kind,
            id: edit?._id,
            pinned: edit?.pinned,
            done: edit?.done,
            settings: edit?.settings,
            ...Object.fromEntries(new FormData(f)),
          });
          f.reset();
        }}
      >
        <Field
          name="title"
          label={kind === "cards" ? "Prompt" : "Title"}
          value={edit?.title}
        />
        <label>
          {kind === "cards" ? "Answer" : "Details"}
          <textarea name="text" defaultValue={edit?.text} />
        </label>
        <Field
          name="tag"
          label="Subject, tags or question"
          required={false}
          value={edit?.tag || field}
        />
        {kind === "plans" && (
          <Field label="Deadline" type="date" name="due" value={edit?.due} />
        )}
        <button className="lime">
          {edit ? "Update" : "Add"} {kind}
        </button>
      </form>
    );
  }
  if (page === "admin")
    return u.role === "admin" ? (
      <Admin />
    ) : (
      <p>Administrator access required.</p>
    );
  if (page === "documents") return <Documents />;
  if (page === "focus")
    return (
      <>
        <Focus />
        {rows(list("focus"))}
      </>
    );
  if (page === "settings")
    return (
      <section className="narrow">
        <h2>Settings</h2>
        <Preferences />
        <p>
          {u.email} · {u.verified ? "Verified" : "Unverified"}
        </p>
        {!u.verified && (
          <button onClick={() => save.mutate({ url: "resend" })}>
            Resend verification
          </button>
        )}
        {[
          ["profile", "name", "background", "field", "level"],
          ["password", "current", "password"],
        ].map(([url, ...keys]) => (
          <form
            key={url}
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate({
                url,
                data: Object.fromEntries(new FormData(e.currentTarget)),
                to: url === "password" ? "/login" : undefined,
              });
            }}
          >
            {keys.map((k) => (
              <Field
                key={k}
                name={k}
                label={k}
                type={url === "password" ? "password" : "text"}
                value={u[k]}
              />
            ))}
            <button>Update {url}</button>
          </form>
        ))}
        {u.role === "admin" && <Link href="/admin">Administration</Link>}
        <button onClick={() => save.mutate({ url: "logout", to: "/" })}>
          Log out
        </button>
        <button onClick={() => save.mutate({ url: "logout-all", to: "/" })}>
          Log out everywhere
        </button>
      </section>
    );
  if (page === "tasks") {
    const t = tasks.find((x: any) => x._id === id);
    const group = params.get("group") || "";
    const expression = group.startsWith("Coding")
      ? /Peak traffic/
      : group.startsWith("Design")
        ? /design|arts|architecture/i
        : group.startsWith("Business")
          ? /business|finance|marketing|accounting/i
          : group.startsWith("Engineering")
            ? /engineering/i
            : group.startsWith("Research")
              ? /psychology|science|research|education/i
              : /./;
    return t ? (
      <section className="narrow">
        <small>{t.field} · 30 minutes</small>
        <h2>{t.title}</h2>
        <p>{t.brief}</p>
        <button
          className="lime"
          onClick={() =>
            start("tasks", { task: id, minutes: 30, link: params.get("link") })
          }
        >
          Start task
        </button>
        {u && (
          <button
            onClick={() =>
              submit({
                kind: "bookmarks",
                title: t.title,
                settings: { task: id },
              })
            }
          >
            Bookmark
          </button>
        )}
      </section>
    ) : (
      <section>
        <h2>{group || "Practical tasks"}</h2>
        {filter}
        <div className="grid">
          {tasks
            .filter(
              (x: any) =>
                expression.test(x.title + x.field) &&
                JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
            )
            .map((x: any) => (
              <Link className="panel" key={x._id} href={"/tasks/" + x._id}>
                <small>{x.field}</small>
                <h3>{x.title}</h3>
                <p>{x.brief}</p>
              </Link>
            ))}
        </div>
      </section>
    );
  }
  if (page === "report") {
    if (!record?.done) return <p>Report unavailable.</p>;
    const a = record.answers,
      m = record.kind === "mock";
    return (
      <section>
        <h2>{record.title}</h2>
        <p>
          {a.filter((x: any) => x.text).length} attempted ·{" "}
          {a.filter((x: any) => !x.text).length} skipped ·{" "}
          {a.reduce((n: number, x: any) => n + x.seconds, 0)} seconds
        </p>
        <p>
          {m
            ? a.filter((x: any) => x.correct).length +
              " correct out of " +
              record.settings.count
            : "Structure checks look for explicit reasoning words. They do not grade accuracy."}
        </p>
        <button onClick={() => window.print()}>Print / Save PDF</button>
        <Link href="/progress">Compare sessions</Link>
        {a.map((x: any, i: number) => (
          <div className="panel" key={i}>
            <small>
              {x.evaluation} · {x.seconds}s · {x.source}
            </small>
            <h3>{x.question}</h3>
            <pre>{x.text || "Skipped"}</pre>
            <p>{x.feedback}</p>
            {x.improved && <p>{x.improved}</p>}
            <button
              onClick={() =>
                submit({
                  kind: "bookmarks",
                  title: x.question,
                  text: x.feedback,
                })
              }
            >
              Bookmark
            </button>
            <button
              onClick={() =>
                submit({
                  kind: "cards",
                  title: x.question,
                  text: x.improved || x.feedback,
                  tag: field,
                })
              }
            >
              Make flashcard
            </button>
            <button
              onClick={() =>
                start(m ? "mock" : "interviews", {
                  field,
                  ...record.settings,
                  retry: x.question.slice(0, 500),
                  count: 1,
                })
              }
            >
              Retry
            </button>
          </div>
        ))}
      </section>
    );
  }
  if (page === "mock")
    return (
      <section>
        <h2>Mock tests</h2>
        <p>
          Five questions on evidence and technology. Choose one response per
          question.
        </p>
        <button
          className="lime"
          onClick={() => start("mock", { count: 5, minutes: 5 })}
        >
          Start timed test
        </button>
        {rows(list("mock"))}
      </section>
    );
  if (page === "daily") {
    const day = localDate(),
      title = day + " · " + field;
    const t = tasks.find((x: any) => x.field === field);
    return (
      <section>
        <h2>Daily challenge</h2>
        {select}
        <h3>{t?.brief}</h3>
        <p>
          {
            [
              "Explain your plan in 60 words.",
              "Identify a likely failure.",
              "Defend an alternative.",
              "Describe a test.",
              "Give a numerical example.",
              "Summarise for a beginner.",
              "Challenge one assumption.",
            ][new Date().getDay()]
          }
        </p>
        {!list("daily").some((x: any) => x.title === title) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit({
                kind: "daily",
                title,
                done: true,
                text: new FormData(e.currentTarget).get("text"),
              });
            }}
          >
            <textarea required name="text" />
            <button className="lime">Complete challenge</button>
          </form>
        )}
        {list("daily").map((x: any) => (
          <details key={x._id}>
            <summary>{x.title}</summary>
            <p>{x.text}</p>
          </details>
        ))}
      </section>
    );
  }
  if (page === "flashcards") {
    const deck = [
      ...list("cards").filter(
        (x: any) => x.tag === field && (!x.due || x.due <= localDate()),
      ),
      ...items.filter(
        (x: any) =>
          x.kind === "cards" &&
          x.field === field &&
          !list("cards").some((c: any) => c.title === x.title),
      ),
    ];
    const c = deck[index % deck.length];
    function review(days: number) {
      submit({
        kind: "cards",
        id: c.owner ? c._id : undefined,
        title: c.title,
        text: c.text || c.brief,
        tag: field,
        pinned: days === 1,
        due: new Date(Date.now() + days * 86400000).toISOString().slice(0, 10),
      });
      turn(false);
      next(index + 1);
    }
    return (
      <section>
        <h2>Flashcards</h2>
        {select}
        {c ? (
          <>
            <button
              className="panel flip"
              key={String(flip)}
              onClick={() => turn(!flip)}
            >
              {flip ? c.text || c.brief : c.title}
            </button>
            <button onClick={() => review(1)}>Difficult · tomorrow</button>
            <button onClick={() => review(4)}>Known · four days</button>
          </>
        ) : (
          <p>All caught up for this field.</p>
        )}
        {form()}
        {rows(list("cards"), true)}
      </section>
    );
  }
  if (["notes", "plans", "bookmarks", "configurations"].includes(page))
    return (
      <section>
        <h2>
          {page === "configurations"
            ? "Saved sessions"
            : page === "plans"
              ? "Study planner"
              : page[0].toUpperCase() + page.slice(1)}
        </h2>
        {page === "plans" && <Calendar planner entries={list("plans")} />}
        <div className="split">
          <div>
            {filter}
            {rows(
              list(page).filter((x: any) =>
                JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
              ),
              true,
            )}
          </div>
          {form()}
        </div>
      </section>
    );
  if (page === "history" || page === "submissions")
    return (
      <section>
        <h2>
          {page === "configurations"
            ? "Saved sessions"
            : page === "plans"
              ? "Study planner"
              : page[0].toUpperCase() + page.slice(1)}
        </h2>
        {rows(page === "history" ? sessions : list("tasks"))}
      </section>
    );
  const stats = finished
    .slice()
    .reverse()
    .map((x: any) => ({
      name: x.title,
      attempted: x.answers.filter((a: any) => a.text).length,
      seconds: x.answers.reduce((n: number, a: any) => n + a.seconds, 0),
    }));
  const days = new Set(
    all
      .filter(
        (x: any) =>
          x.done &&
          ["daily", "mock", "tasks", "interviews", "focus"].includes(x.kind),
      )
      .map((x: any) => x.updatedAt.slice(0, 10)),
  );
  let streak = 0;
  while (
    days.has(
      new Date(Date.now() - streak * 86400000).toISOString().slice(0, 10),
    )
  )
    streak++;
  const pending = all
    .filter(
      (x: any) => !x.done && ["tasks", "interviews", "mock"].includes(x.kind),
    )
    .sort(
      (a: any, b: any) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
  const saved = all.filter(
    (x: any) =>
      !pending.includes(x) && (x.pinned || (!x.done && x.kind === "plans")),
  );
  const seconds = answers.reduce((n: number, a: any) => n + a.seconds, 0);
  const metrics = [
    ["Day streak", streak],
    ["Interviews", list("interviews").length],
    ["Answers", answers.filter((x: any) => x.text).length],
    [
      "Answer time",
      seconds < 60 ? seconds + " sec" : Math.round(seconds / 60) + " min",
    ],
  ];
  return (
    <section className="workspace">
      <div className="work-head">
        <h2>{page === "progress" ? "Your progress" : "Welcome, " + u.name}</h2>
        <Link href="/practice" className="btn lime">
          Practise {u.field}
        </Link>
      </div>
      <dl className="metrics">
        {metrics.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {page !== "progress" && (
        <div className="work-grid">
          <div>
            <h3>Continue practising</h3>
            {pending.length ? (
              pending.map((x: any) => (
                <Link className="continue" key={x._id} href={recordLink(x)}>
                  <div>
                    <span>
                      {x.kind === "tasks"
                        ? "Practical task"
                        : x.kind === "mock"
                          ? "Timed assessment"
                          : x.settings?.type || "Interview"}
                    </span>
                    <h4>{x.title}</h4>
                    <span>
                      {x.paused
                        ? "Paused"
                        : Date.now() > x.deadline
                          ? "Time elapsed"
                          : "In progress"}
                      {x.kind !== "tasks" &&
                        " / " +
                          x.answers.length +
                          " of " +
                          x.settings.count +
                          " completed"}
                    </span>
                  </div>
                  <strong>
                    {!x.paused && Date.now() > x.deadline ? "Open" : "Resume"}{" "}
                    &rarr;
                  </strong>
                </Link>
              ))
            ) : (
              <p>
                Choose a subject to start a session. If you pause it, you can
                return here to pick up where you left off.
              </p>
            )}
          </div>
          <div>
            <h3>Study tools</h3>
            {[
              ["Daily challenge", "daily"],
              ["Explore tasks", "tasks"],
              ["Study planner", "plans"],
              ["Flashcards", "flashcards"],
              ["View progress", "progress"],
            ].map(([title, route]) => (
              <Link className="tool-link" key={route} href={"/" + route}>
                {title}
                <ArrowUpRight
                  size={17}
                  color="var(--lime)"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>
      )}
      {saved.length > 0 && (
        <>
          <h3>Plans and pinned items</h3>
          {rows(saved)}
        </>
      )}
      {stats.length > 1 && (
        <div className="grid two">
          <div>
            <h3>Answers per session</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line dataKey="attempted" stroke="#cefa16" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3>Answer time in seconds</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats}>
                <XAxis dataKey="name" />
                <Tooltip />
                <Bar dataKey="seconds" fill="#cefa16" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {page === "progress" && stats.length > 0 && (
        <Insights sessions={finished} />
      )}
      <div className="work-grid">
        <div>
          <h3>Recent reports</h3>
          {finished.length ? (
            rows(finished.slice(0, 6))
          ) : (
            <p>Finish an interview or mock test to review your answers here.</p>
          )}
        </div>
        <div>
          <h3>Documents</h3>
          {list("documents").length ? (
            rows(list("documents").slice(0, 3))
          ) : (
            <p>
              Use a CV, project report or lecture notes to guide the questions.
            </p>
          )}
          <Link className="btn" href="/documents">
            Manage documents
          </Link>
        </div>
      </div>
    </section>
  );
}
function Preferences() {
  const { u } = useStudio(),
    save = useSave();
  const devices = useQuery({
    queryKey: ["devices"],
    queryFn: () => api("devices"),
  });
  const [mode, setMode] = useState(u.mode),
    [language, setLanguage] = useState(u.language);
  return (
    <>
      <div className="panel">
        <h3>Practice defaults</h3>
        <Select
          label="Language"
          items={["English", "Urdu"]}
          value={language}
          onChange={setLanguage}
        />
        <Select
          label="Answer mode"
          items={["Voice", "Text"]}
          value={mode}
          onChange={setMode}
        />
        <button
          disabled={save.isPending}
          onClick={() =>
            save.mutate({ url: "preferences", data: { mode, language } })
          }
        >
          Save preferences
        </button>
      </div>
      <details>
        <summary>Signed-in devices</summary>
        {devices.error?.message}
        {devices.data?.map((d: any) => (
          <article key={d._id}>
            <div>
              <strong>{d.current ? "This browser" : "Other session"}</strong>
              <p>{d.device || "Unknown browser"}</p>
              <small>Signed in {new Date(d.createdAt).toLocaleString()}</small>
            </div>
            {!d.current && (
              <button
                disabled={save.isPending}
                onClick={() =>
                  save.mutate({ url: "devices/" + d._id, method: "DELETE" })
                }
              >
                Sign out device
              </button>
            )}
          </article>
        ))}
      </details>
    </>
  );
}
function Focus() {
  const save = useSave(),
    [length, change] = useState(25),
    [left, set] = useState(1500),
    [end, start] = useState(0);
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(n);
      if (!n) {
        clearInterval(t);
        start(0);
        save.mutate({
          data: { title: length + " minutes", kind: "focus", done: true },
        });
      }
    }, 300);
    return () => clearInterval(t);
  }, [end]);
  function preset(n: number) {
    start(0);
    change(n);
    set(n * 60);
  }
  return (
    <section>
      <h2>Focus timer</h2>
      <div className="row">
        {[5, 15, 25, 45].map((n) => (
          <button key={n} onClick={() => preset(n)}>
            {n} min
          </button>
        ))}
        <button onClick={() => preset(5)}>Short break</button>
      </div>
      <input
        type="number"
        min="1"
        value={length}
        onChange={(e) => preset(Math.max(1, Number(e.target.value)))}
      />
      <Clock seconds={left} />
      <button
        className="lime"
        disabled={!left}
        onClick={() => start(end ? 0 : Date.now() + left * 1000)}
      >
        {end ? "Pause" : "Start"}
      </button>
    </section>
  );
}
function Documents() {
  const { all, notice } = useStudio(),
    save = useSave(),
    [cv, a] = useState(""),
    [jd, b] = useState(""),
    [progress, set] = useState(""),
    [failed, retry] = useState<File>();
  const docs = all.filter((x: any) => x.kind === "documents");
  function upload(files: File[]) {
    let remaining = files.length;
    let errors = false;
    for (const file of files) {
      const form = new FormData();
      form.append("file", file);
      const r = new XMLHttpRequest();
      r.open("POST", "/api/upload");
      r.upload.onprogress = (e) =>
        set(file.name + " " + Math.round((e.loaded / e.total) * 100) + "%");
      r.onloadend = () => {
        remaining--;
        set("");
        if (r.status !== 200) {
          errors = true;
          notice("Upload failed");
          retry(file);
        }
        if (!remaining && !errors) location.reload();
      };
      r.send(form);
    }
  }
  const words = (id: string): string[] =>
    Array.from(
      new Set<string>(
        (docs.find((x: any) => x._id === id)?.text || "")
          .toLowerCase()
          .match(/[a-z+#]{4,}/g) || [],
      ),
    );
  return (
    <section>
      <h2>Documents</h2>
      <p>
        Review extracted text before attaching it. If Gemini is enabled,
        selected document text and your answers are sent to Gemini for interview
        preparation.
      </p>
      <label
        className="panel"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(Array.from(e.dataTransfer.files));
        }}
      >
        Drop files here or select files · 5 MB each
        <input
          type="file"
          multiple
          onChange={(e) => upload(Array.from(e.target.files || []))}
        />
        {progress}
      </label>
      {failed && (
        <button onClick={() => upload([failed])}>Retry {failed.name}</button>
      )}
      {docs.map((x: any) => (
        <details key={x._id}>
          <summary>{x.title}</summary>
          <pre>{x.text || "No readable text"}</pre>
          <a href={"/api/file/" + x._id}>Download original</a>
          <button
            onClick={() =>
              save.mutate({ url: "records/" + x._id, method: "DELETE" })
            }
          >
            Remove
          </button>
        </details>
      ))}
      {docs.length > 1 && (
        <>
          <h3>Compare keywords</h3>
          <Select
            label="CV"
            items={["Choose", ...docs]}
            value={cv}
            onChange={a}
          />
          <Select
            label="Job description"
            items={["Choose", ...docs]}
            value={jd}
            onChange={b}
          />
          {cv && jd && (
            <>
              <p>
                Shared terms ·{" "}
                {words(jd)
                  .filter((w) => words(cv).includes(w))
                  .join(", ")}
              </p>
              <p>
                Review ·{" "}
                {words(jd)
                  .filter((w) => !words(cv).includes(w))
                  .join(", ")}
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
function Admin() {
  const { id: route = "analytics", notice } = useStudio();
  const id = ["subjects", "roles"].includes(route)
      ? "fields"
      : route === "imports"
        ? "sources"
        : route,
    save = useSave(),
    [page, set] = useState(0),
    [q, query] = useState(""),
    [edit, change] = useState<any>({});
  const url = "admin/" + id;
  const [sort, order] = useState("desc");
  const { data, error } = useQuery({
    queryKey: [url, page, q, sort],
    queryFn: () =>
      api(
        url +
          "?sort=" +
          sort +
          "&page=" +
          page +
          (q ? "&q=" + encodeURIComponent(q) : ""),
      ),
  });
  return (
    <section>
      <h2>Administration</h2>
      {id === "sources" && (
        <button onClick={() => save.mutate({ url: "admin/imports" })}>
          Import for review
        </button>
      )}
      <div className="row">
        {[
          "analytics",
          "users",
          "fields",
          "questions",
          "tasks",
          "mock",
          "cards",
          "sources",
          "logs",
        ].map((k) => (
          <Link key={k} href={"/admin/" + k}>
            {k}
          </Link>
        ))}
      </div>
      <button onClick={() => order(sort === "asc" ? "desc" : "asc")}>
        {sort === "asc" ? "Oldest first" : "Newest first"}
      </button>
      <input placeholder="Filter" onChange={(e) => query(e.target.value)} />
      {error?.message}
      {!["analytics", "users", "logs"].includes(id) && (
        <form
          className="panel"
          key={edit._id}
          onSubmit={(e) => {
            e.preventDefault();
            const b: any = Object.fromEntries(new FormData(e.currentTarget));
            try {
              save.mutate({
                url,
                data: b.items
                  ? { items: JSON.parse(b.items) }
                  : { ...b, id: edit._id },
              });
            } catch {
              notice("Enter a JSON array");
            }
          }}
        >
          <div className="grid">
            {[
              "title",
              "field",
              "subjects",
              "roles",
              "skill",
              "brief",
              "key",
              "choices",
              "source",
              "license",
              "difficulty",
            ].map((k) => (
              <Field
                required={false}
                key={k}
                label={k}
                name={k}
                value={edit[k]}
              />
            ))}
          </div>
          <label>
            <input
              name="published"
              type="checkbox"
              defaultChecked={edit.published}
            />{" "}
            Approved
          </label>
          <textarea
            name="items"
            placeholder="Bulk import JSON array for review"
          />
          <button className="lime">Save</button>
        </form>
      )}
      {data?.map((x: any, i: number) => (
        <article key={i}>
          <pre>{JSON.stringify(x, null, 2)}</pre>
          {id === "users" ? (
            <button
              onClick={() =>
                save.mutate({ url, data: { id: x._id, disabled: !x.disabled } })
              }
            >
              Toggle status
            </button>
          ) : (
            x.slug && (
              <>
                <button
                  onClick={() => {
                    change(x);
                    window.scrollTo(0, 0);
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() =>
                    confirm("Delete entry?") &&
                    save.mutate({ url, data: { id: x._id, remove: true } })
                  }
                >
                  Delete
                </button>
              </>
            )
          )}
        </article>
      ))}
      <button disabled={!page} onClick={() => set(page - 1)}>
        Previous
      </button>
      <button disabled={data?.length !== 25} onClick={() => set(page + 1)}>
        Next
      </button>
    </section>
  );
}
