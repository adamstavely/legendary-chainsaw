import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { GaugeBand, GaugeMetric, GaugePart } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A biobank's storage at a glance: an ultra-low freezer's temperature, how full the racks are, the alarm level a
   technician can drag, and the overnight sequencing run as a ring of ticks. "Next reading" warms the freezer a little
   each time, through its bands, and moves the run on – its ticks light in turn. Below, the audit team's data-quality
   score as a ring of weighted parts (`variant="segments"`), Freshness selected, with the facts behind it; and the share
   of open gaps with work against them – a gauge with a caption and a split bar in its default slot. */

const FREEZER: GaugeBand[] = [
  { to: -75, tone: "success", label: "In range" },
  { to: -68, tone: "warning", label: "Warming" },
  { to: -60, tone: "danger", label: "Too warm" },
];
const STORAGE: GaugeBand[] = [
  { to: 70, tone: "success", label: "Room to spare" },
  { to: 90, tone: "warning", label: "Filling up" },
  { to: 100, tone: "danger", label: "Nearly full" },
];
const READINGS = [-80.4, -78.9, -76.2, -73.5, -70.1, -66.8, -80.1];
const RUN = [18, 31, 46, 58, 71, 86, 100];
const RUN_BANDS: GaugeBand[] = [
  { to: 99, tone: "info", label: "Sequencing" },
  { to: 100, tone: "success", label: "Done" },
];

const PARTS: GaugePart[] = [
  { id: "complete", label: "Completeness", value: 91, weight: 4 },
  { id: "accurate", label: "Accuracy", value: 84, weight: 3 },
  { id: "fresh", label: "Freshness", value: 62, weight: 2 },
  { id: "consistent", label: "Consistency", value: 71, weight: 2 },
];
const QUALITY: GaugeBand[] = [
  { to: 59, tone: "danger", label: "Needs attention" },
  { to: 79, tone: "warning", label: "Fair" },
  { to: 100, tone: "success", label: "Good" },
];
const FACTS: GaugeMetric[] = [
  { label: "Records checked", value: 48_210, change: "+2,140" },
  { label: "Duplicates found", value: 386, change: "+41", trend: "bad" },
];
const COVERAGE = [
  { label: "Well covered", topics: 5 },
  { label: "Partly covered", topics: 4 },
  { label: "Thin", topics: 2 },
  { label: "Uncovered", topics: 1 },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { Gauge, SegmentedBar } = ui;
  const [selected, setSelected] = useState<string | null>("fresh");
  const [i, setI] = useState(0);
  const [alarm, setAlarm] = useState(-70);
  return (
    <div style={{ width: "100%", maxWidth: 760, display: "grid", gap: 8 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        <Gauge label="Freezer B-3" description="Ultra-low, −80 °C set point" unit="°C" min={-90} max={-60} value={READINGS[i]} previous={i ? READINGS[i - 1] : undefined} previousLabel="the last reading" good="down" bands={FREEZER} target={alarm} targetLabel="Alarm at" />
        <Gauge label="Rack space used" description="All cryo racks" variant="semicircle" unit="%" value={78} previous={74} previousLabel="last month" good="down" bands={STORAGE} target={85} />
        <Gauge label="Sequencer run" description="Flow cell 2, overnight" variant="ticks" unit="%" value={RUN[i]} bands={RUN_BANDS} target={80} targetLabel="By 6 am" />
        <Gauge label="Alarm level" description="Drag or use the arrow keys" variant="bar" unit="°C" min={-90} max={-60} step={0.5} editable value={alarm} onValueChange={setAlarm} bands={FREEZER} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, alignItems: "start" }}>
        <Gauge label="Data quality" description="Survey records, scored this week" variant="segments" caption="out of 100" parts={PARTS} bands={QUALITY} metrics={FACTS} selected={selected} onSelectedChange={setSelected} />
        <Gauge label="Gap coverage" description="Share of open gaps with active work assigned" unit="%" value={61} caption="covered" tone="success">
          <SegmentedBar bare variant="thin" title="Topics by coverage" data={COVERAGE} value="topics" sort={false} colorMode="categorical" unit=" topics" />
        </Gauge>
      </div>
      <div style={{ ...caption, textAlign: "center" }}>
        Reading {i + 1} of {READINGS.length}; the alarm is at {alarm} °C; {selected ? `${PARTS.find((p) => p.id === selected)?.label} is selected` : "no part is selected"}.{" "}
        <button type="button" style={textButton} onClick={() => setI((i + 1) % READINGS.length)}>
          Next reading
        </button>
      </div>
    </div>
  );
}
