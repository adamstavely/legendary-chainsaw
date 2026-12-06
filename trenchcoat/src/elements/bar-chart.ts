import { html, nothing, svg } from "lit";
import { property } from "lit/decorators.js";
import { axisXBand, gridX, gridY, thinLabels, txt, yAxisWidth } from "./internal/chart/axis";
import { numGetter } from "./internal/chart/accessor";
import { changeRatio, signedPercent } from "./internal/chart/brush";
import { AXIS_FONT, categoricalInk, emphasisInk, TcChartElement, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { makeTickFormatter } from "./internal/chart/format";
import { roundRectPath } from "./internal/chart/geometry";
import { referenceLabels, referenceLines, type ReferenceLine } from "./internal/chart/reference";
import { annotationItems, annotationList, annotationsBehind, annotationsOver, annotationWords, bandAxis, hatchId, hatchPattern, noAnnotations, noteText, resolveAnnotations, trendLine, type ChartAnnotation, type ChartTrend } from "./internal/chart/annotations";
import { resolveHighlight } from "./internal/chart/highlight";
import { extent, fitDomain, scaleBand, scaleLinear } from "./internal/chart/scale";
import { prepSeries, type SeriesModel } from "./internal/chart/series";
import { stack } from "./internal/chart/stack";
import { textWidth, truncate } from "./internal/chart/text";
import type { Accessor, Row, TooltipData } from "./internal/chart/types";

/*
 * <tc-bar-chart> – values by category as bars: one series, or several grouped side by side, stacked, or stacked to
 * 100%; upright or lying down. Ported from ztd-charts' BarChart (MIT, © 2026 Junhan2). With one series the highest bar
 * takes the accent and the rest stay quiet (`highlight` picks others); several series take the chart inks in order,
 * named in a legend. Values sit at the bars' ends, thinned when they'd overlap. Bars grow in from the baseline when the
 * chart comes on screen and glide when the data changes.
 *   · `mark="lollipop"` (ztd-charts' LollipopChart): a thin stem with a dot at its end instead of each bar – lighter
 *     with many items; side by side only (`layout` is "grouped")
 *   · `reference-lines`: dashed lines at a value with a label – a goal; with a `highlight` predicate
 *     (`(r) => r.y >= goal`) the bars at or over it take the accent
 *   · `compare` (one series): last period's value – a dashed open box above the bar where it was higher, a dashed line
 *     across the bar where it was lower – and the change in the tooltip
 *   · `live`: the last bar is still filling – today's usage – so it breathes, its value reads "so far", and as the page
 *     raises it the bar grows into its new height
 *   · `annotations` (upright bars): shaded periods, events and where a forecast starts – bars from there are paler and
 *     hatched; `trend` draws a least-squares line, `shade-weekends` shades date categories on a weekend
 *   · `sync` (on every chart): charts with the same name follow each other's pointer, matched by category
 *   · one tab stop: arrows move bar to bar, each read with its category, series and value
 * One white card, the header its first row.
 *
 *   <tc-bar-chart heading="Reviews closed" .data=${[{ x: "Mon", y: 12 }, { x: "Tue", y: 18 }]}></tc-bar-chart>
 */

/** A lollipop: a stem and a dot – drawn in the Lucide style (ISC, lucide.dev) */
const lollipopIcon = svg`<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M7 8h7"></path><circle cx="16" cy="8" r="2"></circle><path d="M7 14h3"></path><circle cx="12" cy="14" r="2"></circle>`;
/** A bar chart: Lucide (ISC, lucide.dev) */
const barIcon = svg`<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M18 17V9"></path><path d="M13 17V5"></path><path d="M8 17v-3"></path>`;

export type BarLayout = "grouped" | "stacked" | "percent";
export type BarOrientation = "vertical" | "horizontal";
/** Each value drawn as a rounded bar, or as a stem with a dot at its end */
export type BarMark = "bar" | "lollipop";
export type BarReferenceLine = ReferenceLine;

type Seg = { key: string; k: number; s: number; cat: string; series: string; value: number; v0: number; v1: number; ink: string; hi: boolean; prev?: number; live?: boolean };

/**
 * Values by category as bars – grouped, stacked or stacked to 100%, upright or lying down – with the highest one
 * emphasised, values at the bars' ends and a table view.
 * @tag tc-bar-chart
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a bar, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A bar was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcBarChart<T = Row> extends TcChartElement<Seg, T> {
  static override ui = "brc";

  /** The category field (also for lying-down bars); by default "x" */
  @property({ attribute: false }) accessor x: Accessor<T, string> | undefined = undefined;
  /** The value field; a list of fields draws each as a series (a wide table); by default "y" */
  @property({ attribute: false }) accessor y: Accessor<T, number> | string[] | undefined = undefined;
  /** The series field, for a long table with one row per category and series */
  @property({ attribute: false }) accessor series: Accessor<T, string> | undefined = undefined;
  /** Each value as a rounded bar ("bar") or a stem with a dot at its end ("lollipop" – lighter with many items; grouped only) */
  @property() accessor mark: BarMark = "bar";
  /** Dashed lines at a value, with an optional label: a goal, a limit – [{ y: 400, label: "Goal 400" }] */
  @property({ attribute: false }) accessor referenceLines: BarReferenceLine[] = [];
  /** Several series side by side ("grouped"), on top of each other ("stacked") or stacked to 100% ("percent"); lollipops are always grouped */
  @property() accessor layout: BarLayout = "grouped";
  /** Upright bars ("vertical") or lying down ("horizontal") */
  @property() accessor orientation: BarOrientation = "vertical";
  /** Orders one series' bars from the largest */
  @property({ type: Boolean }) accessor sort = false;
  /** A fixed value range, [low, high], to compare several charts on one scale; keep 0 inside it. Not for "percent" */
  @property({ attribute: false }) accessor yDomain: [number, number] | undefined = undefined;
  /** Last period's value for each category – one series – drawn dashed above or across its bar, with the change in the tooltip */
  @property({ attribute: false }) accessor compare: Accessor<T, number> | undefined = undefined;
  /** What last period is called (default "Last period") */
  @property({ attribute: "compare-label" }) accessor compareLabel = "Last period";
  /** The last category is still counting – today: its bar breathes and its value reads "so far" */
  @property({ type: Boolean }) accessor live = false;
  /** The words after a live value (default "so far") */
  @property({ attribute: "live-label" }) accessor liveLabel = "so far";
  /** Notes on the categories, upright bars only: shaded periods ({ kind: "period", from, to, label }), events ({ kind: "event", at, label }) and where a forecast starts ({ kind: "forecast", from }) – paler, hatched bars from there */
  @property({ attribute: false }) accessor annotations: ChartAnnotation[] = [];
  /** A least-squares trend line through the bars (the emphasised series'), upright bars only: true or "linear" */
  @property({ converter: (v: string | null): ChartTrend => (v === null || v === "false" ? false : v === "linear" ? "linear" : true) }) accessor trend: ChartTrend = false;
  /** Shades categories that are dates on a Saturday or Sunday */
  @property({ type: Boolean, attribute: "shade-weekends" }) accessor shadeWeekends = false;

  protected override get kind() {
    return this.pop ? "Lollipop chart" : "Bar chart";
  }
  protected override get icon() {
    return this.pop ? lollipopIcon : barIcon;
  }
  protected override sums = true;
  protected override defaultDuration = 750;
  protected override stagger = 60;
  protected override modelKeys = ["x", "y", "series", "mark", "referenceLines", "layout", "orientation", "sort", "yDomain", "compare", "compareLabel", "live", "liveLabel", "annotations", "trend", "shadeWeekends"];
  private ann = noAnnotations;
  private annItems: string[] = [];
  private trendFit: ReturnType<typeof trendLine> = null;
  private hatch = hatchId();

  private sm: SeriesModel<T> = { type: "band", keys: [], xnum: [], labels: [], series: [], values: [], rows: [] };
  private segs: Seg[] = [];
  private hiSet: ReadonlySet<number> = new Set();
  private geo = {
    left: 0,
    top: 0,
    bottom: 0,
    x0: 0,
    x1: 0,
    catW: 0,
    r: 0,
    ticks: [] as number[],
    tickFmt: ((v: number) => String(v)) as (v: number) => string,
    band: scaleBand([], [0, 1]),
    inner: null as ReturnType<typeof scaleBand> | null,
    v: scaleLinear([0, 1], [0, 1]),
    shown: null as Set<number> | null,
    showValues: false,
  };

  /** Several series: the table and CSV have a row per category and a column per series */
  protected override pivotSeries() {
    return true;
  }

  protected override defaultHeight(w: number) {
    if (this.pop && this.horizontal) return Math.max(150, Math.min(380, this.data.length * 28 + 30));
    return this.orientation === "horizontal" ? Math.max(180, Math.min(320, w * 0.5)) : Math.max(200, Math.min(290, w * 0.52));
  }

  private get horizontal() {
    return this.orientation === "horizontal";
  }
  private get pop() {
    return this.mark === "lollipop";
  }
  /** Lollipops stand side by side */
  private get lay(): BarLayout {
    return this.pop ? "grouped" : this.layout;
  }

  private valueText(sg: Seg, f: ChartFrame) {
    return this.lay === "percent" ? f.pct(sg.v1 - sg.v0) : f.fmt(sg.value);
  }

  protected override buildModel(f: ChartFrame): ChartModel<Seg, T> {
    const { width: W, height: H } = f;
    const horizontal = this.horizontal;
    const layout = this.lay;
    let model = prepSeries(this.data, this.x, this.y as never, this.series, { xType: "band", locale: f.locale });
    if (this.sort && model.series.length === 1) {
      const m = model;
      const idx = m.keys.map((_, k) => k).sort((a, b) => (m.values[0][b] || 0) - (m.values[0][a] || 0));
      model = { ...m, keys: idx.map((k) => m.keys[k]), labels: idx.map((k) => m.labels[k]), xnum: idx.map((_, i) => i), values: [idx.map((k) => m.values[0][k])], rows: [idx.map((k) => m.rows[0][k])] };
    }
    this.sm = model;
    const nS = model.series.length;
    const single = nS === 1;
    // One series: the highest bar by default. Several: the inks in order, unless the page picked one to emphasise
    const hi = single
      ? resolveHighlight(this.highlight, model.rows[0] as T[], model.labels, model.values[0] ?? [], "max")
      : this.highlight !== undefined
        ? resolveHighlight(this.highlight as never, model.series as never[], model.series, model.values.map((r) => r.reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0)), "first")
        : null;
    this.hiSet = hi ?? new Set();
    const segs: Seg[] = [];
    const gc = single && this.compare !== undefined ? numGetter(this.compare, "compare") : null;
    const lastK = model.keys.length - 1;
    const st = layout === "grouped" ? null : stack(model.values, layout === "percent" ? "expand" : "zero");
    model.keys.forEach((cat, k) => {
      model.series.forEach((s, si) => {
        const v = model.values[si][k];
        if (!Number.isFinite(v)) return;
        const isHi = single ? !!hi?.has(k) : !!hi?.has(si);
        const ink = single || hi ? emphasisInk(isHi) : categoricalInk(si);
        const row = model.rows[si]?.[k];
        const prev = gc && row ? gc(row, k) : NaN;
        segs.push({ key: `${cat}|${s}`, k, s: si, cat: model.labels[k], series: s, value: v, v0: st ? st.y0[si][k] : 0, v1: st ? st.y1[si][k] : v, ink, hi: isHi, prev: Number.isFinite(prev) ? prev : undefined, live: this.live && k === lastK && !this.sort });
      });
    });
    this.segs = segs;

    const vals = segs.flatMap((s) => (s.prev !== undefined ? [s.v0, s.v1, s.prev] : [s.v0, s.v1]));
    // A reference line outside the data still fits in the drawing
    if (layout !== "percent") this.referenceLines.forEach((r) => vals.push(r.y));
    const [mn, mx] = extent(vals.length ? vals : [0, 1]);
    const dom: [number, number] = layout === "percent" ? [0, 100] : this.yDomain ?? fitDomain(mn, mx, horizontal ? Math.max(2, Math.round(W / 120)) : Math.max(2, Math.round(H / 70)));
    const tickFmt = layout === "percent" ? (v: number) => `${v}%` : makeTickFormatter(this.format, f.locale, Math.max(Math.abs(dom[0]), Math.abs(dom[1])));
    const showValues = !this.hideLabels && (single || layout !== "grouped" || nS <= 3);
    const catW = horizontal ? Math.min(W * 0.32, Math.max(...model.labels.map((l) => textWidth(l, AXIS_FONT, 600)), 24) + 10) : 0;
    const valPad = horizontal && showValues && layout !== "percent" ? Math.max(...segs.map((s) => textWidth(this.valueText(s, f), AXIS_FONT, 700)), 0) + (this.pop ? 16 : 10) : 0;
    const ticks = scaleLinear(dom, [0, 1]).ticks(horizontal ? Math.max(2, Math.round(W / 130)) : Math.max(2, Math.round(H / 70)));
    const left = horizontal ? catW + 6 : yAxisWidth(ticks, tickFmt, f.locale);
    const top = horizontal ? (this.referenceLines.some((r) => r.label) ? 18 : 4) : showValues ? (this.pop ? 22 : 16) : 8;
    const bottom = horizontal ? 18 : 22;
    // Upright negative values are written under the bar's end: room under the lowest one
    const negPad = !horizontal && showValues && mn < 0 && (single || layout === "grouped") ? 16 : 0;
    const x0 = horizontal ? left : left + 4;
    const x1 = horizontal ? W - Math.max(8, valPad) : W - 2;
    const band = horizontal ? scaleBand(model.keys, [top, H - bottom], 0.3, 0.12) : scaleBand(model.keys, [x0, x1], nS > 1 && layout === "grouped" ? 0.24 : 0.32, 0.12);
    const v = horizontal ? scaleLinear(dom, [x0, x1]) : scaleLinear(dom, [H - bottom - negPad, top]);
    const inner = layout === "grouped" && nS > 1 ? scaleBand(model.series, [0, band.bandwidth], 0.12, 0) : null;
    const r = Math.min(4, (inner ? inner.bandwidth : band.bandwidth) / 4);
    // One series' upright values: thinned when wider than their bars, keeping the emphasised one
    const shown =
      single && !horizontal && showValues
        ? new Set(thinLabels(segs.map((sg) => band(model.keys[sg.k]) + band.bandwidth / 2), segs.map((sg) => this.valueText(sg, f)), AXIS_FONT, 4, 500, new Set(segs.flatMap((sg, j) => (sg.hi ? [j] : [])))))
        : null;
    this.geo = { left, top, bottom, x0, x1, catW, r, ticks, tickFmt, band, inner, v, shown, showValues };
    // Annotations sit along the categories of upright bars
    const centers = model.keys.map((key) => band(key) + band.bandwidth / 2);
    const axis = bandAxis(model.keys, model.labels, centers, band.step / 2);
    const ann = horizontal ? noAnnotations : resolveAnnotations(this.annotations, axis, { labels: model.labels, x0, x1, weekends: this.shadeWeekends });
    this.ann = ann;
    const hs = single ? 0 : ([...(hi ?? [])][0] ?? 0);
    this.trendFit = this.trend && !horizontal && layout !== "percent" ? trendLine(axis.nums, centers, model.values[hs] ?? [], v, f.fv) : null;
    this.annItems = horizontal ? [] : annotationItems(ann, layout === "percent" ? [] : this.referenceLines, this.trendFit, f.fv);

    const base = v(Math.max(dom[0], Math.min(0, dom[1])));
    const marks = segs.map((sg) => {
      const g = this.geom(sg);
      return {
        key: sg.key,
        to: [g.pos, g.th, g.a, g.b],
        from: [g.pos, g.th, layout === "grouped" ? base : g.a, layout === "grouped" ? base : g.a],
        enter: [g.pos, g.th, g.a, g.a],
        delay: sg.k * this.stagger + sg.s * (layout === "grouped" ? 30 : 70),
        data: sg,
      };
    });
    const events = segs.map((sg, i) => ({
      datum: (model.rows[sg.s]?.[sg.k] as T) ?? null,
      index: i,
      key: sg.key,
      label: sg.cat,
      series: nS > 1 ? sg.series : undefined,
      value: sg.value,
      formatted: `${f.fv(sg.value)}${sg.live ? ` ${this.liveLabel}` : ""}${layout === "percent" ? ` (${f.pct(sg.v1 - sg.v0)})` : ""}${sg.prev !== undefined ? `, ${this.compareLabel.toLowerCase()} ${f.fv(sg.prev)}${this.change(sg, f, ", ")}` : ""}${noteText(ann, sg.k)}`,
    }));
    const notes = this.annItems.length;
    const summary = (single ? model.labels.map((l, k) => `${l} ${f.fv(model.values[0][k])}${this.live && k === lastK && !this.sort ? ` ${this.liveLabel}` : ""}`).join(", ") : `${model.keys.length} categories, ${nS} series: ${model.series.join(", ")}`) + (notes ? `; ${notes} annotation${notes > 1 ? "s" : ""}` : "");
    return { marks, events, summary };
  }

  /** " · +15.1%": how a bar changed since last period */
  private change(sg: Seg, f: ChartFrame, sep = " · ") {
    const r = sg.prev === undefined ? null : changeRatio(sg.prev, sg.value);
    return r === null ? "" : `${sep}${signedPercent(r, f.locale)}`;
  }

  /** Bars follow other charts by category, whichever series is pointed at */
  protected override syncPoint(i: number) {
    const sg = this.segs[i];
    return sg ? { key: this.sm.keys[sg.k] ?? sg.cat, label: sg.cat } : null;
  }

  private geom(sg: Seg) {
    const { band, inner, v } = this.geo;
    return { pos: band(this.sm.keys[sg.k]) + (inner ? inner(sg.series) : 0), th: inner ? inner.bandwidth : band.bandwidth, a: v(sg.v0), b: v(sg.v1) };
  }

  protected override tip(i: number, f: ChartFrame): TooltipData | null {
    const sg = this.segs[i];
    if (!sg) return null;
    const model = this.sm;
    const g = this.geom(sg);
    const rows =
      model.series.length > 1
        ? model.series.map((s, si) => {
            const val = model.values[si][sg.k];
            const ink = this.segs.find((o) => o.k === sg.k && o.s === si)?.ink;
            return { label: s, value: Number.isFinite(val) ? f.fv(val) : "–", color: ink, strong: si === sg.s };
          })
        : [
            { label: this.words.value, value: `${f.fv(sg.value)}${sg.live ? ` ${this.liveLabel}` : ""}${this.change(sg, f)}`, color: sg.ink },
            ...(sg.prev !== undefined ? [{ label: this.compareLabel, value: f.fv(sg.prev), color: "var(--tc-plot-line-rest)" }] : []),
          ];
    return this.horizontal ? { x: Math.max(g.a, g.b), y: g.pos, title: sg.cat, rows } : { x: g.pos + g.th / 2, y: Math.min(g.a, g.b), title: sg.cat, rows };
  }

  protected override headerLegend() {
    const model = this.sm;
    const many = model.series.length > 1;
    if (!many && !this.trendFit) return nothing;
    return html`<ul class="tc-chart__legend" aria-label="Series">
      ${many
        ? model.series.map((s, si) => {
            const ink = this.segs.find((o) => o.s === si)?.ink ?? categoricalInk(si);
            return html`<li class="tc-chart__key"><span class="tc-chart__swatch" aria-hidden="true" style=${`background: ${ink}`}></span>${s}</li>`;
          })
        : nothing}
      ${this.trendFit ? html`<li class="tc-chart__key"><span class="tc-chart__swatch" data-trend aria-hidden="true"></span>${annotationWords.trend}</li>` : nothing}
    </ul>`;
  }

  /** The annotations, listed for screen readers after the chart */
  protected override overlay() {
    return annotationList(this.annItems);
  }

  protected override draw(f: ChartFrame) {
    const { width: W, height: H } = f;
    const { left, top, bottom, x0, x1, catW, r, ticks, tickFmt, band, v, shown, showValues } = this.geo;
    const horizontal = this.horizontal;
    const layout = this.lay;
    const pop = this.pop;
    const model = this.sm;
    const nS = model.series.length;
    const index = new Map(this.segs.map((sg, i) => [sg.key, i]));
    const m = this.motion;
    const refs = layout === "percent" ? [] : this.referenceLines;
    const ann = this.ann;
    return svg`
      ${ann.forecast ? svg`<defs>${hatchPattern(this.hatch)}</defs>` : nothing}
      ${annotationsBehind(ann, top, H - bottom)}
      ${horizontal ? gridX({ ticks, x: v, y0: top, y1: H - bottom, fmt: tickFmt, locale: f.locale }) : gridY({ ticks, y: v, x0: left, x1: W, fmt: tickFmt, locale: f.locale })}
      ${horizontal ? referenceLines(refs, v, top - (refs.some((r) => r.label) ? 14 : 0), H - bottom, { horizontal, part: "ui-brc__ref" }) : referenceLines(refs, v, x0, x1, { part: "ui-brc__ref" })}
      ${m.items.map((it) => {
        const sg = it.data;
        const [pos, th, a, b] = it.v;
        const i = index.get(sg.key) ?? 0;
        const neg = sg.v1 < sg.v0 || sg.value < 0;
        const topOfStack = layout === "grouped" || sg.s === nS - 1;
        const corners = horizontal ? (topOfStack ? (neg ? { tl: r, bl: r } : { tr: r, br: r }) : {}) : topOfStack ? (neg ? { bl: r, br: r } : { tl: r, tr: r }) : {};
        const d = pop ? "" : horizontal ? roundRectPath(Math.min(a, b), pos, Math.abs(b - a), th, corners) : roundRectPath(pos, Math.min(a, b), th, Math.abs(b - a), corners);
        // A lollipop: a stem along the bar's middle, a dot at its end
        const mid = pos + th / 2;
        const rad = sg.hi ? 6.5 : 5.5;
        const [dx, dy] = horizontal ? [b, mid] : [mid, b];
        const lo = m.fade(sg.k * this.stagger + 320, 260);
        // Last period: where it was higher, a dashed open box above the bar up to its value; where it was lower, a
        // dashed line across the bar at its value
        let ghost: unknown = nothing;
        let over: unknown = nothing;
        let reach = b;
        if (sg.prev !== undefined) {
          const pb = v(sg.prev);
          const end = b;
          const beyond = horizontal ? pb > end + 0.5 : pb < end - 0.5;
          if (beyond) {
            reach = pb;
            const d0 = horizontal
              ? `M${end},${pos} H${pb - r} Q${pb},${pos} ${pb},${pos + r} V${pos + th - r} Q${pb},${pos + th} ${pb - r},${pos + th} H${end}`
              : `M${pos},${end} V${pb + r} Q${pos},${pb} ${pos + r},${pb} H${pos + th - r} Q${pos + th},${pb} ${pos + th},${pb + r} V${end}`;
            ghost = svg`<path class="ui-brc__prev" d=${d0} opacity=${lo}></path>`;
          } else {
            over = horizontal
              ? svg`<line class="ui-brc__prev" data-inside x1=${pb} x2=${pb} y1=${pos + 1} y2=${pos + th - 1} opacity=${lo}></line>`
              : svg`<line class="ui-brc__prev" data-inside x1=${pos + 1} x2=${pos + th - 1} y1=${pb} y2=${pb} opacity=${lo}></line>`;
          }
        }
        let label: unknown = nothing;
        if (showValues && (layout === "grouped" || nS === 1)) {
          const text = this.valueText(sg, f);
          const tw = textWidth(text, AXIS_FONT, 700);
          const gap = pop ? 14 : 8;
          if (horizontal) label = txt(Math.max(a, b, reach) + gap - 2, pos + th / 2, text, { cls: "value", strong: sg.hi, opacity: lo });
          else if (nS === 1 ? !shown || shown.has(i) : pop || th >= tw * 0.8) label = txt(pos + th / 2, neg ? Math.max(a, b) + gap : Math.min(a, b, reach) - gap, text, { cls: "value", anchor: "middle", strong: sg.hi, opacity: lo });
        }
        const focus = this.active === i && this.via === "keyboard";
        const h = this.hover(i);
        // From where a forecast starts: paler bars, hatched (or dashed stems) – not told by colour alone
        const ahead = !!ann.ahead[sg.k];
        return svg`<g class="tc-chart__mark" opacity=${it.exiting ? 0.4 : this.dim(i)} @pointerenter=${h.enter} @click=${h.click}>
          ${layout === "grouped" || nS === 1
            ? horizontal
              ? svg`<rect class="tc-chart__hit" x=${x0} y=${pos} width=${Math.max(0, x1 - x0)} height=${th}></rect>`
              : svg`<rect class="tc-chart__hit" x=${pos} y=${top} width=${th} height=${Math.max(0, H - bottom - top)}></rect>`
            : nothing}
          ${ghost}
          ${pop
            ? svg`<line class="ui-brc__stem" ?data-ahead=${ahead} x1=${horizontal ? a : mid} x2=${dx} y1=${horizontal ? mid : a} y2=${dy} style=${`stroke: ${sg.ink}`}></line>
                <circle class="ui-brc__dot" ?data-ahead=${ahead} ?data-live=${!!sg.live} cx=${dx} cy=${dy} r=${rad} style=${`fill: ${nS === 1 && !sg.hi ? "var(--tc-plot-line-rest)" : sg.ink}`}></circle>`
            : svg`<path class="ui-brc__bar" d=${d} style=${`fill: ${sg.ink}`} ?data-ahead=${ahead} ?data-stacked=${layout !== "grouped" && nS > 1} ?data-live=${!!sg.live}></path>${ahead ? svg`<path d=${d} fill=${`url(#${this.hatch})`} pointer-events="none"></path>` : nothing}`}
          ${over}
          ${focus
            ? pop
              ? svg`<circle class="tc-chart__focus" cx=${dx} cy=${dy} r=${rad + 3}></circle>`
              : svg`<path class="tc-chart__focus" d=${horizontal ? roundRectPath(Math.min(a, b) - 2, pos - 2, Math.abs(b - a) + 4, th + 4, 4) : roundRectPath(pos - 2, Math.min(a, b) - 2, th + 4, Math.abs(b - a) + 4, 4)}></path>`
            : nothing}
          ${label}
        </g>`;
      })}
      ${horizontal
        ? svg`<g>${model.keys.map((key, k) => {
            const strong = nS === 1 && this.hiSet.has(k);
            return txt(catW, band(key) + band.bandwidth / 2, truncate(model.labels[k], catW - 4, AXIS_FONT, strong ? 700 : 500), { anchor: "end", strong });
          })}</g>`
        : axisXBand({ labels: model.labels, centers: model.keys.map((key) => band(key) + band.bandwidth / 2), y: H - bottom + 13, strong: nS === 1 ? this.hiSet : undefined })}
      ${this.trendFit?.mark ?? nothing}
      ${annotationsOver(ann, top, H - bottom)}
      ${referenceLabels(refs, v, horizontal ? 0 : x1, { horizontal })}`;
  }

  static override css = /* css */ `
[data-ui="brc"] { --tc-brc-stem: 2.2; }
/* Stacked segments are parted by a line of the card's colour */
.ui-brc__bar[data-stacked] { stroke: var(--tc-plot-bg); stroke-width: 1; }
/* Last period: dashed, above the bar where it was higher, across it where it was lower */
.ui-brc__prev { fill: none; stroke: var(--tc-plot-line-rest); stroke-width: 1.4; stroke-dasharray: 3 3; }
.ui-brc__prev[data-inside] { stroke: var(--tc-plot-bg); stroke-width: 1.6; }
/* A lollipop's dot is ringed in the card's colour, so it stands off its stem and the grid */
.ui-brc__stem { stroke-width: var(--tc-brc-stem); }
.ui-brc__dot { stroke: var(--tc-plot-bg); stroke-width: 2; }
/* Today's bar is still filling: it breathes */
.ui-brc__bar[data-live], .ui-brc__dot[data-live] { animation: tc-brc-live var(--tc-duration-shimmer) var(--tc-ease-standard) infinite; }
@keyframes tc-brc-live { 50% { opacity: 0.62; } }
/* A forecast: paler, hatched bars; dashed stems */
.ui-brc__bar[data-ahead], .ui-brc__dot[data-ahead] { fill-opacity: 0.45; }
.ui-brc__stem[data-ahead] { stroke-dasharray: 3 2; }
@media (prefers-reduced-motion: reduce) {
  .ui-brc__bar[data-live], .ui-brc__dot[data-live] { animation: none; opacity: 0.8; }
}
@media (forced-colors: active) {
  .ui-brc__bar, .ui-brc__stem, .ui-brc__dot { forced-color-adjust: none; }
}
`;
}

if (!customElements.get("tc-bar-chart")) customElements.define("tc-bar-chart", TcBarChart);

declare global {
  interface HTMLElementTagNameMap {
    "tc-bar-chart": TcBarChart;
  }
}
