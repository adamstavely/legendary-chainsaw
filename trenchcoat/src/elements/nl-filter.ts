import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { lucideLight as lucide } from "./internal/icons";
import { formatDate } from "./internal/util";
import { nlFilterCss } from "./internal/nl-filter-css";
import "./select";

/*
 * <tc-nl-filter> – filtering by describing what you want. Type "open grants over $500 about coastal" and press Enter:
 * the page reads it into filters, shown as chips – "Status is Open", "Amount > $500", "contains “coastal”". A line
 * says what the words were read as, with "Search as text instead" to go back to a plain search.
 *   · each chip opens an editor below the row – field, condition and value, from the page's `fields` – with Apply,
 *     Remove and Cancel; × or Delete removes a chip, Clear all removes them all, Add filter starts a new one
 *   · the page reads the words: set `parser`, an async function given the words, an AbortSignal and the current
 *     filters (the element shows Reading… and, if it rejects, an error with Try again), or prevent the cancelable
 *     tc-parse and set `filters` yourself. With neither, the words become one free-text chip
 *   · every change to the filters fires a cancelable tc-filters-change ({ filters, reason })
 *   · the chips are a toolbar: one tab stop, ← → Home End move, Enter opens the editor, Delete removes
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-nl-filter .fields=${fields} .parser=${(words, signal, current) => api.parse(words, { signal })}></tc-nl-filter>
 */

export type NlFilterFieldType = "text" | "number" | "date" | "enum";
export type NlFilterField = {
  id: string;
  label: string;
  type: NlFilterFieldType;
  /** The choices of an enum field */
  options?: { value: string; label: string }[];
  /** Before a number: "$" */
  prefix?: string;
  /** After a number: " pages" */
  suffix?: string;
};
export type NlFilterOp = "is" | "is-not" | "contains" | "gt" | "gte" | "lt" | "lte" | "before" | "after" | "in-last";
/** One filter. `field` "" is free text (op "contains"). Dates are "YYYY-MM-DD"; "in-last" takes a number of days */
export type NlFilterItem = { id: string; field: string; op: NlFilterOp; value: string | number; /** Words to show instead of the generated ones */ label?: string };
/** Reads the words into filters; it gets the current ones to build on. Reject to show the error */
export type NlFilterParser = (query: string, signal: AbortSignal, current: NlFilterItem[]) => Promise<NlFilterItem[]>;

/** Details of the events */
export type NlFiltersChange = { filters: NlFilterItem[]; reason: "parse" | "edit" | "add" | "remove" | "clear" | "text" };
export type NlFilterParse = { query: string };

/** The conditions each type offers, in order */
export const nlFilterOps: Record<NlFilterFieldType, NlFilterOp[]> = {
  text: ["contains", "is", "is-not"],
  number: ["gt", "gte", "lt", "lte", "is", "is-not"],
  date: ["in-last", "after", "before", "is"],
  enum: ["is", "is-not"],
};

export type NlFilterLabels = Record<NlFilterOp, string> & {
  search: string;
  placeholder: string;
  apply: string;
  reading: string;
  filters: string;
  filter: string;
  interpreted: string;
  asText: string;
  add: string;
  clear: string;
  edit: string;
  newFilter: string;
  field: string;
  condition: string;
  value: string;
  anyText: string;
  days: string;
  done: string;
  remove: string;
  cancel: string;
  failed: string;
  retry: string;
  removed: string;
  cleared: string;
};
export const defaultNlFilterLabels: NlFilterLabels = {
  is: "is",
  "is-not": "is not",
  contains: "contains",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
  before: "before",
  after: "after",
  "in-last": "in the last",
  search: "Describe what to find",
  placeholder: "Describe what you're looking for…",
  apply: "Filter",
  reading: "Reading…",
  filters: "filters",
  filter: "filter",
  interpreted: "Interpreted",
  asText: "Search as text instead",
  add: "Add filter",
  clear: "Clear all",
  edit: "Edit filter",
  newFilter: "New filter",
  field: "Field",
  condition: "Condition",
  value: "Value",
  anyText: "Any text",
  days: "days",
  done: "Apply",
  remove: "Remove",
  cancel: "Cancel",
  failed: "Couldn't read that search.",
  retry: "Try again",
  removed: "Removed",
  cleared: "Filters cleared",
};

let uidCount = 0;
let filterCount = 0;
const newId = () => `nlf-${++filterCount}`;

/* list-filter, search, x, plus: Lucide (ISC, lucide.dev) */
const filterIcon = svg`<path d="M3 6h18"></path><path d="M7 12h10"></path><path d="M10 18h4"></path>`;
const searchIcon = () => lucide(15, svg`<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>`);
const xIcon = () => lucide(12, svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`);
const plusIcon = () => lucide(13, svg`<path d="M5 12h14"></path><path d="M12 5v14"></path>`);
const spinner = () => html`<svg class="ui-nlf__spin" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" stroke-dasharray="40 60" stroke-linecap="round"></circle></svg>`;

/** "2026-11-01" as a local date, or NaN */
const localDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN;
};

/**
 * Filtering by description: the words become editable filter chips, with a line saying how they were read.
 * @tag tc-nl-filter
 * @fires tc-filters-change - The filters changed – read from words, edited, added, removed or cleared ({ filters, reason }: NlFiltersChange); cancelable – prevented, `filters` stays as it was (set it from the detail to control it)
 * @fires tc-parse - Enter was pressed on the words ({ query }: NlFilterParse); cancelable – prevented, the page reads them and sets `filters` itself
 */
export class TcNlFilter extends TcElement {
  static override ui = "nlf";

  /** The heading */
  @property() accessor heading = "Filter";
  /** One line under the heading */
  @property() accessor description: string | undefined = undefined;
  /** The fields a filter can test */
  @property({ attribute: false }) accessor fields: NlFilterField[] = [];
  /** The filters. Changed by the user unless tc-filters-change is prevented */
  @property({ attribute: false }) accessor filters: NlFilterItem[] = [];
  /** The words in the field */
  @property() accessor query = "";
  /** The words the filters were read from – shown as "Interpreted “…”"; set by a parse, cleared once the filters are edited */
  @property() accessor interpreted: string | undefined = undefined;
  /** Reads the words into filters; without it, answer tc-parse yourself or get one free-text chip */
  @property({ attribute: false }) accessor parser: NlFilterParser | undefined = undefined;
  /** Shows Reading… – set it while your own tc-parse handler works */
  @property({ type: Boolean, reflect: true }) accessor pending = false;
  /** An error to show under the field, with Try again; set "" to clear it */
  @property() accessor error = "";
  /** Turns the field and the chips off */
  @property({ type: Boolean, reflect: true }) accessor disabled = false;
  /** The language for numbers and dates, e.g. "en-GB"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** The form field name; a hidden input holds the filters as JSON */
  @property() accessor name: string | undefined = undefined;
  /** Words to use instead of the defaults, the conditions' names included */
  @property({ attribute: false }) accessor labels: Partial<NlFilterLabels> = {};

  @state() private accessor running = false;
  @state() private accessor editing: string | null = null;
  @state() private accessor draft: Omit<NlFilterItem, "id"> = { field: "", op: "contains", value: "" };
  @state() private accessor active = 0;
  @state() private accessor announce = "";

  private uid = `tc-nlf-${++uidCount}`;
  private abort: AbortController | undefined;
  private lastQuery = "";

  private get l(): NlFilterLabels {
    return { ...defaultNlFilterLabels, ...this.labels };
  }
  private get busy() {
    return this.pending || this.running;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.abort?.abort();
    this.abort = undefined;
    this.running = false;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("filters")) {
      if (changed.get("filters") !== undefined) this.pending = false;
      if (this.editing && this.editing !== "new" && !this.filters.some((f) => f.id === this.editing)) this.editing = null;
      this.active = Math.min(this.active, Math.max(0, this.filters.length + 1));
    }
  }

  /* ---------- Words ---------- */

  private field(id: string) {
    return this.fields.find((f) => f.id === id);
  }

  /** A filter in words: "Amount > $500", "contains “coastal”" */
  describe(f: NlFilterItem | Omit<NlFilterItem, "id">): string {
    if ("label" in f && f.label) return f.label;
    const l = this.l;
    const field = this.field(f.field);
    return field ? `${field.label} ${l[f.op]} ${this.valueText(field, f)}` : `${l.contains} “${String(f.value)}”`;
  }

  private valueText(field: NlFilterField, f: Omit<NlFilterItem, "id">) {
    const v = f.value;
    if (field.type === "enum") return field.options?.find((o) => o.value === String(v))?.label ?? String(v);
    if (f.op === "in-last") return `${v} ${this.l.days}`;
    if (field.type === "number") {
      const n = Number(v);
      const shown = Number.isFinite(n) ? new Intl.NumberFormat(this.locale).format(n) : String(v);
      return `${field.prefix ?? ""}${shown}${field.suffix ?? ""}`;
    }
    if (field.type === "date") return formatDate(localDate(String(v)), this.locale, { day: "numeric", month: "short", year: "numeric" }, String(v));
    return `“${String(v)}”`;
  }

  /* ---------- Actions ---------- */

  /** Reports the change; unless it's prevented (a page that controls `filters` sets them itself), keeps it */
  private setFilters(filters: NlFilterItem[], reason: NlFiltersChange["reason"]) {
    if (this.emit<NlFiltersChange>("tc-filters-change", { filters, reason }, { cancelable: true })) this.filters = filters;
  }

  /** Reads the words in the field into filters – what Enter does */
  async submit() {
    const query = this.query.trim();
    if (!query || this.disabled) return;
    if (this.running) this.abort?.abort();
    this.lastQuery = query;
    this.error = "";
    if (!this.emit<NlFilterParse>("tc-parse", { query }, { cancelable: true })) return;
    const parse = this.parser;
    if (!parse) {
      this.setFilters([...this.filters, { id: newId(), field: "", op: "contains", value: query }], "text");
      this.query = "";
      this.interpreted = undefined;
      return;
    }
    const ac = new AbortController();
    this.abort = ac;
    this.running = true;
    this.announce = this.l.reading;
    try {
      const next = await parse(query, ac.signal, this.filters);
      if (ac.signal.aborted || !this.isConnected) return;
      this.setFilters(next.map((f) => ({ ...f, id: f.id || newId() })), "parse");
      this.query = "";
      this.interpreted = query;
      this.announce = `${next.length} ${next.length === 1 ? this.l.filter : this.l.filters}`;
    } catch {
      if (ac.signal.aborted || !this.isConnected) return;
      this.error = this.l.failed;
      this.announce = this.l.failed;
    } finally {
      if (this.abort === ac) {
        this.abort = undefined;
        this.running = false;
      }
    }
  }

  private asText() {
    const words = this.interpreted;
    if (!words) return;
    this.setFilters([{ id: newId(), field: "", op: "contains", value: words }], "text");
    this.interpreted = undefined;
  }

  private removeFilter(id: string) {
    const f = this.filters.find((x) => x.id === id);
    if (!f) return;
    const i = this.filters.indexOf(f);
    this.setFilters(this.filters.filter((x) => x.id !== id), "remove");
    if (this.editing === id) this.editing = null;
    this.interpreted = undefined;
    this.announce = `${this.l.removed}: ${this.describe(f)}`;
    this.focusItem(Math.min(i, this.filters.length - 1));
  }

  private clearAll() {
    if (!this.filters.length) return;
    this.setFilters([], "clear");
    this.editing = null;
    this.interpreted = undefined;
    this.announce = this.l.cleared;
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".ui-nlf__input")?.focus());
  }

  private openEditor(id: string) {
    if (this.editing === id) {
      this.editing = null;
      return;
    }
    const f = this.filters.find((x) => x.id === id);
    if (id !== "new" && !f) return;
    const first = this.fields[0];
    this.draft = f ? { field: f.field, op: f.op, value: f.value } : first ? { field: first.id, op: nlFilterOps[first.type][0], value: first.type === "enum" ? (first.options?.[0]?.value ?? "") : "" } : { field: "", op: "contains", value: "" };
    this.editing = id;
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".ui-nlf__editor tc-select button, .ui-nlf__editor input")?.focus());
  }

  private closeEditor() {
    const id = this.editing;
    this.editing = null;
    if (!id) return;
    void this.updateComplete.then(() =>
      (id === "new" ? this.querySelector<HTMLElement>(".ui-nlf__add") : this.querySelector<HTMLElement>(`[data-filter="${CSS.escape(id)}"]`))?.focus(),
    );
  }

  private applyDraft() {
    const d = this.draft;
    if (String(d.value).trim() === "") return;
    const field = this.field(d.field);
    const value = field?.type === "number" || d.op === "in-last" ? Number(d.value) : String(d.value).trim();
    if (typeof value === "number" && !Number.isFinite(value)) return;
    const id = this.editing;
    if (!id) return;
    const isNew = id === "new";
    const made: NlFilterItem = isNew ? { id: newId(), field: d.field, op: d.op, value } : { id, field: d.field, op: d.op, value };
    const next = isNew ? [...this.filters, made] : this.filters.map((f) => (f.id === id ? made : f));
    this.setFilters(next, isNew ? "add" : "edit");
    this.interpreted = undefined;
    this.editing = null;
    this.announce = this.describe(made);
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-filter="${CSS.escape(made.id)}"]`)?.focus());
  }

  private setDraftField(fieldId: string) {
    const f = this.field(fieldId);
    const ops = f ? nlFilterOps[f.type] : (["contains"] as NlFilterOp[]);
    const op = ops.includes(this.draft.op) ? this.draft.op : ops[0];
    const keep = f?.type !== "enum" && (this.field(this.draft.field)?.type ?? "text") === (f?.type ?? "text");
    this.draft = { field: fieldId, op, value: keep ? this.draft.value : f?.type === "enum" ? (f.options?.[0]?.value ?? "") : "" };
  }

  /* ---------- Keyboard ---------- */

  private items() {
    return [...this.querySelectorAll<HTMLElement>(".ui-nlf__toolbar [data-item]")];
  }
  private focusItem(i: number) {
    void this.updateComplete.then(() => {
      const items = this.items();
      const to = Math.max(0, Math.min(i, items.length - 1));
      this.active = to;
      items[to]?.focus();
    });
  }
  private onToolbarKey(e: KeyboardEvent) {
    const items = this.items();
    const i = items.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    const to = e.key === "ArrowRight" ? (i + 1) % items.length : e.key === "ArrowLeft" ? (i + items.length - 1) % items.length : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
    if (to >= 0) {
      e.preventDefault();
      this.focusItem(to);
      return;
    }
    const id = (e.target as HTMLElement).dataset.filter;
    if (id && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault();
      this.removeFilter(id);
    }
  }

  /* ---------- Rendering ---------- */

  private renderValue() {
    const l = this.l;
    const d = this.draft;
    const field = this.field(d.field);
    const id = `${this.uid}-val`;
    const set = (value: string) => (this.draft = { ...d, value });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        this.applyDraft();
      }
    };
    if (field?.type === "enum")
      return html`<tc-select class="ui-nlf__control" label=${l.value} label-visible .options=${field.options ?? []} .value=${String(d.value)}
        @tc-value-change=${(e: CustomEvent<{ value: string }>) => {
          e.stopPropagation();
          set(e.detail.value);
        }}
        @tc-open-change=${(e: Event) => e.stopPropagation()}></tc-select>`;
    const type = field?.type === "number" || d.op === "in-last" ? "number" : field?.type === "date" ? "date" : "text";
    return html`<span class="ui-nlf__control ui-nlf__value">
      <label for=${id}>${d.op === "in-last" ? `${l.value} (${l.days})` : l.value}</label>
      <input id=${id} class="ui-nlf__value-input" type=${type} .value=${live(String(d.value))} @input=${(e: Event) => set((e.target as HTMLInputElement).value)} @keydown=${onKey} />
    </span>`;
  }

  private renderEditor() {
    const l = this.l;
    const d = this.draft;
    const field = this.field(d.field);
    const ops = field ? nlFilterOps[field.type] : (["contains"] as NlFilterOp[]);
    const isNew = this.editing === "new";
    const stop = (e: Event) => e.stopPropagation();
    return html`<div
      class="ui-nlf__editor"
      id=${`${this.uid}-editor`}
      role="group"
      aria-labelledby=${`${this.uid}-editor-title`}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          this.closeEditor();
        }
      }}
    >
      <p class="ui-nlf__editor-title" id=${`${this.uid}-editor-title`}>${isNew ? l.newFilter : l.edit}: <span>${this.describe(d)}</span></p>
      <div class="ui-nlf__controls">
        <tc-select class="ui-nlf__control" label=${l.field} label-visible
          .options=${[...this.fields.map((f) => ({ value: f.id, label: f.label })), { value: "", label: l.anyText }]} .value=${d.field}
          @tc-value-change=${(e: CustomEvent<{ value: string }>) => {
            e.stopPropagation();
            this.setDraftField(e.detail.value);
          }}
          @tc-open-change=${stop}></tc-select>
        <tc-select class="ui-nlf__control" label=${l.condition} label-visible .options=${ops.map((o) => ({ value: o, label: l[o] }))} .value=${d.op}
          @tc-value-change=${(e: CustomEvent<{ value: string }>) => {
            e.stopPropagation();
            this.draft = { ...d, op: e.detail.value as NlFilterOp };
          }}
          @tc-open-change=${stop}></tc-select>
        ${this.renderValue()}
      </div>
      <div class="ui-nlf__editor-actions">
        ${isNew ? nothing : html`<button type="button" class="ui-nlf__btn ui-nlf__btn--quiet" @click=${() => this.removeFilter(this.editing!)}>${l.remove}</button>`}
        <button type="button" class="ui-nlf__btn" @click=${() => this.closeEditor()}>${l.cancel}</button>
        <button type="button" class="ui-nlf__btn ui-nlf__btn--primary" ?disabled=${String(d.value).trim() === ""} @click=${() => this.applyDraft()}>${l.done}</button>
      </div>
    </div>`;
  }

  private renderChips() {
    const l = this.l;
    const n = this.filters.length;
    const editorId = `${this.uid}-editor`;
    let k = 0;
    const tab = (i: number) => (i === this.active ? 0 : -1);
    return html`<div class="ui-nlf__toolbar" role="toolbar" aria-label=${`${this.heading}: ${n} ${n === 1 ? l.filter : l.filters}`} @keydown=${(e: KeyboardEvent) => this.onToolbarKey(e)}>
      ${repeat(
        this.filters,
        (f) => f.id,
        (f) => {
          const i = k++;
          const words = this.describe(f);
          return html`<span class="ui-nlf__chip" ?data-free=${!this.field(f.field)} ?data-open=${this.editing === f.id}>
            <button type="button" class="ui-nlf__chip-btn" data-item data-filter=${f.id} tabindex=${tab(i)} ?disabled=${this.disabled}
              aria-expanded=${this.editing === f.id ? "true" : "false"} aria-controls=${ifDefined(this.editing === f.id ? editorId : undefined)}
              @focus=${() => (this.active = i)} @click=${() => this.openEditor(f.id)}>${words}</button>
            <button type="button" class="ui-nlf__chip-x" tabindex="-1" aria-label=${`${l.remove} ${words}`} ?disabled=${this.disabled} @click=${() => this.removeFilter(f.id)}>${xIcon()}</button>
          </span>`;
        },
      )}
      <button type="button" class="ui-nlf__add" data-item tabindex=${tab(n)} ?disabled=${this.disabled || !this.fields.length}
        aria-expanded=${this.editing === "new" ? "true" : "false"} aria-controls=${ifDefined(this.editing === "new" ? editorId : undefined)}
        @focus=${() => (this.active = n)} @click=${() => this.openEditor("new")}>${plusIcon()}${l.add}</button>
      ${n ? html`<button type="button" class="ui-nlf__clear" data-item tabindex=${tab(n + 1)} ?disabled=${this.disabled} @focus=${() => (this.active = n + 1)} @click=${() => this.clearAll()}>${l.clear}</button>` : nothing}
    </div>`;
  }

  protected override render() {
    const l = this.l;
    const busy = this.busy;
    const n = this.filters.length;
    const errorId = `${this.uid}-err`;
    return html`
      <span class="tc-sr-only" role="status">${this.announce}</span>
      ${cardHead({ icon: filterIcon, title: this.heading, subtitle: this.description, id: `${this.uid}-title`, aside: n ? html`<span class="ui-nlf__count">${n} ${n === 1 ? l.filter : l.filters}</span>` : undefined })}
      <div class="ui-nlf__card">
        <form class="ui-nlf__search" role="search" aria-busy=${busy ? "true" : "false"} @submit=${(e: Event) => {
          e.preventDefault();
          void this.submit();
        }}>
          <label class="tc-sr-only" for=${`${this.uid}-q`}>${l.search}</label>
          <span class="ui-nlf__field">${searchIcon()}
            <input id=${`${this.uid}-q`} class="ui-nlf__input" type="search" autocomplete="off" placeholder=${l.placeholder} ?disabled=${this.disabled}
              aria-describedby=${ifDefined(this.error ? errorId : undefined)} .value=${live(this.query)}
              @input=${(e: Event) => (this.query = (e.target as HTMLInputElement).value)}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter" && e.isComposing) e.preventDefault();
              }} />
          </span>
          <button type="submit" class="ui-nlf__btn ui-nlf__go" ?disabled=${this.disabled || (!this.query.trim() && !busy) || (this.pending && !this.running)}>
            ${busy ? html`${spinner()}${l.reading}` : l.apply}
          </button>
          ${this.name ? html`<input type="hidden" name=${this.name} .value=${JSON.stringify(this.filters)} />` : nothing}
        </form>
        ${this.error
          ? html`<p class="ui-nlf__error" id=${errorId}><span>${this.error}</span>
              <button type="button" class="ui-nlf__link" ?disabled=${this.disabled} @click=${() => {
                if (!this.query.trim()) this.query = this.lastQuery;
                void this.submit();
              }}>${l.retry}</button></p>`
          : nothing}
        ${this.interpreted && n
          ? html`<p class="ui-nlf__interp"><span>${l.interpreted} <q>${this.interpreted}</q> → ${n} ${n === 1 ? l.filter : l.filters}</span>
              <button type="button" class="ui-nlf__link" ?disabled=${this.disabled} @click=${() => this.asText()}>${l.asText}</button></p>`
          : nothing}
        ${n || this.fields.length ? this.renderChips() : nothing}
        ${this.editing ? this.renderEditor() : nothing}
      </div>
    `;
  }

  static override css = nlFilterCss;
}

if (!customElements.get("tc-nl-filter")) customElements.define("tc-nl-filter", TcNlFilter);

declare global {
  interface HTMLElementTagNameMap {
    "tc-nl-filter": TcNlFilter;
  }
}
