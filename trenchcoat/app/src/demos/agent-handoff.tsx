import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { AgentHandoffLink, AgentHandoffLogEntry, AgentHandoffQueue, AgentHandoffStep, AgentHandoffView } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's literature reviews pass through three made-up agents, and a caveat goes missing on the way.
   The run log underneath says who did what, minute by minute, with the two handoffs marked. */

const STEPS: AgentHandoffStep[] = [
  { id: "scout", agent: "Scout", role: "Finds the papers", status: "done", model: "Model A", cost: 1.2, summary: "Found 48 papers on sleep and memory." },
  { id: "reader", agent: "Reader", role: "Pulls out the results", status: "done", model: "Model B", cost: 0.64, summary: "Extracted results from 41 of them." },
  { id: "writer", agent: "Writer", role: "Drafts the summary", status: "running", model: "Model C", cost: 0.31, activity: "Drafting the review for the steering group." },
];
const HANDOFFS: AgentHandoffLink[] = [
  { from: "scout", to: "reader", carried: ["The 48 papers", "The search terms", "The date range"], lost: [] },
  { from: "reader", to: "writer", carried: ["Results from 41 papers", "The brief"], lost: ["7 papers Reader couldn't open", "The note that two studies share a sample"] },
];
const QUEUES: AgentHandoffQueue[] = [
  { from: "scout", to: "reader", items: [{ id: "q1", title: "Diet and cognition", detail: "22 papers", status: "Being read" }] },
  {
    from: "reader",
    to: "writer",
    items: [
      { id: "q2", title: "Sleep and memory", detail: "41 papers", warning: "2 caveats unchecked" },
      { id: "q3", title: "Exercise in later life", detail: "16 papers" },
    ],
  },
];

// The run's morning, in the viewer's own time zone
const at = (h: number, m: number, s = 0) => new Date(2026, 2, 10, h, m, s);
const LOG: AgentHandoffLogEntry[] = [
  { who: "Scout", what: "Started the search", at: at(9, 0, 4), detail: "Sleep and memory, 2015–2025" },
  { who: "Scout", what: "Found 48 papers", at: at(9, 6, 31) },
  { who: "Scout", what: "Handed over to Reader", at: at(9, 6, 40), detail: "48 papers, the search terms and the date range", handoff: true },
  { who: "Reader", what: "Couldn't open 7 papers", at: at(9, 14, 2), detail: "Behind a publisher's login" },
  { who: "Reader", what: "Extracted results from 41 papers", at: at(9, 31, 18) },
  { who: "Reader", what: "Handed over to Writer", at: at(9, 31, 25), detail: "Results and the brief – the shared-sample note didn't go along", handoff: true },
  { who: "Writer", what: "Started drafting the review", at: at(9, 32, 3) },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { AgentHandoff } = ui;
  const [view, setView] = useState<AgentHandoffView>("pipeline");
  return (
    <div style={{ width: "100%", maxWidth: view === "pipeline" ? 860 : 560, display: "grid", gap: 8 }}>
      <AgentHandoff description="Literature reviews" view={view} steps={STEPS} handoffs={HANDOFFS} queues={QUEUES} log={LOG} locale="en-US" defaultSelected="reader>writer" defaultLogExpanded />
      <div style={{ ...caption, textAlign: "center" }}>
        <button type="button" style={textButton} onClick={() => setView(view === "pipeline" ? "chain" : "pipeline")}>
          Show as a {view === "pipeline" ? "chain" : "pipeline"}
        </button>
      </div>
    </div>
  );
}
