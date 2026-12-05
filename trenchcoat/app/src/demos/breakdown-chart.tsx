import { useMemo, useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { BreakdownRecord, Dimension, Measure } from "../../../src/elements/react";
import { caption } from "../demo-kit";

const STATUSES = ["backlog", "todo", "progress", "review", "done", "canceled"] as const;
const STATUS_LABELS: Record<(typeof STATUSES)[number], string> = {
  backlog: "Backlog",
  todo: "Todo",
  progress: "In progress",
  review: "In review",
  done: "Done",
  canceled: "Canceled",
};
const ASSIGNEES = ["Maya", "Jonas", "Priya", "Leo", "Aiko"];
const PRIORITIES = ["Urgent", "High", "Medium", "Low"];
const TEAMS = ["Web", "Mobile", "Platform"];

/** Deterministic pseudo-random so the chart looks the same every render */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function makeRecords(): BreakdownRecord[] {
  const rand = rng(42);
  const weights = [10, 14, 12, 7, 22, 4];
  const total = weights.reduce((a, b) => a + b, 0);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const records: BreakdownRecord[] = [];
  for (let i = 0; i < 140; i++) {
    let r = rand() * total;
    let idx = 0;
    while (r > weights[idx]) r -= weights[idx++];
    records.push({
      status: STATUS_LABELS[STATUSES[idx]],
      assignee: pick(ASSIGNEES),
      priority: pick(PRIORITIES),
      team: pick(TEAMS),
      points: [1, 2, 3, 5, 8][Math.floor(rand() * 5)],
      hours: Math.round(2 + rand() * 14),
    });
  }
  return records;
}

/* AI spend: a fortnight of cost per day, model and spender – the daily view is the stacked bars sliced by date, the
   ranked view the spenders biggest first, against the fortnight before */
const DAYS = Array.from({ length: 14 }, (_, i) => `Nov ${i + 10}`);
const MODELS = ["large-1", "fast-2", "embed-3"];
const SPENDERS: [string, string][] = [
  ["Audit", "Team"],
  ["Search", "Agent"],
  ["Maya Chen", "Member"],
  ["Support bot", "Agent"],
  ["Growth", "Team"],
  ["Jonas Berg", "Member"],
  ["Priya Nair", "Member"],
  ["ci-key", "API key"],
  ["Leo Park", "Member"],
  ["Aiko Sato", "Member"],
];
function makeSpend(seed: number, scale: number): BreakdownRecord[] {
  const rand = rng(seed);
  const out: BreakdownRecord[] = [];
  SPENDERS.forEach(([who, kind], s) =>
    DAYS.forEach((date) => {
      const model = MODELS[Math.floor(rand() * MODELS.length)];
      out.push({ date, who, kind, model, cost: Math.round(((120 - s * 11) * (0.6 + rand() * 0.8) * scale) / (model === "embed-3" ? 4 : 1)) });
    }),
  );
  return out;
}
const spendDimensions: Dimension[] = [
  { key: "who", label: "Spender", values: SPENDERS.map(([w]) => w) },
  { key: "kind", label: "Kind", values: ["Team", "Member", "Agent", "API key"] },
  { key: "model", label: "Model", values: MODELS },
  { key: "date", label: "Day", values: DAYS },
];
const spendMeasures: Measure[] = [{ key: "cost", label: "Cost", unit: "", field: "cost", currency: "USD" }];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { BreakdownChart, StatusIcon } = ui;
  const records = useMemo(makeRecords, []);
  const { SegmentedControl } = ui;
  const [mode, setMode] = useState<"workload" | "daily" | "ranked">("workload");
  const spend = useMemo(() => makeSpend(7, 1), []);
  const before = useMemo(() => makeSpend(11, 0.85), []);

  // Every colour is at least 3:1 against the light and the dark surface (WCAG 1.4.11)
  const statusColors: Record<string, string> = {
    Backlog: "#8c8c8c",
    Todo: "#737373",
    "In progress": "#c2700a",
    "In review": "#8b5cf6",
    Done: "#2f6bff",
    Canceled: "#94877a",
  };

  const dimensions: Dimension[] = [
    {
      key: "status",
      label: "Status",
      values: STATUSES.map((s) => STATUS_LABELS[s]),
      colors: statusColors,
      icons: Object.fromEntries(
        STATUSES.map((s) => [STATUS_LABELS[s], <StatusIcon key={s} kind={s} color={statusColors[STATUS_LABELS[s]]} />]),
      ),
    },
    {
      key: "priority",
      label: "Priority",
      values: PRIORITIES,
      colors: { Urgent: "#dc2626", High: "#d9600b", Medium: "#2f6bff", Low: "#8c8c8c" },
    },
    { key: "assignee", label: "Assignee", values: ASSIGNEES },
    { key: "team", label: "Team", values: TEAMS },
  ];

  const measures: Measure[] = [
    { key: "count", label: "Issue count", unit: "issues" },
    { key: "points", label: "Story points", unit: "points", field: "points" },
    { key: "hours", label: "Estimated hours", unit: "hours", field: "hours" },
  ];

  return (
    <div style={{ width: "100%", maxWidth: 760, display: "grid", gap: 8, justifyItems: "center" }}>
      <SegmentedControl
        aria-label="Example"
        size="sm"
        value={mode}
        onChange={setMode}
        options={[
          { value: "workload", label: "Workload" },
          { value: "daily", label: "Spend by day" },
          { value: "ranked", label: "Top spenders" },
        ]}
      />
      {mode === "workload" ? (
        <BreakdownChart
          key="workload"
          title="Sprint 24 workload"
          fill
          records={records}
          dimensions={dimensions}
          measures={measures}
          defaultSlice="status"
          defaultSegment="priority"
        />
      ) : mode === "daily" ? (
        <BreakdownChart key="daily" title="AI spend" fill records={spend} dimensions={spendDimensions} measures={spendMeasures} defaultSlice="date" defaultSegment="model" />
      ) : (
        <BreakdownChart
          key="ranked"
          title="Top spenders"
          fill
          view="ranked"
          limit={6}
          trend="date"
          records={spend}
          previous={before}
          dimensions={spendDimensions}
          measures={spendMeasures}
          defaultSlice="who"
          defaultSegment="kind"
        />
      )}
      <div style={{ ...caption, textAlign: "center" }}>
        {mode === "ranked"
          ? "Arrow through the rows; Enter picks one as the filter. Legend chips hide a kind."
          : "Point at a bar, or switch the measure, slice and segment."}
      </div>
    </div>
  );
}
