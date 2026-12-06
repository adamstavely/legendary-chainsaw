import { svg } from "lit";
import { property } from "lit/decorators.js";
import { PieBase, type DonutLegend, type PieLabelMode } from "./internal/chart/pie";
import type { Row } from "./internal/chart/types";

/*
 * <tc-pie-chart> – a few shares of a whole, as slices; with `inner-radius` a donut whose hole holds the total and whose
 * legend lists every slice and its share. Ported from ztd-charts' PieChart and DonutChart (MIT, © 2026 Junhan2). Each
 * slice takes the next chart ink (`color-mode="emphasis"` paints the largest, or `highlight`, and leaves the rest
 * quiet). A pie writes each share beside its slice outside the circle; a donut leaves that to its legend, which sits
 * beside it when there's room and under it when narrow, and its total counts up as the slices sweep round from twelve
 * o'clock when the chart comes on screen. The pointed-at slice lifts out.
 *   · one tab stop: arrows move slice to slice, each read with its value and share
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-pie-chart heading="Where reviews come from" .data=${[{ label: "Audit", value: 42 }, …]}></tc-pie-chart>
 *   <tc-pie-chart heading="Open findings" inner-radius="0.62" center-label="Findings" .data=${rows}></tc-pie-chart>
 */

/** A pie chart: Lucide (ISC, lucide.dev) */
const pieIcon = svg`<path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"></path><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>`;
/** A donut chart: Lucide (ISC, lucide.dev) */
const donutIcon = svg`<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="4"></circle><path d="M12 2v6"></path>`;

/** What a donut's middle shows: the total, the highlighted slice's value, a number of the page's, or nothing (null) */
export type DonutCenter = "total" | "highlight" | number | null;

/**
 * A few shares of a whole as slices – or, with `inner-radius`, a donut with the total in the middle and a legend –
 * each in its own ink or one emphasised, with a table view.
 * @tag tc-pie-chart
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a slice, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A slice was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcPieChart<T = Row> extends PieBase<T> {
  static override ui = "pie";

  /** The hole's share of the radius: 0 (the default) is a pie; 0.2 to 0.9 makes a donut – 0.62 is the usual one */
  @property({ type: Number, attribute: "inner-radius" }) accessor innerRadius = 0;
  /** What a donut's middle shows: "total" (the default), "highlight", a number, or null for nothing */
  @property({ attribute: false }) accessor centerValue: DonutCenter = "total";
  /** The words under a donut's middle number: "Findings" */
  @property({ attribute: "center-label" }) accessor centerLabel: string | undefined = undefined;
  /** Where a donut's legend goes: "auto" (beside when there's room, else under – the default), "right", "bottom" or "none" */
  @property() accessor legend: DonutLegend = "auto";
  /** What each slice's label says, outside the circle: "percent", "value", "label" or "none"; by default "percent" for a pie and "none" for a donut (its legend has the shares) */
  @property({ attribute: "label-mode" }) accessor labelMode: PieLabelMode | undefined = undefined;

  protected override get kind() {
    return this.inner() ? "Donut chart" : "Pie chart";
  }
  protected override get icon() {
    return this.inner() ? donutIcon : pieIcon;
  }
  protected override extraKeys() {
    return ["innerRadius", "centerValue", "centerLabel", "legend", "labelMode"];
  }
  protected override inner() {
    const r = this.innerRadius;
    return r > 0 ? Math.max(0.2, Math.min(0.9, r)) : 0;
  }
  protected override sliceLabels() {
    return this.labelMode ?? (this.inner() ? "none" : "percent");
  }
  protected override legendAt(w: number) {
    const l = this.legend;
    return l === "auto" ? (w >= 300 ? "right" : "bottom") : l;
  }
  protected override centerNumber(slices: { value: number; hi: boolean }[], total: number) {
    const v = this.centerValue;
    if (v === null) return null;
    if (typeof v === "number") return v;
    if (v === "highlight") return slices.find((s) => s.hi)?.value ?? total;
    return total;
  }
  protected override centerCaption() {
    return this.centerLabel;
  }

  static override css = "";
}

if (!customElements.get("tc-pie-chart")) customElements.define("tc-pie-chart", TcPieChart);

declare global {
  interface HTMLElementTagNameMap {
    "tc-pie-chart": TcPieChart;
  }
}
