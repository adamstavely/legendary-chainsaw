import { html, nothing, svg, type SVGTemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import { reducedMotion } from "../internal/reduced-motion";
import { getter, toNumber } from "./internal/chart/accessor";
import { txt } from "./internal/chart/axis";
import { AXIS_FONT, TcChartElement, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { formatDate, formatNumber } from "./internal/chart/format";
import { gridCsv, gridTable, gridTableCss, type Grid } from "./internal/chart/grid-table";
import { plural } from "./internal/chart/i18n";
import { textWidth, truncate } from "./internal/chart/text";
import type { Accessor, ChartEvent, Row, TooltipData, TooltipRow } from "./internal/chart/types";

/*
 * <tc-cohort-chart> – a retention grid: a row per cohort (the people who started in one period, with its size), a column
 * per period since they started (0, 1, 2 …), each cell shaded by the share still active – the value written in it when
 * it fits. A size-weighted average row sits on top; later cohorts have fewer periods behind them, so the grid is a
 * triangle whose future cells are left empty, not zero. The strongest and weakest cohorts against the average are marked
 * ▲ and ▼ beside their names. `metric="count"` shades and writes the number still active instead of the share.
 *   · one tab stop, a grid: ← → along the cohort, ↑ ↓ the same period in the cohort above or below, Home / End to the
 *     cohort's first and last period, ⌘/Ctrl+Home / End to the first and last cell
 * One look: one white card, the header its first row.
 *
 *   <tc-cohort-chart heading="Participant retention" .data=${[{ cohort: "2026-01", period: 0, value: 500, size: 500 }, …]}></tc-cohort-chart>
 */

/** A grid of cells: Lucide's "grid-3x3" (ISC, lucide.dev) */
const cohortIcon = svg`<rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M9 3v18"></path><path d="M15 3v18"></path>`;

/** What a cell shows: the share of the cohort still active, or the number */
export type CohortMetric = "share" | "count";

/** One cell of the grid */
export type CohortCell<T = Row> = {
  /** Its index in reading order: the average row first, then each cohort */
  i: number;
  /** The row: 0 is the average, then the cohorts in order */
  row: number;
  /** The column, the period's place among all of them */
  col: number;
  /** The period since the start */
  period: number;
  /** Still active (on the average row in "count": the mean per cohort) */
  active: number;
  /** The cohort's size (on the average row, the sizes of the cohorts that reached this period, added up) */
  size: number;
  /** active / size */
  share: number;
  /** The row, or null on the average row */
  datum: T | null;
};

type CohortRowInfo = { key: string; label: string; size: number; avg: boolean; mark: "best" | "worst" | null; delta: number | null };
type Prepped<T> = { cohorts: { key: string; raw: unknown; size: number; byPeriod: Map<number, { active: number; datum: T }> }[]; periods: number[] };
type Geo = { labelW: number; sizeW: number; x0: number; cellW: number; rowH: number; head: number; sep: number; nCols: number; nRows: number; top: number; index: Int32Array };

/** The lightest shade, as the share of the ink mixed into the card */
const MIN_MIX = 0.12;
/** The space between cells, in px */
const GAP = 2;
/** The header row of period numbers */
const HEAD = 22;
/** The space under the average row */
const SEP = 6;
const ROW_H = 26;
/** From this level on, a cell's text is written in the on-accent ink */
const DARK_AT = 0.62;

const shade = (level: number) => `color-mix(in srgb, var(--tc-coh-ink) ${Math.round((MIN_MIX + (1 - MIN_MIX) * Math.max(0, Math.min(1, level))) * 100)}%, var(--tc-plot-bg))`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * A retention grid – cohorts by periods since they started, each cell shaded by the share still active, a size-weighted
 * average row on top, the strongest and weakest cohorts marked, empty future cells, and a table view.
 * @tag tc-cohort-chart
 * @fires tc-view-change - View table or View as chart was picked in the ⋮ menu ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a cell, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A cell was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 * @fires tc-export - Download as CSV or SVG was picked ({ format, content, filename }: ChartExport); cancelable – prevented, nothing downloads
 */
export class TcCohortChart<T = Row> extends TcChartElement<null, T> {
  static override ui = "coh";

  /** The cohort field – a period such as "2026-03" (written "Mar 2026"), a date or any name; by default "cohort". Cohorts keep the data's order */
  @property({ attribute: false }) accessor cohort: Accessor<T, unknown> | undefined = undefined;
  /** The field with the cohort's age – the periods since its start, 0, 1, 2 …; by default "period" */
  @property({ attribute: false }) accessor age: Accessor<T, unknown> | undefined = undefined;
  /** The field with the number still active in that period; by default "value". Rows for the same cohort and period are added up */
  @property({ attribute: false }) accessor value: Accessor<T, number> | undefined = undefined;
  /** The field with the cohort's size; by default "size". Without one, a cohort's size is its number in its first period */
  @property({ attribute: false }) accessor size: Accessor<T, number> | undefined = undefined;
  /** "share" shades and writes the share of the cohort still active; "count" the number still active */
  @property() accessor metric: CohortMetric = "share";
  /** What a period is called, in the tooltip and the table: "month 3", "week 3" */
  @property({ attribute: "period-label" }) accessor periodLabel = "month";
  /** Marks the strongest cohort ▲ and the weakest ▼ against the average; `extremes="false"` leaves them unmarked */
  @property({ converter: { fromAttribute: (v: string | null) => v !== "false" } }) accessor extremes = true;

  protected override readonly kind = "Cohort chart";
  protected override readonly icon = cohortIcon;
  protected override defaultDuration = 600;
  protected override modelKeys = ["cohort", "age", "value", "size", "metric", "periodLabel", "extremes"];

  private cells: CohortCell<T>[] = [];
  private rows: CohortRowInfo[] = [];
  private periods: number[] = [];
  private geo: Geo | null = null;
  private top = 1;
  private version = 0;
  private prepKey: unknown[] = [];
  private prepped: Prepped<T> = { cohorts: [], periods: [] };
  private cellsKey = "";
  private cellsTpl: SVGTemplateResult | typeof nothing = nothing;

  /** The cohorts, their sizes and their periods, from the rows */
  private prep(): Prepped<T> {
    const key = [this.data, this.cohort, this.age, this.value, this.size];
    if (key.every((k, i) => k === this.prepKey[i])) return this.prepped;
    const getC = getter(this.cohort, "cohort");
    const getP = getter(this.age, "period");
    const getV = getter(this.value as Accessor<T, unknown> | undefined, "value");
    const getS = getter(this.size as Accessor<T, unknown> | undefined, "size");
    const byKey = new Map<string, Prepped<T>["cohorts"][number]>();
    const periods = new Set<number>();
    this.data.forEach((d, i) => {
      const raw = getC(d, i);
      const p = toNumber(getP(d, i));
      const v = toNumber(getV(d, i));
      if (raw === null || raw === undefined || raw === "" || !Number.isFinite(p) || !Number.isFinite(v)) return;
      const k = String(raw);
      let c = byKey.get(k);
      if (!c) byKey.set(k, (c = { key: k, raw, size: NaN, byPeriod: new Map() }));
      const s = toNumber(getS(d, i));
      if (!Number.isFinite(c.size) && Number.isFinite(s) && s > 0) c.size = s;
      const prev = c.byPeriod.get(p);
      c.byPeriod.set(p, { active: (prev?.active ?? 0) + v, datum: d });
      periods.add(p);
    });
    const cohorts = [...byKey.values()];
    for (const c of cohorts) {
      if (Number.isFinite(c.size)) continue;
      const first = Math.min(...c.byPeriod.keys());
      c.size = c.byPeriod.get(first)?.active ?? NaN;
    }
    this.prepped = { cohorts: cohorts.filter((c) => c.size > 0), periods: [...periods].sort((a, b) => a - b) };
    this.prepKey = key;
    return this.prepped;
  }

  /** A cohort's name: "Mar 2026" for "2026-03", a date for an ISO day, else as given */
  private cohortName(raw: unknown, locale: string | undefined) {
    if (raw instanceof Date) return formatDate(raw, { locale, month: "short", day: "numeric", year: "numeric" });
    const s = String(raw).trim();
    if (/^\d{4}-\d{1,2}$/.test(s)) return formatDate(s, { locale, month: "short", year: "numeric" });
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) return formatDate(s, { locale, month: "short", day: "numeric", year: "numeric" });
    return s;
  }

  private get rowHeight() {
    const n = this.prep().cohorts.length + 1;
    return this.height === undefined ? ROW_H : Math.max(12, (this.height - HEAD - SEP) / n);
  }

  protected override defaultHeight(_w: number) {
    return HEAD + SEP + (this.prep().cohorts.length + 1) * ROW_H;
  }

  protected override buildModel(f: ChartFrame): ChartModel<null, T> {
    const { cohorts, periods } = this.prep();
    this.periods = periods;
    const share = this.metric !== "count";
    const name = this.periodLabel || "period";
    // The average: the cohorts that reached each period, their active and sizes added up
    const avg = periods.map((p) => {
      let a = 0;
      let s = 0;
      let n = 0;
      for (const c of cohorts) {
        const hit = c.byPeriod.get(p);
        if (!hit) continue;
        a += hit.active;
        s += c.size;
        n++;
      }
      return n ? { active: share ? a : a / n, size: share ? s : s / n, share: a / s } : null;
    });
    const cells: CohortCell<T>[] = [];
    const rows: CohortRowInfo[] = [{ key: "__average", label: "Average", size: cohorts.reduce((sum, c) => sum + c.size, 0), avg: true, mark: null, delta: null }];
    avg.forEach((a, col) => {
      if (a) cells.push({ i: cells.length, row: 0, col, period: periods[col], active: a.active, size: a.size, share: a.share, datum: null });
    });
    cohorts.forEach((c, r) => {
      // How far the cohort ran above or below the average, in points, over the periods after the first
      let dev = 0;
      let devN = 0;
      periods.forEach((p, col) => {
        const hit = c.byPeriod.get(p);
        if (!hit) return;
        const s = hit.active / c.size;
        cells.push({ i: cells.length, row: r + 1, col, period: p, active: hit.active, size: c.size, share: s, datum: hit.datum });
        if (col > 0 && avg[col]) {
          dev += s - avg[col]!.share;
          devN++;
        }
      });
      rows.push({ key: c.key, label: this.cohortName(c.raw, f.locale), size: c.size, avg: false, mark: null, delta: devN ? dev / devN : null });
    });
    const ranked = rows.filter((r) => r.delta !== null);
    if (this.extremes && ranked.length >= 2) {
      const best = ranked.reduce((a, b) => (b.delta! > a.delta! ? b : a));
      const worst = ranked.reduce((a, b) => (b.delta! < a.delta! ? b : a));
      if (best !== worst) {
        best.mark = "best";
        worst.mark = "worst";
      }
    }
    this.cells = cells;
    this.rows = rows;
    this.top = share ? 1 : Math.max(1e-9, ...cells.filter((c) => c.row > 0).map((c) => c.active));

    // The layout: names, sizes, then a column per period
    const { width: W } = f;
    const rowH = this.rowHeight;
    const glyph = this.extremes ? 14 : 0;
    const labelW = Math.min(W * 0.32, Math.ceil(Math.max(textWidth("Cohort", AXIS_FONT), ...rows.map((r) => textWidth(r.label, AXIS_FONT, r.avg ? 600 : 400)))) + glyph + 10);
    const sizeW = Math.ceil(Math.max(textWidth("Size", AXIS_FONT), ...rows.map((r) => textWidth(f.fmt(r.size), AXIS_FONT)))) + 12;
    const x0 = labelW + sizeW;
    const nCols = Math.max(1, periods.length);
    const cellW = Math.max(4, (W - x0) / nCols);
    const index = new Int32Array(rows.length * nCols).fill(-1);
    for (const c of cells) index[c.row * nCols + c.col] = c.i;
    this.geo = { labelW, sizeW, x0, cellW, rowH, head: HEAD, sep: SEP, nCols, nRows: rows.length, top: HEAD, index };
    this.version++;

    const D = this.duration ?? this.defaultDuration;
    const marks = [{ key: "__clock", to: [1], from: [0], delay: D * 0.9, data: null }];
    const events: ChartEvent<T>[] = cells.map((c) => ({
      datum: c.datum as T,
      index: c.i,
      key: `${rows[c.row].key}|${c.period}`,
      label: `${this.rowName(c.row)} · ${name} ${c.period}`,
      value: share ? c.share : c.active,
      formatted: this.cellText(c, f, true),
    }));
    // The latest period after the first that any cohort reached
    let lastCol = -1;
    for (let k = periods.length - 1; k > 0 && lastCol < 0; k--) if (avg[k]) lastCol = k;
    const lastAvg = lastCol > 0 ? avg[lastCol] : null;
    const best = rows.find((r) => r.mark === "best");
    const worst = rows.find((r) => r.mark === "worst");
    const summary = cohorts.length
      ? `${plural(cohorts.length, "cohort")} over ${plural(periods.length, name)}` +
        (lastAvg ? `; on average ${f.pct(lastAvg.share * 100)} still active by ${name} ${periods[lastCol]}` : "") +
        (best && worst ? `; strongest ${best.label} (${this.points(best.delta!, f)}), weakest ${worst.label} (${this.points(worst.delta!, f)})` : "")
      : "";
    return { marks, events, summary };
  }

  /** "Cohort Mar 2026", or "Average" */
  private rowName(row: number) {
    const r = this.rows[row];
    return r.avg ? r.label : `Cohort ${r.label}`;
  }
  /** "+3 pts" against the average */
  private points(d: number, f: ChartFrame) {
    const v = formatNumber(Math.abs(d * 100), { locale: f.locale, maximumFractionDigits: 1 });
    return `${d >= 0 ? "+" : "−"}${v} pts`;
  }
  /** A cell in words: "42% (210 of 500)"; long adds the unit to counts */
  private cellText(c: CohortCell<T>, f: ChartFrame, long: boolean) {
    const count = long ? f.fv : f.fmt;
    const of = `${count(c.active)} of ${f.fmt(c.size)}`;
    return this.metric === "count" ? `${of} (${f.pct(c.share * 100)})` : `${f.pct(c.share * 100)} (${of})`;
  }
  /** A cell's level on the scale, 0–1 */
  private level(c: CohortCell<T>) {
    return this.metric === "count" ? c.active / this.top : c.share;
  }
  /** What's written in a cell, when it fits */
  private short(c: CohortCell<T>) {
    return this.metric === "count" ? this.frame.fmt(c.active) : this.frame.pct(Math.round(c.share * 100));
  }
  private cellXY(c: CohortCell<T>) {
    const g = this.geo!;
    return { x: g.x0 + c.col * g.cellW, y: c.row === 0 ? g.top : g.top + g.sep + c.row * g.rowH };
  }

  protected override tip(i: number, f: ChartFrame): TooltipData | null {
    const c = this.cells[i];
    if (!c || !this.geo) return null;
    const q = this.cellXY(c);
    const ev = this.model.events[i];
    const rows: TooltipRow[] = [{ label: this.metric === "count" ? "Active" : "Still active", value: this.cellText(c, f, true), color: shade(this.level(c)) }];
    const a = this.cells.find((x) => x.row === 0 && x.col === c.col);
    if (c.row > 0 && a) rows.push({ label: "Against the average", value: this.points(c.share - a.share, f) });
    return { x: q.x + this.geo.cellW / 2, y: q.y, title: ev.label, rows };
  }

  protected override plotMove(px: number, py: number, e: PointerEvent) {
    const g = this.geo;
    if (!g) return;
    const col = Math.floor((px - g.x0) / g.cellW);
    let row = -1;
    if (py >= g.top && py < g.top + g.rowH) row = 0;
    else if (py >= g.top + g.rowH + g.sep) row = 1 + Math.floor((py - g.top - g.rowH - g.sep) / g.rowH);
    const hit = row >= 0 && row < g.nRows && col >= 0 && col < g.nCols ? g.index[row * g.nCols + col] : -1;
    this.setActive(hit >= 0 ? hit : null, e.pointerType === "touch" ? "touch" : "pointer");
  }

  /** The grid's keys, before the shared keyboard: rows and columns, not one line of marks */
  protected override keyFirst(e: KeyboardEvent): boolean {
    const g = this.geo;
    if (!g || this.active === null || e.altKey) return false;
    const c = this.cells[this.active];
    if (!c) return false;
    const inRow = (row: number) => this.cells.filter((x) => x.row === row);
    const mod = e.ctrlKey || e.metaKey;
    let to: number | null = null;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowLeft": {
        const list = inRow(c.row);
        const k = list.indexOf(c) + (e.key === "ArrowRight" ? 1 : -1);
        to = list[Math.max(0, Math.min(list.length - 1, k))].i;
        break;
      }
      case "ArrowDown":
      case "ArrowUp": {
        const row = c.row + (e.key === "ArrowDown" ? 1 : -1);
        if (row < 0 || row >= g.nRows) {
          to = c.i;
          break;
        }
        // The same period, or the nearest one the cohort has reached
        const list = inRow(row);
        to = (list.find((x) => x.col === c.col) ?? list.reduce((a, b) => (Math.abs(b.col - c.col) < Math.abs(a.col - c.col) ? b : a))).i;
        break;
      }
      case "Home":
        to = mod ? 0 : inRow(c.row)[0].i;
        break;
      case "End":
        to = mod ? this.cells.length - 1 : inRow(c.row).at(-1)!.i;
        break;
      default:
        return false;
    }
    this.setActive(to, "keyboard");
    return true;
  }

  /** The cell read in full: "Cohort Mar 2026 · month 3 · 42% (210 of 500)" */
  protected override announcement() {
    if (this.via !== "keyboard" || this.active === null) return null;
    const c = this.cells[this.active];
    const ev = this.model.events[this.active];
    if (!c || !ev) return null;
    const mark = this.rows[c.row].mark;
    return `${ev.label} · ${ev.formatted}${mark ? ` · ${mark === "best" ? "strongest" : "weakest"} cohort` : ""}`;
  }

  private onClick = () => {
    if (this.active !== null) this.clickMark(this.active);
  };

  protected override headerLegend() {
    if (!this.cells.length) return nothing;
    const f = this.frame;
    const count = this.metric === "count";
    const lo = count ? f.fmt(0) : f.pct(0);
    const hi = count ? f.fmt(this.top) : f.pct(100);
    const steps = [0, 0.25, 0.5, 0.75, 1].map(shade);
    const marked = this.rows.some((r) => r.mark);
    return html`<div class="ui-coh__legend" role="img" aria-label=${`Shading from ${lo} to ${hi} ${count ? "active" : "still active"}${marked ? "; ▲ marks the strongest cohort against the average and ▼ the weakest" : ""}`}>
      <span aria-hidden="true">${lo}</span>
      <span class="ui-coh__ramp" aria-hidden="true">${steps.map((s) => html`<span class="tc-chart__swatch" style=${`background: ${s}`}></span>`)}</span>
      <span aria-hidden="true">${hi}</span>
      ${marked ? html`<span class="ui-coh__key" aria-hidden="true">▲ strongest ▼ weakest</span>` : nothing}
    </div>`;
  }

  /** The cells as SVG, a group per row so the entrance can fade them in from the top */
  private drawCells(enter: boolean, wait: boolean) {
    const key = `${this.version}|${enter}|${wait}`;
    if (key === this.cellsKey) return this.cellsTpl;
    const g = this.geo!;
    const D = this.duration ?? this.defaultDuration;
    const w = Math.max(1, g.cellW - GAP);
    const h = Math.max(1, g.rowH - GAP);
    const byRow = this.rows.map(() => [] as CohortCell<T>[]);
    for (const c of this.cells) byRow[c.row].push(c);
    this.cellsTpl = svg`<g ?data-wait=${wait}>${byRow.map((list, r) => {
      const delay = Math.round((r / Math.max(1, byRow.length - 1)) * D * 0.8);
      return svg`<g class="ui-coh__row" ?data-avg=${r === 0} ?data-enter=${enter} style=${enter ? `--tc-coh-delay: ${delay}ms` : ""}>${list.map((c) => {
        const q = this.cellXY(c);
        const lvl = this.level(c);
        const text = this.short(c);
        const fits = h >= 14 && textWidth(text, AXIS_FONT) + 6 <= w;
        return svg`<rect class="ui-coh__cell" x=${q.x} y=${q.y} width=${w} height=${h} rx=${Math.min(3, h / 4)} style=${`fill: ${shade(lvl)}`}></rect>${
          fits ? svg`<text class="ui-coh__value" ?data-dark=${lvl >= DARK_AT} x=${q.x + w / 2} y=${q.y + h / 2} dy="0.35em" text-anchor="middle">${text}</text>` : nothing
        }`;
      })}</g>`;
    })}</g>`;
    this.cellsKey = key;
    return this.cellsTpl;
  }

  protected override draw(f: ChartFrame) {
    const g = this.geo;
    if (!g) return svg``;
    const { width: W, height: H } = f;
    const enabled = !this.still && !reducedMotion();
    const m = this.motion;
    const active = this.active !== null ? this.cells[this.active] : undefined;
    const q = active ? this.cellXY(active) : null;
    const rowY = (r: number) => (r === 0 ? g.top : g.top + g.sep + r * g.rowH) + (g.rowH - GAP) / 2;
    const thin = g.cellW < 22;
    return svg`<g @click=${this.onClick}>
      <rect class="tc-chart__hit" x="0" y="0" width=${W} height=${H}></rect>
      ${txt(0, HEAD / 2, "Cohort")}
      ${txt(g.x0 - 8, HEAD / 2, "Size", { anchor: "end" })}
      ${this.periods.map((p, col) => (thin && col % 2 ? nothing : txt(g.x0 + col * g.cellW + (g.cellW - GAP) / 2, HEAD / 2, String(p), { anchor: "middle" })))}
      ${this.rows.map((r, k) => {
        const glyph = r.mark ? (r.mark === "best" ? "▲" : "▼") : "";
        const room = g.labelW - (this.extremes ? 14 : 0) - 8;
        return svg`${glyph ? svg`<text class="ui-coh__mark" data-mark=${r.mark!} x="0" y=${rowY(k)} dy="0.35em">${glyph}</text>` : nothing}
          ${txt(this.extremes ? 14 : 0, rowY(k), truncate(r.label, room, AXIS_FONT, r.avg ? 600 : 400), { strong: r.avg || !!r.mark })}
          ${txt(g.x0 - 8, rowY(k), f.fmt(r.size), { anchor: "end", strong: r.avg })}`;
      })}
      <line class="tc-chart__grid" x1="0" x2=${W} y1=${g.top + g.rowH + g.sep / 2 - GAP / 2} y2=${g.top + g.rowH + g.sep / 2 - GAP / 2}></line>
      ${keyed(m.generation, this.drawCells(enabled && (m.waiting || m.animating), m.waiting))}
      ${q ? svg`<rect class="tc-chart__focus ui-coh__ring" x=${q.x - 1} y=${q.y - 1} width=${g.cellW - GAP + 2} height=${g.rowH - GAP + 2} rx="3"></rect>` : nothing}
    </g>`;
  }

  /** The grid as a table: a row per cohort (the average first), a column per period, with each cohort's size */
  private grid(): Grid {
    const f = this.frame;
    const name = cap(this.periodLabel || "period");
    const count = this.metric === "count";
    const at = new Map(this.cells.map((c) => [`${c.row}|${c.col}`, c]));
    return {
      caption: this.heading || this.kind,
      corner: "Cohort",
      columns: ["Size", ...this.periods.map((p) => `${name} ${p}`)],
      rows: this.rows.map((r, row) => {
        const cs = this.periods.map((_, col) => at.get(`${row}|${col}`));
        const mark = r.mark ? ` (${r.mark === "best" ? "strongest" : "weakest"}, ${this.points(r.delta!, f)})` : "";
        return {
          head: `${r.label}${mark}`,
          strong: r.avg,
          cells: [f.fmt(r.size), ...cs.map((c) => (c ? (count ? f.fmt(c.active) : f.pct(c.share * 100)) : ""))],
          raw: [r.size, ...cs.map((c) => (c ? (count ? Math.round(c.active * 1000) / 1000 : Math.round(c.share * 10000) / 10000) : null))],
        };
      }),
    };
  }

  protected override csvRows() {
    return gridCsv(this.grid());
  }

  protected override render() {
    const has = this.model.events.length > 0;
    return html`${super.render()}${has ? gridTable(this.grid(), this.view === "table") : nothing}`;
  }

  static override css =
    gridTableCss("coh") +
    /* css */ `
/* The ink the cells are shaded with, and the marks of the strongest and weakest cohorts – override any on the element */
[data-ui="coh"] {
  --tc-coh-ink: var(--tc-plot-accent);
  --tc-coh-best: var(--tc-text-primary);
  --tc-coh-worst: var(--tc-text-secondary);
}
.ui-coh__cell { transition: fill var(--tc-duration-slow) var(--tc-ease-standard); }
.ui-coh__value { font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); fill: var(--tc-text-primary); font-variant-numeric: tabular-nums; pointer-events: none; }
.ui-coh__value[data-dark] { fill: var(--tc-text-on-accent); }
.ui-coh__row[data-avg] .ui-coh__value { font-weight: var(--tc-font-weight-strong); }
.ui-coh__mark { font-size: var(--tc-font-size-2xs); pointer-events: none; }
.ui-coh__mark[data-mark="best"] { fill: var(--tc-coh-best); }
.ui-coh__mark[data-mark="worst"] { fill: var(--tc-coh-worst); }
.ui-coh__ring { pointer-events: none; }
/* Before the chart is on screen the rows wait unseen, then fade in from the top */
[data-wait] > .ui-coh__row { opacity: 0; }
.ui-coh__row[data-enter] { animation: ui-coh-in var(--tc-duration-slow) var(--tc-ease-out) both; animation-delay: var(--tc-coh-delay); }
@keyframes ui-coh-in { from { opacity: 0; } to { opacity: 1; } }
/* The legend: the bottom of the scale, the ramp, the top, and what ▲ ▼ mean */
.ui-coh__legend { display: inline-flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-coh__ramp { display: inline-flex; gap: var(--tc-space-0-5); }
.ui-coh__key { margin-left: var(--tc-space-2); }
@container (max-width: 420px) {
  .ui-coh__key { display: none; }
}
@media (forced-colors: active) {
  .ui-coh__cell, .ui-coh__ramp .tc-chart__swatch { forced-color-adjust: none; }
  .ui-coh__value { forced-color-adjust: none; }
  .ui-coh__ring { stroke: Highlight; }
}
`;
}

if (!customElements.get("tc-cohort-chart")) customElements.define("tc-cohort-chart", TcCohortChart);

declare global {
  interface HTMLElementTagNameMap {
    "tc-cohort-chart": TcCohortChart;
  }
}
