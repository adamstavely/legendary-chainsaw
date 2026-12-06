import { html, nothing, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import "../../sparkline";

/*
 * Breakdown Chart's ranked view (view="ranked"), which took over Spend Breakdown's ranked list and Top Spenders: a row
 * per slice value, biggest first, with its rank, its share of the total as a bar (split by the segment's colours), the
 * amount, the change on the `previous` records in words and, with `trend`, a tc-sparkline along another dimension.
 * Past `limit` rows the long tail folds into one line, "and 38 others – $1,204". Legend chips hide segment values, so
 * with segment = kind they filter the rows by kind.
 *   · the rows are a listbox, one tab stop: ↑ / ↓ / Home / End move; Enter, Space or a click opens the row
 *     (tc-row-open) and, unless that's prevented, picks or clears it as the filter (tc-slice-select)
 * The element passes its `static ui` prefix ("bc"), so the markup and the CSS below are named after it.
 */

export type BreakdownView = "bars" | "ranked";
/** Details of tc-slice-select: the slice dimension and the picked value, or null when cleared */
export type BreakdownSliceSelect = { dimension: string; selected: string | null };
/** Details of tc-row-open: the row's slice value and its total in the current measure */
export type BreakdownRowOpen = { dimension: string; value: string; total: number };

type Rec = Record<string, string | number>;
type Measure = { label: string; unit: string; field?: string; currency?: string; format?: Intl.NumberFormatOptions };
type Dim = { key: string; label: string; values: string[] };

/** What the ranked view needs of its element */
export interface RankedHost extends ReactiveControllerHost, HTMLElement {
  heading: string;
  records: Rec[];
  previous: Rec[] | null;
  limit: number;
  trend: string | undefined;
  selected: string | null;
  dimensions: Dim[];
}

/** What the element has already worked out for this render */
export type RankedFrame = {
  measure: Measure;
  slice: Dim;
  segment: Dim | null;
  segValues: string[];
  hidden: Set<string>;
  fmt: (n: number) => string;
  color: (segment: string, i: number) => string;
  icon: (value: string) => unknown;
};

const INTEGER = new Intl.NumberFormat("en-US");
const PCT = (v: number) => new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: v > 0 && v < 0.01 ? 1 : 0 }).format(v);

/** A measure's number format: its `currency` and `format` options, or whole numbers and one decimal */
export function measureFormat(m: Pick<Measure, "currency" | "format">): (n: number) => string {
  if (m.currency || m.format) {
    try {
      const nf = new Intl.NumberFormat("en-US", { ...(m.currency ? { style: "currency", currency: m.currency, maximumFractionDigits: 0 } : {}), ...m.format });
      return (n) => nf.format(n);
    } catch {
      /* an unknown currency: plain numbers */
    }
  }
  return (n) => (Number.isInteger(n) ? INTEGER.format(n) : n.toFixed(1));
}

/** The change on the period before, in words: "Up 12%", "Down 8%", "About the same", "New"; "" with nothing to compare */
export function changeWords(now: number, before: number | null): string {
  if (before === null) return "";
  if (before <= 0) return now > 0 ? "New" : "";
  const d = (now - before) / before;
  if (Math.abs(d) < 0.005) return "About the same";
  return `${d > 0 ? "Up" : "Down"} ${PCT(Math.abs(d))}`;
}

export type RankedRow = { value: string; total: number; cells: Record<string, number>; previous: number | null; trend: number[] | null };

/** Each slice value's total (hidden segments left out), biggest first; values worth nothing are dropped */
export function rankRows(host: Pick<RankedHost, "records" | "previous" | "trend" | "dimensions">, f: Pick<RankedFrame, "measure" | "slice" | "segment" | "hidden">): RankedRow[] {
  const { measure, slice, segment, hidden } = f;
  const trendDim = host.trend ? host.dimensions.find((d) => d.key === host.trend) : undefined;
  const amount = (r: Rec) => (measure.field ? Number(r[measure.field]) || 0 : 1);
  const counts = (r: Rec) => !segment || !hidden.has(String(r[segment.key]));
  const sum = (list: Rec[], v: string) => list.reduce((n, r) => (String(r[slice.key]) === v && counts(r) ? n + amount(r) : n), 0);
  return slice.values
    .map((value) => {
      const cells: Record<string, number> = {};
      let total = 0;
      for (const r of host.records) {
        if (String(r[slice.key]) !== value || !counts(r)) continue;
        const seg = segment ? String(r[segment.key]) : "All";
        cells[seg] = (cells[seg] ?? 0) + amount(r);
        total += amount(r);
      }
      const trend = trendDim ? trendDim.values.map((t) => host.records.reduce((n, r) => (String(r[slice.key]) === value && String(r[trendDim.key]) === t && counts(r) ? n + amount(r) : n), 0)) : null;
      return { value, total, cells, previous: host.previous ? sum(host.previous, value) : null, trend };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
}

/** The ranked list's roving tab stop, keys and actions */
export class RankedList implements ReactiveController {
  /** The row holding the tab stop */
  active: string | null = null;
  private rows: string[] = [];
  constructor(private host: RankedHost) {
    host.addController(this);
  }
  hostConnected() {}

  private stop() {
    const sel = this.host.selected;
    return this.active && this.rows.includes(this.active) ? this.active : sel && this.rows.includes(sel) ? sel : (this.rows[0] ?? null);
  }

  /** Opens a row; unless tc-row-open is prevented, picks it as the filter (or clears it when it was picked) */
  activate(dimension: string, row: RankedRow) {
    const fire = <T>(name: string, detail: T) => this.host.dispatchEvent(new CustomEvent<T>(name, { detail, bubbles: true, composed: true, cancelable: true }));
    this.active = row.value;
    if (!fire<BreakdownRowOpen>("tc-row-open", { dimension, value: row.value, total: row.total })) return this.host.requestUpdate();
    const next = this.host.selected === row.value ? null : row.value;
    if (fire<BreakdownSliceSelect>("tc-slice-select", { dimension, selected: next })) this.host.selected = next;
    this.host.requestUpdate();
  }

  private onKey = (e: KeyboardEvent) => {
    const row = (e.target as Element).closest<HTMLElement>("[data-value]");
    if (!row || e.altKey || e.ctrlKey || e.metaKey) return;
    const at = this.rows.indexOf(row.dataset.value!);
    const last = this.rows.length - 1;
    const to = ({ ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    this.active = this.rows[to];
    this.host.requestUpdate();
    (row.parentElement?.children[to] as HTMLElement | undefined)?.focus();
  };

  /** The ranked rows, the long-tail line, or the empty line */
  render(p: string, f: RankedFrame): TemplateResult {
    const host = this.host;
    const all = rankRows(host, f);
    const shown = all.slice(0, Math.max(1, Math.floor(host.limit) || 1));
    const rest = all.slice(shown.length);
    const grand = all.reduce((n, r) => n + r.total, 0);
    const restTotal = rest.reduce((n, r) => n + r.total, 0);
    this.rows = shown.map((r) => r.value);
    const stop = this.stop();
    const sel = host.selected;
    const unit = f.measure.unit ? ` ${f.measure.unit}` : "";
    const segs = f.segValues.map((seg, i) => ({ seg, i })).filter(({ seg }) => !f.hidden.has(seg));
    if (!shown.length) return html`<p class=${`ui-${p}__empty`}>Nothing to rank yet.</p>`;
    return html`<ol class=${`ui-${p}__ranked`} role="listbox" aria-label="${host.heading}, ranked by ${f.measure.label.toLowerCase()}" @keydown=${this.onKey}>
        ${repeat(
          shown,
          (r) => r.value,
          (r, i) => {
            const share = grand > 0 ? r.total / grand : 0;
            const change = changeWords(r.total, r.previous);
            const dir = change.startsWith("Up") ? "up" : change.startsWith("Down") ? "down" : "flat";
            const sr = [`${i + 1}. ${r.value}`, `${f.fmt(r.total)}${unit}, ${PCT(share)} of the total`, change ? `${change} on the period before` : ""].filter(Boolean).join("; ");
            return html`<li
              class=${`ui-${p}__rank-row`}
              role="option"
              data-value=${r.value}
              aria-selected=${sel === r.value ? "true" : "false"}
              tabindex=${stop === r.value ? 0 : -1}
              ?data-dim=${sel !== null && sel !== r.value}
              @focus=${() => (this.active = r.value)}
              @click=${() => this.activate(f.slice.key, r)}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                this.activate(f.slice.key, r);
              }}
            >
              <span class=${`ui-${p}__rank`} aria-hidden="true">${i + 1}</span>
              <span class=${`ui-${p}__rank-name`} aria-hidden="true">${f.icon(r.value)}<span>${r.value}</span></span>
              <span class=${`ui-${p}__share`} aria-hidden="true">
                <span class=${`ui-${p}__track`}>
                  <span class=${`ui-${p}__fill`} style=${styleMap({ inlineSize: `${Math.min(1, share) * 100}%` })}>
                    ${segs.filter(({ seg }) => r.cells[seg]).map(({ seg, i: k }) => html`<span style=${styleMap({ flexGrow: String(r.cells[seg]), background: f.color(seg, k) })}></span>`)}
                  </span>
                </span>
                <span class=${`ui-${p}__pct`}>${PCT(share)}</span>
              </span>
              <span class=${`ui-${p}__amount`} aria-hidden="true">
                <span class=${`ui-${p}__amount-num`}>${f.fmt(r.total)}</span>
                ${change ? html`<span class=${`ui-${p}__change`} data-dir=${dir}><span class=${`ui-${p}__mark`}>${dir === "up" ? "▲" : dir === "down" ? "▼" : "●"}</span>${change}</span>` : nothing}
              </span>
              ${r.trend ? html`<tc-sparkline class=${`ui-${p}__spark`} aria-hidden="true" .values=${r.trend} markers="none"></tc-sparkline>` : nothing}
              <span class="tc-sr-only">${sr}</span>
            </li>`;
          },
        )}
      </ol>
      ${rest.length ? html`<p class=${`ui-${p}__tail`}>and ${rest.length} ${rest.length === 1 ? "other" : "others"} – ${f.fmt(restTotal)}${unit}</p>` : nothing}`;
  }
}

/** The ranked view's CSS, named after the element's prefix */
export const rankedCss = (p: string) => {
  const ui = `[data-ui="${p}"]`;
  const clean = `:where([data-look="clean"], [data-look="clean"] *)`;
  return /* css */ `
${ui} [hidden] { display: none !important; }
.ui-${p}__ranked { margin: 0; padding: var(--tc-space-1-5); list-style: none; }
${clean}.ui-${p}__ranked { padding: var(--tc-space-1) var(--tc-space-2) var(--tc-space-2); }
.ui-${p}__rank-row { display: grid; grid-template-columns: var(--tc-space-6) minmax(0, 1.4fr) minmax(0, 1fr) minmax(88px, auto) 64px; align-items: center; gap: var(--tc-space-3); min-height: var(--tc-control-h-sm); padding: var(--tc-space-2-5); border-radius: var(--tc-radius-md); cursor: pointer; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${p}__rank-row + .ui-${p}__rank-row { box-shadow: 0 calc(-1 * var(--tc-hairline)) 0 var(--tc-divider); }
.ui-${p}__rank-row:hover { background: var(--tc-fill-subtle); }
.ui-${p}__rank-row[aria-selected="true"] { background: var(--tc-fill-default); }
/* Another row is the filter: the other rows' bars and sparklines fade, their text stays readable */
.ui-${p}__rank-row[data-dim] :is(.ui-${p}__fill, .ui-${p}__spark) { opacity: 0.4; }
${ui} .ui-${p}__rank-row:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-${p}__rank { font-size: var(--tc-font-size-sm); text-align: right; color: var(--tc-text-muted); }
.ui-${p}__rank-name { display: inline-flex; align-items: center; gap: var(--tc-space-2); min-width: 0; font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-${p}__rank-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-${p}__share { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.ui-${p}__track { flex: 1; display: block; min-width: var(--tc-space-6); height: var(--tc-meter-h); border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); overflow: hidden; }
.ui-${p}__fill { display: flex; height: 100%; transition: inline-size var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-${p}__fill > span { flex-basis: 0; min-width: 2px; }
.ui-${p}__pct { min-width: 3em; font-size: var(--tc-font-size-sm); text-align: right; color: var(--tc-text-secondary); }
.ui-${p}__amount { display: grid; justify-items: end; white-space: nowrap; }
.ui-${p}__amount-num { font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.ui-${p}__change { display: inline-flex; align-items: center; gap: var(--tc-space-1); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); }
.ui-${p}__change[data-dir="up"] { color: var(--tc-status-warning-fg); }
.ui-${p}__change[data-dir="down"] { color: var(--tc-status-success-fg); }
.ui-${p}__mark { font-size: var(--tc-font-size-2xs); }
.ui-${p}__spark { display: block; width: 64px; }
.ui-${p}__tail, .ui-${p}__empty { margin: 0; padding: var(--tc-space-2-5) var(--tc-space-4) var(--tc-space-3); border-top: var(--tc-hairline) solid var(--tc-divider); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-${p}__empty { padding-block: var(--tc-space-6); border-top: 0; text-align: center; }
@container (max-width: 520px) {
  .ui-${p}__rank-row { grid-template-columns: var(--tc-space-6) minmax(0, 1fr) auto; }
  .ui-${p}__share { grid-column: 2 / -1; grid-row: 2; }
  .ui-${p}__spark { display: none; }
}
@media (forced-colors: active) {
  .ui-${p}__fill > span { forced-color-adjust: none; }
  .ui-${p}__rank-row[aria-selected="true"] { outline: 2px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-${p}__rank-row, .ui-${p}__fill { transition: none; }
}
`;
};
