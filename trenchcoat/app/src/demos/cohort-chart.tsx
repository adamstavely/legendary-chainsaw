import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's long-running sleep study: participants recruited each month of 2026, and how many still
   completed their monthly check-in 1, 2, 3 … months later. Later recruitment months have fewer months behind them, so
   the grid is a triangle. March, recruited with the new reminder app, holds on best; June, recruited over the summer
   break, drops away fastest. “Show counts” writes and shades the number still taking part instead of the share. */

/** A seeded pseudo-random number in [0, 1), so the thumbnail is the same every time */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const MONTHS = 12;
/** The study's recruitment months, January to December 2026 */
const RETENTION = Array.from({ length: MONTHS }, (_, c) => {
  const cohort = `2026-${String(c + 1).padStart(2, "0")}`;
  const size = Math.round(380 + noise(c + 1) * 240);
  // March held on best, June worst; the rest close to the curve
  const lift = c === 2 ? 0.08 : c === 5 ? -0.09 : (noise(c * 7 + 3) - 0.5) * 0.04;
  return Array.from({ length: MONTHS - c }, (_, period) => {
    const curve = period === 0 ? 1 : 0.34 + 0.6 * Math.exp(-period / 2.6) + lift * Math.min(1, period / 2) + (noise(c * 31 + period) - 0.5) * 0.03;
    return { cohort, period, size, participants: Math.round(size * Math.max(0, Math.min(1, curve))) };
  });
}).flat();

export default function Demo({ ui }: { ui: typeof UI }) {
  const { CohortChart } = ui;
  const [counts, setCounts] = useState(false);
  return (
    <div style={{ width: "100%", maxWidth: 980, display: "grid", gap: 8 }}>
      <CohortChart
        title="Sleep study retention"
        description="Participants still checking in, by recruitment month and months since joining"
        altText="Retention settles near a third after six months; the March cohort, recruited with the reminder app, holds on best."
        data={RETENTION}
        value="participants"
        metric={counts ? "count" : "share"}
        unit=" participants"
      />
      <div style={{ ...caption, textAlign: "center" }}>
        Point at a cell, or Tab in and use the arrows – ↑ ↓ move between cohorts.{" "}
        <button type="button" style={textButton} onClick={() => setCounts(!counts)}>
          {counts ? "Show shares" : "Show counts"}
        </button>
      </div>
    </div>
  );
}
