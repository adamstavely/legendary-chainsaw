import { svg } from "lit";

/*
 * A sparkline that copes with missing values – Priority List's momentum line. Call it inside an
 * <svg viewBox="0 0 64 20">, after hasTrend() says there's a line to draw:
 *
 *   hasTrend(item.trend) ? html`<svg viewBox="0 0 64 20">${trendLine(item.trend ?? [], "ui-x__lone")}</svg>` : nothing
 */

/** A trend value as a number: null, undefined, "" and anything not numeric are a gap, not 0 */
export const trendValue = (v: unknown) => (typeof v === "number" ? v : v === null || v === undefined || v === "" ? NaN : Number(v));
/** Whether a trend has a line to draw: at least two values that are numbers */
export const hasTrend = (trend: readonly unknown[] | undefined) => (trend ?? []).filter((v) => Number.isFinite(trendValue(v))).length > 1;

/**
 * A small trend line, the series scaled into a 64 × 20 box. A missing value leaves a gap in the line rather than
 * dropping to 0 or losing the line; a flat series runs through the middle; the dot marks the latest value. `lone` is
 * the class for a value with gaps both sides, drawn as a small dot
 */
export function trendLine(values: readonly unknown[], lone: string) {
  const w = 64;
  const hgt = 20;
  const nums = values.map(trendValue);
  const known = nums.filter((v) => Number.isFinite(v));
  const min = Math.min(...known);
  const span = Math.max(...known) - min;
  const x = (i: number) => (nums.length === 1 ? w / 2 : (i / (nums.length - 1)) * (w - 4) + 2);
  const y = (v: number) => (span ? hgt - 3 - ((v - min) / span) * (hgt - 6) : hgt / 2);
  // Runs of known values, split at the gaps; a lone value between gaps is still drawn as a dot
  const runs: [number, number][][] = [];
  let run: [number, number][] = [];
  nums.forEach((v, i) => {
    if (Number.isFinite(v)) run.push([x(i), y(v)]);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  const lastRun = runs[runs.length - 1];
  const last = lastRun[lastRun.length - 1];
  const pts = (r: [number, number][]) => r.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  return svg`${runs.map((r) => (r.length > 1 ? svg`<polyline points=${pts(r)}></polyline>` : svg`<circle class=${lone} cx=${r[0][0].toFixed(1)} cy=${r[0][1].toFixed(1)} r="1"></circle>`))}<circle cx=${last[0].toFixed(1)} cy=${last[1].toFixed(1)} r="2.25"></circle>`;
}
