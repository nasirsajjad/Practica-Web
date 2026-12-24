"use client";
import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Context,
  api,
  types,
  levels,
  useStudio,
  useSave,
  Field,
  Select,
} from "./core";
import { HomeMotion, PracticeReviews, ScrollReveals } from "./HomeMotion";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  Menu,
  Bell,
  ChevronDown,
  Mic2,
  BookOpen,
  Code2,
  Calendar,
  Bookmark,
  Timer,
  BriefcaseBusiness,
  GraduationCap,
  FolderOpen,
  MonitorPlay,
  LayoutDashboard,
  History,
  Settings,
  ChartNoAxesColumn,
  PencilLine,
  Layers,
  Palette,
  Wrench,
  Microscope,
  ClipboardCheck,
  Compass,
  Map,
  Users,
  Presentation,
  X,
} from "./Iconsax";
import Mic from "./Mic";
import dynamic from "next/dynamic";
const Room = dynamic(() => import("./Room"), {
  ssr: false,
  loading: () => <p>Opening room…</p>,
});
const Tools = dynamic(() => import("./Tools"));
const menu: any = {
  Practice: types,
  Explore: [
    "Degrees",
    "Subjects",
    "Professional Roles",
    "Skill Categories",
    "Learning Paths",
  ],
  Tasks: [
    "Coding Workspace",
    "Design Studio",
    "Business Cases",
    "Engineering Tasks",
    "Research Challenges",
    "Practical Assessments",
  ],
  Resources: [
    "Daily Challenge",
    "Flashcards",
    "Mock Tests",
    "Study Planner",
    "Focus Timer",
    "Documents",
    "Saved Questions",
  ],
  Workspace: [
    "Dashboard",
    "Progress",
    "History",
    "Bookmarks",
    "Saved Sessions",
    "Notes",
    "Submissions",
    "Settings",
  ],
};
const icons: Record<string, (typeof Mic2)[]> = {
  Practice: [
    GraduationCap,
    BriefcaseBusiness,
    Code2,
    Users,
    Presentation,
    Palette,
  ],
  Explore: [GraduationCap, BookOpen, BriefcaseBusiness, Compass, Map],
  Tasks: [
    Code2,
    Palette,
    BriefcaseBusiness,
    Wrench,
    Microscope,
    ClipboardCheck,
  ],
  Resources: [
    Calendar,
    Layers,
    ClipboardCheck,
    Calendar,
    Timer,
    FolderOpen,
    Bookmark,
  ],
  Workspace: [
    LayoutDashboard,
    ChartNoAxesColumn,
    History,
    Bookmark,
    MonitorPlay,
    PencilLine,
    ClipboardCheck,
    Settings,
  ],
};
const paths: any = {
  "Daily Challenge": "daily",
  "Mock Tests": "mock",
  "Study Planner": "plans",
  "Focus Timer": "focus",
  "Saved Questions": "bookmarks",
  "Saved Sessions": "configurations",
};
const navPages: Record<string, string> = {
  Practice: "/practice",
  Explore: "/catalog",
  Tasks: "/tasks",
  Resources: "/resources",
  Workspace: "/workspace",
};
const link = (k: string, t: string) =>
  k === "Practice"
    ? "/practice?type=" + encodeURIComponent(t)
    : k === "Explore"
      ? "/catalog?view=" + encodeURIComponent(t)
      : k === "Tasks"
        ? "/tasks?group=" + encodeURIComponent(t)
        : "/" + (paths[t] || t.toLowerCase());
function UrlQuerySync({
  onChange,
}: {
  onChange: (params: URLSearchParams) => void;
}) {
  const search = useSearchParams();
  const value = search.toString();
  useEffect(() => {
    onChange(new URLSearchParams(value));
  }, [value, onChange]);
  return null;
}

export default function Studio({ path, user, records, record, catalog }: any) {
  const [page, id] = path.split("/"),
    [open, set] = useState(""),
    [msg, notice] = useState(""),
    [search, find] = useState(""),
    [params, query] = useState(new URLSearchParams());
  const keyboardMenu = useRef<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }
  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      set("");
      closeTimer.current = null;
    }, 240);
  }
  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) {
      returnTo.current?.focus({ preventScroll: true });
      returnTo.current = null;
      keyboardMenu.current = null;
      find("");
      return;
    }
    if (open in menu && keyboardMenu.current !== open) return;
    keyboardMenu.current = null;
    if (!returnTo.current && document.activeElement instanceof HTMLElement)
      returnTo.current = document.activeElement;
    const pop = document.querySelector(".pop");
    const initial =
      pop?.querySelector<HTMLElement>("input") ||
      pop?.querySelector<HTMLElement>(".grid a, :scope > button, :scope > a");
    initial?.focus({ preventScroll: true });
  }, [open]);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api("session"),
    initialData: user,
  });
  const lib = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api("catalog"),
    initialData: catalog,
    staleTime: 120000,
  });
  const history = useQuery({
    queryKey: ["records"],
    queryFn: () => api("records"),
    initialData: records,
    enabled: !!me.data && page !== "admin",
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        set("Search");
      }
      if (e.key === "Escape") set("");
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => notice(""), 4500);
      return () => clearTimeout(t);
    }
  }, [msg]);
  const u = me.data,
    all: any[] = history.data || [],
    items: any[] = lib.data || [],
    fields = items.filter((x) => x.kind === "fields"),
    tasks = items.filter((x) => x.kind === "tasks");
  const account = ["register", "login", "forgot", "reset", "verify"].includes(
    page,
  );
  const locked =
    !["", "catalog", "practice", "tasks", "resources"].includes(page) &&
    !(page === "workspace" && !id) &&
    !account &&
    !u;
  const matches =
    open !== "Search"
      ? []
      : [
          ...fields.flatMap((f) =>
            [f.title, ...f.subjects, ...f.roles].map((t) => [
              t,
              "/practice?field=" +
                encodeURIComponent(f.title) +
                "&choice=" +
                encodeURIComponent(t),
            ]),
          ),
          ...tasks.map((t) => [t.title, "/tasks/" + t._id]),
          ...all.map((t) => [t.title, recordLink(t)]),
        ]
          .filter(([t]) => t.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 25);
  const error = lib.error || me.error || history.error;
  function openNav(name: string, button: HTMLButtonElement, pointer: boolean) {
    cancelClose();
    keyboardMenu.current = pointer ? null : name;
    returnTo.current = pointer ? null : button;
    if (!pointer && name === open)
      document.querySelector<HTMLElement>(".pop .grid a")?.focus();
    document.documentElement.style.setProperty(
      "--menu-left",
      (button.closest(".nav-item") || button).getBoundingClientRect().left +
        "px",
    );
    set(name);
  }
  const focused = page === "interview" || (page === "workspace" && !!id);
  return (
    <Context.Provider
      value={{ u, all, fields, tasks, items, id, page, params, notice, record }}
    >
      <Suspense fallback={null}>
        <UrlQuerySync onChange={query} />
      </Suspense>
      <header>
        <Link className="logo" href="/">
          <img src="/practica-mark.png" width="38" height="38" alt="" />
          Practica
        </Link>
        {!focused && (
          <nav
            onPointerEnter={cancelClose}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse" && open in menu) scheduleClose();
            }}
          >
            {Object.keys(menu).map((k) => (
              <div
                key={k}
                className={"nav-item" + (open === k ? " nav-open" : "")}
                onPointerEnter={(event) => {
                  const toggle = event.currentTarget.querySelector("button");
                  if (event.pointerType === "mouse" && toggle)
                    openNav(k, toggle, true);
                }}
              >
                <Link
                  href={navPages[k]}
                  prefetch={false}
                  onClick={() => {
                    cancelClose();
                    returnTo.current = null;
                    set("");
                  }}
                >
                  {k}
                </Link>
                <button
                  aria-label={k + " menu"}
                  aria-expanded={open === k}
                  onClick={(event) =>
                    openNav(k, event.currentTarget, event.detail > 0)
                  }
                >
                  <ChevronDown size={13} />
                </button>
              </div>
            ))}
          </nav>
        )}
        <div className="row">
          <button
            aria-label="Search"
            onClick={() => {
              find("");
              set("Search");
            }}
          >
            <Search size={19} />
          </button>
          {u ? (
            <>
              <button
                aria-label="Notifications"
                onClick={() => set("Notifications")}
              >
                <Bell size={18} />
              </button>
              <Link className="avatar" href="/settings">
                {u.name[0]}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="btn lime desktop" href="/register">
                Get started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => set("Menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            className="shade"
            key="menu-shade"
            onClick={() => {
              cancelClose();
              set("");
            }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.21 }}
          >
            <motion.div
              key={open}
              initial={{ opacity: 0, scaleY: 0.96 }}
              animate={{ opacity: 1, scaleY: 1 }}
              exit={{ opacity: 0, scaleY: 0.82 }}
              style={{ transformOrigin: "top center" }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onPointerEnter={cancelClose}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && open in menu) scheduleClose();
              }}
              className={
                open in menu ? "panel pop navigation-pop" : "panel pop"
              }
              aria-label={open}
              role="region"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="menu-title">
                <strong>{open}</strong>
                <button aria-label="Close menu" onClick={() => set("")}>
                  <X size={18} />
                </button>
              </div>
              {open === "Search" ? (
                <>
                  <input
                    aria-label="Search subjects, roles and your workspace"
                    placeholder="Search subjects, roles and your workspace"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                  {matches.map(([t, l], i) => (
                    <Link key={i} href={l}>
                      {t}
                    </Link>
                  ))}
                  {!matches.length && "No matches"}
                </>
              ) : open === "Notifications" ? (
                <>
                  {!u?.verified && (
                    <Link href="/settings">Verify your email</Link>
                  )}
                  {all
                    .filter((x) => x.kind === "plans" && !x.done)
                    .map((x) => (
                      <Link key={x._id} href="/plans">
                        {x.title} · {x.due}
                      </Link>
                    ))}
                  <Link href="/history">View practice activity</Link>
                </>
              ) : open === "Menu" ? (
                Object.keys(menu).map((k) => (
                  <button key={k} onClick={() => set(k)}>
                    {k}
                  </button>
                ))
              ) : (
                <div className="grid">
                  {menu[open]?.map((t: string, i: number) => {
                    const Icon = icons[open][i];
                    return (
                      <Link
                        key={t}
                        href={link(open, t)}
                        prefetch={false}
                        onClick={() => {
                          cancelClose();
                          returnTo.current = null;
                          set("");
                        }}
                      >
                        <Icon size={19} />
                        {t}
                      </Link>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
      <ScrollReveals />
      <main>
        {page && (
          <small>
            <Link href="/">Practica</Link> / {page}{" "}
            {id && " / " + (record?.title || id)}
          </small>
        )}
        {error ? (
          <div className="panel">
            Unable to load data.{" "}
            <button onClick={() => location.reload()}>Retry</button>
          </div>
        ) : !page ? (
          <Home search={() => set("Search")} />
        ) : page === "resources" || (page === "workspace" && !id) ? (
          <SectionDirectory
            group={page === "resources" ? "Resources" : "Workspace"}
          />
        ) : me.isPending ||
          (lib.isPending && (!account || page === "register")) ||
          (history.isLoading &&
            !!u &&
            !["catalog", "tasks"].includes(page) &&
            !account) ? (
          <div className="skeleton">Loading studio…</div>
        ) : account || locked ? (
          <Account mode={locked ? "login" : page} />
        ) : page === "practice" ? (
          <Builder key={params.toString()} />
        ) : page === "catalog" ? (
          params.get("view") ? (
            <Catalogue />
          ) : (
            <SectionDirectory group="Explore" />
          )
        ) : focused ? (
          <Room />
        ) : (
          <Tools />
        )}
      </main>
      {!focused && (
        <footer className="studio-footer">
          {[
            [
              "Practice",
              [
                ["Academic viva", "/practice?type=Academic%20Viva"],
                ["Job interview", "/practice?type=Job%20Interview"],
              ],
            ],
            ["Explore", [["Fields and roles", "/catalog"]]],
            ["Tasks", [["Practical assessments", "/tasks"]]],
            [
              "Resources",
              [
                ["Flashcards", "/flashcards"],
                ["Daily challenge", "/daily"],
              ],
            ],
            [
              "Workspace",
              [
                ["Dashboard", "/dashboard"],
                ["History", "/history"],
              ],
            ],
          ].map(([group, entries]) => (
            <div key={String(group)}>
              <strong>{String(group)}</strong>
              {(entries as string[][]).map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </footer>
      )}
    </Context.Provider>
  );
}
export const recordLink = (x: any) =>
  x.kind === "tasks"
    ? "/workspace/" + x._id
    : ["interviews", "mock"].includes(x.kind)
      ? (x.done ? "/report/" : "/interview/") + x._id
      : x.kind === "configurations"
        ? "/practice?saved=" + x._id
        : x.kind === "cards"
          ? "/flashcards"
          : "/" + x.kind;
function Home({ search }: any) {
  const [i, choose] = useState(0),
    { u, all, fields } = useStudio();
  const labels = ["Student", "Job Seeker", "Presenter"];
  const active = all.find(
    (x: any) => !x.done && ["interviews", "tasks", "mock"].includes(x.kind),
  );
  return (
    <>
      <HomeMotion />
      <section
        className="hero"
        onPointerMove={(e) =>
          e.currentTarget.style.setProperty("--x", e.clientX + "px")
        }
      >
        <div className="hero-copy">
          <div className="tabs" role="group" aria-label="Practice goal">
            {labels.map((x, j) => (
              <button
                key={x}
                aria-pressed={j === i}
                className={j === i ? "selected" : ""}
                onClick={() => choose(j)}
              >
                {x}
              </button>
            ))}
          </div>
          <h1>
            {["Own your", "Land your", "Defend your"][i]}
            <br />
            <em>{["next viva", "next role", "big idea"][i]}</em>
            <span>.</span>
          </h1>
          <p>
            {
              [
                "Pick a subject, answer viva questions aloud or in writing, then review the answers you want to improve.",
                "Choose a role and rehearse technical and behavioural questions. Use your CV to practise talking about past work.",
                "Walk through a project or portfolio. Practise explaining what you chose, what you ruled out and why.",
              ][i]
            }
          </p>
          <div className="row">
            <a className="btn lime" href="#builder">
              Start practice <ArrowRight size={18} />
            </a>
            <Link className="btn" href="/dashboard">
              Open workspace
            </Link>
          </div>
          <button className="muted" onClick={search}>
            <Search size={17} />
            Search subjects and roles <kbd>Ctrl K</kbd>
          </button>
        </div>
        <div className="art">
          <Mic />
        </div>
      </section>
      <div
        className="ticker"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") {
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.dataset.held = "true";
          }
        }}
        onLostPointerCapture={(e) => {
          delete e.currentTarget.dataset.held;
        }}
      >
        <div className="formats-track">
          {[0, 1].map((n) => (
            <div key={n} aria-hidden={n === 1 || undefined}>
              {[
                "Academic Viva",
                "Job Interview",
                "Project Defense",
                "Coding Tasks",
                "Case Studies",
                "Portfolio Review",
                "Mock Assessments",
                "Technical Interviews",
              ].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
      {u && (
        <section>
          <h2>Welcome, {u.name}</h2>
          <Link href="/progress">
            {all.filter((x: any) => x.done && x.kind === "interviews").length}{" "}
            completed interviews →
          </Link>
          {active && (
            <Link className="btn" href={recordLink(active)}>
              Continue {active.title}
            </Link>
          )}
        </section>
      )}
      {fields.length > 0 && <Builder key={i} initial={types[[0, 1, 4][i]]} />}
      <section>
        <h2>
          {
            [
              "Prepare for your viva",
              "Plan your interview",
              "Review your presentation",
            ][i]
          }
        </h2>
        <div className="practice-links">
          {[
            ...[
              [types[0], types[4]],
              [types[1], types[2]],
              [types[4], types[5]],
            ][i],
            "Explore tasks",
            "Daily Challenge",
            "Flashcards",
            "Mock Tests",
          ].map((t, j) => {
            const category =
              j < 2 ? "Practice" : j === 2 ? "Tasks" : "Resources";
            const Icon =
              j === 2 ? Code2 : icons[category][menu[category].indexOf(t)];
            const description: Record<string, string> = {
              "Academic Viva": "Explain a concept to an examiner.",
              "Project Defense": "Justify a decision from your project.",
              "Job Interview": "Rehearse examples from your experience.",
              "Technical Interview": "Reason through a technical problem.",
              "Portfolio Review": "Explain the choices behind your work.",
              "Explore tasks": "Build a solution from a practical brief.",
              "Daily Challenge": "Try today's prompt in your field.",
              Flashcards: "Review the cards you found difficult.",
              "Mock Tests": "Answer five questions in five minutes.",
            };
            return (
              <Link key={t} href={j === 2 ? "/tasks" : link(category, t)}>
                <Icon size={22} />
                <span>
                  <strong>{t}</strong>
                  <span>{description[t]}</span>
                </span>
                <ArrowUpRight size={17} />
              </Link>
            );
          })}
        </div>
        <Link className="btn" href="/catalog">
          Explore by field
        </Link>
      </section>
      <PracticeReviews />
      <section>
        <h2>How Practica works</h2>
        <p>
          Choose a subject and examiner. Respond by voice or text, then use your
          report to decide what to rehearse next.
        </p>
        {[
          ["Do I need a microphone?", "No. You can type every response."],
          [
            "Can I come back later?",
            "Pause your interview and reopen it from History.",
          ],
          [
            "How are answers evaluated?",
            "Mock tests use an answer key. Interviews label each response with its evaluation method. Structure checks do not measure factual accuracy.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
function Account({ mode }: any) {
  const { fields, notice, page } = useStudio(),
    [busy, set] = useState(false);
  const signup = mode === "register",
    password = !["verify", "forgot"].includes(mode);
  const title = (
    {
      register: "Create account",
      login: "Sign in",
      forgot: "Request password reset",
      reset: "Reset password",
      verify: "Verify email",
    } as any
  )[mode];
  return (
    <form
      className="panel narrow"
      onSubmit={async (e) => {
        e.preventDefault();
        const b: any = Object.fromEntries(new FormData(e.currentTarget));
        if (b.confirm && b.confirm !== b.password)
          return notice("Passwords must match");
        set(true);
        try {
          await api(mode, { ...b, token: location.hash.slice(1) });
          if (mode === "forgot")
            notice("If the account exists, check your inbox.");
          else
            location.assign(
              mode === "login" && page !== "login"
                ? location.pathname + location.search
                : mode === "reset"
                  ? "/login"
                  : location.search === "?setup=1"
                    ? "/practice?restore=1"
                    : "/dashboard",
            );
        } catch (e: any) {
          notice(e.message);
        } finally {
          set(false);
        }
      }}
    >
      <h2>{title}</h2>
      {signup && <Field label="Full name" name="name" />}
      {!["reset", "verify"].includes(mode) && (
        <Field label="Email" name="email" type="email" />
      )}
      {password && (
        <Field
          label="Password"
          type="password"
          name="password"
          minLength={10}
        />
      )}
      {signup && (
        <>
          <Field label="Confirm password" type="password" name="confirm" />
          <Field label="Background" name="background" />
          <label>
            Field
            <select name="field">
              {fields.map((f: any) => (
                <option key={f.title}>{f.title}</option>
              ))}
            </select>
          </label>
          <label>
            Experience
            <select name="level">
              {levels.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {mode === "login" && (
        <label>
          <input type="checkbox" name="remember" /> Remember me
        </label>
      )}
      <button className="lime" disabled={busy}>
        {title}
      </button>
      {mode === "login" && (
        <div className="row">
          <Link href="/register">Create account</Link>
          <Link href="/forgot">Forgot password?</Link>
        </div>
      )}
    </form>
  );
}
function Builder({ initial }: any) {
  const { fields, u, params, all, notice } = useStudio(),
    save = useSave();
  const f =
      fields.find((f: any) => f.title === (params.get("field") || u?.field)) ||
      fields[0],
    choice = params.get("choice");
  const [starting, begin] = useState(false);
  const [s, set] = useState<any>({
    type: initial || params.get("type") || types[0],
    field: f.title,
    subject: f.subjects.includes(choice) ? choice : f.subjects[0],
    role: f.roles.includes(choice) ? choice : f.roles[0],
    experience: u?.level || levels[0],
    level: "Graduate",
    difficulty: "Adaptive",
    examiner: "Professional",
    count: 5,
    minutes: 15,
    language: u?.language || "English",
    mode: u?.mode || "Text",
    ...all.find((x: any) => x._id === params.get("saved"))?.settings,
    ...(params.has("restore")
      ? JSON.parse(sessionStorage.getItem("setup") || "{}")
      : {}),
  });
  const invalid = ![s.count, s.minutes].every(
    (v, i) =>
      Number.isInteger(Number(v)) &&
      Number(v) > 0 &&
      Number(v) <= (i === 0 ? 50 : 240),
  );
  const field = fields.find((x: any) => x.title === s.field) || f;
  function select(k: string, label: string, items: any[]) {
    return (
      <Select
        label={label}
        items={items}
        value={s[k]}
        onChange={(v: string) => {
          const next = fields.find((x: any) => x.title === v);
          set({
            ...s,
            [k]: v,
            ...(k === "field"
              ? { subject: next.subjects[0], role: next.roles[0] }
              : {}),
          });
        }}
      />
    );
  }
  return (
    <section id="builder" className="builder">
      <h2>Build a session</h2>
      <div className="split">
        <div className="setup">
          <fieldset>
            <legend>What do you want to practise?</legend>
            <div className="grid two">
              {select("type", "Practice", types)}
              {select(
                "field",
                "Field",
                fields.map((x: any) => x.title),
              )}
              {select("subject", "Subject", field.subjects)}
              {select("role", "Target role", field.roles)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Level and examiner</legend>
            <div className="grid two">
              {select("level", "Academic level", [
                "First year",
                "Second year",
                "Third year",
                "Final year",
                "Graduate",
                "Master's",
                "PhD",
              ])}
              {select("experience", "Experience", levels)}
              {select("difficulty", "Difficulty", [
                "Beginner",
                "Intermediate",
                "Advanced",
                "Expert",
                "Adaptive",
              ])}
              {select("examiner", "Examiner", [
                "Supportive",
                "Professional",
                "Strict",
                "Analytical",
                "Challenging",
                "External examiner",
                "Technical interviewer",
                "HR recruiter",
                "Research supervisor",
                "Panel interview",
              ])}
            </div>
          </fieldset>
          <fieldset>
            <legend>Format and timing</legend>
            <div className="grid two">
              {select("mode", "Answer mode", ["Voice", "Text"])}
              {select("language", "Language", ["English", "Urdu"])}
              {["count", "minutes"].map((k, i) => (
                <label key={k}>
                  {["Questions", "Minutes"][i]}
                  <input
                    type="number"
                    min={1}
                    max={i === 0 ? 50 : 240}
                    required
                    value={s[k] ?? ""}
                    onChange={(e) => set({ ...s, [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label>
            Topic (optional)
            <input
              placeholder="Narrow the subject to a specific question or idea"
              value={s.topic || ""}
              onChange={(e) => set({ ...s, topic: e.target.value })}
            />
          </label>
          <details
            className="attachments"
            open={!!(s.document || s.cv || s.job) || undefined}
          >
            <summary>Reference documents</summary>
            <Link href="/documents">Manage documents</Link>
            {["document", "cv", "job"].map((key, i) => (
              <label key={key}>
                {["Reference document", "CV", "Job description"][i]}
                <select
                  value={s[key] || ""}
                  onChange={(e) => set({ ...s, [key]: e.target.value })}
                >
                  <option value="">None</option>
                  {all
                    .filter((x: any) => x.kind === "documents")
                    .map((x: any) => (
                      <option key={x._id} value={x._id}>
                        {x.title}
                      </option>
                    ))}
                </select>
              </label>
            ))}
          </details>
        </div>
        <aside className="panel session-summary">
          <div className="summary-art">
            <Mic />
          </div>
          <small>{s.type}</small>
          <h3>{s.subject}</h3>
          <dl>
            {[
              ["Examiner", s.examiner],
              ["Difficulty", s.difficulty],
              ["Response", s.mode + " \u00b7 " + s.language],
              [
                "Session",
                s.count +
                  " question" +
                  (Number(s.count) === 1 ? "" : "s") +
                  " \u00b7 " +
                  s.minutes +
                  " min",
              ],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {invalid && (
            <p role="alert">
              Choose 1 to 50 questions and 1 to 240 whole minutes.
            </p>
          )}
          <div className="row">
            <button
              disabled={invalid || save.isPending || starting}
              className="lime"
              onClick={async () => {
                if (!u) {
                  sessionStorage.setItem("setup", JSON.stringify(s));
                  return location.assign("/login?setup=1");
                }
                begin(true);
                try {
                  const r = await api("interviews", s);
                  location.assign("/interview/" + r._id);
                } catch (e: any) {
                  notice(e.message);
                  begin(false);
                }
              }}
            >
              {starting ? "Opening…" : "Begin session"}
            </button>
            {u && (
              <button
                disabled={invalid || save.isPending}
                onClick={() =>
                  save.mutate({
                    data: {
                      kind: "configurations",
                      title: s.subject,
                      settings: s,
                      pinned: true,
                    },
                  })
                }
              >
                Save & pin
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
function SectionDirectory({
  group,
}: {
  group: "Explore" | "Resources" | "Workspace";
}) {
  const descriptions: Record<string, string> = {
    Degrees: "Explore academic disciplines and their practice topics.",
    Subjects: "Find subject-focused viva questions.",
    "Professional Roles": "Choose a role for interview preparation.",
    "Skill Categories": "Discover practical skills and field challenges.",
    "Learning Paths": "Explore subjects and roles for your chosen field.",
    "Daily Challenge": "Practise a new question each day.",
    Flashcards: "Review concepts and revisit difficult prompts.",
    "Mock Tests": "Rehearse under a timed format.",
    "Study Planner": "Organize your upcoming study sessions.",
    "Focus Timer": "Set aside focused practice time.",
    Documents: "Access your practice materials.",
    "Saved Questions": "Return to questions you bookmarked.",
    Dashboard: "Overview of your practice activity.",
    Progress: "Review your development over time.",
    History: "Return to completed practice sessions.",
    Bookmarks: "Find your saved topics and tasks.",
    "Saved Sessions": "Resume or reuse saved session settings.",
    Notes: "Keep track of feedback and reflections.",
    Submissions: "Review finished practical assessments.",
    Settings: "Manage your account and preferences.",
  };
  return (
    <section>
      <h2>{group}</h2>
      <div className="grid section-directory">
        {menu[group].map((item: string, index: number) => {
          const Icon = icons[group][index];
          return (
            <Link
              className="panel"
              key={item}
              href={link(group, item)}
              prefetch={false}
            >
              <Icon size={23} />
              <h3>{item}</h3>
              <p>{descriptions[item]}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Catalogue() {
  const { fields, params } = useStudio();
  const [q, set] = useState("");
  const view = params.get("view") || "Explore by field";
  const subjectsOnly = view === "Subjects";
  const rolesOnly = view === "Professional Roles";
  return (
    <section>
      <h2>{view}</h2>
      <input
        placeholder="Filter fields, subjects and roles"
        onChange={(e) => set(e.target.value)}
      />
      <div className="grid explore-field-cards">
        {fields
          .filter((x: any) =>
            JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
          )
          .map((x: any) => (
            <details key={x.title} className="panel">
              <summary>
                <span className="field-card-title">
                  {view === "Skill Categories" ? x.skill : x.title}
                </span>
                <small>{view === "Skill Categories" ? x.title : x.skill}</small>
              </summary>
              <p>
                {rolesOnly
                  ? "Choose a role and practise a job interview."
                  : subjectsOnly
                    ? "Choose a subject and practise an academic viva."
                    : "Practise " +
                      x.skill +
                      ", then complete the field challenge."}
              </p>
              <div className="row">
                {(rolesOnly
                  ? x.roles
                  : subjectsOnly
                    ? x.subjects
                    : [...x.subjects, ...x.roles]
                ).map((t: string) => (
                  <Link
                    className="btn"
                    key={t}
                    href={
                      "/practice?field=" +
                      encodeURIComponent(x.title) +
                      "&choice=" +
                      encodeURIComponent(t) +
                      (rolesOnly
                        ? "&type=Job%20Interview"
                        : subjectsOnly
                          ? "&type=Academic%20Viva"
                          : "")
                    }
                  >
                    {t}
                  </Link>
                ))}
              </div>
            </details>
          ))}
      </div>
    </section>
  );
}
