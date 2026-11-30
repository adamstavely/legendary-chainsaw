import { useState, type ReactNode } from "react";
import type * as UI from "../../../src/elements/react";
import type { ThinkingSection, ThinkingSource, ThinkingStep } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/** A tiny favicon: a colored rounded square with a letter */
const Fav = ({ letter, color }: { letter: string; color: string }): ReactNode => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <rect width="16" height="16" rx="4" fill={color} />
    <text x="8" y="11.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">
      {letter}
    </text>
  </svg>
);

const src = (label: string, letter: string, color: string, href: string): ThinkingSource => ({
  label,
  icon: <Fav letter={letter} color={color} />,
  href,
});

const steps: ThinkingStep[] = [
  { kind: "step", label: "Understanding the question" },
  {
    kind: "search",
    label: "Searched “heat pump vs gas furnace running cost”",
    activeLabel: "Searching “heat pump vs gas furnace running cost”",
    sources: [
      src("energy.gov", "E", "#2f6bff", "https://www.energy.gov"),
      src("iea.org", "I", "#0f9d58", "https://www.iea.org"),
      src("consumerreports.org", "C", "#d93025", "https://www.consumerreports.org"),
    ],
    moreSources: [
      src("nrel.gov", "N", "#7c4dff", "https://www.nrel.gov"),
      src("wikipedia.org", "W", "#555", "https://en.wikipedia.org/wiki/Heat_pump"),
    ],
  },
  {
    kind: "search",
    label: "Searched “electricity price per kWh 2026”",
    activeLabel: "Searching “electricity price per kWh 2026”",
    sources: [src("eia.gov", "E", "#e37400", "https://www.eia.gov"), src("statista.com", "S", "#1a73e8", "https://www.statista.com")],
  },
  { kind: "step", label: "Comparing yearly costs for a 1,800 sq ft home" },
  { kind: "step", label: "Checking available tax credits" },
];

/* A deep research run at a research institute: drafting a grant report's outline from the sources it finds */
const research: ThinkingStep[] = [
  { kind: "step", label: "Reading the funding call", model: "Claude Haiku" },
  {
    kind: "search",
    label: "Searched the funder's guidance",
    activeLabel: "Searching the funder's guidance",
    model: "Claude Haiku",
    sources: [
      { id: "call", label: "Call for proposals", icon: <Fav letter="F" color="#2f6bff" />, href: "https://example.org/call" },
      { id: "rubric", label: "Scoring rubric", icon: <Fav letter="F" color="#2f6bff" />, href: "https://example.org/rubric" },
    ],
  },
  {
    kind: "search",
    label: "Searched the institute's pilot results",
    activeLabel: "Searching the institute's pilot results",
    model: "Claude Haiku",
    sources: [
      { id: "pilot", label: "Pilot study, 2025", icon: <Fav letter="P" color="#0f9d58" />, href: "https://example.org/pilot" },
      { id: "survey", label: "Field survey", icon: <Fav letter="P" color="#0f9d58" />, href: "https://example.org/survey" },
    ],
    moreSources: [{ id: "budget", label: "Cost sheet", icon: <Fav letter="C" color="#7c4dff" />, href: "https://example.org/costs" }],
  },
  { kind: "step", label: "Drafting the aims and methods", model: "Claude Opus" },
  { kind: "step", label: "Checking the budget against the call", model: "Claude Opus" },
];

/** Each section's sources, and from which step on it's drafted and done */
const outline = [
  { label: "Aims", sources: ["call", "rubric"], drafting: 3, done: 4 },
  { label: "Methods", sources: ["rubric", "pilot", "survey"], drafting: 3, done: 5 },
  { label: "Budget", sources: ["call", "budget"], drafting: 4, done: 6 },
];
const sectionsAt = (progress: number, done: boolean): ThinkingSection[] =>
  outline.map(({ label, sources, drafting, done: at }) => ({ label, sources, state: done || progress >= at ? "done" : progress >= drafting ? "drafting" : "waiting" }));

function Research({ ui }: { ui: typeof UI }) {
  const { ThinkingState } = ui;
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <ThinkingState
        key={run}
        steps={research}
        stepMs={1500}
        variant="summary"
        sections={sectionsAt(progress, done)}
        doneLabel="Report drafted"
        onProgressChange={setProgress}
        onDone={() => setDone(true)}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Point at a source or pick a section to see what feeds what.{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setProgress(0);
            setDone(false);
            setRun(run + 1);
          }}
        >
          Run again
        </button>
      </div>
    </div>
  );
}

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ThinkingState } = ui;
  return (
    <div style={{ width: "100%", maxWidth: 440, display: "grid", gap: 32 }}>
      <ThinkingState steps={steps} stepMs={1300} doneLabel="Ready to answer" loop />
      <Research ui={ui} />
    </div>
  );
}
