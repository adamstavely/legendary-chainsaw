import { html, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { ChipLineController, FACET_WINDOW_FROM, FacetWindows, facetChips, facetCss, facetHints, facetInputs } from "./internal/facets";

/*
 * <tc-facet-sidebar> – the filters beside search results, each with how many results it would leave. Facets are
 * sections that fold: checkboxes (any of), radios (one of), a range with two thumbs and number fields, or a from–to
 * date. The filters in use sit on top as chips, each removable, with Clear all.
 *   · an option no result has (count 0) is dimmed but still pickable, and a picked one never dims
 *   · a facet shows `show-count` options (5) and "Show 7 more"; one with more than 8 has its own search box
 *   · every change fires a cancelable tc-value-change ({ value, facet }) with the whole value as it will be – prevent
 *     it and update `value` yourself to keep the filters in the URL or a store
 *   · the range's thumbs are sliders: arrow keys step, Shift for ten steps, Home / End to the ends, or drag
 *   · `search-label` adds a search box above the filters, for the results' own text: each keystroke fires
 *     tc-query-change ({ query }) and the page does the searching; Clear all empties it too
 *   · ↑ / ↓ / Home / End move across a checkbox facet's options; a facet listing more than 60 draws only the ones
 *     near the viewport (RowWindowController)
 *   · with `name`, the filters are submitted with the surrounding form as hidden inputs: `name[facetId]` per picked
 *     option, `name[facetId][min]` / `[max]` for a range, `name[facetId][from]` / `[to]` for a date
 *   · Clean keeps the chips on one line – as many as fit, "+N" for the rest; `hints` adds a row of key hints
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-facet-sidebar .facets=${[{ id: "kind", label: "Kind", type: "checkbox", options: [{ value: "doc", label: "Documents", count: 12 }] }]}></tc-facet-sidebar>
 */

export type FacetOption = { value: string; label: string; count?: number };
export type Facet = {
  id: string;
  label: string;
  type: "checkbox" | "radio" | "range" | "date";
  /** The choices, for checkbox and radio */
  options?: FacetOption[];
  /** The range's ends */
  min?: number;
  max?: number;
  /** The range's step (1) */
  step?: number;
  /** Put in front of the facet's chips, e.g. "Score: " → "Score: 80–90"; a range or date chip uses it in place of "Label: " */
  chipPrefix?: string;
  /** What the range counts, after its numbers: "px", "pages", "%" */
  unit?: string;
};
/** A facet's value: the picked options, a [low, high] range, or a from–to date (yyyy-mm-dd) */
export type FacetValue = string[] | [number, number] | { from?: string; to?: string };
export type FacetValues = Record<string, FacetValue>;

/** Details of the events */
export type FacetValueChange = { value: FacetValues; facet: string };
export type FacetCollapsedChange = { collapsed: string[] };
export type FacetQueryChange = { query: string };

let uidCount = 0;
const SEARCH_OVER = 8;

/* sliders-horizontal, chevron-down, x, search, check: Lucide (ISC, lucide.dev) */
const filterGlyph = svg`<line x1="21" x2="14" y1="4" y2="4"></line><line x1="10" x2="3" y1="4" y2="4"></line><line x1="21" x2="12" y1="12" y2="12"></line><line x1="8" x2="3" y1="12" y2="12"></line><line x1="21" x2="16" y1="20" y2="20"></line><line x1="12" x2="3" y1="20" y2="20"></line><line x1="14" x2="14" y1="2" y2="6"></line><line x1="8" x2="8" y1="10" y2="14"></line><line x1="16" x2="16" y1="18" y2="22"></line>`;
const lucide = (size: number, body: ReturnType<typeof svg>, cls = "") =>
  html`<svg class=${cls || nothing} width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const chevron = () => lucide(14, svg`<path d="m6 9 6 6 6-6"></path>`, "ui-fct__chevron");
const searchIcon = () => lucide(14, svg`<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>`);
const tick = () => html`<svg class="ui-fct__tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>`;

/** Whether a facet's value narrows anything */
export function facetActive(f: Facet, v: FacetValue | undefined): boolean {
  if (v === undefined) return false;
  if (f.type === "range") {
    const [lo, hi] = v as [number, number];
    return lo > (f.min ?? 0) || hi < (f.max ?? 100);
  }
  if (f.type === "date") {
    const d = v as { from?: string; to?: string };
    return !!(d.from || d.to);
  }
  return (v as string[]).length > 0;
}

/**
 * Search filters with counts – checkbox, radio, range and date facets that fold, the filters in use as removable
 * chips with Clear all, Show more, and a search box in long facets.
 * @tag tc-facet-sidebar
 * @fires tc-value-change - A filter changed ({ value, facet }: FacetValueChange); cancelable – prevented, `value` stays as it was
 * @fires tc-collapsed-change - A facet was folded or opened ({ collapsed }: FacetCollapsedChange); cancelable – prevented, `collapsed` stays as it was
 * @fires tc-query-change - The search box's text changed ({ query }: FacetQueryChange), on every keystroke and on Clear all
 */
export class TcFacetSidebar extends TcElement {
  static override ui = "fct";

  /** The heading, and the filters' name */
  @property() accessor heading = "Filters";
  /** The facets, in order */
  @property({ attribute: false }) accessor facets: Facet[] = [];
  /** The filters in use, by facet id. Changed by the user unless tc-value-change is prevented */
  @property({ attribute: false }) accessor value: FacetValues = {};
  /** The ids of folded facets. Changed by the user unless tc-collapsed-change is prevented */
  @property({ attribute: false }) accessor collapsed: string[] = [];
  /** How many options a facet shows before "Show n more" */
  @property({ type: Number, attribute: "show-count" }) accessor showCount = 5;
  /** The language for numbers and dates, e.g. "en-GB"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** Shows a search box above the filters, labelled with this – "Search topics"; unset, there's none */
  @property({ attribute: "search-label" }) accessor searchLabel: string | undefined = undefined;
  /** The search box's text. Changed by the user, firing tc-query-change */
  @property() accessor query = "";
  /** Name for native form submission: hidden inputs named `name[facetId]` (see above); unset, nothing is submitted */
  @property() accessor name = "";
  /** Show a row of keyboard hints under the filters (Standard: in the tray; Clean: the card's last row) */
  @property({ type: Boolean }) accessor hints = false;

  @state() private accessor expanded = new Set<string>();
  @state() private accessor searches: Record<string, string> = {};
  @state() private accessor announce = "";

  private uid = `tc-fct-${++uidCount}`;
  private line = new ChipLineController(this, "fct");
  private wins = new FacetWindows(this, "fct");
  private drag: { facet: Facet; end: 0 | 1 } | null = null;
  /** Where focus goes once a removed chip (its index) or Clear all ("all") has gone – here, or when a page that controls `value` applies it */
  private refocus: number | "all" | null = null;

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("facets")) {
      const ids = new Set(this.facets.map((f) => f.id));
      this.expanded = new Set([...this.expanded].filter((id) => ids.has(id)));
    }
    // A row window for each facet long enough to need one
    this.wins.sync(new Map(this.facets.filter((f) => f.type !== "range" && f.type !== "date" && (f.options?.length ?? 0) > FACET_WINDOW_FROM).map((f) => [f.id, () => this.listOf(f).shown.length])));
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    this.line.sync(this.resolvedLook === "clean", this.chips.map((c) => c.label).join("|"));
    if (changed.has("value") && this.refocus !== null) {
      const at = this.refocus;
      this.refocus = null;
      // The chip that took its place, or the first facet
      const xs = this.querySelectorAll<HTMLElement>(".ui-fct__chip-x");
      const to = at === "all" ? null : xs[Math.min(at, xs.length - 1)];
      (to ?? this.querySelector<HTMLElement>(".ui-fct__toggle"))?.focus();
    }
  }

  /* ---------- The model ---------- */

  private facetValue(f: Facet): FacetValue {
    const v = this.value[f.id];
    if (f.type === "range") return (v as [number, number] | undefined) ?? [f.min ?? 0, f.max ?? 100];
    if (f.type === "date") return (v as { from?: string; to?: string } | undefined) ?? {};
    return (v as string[] | undefined) ?? [];
  }

  private fmt(n: number, f: Facet) {
    const s = new Intl.NumberFormat(this.locale).format(n);
    return f.unit ? (f.unit === "%" ? `${s}%` : `${s} ${f.unit}`) : s;
  }

  /** The filters in use, as chips: a picked option each, one for a range, one for a date */
  private get chips(): { facet: Facet; label: string; option?: string }[] {
    const out: { facet: Facet; label: string; option?: string }[] = [];
    for (const f of this.facets) {
      const v = this.value[f.id];
      if (!facetActive(f, v)) continue;
      if (f.type === "range") {
        const [lo, hi] = v as [number, number];
        const n = (x: number) => new Intl.NumberFormat(this.locale).format(x);
        out.push({ facet: f, label: `${f.chipPrefix ?? `${f.label}: `}${f.unit ? this.fmt(hi, f).replace(n(hi), `${n(lo)}–${n(hi)}`) : `${n(lo)}–${n(hi)}`}` });
      } else if (f.type === "date") {
        const d = v as { from?: string; to?: string };
        out.push({ facet: f, label: `${f.chipPrefix ?? `${f.label}: `}${d.from && d.to ? `${d.from} – ${d.to}` : d.from ? `from ${d.from}` : `to ${d.to}`}` });
      } else {
        for (const val of v as string[]) out.push({ facet: f, label: `${f.chipPrefix ?? ""}${f.options?.find((o) => o.value === val)?.label ?? val}`, option: val });
      }
    }
    return out;
  }

  /** What a form submits, as [path after the name, value] */
  private formEntries(): [string, string][] {
    const out: [string, string][] = [];
    for (const f of this.facets) {
      const v = this.value[f.id];
      if (!facetActive(f, v)) continue;
      if (f.type === "range") (v as [number, number]).forEach((n, i) => out.push([`[${f.id}][${i ? "max" : "min"}]`, String(n)]));
      else if (f.type === "date") {
        const d = v as { from?: string; to?: string };
        if (d.from) out.push([`[${f.id}][from]`, d.from]);
        if (d.to) out.push([`[${f.id}][to]`, d.to]);
      }
      else for (const o of v as string[]) out.push([`[${f.id}]`, o]);
    }
    return out;
  }

  /* ---------- Actions ---------- */

  private set(f: Facet, next: FacetValue | undefined, said: string) {
    const value = { ...this.value };
    if (next === undefined || !facetActive(f, next)) delete value[f.id];
    else value[f.id] = next;
    if (!this.emit<FacetValueChange>("tc-value-change", { value, facet: f.id }, { cancelable: true })) {
      this.requestUpdate();
      return false;
    }
    this.value = value;
    this.announce = said;
    return true;
  }

  private toggleOption(f: Facet, o: FacetOption) {
    const cur = this.facetValue(f) as string[];
    const on = cur.includes(o.value);
    if (f.type === "radio") this.set(f, on ? [] : [o.value], on ? `${f.label}: any` : `${f.label}: ${o.label}`);
    else this.set(f, on ? cur.filter((x) => x !== o.value) : [...cur, o.value], `${o.label} ${on ? "off" : "on"}`);
  }

  private removeChip(c: { facet: Facet; option?: string; label: string }, at: number) {
    const f = c.facet;
    const next = c.option !== undefined ? (this.facetValue(f) as string[]).filter((x) => x !== c.option) : undefined;
    // Focus goes to the chip that took its place, or the first facet, once the chip has gone (updated)
    this.refocus = at;
    this.set(f, next, `Removed ${c.label}`);
  }

  private setQuery(query: string) {
    this.query = query;
    this.emit<FacetQueryChange>("tc-query-change", { query });
  }

  private clearAll() {
    const searching = this.searchLabel !== undefined && this.query !== "";
    if (!Object.keys(this.value).length && !searching) return;
    if (searching) this.setQuery("");
    if (Object.keys(this.value).length) {
      this.refocus = "all";
      if (!this.emit<FacetValueChange>("tc-value-change", { value: {}, facet: "" }, { cancelable: true })) return;
      this.value = {};
    } else {
      this.querySelector<HTMLElement>(".ui-fct__query input")?.focus();
    }
    this.announce = searching ? "Search and filters cleared" : "All filters cleared";
  }

  private fold(f: Facet) {
    const open = !this.collapsed.includes(f.id);
    const collapsed = open ? [...this.collapsed, f.id] : this.collapsed.filter((x) => x !== f.id);
    if (!this.emit<FacetCollapsedChange>("tc-collapsed-change", { collapsed }, { cancelable: true })) return;
    this.collapsed = collapsed;
  }

  /* ---------- The range ---------- */

  private setRange(f: Facet, end: 0 | 1, raw: number) {
    const min = f.min ?? 0;
    const max = f.max ?? 100;
    const step = f.step ?? 1;
    const [lo, hi] = this.facetValue(f) as [number, number];
    let n = Math.round((Math.min(max, Math.max(min, raw)) - min) / step) * step + min;
    n = Number(n.toFixed(6));
    const next: [number, number] = end === 0 ? [Math.min(n, hi), hi] : [lo, Math.max(n, lo)];
    // Nothing changes (clamped or rounded back to where it was): the number field shows the value again
    if (next[0] === lo && next[1] === hi) {
      this.requestUpdate();
      return;
    }
    this.set(f, next, `${f.label} ${this.fmt(next[0], f)} to ${this.fmt(next[1], f)}`);
  }

  private onThumbKey(e: KeyboardEvent, f: Facet, end: 0 | 1) {
    const [lo, hi] = this.facetValue(f) as [number, number];
    const cur = end === 0 ? lo : hi;
    const step = (f.step ?? 1) * (e.shiftKey ? 10 : 1);
    const big = ((f.max ?? 100) - (f.min ?? 0)) / 10;
    const to =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? cur + step
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? cur - step
          : e.key === "PageUp"
            ? cur + big
            : e.key === "PageDown"
              ? cur - big
              : e.key === "Home"
                ? end === 0
                  ? (f.min ?? 0)
                  : lo
                : e.key === "End"
                  ? end === 1
                    ? (f.max ?? 100)
                    : hi
                  : null;
    if (to === null) return;
    e.preventDefault();
    this.setRange(f, end, to);
  }

  private onTrackPointer(e: PointerEvent, f: Facet) {
    const track = (e.currentTarget as HTMLElement).closest(".ui-fct__range")!.querySelector<HTMLElement>(".ui-fct__track")!;
    const at = (x: number) => {
      const r = track.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (x - r.left) / Math.max(1, r.width)));
      return (f.min ?? 0) + t * ((f.max ?? 100) - (f.min ?? 0));
    };
    const [lo, hi] = this.facetValue(f) as [number, number];
    const v = at(e.clientX);
    const end: 0 | 1 = Math.abs(v - lo) <= Math.abs(v - hi) ? 0 : 1;
    this.drag = { facet: f, end };
    const thumb = this.querySelectorAll<HTMLElement>(`[data-facet="${CSS.escape(f.id)}"] .ui-fct__thumb`)[end];
    thumb?.focus();
    this.setRange(f, end, v);
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture?.(e.pointerId);
    const move = (ev: PointerEvent) => this.drag && this.setRange(this.drag.facet, this.drag.end, at(ev.clientX));
    const up = () => {
      this.drag = null;
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
    e.preventDefault();
  }

  /* ---------- Rendering ---------- */

  /** A checkbox or radio facet's options: the ones its search matches, and the ones shown */
  private listOf(f: Facet) {
    const picked = this.facetValue(f) as string[];
    const all = f.options ?? [];
    const q = (this.searches[f.id] ?? "").trim().toLowerCase();
    const matching = q ? all.filter((o) => o.label.toLowerCase().includes(q)) : all;
    const open = this.expanded.has(f.id) || !!q;
    // Picked options always show, even past the cut
    const shown = open ? matching : matching.filter((o, i) => i < this.showCount || picked.includes(o.value));
    return { picked, all, q, matching, shown };
  }

  private renderChoices(f: Facet): TemplateResult {
    const { picked, all, q, matching, shown } = this.listOf(f);
    const hiddenCount = matching.length - shown.length;
    // The boxes group by this name, but stay out of any form (form= names no form): `name` submits hidden inputs instead
    const name = `${this.uid}-${f.id}`;
    const fmtCount = (n: number) => new Intl.NumberFormat(this.locale).format(n);
    return html`
      ${all.length > SEARCH_OVER
        ? html`<label class="ui-fct__search">
            <span class="ui-fct__search-icon" aria-hidden="true">${searchIcon()}</span>
            <span class="tc-sr-only">Search ${f.label}</span>
            <input
              type="search"
              class="ui-fct__search-input"
              placeholder=${`Search ${f.label.toLowerCase()}`}
              .value=${live(this.searches[f.id] ?? "")}
              @input=${(e: Event) => (this.searches = { ...this.searches, [f.id]: (e.target as HTMLInputElement).value })}
            />
          </label>`
        : nothing}
      ${shown.length
        ? html`<div
            class="ui-fct__options"
            role=${f.type === "radio" ? "radiogroup" : "group"}
            aria-label=${f.label}
            data-list=${f.id}
            @focusin=${this.wins.track}
            @focusout=${this.wins.track}
            @keydown=${(e: KeyboardEvent) => f.type !== "radio" && this.wins.key(e, shown.length)}
          >
            ${this.wins.rows(f.id, shown, (o, i) => {
              const on = picked.includes(o.value);
              return html`<div class="ui-fct__option" data-index=${i} ?data-empty=${o.count === 0 && !on}>
                <label class="ui-fct__option-label">
                  <span class="ui-fct__box" data-type=${f.type}>
                    <input type=${f.type === "radio" ? "radio" : "checkbox"} name=${name} form=${`${this.uid}-own`} .checked=${live(on)} @change=${() => this.toggleOption(f, o)} @click=${(e: Event) => {
                      // A radio that's already on turns off when clicked again – "any"
                      if (f.type === "radio" && on) {
                        e.preventDefault();
                        this.toggleOption(f, o);
                      }
                    }} />
                    ${f.type === "radio" ? html`<span class="ui-fct__dot" aria-hidden="true"></span>` : tick()}
                  </span>
                  <span class="ui-fct__option-text" title=${o.label}>${o.label}</span>
                  ${o.count !== undefined ? html`<span class="ui-fct__option-count">${fmtCount(o.count)}</span>` : nothing}
                </label>
              </div>`;
            })}
          </div>`
        : html`<p class="ui-fct__none">No ${f.label.toLowerCase()} match “${q}”.</p>`}
      ${!q && (hiddenCount > 0 || (this.expanded.has(f.id) && matching.length > this.showCount))
        ? html`<button
            type="button"
            class="ui-fct__more"
            aria-expanded=${this.expanded.has(f.id) ? "true" : "false"}
            @click=${() => {
              const next = new Set(this.expanded);
              if (next.has(f.id)) next.delete(f.id);
              else next.add(f.id);
              this.expanded = next;
            }}
          >${this.expanded.has(f.id) ? "Show less" : `Show ${hiddenCount} more`}</button>`
        : nothing}
    `;
  }

  private renderRange(f: Facet) {
    const min = f.min ?? 0;
    const max = f.max ?? 100;
    const [lo, hi] = this.facetValue(f) as [number, number];
    const pct = (n: number) => ((n - min) / Math.max(1e-9, max - min)) * 100;
    const field = (end: 0 | 1) =>
      html`<label class="ui-fct__num">
        <span class="ui-fct__num-label">${end === 0 ? "From" : "To"}</span>
        <input
          type="number"
          inputmode="decimal"
          min=${min}
          max=${max}
          step=${f.step ?? 1}
          .value=${live(String(end === 0 ? lo : hi))}
          @change=${(e: Event) => {
            // Emptied – or not a number, which a number field also reports as "" – goes back to its end of the range
            const raw = (e.target as HTMLInputElement).value.trim();
            const n = raw === "" ? (end === 0 ? min : max) : Number(raw);
            if (Number.isFinite(n)) this.setRange(f, end, n);
            else this.requestUpdate();
          }}
        />
        ${f.unit ? html`<span class="ui-fct__unit" aria-hidden="true">${f.unit}</span>` : nothing}
      </label>`;
    const thumb = (end: 0 | 1) => {
      const v = end === 0 ? lo : hi;
      return html`<span
        class="ui-fct__thumb"
        role="slider"
        tabindex="0"
        aria-label=${`${f.label}, ${end === 0 ? "lowest" : "highest"}`}
        aria-valuemin=${end === 0 ? min : lo}
        aria-valuemax=${end === 0 ? hi : max}
        aria-valuenow=${v}
        aria-valuetext=${this.fmt(v, f)}
        style=${`left:${pct(v)}%`}
        @keydown=${(e: KeyboardEvent) => this.onThumbKey(e, f, end)}
      ></span>`;
    };
    return html`<div class="ui-fct__range">
      <div class="ui-fct__slider" @pointerdown=${(e: PointerEvent) => this.onTrackPointer(e, f)}>
        <span class="ui-fct__track" aria-hidden="true"><span class="ui-fct__fill" style=${`left:${pct(lo)}%;right:${100 - pct(hi)}%`}></span></span>
        ${thumb(0)}${thumb(1)}
      </div>
      <div class="ui-fct__nums">${field(0)}${field(1)}</div>
    </div>`;
  }

  private renderDate(f: Facet) {
    const d = this.facetValue(f) as { from?: string; to?: string };
    const field = (key: "from" | "to") =>
      html`<label class="ui-fct__num">
        <span class="ui-fct__num-label">${key === "from" ? "From" : "To"}</span>
        <input
          type="date"
          .value=${live(d[key] ?? "")}
          min=${ifDefined(key === "to" && d.from ? d.from : undefined)}
          max=${ifDefined(key === "from" && d.to ? d.to : undefined)}
          @change=${(e: Event) => {
            const v = (e.target as HTMLInputElement).value || undefined;
            let next = { ...d, [key]: v };
            // Typed past the other end (the picker's min / max don't stop typing): the two swap
            if (next.from && next.to && next.from > next.to) next = { from: next.to, to: next.from };
            this.set(f, next, v ? `${f.label} ${next.from ?? ""} – ${next.to ?? ""}`.trim() : `${f.label} ${key} cleared`);
          }}
        />
      </label>`;
    return html`<div class="ui-fct__nums">${field("from")}${field("to")}</div>`;
  }

  private renderFacet(f: Facet) {
    const open = !this.collapsed.includes(f.id);
    const active = facetActive(f, this.value[f.id]);
    const n = f.type === "checkbox" || f.type === "radio" ? (this.facetValue(f) as string[]).length : active ? 1 : 0;
    const bodyId = `${this.uid}-b-${f.id}`;
    return html`<section class="ui-fct__facet" data-facet=${f.id} ?data-open=${open}>
      <h4 class="ui-fct__facet-head">
        <button type="button" class="ui-fct__toggle" aria-expanded=${open ? "true" : "false"} aria-controls=${bodyId} @click=${() => this.fold(f)}>
          <span class="ui-fct__facet-name">${f.label}</span>
          ${n ? html`<span class="ui-fct__badge">${n}<span class="tc-sr-only"> in use</span></span>` : nothing}
          ${chevron()}
        </button>
      </h4>
      ${open
        ? html`<div class="ui-fct__body" id=${bodyId}>
            ${f.type === "range" ? this.renderRange(f) : f.type === "date" ? this.renderDate(f) : this.renderChoices(f)}
          </div>`
        : nothing}
    </section>`;
  }

  protected override render() {
    const id = this.uid;
    const chips = this.chips;
    const searching = this.searchLabel !== undefined && this.query !== "";
    return html`
      <span class="tc-sr-only" role="status">${this.announce}</span>
      ${cardHead({
        icon: filterGlyph,
        title: this.heading,
        id: `${id}-title`,
        aside: chips.length || searching ? html`<button type="button" class="ui-fct__clear" @click=${() => this.clearAll()}>Clear all</button>` : nothing,
      })}
      <div class="ui-fct__card" role="group" aria-labelledby=${`${id}-title`}>
        ${this.searchLabel !== undefined
          ? html`<label class="ui-fct__search ui-fct__query">
              <span class="ui-fct__search-icon" aria-hidden="true">${searchIcon()}</span>
              <span class="tc-sr-only">${this.searchLabel}</span>
              <input
                type="search"
                class="ui-fct__search-input"
                placeholder=${this.searchLabel}
                .value=${live(this.query)}
                @input=${(e: Event) => this.setQuery((e.target as HTMLInputElement).value)}
              />
            </label>`
          : nothing}
        ${facetChips(
          "fct",
          chips.map((c, i) => ({ key: `${c.facet.id}:${c.option ?? ""}`, label: c.label, remove: () => this.removeChip(c, i) })),
          this.resolvedLook === "clean" ? this.line : null,
        )}
        ${this.facets.map((f) => this.renderFacet(f))}
        ${this.facets.length ? nothing : html`<p class="ui-fct__none">No filters for these results.</p>`}
        ${this.hints && this.resolvedLook === "clean" ? facetHints("fct") : nothing}
      </div>
      ${this.hints && this.resolvedLook !== "clean" ? facetHints("fct") : nothing}
      ${facetInputs(this.name, this.formEntries())}
    `;
  }

  static override css = facetCss;
}

if (!customElements.get("tc-facet-sidebar")) customElements.define("tc-facet-sidebar", TcFacetSidebar);

declare global {
  interface HTMLElementTagNameMap {
    "tc-facet-sidebar": TcFacetSidebar;
  }
}
