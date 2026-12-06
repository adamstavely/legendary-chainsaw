/*
 * What Line Chart draws (ported from ztd-charts' XYChart, MIT, © 2026 Junhan2 –
 * https://github.com/Junhan2/ztd-charts): values over x – dates, numbers or categories – as lines or filled areas
 * (overlapping, stacked, stacked to 100%, or a streamgraph round a moving centre – ztd's StreamGraph), the
 * nearest x under the pointer read across every series, names at the lines' ends, reference lines, and long series
 * thinned to about two points per pixel. Not from ztd: `lower` and `upper` shade a band round each line – an
 * uncertainty or forecast range – that glides with it; `compare` draws the emphasised series' last period as a quiet
 * dashed line behind it, with this period against the last in the tooltip.
 */
import { html, nothing, svg } from "lit";
import { property, state } from "lit/decorators.js";
import { fitTickLabels, gridY, thinLabels, txt, yAxisWidth } from "./axis";
import { brushBand, ChartBrush, changeRatio, defaultBrushWords, extremeTags, signedPercent, type BrushMode, type BrushRange, type XRange } from "./brush";
import { AXIS_FONT, categoricalInk, emphasisInk, registerChartSheet, TcChartElement, type ChartFrame, type ChartModel } from "./element";
import { numGetter } from "./accessor";
import { makeTickFormatter } from "./format";
import { areaPath, linePath, nearestIndex, type Curve } from "./geometry";
import { resolveHighlight } from "./highlight";
import { dataSignature, lttb } from "./parse";
import { extent, fitDomain, scaleLinear, timeTicks } from "./scale";
import { bucketSeries, prepSeries, type SeriesModel, type XType } from "./series";
import { insideOut, stack } from "./stack";
import { dodgeVertical, textWidth, truncate } from "./text";
import { referenceLabels, referenceLines, type ReferenceLine } from "./reference";
import { annotationsBehind, annotationItems, annotationsOver, annotationWords, bandAxis, liveBadge, noAnnotations, noteText, numberAxis, resolveAnnotations, trendLine, zoomAndList, type ChartAnnotation, type ChartTrend } from "./annotations";
import { holdWhileAttended, LiveVoice, windowStart } from "./live";
import { wideTable } from "./table";
import type { Accessor, Row, TooltipData } from "./types";

export type XYColorMode = "highlight" | "categorical";
export type XYReferenceLine = ReferenceLine;
/** How series pile up: "none" (overlapping), "stacked", "percent" (to 100%) or "stream" (round a moving centre) */
export type XYStack = "none" | "stacked" | "percent" | "stream";
/** A streamgraph's centre: "wiggle" keeps the layers from swaying; "silhouette" centres them on a straight line */
export type StreamOffset = "wiggle" | "silhouette";

/** Details of tc-brush */
export type ChartBrushChange = { range: XRange | null };

/** A series as drawn: its points, an area's floor, and its band's x, low and high edges (px) where it has one */
type SeriesDraw = { s: number; name: string; pts: number[]; xs: number[]; ks: number[]; base?: number[]; band?: { xs: number[]; lo: number[]; up: number[] }; cmp?: { xs: number[]; ys: number[] }; ink: string; hi: boolean; shade?: number };

let gradCount = 0;

/** The quiet ink for lines that aren't emphasised – stronger than an area's, so a thin line still reads */
const LINE_REST = "var(--tc-plot-line-rest)";
/** A split line's inks: above the baseline and below it */
const SPLIT_UP = "var(--tc-status-success-solid)";
const SPLIT_DOWN = "var(--tc-status-danger-solid)";
/** The most points a live chart keeps */
const LIVE_CAP = 5000;

/** Keeps x indexes a…b (both included) of a model */
function sliceModel<T>(m: SeriesModel<T>, a: number, b: number): SeriesModel<T> {
  const lo = Math.max(0, Math.min(a, b));
  const hi = Math.min(m.keys.length - 1, Math.max(a, b));
  const keys = m.keys.slice(lo, hi + 1);
  return {
    type: m.type,
    keys,
    xnum: m.type === "band" ? keys.map((_, i) => i) : m.xnum.slice(lo, hi + 1),
    labels: m.labels.slice(lo, hi + 1),
    series: m.series,
    values: m.values.map((r) => r.slice(lo, hi + 1)),
    rows: m.rows.map((r) => r.slice(lo, hi + 1)),
  };
}

/**
 * @fires tc-brush - A range of x was picked by dragging or Shift+arrows and Enter, or cleared ({ range }: ChartBrushChange)
 */
export abstract class XYChart<T = Row> extends TcChartElement<SeriesDraw, T> {
  /** The x field – dates ("2026-03"), numbers or categories; by default "x" */
  @property({ attribute: false }) accessor x: Accessor<T, unknown> | undefined = undefined;
  /** The y field; a list of fields draws each as a series (a wide table); by default "y" */
  @property({ attribute: false }) accessor y: Accessor<T, number> | string[] | undefined = undefined;
  /** The series field, for a long table with one row per x and series */
  @property({ attribute: false }) accessor series: Accessor<T, string> | undefined = undefined;
  /** How lines bend between points: "smooth", "linear", "step" or "monotone" */
  @property() accessor curve: Curve = "smooth";
  /** What x is, when guessing from the values isn't right: "date", "number" or "band" */
  @property({ attribute: "x-type" }) accessor xType: XType | undefined = undefined;
  /** A fixed y range, [low, high] */
  @property({ attribute: false }) accessor yDomain: [number, number] | undefined = undefined;
  /** Starts the y axis at zero; by default only for areas */
  @property({ type: Boolean }) accessor zero: boolean | undefined = undefined;
  /** "highlight" paints the emphasised series and leaves the rest quiet; "categorical" gives each its own ink */
  @property({ attribute: "color-mode" }) accessor colorMode: XYColorMode | undefined = undefined;
  /** Names the series at their lines' ends; by default when there are several */
  @property({ type: Boolean, attribute: "end-labels" }) accessor endLabels: boolean | undefined = undefined;
  /** Above this many points a series is thinned (LTTB); by default about two per pixel */
  @property({ type: Number, attribute: "max-points" }) accessor maxPoints: number | undefined = undefined;
  /** Dashed horizontal lines, with an optional label: a target, a limit */
  @property({ attribute: false }) accessor referenceLines: XYReferenceLine[] = [];
  /** The y axis' title, above it: a unit, "Requests / min" */
  @property({ attribute: "y-label" }) accessor yLabel: string | undefined = undefined;
  /** A band's low edge round each line – an uncertainty or forecast range – with `upper`; with a list of y fields only the emphasised series has one. Not for stacked areas */
  @property({ attribute: false }) accessor lower: Accessor<T, number> | undefined = undefined;
  /** A band's high edge, with `lower` */
  @property({ attribute: false }) accessor upper: Accessor<T, number> | undefined = undefined;
  /** Last period's value at each x – the emphasised series' – drawn as a quiet dashed line behind it, with the change in the tooltip. Not for stacked areas */
  @property({ attribute: false }) accessor compare: Accessor<T, number> | undefined = undefined;
  /** What the compared line is called (default "Last period") */
  @property({ attribute: "compare-label" }) accessor compareLabel = "Last period";
  /** What the emphasised line is called beside it, when it has no series name (default "This period") */
  @property({ attribute: "current-label" }) accessor currentLabel = "This period";
  /** Dragging across the plot (or Shift+arrows, then Enter) picks a range of x: "select" shows its change, high and low; "zoom" narrows the chart to it */
  @property() accessor brush: BrushMode = "none";
  /** Notes on x: shaded periods ({ kind: "period", from, to, label }), events ({ kind: "event", at, label }) and where a forecast starts ({ kind: "forecast", from }) – listed for screen readers after the chart and read with each point */
  @property({ attribute: false }) accessor annotations: ChartAnnotation[] = [];
  /** A least-squares trend line through the emphasised series: true or "linear". Not for stacked areas */
  @property({ converter: (v: string | null): ChartTrend => (v === null || v === "false" ? false : v === "linear" ? "linear" : true) }) accessor trend: ChartTrend = false;
  /** Shades Saturdays and Sundays, on a date axis with a point a day or closer */
  @property({ type: Boolean, attribute: "shade-weekends" }) accessor shadeWeekends = false;
  /** Colours the emphasised line (or area) one way above this y value and another below it, named in the legend. Not for stacked areas */
  @property({ type: Number, attribute: "baseline-split" }) accessor baselineSplit: number | undefined = undefined;
  /** Streams: new points – from `push()` or a growing `data` – glide in from the right, the y axis eases to fit, and a Live badge shows; the pointer or focus on the chart pauses it */
  @property({ type: Boolean }) accessor live = false;
  /** The live badge's words (default "Live") */
  @property({ attribute: "live-label" }) accessor liveLabel = "Live";
  /** With `live`, how much x stays in view: ms on a date axis, units on a number axis, points on categories; by default all of it */
  @property({ type: Number }) accessor window: number | undefined = undefined;
  /** With `live`, the fewest seconds between the status region's readings of the newest point (default 10) */
  @property({ type: Number, attribute: "announce-every" }) accessor announceEvery = 10;

  /** @internal The pointer or focus is holding a live chart still */
  @state() accessor paused = false;

  /** @internal The zoomed range in the full x order, with the data it was picked on */
  @state() accessor zoomed: { sig: string; range: [number, number] } | null = null;
  /** @internal Bumped when the picked range changes */
  @state() accessor brushTick = 0;

  private picker = new ChartBrush({
    count: () => this.sm.keys.length,
    indexAt: (x) => nearestIndex(this.g.centers, x),
    inPlot: (x, y) => x >= this.g.x0 - 4 && x <= this.g.x1 + 4 && y >= this.g.top && y <= this.frame.height - this.g.bottom,
    keep: () => this.brush !== "zoom",
    changed: () => this.brushTick++,
    commit: (r) => this.commitBrush(r),
  });
  private full: SeriesModel<T> | null = null;
  private ann = noAnnotations;
  private annItems: string[] = [];
  private trendFit: ReturnType<typeof trendLine> = null;
  /** A live chart's data while it's held still */
  private frozen: readonly T[] | null = null;
  private voice = new LiveVoice(() => this.requestUpdate());
  private lastLive: string | null = null;
  private unhold: (() => void) | null = null;

  override connectedCallback() {
    super.connectedCallback();
    this.unhold = holdWhileAttended(this, (held) => {
      this.frozen = held && this.live ? this.data : null;
      this.paused = held && this.live;
    });
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.unhold?.();
    this.voice.stop();
  }

  /** Adds a point at the end of `data` – on a live chart it glides in from the right */
  push(point: T) {
    this.data = [...this.data, point].slice(-LIVE_CAP);
  }
  /**
   * The table and CSV with a column per series: every x in all the data (not only a zoomed stretch or the thinned
   * points), each series' value there; a band's low and high edges and the compared period in columns of their own;
   * each series' total last when totals show
   */
  protected override tableModel(limit?: number) {
    const m = this.fullModel;
    if (!m) return super.tableModel(limit);
    const many = m.series.length > 1;
    const flat = this.stackMode() === "none";
    const cs = [...this.hiSet][0] ?? 0;
    const cmp = flat && this.compare !== undefined;
    const names: string[] = [];
    const values: number[][] = [];
    const sums: boolean[] = [];
    const add = (name: string, vals: number[], sum: boolean) => {
      if (!sum && !vals.some(Number.isFinite)) return;
      names.push(name);
      values.push(vals);
      sums.push(sum);
    };
    const read = (s: number, get: (r: T, k: number) => number) => m.keys.map((_, k) => (m.rows[s]?.[k] ? get(m.rows[s][k] as T, k) : NaN));
    m.series.forEach((sn, s) => {
      const name = sn || (many ? `Series ${s + 1}` : cmp ? this.currentLabel : this.words.value);
      add(name, m.values[s], true);
      if (flat && this.lower !== undefined && this.upper !== undefined) {
        const lo = read(s, numGetter(this.lower, "lower"));
        const up = read(s, numGetter(this.upper, "upper"));
        add(many ? `${name} low` : "Low", lo.map((a, k) => Math.min(a, up[k])), false);
        add(many ? `${name} high` : "High", up.map((b, k) => Math.max(lo[k], b)), false);
      }
      if (cmp && s === cs) add(this.compareLabel, read(s, numGetter(this.compare!, "compare")), false);
    });
    const fv = this.frame.fv;
    const t = wideTable({ header: this.tableHeader(), labels: m.labels, series: names, values, text: (v) => fv(v), total: this.shownTotal !== null, limit });
    // Only the series add up: a band's edges and last period's values leave the Total row empty
    if (t.total) t.total = t.total.map((c, i) => (sums[i] ? c : { raw: null, text: "" }));
    // The table view names an x's annotations after its last value, as the chart reads them; the CSV keeps the numbers
    const notes = new Map(this.model.events.map((e) => [e.label, noteText(this.ann, e.index)]));
    for (const r of t.rows) {
      const n = notes.get(r.head);
      const last = r.cells.length - 1;
      if (n && last >= 0) r.cells[last] = { ...r.cells[last], text: r.cells[last].text + n };
    }
    return t;
  }

  /** The series from all the data, before any zoom or thinning */
  protected get fullModel() {
    return this.full;
  }

  protected override defaultDuration = 1100;
  protected override stagger = 120;
  protected override modelKeys = ["x", "y", "series", "curve", "xType", "yDomain", "zero", "colorMode", "endLabels", "maxPoints", "referenceLines", "yLabel", "lower", "upper", "compare", "compareLabel", "currentLabel", "zoomed", "annotations", "trend", "shadeWeekends", "baselineSplit", "live", "liveLabel", "window", "paused", ...this.extraKeys()];

  /** Whether series are filled areas rather than lines (any stack fills them) */
  protected isArea() {
    return false;
  }
  /** How series pile up: "none" (overlapping), "stacked", "percent" or "stream" */
  protected stackMode(): XYStack {
    return "none";
  }
  /** A streamgraph's centre line */
  protected streamOffset(): StreamOffset {
    return "wiggle";
  }
  /** Whether a streamgraph's layers are reordered inside-out (early peaks in the middle) */
  protected streamReorder() {
    return true;
  }
  private get filled() {
    return this.isArea() || this.stackMode() !== "none";
  }
  protected extraKeys(): string[] {
    return [];
  }
  /** Whether points are marked – lines only */
  protected showDots(_count: number) {
    return false;
  }
  /** A soft fill under the emphasised line – lines only */
  protected underFill() {
    return false;
  }

  private gid = `tc-xy-${++gradCount}`;
  private sm: SeriesModel<T> = { type: "band", keys: [], xnum: [], labels: [], series: [], values: [], rows: [] };
  private st: ReturnType<typeof stack> | null = null;
  /** Each series' band, [low, high] at each x, or null where it has none */
  private bands: ([number, number] | null)[][] | null = null;
  /** Last period's value at each x, and the series it belongs to */
  private cmp: { s: number; vals: number[] } | null = null;
  private draws: SeriesDraw[] = [];
  private hiSet: ReadonlySet<number> = new Set();
  private g = {
    left: 0,
    top: 0,
    bottom: 0,
    x0: 0,
    x1: 0,
    endW: 0,
    base0: 0,
    yTicks: [] as number[],
    tickFmt: String as (v: number) => string,
    y: scaleLinear([0, 1], [0, 1]),
    xs: (_k: number) => 0,
    centers: [] as number[],
  };

  protected override defaultHeight(w: number) {
    return Math.max(200, Math.min(300, w * 0.5));
  }

  private xScaleFor(model: SeriesModel<T>, x0: number, x1: number) {
    const n = model.keys.length;
    if (model.type === "band") {
      const step = n > 1 ? (x1 - x0) / (n - 1) : 0;
      return (k: number) => (n > 1 ? x0 + k * step : (x0 + x1) / 2);
    }
    const [first, hi] = extent(model.xnum);
    // A live window spans the same x however many points are in it, so each new one moves the rest the same way
    const lo = this.live && this.window && this.window > 0 ? hi - this.window : first;
    const s = scaleLinear([lo, hi === lo ? lo + 1 : hi], [x0, x1]);
    return (k: number) => s(model.xnum[k]);
  }

  protected override buildModel(f: ChartFrame): ChartModel<SeriesDraw, T> {
    const { width: W, height: H } = f;
    const isArea = this.filled;
    const rows = this.live && this.frozen ? this.frozen : this.data;
    const prevKey = this.live && this.active !== null ? this.model?.events[this.active]?.key : undefined;
    this.stagger = this.live ? 0 : 120;
    const full = prepSeries(rows, this.x, this.y as never, this.series, { xType: this.xType, locale: f.locale });
    this.full = full;
    // A zoom holds only for the data it was picked on
    const z = !this.live && this.zoomed && this.zoomed.sig === dataSignature(this.data as never) ? this.zoomed.range : null;
    const w0 = this.live ? windowStart(full.xnum, this.window, full.type === "band") : 0;
    const model0 = z ? sliceModel(full, z[0], z[1]) : w0 > 0 ? sliceModel(full, w0, full.keys.length - 1) : full;
    const nS = model0.series.length;
    const mode = this.stackMode();
    // Stacked layers must share their x, so they're thinned by averaging buckets rather than LTTB
    const model = mode !== "none" ? bucketSeries(model0, Math.max(40, Math.round(this.maxPoints ?? W / 2))) : model0;
    this.sm = model;
    const stream = mode === "stream";
    // A streamgraph's layers go inside-out, so early peaks sit in the middle; the stack is read back by series
    const layerOrder = stream && this.streamReorder() ? insideOut(model.values) : model.series.map((_, s) => s);
    let stacked: ReturnType<typeof stack> | null = null;
    if (stream) {
      const st = stack(layerOrder.map((s) => model.values[s]), this.streamOffset());
      stacked = { y0: [], y1: [] };
      layerOrder.forEach((s, li) => ((stacked!.y0[s] = st.y0[li]), (stacked!.y1[s] = st.y1[li])));
    } else if (mode !== "none") stacked = stack(model.values, mode === "percent" ? "expand" : "zero");
    this.st = stacked;
    const totals = model.values.map((row) => row.reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0));
    // A streamgraph emphasises its largest series
    const hi = resolveHighlight(this.highlight as never, model.series as never[], model.series, totals, stream ? "max" : "first");
    this.hiSet = hi;
    // Lines emphasise by default; several areas take the inks in order; a streamgraph's quiet layers are shades of one ink
    const categorical = this.colorMode ? this.colorMode === "categorical" : isArea && nS > 1 && !stream;
    const rest = layerOrder.filter((s) => !hi.has(s));
    const shadeOf = (s: number) => (!stream || categorical || hi.has(s) || rest.length < 2 ? undefined : 1 - (0.55 * rest.indexOf(s)) / (rest.length - 1));
    // Bands, read from each series' own rows: a wide table's rows are shared, so only the emphasised series takes them
    const wide = Array.isArray(this.y);
    let bands: ([number, number] | null)[][] | null = null;
    if (mode === "none" && this.lower !== undefined && this.upper !== undefined) {
      const gl = numGetter(this.lower, "lower");
      const gu = numGetter(this.upper, "upper");
      bands = model.series.map((_, s) =>
        model.keys.map((_, k) => {
          const r = model.rows[s]?.[k];
          if (!r || (wide && !hi.has(s))) return null;
          const a = gl(r, k);
          const b = gu(r, k);
          return Number.isFinite(a) && Number.isFinite(b) ? [Math.min(a, b), Math.max(a, b)] : null;
        }),
      );
    }
    this.bands = bands;
    let cmp: { s: number; vals: number[] } | null = null;
    if (mode === "none" && this.compare !== undefined) {
      const gc = numGetter(this.compare, "compare");
      const cs = [...hi][0] ?? 0;
      cmp = {
        s: cs,
        vals: model.keys.map((_, k) => {
          const r = model.rows[cs]?.[k];
          const v = r ? gc(r, k) : NaN;
          return Number.isFinite(v) ? v : NaN;
        }),
      };
    }
    this.cmp = cmp;
    const inkOf = (s: number) => (categorical ? categoricalInk(s) : hi.has(s) ? emphasisInk(true) : isArea ? emphasisInk(false) : LINE_REST);

    const allY: number[] = [];
    if (stacked) stacked.y1.forEach((r) => r.forEach((v) => allY.push(v)));
    if (stream) stacked!.y0.forEach((r) => r.forEach((v) => allY.push(v)));
    else model.values.forEach((r) => r.forEach((v) => Number.isFinite(v) && allY.push(v)));
    bands?.forEach((r) => r.forEach((b) => b && allY.push(b[0], b[1])));
    cmp?.vals.forEach((v) => Number.isFinite(v) && allY.push(v));
    // A reference line outside the data still fits in the drawing
    this.referenceLines.forEach((r) => allY.push(r.y));
    const split = mode === "none" && Number.isFinite(this.baselineSplit) ? this.baselineSplit! : null;
    if (split !== null) allY.push(split);
    const [mn, mx] = extent(allY.length ? allY : [0, 1]);
    const dom: [number, number] = this.yDomain ?? (mode === "percent" ? [0, 100] : stream ? [mn, mx === mn ? mn + 1 : mx] : fitDomain(mn, mx, Math.max(2, Math.round(H / 70)), { zero: this.zero ?? isArea }));
    const tickFmt = mode === "percent" ? (v: number) => `${v}%` : makeTickFormatter(this.format, f.locale, Math.max(Math.abs(dom[0]), Math.abs(dom[1])));
    const yTicks = scaleLinear(dom, [0, 1]).ticks(Math.max(2, Math.round(H / 70)));
    // A streamgraph's values sit round a moving centre, so it has no y axis
    const left = stream ? 0 : yAxisWidth(yTicks, tickFmt, f.locale);
    const endLabels = this.endLabels ?? nS > 1;
    const endW = endLabels ? Math.min(W * 0.28, Math.max(...model.series.map((s) => textWidth(s, AXIS_FONT, 700)), 20) + 14) : 10;
    const top = this.yLabel ? 22 : 10;
    const bottom = 22;
    const x0 = stream ? Math.max(4, Math.ceil(textWidth(model.labels[0] ?? "", AXIS_FONT) / 2) + 2) : left + 6;
    const x1 = W - endW;
    const y = scaleLinear(dom, [H - bottom, top]);
    const xs = this.xScaleFor(model, x0, x1);
    const centers = model.keys.map((_, k) => xs(k));
    const maxPts = this.maxPoints ?? Math.max(60, Math.round((x1 - x0) * 2));
    // An area's floor: zero, kept inside the axis (the top when every value is negative); a streamgraph's middle
    const base0 = stream ? (dom[0] + dom[1]) / 2 : Math.min(dom[1], Math.max(dom[0], 0));
    this.g = { left, top, bottom, x0, x1, endW, base0, yTicks, tickFmt, y, xs, centers };
    const axis = model.type === "band" ? bandAxis(model.keys, model.labels, centers, 0) : numberAxis(model.xnum, centers, model.type === "date");
    const ann = resolveAnnotations(this.annotations, axis, { labels: model.labels, x0, x1, weekends: this.shadeWeekends });
    this.ann = ann;
    const hs0 = [...hi][0] ?? 0;
    this.trendFit = this.trend && mode === "none" ? trendLine(axis.nums, centers, model.values[hs0] ?? [], y, f.fv) : null;
    const splitText = split !== null ? [`${annotationWords.above.replace("{v}", f.fv(split))}, ${annotationWords.below.replace("{v}", f.fv(split)).toLowerCase()}: coloured apart`] : [];
    this.annItems = annotationItems(ann, this.referenceLines, this.trendFit, f.fv, splitText);

    this.draws = model.series.map((name, s) => {
      let idx: number[] = [];
      for (let k = 0; k < model.keys.length; k++) if (Number.isFinite(stacked ? stacked.y1[s][k] : model.values[s][k])) idx.push(k);
      if (idx.length > maxPts) idx = lttb(idx.map((k) => ({ x: xs(k), y: stacked ? stacked.y1[s][k] : model.values[s][k], k })), maxPts).map((q) => q.k);
      const pts = idx.map((k) => y(stacked ? stacked.y1[s][k] : model.values[s][k]));
      const base = stacked ? idx.map((k) => y(stacked.y0[s][k])) : isArea ? idx.map(() => y(base0)) : undefined;
      const bk = bands ? idx.filter((k) => bands[s][k]) : [];
      const band = bk.length > 1 ? { xs: bk.map((k) => xs(k)), lo: bk.map((k) => y(bands![s][k]![0])), up: bk.map((k) => y(bands![s][k]![1])) } : undefined;
      const ck = cmp && cmp.s === s ? model.keys.map((_, k) => k).filter((k) => Number.isFinite(cmp.vals[k])) : [];
      const cmpDraw = ck.length > 1 ? { xs: ck.map((k) => xs(k)), ys: ck.map((k) => y(cmp!.vals[k])) } : undefined;
      return { s, name, pts, xs: idx.map((k) => xs(k)), ks: idx, base, band, cmp: cmpDraw, ink: inkOf(s), hi: hi.has(s), shade: shadeOf(s) };
    });

    // The emphasised series is drawn last, on top
    const order = [...this.draws].sort((a, b) => Number(a.hi) - Number(b.hi));
    const baseLine = y(base0);
    // A band opens out from its line: it starts on the line's own y at each of its x
    const lineAt = (d: SeriesDraw) => d.band?.xs.map((bx) => d.pts[d.xs.indexOf(bx)] ?? baseLine) ?? [];
    // Live: a mark per point, so each one glides left as new ones arrive and eases up or down as the y axis fits
    const step = centers.length > 1 ? centers[centers.length - 1] - centers[centers.length - 2] : 24;
    const liveMarks = this.live && mode === "none"
      ? this.draws.flatMap((d) => d.ks.map((k, i) => ({ key: `p:${d.name}:${model.keys[k]}`, to: [d.xs[i], d.pts[i]], from: [d.xs[i], baseLine], enter: [x1 + step, d.pts[i]], exit: [d.xs[i] - step, d.pts[i]], data: d })))
      : null;
    const marks = liveMarks ?? order.map((d, k) => {
      const bl = d.band ? [...d.band.lo, ...d.band.up] : [];
      const bp = d.band ? [d.band.lo.length, d.band.up.length] : [];
      // Last period's line rides at the end of the mark, so it glides with the data
      const cl = d.cmp?.ys ?? [];
      const cp = d.cmp ? [cl.length] : [];
      if (isArea) {
        const b = d.base ?? d.pts.map(() => baseLine);
        const bFrom = bl.map(() => baseLine);
        return { key: `s:${d.name}`, to: [1, ...d.pts, ...b, ...bl, ...cl], from: [0, ...d.pts.map(() => baseLine), ...b.map(() => baseLine), ...bFrom, ...cl.map(() => baseLine)], delay: k * this.stagger * 0.5, parts: [1, d.pts.length, b.length, ...bp, ...cp], data: d };
      }
      const mid = lineAt(d);
      return { key: `s:${d.name}`, to: [1, ...d.pts, ...bl, ...cl], from: [0, ...d.pts, ...mid, ...mid, ...cl], enter: [0, ...d.pts, ...mid, ...mid, ...cl], delay: k * this.stagger, parts: [1, d.pts.length, ...bp, ...cp], data: d };
    });

    const many = nS > 1;
    const events = model.keys.map((key, k) => {
      const hs = [...hi][0] ?? 0;
      const v = model.values[hs]?.[k];
      return {
        datum: model.rows[hs]?.[k] ?? null,
        index: k,
        key,
        label: model.labels[k],
        value: Number.isFinite(v) ? v : null,
        formatted: model.series
          .map((s, si) => (Number.isFinite(model.values[si][k]) ? `${many && s ? `${s} ` : ""}${f.fv(model.values[si][k])}${this.bandText(si, k, f)}${this.compareText(si, k, f)}` : null))
          .filter(Boolean)
          .join(", ") + noteText(ann, k),
      };
    });
    const first = model.labels[0] ?? "";
    const last = model.labels[model.labels.length - 1] ?? "";
    const notes = this.annItems.length;
    const summary = `${many ? `${nS} series (${model.series.join(", ")}), ` : ""}from ${first} to ${last}, ${model.keys.length} points${cmp ? `, compared with ${this.compareLabel.toLowerCase()}` : ""}${notes ? `, ${notes} annotation${notes > 1 ? "s" : ""}` : ""}${this.live ? `, ${this.liveLabel.toLowerCase()}` : ""}`;
    if (this.live) this.followLive(events, prevKey);
    return { marks, events, summary };
  }

  /** A live chart keeps the active point by key, and offers the newest one to the status region */
  private followLive(events: { key: string; label: string; formatted?: string }[], prevKey: string | undefined) {
    if (prevKey !== undefined) {
      const i = events.findIndex((e) => e.key === prevKey);
      this.active = i < 0 ? null : i;
    }
    const e = events[events.length - 1];
    if (!e) return;
    if (this.lastLive !== null && e.key !== this.lastLive) this.voice.offer(`${e.label}: ${e.formatted ?? ""}`, this.announceEvery);
    this.lastLive = e.key;
  }

  protected override plotMove(x: number, _y: number, e: PointerEvent) {
    if (!this.g.centers.length) return;
    // While dragging, the pointed-at point still follows (dragging is mouse and pen only)
    this.picker.move(x);
    const k = nearestIndex(this.g.centers, x);
    if (k >= 0) this.setActive(k, e.pointerType === "touch" ? "touch" : "pointer");
  }

  protected override plotDown(x: number, y: number, e: PointerEvent) {
    return this.brush !== "none" && this.picker.down(x, y, e);
  }
  protected override plotUp(x: number, _y: number, e: PointerEvent) {
    if (this.brush !== "none") this.picker.up(x, e);
  }
  protected override keyFirst(e: KeyboardEvent) {
    if (this.brush === "none") return false;
    if (e.key === "Escape" && this.zoomed && !this.picker.range) {
      this.zoomed = null;
      return true;
    }
    return this.picker.key(e, this.active);
  }

  private commitBrush(r: BrushRange | null) {
    const model = this.sm;
    const full = this.full ?? model;
    const at = (key: string, fallback: number) => {
      const i = full.keys.indexOf(key);
      return i < 0 ? fallback : i;
    };
    const range: XRange | null = r
      ? { from: at(model.keys[r.from], r.from), to: at(model.keys[r.to], r.to), fromKey: model.keys[r.from], toKey: model.keys[r.to], fromLabel: model.labels[r.from], toLabel: model.labels[r.to] }
      : null;
    this.emit<ChartBrushChange>("tc-brush", { range });
    if (this.brush === "zoom" && range && range.to > range.from) {
      this.zoomed = { sig: dataSignature(this.data as never), range: [range.from, range.to] };
      this.picker.clear();
    }
  }

  /** The picked range's change, span, highest and lowest point, from the emphasised series */
  private picked(f: ChartFrame) {
    const r = this.picker.range;
    const model = this.sm;
    if (!r || r.to >= model.keys.length) return null;
    const hs = [...this.hiSet][0] ?? 0;
    const vals = model.values[hs] ?? [];
    let first = NaN;
    let last = NaN;
    let maxK = -1;
    let minK = -1;
    for (let k = r.from; k <= r.to; k++) {
      const v = vals[k];
      if (!Number.isFinite(v)) continue;
      if (!Number.isFinite(first)) first = v;
      last = v;
      if (maxK < 0 || v > vals[maxK]) maxK = k;
      if (minK < 0 || v < vals[minK]) minK = k;
    }
    const ratio = changeRatio(first, last);
    const main = ratio !== null ? signedPercent(ratio, f.locale) : Number.isFinite(last - first) ? `${last - first >= 0 ? "+" : ""}${f.fv(last - first)}` : "–";
    const sub = defaultBrushWords.range.replace("{from}", model.labels[r.from]).replace("{to}", model.labels[r.to]);
    return { r, hs, vals, maxK, minK, main, sub };
  }

  protected override announcement() {
    const p = this.picked(this.frame);
    if (!p || this.picker.dragging) return this.live && this.via !== "keyboard" ? this.voice.said || null : null;
    const w = defaultBrushWords;
    const ext = p.maxK >= 0 ? `, ${w.high.toLowerCase()} ${this.frame.fv(p.vals[p.maxK])}, ${w.low.toLowerCase()} ${this.frame.fv(p.vals[p.minK])}` : "";
    return `${p.sub}: ${p.main}${ext}.${this.picker.keyboard ? (this.brush === "zoom" ? w.zoomHint : w.pickHint) : ""}`;
  }

  protected override overlay() {
    return zoomAndList(this.zoomed ? () => (this.zoomed = null) : null, defaultBrushWords.reset, this.annItems);
  }


  protected override tip(k: number, f: ChartFrame): TooltipData | null {
    if (this.picker.dragging) return null;
    const model = this.sm;
    const stacked = this.st;
    const { y, xs, top } = this.g;
    if (model.keys[k] === undefined) return null;
    const percent = this.stackMode() === "percent";
    const rows = model.series
      .map((s, si) => ({ s, si, v: model.values[si][k] }))
      .filter((r) => Number.isFinite(r.v))
      .sort((a, b) => b.v - a.v)
      .slice(0, 8)
      .map((r) => ({
        si: r.si,
        label: r.s || this.words.value,
        value: percent && stacked ? `${Math.round(stacked.y1[r.si][k] - stacked.y0[r.si][k])}% · ${f.fv(r.v)}` : `${f.fv(r.v)}${this.bandText(r.si, k, f)}${this.changeText(r.si, k, f)}`,
        color: this.draws[r.si]?.ink,
        strong: this.hiSet.has(r.si),
      }));
    const c = this.cmp;
    if (c && Number.isFinite(c.vals[k])) {
      const at = rows.findIndex((r) => r.si === c.s);
      rows.splice(at < 0 ? rows.length : at + 1, 0, { si: -1, label: this.compareLabel, value: f.fv(c.vals[k]), color: LINE_REST, strong: false });
      if (model.series.length === 1 && rows[0]) rows[0].label = this.currentLabel;
    }
    const yy = Math.min(...model.series.map((_, si) => (stacked ? y(stacked.y1[si][k]) : Number.isFinite(model.values[si][k]) ? y(model.values[si][k]) : f.height)));
    return { x: xs(k), y: Math.max(top, yy), title: `${model.labels[k]}${noteText(this.ann, k)}`, rows };
  }

  /** " · +15.1%" after the compared series' value: how it changed since last period */
  private changeText(s: number, k: number, f: ChartFrame) {
    const c = this.cmp;
    if (!c || c.s !== s) return "";
    const r = changeRatio(c.vals[k], this.sm.values[s]?.[k]);
    return r === null ? "" : ` · ${signedPercent(r, f.locale)}`;
  }

  /** ", last period 378" after the compared series' value, for the keyboard's reading */
  private compareText(s: number, k: number, f: ChartFrame) {
    const c = this.cmp;
    if (!c || c.s !== s || !Number.isFinite(c.vals[k])) return "";
    return `, ${this.compareLabel.toLowerCase()} ${f.fv(c.vals[k])}${this.changeText(s, k, f).replace(" · ", ", ")}`;
  }

  /** This period and last period, named over the chart when there's a comparison */
  protected override headerLegend() {
    const c = this.cmp;
    const keys = [];
    const key = (swatch: unknown, text: string) => html`<li class="tc-chart__key">${swatch}${text}</li>`;
    if (c) {
      const d = this.draws[c.s];
      const name = this.sm.series.length > 1 && this.sm.series[c.s] ? this.sm.series[c.s] : this.currentLabel;
      keys.push(
        key(html`<span class="tc-chart__swatch tc-xy__swatch-line" aria-hidden="true" style=${`background: ${d?.ink ?? emphasisInk(true)}`}></span>`, name),
        key(html`<span class="tc-chart__swatch tc-xy__swatch-line" data-dashed aria-hidden="true" style=${`--tc-xy-ink: ${LINE_REST}`}></span>`, this.compareLabel),
      );
    }
    const split = this.stackMode() === "none" && Number.isFinite(this.baselineSplit) ? this.frame.fv(this.baselineSplit!) : null;
    if (split !== null)
      keys.push(
        key(html`<span class="tc-chart__swatch tc-xy__swatch-line" aria-hidden="true" style=${`background: ${SPLIT_UP}`}></span>`, annotationWords.above.replace("{v}", split)),
        key(html`<span class="tc-chart__swatch tc-xy__swatch-line" aria-hidden="true" style=${`background: ${SPLIT_DOWN}`}></span>`, annotationWords.below.replace("{v}", split)),
      );
    if (this.trendFit) keys.push(key(html`<span class="tc-chart__swatch" data-trend aria-hidden="true"></span>`, annotationWords.trend));
    return html`${this.live ? liveBadge(this.liveLabel, this.paused) : nothing}${keys.length ? html`<ul class="tc-chart__legend" aria-label="Series">${keys}</ul>` : nothing}`;
  }

  /** " (low–high)" after a value whose series has a band at x */
  private bandText(s: number, k: number, f: ChartFrame) {
    const b = this.bands?.[s]?.[k];
    return b ? ` (${f.fv(b[0])}–${f.fv(b[1])})` : "";
  }

  private xAxis(f: ChartFrame) {
    const model = this.sm;
    const { xs, x0, x1, bottom, centers } = this.g;
    let ticks: { x: number; label: string }[];
    if (model.type === "date" && model.keys.length > 1) {
      const t0 = model.xnum[0];
      const t1 = model.xnum[model.xnum.length - 1];
      const sx = scaleLinear([t0, t1], [x0, x1]);
      const tt = timeTicks(t0, t1, Math.max(2, Math.floor((x1 - x0) / 64)), f.locale);
      ticks = tt.length >= 2 && model.keys.length > tt.length ? tt.map((t) => ({ x: sx(t.t), label: t.label })) : thinLabels(centers, model.labels).map((k) => ({ x: centers[k], label: model.labels[k] }));
    } else if (model.type === "number" && model.keys.length > 12) {
      // x ticks are x's own numbers, not the value format; years (1000–9999) without separators
      const [a, b] = extent(model.xnum);
      const sx = scaleLinear([a, b], [x0, x1]);
      const xf = a >= 1000 && b <= 9999 ? String : makeTickFormatter(undefined, f.locale, Math.max(-a, b));
      ticks = sx.ticks(Math.max(2, Math.floor((x1 - x0) / 70))).map((v) => ({ x: sx(v), label: xf(v) }));
    } else ticks = thinLabels(centers, model.labels).map((k) => ({ x: xs(k), label: model.labels[k] }));
    return svg`<g>${fitTickLabels(ticks, -2, f.width + 2).map((t) => txt(t.x, f.height - bottom + 13, t.label, { anchor: "middle" }))}</g>`;
  }

  protected override draw(f: ChartFrame) {
    const { height: H } = f;
    const { left, top, bottom, x0, x1, endW, base0, yTicks, tickFmt, y, xs } = this.g;
    const model = this.sm;
    const stacked = this.st;
    const isArea = this.filled;
    const mode = this.stackMode();
    const m = this.motion;
    const curve = this.curve;
    const showDots = this.showDots(model.keys.length);
    type Piece = { data: SeriesDraw; v: number[]; exiting: boolean };
    const drawPiece = (it: Piece, ink: string) => {
      const d = { ...it.data, ink };
      const v = it.v;
      const n = d.xs.length;
      const drawn = v[0];
      const ys = v.slice(1, 1 + n);
      const pts = d.xs.map((xx, i) => [xx, ys[i] ?? ys[ys.length - 1] ?? 0] as [number, number]);
      // The band's edges follow the line's (and an area's floor's) values in the mark
      const bandAt = isArea ? 1 + 2 * n : 1 + n;
      const nb = d.band?.xs.length ?? 0;
      const cmpAt = bandAt + 2 * nb;
      const cmpLine = d.cmp
        ? svg`<path class="tc-xy__compare" d=${linePath(d.cmp.xs.map((xx, i) => [xx, v[cmpAt + i] ?? d.cmp!.ys[i]] as [number, number]), curve)} opacity=${Math.min(1, drawn * 1.2)}></path>`
        : nothing;
      const band = d.band
        ? svg`<path class="tc-xy__band" ?data-hi=${d.hi} d=${areaPath(
            d.band.xs.map((xx, i) => [xx, v[bandAt + nb + i] ?? d.band!.up[i]] as [number, number]),
            d.band.xs.map((xx, i) => [xx, v[bandAt + i] ?? d.band!.lo[i]] as [number, number]),
            curve,
          )} style=${`fill: ${d.ink}`}></path>`
        : nothing;
      if (isArea) {
        const bs = v.slice(1 + n, 1 + 2 * n);
        const floor = d.xs.map((xx, i) => [xx, bs[i] ?? y(base0)] as [number, number]);
        return svg`<g opacity=${it.exiting ? 0.4 : 1}>
          ${band}
          ${cmpLine}
          <path class="tc-xy__area" ?data-stacked=${mode !== "none"} ?data-hi=${d.hi} d=${areaPath(pts, floor, curve)} style=${`fill: ${d.ink}${d.shade === undefined ? "" : `; fill-opacity: ${d.shade.toFixed(2)}`}`}></path>
          <path class="tc-xy__edge" ?data-stacked=${mode !== "none"} ?data-hi=${d.hi} d=${linePath(pts, curve)} style=${`stroke: ${d.ink}`} opacity=${Math.min(1, drawn * 1.4)}></path>
        </g>`;
      }
      const dash = drawn < 0.999;
      return svg`<g opacity=${it.exiting ? 0.4 : 1}>
        ${band}
        ${cmpLine}
        ${this.underFill() && d.hi ? svg`<path d=${areaPath(pts, pts.map(([xx]) => [xx, y(base0)] as [number, number]), curve)} fill=${`url(#${this.gid})`} opacity=${drawn}></path>` : nothing}
        <path class="tc-xy__line" ?data-hi=${d.hi} d=${linePath(pts, curve)} style=${`stroke: ${d.ink}`}
          pathLength=${dash ? 1 : nothing} stroke-dasharray=${dash ? "1 1" : nothing} stroke-dashoffset=${dash ? 1 - drawn : nothing}></path>
        ${showDots
          ? pts.map(([xx, yy], i) => {
              const at = n > 1 ? i / (n - 1) : 1;
              const o = Math.min(1, Math.max(0, (drawn - at) * 8 + (drawn >= 0.999 ? 1 : 0)));
              return svg`<circle class="tc-xy__dot" ?data-hi=${d.hi} cx=${xx} cy=${yy} r=${d.hi ? 3 : 2.2} style=${`--tc-xy-ink: ${d.ink}`} opacity=${o}></circle>`;
            })
          : nothing}
      </g>`;
    };
    // The split series is drawn twice, each copy clipped to its side of the baseline
    const split = mode === "none" && Number.isFinite(this.baselineSplit) ? this.baselineSplit! : null;
    const piece = (it: Piece) =>
      split !== null && it.data.hi
        ? svg`<g clip-path=${`url(#${this.gid}-up)`}>${drawPiece(it, SPLIT_UP)}</g><g clip-path=${`url(#${this.gid}-down)`}>${drawPiece(it, SPLIT_DOWN)}</g>`
        : drawPiece(it, it.data.ink);
    const live = this.live && mode === "none";
    // The emphasised series on top, whichever it became since the marks were first seen
    const items: Piece[] = live ? this.livePieces() : [...m.items];
    const drawn = items.sort((a, b) => Number(a.data.hi) - Number(b.data.hi)).map(piece);
    const ann = this.ann;
    const fx = mode === "none" && ann.forecast ? ann.forecast.x : null;
    // After a forecast starts the same lines are drawn again, paler and dashed, each copy clipped to its side
    const pieces =
      fx !== null
        ? svg`<g clip-path=${`url(#${this.gid}-past)`}>${drawn}</g><g class="tc-xy__ahead" clip-path=${`url(#${this.gid}-ahead)`} ?data-drawing=${items.some((it) => it.v[0] < 0.999)}>${drawn}</g>`
        : drawn;
    const W = f.width;
    const clips = svg`
      ${split !== null ? svg`<clipPath id=${`${this.gid}-up`}><rect x="0" y="0" width=${W} height=${Math.max(0, Math.min(H, y(split)))}></rect></clipPath><clipPath id=${`${this.gid}-down`}><rect x="0" y=${Math.max(0, Math.min(H, y(split)))} width=${W} height=${H}></rect></clipPath>` : nothing}
      ${fx !== null ? svg`<clipPath id=${`${this.gid}-past`}><rect x="0" y="0" width=${Math.max(0, fx)} height=${H}></rect></clipPath><clipPath id=${`${this.gid}-ahead`}><rect x=${fx} y="0" width=${Math.max(0, W - fx)} height=${H}></rect></clipPath>` : nothing}
      ${live ? svg`<clipPath id=${`${this.gid}-plot`}><rect x=${x0 - 3} y="0" width=${Math.max(0, x1 - x0 + 6)} height=${H}></rect></clipPath>` : nothing}`;

    const k = this.active;
    const cursor =
      k !== null && model.keys[k] !== undefined
        ? svg`<g pointer-events="none">
            <line class="tc-xy__cursor" x1=${xs(k)} x2=${xs(k)} y1=${top} y2=${H - bottom}></line>
            ${model.series.map((_, si) => {
              const val = stacked ? stacked.y1[si][k] : model.values[si][k];
              if (!Number.isFinite(val)) return nothing;
              return svg`<circle class="tc-xy__point" cx=${xs(k)} cy=${y(val)} r=${this.hiSet.has(si) ? 4.2 : 3.2} style=${`fill: ${this.draws[si]?.ink}`}></circle>`;
            })}
            ${this.cmp && Number.isFinite(this.cmp.vals[k]) ? svg`<circle class="tc-xy__point" data-compare cx=${xs(k)} cy=${y(this.cmp.vals[k])} r="3.2"></circle>` : nothing}
          </g>`
        : nothing;

    const endLabels = this.endLabels ?? model.series.length > 1;
    let ends: unknown = nothing;
    if (endLabels) {
      const list = this.draws
        .map((d) => {
          let li = -1;
          for (let j = model.keys.length - 1; j >= 0; j--) if (Number.isFinite(model.values[d.s][j])) { li = j; break; }
          if (li < 0) return null;
          return { d, y: stacked ? y((stacked.y0[d.s][li] + stacked.y1[d.s][li]) / 2) : y(model.values[d.s][li]) };
        })
        .filter((v): v is { d: SeriesDraw; y: number } => v !== null);
      const ys = dodgeVertical(list.map((l) => l.y), 14, top + 4, H - bottom - 2);
      const fade = m.fade((this.duration ?? this.defaultDuration) * 0.75, 300);
      ends = list.map((l, i) => txt(x1 + 8, ys[i], truncate(l.d.name, endW - 10, AXIS_FONT, l.d.hi ? 700 : 500), { cls: "value", strong: l.d.hi, opacity: fade }));
    }

    return svg`
      <defs>${this.underFill() ? svg`<linearGradient id=${this.gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" class="tc-xy__glow"></stop><stop offset="100%" class="tc-xy__glow" data-end></stop></linearGradient>` : nothing}${clips}</defs>
      ${this.yLabel ? txt(left, 6, this.yLabel) : nothing}
      ${annotationsBehind(ann, top, H - bottom)}
      ${mode === "stream" ? nothing : gridY({ ticks: yTicks, y, x0: left, x1: x1 + 4, fmt: tickFmt, locale: f.locale })}
      ${referenceLines(this.referenceLines, y, x0, x1, { part: "tc-xy__ref" })}
      <rect class="tc-chart__hit" x=${x0} y=${top} width=${Math.max(0, x1 - x0)} height=${Math.max(0, H - bottom - top)}></rect>
      ${live ? svg`<g clip-path=${`url(#${this.gid}-plot)`}>${pieces}</g>` : pieces}
      ${this.trendFit?.mark ?? nothing}
      ${annotationsOver(ann, top, H - bottom)}
      ${cursor}
      ${referenceLabels(this.referenceLines, y, x1)}
      ${ends}
      ${this.brushLayer(f)}
      ${this.xAxis(f)}`;
  }

  /** A live chart's series from its point marks, in x order – leaving points included, so lines run off the left edge */
  private livePieces() {
    const by = new Map<string, { data: SeriesDraw; p: [number, number][] }>();
    const now = new Map(this.draws.map((d) => [d.name, d]));
    for (const it of this.motion.items) {
      const d = now.get(it.data.name) ?? it.data;
      const g = by.get(d.name) ?? { data: d, p: [] };
      g.p.push([it.v[0], it.v[1]]);
      by.set(d.name, g);
    }
    return [...by.values()].map(({ data, p }) => {
      p.sort((a, b) => a[0] - b[0]);
      return { data: { ...data, xs: p.map((q) => q[0]), base: undefined, band: undefined, cmp: undefined }, v: [1, ...p.map((q) => q[1])], exiting: false };
    });
  }

  private brushLayer(f: ChartFrame) {
    const p = this.picked(f);
    if (!p) return nothing;
    const { top, bottom, centers, y } = this.g;
    const stacked = this.st;
    const yAt = (k: number) => y(stacked ? stacked.y1[p.hs][k] : p.vals[k]);
    const plotBottom = f.height - bottom;
    return svg`${brushBand({ x0: centers[p.r.from], x1: centers[p.r.to], top, bottom: plotBottom, width: f.width, main: p.main, sub: p.sub, dragging: this.picker.dragging })}
      ${p.maxK >= 0 && p.minK >= 0 && p.maxK !== p.minK
        ? extremeTags({ width: f.width, top, bottom: plotBottom, max: { x: centers[p.maxK], y: yAt(p.maxK), text: f.fv(p.vals[p.maxK]) }, min: { x: centers[p.minK], y: yAt(p.minK), text: f.fv(p.vals[p.minK]) }, words: defaultBrushWords })
        : nothing}`;
  }

}

const xyCss = /* css */ `
.tc-xy__line { fill: none; stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; }
.tc-xy__line[data-hi] { stroke-width: 2.6; }
.tc-xy__dot { fill: var(--tc-plot-bg); stroke: var(--tc-xy-ink); stroke-width: 1.4; }
.tc-xy__dot[data-hi] { fill: var(--tc-xy-ink); stroke-width: 0; }
.tc-xy__area { opacity: 0.28; }
.tc-xy__area[data-hi] { opacity: 0.5; }
.tc-xy__area[data-stacked] { opacity: 1; }
.tc-xy__edge { fill: none; stroke-width: 1.4; stroke-linejoin: round; }
.tc-xy__edge[data-hi] { stroke-width: 2.2; }
.tc-xy__edge[data-stacked] { stroke: var(--tc-plot-bg) !important; stroke-width: 1.2; }
.tc-xy__band { fill-opacity: 0.14; stroke: none; }
.tc-xy__band[data-hi] { fill-opacity: 0.2; }
.tc-xy__compare { fill: none; stroke: var(--tc-plot-line-rest); stroke-width: 1.6; stroke-dasharray: 4 4; stroke-linecap: round; }
.tc-xy__point[data-compare] { fill: var(--tc-plot-line-rest); }
.tc-xy__swatch-line { width: 14px; height: 2px; border-radius: var(--tc-radius-full); }
.tc-xy__swatch-line[data-dashed] { background: repeating-linear-gradient(90deg, var(--tc-xy-ink) 0 4px, transparent 4px 7px); }
.tc-xy__cursor { stroke: var(--tc-plot-zero); stroke-width: 1; }
.tc-xy__point { stroke: var(--tc-plot-bg); stroke-width: 2; }
.tc-xy__glow { stop-color: var(--tc-plot-accent); stop-opacity: 0.28; }
.tc-xy__glow[data-end] { stop-opacity: 0; }
/* After a forecast starts: paler, and dashed once drawn in */
.tc-xy__ahead { opacity: 0.5; }
.tc-xy__ahead:not([data-drawing]) :is(.tc-xy__line, .tc-xy__edge) { stroke-dasharray: 5 4; }
`;

registerChartSheet("tc-xy", xyCss);
