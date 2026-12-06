import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { RowWindowController } from "./controllers";

/*
 * What <tc-facet-sidebar> keeps out of its module: its stylesheet; Clean's one line of chips (as many as fit, "+N" for
 * the rest – measured from a hidden copy); the row windows of long facets (only the options near the viewport are
 * drawn) with ↑ / ↓ / Home / End across a facet's options; the hidden inputs a form submits; and the key hints row.
 * Each helper takes the element's `static ui` prefix ("fct"), so the markup stays the element's own.
 */

type Host = ReactiveControllerHost & HTMLElement;

/** A chip: what it says, and how to take it away */
export type FacetChip = { key: string; label: string; remove: () => void };

/** Gap between Clean's chips, in px – var(--tc-space-1) */
const CHIP_GAP = 4;

/** Clean: how many chips fit on the one line; "+N" shows them all (wrapping) until pressed again */
export class ChipLineController implements ReactiveController {
  fit = Infinity;
  all = false;
  private placedFor = "";
  private ro?: ResizeObserver;

  constructor(
    private host: Host,
    private ui: string,
  ) {
    host.addController(this);
  }

  hostDisconnected() {
    this.ro?.disconnect();
    this.ro = undefined;
    this.placedFor = "";
  }

  /** After each update: on a one-line row (`on`), measure again whenever the chips (`key`) change or the row resizes */
  sync(on: boolean, key: string) {
    const want = on && !this.all ? `|${key}` : "";
    if (want === this.placedFor) return;
    this.placedFor = want;
    this.ro?.disconnect();
    this.ro = undefined;
    const row = this.host.querySelector<HTMLElement>(`.ui-${this.ui}__chips`);
    if (!want || !row) return;
    this.place();
    if (typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(() => this.place());
      this.ro.observe(row);
    }
  }

  toggle() {
    this.all = !this.all;
    this.host.requestUpdate();
  }

  private place() {
    const row = this.host.querySelector<HTMLElement>(`.ui-${this.ui}__chips`);
    const list = this.host.querySelector<HTMLElement>(`.ui-${this.ui}__measure`);
    if (!row || !list) return;
    const widths = [...list.children].map((el) => (el as HTMLElement).offsetWidth + CHIP_GAP);
    const more = widths.pop() ?? 0;
    const style = getComputedStyle(row);
    const room = row.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0) + CHIP_GAP;
    let used = 0;
    let n = 0;
    for (; n < widths.length; n++) {
      const rest = n + 1 < widths.length ? more : 0;
      if (used + widths[n] + rest > room) break;
      used += widths[n];
    }
    if (n !== this.fit) {
      this.fit = n;
      this.host.requestUpdate();
    }
  }
}

const xIcon = svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`;

/** The filters in use as chips. Standard wraps them onto as many lines as they need; Clean (`line`) keeps one line */
export function facetChips(ui: string, chips: FacetChip[], line: ChipLineController | null) {
  if (!chips.length) return nothing;
  const c = `ui-${ui}`;
  const wrap = !line || line.all;
  const shown = wrap ? chips : chips.slice(0, line.fit);
  const hidden = wrap ? [] : chips.slice(line.fit);
  const said = hidden.map((x) => x.label).join(", ");
  return html`<div class=${`${c}__chip-line`}>
    ${line
      ? html`<div class=${`${c}__measure`} aria-hidden="true">
          ${chips.map((x) => html`<span class=${`${c}__chip`}><b>${x.label}</b><i class=${`${c}__chip-xg`}></i></span>`)}
          <span class=${`${c}__chip ${c}__chip-more`}>+99</span>
        </div>`
      : nothing}
    <ul class=${`${c}__chips`} aria-label="Filters in use" ?data-wrap=${!!line && line.all}>
      ${shown.map(
        (x) => html`<li class=${`${c}__chip`}>
          <span title=${ifDefined(line ? x.label : undefined)}>${x.label}</span>
          <button type="button" class=${`${c}__chip-x`} @click=${x.remove}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${xIcon}</svg><span class="tc-sr-only">Remove ${x.label}</span>
          </button>
        </li>`,
      )}
      ${line && (hidden.length || (line.all && chips.length > 1))
        ? html`<li>
            <button type="button" class=${`${c}__chip ${c}__chip-more`} aria-expanded=${line.all ? "true" : "false"} title=${ifDefined(line.all ? undefined : said)} @click=${() => line.toggle()}>
              ${line.all ? "Show less" : html`${keyed(hidden.length, html`<span aria-hidden="true">+${hidden.length}</span>`)}<span class="tc-sr-only">Show ${hidden.length} more: ${said}</span>`}
            </button>
          </li>`
        : nothing}
    </ul>
  </div>`;
}

/** A facet with more options than this draws only the ones near the viewport */
export const FACET_WINDOW_FROM = 60;

/**
 * The row windows of long facets – one per facet id – and ↑ / ↓ / Home / End across a facet's options, rendered or
 * not: the option the keyboard moves to is brought into its window first, then focused. The option with focus stays
 * drawn while it's scrolled away.
 */
export class FacetWindows implements ReactiveController {
  private wins = new Map<string, RowWindowController>();
  /** The option with focus, by facet id and index */
  private focused: { id: string; i: number } | null = null;
  private pending: { id: string; i: number } | null = null;

  constructor(
    private host: Host,
    private ui: string,
  ) {
    host.addController(this);
  }

  /** In willUpdate: a window for each facet in `counts` (facet id → how many options it lists now) that's long enough to need one */
  sync(counts: Map<string, () => number>) {
    for (const [id, win] of this.wins)
      if (!counts.has(id)) {
        this.host.removeController(win);
        win.hostDisconnected();
        this.wins.delete(id);
      }
    for (const [id, count] of counts)
      if (!this.wins.has(id))
        this.wins.set(
          id,
          new RowWindowController(this.host, {
            count,
            body: () => this.list(id),
            rowSelector: `.ui-${this.ui}__option`,
            from: FACET_WINDOW_FROM,
            overscan: 20,
            rowHeight: 32,
          }),
        );
    for (const win of this.wins.values()) win.compute();
  }

  private list(id: string) {
    return this.host.querySelector<HTMLElement>(`.ui-${this.ui}__options[data-list="${CSS.escape(id)}"]`);
  }

  /** The options to draw – all of them, or for a long facet the window plus the one with focus – with spacers for the rest */
  rows<T>(id: string, items: T[], row: (item: T, i: number) => TemplateResult): TemplateResult[] {
    const win = this.wins.get(id);
    if (!win?.virtual) return items.map(row);
    const keep = [this.focused, this.pending].filter((k) => k?.id === id && (k.i < win.start || k.i >= win.end) && k.i < items.length).map((k) => k!.i);
    const shown = [...new Set([...keep, ...Array.from({ length: win.end - win.start }, (_, k) => win.start + k)])].sort((a, b) => a - b);
    const out: TemplateResult[] = [];
    const spacer = (n: number) => out.push(html`<div class=${`ui-${this.ui}__spacer`} aria-hidden="true" style=${`height: ${n * win.rowHeight}px`}></div>`);
    let at = 0;
    for (const n of shown) {
      if (n > at) spacer(n - at);
      out.push(row(items[n], n));
      at = n + 1;
    }
    if (items.length > at) spacer(items.length - at);
    return out;
  }

  /** focusin / focusout on a facet's options: remember which one has focus */
  track = (e: FocusEvent) => {
    const opt = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    const list = (e.currentTarget as HTMLElement).dataset.list!;
    if (e.type === "focusin" && opt) this.focused = { id: list, i: Number(opt.dataset.index) };
    else if (e.type === "focusout" && !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) this.focused = null;
  };

  /** ↑ / ↓ / Home / End on a facet's options (checkboxes; radios keep the browser's own arrows) */
  key = (e: KeyboardEvent, count: number) => {
    const opt = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    if (!opt || e.altKey || e.ctrlKey || e.metaKey) return;
    const i = Number(opt.dataset.index);
    const to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : null;
    if (to === null) return;
    e.preventDefault();
    this.pending = { id: (e.currentTarget as HTMLElement).dataset.list!, i: Math.max(0, Math.min(count - 1, to)) };
    this.host.requestUpdate();
  };

  hostUpdated() {
    const p = this.pending;
    if (!p) return;
    const input = this.list(p.id)?.querySelector<HTMLElement>(`[data-index="${p.i}"] input`);
    if (input) {
      this.pending = null;
      input.focus();
      input.scrollIntoView?.({ block: "nearest" });
    } else if (this.wins.get(p.id)?.virtual) this.wins.get(p.id)!.reveal(p.i);
    else this.pending = null;
  }
}

/** With `name`, what the surrounding form submits: one hidden input per [path, value] – the path is the brackets
 *  after the name, e.g. "[kind]" for each picked option, "[pages][min]" / "[pages][max]" for a range in use,
 *  "[when][from]" / "[when][to]" for a date */
export function facetInputs(name: string, entries: [string, string][]) {
  if (!name) return nothing;
  return entries.map(([path, value]) => html`<input type="hidden" name=${`${name}${path}`} .value=${value} />`);
}

/** The keyboard hints – Standard: in the tray under the card · Clean: the card's last row */
export const facetHints = (ui: string) =>
  html`<div class=${`ui-${ui}__hints`} aria-hidden="true">
    <span class=${`ui-${ui}__hint`}><kbd>↑</kbd><kbd>↓</kbd><span>to move</span></span>
    <span class=${`ui-${ui}__hint`}><kbd>Space</kbd><span>to pick</span></span>
  </div>`;

/** <tc-facet-sidebar>'s styles */
export const facetCss = /* css */ `
:where([data-look="standard"], [data-look="clean"], [data-look="standard"] *, [data-look="clean"] *)[data-ui="fct"] {
  --tc-fct-thumb: var(--tc-space-4);
  position: relative;
  box-sizing: border-box;
  display: block;
  width: 100%;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
/* Standard: a gray tray holding a white card. Clean: one white card */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="fct"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *).ui-fct__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="fct"] { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__card { border-top: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="fct"] *, [data-ui="fct"] *::before, [data-ui="fct"] *::after { box-sizing: border-box; }
:where([data-ui="fct"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="fct"] :is(button, [tabindex]):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
:where([data-ui="fct"]) :is(h4, p, ul) { margin: 0; padding: 0; }
[data-ui="fct"] ul { list-style: none; }
[data-ui="fct"] svg { display: block; flex: none; }
.ui-fct__clear { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-accent-text); }
.ui-fct__clear:hover { text-decoration: underline; text-underline-offset: var(--tc-space-0-5); }
/* ----- The search box, above the filters: a white field the size of the page's own, not a facet's sunken one ----- */
.ui-fct__query { margin: var(--tc-space-3) var(--tc-space-3) 0; }
.ui-fct__query + .ui-fct__chip-line .ui-fct__chips { padding-top: var(--tc-space-2); }
.ui-fct__query .ui-fct__search-input { height: var(--tc-field-h); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font-size: var(--tc-field-font-size); }
.ui-fct__query .ui-fct__search-input:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-fct__query .ui-fct__search-input:focus-visible { box-shadow: var(--tc-field-shadow-focus); }
/* ----- Chips ----- */
.ui-fct__chips { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); padding: var(--tc-space-3) var(--tc-space-3) var(--tc-space-1); }
.ui-fct__chip { display: inline-flex; align-items: center; gap: var(--tc-space-0-5); min-height: var(--tc-pill-h-lg); padding: 0 var(--tc-space-0-5) 0 var(--tc-space-2-5); border-radius: var(--tc-radius-full); background: var(--tc-fill-selected); font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); animation: ui-fct-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-fct__chip-x { display: grid; place-items: center; width: var(--tc-space-5); height: var(--tc-space-5); border-radius: var(--tc-radius-full); color: var(--tc-icon-muted); }
.ui-fct__chip-x:hover { background: var(--tc-fill-strong); color: var(--tc-text-primary); }
/* ----- Facets ----- */
.ui-fct__facet { padding: 0 var(--tc-space-2); }
.ui-fct__facet + .ui-fct__facet { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-fct__toggle { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; min-height: var(--tc-control-h-md); padding: var(--tc-space-1) var(--tc-space-1-5); border-radius: var(--tc-menu-item-radius); text-align: left; }
.ui-fct__toggle:hover { background: var(--tc-menu-item-hover); }
.ui-fct__facet-name { flex: 1; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-fct__badge { display: inline-grid; place-items: center; min-width: var(--tc-space-5); height: var(--tc-pill-h); padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-full); background: var(--tc-accent); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-on-accent); font-variant-numeric: tabular-nums; }
.ui-fct__chevron { color: var(--tc-icon-muted); transition: transform var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-fct__facet:not([data-open]) .ui-fct__chevron { transform: rotate(-90deg); }
.ui-fct__body { display: grid; gap: var(--tc-space-1); padding: 0 var(--tc-space-1-5) var(--tc-space-3); }
/* Search within a long facet */
.ui-fct__search { position: relative; display: block; margin-bottom: var(--tc-space-1); }
.ui-fct__search-icon { position: absolute; top: 50%; left: var(--tc-space-2-5); color: var(--tc-icon-muted); transform: translateY(-50%); pointer-events: none; }
.ui-fct__search-input { width: 100%; height: var(--tc-control-h-sm); padding: 0 var(--tc-field-px) 0 calc(var(--tc-space-2-5) + var(--tc-space-5)); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-fill-subtle); font: inherit; font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); outline: none; }
.ui-fct__search-input::placeholder { color: var(--tc-text-placeholder); }
.ui-fct__search-input::-webkit-search-cancel-button { display: none; }
.ui-fct__search-input:focus-visible { background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow-focus); }
/* Options */
.ui-fct__options { display: grid; grid-template-columns: minmax(0, 1fr); }
.ui-fct__option-label { display: flex; align-items: center; gap: var(--tc-space-2-5); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1); border-radius: var(--tc-menu-item-radius); font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); cursor: pointer; }
.ui-fct__option-label:hover { background: var(--tc-menu-item-hover); }
.ui-fct__option-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fct__option-count { flex: none; font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
/* An option no result has: dimmed with colour, still pickable */
.ui-fct__option[data-empty] .ui-fct__option-text { color: var(--tc-text-muted); }
.ui-fct__box { display: grid; flex: none; }
.ui-fct__box > * { grid-area: 1 / 1; }
.ui-fct__box input { width: var(--tc-space-4); height: var(--tc-space-4); margin: 0; border-radius: var(--tc-radius-xs); background: var(--tc-surface-control); box-shadow: inset 0 0 0 1px var(--tc-border-control); appearance: none; cursor: pointer; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-fct__box[data-type="radio"] input { border-radius: var(--tc-radius-full); }
.ui-fct__box input:hover { box-shadow: inset 0 0 0 1px var(--tc-border-control-hover); }
.ui-fct__box input:checked { background: var(--tc-surface-inverse); box-shadow: inset 0 0 0 1px var(--tc-surface-inverse); }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__box input:checked { background: var(--tc-accent); box-shadow: inset 0 0 0 1px var(--tc-accent); }
.ui-fct__box input:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-fct__tick { place-self: center; width: var(--tc-space-3); height: var(--tc-space-3); fill: none; stroke: var(--tc-text-on-inverse); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 24; stroke-dashoffset: 24; pointer-events: none; transition: stroke-dashoffset var(--tc-duration-moderate) var(--tc-ease-move); }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__tick { stroke: var(--tc-text-on-accent); }
.ui-fct__box input:checked + .ui-fct__tick { stroke-dashoffset: 0; }
.ui-fct__dot { place-self: center; width: var(--tc-space-1-5); height: var(--tc-space-1-5); border-radius: var(--tc-radius-full); background: var(--tc-text-on-inverse); transform: scale(0); pointer-events: none; transition: transform var(--tc-duration-fast) var(--tc-ease-move); }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__dot { background: var(--tc-text-on-accent); }
.ui-fct__box input:checked + .ui-fct__dot { transform: scale(1); }
.ui-fct__more { justify-self: start; margin-top: var(--tc-space-0-5); padding: var(--tc-space-0-5) var(--tc-space-1); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-accent-text); }
.ui-fct__more:hover { text-decoration: underline; text-underline-offset: var(--tc-space-0-5); }
.ui-fct__none { padding: var(--tc-space-2) var(--tc-space-1); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
/* ----- Range and date ----- */
.ui-fct__range { display: grid; gap: var(--tc-space-3); padding-top: var(--tc-space-2); }
.ui-fct__slider { position: relative; height: var(--tc-fct-thumb); margin: 0 calc(var(--tc-fct-thumb) / 2); touch-action: none; cursor: pointer; }
.ui-fct__track { position: absolute; top: 50%; left: 0; right: 0; height: var(--tc-meter-h); border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); transform: translateY(-50%); }
.ui-fct__fill { position: absolute; top: 0; bottom: 0; border-radius: inherit; background: var(--tc-accent); }
.ui-fct__thumb { position: absolute; top: 50%; width: var(--tc-fct-thumb); height: var(--tc-fct-thumb); border-radius: var(--tc-radius-full); background: var(--tc-switch-knob-bg); box-shadow: var(--tc-shadow-control), 0 0 0 1px var(--tc-border-control); transform: translate(-50%, -50%); cursor: grab; touch-action: none; }
.ui-fct__thumb:active { cursor: grabbing; }
.ui-fct__nums { display: grid; grid-template-columns: 1fr 1fr; gap: var(--tc-space-2); }
.ui-fct__num { position: relative; display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-fct__num-label { font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); }
.ui-fct__num input { width: 100%; min-width: 0; height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; outline: none; }
.ui-fct__num input:focus-visible { box-shadow: var(--tc-field-shadow-focus); }
.ui-fct__num input::-webkit-calendar-picker-indicator { opacity: 0.5; cursor: pointer; }
.ui-fct__unit { position: absolute; right: var(--tc-space-6); bottom: calc((var(--tc-control-h-sm) - var(--tc-line-height-normal) * var(--tc-font-size-xs)) / 2); font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); pointer-events: none; }
@keyframes ui-fct-in { from { opacity: 0; transform: scale(0.96); } }
@media (forced-colors: active) {
  .ui-fct__box input { border: 1px solid ButtonText; }
  .ui-fct__box input:checked { background: Highlight; }
  .ui-fct__tick { stroke: HighlightText; }
  .ui-fct__fill { background: Highlight; }
  .ui-fct__thumb { border: 1px solid ButtonText; }
}
/* ----- Clean: the chips on one line – as many as fit, "+N" for the rest ----- */
.ui-fct__chip-line { position: relative; }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__chips { flex-wrap: nowrap; gap: var(--tc-space-1); overflow: hidden; }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__chips[data-wrap] { flex-wrap: wrap; }
.ui-fct__chip > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-fct__chip { flex: none; max-width: 100%; }
.ui-fct__measure { position: absolute; top: 0; left: 0; display: flex; gap: var(--tc-space-1); width: max-content; visibility: hidden; pointer-events: none; }
.ui-fct__measure b { font-weight: inherit; white-space: nowrap; }
.ui-fct__chip-xg { width: var(--tc-space-5); height: var(--tc-space-5); }
.ui-fct__chip-more { padding: 0 var(--tc-space-2-5); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
.ui-fct__chip-more:hover { color: var(--tc-text-primary); }
/* A long facet, windowed: only the options near the viewport are drawn; spacers hold the rest of the height */
.ui-fct__spacer { pointer-events: none; }
/* ----- The keyboard hints: Standard in the tray under the card, Clean the card's last row ----- */
.ui-fct__hints { display: flex; justify-content: space-between; gap: var(--tc-space-3); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); }
:where([data-look="standard"], [data-look="standard"] *).ui-fct__hints { padding: var(--tc-space-2-5) var(--tc-space-2) var(--tc-space-1); }
:where([data-look="clean"], [data-look="clean"] *).ui-fct__hints { align-items: center; height: var(--tc-control-h-md); padding: 0 var(--tc-space-3); border-top: var(--tc-hairline) solid var(--tc-divider); color: var(--tc-text-muted); }
.ui-fct__hint { display: inline-flex; align-items: center; gap: var(--tc-space-1); white-space: nowrap; }
.ui-fct__hint kbd { display: inline-grid; place-items: center; min-width: var(--tc-kbd-h); height: var(--tc-kbd-h); padding: 0 var(--tc-kbd-px); border-radius: var(--tc-kbd-radius); background: var(--tc-kbd-bg); box-shadow: var(--tc-kbd-shadow); font-family: inherit; font-size: var(--tc-kbd-font-size); line-height: var(--tc-kbd-h); font-weight: var(--tc-kbd-font-weight); color: var(--tc-kbd-fg); }
@container (max-width: 260px) { .ui-fct__hints { display: none; } }
@media (prefers-reduced-motion: reduce) {
  [data-ui="fct"] *, [data-ui="fct"] *::before, [data-ui="fct"] *::after { animation: none !important; transition: none !important; }
}
`;
