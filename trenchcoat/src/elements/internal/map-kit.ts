/*
 * What the map charts share besides geo.ts: stepped colour scales, symbol shapes that tell categories apart without
 * colour, a zoom-and-pan view, coordinates in words, and the small icons on their buttons.
 */
import { svg } from "lit";
import { quantileSorted } from "./chart/geometry";

/* ---------- Stepped colour ---------- */

export type StepMethod = "quantize" | "quantile";
export type StepScale = "sequential" | "diverging";

/** One step of a stepped scale: its bounds (lo inclusive, hi exclusive but the last), its colour and its words */
export interface Step {
  lo: number;
  hi: number;
  color: string;
  label: string;
}

/** Values cut into steps: the breaks between them, each value's step, and each step's colour and range */
export interface Steps {
  breaks: number[];
  steps: Step[];
  /** The step a value falls in */
  of(v: number): number;
}

/**
 * Cuts values into steps – at `thresholds` when given, else `count` equal ranges (quantize, symmetric round the
 * midpoint when diverging) or equal counts (quantile) – and gives each a colour: one ink deepening for sequential,
 * two inks either side of `midpoint` for diverging. Colours mix `high` (and `low`) into `base`, CSS variables
 */
export function makeSteps(
  values: readonly number[],
  o: { method: StepMethod; scale: StepScale; count: number; thresholds?: readonly number[] | null; midpoint: number; fmt: (v: number) => string; high: string; low: string; base: string },
): Steps {
  const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
  const min = sorted[0] ?? 0;
  const max = sorted[sorted.length - 1] ?? 0;
  const n = Math.max(2, Math.min(9, Math.round(o.count) || 5));
  let breaks: number[];
  let lo = min;
  let hi = max;
  if (o.thresholds?.length) breaks = [...o.thresholds].filter(Number.isFinite).sort((a, b) => a - b);
  else if (o.method === "quantile" && sorted.length) {
    breaks = [];
    for (let k = 1; k < n; k++) breaks.push(quantileSorted(sorted, k / n));
  } else {
    if (o.scale === "diverging") {
      const dev = Math.max(Math.abs(min - o.midpoint), Math.abs(max - o.midpoint)) || 1;
      lo = o.midpoint - dev;
      hi = o.midpoint + dev;
    }
    breaks = [];
    for (let k = 1; k < n; k++) breaks.push(lo + ((hi - lo) * k) / n);
  }
  breaks = breaks.filter((b, i) => i === 0 || b > breaks[i - 1]);
  const explicit = !!o.thresholds?.length;
  const edges = [Math.min(lo, breaks[0] ?? lo), ...breaks, Math.max(hi, breaks[breaks.length - 1] ?? hi)];
  const count = breaks.length + 1;
  const dev = Math.max(Math.abs(edges[0] - o.midpoint), Math.abs(edges[count] - o.midpoint)) || 1;
  const steps: Step[] = [];
  for (let k = 0; k < count; k++) {
    const a = edges[k];
    const b = edges[k + 1];
    let color: string;
    if (o.scale === "diverging") {
      const u = Math.max(-1, Math.min(1, ((a + b) / 2 - o.midpoint) / dev));
      const p = Math.round(8 + 92 * Math.abs(u));
      color = `color-mix(in oklab, ${u < 0 ? o.low : o.high} ${p}%, ${o.base})`;
    } else color = `color-mix(in oklab, ${o.high} ${Math.round(18 + (82 * k) / Math.max(1, count - 1))}%, ${o.base})`;
    const label = explicit && k === 0 ? `< ${o.fmt(b)}` : explicit && k === count - 1 ? `≥ ${o.fmt(a)}` : `${o.fmt(a)}–${o.fmt(b)}`;
    steps.push({ lo: a, hi: b, color, label });
  }
  const of = (v: number) => {
    let k = 0;
    while (k < breaks.length && v >= breaks[k]) k++;
    return k;
  };
  return { breaks, steps, of };
}

/* ---------- Symbols ---------- */

export type SymbolShape = "circle" | "square" | "diamond" | "triangle" | "cross" | "star";
export const SHAPES: readonly SymbolShape[] = ["circle", "square", "diamond", "triangle", "cross", "star"];

const n1 = (v: number) => Math.round(v * 10) / 10;

/** A symbol's path round (x, y), with about the area of a circle of radius r */
export function symbolPath(shape: SymbolShape, x: number, y: number, r: number): string {
  switch (shape) {
    case "square": {
      const s = r * 0.886;
      return `M${n1(x - s)} ${n1(y - s)}h${n1(2 * s)}v${n1(2 * s)}h${n1(-2 * s)}Z`;
    }
    case "diamond": {
      const s = r * 1.253;
      return `M${n1(x)} ${n1(y - s)}L${n1(x + s)} ${n1(y)}L${n1(x)} ${n1(y + s)}L${n1(x - s)} ${n1(y)}Z`;
    }
    case "triangle": {
      const s = r * 1.555;
      const h = s * 0.866;
      return `M${n1(x)} ${n1(y - (h * 2) / 3)}L${n1(x + s / 2)} ${n1(y + h / 3)}L${n1(x - s / 2)} ${n1(y + h / 3)}Z`;
    }
    case "cross": {
      const a = r * 0.42;
      const b = r * 1.15;
      return `M${n1(x - a)} ${n1(y - b)}h${n1(2 * a)}v${n1(b - a)}h${n1(b - a)}v${n1(2 * a)}h${n1(a - b)}v${n1(b - a)}h${n1(-2 * a)}v${n1(a - b)}h${n1(a - b)}v${n1(-2 * a)}h${n1(b - a)}Z`;
    }
    case "star": {
      let d = "";
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 ? r * 0.62 : r * 1.32;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        d += `${k ? "L" : "M"}${n1(x + rr * Math.cos(a))} ${n1(y + rr * Math.sin(a))}`;
      }
      return `${d}Z`;
    }
    default:
      return `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`;
  }
}

/* ---------- Zoom and pan ---------- */

/** A view onto the map: scale k, then translation (x, y) in px – screen = base × k + t */
export interface MapView {
  k: number;
  x: number;
  y: number;
}

export const HOME_VIEW: MapView = { k: 1, x: 0, y: 0 };

/** Keeps the view's map covering the plot: no panning past the edges, no zooming out past the whole map */
export function clampView(v: MapView, width: number, height: number, maxK: number): MapView {
  const k = Math.max(1, Math.min(maxK, v.k));
  return { k, x: Math.min(0, Math.max(width - width * k, v.x)), y: Math.min(0, Math.max(height - height * k, v.y)) };
}

/** Zooms by a factor about (cx, cy) in plot px */
export function zoomAbout(v: MapView, factor: number, cx: number, cy: number, width: number, height: number, maxK: number): MapView {
  const k = Math.max(1, Math.min(maxK, v.k * factor));
  const f = k / v.k;
  return clampView({ k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f }, width, height, maxK);
}

/* ---------- Words ---------- */

/** 45.0812, -37.35 → "45.08° N, 37.35° W" */
export function formatLatLon(lat: number, lon: number, locale?: string) {
  const f = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  return `${f.format(Math.abs(lat))}° ${lat < 0 ? "S" : "N"}, ${f.format(Math.abs(lon))}° ${lon < 0 ? "W" : "E"}`;
}

/** 1 → "1st", 2 → "2nd" (English ordinals for the ranked list) */
export function ordinal(n: number) {
  const t = n % 100;
  const s = t >= 11 && t <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${s}`;
}

/* ---------- Icons (Lucide, ISC) ---------- */

export const mapIcon = svg`<path d="M14.1 6.6 9.9 4.5a2 2 0 0 0-1.8 0L3.6 6.7A1 1 0 0 0 3 7.6v12.1a1 1 0 0 0 1.4.9l3.7-1.9a2 2 0 0 1 1.8 0l4.2 2.1a2 2 0 0 0 1.8 0l4.5-2.2a1 1 0 0 0 .6-.9V5.6a1 1 0 0 0-1.4-.9l-3.7 1.9a2 2 0 0 1-1.8 0"></path><path d="M15 6.8v15"></path><path d="M9 3.2v15"></path>`;
export const plusIcon = svg`<path d="M5 12h14"></path><path d="M12 5v14"></path>`;
export const minusIcon = svg`<path d="M5 12h14"></path>`;
export const resetIcon = svg`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>`;
export const closeIcon = svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`;
