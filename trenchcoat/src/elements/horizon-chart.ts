import { html, nothing, svg, type SVGTemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import { reducedMotion } from "../internal/reduced-motion";
import { txt } from "./internal/chart/axis";
import { canvasUnderlay, paintCanvas } from "./internal/chart/canvas";
import { AXIS_FONT, TcChartElement, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { formatDate } from "./internal/chart/format";
import { gridCsv, gridTable, gridTableCss, type Grid } from "./internal/chart/grid-table";
import { plural } from "./internal/chart/i18n";
import { ticksFor, timeTicks } from "./internal/chart/scale";
import { prepSeries, type SeriesModel } from "./internal/chart/series";
import { textWidth, truncate } from "./internal/chart/text";
import type { Accessor, ChartEvent, Row, TooltipData } from "./internal/chart/types";

/*
 * <tc-horizon-chart> – many time series in little height: each series is a short row, its values folded into `bands`
 * layers of the same height. Above the baseline the layers rise from the row's foot in one hue, each band darker than
 * the one below it; below the baseline they hang from the row's top in a second, quieter tone – so a dark patch is a
 * big swing and which way it went shows by where it hangs, not only by its colour. Every row shares the time axis and
 * the band size, so rows compare. The pointer or keyboard puts a crosshair through every row, and the column at the
 * right reads each series' value there (the latest, until then). `sort` orders the rows by their latest value or
 * their peak. Above `canvas-threshold` points the layers are painted on a canvas under the drawing.
 *   · one tab stop: ← → move along the time axis, ↑ ↓ from series to series, Home / End to the first and last time,
 *     Page Up / Down a tenth of the range, ⌘/Ctrl+Home / End to the first and last series
 * One look: one white card, the header its first row.
 *
 *   <tc-horizon-chart heading="Lab sensors" unit=" °C" .data=${[{ x: "2026-03-02T00:00", series: "Freezer A1", y: 0.4 }, …]}></tc-horizon-chart>
 */

/** Folded layers: Lucide's "layers-2" (ISC, lucide.dev) */
const horizonIcon = svg`<path d="M13 13.74a2 2 0 0 1-2 0L2.5 8.87a1 1 0 0 1 0-1.74L11 2.26a2 2 0 0 1 2 0l8.5 4.87a1 1 0 0 1 0 1.74z"></path><path d="m20 14.285 1.5.845a1 1 0 0 1 0 1.74L13 21.74a2 2 0 0 1-2 0l-8.5-4.87a1 1 0 0 1 0-1.74l1.5-.845"></path>`;

/** How the rows are ordered: as in the data, by their latest value, or by their peak – the highest first */
export type HorizonSort = "none" | "latest" | "peak";

type Layer = { d: string; band: number; below: boolean };
type Geo = { labelW: number; valueW: number; x0: number; x1: number; rowH: number; step: number; axisY: number; xs: number[]; canvas: boolean; ticks: { x: number; label: string }[] };

const DAY = 86400000;
/** The space between rows, in px */
const ROW_GAP = 2;
/** The time axis under the rows */
const AXIS_H = 22;

/** Band k of n's shade: lightest nearest the baseline, the full ink for the furthest */
const bandShade = (k: number, n: number, below: boolean) =>
  `color-mix(in srgb, var(--tc-hzn-${below ? "below" : "above"}) ${Math.round(n <= 1 ? 100 : 32 + (68 * k) / (n - 1))}%, var(--tc-plot-bg))`;
const r1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Many time series in little height – each a row of folded bands, above the baseline in one hue rising from the foot
 * and below it in another hanging from the top – on a shared time axis, with a crosshair reading every series, rows
 * sorted by latest value or peak, a canvas for long data, and a table view.
 * @tag tc-horizon-chart
 * @fires tc-view-change - View table or View as chart was picked in the ⋮ menu ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a time, or off the chart ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A time was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 * @fires tc-export - Download as CSV or SVG was picked ({ format, content, filename }: ChartExport); cancelable – prevented, nothing downloads
 */
export class TcHorizonChart<T = Row> extends TcChartElement<null, T> {
  static override ui = "hzn";

  /** The time field – epoch ms, an ISO date or time, a Date, or a number; by default "x" */
  @property({ attribute: false }) accessor x: Accessor<T, unknown> | undefined = undefined;
  /** The value field; by default "y". Rows for the same series and time are added up */
  @property({ attribute: false }) accessor y: Accessor<T, number> | undefined = undefined;
  /** The series field – a row of the chart each; by default "series" */
  @property({ attribute: false }) accessor series: Accessor<T, unknown> | undefined = undefined;
  /** How many layers a row folds into, 1–6 */
  @property({ type: Number }) accessor bands = 3;
  /** The value the bands fold round: above it rises in the first hue, below it hangs in the second */
  @property({ type: Number }) accessor baseline = 0;
  /** The distance from the baseline that fills every band; by default the largest in the data, so every row shares one scale */
  @property({ type: Number }) accessor max: number | undefined = undefined;
  /** "none" keeps the data's order; "latest" puts the highest latest value first; "peak" the highest peak */
  @property() accessor sort: HorizonSort = "none";
  /** Each row's height in px, when `height` isn't set */
  @property({ type: Number, attribute: "row-height" }) accessor rowHeight = 24;
  /** Above this many points (series × times) the layers are painted on a canvas instead of drawn in SVG */
  @property({ type: Number, attribute: "canvas-threshold" }) accessor canvasThreshold = 12000;

  /** @internal The series row in focus: the keyboard's ↑ ↓, or the row under the pointer */
  @state() accessor row = 0;

  protected override readonly kind = "Horizon chart";
  protected override readonly icon = horizonIcon;
  protected override defaultDuration = 600;
  protected override modelKeys = ["x", "y", "series", "bands", "baseline", "max", "sort", "rowHeight", "canvasThreshold"];

  private m: SeriesModel<T> | null = null;
  /** The series' places in the data, in the order drawn */
  private order: number[] = [];
  private layers: Layer[][] = [];
  private times: string[] = [];
  private geo: Geo | null = null;
  private band = 1;
  private version = 0;
  private prepKey: unknown[] = [];
  private layersKey = "";
  private layersTpl: SVGTemplateResult | typeof nothing = nothing;

  private prep(locale: string | undefined): SeriesModel<T> {
    const key = [this.data, this.x, this.y, this.series, locale];
    if (this.m && key.every((k, i) => k === this.prepKey[i])) return this.m;
    this.m = prepSeries(this.data, this.x, this.y ?? "y", this.series ?? "series", { locale, sum: true });
    this.prepKey = key;
    return this.m;
  }

  private get nBands() {
    return Math.max(1, Math.min(6, Math.round(this.bands) || 1));
  }

  protected override defaultHeight(_w: number) {
    const n = this.prep(this.locale).series.length;
    return n * (this.rowHeight + ROW_GAP) + AXIS_H;
  }

  protected override buildModel(f: ChartFrame): ChartModel<null, T> {
    const m = this.prep(f.locale);
    const n = m.keys.length ? m.series.length : 0;
    const { width: W, height: H } = f;
    const base = this.baseline;
    // Each series' latest and peak, for sorting and the value column
    const latest = m.values.map((vs) => {
      for (let k = vs.length - 1; k >= 0; k--) if (Number.isFinite(vs[k])) return vs[k];
      return NaN;
    });
    const peak = m.values.map((vs) => vs.reduce((a, v) => (Number.isFinite(v) && (Number.isNaN(a) || v > a) ? v : a), NaN));
    const order = m.series.map((_, s) => s);
    if (this.sort === "latest" || this.sort === "peak") {
      const by = this.sort === "latest" ? latest : peak;
      order.sort((a, b) => (Number.isFinite(by[b]) ? by[b] : -Infinity) - (Number.isFinite(by[a]) ? by[a] : -Infinity) || a - b);
    }
    this.order = order;
    if (this.row >= n) this.row = Math.max(0, n - 1);

    // Time labels: with the hour when the steps are under a day
    let minStep = Infinity;
    for (let k = 1; k < m.xnum.length; k++) minStep = Math.min(minStep, m.xnum[k] - m.xnum[k - 1]);
    const multiYear = m.xnum.length > 1 && new Date(m.xnum[0]).getFullYear() !== new Date(m.xnum[m.xnum.length - 1]).getFullYear();
    const dateOpts: Intl.DateTimeFormatOptions = minStep < DAY ? { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric", ...(multiYear ? { year: "numeric" as const } : {}) };
    this.times = m.type === "date" ? m.xnum.map((t) => formatDate(t, { locale: f.locale, ...dateOpts })) : m.labels;

    // The layout: names at the left, the value column at the right, the rows between
    let maxAbs = 0;
    for (const vs of m.values) for (const v of vs) if (Number.isFinite(v)) maxAbs = Math.max(maxAbs, Math.abs(v - base));
    const top = this.max !== undefined && this.max > 0 ? this.max : maxAbs || 1;
    const B = this.nBands;
    this.band = top / B;
    const labelW = Math.ceil(Math.min(W * 0.3, Math.max(24, ...m.series.map((s) => textWidth(s, AXIS_FONT, 600))) + 10));
    let valueW = 0;
    for (const vs of m.values) for (const v of vs) if (Number.isFinite(v)) valueW = Math.max(valueW, textWidth(f.fv(v), AXIS_FONT, 600));
    valueW = Math.ceil(Math.max(28, valueW) + 10);
    const x0 = labelW;
    const x1 = Math.max(x0 + 10, W - valueW);
    const rowH = this.height === undefined ? this.rowHeight : Math.max(6, (H - AXIS_H) / Math.max(1, n) - ROW_GAP);
    const step = rowH + ROW_GAP;
    const t0 = m.xnum[0] ?? 0;
    const span = (m.xnum[m.xnum.length - 1] ?? 0) - t0;
    const xs = m.xnum.map((t) => r1(span > 0 ? x0 + ((t - t0) / span) * (x1 - x0) : (x0 + x1) / 2));
    const canvas = n * m.keys.length > this.canvasThreshold;
    const maxTicks = Math.max(2, Math.floor((x1 - x0) / 90));
    const ticks =
      m.type === "date"
        ? timeTicks(t0, t0 + span, maxTicks, f.locale).map((t) => ({ x: x0 + ((t.t - t0) / (span || 1)) * (x1 - x0), label: t.label }))
        : m.type === "number"
          ? ticksFor(t0, t0 + span, maxTicks).map((t) => ({ x: x0 + ((t - t0) / (span || 1)) * (x1 - x0), label: m.labels[m.xnum.indexOf(t)] ?? String(t) }))
          : Array.from({ length: Math.min(maxTicks, m.keys.length) }, (_, j) => {
              const k = Math.round((j * (m.keys.length - 1)) / Math.max(1, Math.min(maxTicks, m.keys.length) - 1));
              return { x: xs[k], label: m.labels[k] };
            });
    this.geo = { labelW, valueW, x0, x1, rowH, step, axisY: n * step + 4, xs, canvas, ticks };

    // The layers: each row's values split at the baseline, then cut into bands
    this.layers = order.map((s, r) => {
      const y0 = r * step;
      const yb = y0 + rowH;
      const vs = m.values[s];
      // Runs of known values, with a point added where a run crosses the baseline so the layers meet there
      const runs: { x: number; v: number }[][] = [];
      let run: { x: number; v: number }[] = [];
      for (let k = 0; k < vs.length; k++) {
        const v = vs[k];
        if (!Number.isFinite(v)) {
          if (run.length) runs.push(run);
          run = [];
          continue;
        }
        const prev = run[run.length - 1];
        if (prev && (prev.v - base) * (v - base) < 0) {
          const t = (base - prev.v) / (v - prev.v);
          run.push({ x: r1(prev.x + t * (xs[k] - prev.x)), v: base });
        }
        run.push({ x: xs[k], v });
      }
      if (run.length) runs.push(run);
      const out: Layer[] = [];
      for (const below of [false, true])
        for (let b = 0; b < B; b++) {
          const lo = b * this.band;
          let d = "";
          let any = false;
          for (const pts of runs) {
            const h = pts.map((p) => Math.max(0, Math.min(this.band, (below ? base - p.v : p.v - base) - lo)) / this.band);
            if (!h.some((v) => v > 0)) continue;
            any = true;
            const edge = below ? y0 : yb;
            const dir = below ? 1 : -1;
            // A run of one point is drawn a pixel wide
            const xsr = pts.length === 1 ? [pts[0].x - 0.5, pts[0].x + 0.5] : pts.map((p) => p.x);
            const hs = pts.length === 1 ? [h[0], h[0]] : h;
            d += `M${xsr[0]},${edge}` + xsr.map((x, k) => `L${x},${r1(edge + dir * hs[k] * rowH)}`).join("") + `L${xsr[xsr.length - 1]},${edge}Z`;
          }
          if (any) out.push({ d, band: b, below });
        }
      return out;
    });
    this.version++;

    const D = this.duration ?? this.defaultDuration;
    const marks = [{ key: "__clock", to: [1], from: [0], delay: canvas ? 0 : D * 0.9, data: null }];
    const events: ChartEvent<T>[] = n
      ? m.keys.map((key, k) => ({ datum: null, index: k, key, label: this.times[k], value: null, formatted: plural(n, "series", "series") }))
      : [];
    const above = order.filter((s) => Number.isFinite(latest[s]) && latest[s] > base).length;
    const summary = n
      ? `${plural(n, "series", "series")} over ${plural(m.keys.length, "time")}, ${this.times[0]} to ${this.times[this.times.length - 1]}; at the latest time ${above} above ${f.fv(base)} and ${order.filter((s) => Number.isFinite(latest[s]) && latest[s] < base).length} below; the largest distance from it ${f.fv(maxAbs)}`
      : "";
    return { marks, events, summary };
  }

  /** The value of the series in row r at time k, as written */
  private valueAt(r: number, k: number | null) {
    const m = this.m;
    if (!m) return "–";
    const vs = m.values[this.order[r]];
    let at = k;
    if (at === null) for (let j = vs.length - 1; j >= 0 && at === null; j--) if (Number.isFinite(vs[j])) at = j;
    const v = at === null ? NaN : vs[at];
    return Number.isFinite(v) ? this.frame.fv(v) : "–";
  }

  protected override tip(i: number, _f: ChartFrame): TooltipData | null {
    const g = this.geo;
    const m = this.m;
    if (!g || !m || !m.series.length) return null;
    const v = m.values[this.order[this.row]]?.[i];
    const level = Number.isFinite(v) ? Math.min(this.nBands - 1, Math.floor(Math.abs(v - this.baseline) / this.band)) : 0;
    return {
      x: g.xs[i],
      y: this.row * g.step,
      title: this.times[i],
      rows: [{ label: m.series[this.order[this.row]], value: this.valueAt(this.row, i), color: Number.isFinite(v) ? bandShade(level, this.nBands, v < this.baseline) : undefined }],
    };
  }

  protected override plotMove(px: number, py: number, e: PointerEvent) {
    const g = this.geo;
    if (!g || !g.xs.length) return;
    // The nearest time
    let lo = 0;
    let hi = g.xs.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (g.xs[mid] < px) lo = mid;
      else hi = mid;
    }
    const k = Math.abs(g.xs[hi] - px) < Math.abs(g.xs[lo] - px) ? hi : lo;
    const r = Math.floor(py / g.step);
    if (r >= 0 && r < this.order.length) this.row = r;
    this.setActive(k, e.pointerType === "touch" ? "touch" : "pointer");
  }

  /** ↑ ↓ move between series; Page Up / Down a tenth of the times; ⌘/Ctrl+Home / End the first and last series */
  protected override keyFirst(e: KeyboardEvent): boolean {
    const n = this.order.length;
    const count = this.model.events.length;
    if (!n || !count || e.altKey) return false;
    const at = this.active ?? count - 1;
    const mod = e.ctrlKey || e.metaKey;
    let row = this.row;
    let k = at;
    switch (e.key) {
      case "ArrowUp":
      case "ArrowDown":
        // Nothing active yet: the shared keyboard starts at an end
        if (this.active === null) return false;
        row = Math.max(0, Math.min(n - 1, row + (e.key === "ArrowDown" ? 1 : -1)));
        break;
      case "PageUp":
      case "PageDown": {
        const jump = Math.max(1, Math.round(count / 10));
        k = Math.max(0, Math.min(count - 1, at + (e.key === "PageDown" ? jump : -jump)));
        break;
      }
      case "Home":
      case "End":
        if (!mod) return false;
        row = e.key === "Home" ? 0 : n - 1;
        break;
      default:
        return false;
    }
    this.row = row;
    this.setActive(k, "keyboard");
    return true;
  }

  /** "Tue, Mar 3, 2:00 PM · Freezer B2: 1.4 °C, 3 of 24 series" */
  protected override announcement() {
    if (this.via !== "keyboard" || this.active === null || !this.m) return null;
    return `${this.times[this.active]} · ${this.m.series[this.order[this.row]]}: ${this.valueAt(this.row, this.active)}, ${this.row + 1} of ${this.order.length} series`;
  }

  private onClick = () => {
    if (this.active !== null) this.clickMark(this.active);
  };

  protected override headerLegend() {
    if (!this.model.events.length) return nothing;
    const f = this.frame;
    const B = this.nBands;
    const swatches = (below: boolean) => Array.from({ length: B }, (_, k) => html`<span class="tc-chart__swatch" style=${`background: ${bandShade(k, B, below)}`}></span>`);
    const base = f.fv(this.baseline);
    return html`<div class="ui-hzn__legend" role="img" aria-label=${`Above ${base}: ${plural(B, "band")} rising from each row's foot, darker the further above; below ${base}: ${plural(B, "band")} hanging from each row's top, darker the further below; each band ${f.fv(this.band)}`}>
      <span class="ui-hzn__key" aria-hidden="true">Above ${base}<span class="ui-hzn__ramp">${swatches(false)}</span></span>
      <span class="ui-hzn__key" aria-hidden="true">Below<span class="ui-hzn__ramp" data-below>${swatches(true)}</span></span>
      <span aria-hidden="true">Band ${f.fv(this.band)}</span>
    </div>`;
  }

  /** The layers as SVG, a group per row so the entrance can fade them in from the top */
  private drawLayers(enter: boolean, wait: boolean) {
    const key = `${this.version}|${enter}|${wait}`;
    if (key === this.layersKey) return this.layersTpl;
    const D = this.duration ?? this.defaultDuration;
    const B = this.nBands;
    this.layersTpl = svg`<g ?data-wait=${wait}>${this.layers.map((list, r) => {
      const delay = Math.round((r / Math.max(1, this.layers.length - 1)) * D * 0.8);
      return svg`<g class="ui-hzn__row" ?data-enter=${enter} style=${enter ? `--tc-hzn-delay: ${delay}ms` : ""}>${list.map(
        (l) => svg`<path class="ui-hzn__band" ?data-below=${l.below} d=${l.d} style=${`fill: ${bandShade(l.band, B, l.below)}`}></path>`,
      )}</g>`;
    })}</g>`;
    this.layersKey = key;
    return this.layersTpl;
  }

  protected override draw(f: ChartFrame) {
    const g = this.geo;
    const m = this.m;
    if (!g || !m) return svg``;
    const { width: W, height: H } = f;
    const enabled = !this.still && !reducedMotion();
    const mo = this.motion;
    const k = this.active;
    const focusRow = k !== null ? this.row : -1;
    return svg`<g @click=${this.onClick}>
      <rect class="tc-chart__hit" x="0" y="0" width=${W} height=${H}></rect>
      ${this.order.map((s, r) => {
        const y = r * g.step;
        return svg`<rect class="ui-hzn__track" x=${g.x0} y=${y} width=${g.x1 - g.x0} height=${g.rowH}></rect>
          ${txt(0, y + g.rowH / 2, truncate(m.series[s], g.labelW - 10, AXIS_FONT, r === focusRow ? 600 : 400), { strong: r === focusRow })}
          ${txt(W, y + g.rowH / 2, this.valueAt(r, k), { anchor: "end", cls: "value", strong: r === focusRow })}`;
      })}
      ${g.canvas ? nothing : keyed(mo.generation, this.drawLayers(enabled && (mo.waiting || mo.animating), mo.waiting))}
      <line class="tc-chart__grid" x1=${g.x0} x2=${g.x1} y1=${g.axisY - 2} y2=${g.axisY - 2}></line>
      ${g.ticks.map((t) => txt(Math.max(g.x0, Math.min(g.x1, t.x)), g.axisY + 8, t.label, { anchor: t.x - g.x0 < 20 ? "start" : g.x1 - t.x < 20 ? "end" : "middle" }))}
      ${k !== null
        ? svg`<line class="ui-hzn__cross" x1=${g.xs[k]} x2=${g.xs[k]} y1="0" y2=${g.axisY - 2}></line>
            <rect class="tc-chart__focus ui-hzn__ring" x=${g.x0 - 1} y=${this.row * g.step - 1} width=${g.x1 - g.x0 + 2} height=${g.rowH + 2} rx="2"></rect>`
        : nothing}
    </g>`;
  }

  protected override underlay(_f: ChartFrame) {
    return this.geo?.canvas ? canvasUnderlay() : nothing;
  }

  /** The canvas: every row's layers, the same paths as the SVG would draw */
  protected override paintUnderlay(plot: HTMLElement, f: ChartFrame) {
    if (!this.geo?.canvas) return;
    const B = this.nBands;
    const t = Math.max(0, Math.min(1, this.motion.get("__clock")?.[0] ?? 1));
    paintCanvas(plot, f.width, f.height, (ctx, color) => {
      ctx.globalAlpha = t;
      for (const list of this.layers)
        for (const l of list) {
          ctx.fillStyle = color(bandShade(l.band, B, l.below));
          ctx.fill(new Path2D(l.d));
        }
      ctx.globalAlpha = 1;
    });
  }

  /** The numbers as a table: a row per time, a column per series in the order drawn */
  private grid(): Grid {
    const m = this.m!;
    const f = this.frame;
    return {
      caption: this.heading || this.kind,
      corner: "Time",
      columns: this.order.map((s) => m.series[s]),
      rows: m.keys.map((_, k) => {
        const vs = this.order.map((s) => m.values[s][k]);
        return { head: this.times[k], cells: vs.map((v) => (Number.isFinite(v) ? f.fv(v) : "")), raw: vs.map((v) => (Number.isFinite(v) ? v : null)) };
      }),
    };
  }

  protected override csvRows() {
    return gridCsv(this.grid());
  }

  protected override render() {
    const has = this.model.events.length > 0 && this.m !== null;
    return html`${super.render()}${has ? gridTable(this.grid(), this.view === "table") : nothing}`;
  }

  static override css =
    gridTableCss("hzn") +
    /* css */ `
/* The inks above and below the baseline, and the crosshair – override any on the element */
[data-ui="hzn"] {
  --tc-hzn-above: var(--tc-plot-accent);
  --tc-hzn-below: var(--tc-plot-line-rest);
  --tc-hzn-cross: var(--tc-text-primary);
}
.ui-hzn__track { fill: var(--tc-plot-grid); opacity: 0.35; }
.ui-hzn__band { pointer-events: none; }
.ui-hzn__cross { stroke: var(--tc-hzn-cross); stroke-width: 1; pointer-events: none; shape-rendering: crispEdges; }
.ui-hzn__ring { pointer-events: none; }
/* Before the chart is on screen the rows wait unseen, then fade in from the top */
[data-wait] > .ui-hzn__row { opacity: 0; }
.ui-hzn__row[data-enter] { animation: ui-hzn-in var(--tc-duration-slow) var(--tc-ease-out) both; animation-delay: var(--tc-hzn-delay); }
@keyframes ui-hzn-in { from { opacity: 0; } to { opacity: 1; } }
/* The legend: the bands above, the bands below, and how much a band holds */
.ui-hzn__legend { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-3); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-hzn__key { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); }
.ui-hzn__ramp { display: inline-flex; gap: var(--tc-space-0-5); }
/* Below hangs from the top: its swatches are notched at the top edge, the way the layers hang */
.ui-hzn__ramp[data-below] .tc-chart__swatch { border-top: 2px solid var(--tc-text-muted); }
.ui-hzn__ramp:not([data-below]) .tc-chart__swatch { border-bottom: 2px solid var(--tc-text-muted); }
@media (forced-colors: active) {
  .ui-hzn__band, .ui-hzn__ramp .tc-chart__swatch { forced-color-adjust: none; }
  .ui-hzn__cross { stroke: CanvasText; }
  .ui-hzn__ring { stroke: Highlight; }
}
`;
}

if (!customElements.get("tc-horizon-chart")) customElements.define("tc-horizon-chart", TcHorizonChart);

declare global {
  interface HTMLElementTagNameMap {
    "tc-horizon-chart": TcHorizonChart;
  }
}
