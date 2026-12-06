import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { getter, numGetter, strGetter, uniq } from "./internal/chart/accessor";
import { txt } from "./internal/chart/axis";
import { categoricalInk, TcChartElement, type ActiveVia, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { plural } from "./internal/chart/i18n";
import type { Mark } from "./internal/chart/motion";
import { scaleSqrt } from "./internal/chart/scale";
import type { Accessor, Row, TooltipData } from "./internal/chart/types";
import type { CsvCell } from "./internal/csv";
import { featureId, featureList, featureName, fitProjection, geoBounds, geoPath, projectedAspect, projectedCentroid, type GeoInput, type GeoPosition, type ProjectionName } from "./internal/geo";
import { clampView, closeIcon, formatLatLon, HOME_VIEW, mapIcon, minusIcon, plusIcon, resetIcon, SHAPES, symbolPath, zoomAbout, type MapView, type SymbolShape } from "./internal/map-kit";
import { symbolMapCss } from "./internal/symbol-map-css";

/*
 * <tc-symbol-map> – the map layer view: one symbol per row at its longitude and latitude (or at a region's centre),
 * sized by value on a square-root scale so area reads as amount, with a size legend under the map. A `category` field
 * gives each kind its own shape and colour, named in the header's legend. Pass `regions` (GeoJSON) for a basemap.
 * Symbols that overlap gather into a count bubble until zoomed in far enough to part; a bubble's click zooms in on it.
 * Zoom with the +, − and reset buttons, the + and − keys, Ctrl or ⌘ with the wheel, or drag to pan; Shift with the
 * arrows pans too. Selecting a symbol (click, Enter or Space) opens a detail card and fires tc-point-select.
 *
 *   <tc-symbol-map heading="Towns" .regions=${geojson} .data=${[{ name: "Kestrel", lon: -37.4, lat: 45.75, value: 23 }]}></tc-symbol-map>
 */

/** Detail of tc-point-select: the symbol's key (its name; null when cleared) and its row */
export type SymbolMapPointSelect<T = Row> = { selected: string | null; point: T | null };

type Item = { i: number };
type Pt = { key: string; name: string; lon: number; lat: number; value: number; cat: string; bx: number; by: number; r: number; d: T0 };
type T0 = unknown;
type Cluster = { members: number[]; x: number; y: number; r: number };

const MAX_ZOOM_STEP = 1.6;

let uidCount = 0;

/**
 * Symbols sized by value at places on a map, with shapes and colours by category, a size legend, clusters that part
 * as you zoom, zoom and pan, and a detail card for the selected symbol.
 * @tag tc-symbol-map
 * @fires tc-point-select - A symbol was selected or its card closed ({ selected, point }: SymbolMapPointSelect); cancelable – prevented, `selected` stays as it was
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a symbol, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A symbol was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcSymbolMap<T = Row> extends TcChartElement<Item, T> {
  static override ui = "smap";

  /** A basemap under the symbols: a GeoJSON FeatureCollection or a list of Features */
  @property({ attribute: false }) accessor regions: GeoInput | null = null;
  /** The symbol's name field – also its key for `selected`; by default "name" */
  @property({ attribute: false }) accessor name: Accessor<T, string> | undefined = undefined;
  /** The latitude field; by default "lat" */
  @property({ attribute: false }) accessor lat: Accessor<T, number> | undefined = undefined;
  /** The longitude field; by default "lon" */
  @property({ attribute: false }) accessor lon: Accessor<T, number> | undefined = undefined;
  /** The value field, which sizes the symbol; by default "value" */
  @property({ attribute: false }) accessor value: Accessor<T, number> | undefined = undefined;
  /** The category field, which picks shape and colour; by default "category" (none: every symbol a circle) */
  @property({ attribute: false }) accessor category: Accessor<T, string> | undefined = undefined;
  /** The field naming a region whose centre places a row without lat and lon; by default "region" */
  @property({ attribute: false }) accessor region: Accessor<T, string> | undefined = undefined;
  /** The feature property holding a region's id; without it, the feature's own `id` */
  @property({ attribute: "id-field" }) accessor idField = "id";
  /** The feature property holding a region's name */
  @property({ attribute: "name-field" }) accessor nameField = "name";
  /** How longitude and latitude become the plane: "mercator" or "equirectangular" */
  @property() accessor projection: ProjectionName = "mercator";
  /** The largest symbol's radius, in px */
  @property({ type: Number, attribute: "max-radius" }) accessor maxRadius = 20;
  /** The smallest symbol's radius, in px, so small values stay visible */
  @property({ type: Number, attribute: "min-radius" }) accessor minRadius = 3;
  /** Gathers overlapping symbols into a count bubble until zoomed in; false draws every symbol */
  @property({ type: Boolean }) accessor cluster = true;
  /** How far in the map zooms, as a multiple of the whole map */
  @property({ type: Number, attribute: "max-zoom" }) accessor maxZoom = 8;
  /** The selected symbol's key (its name). Changed by a click, Enter or Space unless a tc-point-select listener calls preventDefault() */
  @property() accessor selected: string | null = null;

  /** @internal The zoom and pan */
  @state() accessor mapView: MapView = HOME_VIEW;

  protected override readonly kind = "Symbol map";
  protected override readonly icon = mapIcon;
  protected override defaultDuration = 700;
  protected override stagger = 18;
  protected override modelKeys = ["regions", "name", "lat", "lon", "value", "category", "region", "idField", "nameField", "projection", "maxRadius", "minRadius"];

  private pts: Pt[] = [];
  private cats: string[] = [];
  private base: string[] = [];
  private g = { mapH: 0, legendY: 0, max: 0 };
  private memo: { view: MapView; pts: Pt[]; on: boolean; out: { clusters: Cluster[]; of: Map<number, number> } } | null = null;
  private drag: { x: number; y: number; view: MapView; moved: boolean } | null = null;
  private dragged = false;
  private uidClip = `tc-smap-${++uidCount}`;

  private legendH() {
    return Math.max(28, this.maxRadius * 2 + 14);
  }

  protected override defaultHeight(w: number) {
    const aspect = projectedAspect(this.projection, geoBounds(featureList(this.regions)));
    return Math.min(520, Math.max(220, w * (this.regions ? aspect : 0.6))) + this.legendH();
  }

  protected override tableHeader() {
    return "Name";
  }
  protected override seriesHeader() {
    return "Category";
  }
  /** Name, latitude, longitude, value, category */
  protected override csvRows(): CsvCell[][] {
    return [["Name", "Latitude", "Longitude", "Value", "Category"], ...this.pts.map((p) => [p.name, p.lat, p.lon, p.value, p.cat] as CsvCell[])];
  }

  protected override willUpdate(changed: PropertyValues) {
    // A new map, or a new size, starts from the whole map
    if (changed.has("regions") || changed.has("projection") || (changed.has("measured") && changed.get("measured") != null)) this.mapView = HOME_VIEW;
    super.willUpdate(changed);
  }

  protected override buildModel(f: ChartFrame): ChartModel<Item, T> {
    const { width: W, height: H } = f;
    const feats = featureList(this.regions);
    const gn = strGetter(this.name, "name");
    const gla = getter(this.lat, "lat");
    const glo = getter(this.lon, "lon");
    const gv = numGetter(this.value, "value");
    const gc = getter(this.category, "category");
    const gr = getter(this.region, "region");
    const ids = feats.map((ft, i) => featureId(ft, i, this.idField).toLowerCase());
    const names = feats.map((ft, i) => featureName(ft, i, this.nameField, this.idField).toLowerCase());
    const centreOf = (key: string) => {
      const k = key.trim().toLowerCase();
      const i = ids.indexOf(k) >= 0 ? ids.indexOf(k) : names.indexOf(k);
      return i < 0 ? null : projectedCentroid(feats[i].geometry, (p) => [p[0], p[1]]);
    };
    const seen = new Map<string, number>();
    const raw: Omit<Pt, "bx" | "by" | "r">[] = [];
    this.data.forEach((d, i) => {
      let lat = Number(gla(d, i));
      let lon = Number(glo(d, i));
      const reg = gr(d, i);
      if (!(Number.isFinite(lat) && Number.isFinite(lon)) || gla(d, i) === null || gla(d, i) === undefined) {
        const c = typeof reg === "string" && reg ? centreOf(reg) : null;
        if (!c) return;
        [lon, lat] = c;
      }
      const name = gn(d, i) || `Point ${i + 1}`;
      const n = (seen.get(name) ?? 0) + 1;
      seen.set(name, n);
      const c = gc(d, i);
      raw.push({ key: n > 1 ? `${name} (${n})` : name, name, lat, lon, value: Math.max(0, gv(d, i) || 0), cat: c === null || c === undefined ? "" : String(c), d });
    });
    this.cats = uniq(raw.map((p) => p.cat).filter(Boolean));
    const mapH = Math.max(60, H - this.legendH());
    const project = fitProjection(this.projection, geoBounds(feats, raw.map((p) => [p.lon, p.lat] as GeoPosition)), W, mapH, this.maxRadius + 4);
    this.base = feats.map((ft) => geoPath(ft.geometry, project));
    const max = Math.max(0, ...raw.map((p) => p.value));
    const size = scaleSqrt([0, max || 1], [0, this.maxRadius]);
    this.pts = raw.map((p) => {
      const [bx, by] = project([p.lon, p.lat]);
      return { ...p, bx, by, r: Math.max(this.minRadius, size(p.value)) };
    });
    this.g = { mapH, legendY: mapH + 6, max };
    this.memo = null;

    const marks: Mark<Item>[] = this.pts.map((p, i) => ({ key: p.key, to: [1], from: [0], enter: [0], delay: (p.bx / Math.max(1, W)) * 400, data: { i } }));
    const events = this.pts.map((p, i) => ({ datum: p.d as T, index: i, key: p.key, label: p.name, value: p.value, ...(p.cat ? { series: p.cat } : {}), formatted: f.fv(p.value) }));
    const top = [...this.pts].sort((a, b) => b.value - a.value).slice(0, 3);
    const dropped = this.data.length - this.pts.length;
    const summary =
      `${plural(this.pts.length, "place")}${this.cats.length ? ` in ${plural(this.cats.length, "category", "categories")}` : ""}.` +
      (top.length ? ` Largest: ${top.map((p) => `${p.name} ${f.fv(p.value)}`).join(", ")}.` : "") +
      (dropped > 0 ? ` ${plural(dropped, "row")} without a place left out.` : "");
    return { marks, events, summary };
  }

  /* ---------- Where things are on screen ---------- */

  private sx(p: Pt) {
    return p.bx * this.mapView.k + this.mapView.x;
  }
  private sy(p: Pt) {
    return p.by * this.mapView.k + this.mapView.y;
  }
  private shapeOf(p: Pt): SymbolShape {
    const k = this.cats.indexOf(p.cat);
    return k < 0 ? "circle" : SHAPES[k % SHAPES.length];
  }
  private inkOf(p: Pt) {
    const k = this.cats.indexOf(p.cat);
    return k < 0 ? "var(--tc-plot-accent)" : categoricalInk(k);
  }

  /** Overlapping symbols gathered into bubbles at this zoom – none at the deepest zoom or with `cluster` off */
  private clusters() {
    const view = this.mapView;
    const on = this.cluster && view.k < this.maxZoom;
    if (this.memo && this.memo.view === view && this.memo.pts === this.pts && this.memo.on === on) return this.memo.out;
    const clusters: Cluster[] = [];
    const of = new Map<number, number>();
    if (on) {
      const order = this.pts.map((_, i) => i).sort((a, b) => this.pts[b].value - this.pts[a].value);
      for (const i of order) {
        if (of.has(i)) continue;
        const p = this.pts[i];
        const members = [i];
        for (const j of order) {
          if (j === i || of.has(j)) continue;
          const q = this.pts[j];
          if (Math.hypot(this.sx(p) - this.sx(q), this.sy(p) - this.sy(q)) < (p.r + q.r) * 0.8) members.push(j);
        }
        if (members.length < 2) continue;
        const c = clusters.length;
        for (const m of members) of.set(m, c);
        const x = members.reduce((s, m) => s + this.sx(this.pts[m]), 0) / members.length;
        const y = members.reduce((s, m) => s + this.sy(this.pts[m]), 0) / members.length;
        clusters.push({ members, x, y, r: Math.min(this.maxRadius * 1.4, Math.max(13, Math.sqrt(members.reduce((s, m) => s + this.pts[m].r ** 2, 0)))) });
      }
    }
    const out = { clusters, of };
    this.memo = { view, pts: this.pts, on, out };
    return out;
  }

  /* ---------- Zoom and pan ---------- */

  private setMapView(v: MapView) {
    this.mapView = clampView(v, this.frame.width, this.g.mapH, this.maxZoom);
  }
  private zoomBy(factor: number, cx = this.frame.width / 2, cy = this.g.mapH / 2) {
    this.mapView = zoomAbout(this.mapView, factor, cx, cy, this.frame.width, this.g.mapH, this.maxZoom);
  }
  /** Zooms in on a bubble until its symbols can part */
  private openCluster(c: Cluster) {
    this.zoomBy(Math.max(MAX_ZOOM_STEP, 2), c.x, c.y);
  }

  private onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey) || this.view !== "chart") return;
    const svgEl = this.querySelector(".tc-chart__svg");
    const r = svgEl?.getBoundingClientRect();
    if (!r || !r.width || !svgEl?.contains(e.target as Node)) return;
    e.preventDefault();
    this.zoomBy(Math.exp(-e.deltaY * 0.002), ((e.clientX - r.left) / r.width) * this.frame.width, ((e.clientY - r.top) / r.height) * this.frame.height);
  };

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener("wheel", this.onWheel, { passive: false });
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("wheel", this.onWheel);
  }

  protected override plotDown(x: number, y: number, e: PointerEvent) {
    if (e.button === 0 && this.mapView.k > 1 && y < this.g.mapH) this.drag = { x, y, view: this.mapView, moved: false };
    return false;
  }
  protected override plotMove(x: number, y: number, e: PointerEvent) {
    const d = this.drag;
    if (!d || !(e.buttons & 1)) return;
    if (!d.moved && Math.hypot(x - d.x, y - d.y) < 4) return;
    d.moved = true;
    this.setMapView({ ...d.view, x: d.view.x + x - d.x, y: d.view.y + y - d.y });
  }
  protected override plotUp() {
    this.dragged = !!this.drag?.moved;
    this.drag = null;
  }

  protected override keyFirst(e: KeyboardEvent) {
    const at = this.active !== null && this.pts[this.active] ? ([this.sx(this.pts[this.active]), this.sy(this.pts[this.active])] as const) : undefined;
    if (e.key === "+" || e.key === "=") this.zoomBy(MAX_ZOOM_STEP, at?.[0], at?.[1]);
    else if (e.key === "-" || e.key === "_") this.zoomBy(1 / MAX_ZOOM_STEP, at?.[0], at?.[1]);
    else if (e.key === "0") this.mapView = HOME_VIEW;
    else if (e.shiftKey && e.key.startsWith("Arrow")) {
      const step = 48;
      const dx = e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0;
      const dy = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
      this.setMapView({ ...this.mapView, x: this.mapView.x + dx, y: this.mapView.y + dy });
    } else return false;
    return true;
  }

  /** The keyboard's symbol is brought into view when it's off the edge of a zoomed map */
  protected override setActive(i: number | null, via: ActiveVia = "pointer") {
    super.setActive(i, via);
    const p = i === null ? null : this.pts[i];
    if (!p || via !== "keyboard" || this.mapView.k === 1) return;
    const x = this.sx(p);
    const y = this.sy(p);
    const W = this.frame.width;
    const H = this.g.mapH;
    if (x < 16 || x > W - 16 || y < 16 || y > H - 16) this.setMapView({ ...this.mapView, x: this.mapView.x + W / 2 - x, y: this.mapView.y + H / 2 - y });
  }

  /** A click, Enter or Space selects the symbol – again closes its card. On a bubble, zooms in on it instead */
  protected override clickMark(i: number) {
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    super.clickMark(i);
    const { clusters, of } = this.clusters();
    const c = of.get(i);
    if (c !== undefined) {
      this.openCluster(clusters[c]);
      return;
    }
    this.select(this.pts[i]?.key === this.selected ? null : (this.pts[i]?.key ?? null));
  }

  private select(key: string | null) {
    const p = key === null ? null : this.pts.find((q) => q.key === key);
    if (!this.emit<SymbolMapPointSelect<T>>("tc-point-select", { selected: key, point: (p?.d as T) ?? null }, { cancelable: true })) return;
    this.selected = key;
  }

  protected override announcement() {
    const i = this.active;
    if (this.via !== "keyboard" || i === null) return null;
    const p = this.pts[i];
    if (!p) return null;
    const c = this.clusters().of.get(i);
    const group = c === undefined ? "" : `, in a group of ${this.clusters().clusters[c].members.length} – Enter zooms in`;
    return `${p.name}${p.cat ? ` (${p.cat})` : ""}: ${this.frame.fv(p.value)}${group}, ${i + 1} of ${this.pts.length}`;
  }

  protected override tip(i: number, f: ChartFrame): TooltipData | null {
    const p = this.pts[i];
    if (!p) return null;
    const { clusters, of } = this.clusters();
    const c = of.get(i);
    if (c !== undefined) {
      const cl = clusters[c];
      const members = cl.members.map((m) => this.pts[m]);
      return {
        x: cl.x,
        y: cl.y - cl.r,
        title: plural(members.length, "place"),
        rows: [
          ...members.slice(0, 4).map((q) => ({ label: q.name, value: f.fv(q.value), color: this.inkOf(q), strong: q === p })),
          ...(members.length > 4 ? [{ label: `${members.length - 4} more`, value: "", strong: false }] : []),
          { label: "Zoom in to separate", value: "", strong: false },
        ],
      };
    }
    return {
      x: this.sx(p),
      y: this.sy(p) - p.r,
      title: p.name,
      rows: [{ label: p.cat || "Value", value: f.fv(p.value), color: this.inkOf(p) }, { label: "Location", value: formatLatLon(p.lat, p.lon, f.locale), strong: false }],
    };
  }

  protected override headerLegend() {
    if (!this.cats.length) return nothing;
    return html`<ul class="tc-chart__legend" aria-label="Categories">
      ${this.cats.map(
        (c, k) => html`<li class="tc-chart__key"><svg class="ui-smap__key" viewBox="0 0 12 12" aria-hidden="true"><path d=${symbolPath(SHAPES[k % SHAPES.length], 6, 6, 4.4)} style=${`fill: ${categoricalInk(k)}`}></path></svg>${c}</li>`,
      )}
    </ul>`;
  }

  /** The size legend: three symbols and their values, under the map */
  private sizeLegend(f: ChartFrame) {
    const { legendY, max } = this.g;
    if (!max) return nothing;
    const size = scaleSqrt([0, max], [0, this.maxRadius]);
    const vals = [Number((max / 8).toPrecision(2)), Number((max / 2).toPrecision(2)), max];
    let x = 4;
    const cy = legendY + this.maxRadius + 2;
    return svg`<g class="ui-smap__sizes">${vals.map((v) => {
      const r = Math.max(this.minRadius, size(v));
      const at = x + r;
      const label = f.fv(v);
      x = at + r + 6 + label.length * 6.5 + 12;
      return svg`<circle class="ui-smap__size" cx=${at} cy=${cy + this.maxRadius - r} r=${r}></circle>${txt(at + r + 6, cy + this.maxRadius - r, label)}`;
    })}</g>`;
  }

  protected override draw(f: ChartFrame) {
    const { width: W } = f;
    const { mapH } = this.g;
    const v = this.mapView;
    const m = this.motion;
    const { clusters, of } = this.clusters();
    const act = this.active;
    const kb = this.via === "keyboard";
    const sel = this.pts.findIndex((p) => p.key === this.selected);
    const clip = this.uidClip;
    const order = m.items.filter((it) => !it.exiting && this.pts[it.data.i]).sort((a, b) => this.pts[b.data.i].r - this.pts[a.data.i].r);
    const symbols = order.map((it) => {
      const i = it.data.i;
      if (of.has(i)) return nothing;
      const p = this.pts[i];
      const h = this.hover(i);
      const r = p.r * Math.max(0, it.v[0]);
      if (r <= 0.05) return nothing;
      return svg`<path class="tc-chart__mark ui-smap__symbol" data-shape=${this.shapeOf(p)} d=${symbolPath(this.shapeOf(p), this.sx(p), this.sy(p), r)} style=${`fill: ${this.inkOf(p)}`}
        @pointerenter=${h.enter} @click=${h.click}></path>`;
    });
    const bubbles = clusters.map((c) => {
      const lead = c.members[0];
      const h = this.hover(lead);
      return svg`<g class="ui-smap__cluster" @pointerenter=${h.enter} @click=${h.click}>
        <circle class="ui-smap__bubble" cx=${c.x} cy=${c.y} r=${c.r}></circle>
        <text class="ui-smap__count" x=${c.x} y=${c.y} dy="0.35em" text-anchor="middle">${c.members.length}</text>
      </g>`;
    });
    const ring = (i: number, cls: string) => {
      const p = this.pts[i];
      if (!p) return nothing;
      const c = of.get(i);
      const cl = c === undefined ? null : clusters[c];
      return svg`<circle class=${cls} cx=${cl ? cl.x : this.sx(p)} cy=${cl ? cl.y : this.sy(p)} r=${(cl ? cl.r : p.r * 1.3) + 3}></circle>`;
    };
    return svg`<defs><clipPath id=${clip}><rect width=${W} height=${mapH}></rect></clipPath></defs>
      <g clip-path=${`url(#${clip})`}>
        <rect class="ui-smap__sea" width=${W} height=${mapH} rx="6"></rect>
        <g transform=${`translate(${v.x.toFixed(1)} ${v.y.toFixed(1)}) scale(${v.k.toFixed(4)})`}>${this.base.map((d) => svg`<path class="ui-smap__land" d=${d}></path>`)}</g>
        <g>${symbols}</g>
        <g>${bubbles}</g>
        ${sel >= 0 ? ring(sel, "ui-smap__selected") : nothing}
        ${act !== null ? ring(act, kb ? "tc-chart__focus" : "ui-smap__ring") : nothing}
      </g>
      ${this.sizeLegend(f)}`;
  }

  protected override overlay(f: ChartFrame) {
    const v = this.mapView;
    const p = this.pts.find((q) => q.key === this.selected);
    const zoom = html`<div class="ui-smap__zoom" role="group" aria-label="Zoom">
      <button type="button" class="ui-smap__zoom-btn" aria-label="Zoom in" ?disabled=${v.k >= this.maxZoom} @click=${() => this.zoomBy(MAX_ZOOM_STEP)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${plusIcon}</svg>
      </button>
      <button type="button" class="ui-smap__zoom-btn" aria-label="Zoom out" ?disabled=${v.k <= 1} @click=${() => this.zoomBy(1 / MAX_ZOOM_STEP)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${minusIcon}</svg>
      </button>
      <button type="button" class="ui-smap__zoom-btn" aria-label="Show the whole map" ?disabled=${v.k <= 1 && v.x === 0 && v.y === 0} @click=${() => (this.mapView = HOME_VIEW)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${resetIcon}</svg>
      </button>
    </div>`;
    const card = p
      ? html`<section class="ui-smap__card" aria-label=${p.name}>
          <div class="ui-smap__card-head">
            <h3 class="ui-smap__card-title">${p.name}</h3>
            <button type="button" class="ui-smap__card-close" aria-label=${`Close ${p.name}`} @click=${() => this.select(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">${closeIcon}</svg>
            </button>
          </div>
          <dl class="ui-smap__card-list">
            <div><dt>Value</dt><dd>${f.fv(p.value)}</dd></div>
            ${p.cat ? html`<div><dt>Category</dt><dd>${p.cat}</dd></div>` : nothing}
            <div><dt>Location</dt><dd>${formatLatLon(p.lat, p.lon, f.locale)}</dd></div>
          </dl>
        </section>`
      : nothing;
    return html`${zoom}${card}`;
  }

  static override css = symbolMapCss;
}

if (!customElements.get("tc-symbol-map")) customElements.define("tc-symbol-map", TcSymbolMap);

declare global {
  interface HTMLElementTagNameMap {
    "tc-symbol-map": TcSymbolMap;
  }
}
