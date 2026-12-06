import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { SetupAnswers, SetupChoice, SetupRecommendation } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's new assistant, before its first message: what it should help with, who's using it, then the
   persona, templates and tools that sets up. The demo opens on the review; go Back to change the goal. */

const GOALS: SetupChoice[] = [
  { id: "grants", label: "Draft grant proposals", description: "Aims, budgets and reviewer responses" },
  { id: "reports", label: "Summarise field reports", description: "Notes and transcripts into findings" },
  { id: "survey", label: "Clean survey data", description: "Spot gaps, duplicates and outliers" },
  { id: "study", label: "Plan a study", description: "Methods, samples and timelines" },
];
const ROLES: SetupChoice[] = [
  { id: "pi", label: "Principal investigator" },
  { id: "ra", label: "Research assistant" },
  { id: "steward", label: "Data steward" },
  { id: "officer", label: "Program officer" },
];

const RECS: Record<string, SetupRecommendation> = {
  grants: {
    personas: [
      { id: "editor", label: "Careful editor", description: "Tightens wording, flags unsupported claims" },
      { id: "reviewer", label: "Critical reviewer", description: "Reads like a funding panel would" },
    ],
    templates: [
      { id: "aims", label: "Specific aims page" },
      { id: "budget", label: "Budget justification" },
      { id: "response", label: "Response to reviewers", on: false },
    ],
    tools: [
      { id: "library", label: "Institute library search", description: "Cites papers the institute subscribes to" },
      { id: "docs", label: "Shared drive", description: "Reads drafts you point it to" },
    ],
  },
  survey: {
    personas: [
      { id: "analyst", label: "Methodical analyst", description: "Explains every change it suggests" },
      { id: "auditor", label: "Data auditor", description: "Checks against the codebook first" },
    ],
    templates: [
      { id: "codebook", label: "Check against the codebook" },
      { id: "dupes", label: "Find duplicate respondents" },
      { id: "outliers", label: "Explain outliers" },
    ],
    tools: [
      { id: "sheets", label: "Spreadsheet reader", description: "Opens CSV and XLSX files" },
      { id: "python", label: "Analysis sandbox", description: "Runs Python on a copy of the data" },
      { id: "register", label: "Dataset register", on: false },
    ],
  },
};
const recFor = (goal?: string): SetupRecommendation => RECS[goal ?? ""] ?? { personas: [{ id: "generalist", label: "Research generalist" }], templates: [{ id: "brief", label: "One-page brief" }], tools: [{ id: "library", label: "Institute library search" }] };
const START: SetupAnswers = { goal: "survey", role: "steward" };

export default function Demo({ ui }: { ui: typeof UI }) {
  const { AssistantSetup } = ui;
  const [key, setKey] = useState(0);
  const [answers, setAnswers] = useState<SetupAnswers>(START);
  const [log, setLog] = useState("");
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 10 }}>
      <AssistantSetup
        key={key}
        description="A few questions before your first message"
        goals={GOALS}
        roles={ROLES}
        defaultStep={2}
        answers={answers}
        onAnswersChange={setAnswers}
        recommendation={recFor(answers.goal)}
        onComplete={(result) => new Promise<void>((resolve) => setTimeout(() => (setLog(`Set up: ${result.persona} · ${result.templates.length} templates · ${result.tools.length} tools`), resolve()), 700))}
        onSkip={() => setLog("Skipped – the chat opens empty")}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        {log || "Switch off what you don't want, then Start – or go Back and pick another goal."}{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setAnswers(START);
            setLog("");
            setKey((k) => k + 1);
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
