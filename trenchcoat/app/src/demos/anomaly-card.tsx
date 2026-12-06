import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { AnomalyAction, AnomalyCause, AnomalyEvidence, AnomalyPoint, AnomalySegment } from "../../../src/elements/react/anomaly-card";
import { caption, textButton } from "../demo-kit";

/*
 * Two anomalies at a fictional research institute: a spend spike (a parser change made the invoice matcher retry every
 * invoice) and a drop in a judge score on live chats after a prompt change.
 */

/** A small deterministic noise, so the demo looks the same every time */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const DAY = 86_400_000;
const START = Date.UTC(2026, 10, 1);

/* ---------- The cost spike ---------- */
const SPEND: AnomalyPoint[] = Array.from({ length: 14 }, (_, i) => {
  const expected = 400 + Math.round(Math.sin(i / 2) * 20);
  const value = i === 13 ? 1640 : Math.round(expected * (0.88 + noise(i + 3) * 0.24));
  return { at: START + i * DAY, value, expected, low: Math.round(expected * 0.85), high: Math.round(expected * 1.15) };
});
const COST_CAUSES: AnomalyCause[] = [
  { id: "invoice", kind: "Agent", name: "Invoice matcher", share: 0.78, note: "Retried every invoice up to 6 times after Thursday's parser change" },
  { id: "large-1", kind: "Model", name: "large-1", share: 0.15, note: "Long contexts on the retries" },
  { id: "ledger", kind: "API key", name: "ledger-sync key", share: 0.07 },
];
const RUNS: AnomalyEvidence[] = [
  { id: "r1", label: "Run 8f2c · Invoice matcher", detail: "large-1 · 412k tokens · 6 retries", value: 38, at: START + 13 * DAY + 9.5 * 3_600_000 },
  { id: "r2", label: "Run 77b1 · Invoice matcher", detail: "large-1 · 389k tokens · 6 retries", value: 35, at: START + 13 * DAY + 10.2 * 3_600_000 },
  { id: "r3", label: "Run 0c9e · Invoice matcher", detail: "large-1 · 301k tokens · 5 retries", value: 27, at: START + 13 * DAY + 11 * 3_600_000 },
];
const LIMIT: AnomalyAction[] = [{ id: "limit", label: "Set a limit on Invoice matcher" }];

/* ---------- The quality drop ---------- */
const DROP = START + 9 * DAY;
const SCORES: AnomalyPoint[] = Array.from({ length: 14 }, (_, i) => {
  const value = Math.round(((i < 9 ? 4.4 : 3.7) + (noise(i + 11) - 0.5) * 0.2) * 100) / 100;
  return { at: START + i * DAY, value, expected: 4.4, low: 4.2, high: 4.6 };
});
const PROMPT: AnomalyCause = { id: "v14", kind: "Prompt", name: "Prompt v13 → v14", at: DROP, confidence: "high", note: "Went live the day scores fell; failing answers skip the policy citation" };
const QUOTES: AnomalyEvidence[] = [
  { id: "c1", label: "You can claim £60 a night for hotels in London.", detail: "Judge: the limit is £120", quote: true },
  { id: "c2", label: "Receipts aren't needed for anything under £50.", detail: "Judge: receipts are always needed", quote: true },
];
const TOPICS: AnomalySegment[] = [
  { id: "travel", label: "Travel policy", share: 0.46 },
  { id: "leave", label: "Leave", share: 0.27 },
  { id: "refunds", label: "Refunds", share: 0.14 },
];
const ROLLBACK: AnomalyAction[] = [
  {
    id: "rollback",
    label: "Roll back to v13",
    status: "rolled-back",
    done: "Live chats are back on v13. Scores from here show whether it recovers.",
    tone: "danger",
    confirm: { items: ["The instructions go back to v13", "Chats already answered keep their answers"] },
  },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { AnomalyCard } = ui;
  const [kind, setKind] = useState<"cost" | "quality">("cost");
  const [note, setNote] = useState<string | null>(null);
  const swap = () => {
    setKind((k) => (k === "cost" ? "quality" : "cost"));
    setNote(null);
  };
  return (
    <div style={{ width: "100%", maxWidth: 680, display: "grid", gap: 8 }}>
      {kind === "cost" ? (
        <AnomalyCard
          key="cost"
          title="Cost spike"
          description="Research institute workspace"
          metric="Spend"
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          labels={{ chart: "Daily spend", share: "of the extra cost" }}
          series={SPEND}
          causes={COST_CAUSES}
          evidence={RUNS}
          actions={LIMIT}
          locale="en-US"
          onAction={(_, a) => setNote(`${a.label}.`)}
          onInvestigate={() => setNote("Opened the spike's runs.")}
          onEvidenceOpen={(_, ev) => setNote(`Opened ${ev.label}.`)}
          onStatusChange={(s) => setNote(s === "expected" ? "Marked as expected." : "Back to open.")}
        />
      ) : (
        <AnomalyCard
          key="quality"
          title="Quality drop"
          description="Policy assistant · 1,284 chats scored since the drop"
          metric="Correctness"
          at={DROP}
          labels={{ chart: "Daily mean score", segments: "Where it fails", segmentShare: "of failing chats", dismiss: "Dismiss as expected" }}
          statusLabels={{ "rolled-back": "Rolled back to v13", expected: "Dismissed" }}
          series={SCORES}
          causes={[PROMPT]}
          evidence={QUOTES}
          segments={TOPICS}
          actions={ROLLBACK}
          locale="en-GB"
          onAction={() => setNote("Rolled back to v13.")}
          onInvestigate={() => setNote("Opened the failing chats.")}
          onEvidenceOpen={(_, ev) => setNote(`Opened the chat: “${ev.label}”`)}
          onStatusChange={(s) => setNote(s === "open" ? "Back to open." : null)}
        />
      )}
      <div style={{ ...caption, textAlign: "center" }}>
        {note ?? (kind === "cost" ? "Show the chart as a table, open a run, or mark the spike as expected." : "Roll back – it asks first – or dismiss the drop as expected.")}{" "}
        <button type="button" style={textButton} onClick={swap}>
          {kind === "cost" ? "Show a quality drop" : "Show a cost spike"}
        </button>
      </div>
    </div>
  );
}
