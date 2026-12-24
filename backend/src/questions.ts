import { angles } from "./catalog";
const cases: Record<string, string> = {
  "Programming Fundamentals":
    "A running total resets at the start of every loop. Trace a three-item input and correct the scope.",
  "Object-Oriented Programming":
    "Two order subclasses duplicate tax rules but use different currencies. Compare inheritance with composition.",
  "Data Structures and Algorithms":
    "A search box needs prefix matches across one million terms. Compare a trie and a sorted array.",
  "Database Systems":
    "Two checkout transactions both see the last available item. Design a transaction that prevents double sales.",
  "Operating Systems":
    "One worker holds the printer lock while requesting the file lock. Another holds the file lock while requesting the printer. Diagnose the stall.",
  "Computer Networks":
    "Video calls stall while downloads remain fast. Distinguish latency, loss and throughput with measurements.",
  "Web Development":
    "A slow response for an old search term overwrites newer results. Describe how to preserve ordering.",
  "Software Engineering":
    "A change passes unit tests but breaks checkout. Design a contract test for the boundary.",
  "Artificial Intelligence":
    "A route planner revisits states. Compare uniform-cost search with A* on this graph.",
  "Machine Learning":
    "A model excels on training data and fails on new customers. Separate overfitting from data drift.",
  "Computer Vision":
    "A detector misses objects at dusk. Design an evaluation split that isolates lighting.",
  "Information Security":
    "A project member changes teams. Describe how to review and revoke unnecessary access.",
  "Theory of Automata":
    "A parser must recognise nested parentheses. Explain what state it needs as nesting grows.",
  "Compiler Construction":
    "A grammar parses subtraction as right associative. Trace 8 minus 3 minus 2 and correct the grammar.",
  "Cloud Computing":
    "A queue grows during short traffic bursts. Compare scaling by CPU and queue length.",
  "Distributed Systems":
    "An acknowledgement is lost after a write succeeds. Design a retry that avoids duplicates.",
  "System Design":
    "A popular event sells out in seconds. Design admission control and explain consistency guarantees.",
};
const interview = [
  "Describe a time you challenged a requirement and what changed.",
  "A colleague identifies a flaw just before release. What do you do first?",
  "Talk through a decision you reversed after receiving new evidence.",
  "How have you dealt with a disagreement about priorities?",
  "A deadline moves forward a week. What scope do you protect?",
  "Explain how you coached someone through an unfamiliar problem.",
  "Which outcome best demonstrates the impact of your work?",
  "How would you establish success criteria with a new team?",
  "Describe a mistake you took responsibility for.",
  "A stakeholder asks for a guarantee you cannot make. How do you respond?",
];
export function guided(
  s: any,
  i: number,
  base: any,
  doc: string,
  solution: string,
) {
  const focus = s.topic || s.subject || s.field,
    angle = angles[(i + s.offset) % angles.length];
  if (!i && s.retry) return s.retry;
  const section = doc
    ? doc.slice((i * 90) % doc.length, ((i * 90) % doc.length) + 120)
    : "";
  const source = solution
    ? "Your submission begins “" + solution.slice(0, 120) + "”. " + angle
    : section
      ? "In “" +
        section +
        "”, how does the material relate to " +
        focus +
        "? " +
        angle
      : s.type === "Job Interview" || s.type === "HR Interview"
        ? "As a " +
          (s.role || "candidate") +
          ", consider " +
          focus +
          ". " +
          interview[(i + s.offset) % 10]
        : s.type === "Portfolio Review" || s.type === "Project Defense"
          ? "Choose a design decision from your work on " + focus + ". " + angle
          : cases[focus]
            ? cases[focus] + " " + angle
            : "Apply " + focus + ". " + base.title;
  const constraints = [
    "",
    " Address the concern of a sceptical reviewer.",
    " Use a counterexample.",
    " Start with a numerical estimate.",
    " Include a testable prediction.",
  ];
  return (
    (s.type === "Technical Interview" && s.role
      ? "As a " + (s.experience || "") + " " + s.role + ", "
      : "") +
    source +
    constraints[Math.floor(i / 10)] +
    (["Expert", "Advanced"].includes(s.difficulty)
      ? " State the limits of your argument."
      : "")
  );
}
export const explanations: Record<string, string> = {
  Median:
    "The middle ordered value depends on rank, so one extreme observation has limited influence.",
  "Randomised controlled trial":
    "Random assignment reduces systematic differences between treatment and control groups.",
  ROLLBACK:
    "Rollback discards uncommitted changes while commit makes them durable.",
  "Regression testing":
    "Regression tests check whether a change broke behaviour that previously worked.",
  "Bar chart":
    "Bar lengths on a shared baseline support comparison across discrete groups.",
};
