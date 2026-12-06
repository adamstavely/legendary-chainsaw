/*
 * Annotations on a chart's x axis, shared by Line (and Area), Bar and Candlestick charts: shaded periods, event
 * markers (a line with a small labelled flag – flags that would collide step down a row), where a forecast starts,
 * weekends shaded on a daily date axis, and a least-squares trend line. Each chart says where its points are (an
 * AnnotationAxis); this file turns the page's annotations into pixels, the notes on each point (read in the table view
 * and by the keyboard) and a list for screen readers after the chart.
 */
import { html, nothing, svg } from "lit";
import { txt } from "./axis";
import { AXIS_FONT, registerChartSheet } from "./element";
import { toDate } from "./format";
import { textWidth, truncate } from "./text";

/** A shaded stretch of x, from one x to another (both included): { kind: "period", from: "2026-03", to: "2026-05", label: "Promo" } */
export type PeriodAnnotation = { kind: "period"; from: unknown; to: unknown; label?: string };
/** A moment on x, drawn as a line with a labelled flag: { kind: "event", at: "2026-04-02", label: "Launch" } */
export type EventAnnotation = { kind: "event"; at: unknown; label: string };
/** Where a forecast starts: lines are dashed and paler from here, bars paler and hatched */
export type ForecastAnnotation = { kind: "forecast"; from: unknown; label?: string };
/** A note on the x axis: a period, an event or the start of a forecast */
export type ChartAnnotation = PeriodAnnotation | EventAnnotation | ForecastAnnotation;
/** A least-squares trend line: true or "linear" */
export type ChartTrend = boolean | "linear";

/** Where a chart's points sit: each one's number on x (a time, a number or its index) and its px; `half` is half a band */
export type AnnotationAxis = { nums: number[]; px: number[]; half: number; date: boolean; toNum: (v: unknown) => number };

/** The page's words for annotations */
export const annotationWords = { list: "Annotations", forecast: "Forecast", period: "Period", weekends: "Weekends shaded", trend: "Trend", reference: "Reference line", above: "Above {v}", below: "Below {v}", paused: "Paused" };

const DAY = 86_400_000;
const FLAG_H = 15;
const FLAG_ROWS = 3;

/** True for a value that reads as a calendar date, not a plain number or a word */
function dateLike(v: unknown) {
  return v instanceof Date || (typeof v === "string" && /\d{4}-\d{1,2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4}/.test(v) && toDate(v) !== null);
}

/** An axis of numbers or dates */
export function numberAxis(nums: number[], px: number[], date: boolean, half = 0): AnnotationAxis {
  return { nums, px, half, date, toNum: (v) => (date ? (toDate(v)?.getTime() ?? NaN) : typeof v === "number" ? v : Number(v)) };
}

/** An axis of categories, matched by key or label; categories that are all dates are placed by time */
export function bandAxis(keys: readonly string[], labels: readonly string[], px: number[], half: number): AnnotationAxis {
  const dated = keys.length > 0 && keys.every(dateLike);
  const nums = dated ? keys.map((k) => toDate(k)!.getTime()) : keys.map((_, i) => i);
  const sorted = nums.every((n, i) => i === 0 || n >= nums[i - 1]);
  return {
    nums: sorted ? nums : keys.map((_, i) => i),
    px,
    half,
    date: dated && sorted,
    toNum: (v) => {
      const s = v instanceof Date ? "" : String(v);
      const i = keys.indexOf(s) >= 0 ? keys.indexOf(s) : labels.indexOf(s);
      if (i >= 0) return sorted ? nums[i] : i;
      return dated && sorted ? (toDate(v)?.getTime() ?? NaN) : NaN;
    },
  };
}

/** The px at x number n, between the points round it; null outside them */
function pxAt(a: AnnotationAxis, n: number): number | null {
  const { nums, px } = a;
  const L = nums.length;
  if (!L || !Number.isFinite(n) || n < nums[0] || n > nums[L - 1]) return null;
  let lo = 0;
  let hi = L - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (nums[mid] <= n) lo = mid;
    else hi = mid;
  }
  if (nums[lo] === n || lo === hi) return px[lo];
  if (nums[hi] === n) return px[hi];
  return px[lo] + ((n - nums[lo]) / (nums[hi] - nums[lo])) * (px[hi] - px[lo]);
}

/** The point nearest x number n */
function nearest(a: AnnotationAxis, n: number) {
  let best = -1;
  a.nums.forEach((v, k) => {
    if (best < 0 || Math.abs(v - n) < Math.abs(a.nums[best] - n)) best = k;
  });
  return best;
}

type Flag = { x: number; label: string; row: number; left: boolean; w: number };
export type ResolvedAnnotations = {
  periods: { a: number; b: number; label?: string; text: string }[];
  events: { x: number; label: string; text: string }[];
  forecast: { x: number; k: number; label: string; text: string } | null;
  weekends: [number, number][];
  flags: Flag[];
  /** Each point's notes, read after its value */
  notes: string[][];
  /** Each point is in the forecast */
  ahead: boolean[];
};

export const noAnnotations: ResolvedAnnotations = { periods: [], events: [], forecast: null, weekends: [], flags: [], notes: [], ahead: [] };

/** Where the page's annotations go on this axis, between plot px x0 and x1 */
export function resolveAnnotations(list: readonly ChartAnnotation[] | undefined, a: AnnotationAxis, o: { labels: readonly string[]; x0: number; x1: number; weekends?: boolean }): ResolvedAnnotations {
  const L = a.nums.length;
  const out: ResolvedAnnotations = { periods: [], events: [], forecast: null, weekends: [], flags: [], notes: a.nums.map(() => []), ahead: a.nums.map(() => false) };
  if (!L) return out;
  const lab = (k: number) => o.labels[k] ?? "";
  const clampX = (x: number) => Math.max(o.x0, Math.min(o.x1, x));
  for (const an of list ?? []) {
    if (an.kind === "period") {
      let na = a.toNum(an.from);
      let nb = a.toNum(an.to);
      if (!Number.isFinite(na) || !Number.isFinite(nb)) continue;
      if (nb < na) [na, nb] = [nb, na];
      if (nb < a.nums[0] || na > a.nums[L - 1]) continue;
      const ca = Math.max(na, a.nums[0]);
      const cb = Math.min(nb, a.nums[L - 1]);
      const pa = clampX(pxAt(a, ca)! - a.half);
      const pb = clampX(pxAt(a, cb)! + a.half);
      const ks = a.nums.flatMap((v, k) => (v >= na && v <= nb ? [k] : []));
      ks.forEach((k) => out.notes[k].push(an.label ?? annotationWords.period));
      const text = `${an.label ?? annotationWords.period}: ${ks.length ? `${lab(ks[0])} – ${lab(ks[ks.length - 1])}` : ""}`;
      out.periods.push({ a: pa, b: pb, label: an.label, text });
    } else if (an.kind === "event") {
      const n = a.toNum(an.at);
      const x = pxAt(a, n);
      if (x === null) continue;
      const k = nearest(a, n);
      out.notes[k].push(an.label);
      out.events.push({ x, label: an.label, text: `${an.label}: ${lab(k)}` });
    } else if (an.kind === "forecast" && !out.forecast) {
      const n = a.toNum(an.from);
      if (!Number.isFinite(n) || n > a.nums[L - 1]) continue;
      const k = Math.max(0, a.nums.findIndex((v) => v >= n));
      const x = n <= a.nums[0] ? a.px[0] - a.half : a.half ? a.px[k] - a.half : pxAt(a, n)!;
      const label = an.label ?? annotationWords.forecast;
      for (let j = k; j < L; j++) {
        out.ahead[j] = true;
        out.notes[j].push(label);
      }
      out.forecast = { x: clampX(x), k, label, text: `${label}: ${lab(k)} – ${lab(L - 1)}` };
    }
  }
  if (o.weekends && a.date) out.weekends = weekendSpans(a, o.x0, o.x1);
  // Flags for labelled periods, events and the forecast, left to right; a flag that would overlap goes a row down
  const want = [
    ...out.periods.filter((p) => p.label).map((p) => ({ x: p.a, label: p.label!, inside: true })),
    ...out.events.map((e) => ({ x: e.x, label: e.label, inside: false })),
    ...(out.forecast ? [{ x: out.forecast.x, label: out.forecast.label, inside: false }] : []),
  ].sort((p, q) => p.x - q.x);
  const ends: number[] = [];
  for (const f of want) {
    const w = Math.min(textWidth(f.label, AXIS_FONT) + 10, 140);
    const left = !f.inside && f.x + w > o.x1;
    const start = left ? f.x - w : f.x;
    let row = ends.findIndex((e) => e + 3 <= start);
    if (row < 0) row = ends.length < FLAG_ROWS ? ends.length : ends.indexOf(Math.min(...ends));
    ends[row] = start + w;
    out.flags.push({ x: f.x, label: f.label, row, left, w });
  }
  return out;
}

/** Saturdays and Sundays as px spans, on a date axis with about a point a day or closer */
function weekendSpans(a: AnnotationAxis, x0: number, x1: number): [number, number][] {
  const { nums } = a;
  const L = nums.length;
  if (L < 2) return [];
  const gaps = nums.slice(1).map((v, i) => v - nums[i]).sort((p, q) => p - q);
  if (gaps[gaps.length >> 1] > DAY * 1.5) return [];
  const spans: [number, number][] = [];
  if (a.half) {
    // Categories: the ones that fall on a weekend
    nums.forEach((t, k) => {
      const d = new Date(t).getDay();
      if (d === 0 || d === 6) spans.push([a.px[k] - a.half, a.px[k] + a.half]);
    });
    return spans;
  }
  const day = new Date(nums[0]);
  day.setHours(0, 0, 0, 0);
  while (day.getTime() <= nums[L - 1]) {
    if (day.getDay() === 6) {
      const end = new Date(day);
      end.setDate(end.getDate() + 2);
      const pa = pxAt(a, Math.max(nums[0], day.getTime()));
      const pb = pxAt(a, Math.min(nums[L - 1], end.getTime()));
      if (pa !== null && pb !== null && pb > pa) spans.push([Math.max(x0, pa), Math.min(x1, pb)]);
    }
    day.setDate(day.getDate() + 1);
  }
  return spans;
}

/** The least-squares line through (x, y) pairs; null with fewer than two */
export function leastSquares(xs: readonly number[], ys: readonly number[]): { slope: number; at: (x: number) => number } | null {
  let n = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  xs.forEach((x, i) => {
    const y = ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    n++;
    sx += x;
    sy += y;
    sxx += x * x;
    sxy += x * y;
  });
  const d = n * sxx - sx * sx;
  if (n < 2 || d === 0) return null;
  const slope = (n * sxy - sx * sy) / d;
  const icpt = (sy - slope * sx) / n;
  return { slope, at: (x) => icpt + slope * x };
}

/** A trend line from the first point to the last, and its reading; null when it can't be fitted */
export function trendLine(nums: readonly number[], px: readonly number[], values: readonly number[], y: (v: number) => number, fv: (v: number) => string) {
  const fit = leastSquares(nums, values);
  const k0 = values.findIndex(Number.isFinite);
  let k1 = values.length - 1;
  while (k1 > k0 && !Number.isFinite(values[k1])) k1--;
  if (!fit || k0 < 0 || k1 <= k0) return null;
  const a = fit.at(nums[k0]);
  const b = fit.at(nums[k1]);
  return {
    mark: svg`<line class="tc-chart__trend" x1=${px[k0]} x2=${px[k1]} y1=${y(a)} y2=${y(b)} pointer-events="none"></line>`,
    text: `${annotationWords.trend}: ${fv(a)} – ${fv(b)}`,
  };
}

/** What goes under the marks: weekends and periods, top to bottom of the plot */
export function annotationsBehind(r: ResolvedAnnotations, top: number, bottom: number) {
  if (!r.weekends.length && !r.periods.length) return nothing;
  const h = Math.max(0, bottom - top);
  return svg`<g pointer-events="none">
    ${r.weekends.map(([a, b]) => svg`<rect class="tc-chart__ann-weekend" x=${a} y=${top} width=${Math.max(0, b - a)} height=${h}></rect>`)}
    ${r.periods.map((p) => svg`<rect class="tc-chart__ann-period" x=${p.a} y=${top} width=${Math.max(0, p.b - p.a)} height=${h}></rect>`)}
  </g>`;
}

/** What goes over the marks: event and forecast lines, and the flags at the top */
export function annotationsOver(r: ResolvedAnnotations, top: number, bottom: number) {
  if (!r.events.length && !r.forecast && !r.flags.length) return nothing;
  return svg`<g pointer-events="none">
    ${r.events.map((e) => svg`<line class="tc-chart__ann-line" x1=${e.x} x2=${e.x} y1=${top} y2=${bottom}></line>`)}
    ${r.forecast ? svg`<line class="tc-chart__ann-line" data-forecast x1=${r.forecast.x} x2=${r.forecast.x} y1=${top} y2=${bottom}></line>` : nothing}
    ${r.flags.map((f) => {
      const y = top + f.row * (FLAG_H + 2);
      const x = f.left ? f.x - f.w : f.x;
      return svg`<g class="tc-chart__ann-flag"><rect class="tc-chart__ann-back" x=${x} y=${y} width=${f.w} height=${FLAG_H} rx="4"></rect>${txt(x + 5, y + FLAG_H / 2, truncate(f.label, f.w - 10, AXIS_FONT))}</g>`;
    })}
  </g>`;
}

/** The annotations as a list for screen readers, after the chart */
export function annotationList(items: readonly string[]) {
  if (!items.length) return nothing;
  return html`<ul class="tc-sr-only" aria-label=${annotationWords.list}>${items.map((t) => html`<li>${t}</li>`)}</ul>`;
}

/** Over the plot: a zoomed chart's reset button (when `reset` is given) and the annotations' list */
export function zoomAndList(reset: (() => void) | null, resetWord: string, items: readonly string[]) {
  return html`${reset ? html`<button type="button" class="tc-btn-sm tc-chart__reset" @click=${reset}>${resetWord}<span class="tc-sr-only"> (reset zoom)</span></button>` : nothing}${annotationList(items)}`;
}

/** The list's lines: periods, events, the forecast and weekends; charts add reference lines and the trend */
export function annotationTexts(r: ResolvedAnnotations) {
  return [...r.periods.map((p) => p.text), ...r.events.map((e) => e.text), ...(r.forecast ? [r.forecast.text] : []), ...(r.weekends.length ? [annotationWords.weekends] : [])];
}

/** Every line of the list: the annotations, then reference lines, the trend and anything the chart adds */
export function annotationItems(r: ResolvedAnnotations, refs: readonly { y: number; label?: string }[], trend: { text: string } | null, fv: (v: number) => string, extra: string[] = []) {
  return [...annotationTexts(r), ...refs.map((l) => `${l.label ?? annotationWords.reference}: ${fv(l.y)}`), ...(trend ? [trend.text] : []), ...extra];
}

/** Resolves the annotations and lists them with the reference lines */
export function annotate(list: readonly ChartAnnotation[] | undefined, axis: AnnotationAxis, o: { labels: readonly string[]; x0: number; x1: number; weekends?: boolean; refs: readonly { y: number; label?: string }[]; fv: (v: number) => string }) {
  const ann = resolveAnnotations(list, axis, o);
  return { ann, items: annotationItems(ann, o.refs, null, o.fv) };
}

/** " · Launch" after a point's value, for its notes */
export function noteText(r: ResolvedAnnotations, k: number) {
  const n = r.notes[k];
  return n?.length ? ` · ${n.join(", ")}` : "";
}

let hatchCount = 0;
/** A unique id for a chart's hatch pattern */
export const hatchId = () => `tc-chart-hatch-${++hatchCount}`;

/** A hatch for forecast bars: diagonal lines of the card's colour over the paler fill */
export function hatchPattern(id: string) {
  return svg`<pattern id=${id} class="tc-chart__hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" x2="0" y1="0" y2="6"></line></pattern>`;
}

/** The header's live badge: a dot that breathes while streaming, "Paused" while the pointer or focus holds it */
export function liveBadge(label: string, paused: boolean) {
  return html`<span class="tc-chart__live" ?data-paused=${paused}><span class="tc-chart__live-dot" aria-hidden="true"></span>${paused ? annotationWords.paused : label}</span>`;
}

registerChartSheet(
  "tc-ann",
  /* css */ `
.tc-chart__ann-weekend { fill: var(--tc-plot-zero); opacity: 0.08; }
.tc-chart__ann-period { fill: var(--tc-plot-accent); opacity: 0.1; }
.tc-chart__ann-line { stroke: var(--tc-plot-zero); stroke-width: 1; }
.tc-chart__ann-line[data-forecast] { stroke-dasharray: 4 3; }
.tc-chart__ann-back { fill: var(--tc-plot-bg); stroke: var(--tc-plot-zero); stroke-width: 1; opacity: 0.96; }
.tc-chart__trend { stroke: var(--tc-text-primary); stroke-width: 1.4; stroke-dasharray: 6 4; stroke-linecap: round; }
.tc-chart__hatch line { stroke: var(--tc-plot-bg); stroke-width: 2; }
/* A forecast's candles (or other grouped marks): paler, dashed outlines */
[data-chart] g[data-ahead] > :is(rect, line) { fill-opacity: 0.45; stroke-dasharray: 3 2; }
.tc-chart__swatch[data-trend] { width: 14px; height: 2px; background: repeating-linear-gradient(90deg, var(--tc-text-primary) 0 4px, transparent 4px 7px); }
.tc-chart__live { display: inline-flex; align-items: center; gap: var(--tc-space-1); padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-full); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-primary); background: var(--tc-surface-sunken); white-space: nowrap; }
.tc-chart__live-dot { width: 6px; height: 6px; border-radius: var(--tc-radius-full); background: var(--tc-status-danger-solid); animation: tc-chart-live var(--tc-duration-shimmer) var(--tc-ease-standard) infinite; }
.tc-chart__live[data-paused] .tc-chart__live-dot { animation: none; background: var(--tc-text-muted); }
@keyframes tc-chart-live { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) { .tc-chart__live-dot { animation: none; } }
@media (forced-colors: active) { .tc-chart__live-dot { forced-color-adjust: none; background: CanvasText; } }
`,
);
