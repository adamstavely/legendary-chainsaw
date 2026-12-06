import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's cold rooms: 24 sensors – freezers, fridges, incubators and cold rooms – reporting how far each
   ran from its set point, hourly, over one week. Most drift a few tenths of a degree with the daily cycle; Freezer B2's
   door was left ajar on Wednesday afternoon and Incubator 3 ran cold after a power dip on Friday. “Sort by latest” and
   “Sort by peak” reorder the rows; “Fewer bands” folds into two layers instead of three. */

/** A seeded pseudo-random number in [0, 1), so the thumbnail is the same every time */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const SENSORS = [
  ...["A1", "A2", "A3", "B1", "B2", "B3"].map((s) => `Freezer ${s}`),
  ...["1", "2", "3", "4", "5", "6"].map((s) => `Fridge ${s}`),
  ...["1", "2", "3", "4", "5", "6"].map((s) => `Incubator ${s}`),
  ...["North", "South", "East", "West", "Annex", "Basement"].map((s) => `Cold room ${s}`),
];
const HOURS = 24 * 7;
const pad = (n: number) => String(n).padStart(2, "0");
/** Monday 2 March 2026, hour by hour */
const stamp = (h: number) => `2026-03-${pad(2 + Math.floor(h / 24))}T${pad(h % 24)}:00`;

const READINGS = SENSORS.flatMap((series, s) =>
  Array.from({ length: HOURS }, (_, h) => {
    const daily = Math.sin(((h % 24) - 8 + s) / 24 * Math.PI * 2) * (0.25 + noise(s) * 0.35);
    const drift = (noise(s * 977 + Math.floor(h / 6)) - 0.5) * 0.5;
    // Freezer B2's door, Wednesday 14:00–19:00; Incubator 3's power dip from Friday 03:00
    const door = series === "Freezer B2" && h >= 62 && h <= 67 ? 2.6 - Math.abs(h - 64.5) * 0.5 : 0;
    const dip = series === "Incubator 3" && h >= 99 && h <= 110 ? -(1.9 - Math.abs(h - 103) * 0.22) : 0;
    return { time: stamp(h), sensor: series, deviation: Math.round((daily + drift + door + dip) * 100) / 100 };
  }),
);

export default function Demo({ ui }: { ui: typeof UI }) {
  const { HorizonChart } = ui;
  const [sort, setSort] = useState<"none" | "latest" | "peak">("none");
  const [few, setFew] = useState(false);
  return (
    <div style={{ width: "100%", maxWidth: 980, display: "grid", gap: 8 }}>
      <HorizonChart
        title="Cold-room sensors"
        description="Distance from each set point, hourly, 2–8 March 2026"
        altText="Every sensor stayed within half a degree except Freezer B2, warm on Wednesday afternoon, and Incubator 3, cold after Friday's power dip."
        data={READINGS}
        x="time"
        y="deviation"
        series="sensor"
        unit=" °C"
        bands={few ? 2 : 3}
        sort={sort}
        rowHeight={20}
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Point along a row, or Tab in – ← → move in time, ↑ ↓ between sensors.{" "}
        <button type="button" style={textButton} onClick={() => setSort(sort === "latest" ? "none" : "latest")}>
          {sort === "latest" ? "Data order" : "Sort by latest"}
        </button>{" "}
        ·{" "}
        <button type="button" style={textButton} onClick={() => setSort(sort === "peak" ? "none" : "peak")}>
          {sort === "peak" ? "Data order" : "Sort by peak"}
        </button>{" "}
        ·{" "}
        <button type="button" style={textButton} onClick={() => setFew(!few)}>
          {few ? "Three bands" : "Fewer bands"}
        </button>
      </div>
    </div>
  );
}
