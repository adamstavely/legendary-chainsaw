import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { arcLine, TAU } from "./chart/geometry";

/*
 * What <tc-gauge> took in from tc-score-ring and tc-coverage-ring, kept out of gauge.ts for its size budget (the
 * element passes its `static ui` prefix; the classes and CSS are its own):
 *   · `variant="segments"` – a ring cut into a segment per part, each as long as its weight and filled as far as its
 *     own value; the reading in the middle is the parts' average weighted the same way. Pointing at a segment or its
 *     row, or focusing the row, isolates it – the others go quiet and the middle reads that part
 *   · the part rows under the ring are one tab stop: arrows move, Home / End go to the ends, Enter or Space selects
 *     the part (again clears it), Escape clears it – `selected`, cancelable tc-selected-change
 *   · `metrics` – rows of plain facts under the dial: a label, a value and its change
 */

export type GaugePart = {
  id: string;
  label: string;
  /** Its own value, in the gauge's min–max range */
  value: number;
  /** How much it counts towards the whole; the segment's length. By default 1 */
  weight?: number;
  /** The segment's colour, any CSS colour; by default the chart palette in turn */
  color?: string;
};

export type GaugeMetric = {
  label: string;
  /** The value as a number (formatted for `locale`) or as written */
  value: number | string;
  /** After the value: "%", "days" */
  unit?: string;
  /** The change since last time, as written: "+4%", "−2 days" */
  change?: string;
  /** Whether the change is good news; colours it, beside its sign */
  trend?: "good" | "bad" | "neutral";
};

/** tc-selected-change: a part was selected or cleared */
export type GaugePartChange = {
  /** The selected part's id; null when cleared */
  selected: string | null;
  item?: GaugePart;
};

/** The ring, in the gauge's 120 × 120 box, and the gap between segments in radians */
const C = 60;
const R = 46;
const GAP = 0.07;

const weightOf = (p: GaugePart) => {
  const w = p.weight ?? 1;
  return Number.isFinite(w) && w > 0 ? w : 0;
};

/** The parts' average, weighted by `weight`; null without parts */
export function partsAverage(parts: readonly GaugePart[]) {
  let w = 0;
  let t = 0;
  for (const p of parts) {
    const k = weightOf(p);
    if (!k || !Number.isFinite(p.value)) continue;
    w += k;
    t += p.value * k;
  }
  return w ? t / w : null;
}

type Host = ReactiveControllerHost &
  HTMLElement & {
    parts: GaugePart[];
    selected: string | null;
    locale: string | undefined;
  };

/** The segments' hover, the rows' tab stop and the selection – for a gauge with `variant="segments"` */
export class GaugeParts implements ReactiveController {
  /** The part under the pointer or focus */
  hover: string | null = null;
  /** The row with the tab stop */
  active = "";
  /** What the status region last said */
  note = "";

  constructor(
    private host: Host,
    /** Fires tc-selected-change; false when a listener prevented it */
    private emit: (detail: GaugePartChange) => boolean,
  ) {
    host.addController(this);
  }

  hostUpdate() {
    const ids = new Set(this.list.map((p) => p.id));
    if (this.host.selected !== null && !ids.has(this.host.selected)) this.host.selected = null;
    if (this.hover !== null && !ids.has(this.hover)) this.hover = null;
  }

  get list() {
    return this.host.parts.filter((p) => p && p.id);
  }
  /** The part the middle reads: the one under the pointer or focus, else the selected one */
  get shown() {
    const id = this.hover ?? this.host.selected;
    return id === null ? undefined : this.list.find((p) => p.id === id);
  }
  private ink(i: number, p: GaugePart) {
    return p.color ?? `var(--tc-chart-${(i % 6) + 1})`;
  }
  private setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.host.requestUpdate();
  }
  private select(next: string | null) {
    if (next === this.host.selected) return;
    const item = next === null ? undefined : this.list.find((p) => p.id === next);
    if (!this.emit({ selected: next, item })) return;
    this.host.selected = next;
    this.note = item ? `Selected ${item.label}` : "Selection cleared";
  }
  private toggle(id: string) {
    this.select(this.host.selected === id ? null : id);
  }

  private onKey = (e: KeyboardEvent) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>("[data-part]");
    if (!row || e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
    const list = this.list;
    const i = list.findIndex((p) => p.id === row.dataset.part);
    if (e.key === "Escape") {
      if (this.host.selected !== null) {
        e.preventDefault();
        this.select(null);
      }
      return;
    }
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = list[Math.max(0, Math.min(list.length - 1, to))];
    this.active = next.id;
    this.host.requestUpdate();
    void this.host.updateComplete.then(() => this.host.querySelector<HTMLElement>(`[data-part="${CSS.escape(next.id)}"]`)?.focus());
  };

  /** The ring: a segment per part, as long as its weight, filled to its value's share of the range */
  ring(p: string, frac: (v: number) => number) {
    const k = `ui-${p}`;
    const list = this.list.filter((x) => weightOf(x) > 0);
    const total = list.reduce((n, x) => n + weightOf(x), 0);
    const gap = list.length > 1 ? GAP : 0;
    const room = TAU - gap * list.length;
    const iso = this.shown?.id ?? null;
    let a = gap / 2;
    return svg`<svg class=${`${k}__svg`} viewBox="0 0 120 120" aria-hidden="true" @pointerleave=${() => this.setHover(null)}>
      ${repeat(
        list,
        (x) => x.id,
        (x, i) => {
          const a0 = a;
          const a1 = a + (room * weightOf(x)) / (total || 1);
          a = a1 + gap;
          const d = arcLine(C, C, R, a0, a1);
          return svg`<g class=${`${k}__part`} ?data-muted=${iso !== null && iso !== x.id} style=${`--tc-${p}-part: ${this.ink(i, x)}`}
            @pointerenter=${() => this.setHover(x.id)} @click=${() => this.toggle(x.id)}>
            <path class=${`${k}__part-track`} d=${d}></path>
            <path class=${`${k}__part-fill`} d=${d} pathLength="100" style=${`stroke-dasharray: ${(frac(x.value) * 100).toFixed(2)} 100`}></path>
          </g>`;
        },
      )}
    </svg>`;
  }

  /** A row per part – its swatch, name, share of the whole and value – one tab stop */
  rows(p: string, num: (v: number) => string) {
    const k = `ui-${p}`;
    const list = this.list;
    if (!list.length) return nothing;
    const total = list.reduce((n, x) => n + weightOf(x), 0);
    const pct = new Intl.NumberFormat(this.host.locale, { style: "percent", maximumFractionDigits: 0 });
    const stop = list.some((x) => x.id === this.active) ? this.active : (this.host.selected ?? list[0].id);
    const shown = this.shown;
    return html`<span class="tc-sr-only" role="status">${this.note}</span>
      <div class=${`${k}__parts`} role="group" aria-label="Parts" @keydown=${this.onKey} @pointerleave=${() => this.setHover(null)}>
      ${repeat(
        list,
        (x) => x.id,
        (x, i) => html`<button
          type="button"
          class=${`${k}__row`}
          data-part=${x.id}
          aria-pressed=${this.host.selected === x.id ? "true" : "false"}
          ?data-muted=${shown !== undefined && shown.id !== x.id}
          tabindex=${x.id === stop ? 0 : -1}
          style=${`--tc-${p}-part: ${this.ink(i, x)}`}
          @pointerenter=${() => this.setHover(x.id)}
          @focus=${() => {
            this.active = x.id;
            this.setHover(x.id);
          }}
          @blur=${() => {
            if (this.hover === x.id) this.setHover(null);
          }}
          @click=${() => this.toggle(x.id)}
        >
          <span class=${`${k}__swatch`} aria-hidden="true"></span>
          <span class=${`${k}__row-label`}>${x.label}</span>
          <span class=${`${k}__row-weight`}>${pct.format(total ? weightOf(x) / total : 0)}<span class="tc-sr-only"> of the whole</span></span>
          <span class=${`${k}__row-value`}>${num(x.value)}</span>
        </button>`,
      )}
    </div>`;
  }
}

/** The facts under the dial */
export function gaugeMetrics(p: string, metrics: readonly GaugeMetric[], locale: string | undefined) {
  if (!metrics.length) return nothing;
  const k = `ui-${p}`;
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return html`<dl class=${`${k}__metrics`}>
    ${metrics.map(
      (m) => html`<div class=${`${k}__metric`}>
        <dt class=${`${k}__metric-label`}>${m.label}</dt>
        <dd class=${`${k}__metric-value`}>
          ${typeof m.value === "number" ? fmt.format(m.value) : m.value}${m.unit ? html`<span class=${`${k}__metric-unit`}> ${m.unit}</span>` : nothing}
          ${m.change ? html`<span class=${`${k}__metric-change`} data-trend=${m.trend ?? "neutral"}>${m.change}</span>` : nothing}
        </dd>
      </div>`,
    )}
  </dl>`;
}

/** The segments', rows', metrics', caption's and default slot's CSS, under the element's prefix */
export const gaugePartsCss = (p: string) => /* css */ `
.ui-${p}__part { cursor: pointer; }
.ui-${p}__part-track, .ui-${p}__part-fill { fill: none; stroke-width: 9; stroke-linecap: butt; }
.ui-${p}__part-track { stroke: var(--tc-meter-track); }
.ui-${p}__part-fill { stroke: var(--tc-${p}-part); transition: stroke-dasharray var(--tc-duration-slowest) var(--tc-ease-move), stroke var(--tc-duration-fast) var(--tc-ease-standard); }
/* Isolated: the other segments go quiet, mixed most of the way into the track */
.ui-${p}__part[data-muted] .ui-${p}__part-fill { stroke: color-mix(in oklab, var(--tc-${p}-part) 22%, var(--tc-meter-track)); }
.ui-${p}__caption { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-line-height-tight); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
/* ----- A row per part ----- */
.ui-${p}__parts { display: grid; gap: var(--tc-space-0-5); }
.ui-${p}__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-space-2); border: 0; border-radius: var(--tc-radius-sm); background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${p}__row:hover { background: var(--tc-fill-hover); }
.ui-${p}__row[aria-pressed="true"] { background: var(--tc-fill-selected); }
.ui-${p}__row:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-${p}__swatch { width: 10px; height: 10px; border-radius: var(--tc-radius-2xs); background: var(--tc-${p}-part); }
.ui-${p}__row[data-muted] .ui-${p}__swatch { background: color-mix(in oklab, var(--tc-${p}-part) 30%, var(--tc-meter-track)); }
.ui-${p}__row-label { overflow: hidden; font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); text-overflow: ellipsis; white-space: nowrap; }
.ui-${p}__row-weight { font-size: var(--tc-font-size-xs); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
.ui-${p}__row-value { min-width: 2.5ch; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); text-align: right; font-variant-numeric: tabular-nums; }
.ui-${p}__row[data-muted] .ui-${p}__row-label, .ui-${p}__row[data-muted] .ui-${p}__row-value { color: var(--tc-text-secondary); }
/* ----- The facts under the dial ----- */
.ui-${p}__metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--tc-space-2); margin: 0; padding-top: var(--tc-space-3); border-top: var(--tc-hairline) solid var(--tc-border-subtle); }
.ui-${p}__metric { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-${p}__metric-label { font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-${p}__metric-value { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--tc-space-1-5); margin: 0; font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-${p}__metric-unit { font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-regular); color: var(--tc-text-muted); }
.ui-${p}__metric-change { font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-secondary); }
.ui-${p}__metric-change[data-trend="good"] { color: var(--tc-status-success-fg); }
.ui-${p}__metric-change[data-trend="bad"] { color: var(--tc-status-danger-fg); }
/* ----- The default slot: what the page puts in the element (a split bar, more rows) sits under the dial, in the card.
   The page's children stay where the page put them, so the card is ordered first ----- */
[data-ui="${p}"]:has(> :not(.ui-${p}__card)) { display: flex; flex-direction: column; }
[data-ui="${p}"] > .ui-${p}__card { order: -1; }
[data-ui="${p}"][data-look] > :not(.ui-${p}__card) { display: block; padding: 0 var(--tc-space-4) var(--tc-space-4); }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"][data-look] > :not(.ui-${p}__card) { background: var(--tc-surface-on-tray); }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"]:has(> :not(.ui-${p}__card)) > .ui-${p}__card { border-bottom-right-radius: 0; border-bottom-left-radius: 0; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"][data-look] > :nth-last-child(1 of :not(.ui-${p}__card)) { border-radius: 0 0 var(--tc-card-radius) var(--tc-card-radius); }
@media (forced-colors: active) {
  .ui-${p}__part-fill, .ui-${p}__swatch { forced-color-adjust: none; }
}
`;
