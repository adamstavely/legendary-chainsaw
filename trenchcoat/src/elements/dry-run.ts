import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { dryRunCss } from "./internal/dry-run-css";
import { lucide } from "./internal/icons";
import { formatDate } from "./internal/util";

/*
 * <tc-dry-run> – what an action would do, shown before it runs. The simulated effects are grouped by kind – creates,
 * updates, deletes, sends, charges, notifications – each group with its count; an effect with a before/after, field
 * changes or an amount opens to show them (a small diff, a field table, a receipt). Warnings sit above the list and a
 * totals line below it ("6 changes · 1,240 records · $48.00 charged"), then Cancel, Edit and Run for real.
 *   · `status`: "simulating" (a skeleton), "ready", "failed" (the simulation's `error`, with Re-run simulation) or "ran"
 *   · Run for real fires a cancelable tc-run; unprevented it runs `onRun` – a promise shows "Running…", a rejection
 *     says nothing changed and Run can be pressed again – then the status turns "ran" (a cancelable tc-status-change)
 *   · Re-run simulation fires a cancelable tc-resimulate; unprevented, the status turns "simulating" until the page
 *     passes fresh `effects` and sets it back to "ready"
 *   · the effects that open are one tab stop: ↑ / ↓ / Home / End move, Enter or Space opens; `expanded` is controllable
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-dry-run heading="Archive 2019 survey datasets" .effects=${[{ id: "a", kind: "delete", target: "…" }]}></tc-dry-run>
 */

export type DryRunKind = "create" | "update" | "delete" | "send" | "charge" | "notify";
/** One field an update changes */
export type DryRunField = { label: string; before?: string; after?: string };
/** One simulated effect of the action */
export type DryRunEffect = {
  id: string;
  kind: DryRunKind;
  /** What it acts on, e.g. "survey-2019-coastal.csv" or "dana.ruiz@example.org" */
  target: string;
  /** A short line of what happens to it */
  summary?: string;
  /** A text before and after, shown as a small diff */
  diff?: { before?: string; after?: string };
  /** Fields it changes, shown as a table */
  fields?: DryRunField[];
  /** A charge's amount, in `currency` */
  amount?: number;
  /** How many records it touches (default 1) */
  count?: number;
};
export type DryRunStatus = "simulating" | "ready" | "failed" | "ran";
/** Details of the events */
export type DryRunStatusChange = { status: DryRunStatus };
export type DryRunExpandedChange = { expanded: string[] };
export type DryRunRunDetail = { effects: DryRunEffect[] };
export type DryRunRunner = (detail: DryRunRunDetail, options: { signal: AbortSignal }) => void | Promise<unknown>;

export type DryRunLabels = Record<
  | "heading" | "notYet" | "ranBanner" | "simulating" | "failed" | "dryRun" | "simulatingPill" | "failedPill" | "done" | "warning" | "before" | "after" | "field" | "amount"
  | "change" | "changes" | "record" | "records" | "charged" | "simulatedAt" | "resimulate" | "run" | "running" | "runFailed" | "edit"
  | "cancel" | "empty" | DryRunKind,
  string
>;
export const defaultDryRunLabels: DryRunLabels = {
  heading: "Dry run",
  notYet: "Dry run – nothing has changed yet.",
  ranBanner: "Done – these changes were made.",
  simulating: "Simulating what this would do…",
  failed: "Couldn't simulate this action.",
  dryRun: "Dry run",
  simulatingPill: "Simulating",
  failedPill: "Failed",
  done: "Done",
  warning: "Warning",
  before: "Before",
  after: "After",
  field: "Field",
  amount: "Amount",
  change: "change",
  changes: "changes",
  record: "record",
  records: "records",
  charged: "charged",
  simulatedAt: "Simulated at {time}",
  resimulate: "Re-run simulation",
  run: "Run for real",
  running: "Running…",
  runFailed: "Couldn't run it. Nothing changed – try again.",
  edit: "Edit",
  cancel: "Cancel",
  empty: "This action wouldn't change anything.",
  create: "Creates",
  update: "Updates",
  delete: "Deletes",
  send: "Sends",
  charge: "Charges",
  notify: "Notifies",
};

const KINDS: DryRunKind[] = ["create", "update", "delete", "send", "notify", "charge"];
// Lucide (ISC): flask-conical, plus, pencil, trash-2, send, bell, credit-card, triangle-alert, info, check
const runIcon = svg`<path d="M10 2v7.53a2 2 0 0 1-.21.9L4.72 20.55A1 1 0 0 0 5.62 22h12.76a1 1 0 0 0 .9-1.45l-5.07-10.12a2 2 0 0 1-.21-.9V2"></path><path d="M8.5 2h7M7 16h10"></path>`;
const kindIcons: Record<DryRunKind, ReturnType<typeof svg>> = {
  create: svg`<path d="M5 12h14M12 5v14"></path>`,
  update: svg`<path d="M21.17 6.81a2.82 2.82 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"></path>`,
  delete: svg`<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"></path>`,
  send: svg`<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11zM21.85 2.15 10.91 13.09"></path>`,
  notify: svg`<path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"></path>`,
  charge: svg`<rect width="20" height="14" x="2" y="5" rx="2"></rect><path d="M2 10h20"></path>`,
};
const warnIcon = svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"></path>`;
const infoIcon = svg`<circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4M12 8h.01"></path>`;
const checkIcon = svg`<path d="M20 6 9 17l-5-5"></path>`;
const chevron = () => lucide(14, svg`<path d="m9 18 6-6-6-6"></path>`);

const hasDetail = (e: DryRunEffect) => !!(e.diff || e.fields?.length || e.amount !== undefined);
const fill = (s: string, values: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

let instances = 0;

/**
 * A dry run: an action's simulated effects grouped by kind, with warnings, totals and Run for real.
 * @tag tc-dry-run
 * @fires tc-run - Run for real was pressed ({ effects }: DryRunRunDetail); cancelable – prevented, `onRun` doesn't run and the page runs it
 * @fires tc-status-change - The status changes – "ran" after a run, "simulating" on Re-run simulation ({ status }: DryRunStatusChange); cancelable – prevented, `status` stays
 * @fires tc-expanded-change - An effect opened or closed ({ expanded }: DryRunExpandedChange); cancelable – prevented, `expanded` stays
 * @fires tc-resimulate - Re-run simulation was pressed (detail: null); cancelable – prevented, the status stays as it is
 * @fires tc-edit - Edit was pressed (detail: null)
 * @fires tc-cancel - Cancel was pressed (detail: null)
 */
export class TcDryRun extends TcElement {
  static override ui = "dry";

  /** The action, as the heading */
  @property() accessor heading = defaultDryRunLabels.heading;
  /** A quiet line under the heading – who asked, or what for */
  @property() accessor description = "";
  /** Where the dry run stands */
  @property({ reflect: true }) accessor status: DryRunStatus = "ready";
  /** The simulated effects */
  @property({ attribute: false }) accessor effects: DryRunEffect[] = [];
  /** Things to know before running it, one sentence each */
  @property({ attribute: false }) accessor warnings: string[] = [];
  /** When it was simulated, epoch ms */
  @property({ type: Number, attribute: "simulated-at" }) accessor simulatedAt: number | undefined = undefined;
  /** Why the simulation failed, shown with status "failed" */
  @property() accessor error = "";
  /** The currency of charges (ISO 4217) */
  @property() accessor currency = "USD";
  /** Locale for numbers, amounts and times */
  @property() accessor locale: string | undefined = undefined;
  /** The ids of the effects that are open */
  @property({ attribute: false }) accessor expanded: string[] = [];
  /** Runs it for real; a promise shows "Running…" until it settles, a rejection an error Run can retry */
  @property({ attribute: false }) accessor onRun: DryRunRunner | undefined = undefined;
  /** Hides Edit */
  @property({ type: Boolean, attribute: "no-edit" }) accessor noEdit = false;
  /** Any of the words, merged over the defaults */
  @property({ attribute: false }) accessor labels: Partial<DryRunLabels> = {};

  @state() private accessor busy = false;
  @state() private accessor runFailed = false;
  @state() private accessor focusId = "";
  @state() private accessor announce = "";

  private readonly uid = `tc-dry-${++instances}`;
  private running?: AbortController;

  private get l(): DryRunLabels {
    return { ...defaultDryRunLabels, ...this.labels };
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.running?.abort();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("status") && this.status !== "ready") this.runFailed = false;
  }

  private setStatus(status: DryRunStatus) {
    if (!this.emit<DryRunStatusChange>("tc-status-change", { status }, { cancelable: true })) return false;
    this.status = status;
    return true;
  }

  private toggle(id: string) {
    const expanded = this.expanded.includes(id) ? this.expanded.filter((x) => x !== id) : [...this.expanded, id];
    if (this.emit<DryRunExpandedChange>("tc-expanded-change", { expanded }, { cancelable: true })) this.expanded = expanded;
  }

  private async run() {
    if (this.busy || this.status !== "ready") return;
    const detail: DryRunRunDetail = { effects: this.effects };
    if (!this.emit<DryRunRunDetail>("tc-run", detail, { cancelable: true })) return;
    this.runFailed = false;
    const abort = (this.running = new AbortController());
    try {
      const result = this.onRun?.(detail, { signal: abort.signal });
      if (result && typeof (result as Promise<unknown>).then === "function") {
        this.busy = true;
        this.announce = this.l.running;
        await result;
      }
    } catch {
      if (abort.signal.aborted) return;
      this.busy = false;
      this.runFailed = true;
      this.announce = this.l.runFailed;
      return;
    }
    if (abort.signal.aborted) return;
    this.busy = false;
    if (this.setStatus("ran")) this.announce = this.l.ranBanner;
  }

  private resimulate() {
    if (this.busy) return;
    if (this.emit("tc-resimulate", null, { cancelable: true })) this.setStatus("simulating");
  }

  private onRowKey = (e: KeyboardEvent) => {
    const rows = [...this.querySelectorAll<HTMLElement>(".ui-dry__row[aria-expanded]")];
    const at = rows.indexOf(e.target as HTMLElement);
    if (at < 0) return;
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const row = rows[Math.max(0, Math.min(rows.length - 1, to))];
    this.focusId = row.dataset.id ?? "";
    row.focus();
  };

  private money(n: number) {
    try {
      return new Intl.NumberFormat(this.locale, { style: "currency", currency: this.currency }).format(n);
    } catch {
      return new Intl.NumberFormat(this.locale).format(n);
    }
  }

  private renderDetail(e: DryRunEffect, id: string) {
    const l = this.l;
    return html`<div class="ui-dry__detail" id=${id}>
      ${e.diff
        ? html`<div class="ui-dry__diff">
            ${e.diff.before !== undefined ? html`<p class="ui-dry__del"><span class="tc-sr-only">${l.before}: </span><span aria-hidden="true">−</span>${e.diff.before}</p>` : nothing}
            ${e.diff.after !== undefined ? html`<p class="ui-dry__ins"><span class="tc-sr-only">${l.after}: </span><span aria-hidden="true">+</span>${e.diff.after}</p>` : nothing}
          </div>`
        : nothing}
      ${e.fields?.length
        ? html`<table class="ui-dry__fields">
            <thead><tr><th scope="col">${l.field}</th><th scope="col">${l.before}</th><th scope="col">${l.after}</th></tr></thead>
            <tbody>
              ${e.fields.map(
                (f) => html`<tr><th scope="row">${f.label}</th><td class="ui-dry__old">${f.before ?? "–"}</td><td class="ui-dry__new">${f.after ?? "–"}</td></tr>`,
              )}
            </tbody>
          </table>`
        : nothing}
      ${e.amount !== undefined ? html`<p class="ui-dry__receipt"><span>${l.amount}</span> <strong>${this.money(e.amount)}</strong></p>` : nothing}
    </div>`;
  }

  private renderEffect(e: DryRunEffect, focusable: string) {
    const nf = new Intl.NumberFormat(this.locale);
    const count = e.count ?? 1;
    const aside = e.amount !== undefined ? this.money(e.amount) : count > 1 ? `${nf.format(count)} ${count === 1 ? this.l.record : this.l.records}` : "";
    const body = html`<span class="ui-dry__target">${e.target}</span>${e.summary ? html`<span class="ui-dry__summary">${e.summary}</span>` : nothing}`;
    if (!hasDetail(e))
      return html`<li class="ui-dry__item"><div class="ui-dry__row" data-id=${e.id}><span class="ui-dry__text">${body}</span>${aside ? html`<span class="ui-dry__aside">${aside}</span>` : nothing}</div></li>`;
    const open = this.expanded.includes(e.id);
    const did = `${this.uid}-d-${KINDS.indexOf(e.kind)}-${this.effects.indexOf(e)}`;
    return html`<li class="ui-dry__item">
      <button
        type="button"
        class="ui-dry__row"
        data-id=${e.id}
        aria-expanded=${open ? "true" : "false"}
        aria-controls=${did}
        tabindex=${e.id === focusable ? 0 : -1}
        @click=${() => {
          this.focusId = e.id;
          this.toggle(e.id);
        }}
      >
        <span class="ui-dry__chev" aria-hidden="true">${chevron()}</span>
        <span class="ui-dry__text">${body}</span>${aside ? html`<span class="ui-dry__aside">${aside}</span>` : nothing}
      </button>
      ${open ? this.renderDetail(e, did) : nothing}
    </li>`;
  }

  private renderEffects() {
    const l = this.l;
    const nf = new Intl.NumberFormat(this.locale);
    if (!this.effects.length) return html`<p class="ui-dry__empty">${l.empty}</p>`;
    const openable = this.effects.filter(hasDetail).map((e) => e.id);
    const focusable = openable.includes(this.focusId) ? this.focusId : openable[0];
    const records = this.effects.reduce((n, e) => n + (e.count ?? 1), 0);
    const charged = this.effects.reduce((n, e) => n + (e.kind === "charge" ? (e.amount ?? 0) : 0), 0);
    const changes = this.effects.length;
    const totals = [
      `${nf.format(changes)} ${changes === 1 ? l.change : l.changes}`,
      records !== changes ? `${nf.format(records)} ${records === 1 ? l.record : l.records}` : "",
      charged ? `${this.money(charged)} ${l.charged}` : "",
    ].filter(Boolean);
    return html`<div class="ui-dry__groups" @keydown=${this.onRowKey}>
        ${KINDS.map((kind) => {
          const items = this.effects.filter((e) => e.kind === kind);
          if (!items.length) return nothing;
          const hid = `${this.uid}-g-${kind}`;
          return html`<section class="ui-dry__group" data-kind=${kind} aria-labelledby=${hid}>
            <h4 class="ui-dry__group-head" id=${hid}>
              <span class="ui-dry__kind" aria-hidden="true">${lucide(12, kindIcons[kind])}</span>${l[kind]} <span class="ui-dry__count">${nf.format(items.length)}</span>
            </h4>
            <ul class="ui-dry__list">${items.map((e) => this.renderEffect(e, focusable))}</ul>
          </section>`;
        })}
      </div>
      <p class="ui-dry__totals">${totals.join(" · ")}</p>`;
  }

  protected override render() {
    const l = this.l;
    const status = this.status;
    const pill = { simulating: l.simulatingPill, ready: l.dryRun, failed: l.failedPill, ran: l.done }[status];
    const time = this.simulatedAt !== undefined ? formatDate(this.simulatedAt, this.locale, { hour: "numeric", minute: "2-digit" }) : "";
    return html`
      <span class="tc-sr-only" role="status">${this.announce}</span>
      ${cardHead({
        icon: runIcon,
        title: this.heading,
        subtitle: this.description || undefined,
        id: `${this.uid}-title`,
        aside: html`<span class="ui-dry__pill" data-status=${status}>${status === "ran" ? lucide(12, checkIcon) : nothing}${status === "simulating" ? html`<span class="ui-dry__spin" aria-hidden="true"></span>` : nothing}${pill}</span>`,
      })}
      <div class="ui-dry__card" aria-busy=${status === "simulating" ? "true" : "false"}>
        ${status === "ready" || status === "ran"
          ? html`<p class="ui-dry__banner" data-status=${status}>${lucide(14, status === "ran" ? checkIcon : infoIcon)}${status === "ran" ? l.ranBanner : l.notYet}</p>`
          : nothing}
        ${status === "simulating"
          ? html`<div class="ui-dry__pending"><p class="ui-dry__pending-text">${l.simulating}</p><span class="ui-dry__bone"></span><span class="ui-dry__bone" data-short></span><span class="ui-dry__bone"></span></div>`
          : status === "failed"
            ? html`<div class="ui-dry__failed"><p>${this.error || l.failed}</p><button type="button" class="ui-dry__btn" @click=${() => this.resimulate()}>${l.resimulate}</button></div>`
            : html`${this.warnings.length && status === "ready"
                ? html`<ul class="ui-dry__warnings">
                    ${this.warnings.map((w) => html`<li class="ui-dry__warning">${lucide(14, warnIcon)}<span><span class="tc-sr-only">${l.warning}: </span>${w}</span></li>`)}
                  </ul>`
                : nothing}
              ${this.renderEffects()}`}
        ${this.runFailed ? html`<p class="ui-dry__msg">${l.runFailed}</p>` : nothing}
        ${status === "ran"
          ? nothing
          : html`<div class="ui-dry__foot">
              <p class="ui-dry__when">
                ${time && status === "ready" ? html`<span>${fill(l.simulatedAt, { time })}</span>` : nothing}
                ${status === "ready" ? html`<button type="button" class="ui-dry__link" ?disabled=${this.busy} @click=${() => this.resimulate()}>${l.resimulate}</button>` : nothing}
              </p>
              <div class="ui-dry__actions">
                <button type="button" class="ui-dry__btn ui-dry__btn--ghost" ?disabled=${this.busy} @click=${() => this.emit("tc-cancel", null)}>${l.cancel}</button>
                ${this.noEdit ? nothing : html`<button type="button" class="ui-dry__btn" ?disabled=${this.busy} @click=${() => this.emit("tc-edit", null)}>${l.edit}</button>`}
                <button type="button" class="ui-dry__btn ui-dry__btn--primary" ?disabled=${status !== "ready"} aria-busy=${ifDefined(this.busy ? "true" : undefined)} @click=${() => void this.run()}>
                  ${this.busy ? l.running : l.run}
                </button>
              </div>
            </div>`}
      </div>
    `;
  }

  static override css = dryRunCss;
}

if (!customElements.get("tc-dry-run")) customElements.define("tc-dry-run", TcDryRun);

declare global {
  interface HTMLElementTagNameMap {
    "tc-dry-run": TcDryRun;
  }
}
