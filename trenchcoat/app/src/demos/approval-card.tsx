import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { ApprovalDiff, ApprovalRequest, ApprovalStatus } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* An agent asks before sending a campaign. Approve shows a spinner for a moment (the promise), then the tray folds
   into the compact row; Deny or letting the countdown run out does the same. A few seconds later a fresh request
   arrives, so the card can be tried again. The links under it swap in a request that shows exactly what it would
   change (a file change as a diff, or a call's arguments), an agent asking for a right for a while ("How long"),
   or a whole run's requests as a stack – or a bulk change with its blast radius, or a purchase, each of which waits a
   few seconds after Approve ("Runs in 8s · Cancel") before it runs. */

const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="3.5" width="12" height="9" rx="2" />
    <path d="m2.8 4.6 5.2 4 5.2-4" />
  </svg>
);

const RECIPIENTS = ["maya@northwind.io", "j.okafor@lumen.co", "priya@fieldstone.app", "dev@harbor.so"];

type Kind = "email" | "diff" | "args" | "permission" | "run" | "bulk" | "purchase";

/* A bulk change: what it touches, a few of them by name */
const BULK = {
  groups: [
    { label: "survey sites", count: 1240 },
    { label: "published figures", count: 3 },
  ],
  sample: ["Harbor Point", "Stillwater Fen", "Kestrel Ridge", "North Mere"],
  sampleOf: 1240,
  noun: "records",
};
/* A purchase the agent would make for the field team */
const PURCHASE = {
  merchant: "Fieldstone Outfitters",
  currency: "USD",
  items: [
    { label: "Water samplers ×6", amount: 1170 },
    { label: "Calibration kit", amount: 189.5 },
    { label: "Shipping", amount: 24 },
  ],
  card: "Visa ···· 4242",
};

const EMBARGO: ApprovalDiff = {
  path: "survey-2026/report.config.ts",
  lines: [
    { kind: "context", text: "export const report = {" },
    { kind: "context", text: '  title: "Annual Field Survey 2026",' },
    { kind: "remove", text: '  embargo: "2026-11-20T09:00Z",' },
    { kind: "add", text: '  embargo: "2026-11-13T09:00Z",' },
    { kind: "context", text: "};" },
  ],
};
const MIGRATION = { migration: "2026_11_06_merge_station_ids", dataset: "field-survey-2026", rows: 48210, dry_run: false };
/* The migration's arguments can be changed before approving: a dry run first, or a smaller batch */
const MIGRATION_SCHEMA = {
  properties: {
    dataset: { type: "string" as const, enum: ["field-survey-2026", "field-survey-2025"], title: "Dataset" },
    rows: { type: "integer" as const, title: "Rows", description: "How many rows to merge in this batch" },
    dry_run: { type: "boolean" as const, title: "Dry run" },
  },
};

/* An agent run stopped at three requests; one was decided earlier */
const NOW = Date.UTC(2026, 10, 6, 14, 10);
const REQUESTS: ApprovalRequest[] = [
  {
    id: "embargo",
    heading: "Move the embargo forward a week",
    agent: { name: "Writer" },
    kind: "File change",
    at: NOW - 60_000,
    description: "The report goes public on November 13 instead of November 20.",
    risk: "medium",
    blocking: true,
    diff: EMBARGO,
    holds: ["Build the report site", "Publish to the archive"],
    status: "pending",
  },
  {
    id: "migration",
    heading: "Run the station ID migration",
    agent: { name: "Analyst" },
    kind: "Command",
    at: NOW - 3 * 60_000,
    description: "Merges duplicate station IDs – 48,210 rows change.",
    risk: "high",
    args: MIGRATION,
    argsSchema: MIGRATION_SCHEMA,
    holds: ["Regenerate the coastal figures"],
    status: "pending",
  },
  {
    id: "newsletter",
    heading: "Email 1,284 newsletter subscribers",
    agent: { name: "Comms" },
    kind: "Message",
    at: NOW - 4 * 60_000,
    description: "Announces the report the morning it goes public.",
    args: { list: "survey-newsletter", recipients: 1284, send_at: "2026-11-13T09:05Z" },
    status: "pending",
  },
  { id: "archive", heading: "Archive last year's raw files", agent: { name: "Analyst" }, kind: "Command", args: { source: "raw/2025", target: "cold-storage/2025" }, status: "approved", decidedAt: NOW - 6 * 60_000 },
];

const Recipients = () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
    {RECIPIENTS.map((r) => (
      <span key={r} style={{ fontSize: 12, padding: "2px 8px", borderRadius: 999, background: "var(--tc-fill-default, light-dark(rgba(0, 0, 0, 0.05), rgba(255, 255, 255, 0.07)))", color: "var(--tc-text-secondary, light-dark(#404040, #c8c8cc))" }}>
        {r}
      </span>
    ))}
    <span style={{ fontSize: 12, padding: "2px 8px", color: "var(--tc-text-muted, light-dark(#646464, #9a9aa1))" }}>+ 2,408 more</span>
  </div>
);

export default function Demo({ ui }: { ui: typeof UI }) {
  const { ApprovalCard } = ui;
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  const [round, setRound] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind>("email");
  const [ran, setRan] = useState(false);
  const show = (k: Kind) => {
    setKind(k);
    setStatus("pending");
    setNote(null);
    setRan(false);
    setRound((r) => r + 1);
  };

  // A new request a few seconds after each decision – a right granted for a while stays, so its countdown shows
  useEffect(() => {
    if (status === "pending" || (kind === "permission" && status === "approved")) return;
    // A delayed run waits for its window to end first
    if ((kind === "bulk" || kind === "purchase") && status === "approved" && !ran) return;
    const t = setTimeout(() => {
      setStatus("pending");
      setNote(null);
      setRan(false);
      setRound((r) => r + 1);
    }, 4500);
    return () => clearTimeout(t);
  }, [status, kind, ran]);

  return (
    <div style={{ width: "100%", maxWidth: 460, display: "grid", gap: 10 }}>
      {kind === "email" ? (
        <ApprovalCard
          key={round}
          label="Step 4 · mailchimp.send_campaign"
          title="Send campaign email"
          description="The October product update goes out to every active customer on the Team plan."
          risk="high"
          icon={<MailIcon />}
          preview={<Recipients />}
          details={[
            { label: "Subject", value: "What's new in October – annual billing is here" },
            { label: "Audience", value: "2,412 contacts · Team plan" },
            { label: "Scheduled", value: "Now" },
          ]}
          status={status}
          onApprove={({ always }) =>
            new Promise<void>((resolve) =>
              setTimeout(() => {
                setStatus("approved");
                setNote(always ? "Approved – and future sends won't ask again." : "Approved – the campaign is on its way.");
                resolve();
              }, 1200),
            )
          }
          onDeny={({ reason }) => {
            setStatus("denied");
            setNote(reason === "timeout" ? "The request expired and was denied." : "Denied – nothing was sent.");
          }}
          onEdit={() => setNote("Opening the draft in the editor…")}
          expiresIn={45}
          allowAlways
          shortcuts
        />
      ) : kind === "permission" ? (
        <ApprovalCard
          key={round}
          title="Push to main"
          agent={{ name: "Coder", model: "Claude Sonnet" }}
          description="acme/web"
          risk="medium"
          why="The checkout fix passed all 214 tests on the branch."
          details={[
            { label: "src/checkout/payment.ts", value: "+48 −12" },
            { label: "src/checkout/payment.test.ts", value: "+96" },
          ]}
          scopes={["once", "timed", "always"]}
          defaultScope="timed"
          duration={60}
          status={status}
          onStatusChange={(next, change) => {
            setStatus(next);
            if (next === "approved") setNote(change?.scope === "timed" ? "Coder may push to main for an hour – Revoke takes it back." : "Approved.");
          }}
          onRevoke={() => setNote("Revoked – Coder will ask again.")}
          onDeny={() => setNote("Denied – Coder won't push.")}
        />
      ) : kind === "bulk" || kind === "purchase" ? (
        <ApprovalCard
          key={round}
          label={kind === "bulk" ? "Step 2 · sites.reclassify" : "Step 6 · procurement.order"}
          title={kind === "bulk" ? "Reclassify coastal survey sites" : "Order replacement water samplers"}
          description={kind === "bulk" ? "Moves every coastal site to the new 2026 habitat scheme." : "The spring field season needs six more samplers."}
          risk={kind === "bulk" ? "high" : "medium"}
          reversibility={kind === "bulk" ? "irreversible" : "partial"}
          reversibilityNote={kind === "purchase" ? "The order can be cancelled until it ships; shipping isn't refunded." : undefined}
          blastRadius={kind === "bulk" ? BULK : undefined}
          payment={kind === "purchase" ? PURCHASE : undefined}
          allowAlways={false}
          allowChanges={kind === "bulk"}
          executeIn={8000}
          status={status}
          onStatusChange={(next, change) => {
            setStatus(next);
            if (next === "changes-requested") setNote(`Sent back – “${change?.note ?? ""}”`);
          }}
          onExecute={() => {
            setRan(true);
            setNote(kind === "bulk" ? "Running – 1,243 records are being reclassified." : "Ordered – Fieldstone confirmed the order.");
          }}
          onRunCancel={() => setNote("Cancelled before it ran – nothing changed.")}
          onDeny={() => setNote("Denied – nothing changed.")}
        />
      ) : kind === "run" ? (
        <ApprovalCard
          key={round}
          title="Approvals"
          description="Publish the 2026 field-survey report"
          defaultRequests={REQUESTS}
          now={NOW}
          editableArgs
          onRequestsChange={(_all, { request, status: decided, note: said }) => setNote(`${request.heading}: ${decided}${said ? ` – “${said}”` : ""}`)}
        />
      ) : (
        <ApprovalCard
          key={round}
          label={kind === "diff" ? "Step 3 · files.write" : "Step 5 · datasets.migrate"}
          title={kind === "diff" ? "Move the embargo forward a week" : "Run the station ID migration"}
          description={kind === "diff" ? "The report goes public on November 13 instead of November 20." : "Merges duplicate station IDs in this year's survey data."}
          risk={kind === "diff" ? "medium" : "high"}
          diff={kind === "diff" ? EMBARGO : undefined}
          args={kind === "args" ? MIGRATION : undefined}
          editableArgs={kind === "args"}
          argsSchema={kind === "args" ? MIGRATION_SCHEMA : undefined}
          allowAlways={false}
          status={status}
          onApprove={({ edited, args }) => {
            setStatus("approved");
            setNote(
              kind === "diff"
                ? "Approved – the config change is committed."
                : edited
                  ? `Approved with changes – ${args?.dry_run ? "a dry run" : "the migration"} is running.`
                  : "Approved – the migration is running.",
            );
          }}
          onDeny={() => {
            setStatus("denied");
            setNote("Denied – nothing changed.");
          }}
        />
      )}
      <div style={{ minHeight: 18, fontSize: 12, color: "var(--tc-text-muted, light-dark(#646464, #9a9aa1))", textAlign: "center" }}>{note}</div>
      <p style={{ ...caption, margin: 0, textAlign: "center" }}>
        Show a request with{" "}
        <button type="button" style={textButton} onClick={() => show("diff")}>a file change</button>,{" "}
        <button type="button" style={textButton} onClick={() => show("args")}>a call's arguments to edit</button>,{" "}
        <button type="button" style={textButton} onClick={() => show("permission")}>a right for a while</button>,{" "}
        <button type="button" style={textButton} onClick={() => show("run")}>a run's requests</button>,{" "}
        <button type="button" style={textButton} onClick={() => show("bulk")}>a bulk change</button>,{" "}
        <button type="button" style={textButton} onClick={() => show("purchase")}>a purchase</button> or{" "}
        <button type="button" style={textButton} onClick={() => show("email")}>a preview</button>
      </p>
    </div>
  );
}
