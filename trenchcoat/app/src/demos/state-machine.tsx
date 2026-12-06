import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { StateMachineState, StateMachineTransition } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A fictional research institute's paper-review lifecycle: a paper goes from Draft through a desk check and peer review,
   round the revision loop, to Accepted, Rejected or Withdrawn. It is under review after one round of revisions;
   "Archived" has no way in, so it's flagged unreachable. Fire events below the drawing to move it on. */

const STATES: StateMachineState[] = [
  { id: "draft", label: "Draft", kind: "initial", description: "The authors are still writing; nothing is visible to editors." },
  { id: "submitted", label: "Submitted", description: "In the editorial queue, waiting for a desk check." },
  { id: "desk", label: "Desk check", description: "An editor checks scope, formatting and the ethics statement." },
  { id: "review", label: "Under review", description: "Two or three referees are reading it." },
  { id: "revisions", label: "Revisions requested", description: "The authors are answering the referees." },
  { id: "accepted", label: "Accepted", kind: "final" },
  { id: "rejected", label: "Rejected", kind: "error" },
  { id: "withdrawn", label: "Withdrawn", kind: "final" },
  { id: "archived", label: "Archived", description: "A legacy state nothing leads to any more." },
];

const TRANSITIONS: StateMachineTransition[] = [
  { from: "draft", to: "submitted", event: "Submit" },
  { from: "submitted", to: "desk", event: "Assign editor" },
  { from: "desk", to: "review", event: "Send out", guard: "in scope" },
  { from: "desk", to: "rejected", event: "Desk reject" },
  { from: "review", to: "revisions", event: "Request changes" },
  { from: "revisions", to: "review", event: "Resubmit" },
  { from: "review", to: "accepted", event: "Accept", guard: "2 approvals", blocked: "only 1 of 2 referees has approved" },
  { from: "review", to: "rejected", event: "Reject" },
  { from: "review", to: "review", event: "Add referee" },
  { from: "revisions", to: "withdrawn", event: "Withdraw" },
];

const START = ["draft", "submitted", "desk", "review", "revisions", "review"];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { StateMachine } = ui;
  const [current, setCurrent] = useState("review");
  const [history, setHistory] = useState(START);
  return (
    <div style={{ width: "100%", maxWidth: 1100, display: "grid", gap: 8 }}>
      <StateMachine
        title="Paper P-2026-031 · review lifecycle"
        states={STATES}
        transitions={TRANSITIONS}
        current={current}
        history={history}
        onTransition={(t) => {
          setCurrent(t.to);
          setHistory((h) => [...h, t.to]);
        }}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {history.length > START.length ? `${history.length - START.length} more ${history.length - START.length === 1 ? "step" : "steps"} taken. ` : "Fire an event below the drawing, or open a state with Enter. "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setCurrent("review");
            setHistory(START);
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
