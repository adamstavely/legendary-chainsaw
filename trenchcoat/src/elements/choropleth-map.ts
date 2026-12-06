import { nothing, svg } from "lit";
import { property } from "lit/decorators.js";
import { numGetter, strGetter } from "./internal/chart/accessor";
import { txt } from "./internal/chart/axis";
import type { CsvCell } from "./internal/csv";
import { TcChartElement, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { plural } from "./internal/chart/i18n";
import type { Mark } from "./internal/chart/motion";
import { textWidth, truncate } from "./internal/chart/text";
import type { Accessor, Row, TooltipData } from "./internal/chart/types";
import { featureId, featureList, featureName, fitProjection, geoBounds, geoPath, neighbours, neighbourToward, projectedAspect, projectedCentroid, type GeoDirection, type GeoInput, type ProjectionName } from "./internal/geo";
import { makeSteps, mapIcon, ordinal, type Step, type StepMethod, type StepScale } from "./internal/map-kit";

/*
 * <tc-choropleth-map> – regions shaded in steps by their value. The page passes the regions as GeoJSON (`regions`)
 * and one row per region (`data`: { region, value }); values are cut into steps – equal ranges, equal counts, or the
 * page's own `thresholds` – and shaded from one ink (sequential) or two either side of a midpoint (diverging). A
 * stepped legend under the map says each step's range; regions with no value are hatched and the legend says "No
 * data". Beside the map (under it when narrow) a ranked list names the highest and lowest. Pointing at a region, or
 * moving to it with the arrows – which go to the neighbour that way – shows its name, value, step and rank; a click,
 * Enter or Space selects it (tc-region-select, cancelable).
 *
 *   <tc-choropleth-map heading="Broadband by district" unit="%" .regions=${geojson} .data=${rows}></tc-choropleth-map>
 */

/** Detail of tc-region-select: the region's id (null when cleared), its name and value */
export type ChoroplethRegionSelect = { selected: string | null; region: string | null; value: number | null };

type Item = { i: number };

const ROW = 20;
const LIST_W = 188;
const LEGEND_H = 46;
const SWATCH = 12;

let uidCount = 0;

/**
 * Regions shaded in steps by value, with a stepped legend, hatched no-data regions, a ranked list of the highest and
 * lowest, arrow keys that move between neighbouring regions, and a selected region.
 * @tag tc-choropleth-map
 * @fires tc-region-select - A region was selected or cleared ({ selected, region, value }: ChoroplethRegionSelect); cancelable – prevented, `selected` stays as it was
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a region, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A region was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcChoroplethMap<T = Row> extends TcChartElement<Item, T> {
  static override ui = "cho";

  /** The regions to draw: a GeoJSON FeatureCollection or a list of Features (Polygon or MultiPolygon) */
  @property({ attribute: false }) accessor regions: GeoInput | null = null;
  /** The field naming a row's region – its id or its name; by default "region" */
  @property({ attribute: false }) accessor region: Accessor<T, string> | undefined = undefined;
  /** The row's value field; by default "value" */
  @property({ attribute: false }) accessor value: Accessor<T, number> | undefined = undefined;
  /** The feature property holding a region's id; without it, the feature's own `id` */
  @property({ attribute: "id-field" }) accessor idField = "id";
  /** The feature property holding a region's name */
  @property({ attribute: "name-field" }) accessor nameField = "name";
  /** How longitude and latitude become the plane: "mercator" or "equirectangular" */
  @property() accessor projection: ProjectionName = "mercator";
  /** How values are cut into steps when `thresholds` isn't set: "quantize" (equal ranges) or "quantile" (equal counts) */
  @property() accessor method: StepMethod = "quantize";
  /** How many steps, 2 to 9, when `thresholds` isn't set */
  @property({ type: Number }) accessor steps = 5;
  /** The page's own breaks between steps, low to high: [10, 20, 40] makes four steps */
  @property({ attribute: false }) accessor thresholds: readonly number[] | null = null;
  /** "sequential": one ink, deeper for more. "diverging": two inks either side of `midpoint` */
  @property() accessor scale: StepScale = "sequential";
  /** The value a diverging scale turns at */
  @property({ type: Number }) accessor midpoint = 0;
  /** How many regions the ranked list names at each end; 0 hides it */
  @property({ type: Number }) accessor ranked = 3;
  /** The selected region's id. Changed by a click, Enter or Space unless a tc-region-select listener calls preventDefault() */
  @property() accessor selected: string | null = null;

  protected override readonly kind = "Choropleth map";
  protected override readonly icon = mapIcon;
  protected override defaultDuration = 700;
  protected override modelKeys = ["regions", "region", "value", "idField", "nameField", "projection", "method", "steps", "thresholds", "scale", "midpoint", "ranked"];

  private uidHatch = `tc-cho-${++uidCount}`;
  private paths: string[] = [];
  private centres: ([number, number] | null)[] = [];
  private adjacency: Set<number>[] = [];
  private ids: string[] = [];
  private names: string[] = [];
  private values: (number | null)[] = [];
  private stepOf: (number | null)[] = [];
  private stepList: Step[] = [];
  private order: number[] = [];
  private g = { mapW: 0, mapH: 0, wide: false, listX: 0, listY: 0, n: 0 };

  private wideAt(w: number) {
    return this.ranked > 0 && w >= 560;
  }
  private listRows() {
    return this.ranked > 0 ? Math.max(1, Math.round(this.ranked)) : 0;
  }

  protected override defaultHeight(w: number) {
    const aspect = projectedAspect(this.projection, geoBounds(featureList(this.regions)));
    const n = this.listRows();
    if (this.wideAt(w)) return Math.max(Math.min(520, Math.max(220, (w - LIST_W - 16) * aspect)) + LEGEND_H, (2 * n + 2) * ROW + 16);
    return Math.min(440, Math.max(180, w * aspect)) + LEGEND_H + (n ? (n + 1) * ROW + 12 : 0);
  }

  protected override tableHeader() {
    return "Region";
  }
  protected override seriesHeader() {
    return "Step";
  }
  /** Region, value, step – the value raw */
  protected override csvRows(): CsvCell[][] {
    return [["Region", "Value", "Step"], ...this.model.events.map((e) => [e.label, e.value, e.series ?? ""] as CsvCell[])];
  }

  protected override buildModel(f: ChartFrame): ChartModel<Item, T> {
    const { width: W, height: H } = f;
    const feats = featureList(this.regions);
    const n = this.listRows();
    const wide = this.wideAt(W);
    const mapW = wide ? W - LIST_W - 16 : W;
    const mapH = Math.max(60, H - LEGEND_H - (wide || !n ? 0 : (n + 1) * ROW + 12));
    const project = fitProjection(this.projection, geoBounds(feats), mapW, mapH, 6);
    this.ids = feats.map((ft, i) => featureId(ft, i, this.idField));
    this.names = feats.map((ft, i) => featureName(ft, i, this.nameField, this.idField));
    this.paths = feats.map((ft) => geoPath(ft.geometry, project));
    this.centres = feats.map((ft) => projectedCentroid(ft.geometry, project));
    this.adjacency = neighbours(feats);

    // Rows meet regions by id, else by name, case aside
    const gr = strGetter(this.region, "region");
    const gv = numGetter(this.value, "value");
    const byKey = new Map<string, { v: number; d: T }>();
    this.data.forEach((d, i) => {
      const v = gv(d, i);
      if (Number.isFinite(v)) byKey.set(gr(d, i).trim().toLowerCase(), { v, d });
    });
    const hit = feats.map((_, i) => byKey.get(this.ids[i].toLowerCase()) ?? byKey.get(this.names[i].toLowerCase()) ?? null);
    this.values = hit.map((x) => (x ? x.v : null));
    const known = this.values.filter((v): v is number => v !== null);
    const s = makeSteps(known, {
      method: this.method,
      scale: this.scale,
      count: this.steps,
      thresholds: this.thresholds,
      midpoint: this.midpoint,
      fmt: f.fv,
      high: "var(--tc-cho-high)",
      low: "var(--tc-cho-low)",
      base: "var(--tc-cho-base)",
    });
    this.stepList = s.steps;
    this.stepOf = this.values.map((v) => (v === null ? null : s.of(v)));
    this.order = this.values
      .map((v, i) => [v, i] as const)
      .filter((x): x is readonly [number, number] => x[0] !== null)
      .sort((a, b) => b[0] - a[0] || a[1] - b[1])
      .map((x) => x[1]);
    this.g = { mapW, mapH, wide, listX: wide ? mapW + 16 : 0, listY: wide ? 2 : mapH + LEGEND_H + 8, n };

    const marks: Mark<Item>[] = feats.map((_, i) => ({ key: this.ids[i], to: [1], from: [0], enter: [0], delay: ((this.centres[i]?.[0] ?? 0) / Math.max(1, mapW)) * 360, data: { i } }));
    const events = feats.map((_, i) => {
      const v = this.values[i];
      const k = this.stepOf[i];
      return { datum: hit[i]?.d ?? null, index: i, key: this.ids[i], label: this.names[i], value: v, series: k === null ? "No data" : this.stepList[k].label, formatted: v === null ? "No data" : f.fv(v) };
    });
    const list = (idx: number[]) => idx.map((i) => `${this.names[i]} ${f.fv(this.values[i]!)}`).join(", ");
    const top = this.order.slice(0, 3);
    const bottom = this.order.slice(-3).reverse();
    const summary =
      `${plural(feats.length, "region")}, ${known.length} with data, in ${plural(this.stepList.length, "step")}.` +
      (known.length ? ` Highest: ${list(top)}. Lowest: ${list(bottom)}.` : "");
    return { marks, events, summary };
  }

  /** The keyboard's region read as name, value and step: "Northmoor: 42% (37.6%–51.2%), 1 of 12" */
  protected override announcement() {
    const e = this.via === "keyboard" && this.active !== null ? this.model.events[this.active] : null;
    if (!e) return null;
    const step = e.value === null ? "" : ` (${e.series})`;
    return `${e.label}: ${e.formatted}${step}, ${e.index + 1} of ${this.model.events.length}`;
  }

  protected override keyFirst(e: KeyboardEvent) {
    const dir = ({ ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" } as Record<string, GeoDirection>)[e.key];
    if (!dir || this.active === null) return false;
    const next = neighbourToward(this.active, dir, this.centres, this.adjacency);
    if (next !== null) this.setActive(next, "keyboard");
    return true;
  }

  /** A click, Enter or Space selects the region – again clears it */
  protected override clickMark(i: number) {
    super.clickMark(i);
    const id = this.ids[i];
    if (id === undefined) return;
    const next = this.selected === id ? null : id;
    const detail: ChoroplethRegionSelect = { selected: next, region: next === null ? null : this.names[i], value: next === null ? null : this.values[i] };
    if (!this.emit<ChoroplethRegionSelect>("tc-region-select", detail, { cancelable: true })) return;
    this.selected = next;
  }

  protected override tip(i: number, f: ChartFrame): TooltipData | null {
    const c = this.centres[i];
    if (!c) return null;
    const v = this.values[i];
    const k = this.stepOf[i];
    if (v === null || k === null) return { x: c[0], y: c[1], title: this.names[i], rows: [{ label: "Value", value: "No data" }] };
    const rank = this.order.indexOf(i) + 1;
    return {
      x: c[0],
      y: c[1],
      title: this.names[i],
      rows: [
        { label: "Value", value: f.fv(v), color: this.stepList[k].color },
        { label: "Step", value: `${this.stepList[k].label} (${k + 1} of ${this.stepList.length})`, strong: false },
        { label: "Rank", value: `${ordinal(rank)} of ${this.order.length}`, strong: false },
      ],
    };
  }

  private fillOf(i: number) {
    const k = this.stepOf[i];
    return k === null ? `url(#${this.uidHatch})` : this.stepList[k].color;
  }

  /** The stepped legend: a swatch and range per step, then No data when a region has none */
  private legend() {
    const { mapW, mapH } = this.g;
    const items = this.stepList.map((s) => ({ fill: s.color, label: s.label }));
    if (this.stepOf.some((k) => k === null)) items.push({ fill: `url(#${this.uidHatch})`, label: "No data" });
    let x = 0;
    let y = mapH + 12;
    return items.map((it) => {
      const w = SWATCH + 6 + textWidth(it.label, 11) + 14;
      if (x > 0 && x + w > mapW) {
        x = 0;
        y += ROW;
      }
      const at = x;
      x += w;
      return svg`<g class="ui-cho__key"><rect class="ui-cho__swatch" x=${at} y=${y} width=${SWATCH} height=${SWATCH} rx="2" style=${`fill: ${it.fill}`}></rect>${txt(at + SWATCH + 6, y + SWATCH / 2, it.label)}</g>`;
    });
  }

  /** The ranked list: the highest and the lowest, each row a swatch, name and value */
  private rankedList(f: ChartFrame) {
    const { n, wide, listX, listY } = this.g;
    if (!n || !this.order.length) return nothing;
    const colW = wide ? LIST_W : (f.width - 16) / 2;
    const top = this.order.slice(0, n);
    const bottom = this.order.slice(-n).reverse().filter((i) => !top.includes(i) || this.order.length <= n);
    const block = (title: string, idx: number[], x: number, y: number, rankFrom: (j: number) => number) => svg`
      ${txt(x, y + ROW / 2, title, { strong: true })}
      ${idx.map((i, j) => {
        const ry = y + ROW * (j + 1);
        const h = this.hover(i);
        const v = this.values[i]!;
        const val = f.fv(v);
        const room = colW - 36 - textWidth(val, 11) - 8;
        return svg`<g class="ui-cho__row" ?data-active=${this.active === i} @pointerenter=${h.enter} @click=${h.click}>
          <rect class="ui-cho__row-bg" x=${x - 4} y=${ry + 1} width=${colW} height=${ROW - 2} rx="4"></rect>
          ${txt(x, ry + ROW / 2, String(rankFrom(j)))}
          <rect class="ui-cho__swatch" x=${x + 16} y=${ry + ROW / 2 - 5} width="10" height="10" rx="2" style=${`fill: ${this.fillOf(i)}`}></rect>
          ${txt(x + 32, ry + ROW / 2, truncate(this.names[i], Math.max(30, room), 11, 500), { cls: "value", strong: this.selected === this.ids[i] })}
          ${txt(x + colW - 10, ry + ROW / 2, val, { anchor: "end" })}
        </g>`;
      })}`;
    const total = this.order.length;
    if (wide) return svg`${block("Highest", top, listX + 4, listY, (j) => j + 1)}${block("Lowest", bottom, listX + 4, listY + ROW * (n + 1) + 8, (j) => total - j)}`;
    return svg`${block("Highest", top, 4, listY, (j) => j + 1)}${block("Lowest", bottom, colW + 20, listY, (j) => total - j)}`;
  }

  protected override draw(f: ChartFrame) {
    const m = this.motion;
    const act = this.active;
    const sel = this.ids.indexOf(this.selected ?? "\u0000");
    const regions = m.items.map((it) => {
      const i = it.data.i;
      if (it.exiting || this.paths[i] === undefined) return nothing;
      const h = this.hover(i);
      return svg`<path class="tc-chart__mark ui-cho__region" ?data-none=${this.stepOf[i] === null} d=${this.paths[i]} style=${`fill: ${this.fillOf(i)}`}
        opacity=${it.v[0] >= 0.999 ? nothing : Math.max(0, it.v[0]).toFixed(3)} @pointerenter=${h.enter} @click=${h.click}></path>`;
    });
    const kb = this.via === "keyboard";
    return svg`<defs>
        <pattern id=${this.uidHatch} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
          <rect class="ui-cho__hatch-bg" width="6" height="6"></rect><line class="ui-cho__hatch" x1="0" y1="0" x2="0" y2="6"></line>
        </pattern>
      </defs>
      <g>${regions}</g>
      ${sel >= 0 ? svg`<path class="ui-cho__selected" d=${this.paths[sel]}></path>` : nothing}
      ${act !== null && this.paths[act] ? svg`<path class=${kb ? "tc-chart__focus ui-cho__outline" : "ui-cho__outline"} d=${this.paths[act]}></path>` : nothing}
      <g>${this.legend()}</g>
      <g>${this.rankedList(f)}</g>`;
  }

  static override css = /* css */ `
[data-ui="cho"] { --tc-cho-high: var(--tc-plot-accent); --tc-cho-low: var(--tc-chart-3); --tc-cho-base: var(--tc-plot-bg); }
/* Regions: their step's shade, a hairline of the card between them; no data is hatched */
.ui-cho__region { stroke: color-mix(in oklab, var(--tc-text-muted) 40%, var(--tc-plot-bg)); stroke-width: 0.75; stroke-linejoin: round; cursor: pointer; transition: fill var(--tc-duration-moderate) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-cho__hatch-bg { fill: var(--tc-plot-bg); }
.ui-cho__hatch { stroke: var(--tc-plot-rest); stroke-width: 1.5; }
/* The pointer's region is outlined; the selected one more firmly */
.ui-cho__outline { fill: none; stroke: var(--tc-plot-focus); stroke-width: 1.5; stroke-linejoin: round; pointer-events: none; }
.ui-cho__selected { fill: none; stroke: var(--tc-plot-focus); stroke-width: 3; stroke-linejoin: round; pointer-events: none; }
.ui-cho__swatch { stroke: color-mix(in oklab, var(--tc-text-muted) 40%, var(--tc-plot-bg)); stroke-width: 0.75; }
.ui-cho__row { cursor: pointer; }
.ui-cho__row-bg { fill: transparent; }
.ui-cho__row[data-active] .ui-cho__row-bg { fill: var(--tc-fill-default); }
@media (prefers-reduced-motion: reduce) { .ui-cho__region { transition: none; } }
@media (forced-colors: active) {
  .ui-cho__region, .ui-cho__swatch, .ui-cho__hatch-bg, .ui-cho__hatch { forced-color-adjust: none; }
  .ui-cho__selected, .ui-cho__outline { stroke: Highlight; }
  .ui-cho__row[data-active] .ui-cho__row-bg { fill: Highlight; }
}
`;
}

if (!customElements.get("tc-choropleth-map")) customElements.define("tc-choropleth-map", TcChoroplethMap);

declare global {
  interface HTMLElementTagNameMap {
    "tc-choropleth-map": TcChoroplethMap;
  }
}
