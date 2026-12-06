import { useEffect, useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's compute cluster: median job queue time by month for three partitions, the GPU partition
   emphasised against a target line (“Show 2025” glides the lines to the year before); and the GPU queue forecast for
   the next five months, its 80% range shaded round the line; and the GPU queue this year against last, the year
   before dashed behind it, a summer period, a node upgrade and where the forecast starts marked on it with a trend;
   the scheduler's requests a second, live – a minute in view, pausing under the pointer – coloured above and below
   its 400 limit; and GPU hours by lab as stacked areas, switchable to 100% or a streamgraph. */

const MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
const YEARS: Record<string, number[]>[] = [
  { GPU: [42, 48, 61, 55, 70, 64, 52, 47, 39, 35], CPU: [12, 14, 13, 16, 18, 15, 14, 12, 11, 12], "High memory": [25, 22, 28, 31, 27, 24, 26, 29, 23, 21] },
  { GPU: [30, 33, 38, 45, 52, 58, 61, 57, 50, 44], CPU: [15, 16, 14, 13, 15, 17, 16, 14, 13, 14], "High memory": [20, 23, 21, 25, 29, 33, 30, 27, 26, 24] },
];

const AGAINST_LAST_YEAR = MONTHS.map((x, k) => ({ x, y: YEARS[0].GPU[k], prev: YEARS[1].GPU[k] }));

const FORECAST = [
  ...MONTHS.map((x, k) => ({ x, y: YEARS[0].GPU[k] })),
  ...[33, 36, 41, 47, 52].map((y, k) => ({ x: ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03"][k], y, low: y - 4 - k * 3, high: y + 5 + k * 4 })),
];

const FORECAST_NOTES: UI.ChartAnnotation[] = [
  { kind: "period", from: "2026-06", to: "2026-08", label: "Summer" },
  { kind: "event", at: "2026-05", label: "New nodes" },
  { kind: "forecast", from: "2026-11" },
];

/* A second's scheduler requests: a steady wave with a burst now and then */
const T0 = Date.UTC(2026, 9, 12, 9, 0, 0);
const second = (i: number) => ({ x: T0 + i * 1000, y: Math.round(360 + 40 * Math.sin(i / 5) + (i % 17 === 0 ? 70 : 0) + ((i * 37) % 23)) });

const LABS: Record<string, number[]> = {
  Genomics: [120, 150, 170, 140, 110, 90, 95, 105, 130, 150],
  Imaging: [60, 70, 90, 120, 130, 100, 85, 80, 95, 110],
  Climate: [40, 35, 30, 45, 60, 80, 95, 90, 70, 55],
  Materials: [30, 38, 44, 40, 52, 61, 58, 66, 72, 70],
  Physics: [22, 25, 21, 30, 34, 29, 40, 45, 41, 38],
};
const HOURS = MONTHS.flatMap((x, k) => Object.entries(LABS).map(([series, v]) => ({ x, y: v[k], series })));
const STACKS = ["stacked", "percent", "stream"] as const;

export default function Demo({ ui }: { ui: typeof UI }) {
  const { LineChart } = ui;
  const [i, setI] = useState(0);
  const [st, setSt] = useState(0);
  const [n, setN] = useState(60);
  useEffect(() => {
    const t = setInterval(() => setN((c) => c + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const live = Array.from({ length: Math.min(n, 120) }, (_, k) => second(n - Math.min(n, 120) + k));
  const year = YEARS[i];
  const data = MONTHS.flatMap((m, k) => Object.entries(year).map(([series, v]) => ({ x: i === 0 ? m : m.replace("2026", "2025"), y: v[k], series })));
  return (
    <div style={{ width: "100%", maxWidth: 760, display: "grid", gap: 8 }}>
      <LineChart title="Median queue time" description="Minutes from submit to start" unit=" min" data={data} series="series" highlight="GPU" referenceLines={[{ y: 45, label: "Target 45 min" }]} brush="select" />
      <LineChart title="GPU queue, against last year" description="Minutes, this year and the same month of 2025" unit=" min" data={AGAINST_LAST_YEAR} compare="prev" compareLabel="2025" currentLabel="2026" />
      <LineChart title="GPU queue forecast" description="Minutes, with an 80% range for the months ahead" unit=" min" data={FORECAST} lower="low" upper="high" annotations={FORECAST_NOTES} trend />
      <LineChart title="Scheduler requests" description="A second, the last minute" yLabel="Requests / s" data={live} xType="date" live window={60_000} baselineSplit={400} curve="linear" />
      <LineChart title="GPU hours by lab" description={STACKS[st] === "stream" ? "As a streamgraph" : STACKS[st] === "percent" ? "Share of the month's hours" : "Hours a month, stacked"} unit=" h" data={HOURS} series="series" fill="area" stack={STACKS[st]} />
      <div style={{ ...caption, textAlign: "center" }}>
        <button type="button" style={textButton} onClick={() => setSt((st + 1) % STACKS.length)}>
          Show {STACKS[(st + 1) % STACKS.length] === "stream" ? "as a streamgraph" : STACKS[(st + 1) % STACKS.length] === "percent" ? "to 100%" : "stacked"}
        </button>{" "}
        Move along the lines to read every partition, or drag across them to compare a stretch.{" "}
        <button type="button" style={textButton} onClick={() => setI(1 - i)}>
          Show {i === 0 ? "2025" : "2026"}
        </button>
      </div>
    </div>
  );
}
