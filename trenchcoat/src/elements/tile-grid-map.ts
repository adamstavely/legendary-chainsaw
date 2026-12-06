import { html, nothing, svg } from "lit";
import { property } from "lit/decorators.js";
import { numGetter, strGetter } from "./internal/chart/accessor";
import { TcChartElement, type ActiveVia, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { roundRectPath } from "./internal/chart/geometry";
import { textWidth } from "./internal/chart/text";
import type { Accessor, Row, TooltipData } from "./internal/chart/types";
import { tileCentre, tileLayouts, tileToward, type TileGridCell, type TileGridLayoutName } from "./internal/tile-layouts";

/*
 * <tc-tile-grid-map> – a value per region on a map where every region is the same size: one square (or hex) tile each,
 * laid out on a grid that roughly keeps the regions' places, so small regions count as much as large ones. Tiles are
 * shaded on a stepped scale explained by the legend; a region with no data is hatched. Each tile shows its short code,
 * and its value when there's room. `layout="us-states"` is built in (the 50 states and DC); any other map is a list
 * of { id, label, row, col }. Clicking a tile, or Enter on it, selects it (tc-region-select).
 *   · one tab stop: the arrow keys move to the tile in that direction, each read with its full name and value
 * Clean: one white card, the header its first row.
 *
 *   <tc-tile-grid-map heading="Partner labs" layout="us-states" .data=${[{ region: "CA", value: 42 }, …]}></tc-tile-grid-map>
 */

/** A grid of squares, a few missing: Lucide-style (24 × 24, 2px strokes) */
const tileIcon = svg`<rect x="3" y="3" width="5" height="5" rx="1"></rect><rect x="10" y="3" width="5" height="5" rx="1"></rect><rect x="10" y="10" width="5" height="5" rx="1"></rect><rect x="17" y="10" width="4" height="5" rx="1"></rect><rect x="3" y="10" width="5" height="5" rx="1"></rect><rect x="10" y="17" width="5" height="4" rx="1"></rect>`;

export type TileGridShape = "square" | "hex";
export type { TileGridCell, TileGridLayoutName };
/** The detail of tc-region-select: the region's id, or null when the selection was cleared */
export type TileGridMapSelect = { selected: string | null; label: string | null; value: number | null };

/** The words a tile grid map adds to the shared ones */
export type TileGridMapLabels = {
  /** A region with no value, on its tooltip, the table and the legend */
  noData: string;
  /** The table's first column */
  region: string;
  /** "{label}, selected" – read after a region is picked */
  selected: string;
  /** Read when the selection is cleared */
  cleared: string;
};
export const defaultTileGridMapLabels: TileGridMapLabels = { noData: "No data", region: "Region", selected: "{label}, selected", cleared: "Selection cleared" };

type Tile<T> = { i: number; cell: TileGridCell; d: T | null; value: number | null; mix: number; x: number; y: number };

let uid = 0;
const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

/**
 * A value per region as equal-size tiles that keep the map's rough shape, shaded on a stepped scale with a legend,
 * with a table view.
 * @tag tc-tile-grid-map
 * @fires tc-region-select - A tile was clicked or picked with Enter or Space ({ selected, label, value }: TileGridMapSelect); cancelable – prevented, `selected` stays as it was
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a tile, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A tile was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcTileGridMap<T = Row> extends TcChartElement<Tile<T>, T> {
  static override ui = "tgm";

  /** The region field, matched to a tile's id or full name; by default "region" */
  @property({ attribute: false }) accessor region: Accessor<T, string> | undefined = undefined;
  /** The value field; by default "value" */
  @property({ attribute: false }) accessor value: Accessor<T, number> | undefined = undefined;
  /** The tiles: "us-states" (the 50 states and DC), or your own list of { id, label, row, col } */
  @property({ attribute: false }) accessor layout: TileGridLayoutName | readonly TileGridCell[] = "us-states";
  /** Square tiles, or hexes with every other row shifted half a tile */
  @property() accessor shape: TileGridShape = "square";
  /** How many shades the legend bins the values into */
  @property({ type: Number }) accessor steps = 5;
  /** The selected region's id, or null. Changed by a click or Enter unless a tc-region-select listener calls preventDefault() */
  @property() accessor selected: string | null = null;
  /** The map's own words, merged over defaultTileGridMapLabels */
  @property({ attribute: false }) accessor mapLabels: Partial<TileGridMapLabels> = {};

  protected override readonly kind = "Tile grid map";
  protected override readonly icon = tileIcon;
  protected override defaultDuration = 700;
  protected override modelKeys = ["region", "value", "layout", "shape", "steps", "mapLabels"];

  private tiles: Tile<T>[] = [];
  private pattern = `tc-tgm-hatch-${++uid}`;
  private scale = { lo: 0, hi: 1, n: 5, missing: 0 };
  private geo = { s: 0, gap: 1 };
  private said = "";

  private get mapWords(): TileGridMapLabels {
    return { ...defaultTileGridMapLabels, ...this.mapLabels };
  }
  private get cells(): readonly TileGridCell[] {
    return typeof this.layout === "string" ? (tileLayouts[this.layout] ?? []) : (this.layout ?? []);
  }
  /** The layout's extent in tile widths */
  private span() {
    const hex = this.shape === "hex";
    const cells = this.cells;
    const cols = Math.max(1, ...cells.map((c) => c.col + 1)) + (hex && cells.some((c) => c.row % 2) ? 0.5 : 0);
    const rows = Math.max(1, ...cells.map((c) => c.row + 1));
    return { cols, rows: hex ? (rows - 1) * 0.866 + 1.155 : rows };
  }

  protected override defaultHeight(w: number) {
    const { cols, rows } = this.span();
    return Math.max(160, Math.min(560, (w * rows) / cols));
  }
  protected override tableHeader() {
    return this.mapWords.region;
  }

  /** A value's share of ink on the stepped scale, 14–94% */
  private mixOf(v: number) {
    const { lo, hi, n } = this.scale;
    const idx = Math.min(n - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * n)));
    return n === 1 ? 88 : Math.round(14 + (idx / (n - 1)) * 80);
  }

  protected override buildModel(f: ChartFrame): ChartModel<Tile<T>, T> {
    const { width: W, height: H } = f;
    const hex = this.shape === "hex";
    const gr = strGetter(this.region, "region");
    const gv = numGetter(this.value, "value");
    const byKey = new Map<string, { d: T; v: number }>();
    this.data.forEach((d, i) => byKey.set(gr(d, i).trim().toLowerCase(), { d, v: gv(d, i) }));
    const cells = [...this.cells].sort((a, b) => a.row - b.row || a.col - b.col);
    const found = cells.map((c) => byKey.get(c.id.toLowerCase()) ?? byKey.get(c.label.toLowerCase()) ?? null);
    const vals = found.flatMap((r) => (r && Number.isFinite(r.v) ? [r.v] : []));
    const lo = vals.length ? Math.min(...vals) : 0;
    const hi = vals.length ? Math.max(...vals) : 1;
    this.scale = { lo, hi: hi > lo ? hi : lo + 1, n: Math.max(1, Math.round(this.steps) || 5), missing: cells.length - vals.length };

    const { cols, rows } = this.span();
    const u = Math.min(W / cols, H / rows);
    const ox = (W - cols * u) / 2;
    const oy = (H - rows * u) / 2;
    const gap = Math.max(1, Math.min(4, u * 0.06));
    this.geo = { s: u - gap, gap };
    const tiles: Tile<T>[] = cells.map((cell, i) => {
      const r = found[i];
      const value = r && Number.isFinite(r.v) ? r.v : null;
      const c = tileCentre(cell, hex);
      return { i, cell, d: r?.d ?? null, value, mix: value === null ? 0 : this.mixOf(value), x: ox + c.x * u, y: oy + c.y * u };
    });
    this.tiles = tiles;

    const marks = tiles.map((t) => ({ key: `t:${t.cell.id}`, to: [t.mix], from: [t.mix], enter: [0], delay: (t.cell.row + t.cell.col) * 22, data: t }));
    const none = this.mapWords.noData;
    const events = tiles.map((t) => ({ datum: t.d, index: t.i, key: t.cell.id, label: t.cell.label, value: t.value, formatted: t.value === null ? none : f.fv(t.value) }));
    const known = tiles.filter((t) => t.value !== null).sort((a, b) => b.value! - a.value!);
    const top = known[0];
    const low = known.at(-1);
    const summary = top && low
      ? `${tiles.length} regions. Highest ${top.cell.label} ${f.fv(top.value!)}, lowest ${low.cell.label} ${f.fv(low.value!)}${this.scale.missing ? `; ${this.scale.missing} with no data` : ""}.`
      : `${tiles.length} regions, none with data.`;
    return { marks, events, summary };
  }

  protected override tip(i: number, f: ChartFrame): TooltipData | null {
    const t = this.tiles[i];
    if (!t) return null;
    return {
      x: t.x,
      y: t.y - this.geo.s / 2,
      title: t.cell.label,
      rows: [{ label: this.words.value, value: t.value === null ? this.mapWords.noData : f.fv(t.value), color: t.value === null ? undefined : `color-mix(in oklab, var(--tc-tgm-ink) ${t.mix}%, var(--tc-tgm-track))` }],
    };
  }

  /** Arrows move to the tile that way; nothing that way, they stay */
  protected override keyFirst(e: KeyboardEvent) {
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!dir || this.active === null || !this.tiles[this.active]) return false;
    const next = tileToward(this.tiles.map((t) => t.cell), this.active, dir[0], dir[1], this.shape === "hex");
    if (next >= 0) this.setActive(next, "keyboard");
    return true;
  }

  protected override clickMark(i: number) {
    super.clickMark(i);
    const t = this.tiles[i];
    if (!t) return;
    const next = this.selected === t.cell.id ? null : t.cell.id;
    const hit = next === null ? null : t;
    if (!this.emit<TileGridMapSelect>("tc-region-select", { selected: next, label: hit?.cell.label ?? null, value: hit?.value ?? null }, { cancelable: true })) return;
    this.selected = next;
    this.said = next === null ? this.mapWords.cleared : fill(this.mapWords.selected, { label: t.cell.label });
  }
  protected override announcement() {
    return this.said || null;
  }
  protected override setActive(i: number | null, via?: ActiveVia) {
    if (i !== this.active) this.said = "";
    super.setActive(i, via);
  }

  private shapePath(x: number, y: number, s: number) {
    if (this.shape !== "hex") return roundRectPath(x - s / 2, y - s / 2, s, s, Math.min(4, s * 0.12));
    const r = s / Math.sqrt(3);
    const h = s / 2;
    return `M${x},${y - r}L${x + h},${y - r / 2}L${x + h},${y + r / 2}L${x},${y + r}L${x - h},${y + r / 2}L${x - h},${y - r / 2}Z`;
  }

  protected override draw(f: ChartFrame) {
    const { s } = this.geo;
    const showValue = s >= 40;
    return svg`<defs><pattern id=${this.pattern} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="ui-tgm__hatch-bg" width="5" height="5"></rect><line class="ui-tgm__hatch" x1="0" y1="0" x2="0" y2="5"></line></pattern></defs>
      ${this.motion.items.map((it) => {
        const t = it.data;
        const mix = Math.max(0, Math.min(100, it.v[0]));
        const none = t.value === null;
        const dark = !none && t.mix >= 55;
        const h = this.hover(t.i);
        const focus = this.active === t.i && this.via === "keyboard";
        const val = !none && showValue ? f.fmt(t.value!) : "";
        const fits = val && textWidth(val, 10, 500) <= s - 6;
        return svg`<g class="tc-chart__mark" opacity=${it.exiting ? 0.3 : this.dim(t.i)} @pointerenter=${h.enter} @click=${h.click}>
          <path class="ui-tgm__tile" d=${this.shapePath(t.x, t.y, s)} ?data-none=${none} ?data-selected=${this.selected === t.cell.id}
            style=${none ? `fill: url(#${this.pattern})` : `--m: ${mix.toFixed(1)}%`}></path>
          ${focus ? svg`<path class="tc-chart__focus" d=${this.shapePath(t.x, t.y, s + 6)}></path>` : nothing}
          ${s >= 16 ? svg`<text class="ui-tgm__code" ?data-dark=${dark} x=${t.x} y=${fits ? t.y - 6 : t.y} dy="0.35em">${t.cell.id}</text>` : nothing}
          ${fits ? svg`<text class="ui-tgm__value" ?data-dark=${dark} x=${t.x} y=${t.y + 8} dy="0.35em">${val}</text>` : nothing}
        </g>`;
      })}`;
  }

  protected override headerLegend() {
    if (!this.tiles.length) return nothing;
    const { lo, hi, n, missing } = this.scale;
    const f = this.frame;
    const shades = Array.from({ length: n }, (_, k) => (n === 1 ? 88 : Math.round(14 + (k / (n - 1)) * 80)));
    return html`<span class="ui-tgm__legend">
      <span class="ui-tgm__key">
        <span>${f.fv(lo)}</span>
        <span class="ui-tgm__swatches" aria-hidden="true">${shades.map((m) => html`<span class="ui-tgm__swatch" style=${`--m: ${m}%`}></span>`)}</span>
        <span>${f.fv(hi)}</span>
      </span>
      ${missing ? html`<span class="ui-tgm__key"><span class="ui-tgm__swatch" data-none aria-hidden="true"></span>${this.mapWords.noData}</span>` : nothing}
    </span>`;
  }

  static override css = /* css */ `
[data-ui="tgm"] {
  --tc-tgm-ink: var(--tc-chart-1);
  --tc-tgm-track: var(--tc-fill-default);
}
.ui-tgm__tile { fill: color-mix(in oklab, var(--tc-tgm-ink) var(--m), var(--tc-tgm-track)); stroke: none; cursor: pointer; transition: opacity var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-tgm__tile[data-none] { stroke: var(--tc-border-default); stroke-width: 1; }
.ui-tgm__tile[data-selected] { stroke: var(--tc-text-primary); stroke-width: 2.5; }
.ui-tgm__hatch-bg { fill: var(--tc-plot-bg); }
.ui-tgm__hatch { stroke: var(--tc-border-strong); stroke-width: 1.2; }
.ui-tgm__code, .ui-tgm__value { fill: var(--tc-text-primary); text-anchor: middle; pointer-events: none; font-variant-numeric: tabular-nums; }
.ui-tgm__code { font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); }
.ui-tgm__value { font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-medium); }
.ui-tgm__code[data-dark], .ui-tgm__value[data-dark] { fill: var(--tc-text-on-accent); }
.ui-tgm__legend, .ui-tgm__key { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-tgm__legend { gap: var(--tc-space-3); margin-right: var(--tc-space-2); }
.ui-tgm__swatches { display: inline-flex; gap: var(--tc-space-0-5); }
.ui-tgm__swatch { display: inline-block; width: 12px; height: 10px; border-radius: var(--tc-radius-2xs); background: color-mix(in oklab, var(--tc-tgm-ink) var(--m), var(--tc-tgm-track)); }
.ui-tgm__swatch[data-none] { background: repeating-linear-gradient(135deg, var(--tc-border-strong) 0 1px, transparent 1px 5px); box-shadow: inset 0 0 0 1px var(--tc-border-default); }
@container (max-width: 420px) {
  .ui-tgm__legend { flex-wrap: wrap; gap: var(--tc-space-1-5); }
}
@media (forced-colors: active) {
  .ui-tgm__tile, .ui-tgm__swatch { forced-color-adjust: none; }
  .ui-tgm__tile[data-selected] { stroke: Highlight; }
}
`;
}

if (!customElements.get("tc-tile-grid-map")) customElements.define("tc-tile-grid-map", TcTileGridMap);

declare global {
  interface HTMLElementTagNameMap {
    "tc-tile-grid-map": TcTileGridMap;
  }
}
