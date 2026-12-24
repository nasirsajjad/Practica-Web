"use client";
import Link from "next/link";
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PolarAngleAxis,
  PolarGrid,
  RadarChart,
  Radar,
} from "recharts";
import { localDate } from "./core";
export function Calendar({ entries, planner = false }: any) {
  const [month, set] = useState(localDate().slice(0, 7));
  const [year, m] = month.split("-").map(Number);
  const n = new Date(year, m, 0).getDate();
  return (
    <div>
      <h3>{planner ? "Deadlines" : "Practice activity"}</h3>
      <input
        aria-label="Month"
        type="month"
        value={month}
        onChange={(e) => e.target.value && set(e.target.value)}
      />
      <div className="calendar">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: n }, (_, i) => {
          const date = month + "-" + String(i + 1).padStart(2, "0");
          const events = entries.filter(
            (x: any) => (planner ? x.due : x.updatedAt.slice(0, 10)) === date,
          );
          return (
            <div
              key={i}
              style={
                i
                  ? {}
                  : { gridColumnStart: new Date(year, m - 1, 1).getDay() + 1 }
              }
              className={events.length ? "marked" : ""}
              title={events.map((x: any) => x.title).join(", ")}
            >
              {i + 1}
              {events.length > 0 && (
                <small>
                  {events.length} {planner ? "due" : "done"}
                </small>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Insights({ sessions }: any) {
  const groups = (key: string) => {
    const totals: Record<string, number> = {};
    for (const s of sessions) {
      const label = s.settings[key] || "Mock";
      totals[label] =
        (totals[label] || 0) + s.answers.filter((a: any) => a.text).length;
    }
    return Object.entries(totals).map(([label, count]) => ({ label, count }));
  };
  const answers = sessions
    .flatMap((s: any) => s.answers)
    .filter((a: any) => a.text);
  const evidence = [
    ["Reasons", /because|since|therefore/i],
    ["Examples", /example|such as|instance/i],
    ["Alternatives", /instead|alternative|versus|whereas/i],
    ["Measures", /\d/],
    ["Testing", /test|verify|validate|check/i],
  ].map(([label, regex]) => ({
    label,
    count: answers.filter((a: any) => (regex as RegExp).test(a.text)).length,
  }));
  const weak = sessions.find((s: any) =>
    s.answers.some((a: any) => !a.text || a.correct === false),
  );
  return (
    <>
      {weak && (
        <Link className="btn" href={"/report/" + weak._id}>
          Revisit skipped or incorrect answers in {weak.title}
        </Link>
      )}
      <div className="grid two">
        {["subject", "difficulty"].map((k) => (
          <div key={k}>
            <h3>Answers by {k}</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={groups(k)}>
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#cefa16" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ))}
        <div>
          <h3>Reasoning signals</h3>
          <p>
            Counts of responses containing English keywords or numbers. These
            counts do not measure correctness.
          </p>
          <ResponsiveContainer width="100%" height={290}>
            <RadarChart data={evidence} outerRadius="60%">
              <PolarGrid />
              <PolarAngleAxis dataKey="label" />
              <Radar
                dataKey="count"
                fill="#cefa16"
                stroke="#cefa16"
                fillOpacity={0.38}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <Calendar entries={sessions} />
      </div>
    </>
  );
}
