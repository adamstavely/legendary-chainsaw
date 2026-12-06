import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { Threat, ThreatBoundary, ThreatElement, ThreatFlow } from "../../../src/elements/react";
import { buttonSm, caption } from "../demo-kit";

/* The upload-and-ask feature of a fictional research institute's literature assistant: a researcher uploads a PDF and
   asks about it; the institute's API parses and indexes it, then asks a hosted model and a citation service.
   "Mitigate the parser threat" marks the open parser threat as mitigated. */

const BOUNDARIES: ThreatBoundary[] = [
  { id: "browser", label: "Researcher's browser" },
  { id: "app", label: "Institute app" },
  { id: "vendor", label: "Third parties" },
];
const ELEMENTS: ThreatElement[] = [
  { id: "researcher", kind: "actor", label: "Researcher", x: 0, y: 0 },
  { id: "web", kind: "process", label: "Web app", boundary: "browser", x: 1, y: 0 },
  { id: "api", kind: "process", label: "Upload & ask API", boundary: "app", x: 2, y: 0 },
  { id: "parser", kind: "process", label: "PDF parser", boundary: "app", x: 2, y: 1 },
  { id: "index", kind: "store", label: "Vector index", boundary: "app", x: 3, y: 1 },
  { id: "papers", kind: "store", label: "Paper store", boundary: "app", x: 3, y: 2 },
  { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor", x: 4, y: 0, detail: "Model provider's API" },
  { id: "doi", kind: "external", label: "Citation lookup", boundary: "vendor", x: 4, y: 1 },
];
const FLOWS: ThreatFlow[] = [
  { id: "f1", from: "researcher", to: "web", label: "Question + PDF", data: ["personal"] },
  { id: "f2", from: "web", to: "api", label: "Upload", data: ["personal", "secret", "session token"] },
  { id: "f3", from: "api", to: "parser", label: "PDF bytes" },
  { id: "f4", from: "parser", to: "papers", label: "Text", data: ["personal"] },
  { id: "f5", from: "parser", to: "index", label: "Embeddings" },
  { id: "f6", from: "api", to: "llm", label: "Prompt", data: ["personal"] },
  { id: "f7", from: "llm", to: "api", label: "Answer" },
  { id: "f8", from: "api", to: "doi", label: "DOIs" },
];
const THREATS: Threat[] = [
  { id: "t1", target: "f6", category: "I", title: "Unpublished manuscripts reach the model provider", severity: "critical", status: "open", mitigation: "Zero-retention agreement pending; until then, strip author names." },
  { id: "t2", target: "parser", category: "T", title: "A crafted PDF exploits the parser", severity: "high", status: "open", mitigation: "Run the parser in a sandbox with no network." },
  { id: "t3", target: "llm", category: "E", title: "Prompt injection in an uploaded paper", severity: "high", status: "open", mitigation: "Passages go in as quoted data; the model has no tools." },
  { id: "t4", target: "f2", category: "S", title: "A stolen session token is replayed", severity: "high", status: "mitigated", mitigation: "Tokens are bound to the device and expire after 30 minutes." },
  { id: "t5", target: "papers", category: "I", title: "One project reads another's uploads", severity: "high", status: "mitigated", mitigation: "Row-level access by project." },
  { id: "t6", target: "api", category: "D", title: "Huge PDFs stall the queue", severity: "medium", status: "mitigated", mitigation: "50 MB cap and a per-user rate limit." },
  { id: "t7", target: "api", category: "R", title: "No record of who asked what", severity: "low", status: "accepted", mitigation: "Session logs are enough for the pilot." },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ThreatModel } = ui;
  const [fixed, setFixed] = useState(false);
  const [selected, setSelected] = useState<string | null>("t1");
  const threats = fixed ? THREATS.map((t) => (t.id === "t2" ? { ...t, status: "mitigated" as const } : t)) : THREATS;
  return (
    <div style={{ width: "100%", maxWidth: 1040, display: "grid", gap: 8 }}>
      <ThreatModel
        title="Threat model"
        description="Literature assistant · upload and ask"
        elements={ELEMENTS}
        boundaries={BOUNDARIES}
        flows={FLOWS}
        threats={threats}
        selected={selected}
        onSelectedChange={setSelected}
      />
      <div style={{ ...caption, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
        <span>{selected ? `Threat ${THREATS.findIndex((t) => t.id === selected) + 1} is highlighted on the diagram.` : "Pick a threat to light up what it threatens."}</span>
        <button type="button" style={buttonSm} onClick={() => setFixed(!fixed)}>
          {fixed ? "Reset" : "Mitigate the parser threat"}
        </button>
      </div>
    </div>
  );
}
