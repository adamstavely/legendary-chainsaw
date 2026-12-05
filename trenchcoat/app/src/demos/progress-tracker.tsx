import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { textButton } from "../demo-kit";

const Dot = ({ color, letter }: { color: string; letter: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <rect width="20" height="20" rx="5" fill={color} />
    <text x="10" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">
      {letter}
    </text>
  </svg>
);

const STEPS: UI.ProgressStep[] = [
  { id: "account", label: "Create your account", done: true },
  { id: "slack", label: "Connect Slack", icon: <Dot color="#4A154B" letter="S" /> },
  { id: "github", label: "Link a GitHub repository", icon: <Dot color="#181717" letter="G" /> },
  { id: "invite", label: "Invite two teammates" },
  { id: "notion", label: "Import docs from Notion", icon: <Dot color="#000000" letter="N" /> },
  { id: "deploy", label: "Ship your first deploy" },
];

// The same tracker as a status list for a job the product runs
const IMPORT: UI.ProgressStep[] = [
  { id: "upload", label: "Upload 1,240 files", done: true },
  { id: "scan", label: "Scan for secrets", state: "failed" },
  { id: "index", label: "Build the search index", state: "pending" },
  { id: "notify", label: "Tell the team" },
];

// A setup guide: groups that unlock in order and fold away when finished
const GROUPS: UI.ProgressGroup[] = [
  {
    id: "basics",
    title: "Set up your store",
    steps: [
      { id: "name", label: "Name your store", done: true },
      { id: "logo", label: "Upload a logo", done: true },
      { id: "domain", label: "Connect a custom domain" },
    ],
  },
  {
    id: "products",
    title: "Add products",
    steps: [
      { id: "first-product", label: "Add your first product" },
      { id: "collection", label: "Create a collection" },
    ],
  },
  {
    id: "launch",
    title: "Get ready to launch",
    steps: [
      { id: "payments", label: "Set up payments" },
      { id: "test-order", label: "Place a test order" },
    ],
  },
];

type Variant = "checklist" | "guide" | "tips";

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ProgressTracker, Kbd } = ui;
  const [variant, setVariant] = useState<Variant>("checklist");
  const [round, setRound] = useState(0);
  const [count, setCount] = useState(STEPS.filter((s) => s.done).length);
  const [log, setLog] = useState("Take an action – the step marks itself done");
  const [closed, setClosed] = useState(false);

  // Tips: each step has one action that marks it done
  const tips: UI.ProgressStep[] = [
    {
      id: "palette",
      label: "Open anything fast",
      description: (
        <>
          Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to jump to any project or doc.
        </>
      ),
      action: "Try it",
      doneLabel: "Tried",
      primary: true,
    },
    { id: "digest", label: "Daily digest", description: "One calm summary each morning.", action: "Turn on", doneLabel: "Enabled" },
    { id: "theme", label: "Match your system", description: "Go dark when your OS does.", action: "Use system", doneLabel: "Following" },
  ];

  const muted = { fontSize: 12, color: "var(--tc-text-muted, light-dark(#646464, #9a9aa1))", textAlign: "center" as const };
  const link = { ...textButton, marginLeft: 6 };
  const pick = (v: Variant) => (
    <button type="button" key={v} onClick={() => setVariant(v)} aria-pressed={variant === v} style={{ ...textButton, fontWeight: variant === v ? 600 : 400 }}>
      {v === "checklist" ? "Checklist" : v === "guide" ? "Setup guide" : "Tips"}
    </button>
  );
  const reset = () => {
    setRound((r) => r + 1);
    setClosed(false);
    setLog("Take an action – the step marks itself done");
  };

  return (
    <div style={{ width: "100%", maxWidth: 360, display: "grid", gap: 12, justifyItems: "center" }}>
      <div style={{ display: "flex", gap: 12 }}>{(["checklist", "guide", "tips"] as const).map(pick)}</div>
      {variant === "checklist" && (
        <>
          <div style={{ width: "100%" }}>
            <ProgressTracker
              title="Getting started"
              steps={STEPS}
              autoPlay
              interval={1800}
              onChange={(steps) => setCount(steps.filter((s) => s.done).length)}
            />
          </div>
          <div style={muted} aria-live="polite">
            {count} of {STEPS.length} done · plays on its own until you tick a step
          </div>
          <div style={{ width: "100%" }}>
            <ProgressTracker title="Import from Drive" steps={IMPORT} readonly doneStyle="plain" />
          </div>
        </>
      )}
      {variant === "guide" &&
        (closed ? (
          <div style={muted}>
            Setup guide hidden.
            <button type="button" onClick={reset} style={link}>
              Show it again
            </button>
          </div>
        ) : (
          <>
            <div style={{ width: "100%" }}>
              <ProgressTracker key={round} title="Setup guide" groups={GROUPS} sequential minimizable closable onClose={() => setClosed(true)} />
            </div>
            <div style={muted}>
              Steps unlock in order; a finished group folds away
              <button type="button" onClick={reset} style={link}>
                Reset
              </button>
            </div>
          </>
        ))}
      {variant === "tips" && (
        <>
          <div style={{ width: "100%" }}>
            <ProgressTracker key={round} title="Tips" steps={tips} doneStyle="plain" fit="wide" onStepAction={(_id, step) => setLog(`${step.label}: ${step.doneLabel}`)} />
          </div>
          <div style={muted} aria-live="polite">
            {log}
            <button type="button" onClick={reset} style={link}>
              Reset
            </button>
          </div>
        </>
      )}
    </div>
  );
}
