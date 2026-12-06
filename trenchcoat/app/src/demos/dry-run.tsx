import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { DryRunEffect, DryRunStatus } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's data-stewardship agent wants to archive the 2019 coastal survey: move it to cold storage,
   update the dataset register and email the owners. The dry run shows all of it before anything happens. */

const EFFECTS: DryRunEffect[] = [
  { id: "archive", kind: "create", target: "archive/2019/coastal-survey.tar.gz", summary: "A compressed copy in cold storage, 2.4 GB" },
  {
    id: "register",
    kind: "update",
    target: "Dataset register · COAST-2019",
    summary: "Marks the dataset archived",
    fields: [
      { label: "Status", before: "Active", after: "Archived" },
      { label: "Retention", before: "7 years", after: "25 years" },
      { label: "Location", before: "surveys/active/coastal", after: "cold/surveys/2019" },
    ],
  },
  { id: "rows", kind: "delete", target: "survey-2019-coastal.csv", summary: "Removed from the active catalogue once the copy is verified", count: 4120 },
  { id: "files", kind: "delete", target: "Field photos, 2019 season", summary: "Moved with the archive", count: 312 },
  {
    id: "mail",
    kind: "send",
    target: "3 dataset owners",
    summary: "Dana Ruiz, Priya Natarajan, Tomás Ibarra",
    diff: { after: "Subject: The 2019 coastal survey has moved to the archive – restore requests take up to 12 hours" },
    count: 3,
  },
  { id: "channel", kind: "notify", target: "#data-stewardship", summary: "Posts what moved and where" },
  { id: "storage", kind: "charge", target: "Cold storage, 2.4 GB for 25 years", summary: "Billed to the Coastal Programme", amount: 18.4 },
];
const WARNINGS = ["2 of the owners are outside your organisation.", "Archived datasets take up to 12 hours to restore."];
const SIMULATED = Date.UTC(2026, 10, 14, 14, 32);

export default function Demo({ ui }: { ui: typeof UI }) {
  const { DryRun } = ui;
  const [key, setKey] = useState(0);
  const [status, setStatus] = useState<DryRunStatus>("ready");
  useEffect(() => {
    if (status !== "simulating") return;
    const t = setTimeout(() => setStatus("ready"), 900);
    return () => clearTimeout(t);
  }, [status]);
  return (
    <div style={{ width: "100%", maxWidth: 560, display: "grid", gap: 10 }}>
      <DryRun
        key={key}
        title="Archive the 2019 coastal survey"
        description="Requested by the data-stewardship agent"
        effects={EFFECTS}
        warnings={WARNINGS}
        simulatedAt={SIMULATED}
        defaultExpanded={["register"]}
        status={status}
        onStatusChange={setStatus}
        onRun={() => new Promise<void>((resolve) => setTimeout(resolve, 900))}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Open an effect to see what changes, then Run for real.{" "}
        <button
          type="button"
          style={textButton}
          onClick={() => {
            setStatus("ready");
            setKey((k) => k + 1);
          }}
        >
          Start over
        </button>
      </div>
    </div>
  );
}
