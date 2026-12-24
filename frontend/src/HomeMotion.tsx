"use client";
import { useEffect, useState } from "react";

import Button from "@mui/material/Button";
import Card from "@mui/material/Card";

const reviews = [
  [
    "Academic viva",
    "Explaining the idea aloud showed me which step I had skipped.",
  ],
  [
    "Job interview",
    "On my second try I could explain why I chose that approach.",
  ],
  [
    "Project defense",
    "The follow-up question helped me connect my design choice to the result.",
  ],
];

export function PracticeReviews() {
  const [index, select] = useState(0);
  const [paused, pause] = useState(false);
  const [engaged, engage] = useState(false);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (!paused && !engaged && !document.hidden && !motion.matches)
        select((i) => (i + 1) % reviews.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, engaged]);
  return (
    <section className="review-section">
      <h2>Practice reviews</h2>
      <Card
        component="div"
        elevation={0}
        className="review-card"
        onMouseEnter={() => engage(true)}
        onMouseLeave={() => engage(false)}
      >
        <span>Sample learner feedback</span>
        <div key={index} className="review-copy">
          <h3>{reviews[index][0]}</h3>
          <blockquote>“{reviews[index][1]}”</blockquote>
        </div>
        <div className="review-controls">
          {reviews.map(([name], i) => (
            <Button
              variant={index === i ? "contained" : "outlined"}
              key={name}
              aria-label={name + " sample review"}
              aria-pressed={index === i}
              onClick={() => {
                select(i);
                pause(true);
              }}
            >
              {i + 1}
            </Button>
          ))}
          <Button
            variant="outlined"
            aria-label={paused ? "Play reviews" : "Pause reviews"}
            onClick={() => pause(!paused)}
          >
            {paused ? "Play" : "Pause"}
          </Button>
        </div>
      </Card>
    </section>
  );
}

export function ScrollReveals() {
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main || typeof IntersectionObserver === "undefined") return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const seen = new WeakSet<Element>();
    const pending = new Set<Element>();
    const active = new Set<Animation>();
    const targets = [
      "main > *",
      "section > *",
      "article > *",
      "form > *",
      ".panel > *",
      ".grid > *",
      ".split > *",
      ".practice-links > *",
      ".row > *",
      "li",
      "tr",
      "fieldset",
      "details",
      "figure",
      "img",
      "blockquote",
      "h1",
      "h2",
      "h3",
      "h4",
      "p",
      "footer > div",
    ].join(",");
    const excluded =
      ".practica-intro,.ticker,.monaco-editor,.recharts-wrapper,[role=dialog],[aria-live],.hero";
    let frame = 0;
    function animateBatch() {
      frame = 0;
      const batch = Array.from(pending).filter(
        (el) =>
          el.isConnected &&
          !el.matches("section, article, form, .grid, .split, .practice-links"),
      );
      pending.clear();
      const travel = reduced.matches ? 12 : 44;
      const start = document.timeline.currentTime;
      const shortGroups = new Set(
        batch.filter(
          (el) => el.getBoundingClientRect().height < innerHeight * 0.85,
        ),
      );
      for (const el of shortGroups) {
        // A visible card carries its contents through the same motion once.
        let parent = el.parentElement;
        while (parent && !shortGroups.has(parent))
          parent = parent.parentElement;
        if (parent || el.contains(document.activeElement)) continue;
        const motion = el.animate(
          [
            { opacity: 0.05, translate: `0 ${travel}px` },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: reduced.matches ? 420 : 950,
            delay: reduced.matches ? 80 : 140,
            fill: "backwards",
            easing: "cubic-bezier(.16,.76,.24,1)",
          },
        );
        if (start !== null) motion.startTime = start;
        active.add(motion);
        motion.onfinish = motion.oncancel = () => {
          active.delete(motion);
        };
      }
    }
    const inView = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            inView.delete(entry.target);
            pending.delete(entry.target);
            continue;
          }
          if (inView.has(entry.target) || entry.intersectionRatio < 0.02)
            continue;
          inView.add(entry.target);
          pending.add(entry.target);
        }
        if (pending.size && !frame) frame = requestAnimationFrame(animateBatch);
      },
      { threshold: [0, 0.02], rootMargin: "0px 0px -2% 0px" },
    );
    function register(el: Element) {
      if (seen.has(el) || el.closest(excluded)) return;
      seen.add(el);
      observer.observe(el);
    }
    const roots = [main, document.querySelector("footer")].filter(
      (el): el is HTMLElement => el !== null,
    );
    for (const root of roots) root.querySelectorAll(targets).forEach(register);
    const changes = new MutationObserver((records) => {
      for (const record of records)
        for (const el of record.addedNodes) {
          if (!(el instanceof Element) || el.closest(excluded)) continue;
          if (el.matches(targets)) register(el);
          el.querySelectorAll(targets).forEach(register);
        }
    });
    for (const root of roots)
      changes.observe(root, { childList: true, subtree: true });
    return () => {
      changes.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const motion of active) motion.cancel();
    };
  }, []);
  return null;
}

export function HomeMotion() {
  return (
    <div className="practica-intro" aria-hidden="true">
      <img src="/practica-mark.png" alt="" />
    </div>
  );
}
