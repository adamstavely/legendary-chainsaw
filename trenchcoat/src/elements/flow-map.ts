import { html, nothing, svg } from "lit";
import { property, state } from "lit/decorators.js";
import { numGetter, strGetter } from "./internal/chart/accessor";
import { txt } from "./internal/chart/axis";
import { TcChartElement, type ActiveVia, type ChartFrame, type ChartModel } from "./internal/chart/element";
import { plural } from "./internal/chart/i18n";
import type { Mark } from "./internal/chart/motion";
import { textWidth } from "./internal/chart/text";
import type { Accessor, Row, TooltipData } from "./internal/chart/types";
import { flowMapCss } from "./internal/flow-map-css";
import { featureId, featureList, featureName, fitProjection, geoBounds, geoPath, projectedAspect, projectedCentroid, type GeoInput, type GeoPosition, type ProjectionName } from "./internal/geo";
import { mapIcon } from "./internal/map-kit";

/*
 * <tc-flow-map> – movement between places: one curved arrow per source and target, as wide as its value. The page
 * passes the rows (`data`: { source, target, value }) and where the places are (`places`: { id, name, lat, lon }, or
 * a region's centre from `regions`, which also draws a basemap). Arcs bend to the right of their direction, so flows
 * both ways between two places sit side by side. Pointing at a place – or tabbing to it, each place is a stop –
 * keeps only its flows in and out and lists them with their totals; the arrows then step through that place's flows.
 * A width legend sits under the map; the table lists source, target and value.
 *
 *   <tc-flow-map heading="Commuters" .places=${towns} .data=${[{ source: "harrow", target: "port-saltmere", value: 420 }]}></tc-flow-map>
 */

/** A place flows start or end at: an id the rows name (or its name), and where it is */
export interface FlowMapPlace {
  id: string;
  name?: string;
  lat: number;
  lon: number;
}

type Item = { k: number };
type Place = { id: string; name: string; lat: number; lon: number; x: number; y: number; out: number[]; inn: number[]; outSum: number; inSum: number };
type Flow = { s: number; t: number; value: number; w: number; p0: [number, number]; c: [number, number]; p2: [number, number]; rows: unknown[] };

const PLACE_R = 4.5;
const LEGEND_H = 40;

/** The quadratic curve's point and tangent at u */
function qPoint(p0: [number, number], c: [number, number], p2: [number, number], u: number): [number, number] {
  const a = (1 - u) * (1 - u);
  const b = 2 * (1 - u) * u;
  const d = u * u;
  return [a * p0[0] + b * c[0] + d * p2[0], a * p0[1] + b * c[1] + d * p2[1]];
}
function qTangent(p0: [number, number], c: [number, number], p2: [number, number], u: number): [number, number] {
  const x = 2 * (1 - u) * (c[0] - p0[0]) + 2 * u * (p2[0] - c[0]);
  const y = 2 * (1 - u) * (c[1] - p0[1]) + 2 * u * (p2[1] - c[1]);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
/** The piece of the curve between u0 and u1, as its own quadratic (blossoming) */
function qPiece(p0: [number, number], c: [number, number], p2: [number, number], u0: number, u1: number) {
  const ctrl = (i: 0 | 1) => (1 - u0) * (1 - u1) * p0[i] + ((1 - u0) * u1 + u0 * (1 - u1)) * c[i] + u0 * u1 * p2[i];
  const a = qPoint(p0, c, p2, u0);
  const b = qPoint(p0, c, p2, u1);
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M${r(a[0])} ${r(a[1])}Q${r(ctrl(0))} ${r(ctrl(1))} ${r(b[0])} ${r(b[1])}`;
}

/**
 * Curved arrows between places, as wide as their value – flows both ways side by side, a place's flows kept and
 * listed when it's pointed at or focused, a width legend, and a table of source, target and value.
 * @tag tc-flow-map
 * @fires tc-view-change - The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was
 * @fires tc-mark-hover - The pointer or keyboard moved to a flow, or off them ({ event }: ChartMarkHover)
 * @fires tc-mark-click - A flow was clicked, or picked with Enter or Space ({ event }: ChartMarkClick)
 */
export class TcFlowMap<T = Row> extends TcChartElement<Item, T> {
  static override ui = "flm";

  /** Where the places are: { id, name, lat, lon } each. A row's source or target matches a place's id or name */
  @property({ attribute: false }) accessor places: readonly FlowMapPlace[] = [];
  /** A basemap under the flows – a GeoJSON FeatureCollection or list of Features; a region's centre also places an id missing from `places` */
  @property({ attribute: false }) accessor regions: GeoInput | null = null;
  /** The field naming where a flow starts; by default "source" */
  @property({ attribute: false }) accessor source: Accessor<T, string> | undefined = undefined;
  /** The field naming where a flow ends; by default "target" */
  @property({ attribute: false }) accessor target: Accessor<T, string> | undefined = undefined;
  /** The flow's amount field; by default "value" */
  @property({ attribute: false }) accessor value: Accessor<T, number> | undefined = undefined;
  /** The feature property holding a region's id; without it, the feature's own `id` */
  @property({ attribute: "id-field" }) accessor idField = "id";
  /** The feature property holding a region's name */
  @property({ attribute: "name-field" }) accessor nameField = "name";
  /** How longitude and latitude become the plane: "mercator" or "equirectangular" */
  @property() accessor projection: ProjectionName = "mercator";
  /** The widest arrow, in px */
  @property({ type: Number, attribute: "max-width" }) accessor maxWidth = 14;
  /** The narrowest arrow, in px, so small flows stay visible */
  @property({ type: Number, attribute: "min-width" }) accessor minWidth = 1.5;
  /** How far arcs bow out, as a share of their length: 0 draws straight lines (and flows both ways overlap) */
  @property({ type: Number }) accessor curvature = 0.22;

  /** @internal The place pointed at or focused, whose flows alone are drawn */
  @state() accessor place: number | null = null;

  protected override readonly kind = "Flow map";
  protected override readonly icon = mapIcon;
  protected override defaultDuration = 900;
  protected override stagger = 40;
  protected override sums = true;
  protected override modelKeys = ["places", "regions", "source", "target", "value", "idField", "nameField", "projection", "maxWidth", "minWidth", "curvature"];

  private pl: Place[] = [];
  private fl: Flow[] = [];
  private base: string[] = [];
  private g = { mapH: 0, max: 0, dropped: 0 };
  private placeVia: ActiveVia | null = null;

  protected override defaultHeight(w: number) {
    const aspect = projectedAspect(this.projection, geoBounds(featureList(this.regions), this.places.map((p) => [p.lon, p.lat] as GeoPosition)));
    return Math.min(520, Math.max(220, w * aspect)) + LEGEND_H;
  }

  protected override tableHeader() {
    return "Source";
  }
  protected override seriesHeader() {
    return "Target";
  }

  protected override buildModel(f: ChartFrame): ChartModel<Item, T> {
    const { width: W, height: H } = f;
    const feats = featureList(this.regions);
    const lookup = new Map<string, { id: string; name: string; lat: number; lon: number }>();
    for (const p of this.places) {
      if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue;
      const v = { id: String(p.id), name: p.name || String(p.id), lat: p.lat, lon: p.lon };
      lookup.set(v.id.toLowerCase(), v);
      if (!lookup.has(v.name.toLowerCase())) lookup.set(v.name.toLowerCase(), v);
    }
    feats.forEach((ft, i) => {
      const id = featureId(ft, i, this.idField);
      const name = featureName(ft, i, this.nameField, this.idField);
      const c = projectedCentroid(ft.geometry, (p) => [p[0], p[1]]);
      if (!c) return;
      const v = { id, name, lon: c[0], lat: c[1] };
      if (!lookup.has(id.toLowerCase())) lookup.set(id.toLowerCase(), v);
      if (!lookup.has(name.toLowerCase())) lookup.set(name.toLowerCase(), v);
    });

    // Rows to flows: the same pair summed, flows to nowhere left out
    const gs = strGetter(this.source, "source");
    const gt = strGetter(this.target, "target");
    const gv = numGetter(this.value, "value");
    const placeIx = new Map<string, number>();
    const used: { id: string; name: string; lat: number; lon: number }[] = [];
    const at = (key: string) => {
      const p = lookup.get(key.trim().toLowerCase());
      if (!p) return -1;
      let i = placeIx.get(p.id);
      if (i === undefined) {
        i = used.length;
        used.push(p);
        placeIx.set(p.id, i);
      }
      return i;
    };
    const pairs = new Map<string, { s: number; t: number; value: number; rows: unknown[] }>();
    let dropped = 0;
    this.data.forEach((d, i) => {
      const s = at(gs(d, i));
      const t = at(gt(d, i));
      const v = gv(d, i);
      if (s < 0 || t < 0 || s === t || !(v > 0)) {
        dropped++;
        return;
      }
      const key = `${s}>${t}`;
      const pr = pairs.get(key);
      if (pr) {
        pr.value += v;
        pr.rows.push(d);
      } else pairs.set(key, { s, t, value: v, rows: [d] });
    });
    // Places no flow touches are still drawn
    for (const p of this.places) if (p) at(String(p.id));

    const mapH = Math.max(60, H - LEGEND_H);
    const project = fitProjection(this.projection, geoBounds(feats, used.map((p) => [p.lon, p.lat] as GeoPosition)), W, mapH, 28);
    this.base = feats.map((ft) => geoPath(ft.geometry, project));
    this.pl = used.map((p) => {
      const [x, y] = project([p.lon, p.lat]);
      return { ...p, x, y, out: [], inn: [], outSum: 0, inSum: 0 };
    });
    const list = [...pairs.values()];
    const max = Math.max(0, ...list.map((p) => p.value));
    this.fl = list.map((p, k) => {
      const a = this.pl[p.s];
      const b = this.pl[p.t];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      // Bowed to the right of the direction of travel: the way back bows the other way
      const c: [number, number] = [(a.x + b.x) / 2 - dy * this.curvature, (a.y + b.y) / 2 + dx * this.curvature];
      a.out.push(k);
      b.inn.push(k);
      a.outSum += p.value;
      b.inSum += p.value;
      return { s: p.s, t: p.t, value: p.value, w: this.minWidth + (Math.max(this.minWidth, this.maxWidth) - this.minWidth) * (max ? p.value / max : 0), p0: [a.x, a.y], c, p2: [b.x, b.y], rows: p.rows };
    });
    this.g = { mapH, max, dropped };
    if (this.place !== null && this.place >= this.pl.length) this.place = null;

    const marks: Mark<Item>[] = this.fl.map((fw, k) => ({ key: `${this.pl[fw.s].id}>${this.pl[fw.t].id}`, to: [1], from: [0], enter: [0], delay: k * this.stagger, data: { k } }));
    const events = this.fl.map((fw, k) => ({
      datum: (fw.rows.length === 1 ? fw.rows[0] : null) as T | null,
      index: k,
      key: `${this.pl[fw.s].id}>${this.pl[fw.t].id}`,
      label: this.pl[fw.s].name,
      series: this.pl[fw.t].name,
      value: fw.value,
      columns: [
        { name: this.words.value, value: fw.value, text: f.fv(fw.value), total: true },
        { name: "Share of source", value: this.pl[fw.s].outSum ? (fw.value / this.pl[fw.s].outSum) * 100 : null, text: f.pct((fw.value / (this.pl[fw.s].outSum || 1)) * 100) },
      ],
      formatted: f.fv(fw.value),
    }));
    const top = [...this.fl].sort((a, b) => b.value - a.value).slice(0, 3);
    const summary =
      `${plural(this.fl.length, "flow")} between ${plural(this.pl.length, "place")}.` +
      (top.length ? ` Largest: ${top.map((fw) => `${this.pl[fw.s].name} to ${this.pl[fw.t].name} ${f.fv(fw.value)}`).join(", ")}.` : "") +
      (dropped ? ` ${plural(dropped, "row")} without both places left out.` : "");
    return { marks, events, summary };
  }

  /* ---------- Places ---------- */

  /** A place's flows, out then in */
  private flowsOf(i: number) {
    const p = this.pl[i];
    return p ? [...p.out, ...p.inn] : [];
  }

  private setPlace(i: number | null, via: ActiveVia) {
    this.place = i;
    this.placeVia = i === null ? null : via;
  }

  /** The pointer leaving the plot lets go of a pointed-at place too */
  protected override setActive(i: number | null, via: ActiveVia = "pointer") {
    super.setActive(i, via);
    if (i === null && this.placeVia !== "keyboard") this.setPlace(null, via);
  }

  private onPlaceKey(i: number, e: KeyboardEvent) {
    const list = this.flowsOf(i);
    const cur = this.active === null ? -1 : list.indexOf(this.active);
    let next: number | null;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = list.length ? list[(cur + 1) % list.length] : null;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = list.length ? list[cur < 0 ? list.length - 1 : (cur - 1 + list.length) % list.length] : null;
        break;
      case "Home":
        next = list[0] ?? null;
        break;
      case "End":
        next = list[list.length - 1] ?? null;
        break;
      case "Escape":
        if (this.active === null) return;
        next = null;
        break;
      case "Enter":
      case " ":
        if (this.active !== null) {
          e.preventDefault();
          this.clickMark(this.active);
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    this.placeVia = "keyboard";
    super.setActive(next, "keyboard");
  }

  protected override announcement() {
    const i = this.place;
    const k = this.active;
    if (this.via === "keyboard" && k !== null && this.fl[k]) {
      const fw = this.fl[k];
      const pos = i !== null && this.placeVia === "keyboard" ? `, ${this.flowsOf(i).indexOf(k) + 1} of ${this.flowsOf(i).length} for ${this.pl[i].name}` : `, ${k + 1} of ${this.fl.length}`;
      return `${this.pl[fw.s].name} to ${this.pl[fw.t].name}: ${this.frame.fv(fw.value)}${pos}`;
    }
    return null;
  }

  private placeWords(i: number) {
    const p = this.pl[i];
    const fv = this.frame.fv;
    return `${p.name}: ${plural(p.out.length, "flow")} out, ${fv(p.outSum)}; ${plural(p.inn.length, "flow")} in, ${fv(p.inSum)}`;
  }

  protected override tip(k: number, f: ChartFrame): TooltipData | null {
    const fw = this.fl[k];
    if (!fw) return null;
    const mid = qPoint(fw.p0, fw.c, fw.p2, 0.5);
    const src = this.pl[fw.s];
    return {
      x: mid[0],
      y: mid[1] - fw.w / 2,
      title: `${src.name} → ${this.pl[fw.t].name}`,
      rows: [
        { label: "Flow", value: f.fv(fw.value), color: "var(--tc-flm-ink)" },
        { label: `Share of ${src.name}'s out`, value: f.pct((fw.value / (src.outSum || 1)) * 100), strong: false },
      ],
    };
  }

  /** A place's flows listed with their totals, beside it – shown while it's pointed at or focused and no flow is */
  private placeCard(f: ChartFrame) {
    const i = this.place;
    if (i === null || this.active !== null || this.hideTooltip) return nothing;
    const p = this.pl[i];
    if (!p) return nothing;
    const row = (k: number, out: boolean) => {
      const fw = this.fl[k];
      return html`<div class="tc-chart__tip-row" data-strong><span class="tc-chart__tip-label">${out ? "→" : "←"} ${this.pl[out ? fw.t : fw.s].name}</span><span class="tc-chart__tip-value">${f.fv(fw.value)}</span></div>`;
    };
    const below = p.y < 120;
    const shift = `clamp(${(4 - p.x).toFixed(1)}px, -50%, calc(${(f.width - p.x - 4).toFixed(1)}px - 100%))`;
    return html`<div class="tc-chart__tip ui-flm__list" aria-hidden="true" ?data-below=${below} style=${`left: ${p.x.toFixed(1)}px; top: ${(p.y + (below ? 8 : -8)).toFixed(1)}px; --tc-chart-tip-x: ${shift}`}>
      <div class="tc-chart__tip-title">${p.name}</div>
      ${p.out.length ? html`<div class="tc-chart__tip-row"><span class="tc-chart__tip-label">Out</span><span class="tc-chart__tip-value">${f.fv(p.outSum)}</span></div>${p.out.map((k) => row(k, true))}` : nothing}
      ${p.inn.length ? html`<div class="tc-chart__tip-row"><span class="tc-chart__tip-label">In</span><span class="tc-chart__tip-value">${f.fv(p.inSum)}</span></div>${p.inn.map((k) => row(k, false))}` : nothing}
      ${!p.out.length && !p.inn.length ? html`<div class="tc-chart__tip-row"><span class="tc-chart__tip-label">No flows</span><span class="tc-chart__tip-value"></span></div>` : nothing}
    </div>`;
  }

  protected override overlay(f: ChartFrame) {
    return html`${this.pl.map(
        (p, i) => html`<button type="button" class="ui-flm__place" data-place=${p.id} style=${`left: ${p.x.toFixed(1)}px; top: ${p.y.toFixed(1)}px`} aria-label=${this.placeWords(i)}
          @focus=${() => this.setPlace(i, "keyboard")}
          @blur=${(e: FocusEvent) => {
            if (!(e.relatedTarget as Element | null)?.classList?.contains("ui-flm__place")) {
              this.setPlace(null, "keyboard");
              if (this.via === "keyboard") super.setActive(null, "keyboard");
            }
          }}
          @pointerenter=${() => {
            if (this.placeVia !== "keyboard") this.setPlace(i, "pointer");
          }}
          @pointerleave=${() => {
            if (this.placeVia === "pointer") this.setPlace(null, "pointer");
          }}
          @keydown=${(e: KeyboardEvent) => this.onPlaceKey(i, e)}></button>`,
      )}${this.placeCard(f)}`;
  }

  /* ---------- Drawing ---------- */

  private shaft(fw: Flow, t: number) {
    const len = Math.hypot(fw.p2[0] - fw.p0[0], fw.p2[1] - fw.p0[1]) * (1 + this.curvature * 0.6) || 1;
    const head = 4 + fw.w * 1.4;
    const u0 = Math.min(0.45, (PLACE_R + 2) / len);
    const uTip = Math.max(0.55, 1 - (PLACE_R + 3) / len);
    const uEnd = Math.max(u0 + 0.01, uTip - head / len);
    const uShown = u0 + (uEnd - u0) * Math.min(1, t);
    const d = qPiece(fw.p0, fw.c, fw.p2, u0, uShown);
    if (t < 0.999) return { d, arrow: "" };
    const tip = qPoint(fw.p0, fw.c, fw.p2, uTip);
    const dir = qTangent(fw.p0, fw.c, fw.p2, uTip);
    const hw = fw.w / 2 + 3;
    const bx = tip[0] - dir[0] * head;
    const by = tip[1] - dir[1] * head;
    const r = (n: number) => Math.round(n * 10) / 10;
    return { d, arrow: `M${r(tip[0])} ${r(tip[1])}L${r(bx - dir[1] * hw)} ${r(by + dir[0] * hw)}L${r(bx + dir[1] * hw)} ${r(by - dir[0] * hw)}Z` };
  }

  /** The width legend: three arrows' widths and their values, under the map */
  private widthLegend(f: ChartFrame) {
    const { mapH, max } = this.g;
    if (!max) return nothing;
    const vals = [Number((max / 4).toPrecision(2)), Number((max / 2).toPrecision(2)), max];
    let x = 4;
    const y = mapH + LEGEND_H / 2;
    return svg`<g class="ui-flm__widths">${vals.map((v) => {
      const w = this.minWidth + (Math.max(this.minWidth, this.maxWidth) - this.minWidth) * (v / max);
      const at = x;
      const label = f.fv(v);
      x += 30 + 6 + textWidth(label, 11) + 16;
      return svg`<line class="ui-flm__sample" x1=${at} x2=${at + 30} y1=${y} y2=${y} style=${`stroke-width: ${w}`}></line>${txt(at + 36, y, label)}`;
    })}</g>`;
  }

  protected override draw(f: ChartFrame) {
    const m = this.motion;
    const act = this.active;
    const kb = this.via === "keyboard";
    const pi = this.place;
    const keep = pi === null ? null : new Set(this.flowsOf(pi));
    const flows = m.items.map((it) => {
      const k = it.data.k;
      const fw = this.fl[k];
      if (it.exiting || !fw || (keep && !keep.has(k))) return nothing;
      const { d, arrow } = this.shaft(fw, it.v[0]);
      const h = this.hover(k);
      const rest = act !== null && act !== k;
      return svg`<g class="tc-chart__mark ui-flm__flow" ?data-rest=${rest} ?data-active=${act === k} @pointerenter=${h.enter} @click=${h.click}>
        <path class="ui-flm__shaft" d=${d} style=${`stroke-width: ${fw.w.toFixed(1)}`}></path>
        ${arrow ? svg`<path class="ui-flm__head" d=${arrow}></path>` : nothing}
        ${act === k && kb ? svg`<path class="tc-chart__focus ui-flm__focus" d=${d} style=${`stroke-width: ${(fw.w + 4).toFixed(1)}`}></path>` : nothing}
      </g>`;
    });
    const places = this.pl.map((p, i) => {
      const on = pi === i || (act !== null && (this.fl[act]?.s === i || this.fl[act]?.t === i));
      const faded = keep !== null && pi !== i && !this.flowsOf(pi!).some((k) => this.fl[k].s === i || this.fl[k].t === i);
      return svg`<g class="ui-flm__place-mark" ?data-on=${on} ?data-rest=${faded}>
        <circle cx=${p.x} cy=${p.y} r=${on ? PLACE_R + 1.5 : PLACE_R}></circle>
        ${this.hideLabels ? nothing : txt(p.x + PLACE_R + 5, p.y, p.name, { cls: "value", strong: on })}
      </g>`;
    });
    return svg`<rect class="ui-flm__sea" width=${f.width} height=${this.g.mapH} rx="6"></rect>
      <g>${this.base.map((d) => svg`<path class="ui-flm__land" d=${d}></path>`)}</g>
      <g>${flows}</g>
      <g>${places}</g>
      ${this.widthLegend(f)}`;
  }

  static override css = flowMapCss;
}

if (!customElements.get("tc-flow-map")) customElements.define("tc-flow-map", TcFlowMap);

declare global {
  interface HTMLElementTagNameMap {
    "tc-flow-map": TcFlowMap;
  }
}
