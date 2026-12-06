import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { arrowIcon, eyeIcon, eyeOffIcon, requestReveal, RowButtonGrid } from "./internal/masked-rows";
import { canMask, checkIcon, copyIcon, listIcon, recordLead, recordListCss, recordMain, recordPill, type RecordIcon, type RecordMask, type RecordTone } from "./internal/record-list";

/*
 * <tc-record-list> – the records on file for a person, an account or a company, one row each: accounts, assets,
 * documents, contact points, places, a watchlist. A row leads with an icon or an avatar, then its title and a
 * subtitle, an identifier masked until someone shows it (one row at a time, through a cancelable tc-revealed-change),
 * quiet meta and a note, an optional amount and a status pill – the page's own statuses, each a word, a mark and a tone.
 * Rows can sit in the page's groups, be sorted (by status or title), filtered by status with chips and cut to a
 * `limit` with View all. Above the list an optional strip of stats; in the header a total or the counts by status.
 *   · by default the rows' buttons (Show, Copy, the page's actions, Open) are one tab stop: ↑ / ↓ move between rows
 *     (across groups), ← / → between a row's buttons, Home / End to the first and last row
 *   · `selectable` makes it a single-select listbox instead: ↑ / ↓ / Home / End move, Enter or Space picks or clears,
 *     Escape clears; tc-selected-change is cancelable
 *   · statuses carry a word and a mark as well as a tint, so colour is never the only cue
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-record-list .records=${[{ id: "a1", icon: "car", title: "Audi A6 Avant", value: "AB-441-KX",
 *     valueLabel: "Plate", status: "confirmed", group: "vehicles" }]} .groups=${[{ id: "vehicles", label: "Vehicles" }]}></tc-record-list>
 */

export type { RecordIcon, RecordMask, RecordTone } from "./internal/record-list";
export { hiddenWords, maskValue } from "./internal/record-list";

/** An action the page adds to a row */
export type RecordAction = { id: string; label: string };
export type RecordItem = {
  id: string;
  /** What the row is: "Banque Rhône", "Audi A6 Avant", "Passport" */
  title: string;
  /** After the title: "Lyon, France", "Work" */
  subtitle?: string;
  /** The icon the row leads with */
  icon?: RecordIcon;
  /** An avatar instead of an icon: a picture, or the title's initials; round (a person) or square (an organisation) */
  avatar?: { src?: string; shape?: "round" | "square" };
  /** An identifier – a plate, an IBAN, an email – masked unless `masked` is off or it's revealed */
  value?: string;
  /** What the value is: "Plate", "IBAN", "Email"; also names it in the Show and Copy buttons */
  valueLabel?: string;
  /** How the value is masked: "tail" (its last four, the default), "iban", "email", "phone", "address", "handle" */
  mask?: RecordMask;
  /** An amount on the row, with what it is: { value: 240000, label: "Flagged · 90 days" } */
  amount?: { value: number; label?: string; currency?: string };
  /** A key of `statuses`, or of the defaults; none for no pill */
  status?: string;
  /** Quiet parts on the line under the title: a type, a reference, a date */
  meta?: string[];
  /** One quiet line, tinted when the status is a warning or danger */
  note?: string;
  /** The id of the group it sits in (see `groups`) */
  group?: string;
  /** Actions on this row only, after the page's `actions` */
  actions?: RecordAction[];
};
export type RecordGroup = { id: string; label: string };
/** A stat in the strip above the list */
export type RecordStat = { id: string; label: string; value: string; detail?: string };
export type RecordStatus = { label: string; tone: RecordTone };
export type RecordSort = "none" | "status" | "title";

/** Details of the events */
export type RecordOpen = { id: string; record: RecordItem };
export type RecordRevealedChange = { revealed: string[]; id: string; shown: boolean };
export type RecordSelectedChange = { selected: string | null; record?: RecordItem };
export type RecordFilterChange = { filter: string };
export type RecordCopy = { record: RecordItem; text: string };
/** A row action ({ action, record }) or View all ({ action: "view-all" }, no record) */
export type RecordActionEvent = { action: string; record?: RecordItem };

/** The statuses' names and tones used when the page gives none */
export const defaultRecordStatuses: Record<string, RecordStatus> = {
  verified: { label: "Verified", tone: "success" },
  confirmed: { label: "Confirmed", tone: "success" },
  active: { label: "Active", tone: "info" },
  review: { label: "Under review", tone: "warning" },
  flagged: { label: "Flagged", tone: "warning" },
  critical: { label: "Critical", tone: "danger" },
  closed: { label: "Closed", tone: "neutral" },
};

let uidCount = 0;
const NONE: RecordAction[] = [];

/**
 * Records in a list – an icon or avatar, a title, a masked identifier shown one at a time, meta, an amount and a status
 * each – with groups, stats, counts by status, sorting, filter chips, a limit with View all, Copy, the page's actions,
 * Open, or single selection.
 * @tag tc-record-list
 * @fires tc-open - Open was pressed on a row ({ id, record }: RecordOpen)
 * @fires tc-revealed-change - A value was shown or masked again ({ revealed, id, shown }: RecordRevealedChange); cancelable – prevented, it stays as it was
 * @fires tc-selected-change - A row was picked or cleared, when `selectable` ({ selected, record }: RecordSelectedChange); cancelable – prevented, `selected` stays as it was
 * @fires tc-filter-change - A status filter was chosen ({ filter }: RecordFilterChange); cancelable – prevented, `filter` stays as it was
 * @fires tc-copy - Copy was pressed ({ record, text }: RecordCopy); cancelable – prevented, nothing is copied
 * @fires tc-action - A row action ({ action, record }) or View all ({ action: "view-all" }) was pressed (RecordActionEvent)
 */
export class TcRecordList extends TcElement {
  static override ui = "rcl";

  /** The heading, and the list's name */
  @property() accessor heading = "Records";
  /** One line under the heading */
  @property() accessor description: string | undefined = undefined;
  /** The records, in order */
  @property({ attribute: false }) accessor records: RecordItem[] = [];
  /** The groups' names and order; rows name theirs with `group`. An empty group is left out; none for one flat list */
  @property({ attribute: false }) accessor groups: RecordGroup[] = [];
  /** Stats shown in a strip above the list: { id, label, value, detail? } */
  @property({ attribute: false }) accessor stats: RecordStat[] = [];
  /** Statuses' names and tones, merged over the defaults; their order is the order `sort="status"` uses */
  @property({ attribute: false }) accessor statuses: Record<string, RecordStatus> = {};
  /** Masks values until revealed; set false to show them in full */
  @property({ type: Boolean }) accessor masked = true;
  /** The ids whose values are shown. Changed by the user unless a tc-revealed-change listener calls preventDefault() */
  @property({ attribute: false }) accessor revealed: string[] = [];
  /** Adds Copy to every row whose value is shown */
  @property({ type: Boolean }) accessor copyable = false;
  /** Actions added to every row, e.g. [{ id: "message", label: "Message" }]; they fire tc-action */
  @property({ attribute: false }) accessor actions: RecordAction[] = [];
  /** The label of each row's Open button ("View", "Open"); empty for none */
  @property({ attribute: "open-label" }) accessor openLabel = "Open";
  /** Makes the list a single-select listbox: rows are picked rather than holding buttons */
  @property({ type: Boolean }) accessor selectable = false;
  /** The picked row, when `selectable`. Changed by the user unless a tc-selected-change listener calls preventDefault() */
  @property({ attribute: false }) accessor selected: string | null = null;
  /** "none": as given (default) · "status": in the statuses' order, then by title · "title": by title */
  @property() accessor sort: RecordSort = "none";
  /** Shows filter chips: All and each status that has rows, with counts */
  @property({ type: Boolean }) accessor filters = false;
  /** The status shown, or "all". Changed by the user unless a tc-filter-change listener calls preventDefault() */
  @property() accessor filter = "all";
  /** Shows only the first this many rows; all when unset */
  @property({ type: Number }) accessor limit: number | undefined = undefined;
  /** A View all button's text under the list (fires tc-action { action: "view-all" }); empty for none */
  @property({ attribute: "view-all" }) accessor viewAll = "";
  /** Counts the rows by status in the header, instead of a total */
  @property({ type: Boolean, attribute: "status-counts" }) accessor statusCounts = false;
  /** What one row is, for the total: "account", "asset" */
  @property() accessor noun = "record";
  /** The plural of `noun`; by default `noun` + "s" */
  @property() accessor nouns: string | undefined = undefined;
  /** The currency for amounts that don't name their own, e.g. "EUR" */
  @property() accessor currency = "EUR";
  /** The language for amounts, e.g. "fr-FR"; by default the browser's */
  @property() accessor locale: string | undefined = undefined;
  /** Shown when there are no records */
  @property() accessor empty = "Nothing on record.";

  /** The tab stop among the rows' buttons: a row and a button in it, by its key */
  @state() private accessor active: { r: number; k: string } = { r: 0, k: "" };
  /** The tab stop among the options, when selectable */
  @state() private accessor activeId: string | null = null;
  @state() private accessor copied: string | null = null;
  @state() private accessor announce = "";

  private uid = `tc-rcl-${++uidCount}`;
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;
  /** What's shown: the rows in order (filtered, sorted, grouped, limited), the groups holding them, the filtered total */
  private view: { rows: RecordItem[]; groups: { id: string; label: string; rows: RecordItem[] }[] | null; total: number; filtered: RecordItem[] } = {
    rows: [],
    groups: null,
    total: 0,
    filtered: [],
  };

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.copiedTimer);
  }

  /* ---------- The model ---------- */

  private statusOf(key: string | undefined): RecordStatus | null {
    if (!key) return null;
    return this.statuses[key] ?? defaultRecordStatuses[key] ?? { label: key[0].toUpperCase() + key.slice(1).replace(/-/g, " "), tone: "neutral" };
  }
  /** The statuses' order: the page's, then the defaults' */
  private get statusOrder() {
    const own = Object.keys(this.statuses);
    return [...own, ...Object.keys(defaultRecordStatuses).filter((k) => !own.includes(k))];
  }
  private canReveal(r: RecordItem) {
    return this.masked && !!r.value && canMask(r.mask ?? "tail", r.value);
  }
  private isShown(r: RecordItem) {
    return !this.canReveal(r) || this.revealed.includes(r.id);
  }
  private word(r: RecordItem) {
    return (r.valueLabel ?? "value").toLowerCase();
  }
  private money(a: NonNullable<RecordItem["amount"]>) {
    try {
      return new Intl.NumberFormat(this.locale, { style: "currency", currency: a.currency ?? this.currency, maximumFractionDigits: 0 }).format(a.value);
    } catch {
      return new Intl.NumberFormat(this.locale).format(a.value);
    }
  }

  private computeView() {
    const order = this.statusOrder;
    const rank = (r: RecordItem) => {
      const i = r.status ? order.indexOf(r.status) : -1;
      return i < 0 ? order.length : i;
    };
    const byTitle = (a: RecordItem, b: RecordItem) => a.title.localeCompare(b.title);
    let list = [...this.records];
    if (this.sort === "status") list.sort((a, b) => rank(a) - rank(b) || byTitle(a, b));
    else if (this.sort === "title") list.sort(byTitle);
    list = list.filter((r) => this.filter === "all" || r.status === this.filter);
    const filtered = list;
    let groups: { id: string; label: string; rows: RecordItem[] }[] | null = null;
    if (this.groups.length || list.some((r) => r.group)) {
      const ids = [...this.groups.map((g) => g.id), ...list.map((r) => r.group ?? "")];
      groups = [...new Set(ids)].map((id) => ({ id, label: this.groups.find((g) => g.id === id)?.label ?? id, rows: list.filter((r) => (r.group ?? "") === id) }));
      list = groups.flatMap((g) => g.rows);
    }
    if (this.limit !== undefined && this.limit >= 0) list = list.slice(0, this.limit);
    const shown = new Set(list);
    if (groups) groups = groups.map((g) => ({ ...g, rows: g.rows.filter((r) => shown.has(r)) })).filter((g) => g.rows.length);
    this.view = { rows: list, groups, total: filtered.length, filtered };
  }

  /* ---------- Changes the user asks for ---------- */

  private setRevealed(r: RecordItem, shown: boolean) {
    const next = requestReveal((name, detail, o) => this.emit(name, detail, o), this.revealed, r.id, shown);
    if (!next) return;
    this.revealed = next;
    this.announce = `${r.title} ${this.word(r)} ${shown ? "shown" : "hidden"}`;
  }

  private setSelected(next: string | null) {
    if (next === this.selected) return;
    const record = next ? this.records.find((r) => r.id === next) : undefined;
    if (!this.emit<RecordSelectedChange>("tc-selected-change", { selected: next, record }, { cancelable: true })) return;
    this.selected = next;
    this.announce = record ? `${record.title} selected` : "Selection cleared";
  }

  private setFilter(next: string) {
    if (next === this.filter) return;
    if (!this.emit<RecordFilterChange>("tc-filter-change", { filter: next }, { cancelable: true })) return;
    this.filter = next;
  }

  private async copy(r: RecordItem) {
    const text = r.value ?? "";
    if (!this.emit<RecordCopy>("tc-copy", { record: r, text }, { cancelable: true })) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard access can be refused (permissions, an insecure page); the event already told the page
    }
    this.copied = r.id;
    this.announce = "Copied";
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => (this.copied = null), 1600);
  }

  /* ---------- Keyboard ---------- */

  /** A row's buttons, in order: Show (when maskable), Copy (when shown), the page's and the row's actions, Open */
  private keys(r: RecordItem | undefined) {
    if (!r) return [];
    return [
      ...(this.canReveal(r) ? ["reveal"] : []),
      ...(this.copyable && r.value && this.isShown(r) ? ["copy"] : []),
      ...[...this.actions, ...(r.actions ?? NONE)].map((a) => `a:${a.id}`),
      ...(this.openLabel ? ["open"] : []),
    ];
  }
  private grid = new RowButtonGrid<string>(this, {
    count: () => (this.selectable ? 0 : this.view.rows.length),
    keys: (r) => this.keys(this.view.rows[r]),
    get: () => this.active,
    set: (stop) => (this.active = stop),
    fallback: "last",
  });

  /** The option holding the tab stop, when selectable */
  private get stop() {
    const ids = this.view.rows.map((r) => r.id);
    if (this.activeId && ids.includes(this.activeId)) return this.activeId;
    if (this.selected && ids.includes(this.selected)) return this.selected;
    return ids[0] ?? null;
  }
  private onOptionKey = (e: KeyboardEvent) => {
    const opt = (e.target as HTMLElement).closest<HTMLElement>("[data-rec]");
    if (!opt || e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
    const ids = this.view.rows.map((r) => r.id);
    const id = opt.dataset.rec!;
    const i = ids.indexOf(id);
    const to: Record<string, number> = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: ids.length - 1 };
    if (e.key in to) {
      e.preventDefault();
      const next = ids[Math.max(0, Math.min(ids.length - 1, to[e.key]))];
      this.activeId = next;
      void this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-rec="${CSS.escape(next)}"]`)?.focus());
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.setSelected(this.selected === id ? null : id);
    } else if (e.key === "Escape" && this.selected) {
      e.preventDefault();
      this.setSelected(null);
    }
  };
  private onKey = (e: KeyboardEvent) => (this.selectable ? this.onOptionKey(e) : this.grid.onKey(e));

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    // A filter whose status has no rows left goes back to All; a picked row that's gone is cleared
    if (changed.has("records") && this.filter !== "all" && !this.records.some((r) => r.status === this.filter)) this.filter = "all";
    if (this.selected && !this.records.some((r) => r.id === this.selected)) this.selected = null;
    this.computeView();
    // The tab stop stays on a row and a button that exist
    this.grid.keepInRange();
  }

  /* ---------- Rendering ---------- */

  private button(r: number, k: string, cls: string, label: string, body: unknown, onClick: () => void, extra: { pressed?: boolean; title?: string } = {}) {
    return html`<button
      type="button"
      class=${cls}
      data-at=${`${r}:${k}`}
      tabindex=${this.active.r === r && this.active.k === k ? 0 : -1}
      aria-label=${label}
      aria-pressed=${ifDefined(extra.pressed === undefined ? undefined : extra.pressed ? "true" : "false")}
      title=${ifDefined(extra.title)}
      @focus=${() => (this.active = { r, k })}
      @click=${onClick}
    >${body}</button>`;
  }

  private renderButtons(rec: RecordItem, r: number) {
    const shown = this.isShown(rec);
    const what = this.word(rec);
    const copied = this.copied === rec.id;
    const actions = [...this.actions, ...(rec.actions ?? NONE)];
    return html`<span class="ui-rcl__actions">
      ${this.canReveal(rec)
        ? this.button(r, "reveal", "ui-rcl__icon-btn ui-rcl__reveal", `Show ${what}, ${rec.title}`, shown ? eyeOffIcon() : eyeIcon(), () => this.setRevealed(rec, !shown), {
            pressed: shown,
            title: shown ? `Hide ${what}` : `Show ${what}`,
          })
        : nothing}
      ${this.copyable && rec.value && shown
        ? this.button(r, "copy", "ui-rcl__icon-btn ui-rcl__copy", `${copied ? "Copied" : "Copy"} ${what}, ${rec.title}`, copied ? checkIcon() : copyIcon(), () => void this.copy(rec), {
            title: copied ? "Copied" : "Copy",
          })
        : nothing}
      ${actions.map((a) =>
        this.button(r, `a:${a.id}`, "ui-rcl__action", `${a.label}, ${rec.title}`, html`<span aria-hidden="true">${a.label}</span>`, () =>
          this.emit<RecordActionEvent>("tc-action", { action: a.id, record: rec }),
        ),
      )}
      ${this.openLabel
        ? this.button(r, "open", "ui-rcl__open", `${this.openLabel} ${rec.title}`, html`<span aria-hidden="true">${this.openLabel}</span>${arrowIcon()}`, () =>
            this.emit<RecordOpen>("tc-open", { id: rec.id, record: rec }),
          )
        : nothing}
    </span>`;
  }

  private renderRow(rec: RecordItem, r: number, stop: string | null) {
    const st = this.statusOf(rec.status);
    const body = html`${recordLead("ui-rcl", rec)}${recordMain("ui-rcl", rec, this.isShown(rec))}
      ${rec.amount
        ? html`<span class="ui-rcl__amount"><span class="ui-rcl__amount-value">${this.money(rec.amount)}</span>${rec.amount.label ? html`<span class="ui-rcl__amount-label">${rec.amount.label}</span>` : nothing}</span>`
        : nothing}
      ${st ? recordPill("ui-rcl", st) : nothing}`;
    if (this.selectable) {
      const sel = this.selected === rec.id;
      return html`<li
        class="ui-rcl__row"
        role="option"
        data-id=${rec.id}
        data-rec=${rec.id}
        data-tone=${st?.tone ?? "neutral"}
        aria-selected=${sel ? "true" : "false"}
        tabindex=${stop === rec.id ? 0 : -1}
        @focus=${() => (this.activeId = rec.id)}
        @click=${() => {
          this.activeId = rec.id;
          this.setSelected(sel ? null : rec.id);
        }}
      >${body}</li>`;
    }
    return html`<li class="ui-rcl__row" data-id=${rec.id} data-tone=${st?.tone ?? "neutral"}>${body}${this.renderButtons(rec, r)}</li>`;
  }

  private renderList(rows: RecordItem[], start: number, labelledby: string, stop: string | null) {
    const sel = this.selectable;
    return html`<ul
      class="ui-rcl__list"
      role=${ifDefined(sel ? "listbox" : undefined)}
      aria-labelledby=${labelledby}
      aria-describedby=${ifDefined(sel ? undefined : `${this.uid}-keys`)}
    >${repeat(rows, (r) => r.id, (r, i) => this.renderRow(r, start + i, stop))}</ul>`;
  }

  private renderAside() {
    const { filtered, total } = this.view;
    if (!this.records.length) return nothing;
    if (this.statusCounts) {
      const counts = new Map<string, number>();
      for (const r of filtered) if (r.status) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
      return html`<ul class="ui-rcl__counts" aria-label="By status">
        ${[...counts].map(([k, n]) => {
          const st = this.statusOf(k)!;
          return html`<li class="ui-rcl__count" data-tone=${st.tone}><span class="ui-rcl__count-n">${n}</span> ${st.label}</li>`;
        })}
      </ul>`;
    }
    return html`<span class="ui-rcl__total"><span class="ui-rcl__total-n">${total}</span> ${total === 1 ? this.noun : (this.nouns ?? `${this.noun}s`)}</span>`;
  }

  private renderFilters() {
    const counts = new Map<string, number>();
    for (const r of this.records) if (r.status) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
    const order = this.statusOrder;
    const keys = [...counts.keys()].sort((a, b) => (order.indexOf(a) < 0 ? order.length : order.indexOf(a)) - (order.indexOf(b) < 0 ? order.length : order.indexOf(b)));
    return html`<div class="ui-rcl__filters" role="group" aria-label="Filter by status">
      ${["all", ...keys].map(
        (f) => html`<button type="button" class="ui-rcl__filter" data-filter=${f} aria-pressed=${this.filter === f ? "true" : "false"} @click=${() => this.setFilter(f)}>
          ${f === "all" ? "All" : this.statusOf(f)!.label}<span class="ui-rcl__filter-count">${f === "all" ? this.records.length : counts.get(f)}</span>
        </button>`,
      )}
    </div>`;
  }

  protected override render() {
    const id = this.uid;
    const { rows, groups } = this.view;
    const stop = this.selectable ? this.stop : null;
    let start = 0;
    const body = !rows.length
      ? html`<p class="ui-rcl__empty">${this.empty}</p>`
      : !groups
        ? this.renderList(rows, 0, `${id}-title`, stop)
        : html`<div class="ui-rcl__groups">
            ${groups.map((g, gi) => {
              const gid = `${id}-g-${gi}`;
              const at = start;
              start += g.rows.length;
              const n = g.rows.length;
              return html`<section class="ui-rcl__group" data-group=${g.id} aria-labelledby=${gid}>
                <h4 class="ui-rcl__group-head" id=${gid}>${g.label}<span class="ui-rcl__group-count">${n}<span class="ui-rcl__sr"> ${n === 1 ? this.noun : (this.nouns ?? `${this.noun}s`)}</span></span></h4>
                ${this.renderList(g.rows, at, gid, stop)}
              </section>`;
            })}
          </div>`;
    return html`
      <span class="ui-rcl__sr" role="status">${this.announce}</span>
      <span class="ui-rcl__sr" id=${`${id}-keys`}>Up and down arrows move between rows, left and right between a row's buttons</span>
      ${cardHead({ icon: listIcon, title: this.heading, subtitle: this.description, id: `${id}-title`, aside: this.renderAside() })}
      <div class="ui-rcl__card" @keydown=${this.onKey}>
        ${this.stats.length
          ? html`<dl class="ui-rcl__stats">
              ${this.stats.map(
                (s) => html`<div class="ui-rcl__stat" data-id=${s.id}>
                  <dt class="ui-rcl__stat-label">${s.label}</dt>
                  <dd class="ui-rcl__stat-value">${s.value}</dd>
                  ${s.detail ? html`<dd class="ui-rcl__stat-detail">${s.detail}</dd>` : nothing}
                </div>`,
              )}
            </dl>`
          : nothing}
        ${this.filters && this.records.length ? this.renderFilters() : nothing}
        ${body}
        ${this.viewAll && this.records.length
          ? html`<div class="ui-rcl__foot"><button type="button" class="ui-rcl__all" @click=${() => this.emit<RecordActionEvent>("tc-action", { action: "view-all" })}>${this.viewAll}</button></div>`
          : nothing}
      </div>
    `;
  }

  static override css = recordListCss("rcl");
}

if (!customElements.get("tc-record-list")) customElements.define("tc-record-list", TcRecordList);

declare global {
  interface HTMLElementTagNameMap {
    "tc-record-list": TcRecordList;
  }
}
