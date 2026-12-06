import { svg } from "lit";
import { property } from "lit/decorators.js";
import { XYChart, type StreamOffset, type XYStack } from "./internal/chart/xy";
import type { Row } from "./internal/chart/types";

/*
 * <tc-line-chart> – how values change over time or along x, as lines or filled areas. Ported from ztd-charts'
 * LineChart, AreaChart and StreamGraph (MIT, © 2026 Junhan2). One line takes the accent and the rest stay quiet
 * (`highlight` picks which; `color-mode="categorical"` gives each its own ink), named at their ends when there are
 * several. `fill="under"` lays a soft glow under the emphasised line; `fill="area"` fills every series – several
 * stacked by default, in the chart inks in order – and `stack` piles them up ("stacked"), to 100% ("percent"), or as a
 * streamgraph round a moving centre ("stream": the largest series emphasised, the rest in shades of the quiet ink,
 * layers reordered inside-out, no y axis). The pointer reads the nearest x across every series; lines draw themselves
 * in and areas rise when the chart comes on screen, and they glide when the data changes.
 *   · one tab stop: arrows move along x, each step read with every series' value there
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-line-chart heading="Median latency" unit=" ms" .data=${[{ x: "2026-03", y: 182 }, …]}></tc-line-chart>
 *   <tc-line-chart heading="Storage by tier" fill="area" .data=${rows} x="month" .y=${["hot", "warm", "cold"]}></tc-line-chart>
 */

/** A line chart: Lucide (ISC, lucide.dev) */
const lineIcon = svg`<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="m19 9-5 5-4-4-3 3"></path>`;
/** An area chart: Lucide (ISC, lucide.dev) */
const areaIcon = svg`<path d="M3 3v16a2 2 0 0 0 2 2h16"></path><path d="M7 11.207a.5.5 0 0 1 .146-.353l2-2a.5.5 0 0 1 .708 0l3.292 3.292a.5.5 0 0 0 .708 0l4.292-4.292a.5.5 0 0 1 .854.353V16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"></path>`;
/** A streamgraph: Lucide's "waves" (ISC, lucide.dev) */
const streamIcon = svg`<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"></path>`;

/** What's filled: nothing ("none"), a soft glow under the emphasised line ("under"), or every series as an area ("area") */
export type LineFill = "none" | "under" | "area";
export type LineStack = XYStack;
export type { StreamOffset };

/**
 * Values over time or along x as lines or filled areas – overlapping, stacked, stacked to 100% or as a streamgraph –
 * one emphasised or each in its own ink, with names at their ends, reference lines, the nearest point read across
 * series, and a table view.
 * @tag tc-line-chart
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to an x, or off the chart ({ event }: ChartMarkHover)
 * @fires tc-mark-click - An x was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcLineChart<T = Row> extends XYChart<T> {
  static override ui = "lnc";

  /** Marks the points of lines: always, never, or "auto" – when there are 16 or fewer */
  @property({ attribute: false }) accessor dots: boolean | "auto" = "auto";
  /** "none" draws lines; "under" a soft fill under the emphasised line; "area" fills every series (several stack unless `stack="none"`) */
  @property() accessor fill: LineFill = "none";
  /** "none" overlaps the series, "stacked" piles them up, "percent" stacks them to 100%, "stream" makes a streamgraph round a moving centre; any stack fills them. By default stacked when `fill="area"` and there are several, else none */
  @property() accessor stack: LineStack | undefined = undefined;
  /** A streamgraph's centre (`stack="stream"`): "wiggle" keeps the layers from swaying; "silhouette" centres them on a straight line */
  @property() accessor offset: StreamOffset = "wiggle";
  /** Reorders a streamgraph's layers inside-out (early peaks in the middle); `reorder="false"` keeps the data's order */
  @property({ converter: { fromAttribute: (v: string | null) => v !== "false" } }) accessor reorder = true;

  protected override get kind() {
    const m = this.stackMode();
    return m === "stream" ? "Streamgraph" : this.isArea() ? "Area chart" : "Line chart";
  }
  protected override get icon() {
    const m = this.stackMode();
    return m === "stream" ? streamIcon : this.isArea() ? areaIcon : lineIcon;
  }
  protected override extraKeys() {
    return ["dots", "fill", "stack", "offset", "reorder"];
  }
  protected override isArea() {
    return this.fill === "area" || (this.stack !== undefined && this.stack !== "none");
  }
  protected override stackMode(): LineStack {
    if (this.stack) return this.stack;
    if (this.fill !== "area") return "none";
    const y = this.y;
    // Several series: a list of fields, or a series field
    return Array.isArray(y) ? (y.length > 1 ? "stacked" : "none") : this.series !== undefined ? "stacked" : "none";
  }
  /** Stacked areas and streams are amounts that add up; lines, overlapping or 100% stacks aren't */
  protected override addsUp() {
    const m = this.stackMode();
    return m === "stacked" || m === "stream";
  }
  /** Every series at every point, the whole data (not just a zoomed part) */
  protected override totalValue() {
    if (!this.addsUp()) return super.totalValue();
    const values = this.fullModel?.values.flat().filter((v) => Number.isFinite(v)) ?? [];
    return values.length ? values.reduce((s, v) => s + v, 0) : null;
  }
  protected override streamOffset() {
    return this.offset;
  }
  protected override streamReorder() {
    return this.reorder;
  }
  protected override showDots(count: number) {
    return this.dots === true || (this.dots === "auto" && count <= 16);
  }
  protected override underFill() {
    return this.fill === "under";
  }
  protected override tableHeader() {
    return "x";
  }

  static override css = "";
}

if (!customElements.get("tc-line-chart")) customElements.define("tc-line-chart", TcLineChart);

declare global {
  interface HTMLElementTagNameMap {
    "tc-line-chart": TcLineChart;
  }
}
