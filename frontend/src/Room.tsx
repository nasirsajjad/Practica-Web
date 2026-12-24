"use client";
import { api, Clock, useStudio, useSave, Select } from "./core";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { io } from "socket.io-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic, Volume2 } from "./Iconsax";
import dynamic from "next/dynamic";
const Editor = dynamic(() => import("./Editor"), { ssr: false });
export default function Room() {
  const { id, record } = useStudio();
  const result = useQuery({
    queryKey: ["room", id],
    initialData: record,
    queryFn: () => api("records/" + id),
  });
  if (!result.data) return <p>{result.error?.message || "Opening…"}</p>;
  return <Session key={id + result.data.answers.length} x={result.data} />;
}
function Session({ x }: any) {
  const { notice, tasks, all } = useStudio(),
    save = useSave(),
    client = useQueryClient(),
    s = x.settings;
  const task = x.kind === "tasks",
    mock = x.kind === "mock",
    index = x.answers.length,
    code = x.title === "Peak traffic";
  const [text, set] = useState<string>(x.text || ""),
    [language, lang] = useState(x.language || "JavaScript"),
    [input, stdin] = useState("3 -5 4 2"),
    [output, show] = useState(""),
    [busy, lock] = useState(false),
    [listening, listen] = useState(""),
    [notes, note] = useState(x.tag || ""),
    [attachment, attach] = useState(x.attachment || ""),
    [drawing, draw] = useState(x.drawing || ""),
    [now, time] = useState(x.now),
    [status, statusSet] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    offset = useRef(x.now - Date.now()),
    pending = useRef(Promise.resolve()),
    rec = useRef<any>(null);
  const seconds = Math.max(0, Math.ceil((x.paused || x.deadline - now) / 1000));
  const taskChoice = tasks.find((t: any) => t.field === s.field);
  const url = "action/" + x._id;
  function act(action: string, value = text, to?: string) {
    lock(true);
    rec.current?.stop();
    pending.current = pending.current.then(async () => {
      try {
        const result = await api(url, {
          action,
          index,
          text: value,
          language,
          notes,
          attachment,
          drawing,
        });
        if (result.done)
          location.assign(
            task
              ? s.link
                ? "/interview/" + s.link
                : "/submissions"
              : "/report/" + x._id,
          );
        else if (to) location.assign(to);
        else client.setQueryData(["room", x._id], result);
      } catch (e: any) {
        notice(e.message);
      } finally {
        lock(false);
      }
    });
    return pending.current;
  }
  useEffect(() => {
    if (!task || !drawing) return;
    const image = new Image();
    image.onload = () =>
      canvas.current?.getContext("2d")?.drawImage(image, 0, 0);
    image.src = drawing;
  }, []);
  useEffect(() => {
    if (x.done) return;
    const timer = setInterval(() => time(Date.now() + offset.current), 500);
    const socket = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000",
      { withCredentials: true },
    );
    socket.on("clock", (n) => (offset.current = n - Date.now()));
    socket.on("update", (e) => {
      offset.current = e.now - Date.now();
      if (e.id === x._id && e.action !== "draft") {
        statusSet("Synced");
        if (e.index !== index || e.paused !== x.paused || e.done)
          client.invalidateQueries({ queryKey: ["room", x._id] });
      }
    });
    socket.on("connect", () =>
      client.invalidateQueries({ queryKey: ["room", x._id] }),
    );
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect")
        api("me")
          .then((u) => u && socket.connect())
          .catch(() => {});
    });
    return () => {
      socket.close();
      clearInterval(timer);
      rec.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    if (!seconds && !busy && !x.done) act("end");
  }, [seconds]);
  useEffect(() => {
    if (
      busy ||
      x.done ||
      x.paused ||
      [text, language, notes, drawing, attachment].every(
        (v, i) =>
          v ===
          [
            x.text || "",
            x.language || "JavaScript",
            x.tag || "",
            x.drawing || "",
            x.attachment || "",
          ][i],
      )
    )
      return;
    statusSet("Saving…");
    const timer = setTimeout(() => {
      pending.current = pending.current.then(async () => {
        try {
          await api(url, {
            action: "draft",
            index,
            text,
            language,
            notes,
            drawing,
            attachment,
          });
          statusSet("Draft saved");
        } catch {
          statusSet("Unable to save draft");
        }
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [text, language, notes, drawing, attachment, busy, x.paused]);
  function speak() {
    if (!window.speechSynthesis)
      return notice("Speech playback is unavailable");
    speechSynthesis.cancel();
    const voice = new SpeechSynthesisUtterance(x.question);
    voice.lang = s.language === "Urdu" ? "ur-PK" : "en-US";
    voice.onend = voice.onerror = () => listen("");
    listen("Playing question");
    speechSynthesis.speak(voice);
  }
  function record() {
    if (listening) {
      rec.current?.stop();
      speechSynthesis.cancel();
      listen("");
      return;
    }
    const Recognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Recognition)
      return notice("Speech input unavailable. Type your response below.");
    const r = (rec.current = new Recognition());
    r.lang = s.language === "Urdu" ? "ur-PK" : "en-US";
    r.onresult = (e: any) => set((v) => v + " " + e.results[0][0].transcript);
    r.onend = () => listen("");
    r.onerror = () => notice("Voice unavailable. You can type instead.");
    r.start();
    listen("Recording");
  }
  if (x.done)
    return (
      <section>
        <h2>{x.title}</h2>
        <pre>{x.text}</pre>
        {code && (
          <>
            <h3>Test results</h3>
            {x.answers.length ? (
              x.answers.map((t: any) => (
                <pre key={t.input}>
                  {t.input} · expected {t.expected} · received {t.output} ·{" "}
                  {t.passed ? "Passed" : "Failed"} · {t.time}s
                </pre>
              ))
            ) : (
              <p>No execution results available.</p>
            )}
          </>
        )}
        {x.drawing && <img src={x.drawing} alt="Sketch" />}
        <p>{x.tag}</p>
        {x.attachment && (
          <a href={"/api/file/" + x.attachment}>Download attachment</a>
        )}
      </section>
    );
  return (
    <section className="room">
      <div className="row">
        <small>
          {task ? "Assessment" : mock ? "Mock test" : s.examiner} ·{" "}
          {s.difficulty || "Practice"}
        </small>
        <Clock seconds={seconds} />
        <button
          disabled={busy}
          onClick={() => act(x.paused ? "resume" : "pause")}
        >
          {x.paused ? "Resume" : "Pause"}
        </button>
        <span>{status}</span>
      </div>
      {!x.paused ? (
        <>
          {!task && <progress max={s.count} value={index + 1} />}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <small>
              {task ? x.title : "Question " + (index + 1) + " / " + s.count} ·{" "}
              {x.source}
            </small>
            <h3>{x.question}</h3>
          </motion.div>
          {task ? (
            <>
              <p>
                Submit your solution and explain a key trade-off. Review the
                result before confirming.
              </p>
              {code && (
                <p>
                  Run and submission checks send your code and input to the
                  configured execution service.
                </p>
              )}
              {code ? (
                <>
                  <Select
                    label="Language"
                    items={["JavaScript", "Python", "C++", "Java"]}
                    value={language}
                    onChange={lang}
                  />
                  <Editor
                    theme="vs-dark"
                    height="350px"
                    language={
                      language === "C++" ? "cpp" : language.toLowerCase()
                    }
                    value={text}
                    onChange={(v) => set(v || "")}
                  />
                  <label>
                    Standard input
                    <input
                      value={input}
                      onChange={(e) => stdin(e.target.value)}
                    />
                  </label>
                  <button
                    onClick={async () => {
                      try {
                        const r = await api("run", { input, language, text });
                        show([r.status, r.output, r.time + " s"].join(" · "));
                      } catch (e: any) {
                        show(e.message);
                      }
                    }}
                  >
                    Run code
                  </button>
                  <pre>{output}</pre>
                </>
              ) : (
                <>
                  <textarea
                    placeholder="Your solution, rationale and design links"
                    value={text}
                    onChange={(e) => set(e.target.value)}
                  />
                  <details>
                    <summary>Sketch an idea</summary>
                    <canvas
                      ref={canvas}
                      width={720}
                      height={360}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        const c = e.currentTarget.getContext("2d")!;
                        c.beginPath();
                        c.strokeStyle = "#cefa16";
                        c.lineWidth = 3;
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons !== 1) return;
                        const c = e.currentTarget.getContext("2d")!;
                        c.lineTo(
                          (e.nativeEvent.offsetX * 720) /
                            e.currentTarget.clientWidth,
                          (e.nativeEvent.offsetY * 360) /
                            e.currentTarget.clientHeight,
                        );
                        c.stroke();
                      }}
                      onPointerUp={(e) => draw(e.currentTarget.toDataURL())}
                    />
                  </details>
                </>
              )}
              <label>
                Notes
                <input value={notes} onChange={(e) => note(e.target.value)} />
              </label>
              <label>
                Attachment
                <select
                  value={attachment}
                  onChange={(e) => attach(e.target.value)}
                >
                  <option value="">No file</option>
                  {all
                    .filter((r: any) => r.kind === "documents")
                    .map((r: any) => (
                      <option key={r._id} value={r._id}>
                        {r.title}
                      </option>
                    ))}
                </select>
              </label>
              <a href="/documents" target="_blank">
                Upload a document in another tab
              </a>
              <details>
                <summary>Version history</summary>
                {x.versions.map((v: any) => (
                  <button key={v.at} onClick={() => set(v.text)}>
                    Restore {new Date(v.at).toLocaleString()}
                  </button>
                ))}
              </details>
              <a
                className="btn"
                download="solution.txt"
                href={
                  "data:text/plain;charset=utf-8," + encodeURIComponent(text)
                }
              >
                Export solution
              </a>
              <button
                className="lime"
                disabled={busy || !text.trim()}
                onClick={() =>
                  confirm(
                    "Have you checked your solution and explanation? Submit now?",
                  ) && act("submit")
                }
              >
                Submit solution
              </button>
            </>
          ) : (
            <>
              {mock ? (
                x.choices.map((v: string) => (
                  <button
                    key={v}
                    className={text === v ? "lime" : "btn"}
                    onClick={() => set(v)}
                  >
                    {v}
                  </button>
                ))
              ) : (
                <>
                  <div className="row">
                    <button onClick={speak}>
                      <Volume2 /> Listen again
                    </button>
                    <button
                      className={listening ? "live" : ""}
                      onClick={record}
                    >
                      <Mic />
                      {listening || "Dictate"}
                    </button>
                    <button
                      onClick={() =>
                        save.mutate({
                          data: { kind: "bookmarks", title: x.question },
                        })
                      }
                    >
                      Save question
                    </button>
                    <button
                      onClick={() =>
                        notice(
                          "Explain one assumption, a decision and how you would test its outcome.",
                        )
                      }
                    >
                      Clarify
                    </button>
                  </div>
                  <textarea
                    dir="auto"
                    value={text}
                    placeholder="Talk through your reasoning…"
                    onChange={(e) => set(e.target.value)}
                  />
                </>
              )}
              <div className="row">
                <button
                  className="lime"
                  disabled={busy || !text.trim()}
                  onClick={() => act("answer")}
                >
                  Submit answer
                </button>
                <button disabled={busy} onClick={() => act("answer", "")}>
                  Skip
                </button>
                {!mock && taskChoice && (
                  <button
                    disabled={busy}
                    onClick={async () => {
                      await act(
                        "pause",
                        text,
                        "/tasks/" + taskChoice._id + "?link=" + x._id,
                      );
                    }}
                  >
                    Open task
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => confirm("End this session?") && act("end")}
                >
                  End session
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <h2>Session paused</h2>
      )}
    </section>
  );
}
