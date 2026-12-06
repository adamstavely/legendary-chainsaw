import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's sequencing core: samples processed by lab this week, last week marked on each bar (“Show
   last week” glides the bars to the other week); the same weeks split by instrument, stacked; and this week day by day
   with today still counting, beside the median turnaround – point at a day in one and the other follows; and every
   lab's samples as lollipops against a target, the labs that met it emphasised; and two weeks of samples received a
   day, weekends shaded, a courier strike and an open day marked, the next four days forecast and a trend through it. */

const LABS = ["Genomics", "Imaging", "Proteomics", "Field ecology", "Neuro", "Climate"];
const WEEKS = [
  [182, 96, 124, 58, 141, 73],
  [154, 118, 97, 66, 160, 81],
];
const RUNS = [
  { day: "Mon", instrument: "NovaSeq", runs: 14 },
  { day: "Mon", instrument: "MiSeq", runs: 9 },
  { day: "Mon", instrument: "PacBio", runs: 3 },
  { day: "Tue", instrument: "NovaSeq", runs: 17 },
  { day: "Tue", instrument: "MiSeq", runs: 7 },
  { day: "Tue", instrument: "PacBio", runs: 5 },
  { day: "Wed", instrument: "NovaSeq", runs: 12 },
  { day: "Wed", instrument: "MiSeq", runs: 11 },
  { day: "Wed", instrument: "PacBio", runs: 4 },
  { day: "Thu", instrument: "NovaSeq", runs: 19 },
  { day: "Thu", instrument: "MiSeq", runs: 8 },
  { day: "Thu", instrument: "PacBio", runs: 6 },
  { day: "Fri", instrument: "NovaSeq", runs: 15 },
  { day: "Fri", instrument: "MiSeq", runs: 10 },
  { day: "Fri", instrument: "PacBio", runs: 2 },
];

const TARGET = 100;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const PER_DAY = [118, 142, 131, 156];
const TURNAROUND = [31, 28, 34, 26, 29];

/* Samples received a day from Monday 5 October 2026; the last four days are forecast */
const RECEIVED = [96, 104, 88, 112, 120, 34, 22, 61, 58, 118, 125, 131, 38, 27].map((y, k) => ({ x: `2026-10-${String(k + 5).padStart(2, "0")}`, y }));
const RECEIVED_NOTES: UI.ChartAnnotation[] = [
  { kind: "period", from: "2026-10-12", to: "2026-10-13", label: "Courier strike" },
  { kind: "event", at: "2026-10-09", label: "Open day" },
  { kind: "forecast", from: "2026-10-15" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { BarChart } = ui;
  const [w, setW] = useState(0);
  const data = LABS.map((x, i) => ({ x, y: WEEKS[w][i], prev: WEEKS[1 - w][i] }));
  // Today's count climbs while the page is open, as samples come off the line
  const [today, setToday] = useState(64);
  useEffect(() => {
    const t = setInterval(() => setToday((n) => (n >= 150 ? 64 : n + 3 + Math.round(Math.random() * 4))), 1600);
    return () => clearInterval(t);
  }, []);
  const { LineChart } = ui;
  const perDay = DAYS.map((x, k) => ({ x, y: k < 4 ? PER_DAY[k] : today }));
  return (
    <div style={{ width: "100%", maxWidth: 980, display: "grid", gap: 8 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
        <BarChart title="Samples processed" altText={w === 0 ? "Genomics processed the most samples this week, up from 154 to 182; Neuro fell from 160 to 141." : "Neuro processed the most samples last week, 160; Genomics was second with 154."} description={w === 0 ? "This week by lab, against last week" : "Last week by lab, against this week"} data={data} compare="prev" compareLabel={w === 0 ? "Last week" : "This week"} />
        <BarChart title="Sequencing runs" description="By day and instrument" data={RUNS} x="day" y="runs" series="instrument" layout="stacked" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
        <BarChart title="Samples by day" description="This week – today is still counting" data={perDay} live sync="core-week" highlight="none" />
        <LineChart title="Median turnaround" description="Hours from receipt to result" unit=" h" data={DAYS.map((x, k) => ({ x, y: TURNAROUND[k] }))} sync="core-week" xType="band" curve="linear" />
      </div>
      <BarChart title="Labs against target" description={`Samples this week; ${TARGET} is the target`} data={data} mark="lollipop" orientation="horizontal" sort referenceLines={[{ y: TARGET, label: `Target ${TARGET}` }]} highlight={(r) => Number(r.y) >= TARGET} />
      <BarChart title="Samples received" description="A day, two weeks – the last four days forecast" data={RECEIVED} annotations={RECEIVED_NOTES} shadeWeekends trend highlight="none" />
      <div style={{ ...caption, textAlign: "center" }}>
        Point at a bar, or Tab in and use the arrows.{" "}
        <button type="button" style={textButton} onClick={() => setW(1 - w)}>
          Show {w === 0 ? "last week" : "this week"}
        </button>
      </div>
    </div>
  );
}
