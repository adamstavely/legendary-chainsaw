import { html, nothing, svg, type ReactiveController } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import type { ApprovalArgs, ApprovalDecision, ApprovalRequest, ApprovalRequestsChange, ApprovalStackLabels, ApprovalStatus, ApprovalStatusChange, TcApprovalCard } from "../approval-card";
// The stack draws its top request as a card of its own; approval-card imports this module, so the cycle only runs at render
import "../approval-card";
import { checkIcon, crossIcon, pencilIcon, renderApprovalArgs, renderApprovalDiff } from "./approval-parts";
import { cardHead } from "./card-head";

/*
 * tc-approval-card with `requests`: the approval requests of one agent run as a stack. The first pending request is
 * on top – drawn as a tc-approval-card of its own, so it has everything a single card has (the diff, the arguments
 * and their editor, why, consequences, evidence, Ask for changes) – with up to two cards peeking out behind it. A
 * decision drops it into the Decided list below and the next one rises. A strip above says where the run stands in
 * words: "Waiting on you 2 · Decided 1/3 · Paused – 3 steps wait on 2 requests".
 * Keyboard: the top card's own keys; the Decided list is one tab stop – ↑ ↓ Home End move, Enter or Space folds a row
 * open. After a decision focus moves to the next card (not onto its Approve), or to the decided row when none is left.
 */

const p = "ui-ap";

export const defaultApprovalStackLabels: ApprovalStackLabels = {
  heading: "Approvals",
  waiting: "Waiting on you",
  decided: "Decided",
  run: "Run",
  allDecided: "All decided",
  nothingWaits: "Nothing waits on you",
  empty: "No approvals in this run yet",
  blocking: "Blocking",
  holds: "Holds",
  held: "Held",
  released: "Released",
  approved: "Approved",
  denied: "Denied",
  "changes-requested": "Changes asked",
  approvedEdited: "Approved with changes",
  changed: "Changed",
  asked: "As asked",
  note: "Note",
  diff: "Changes",
  args: "Arguments",
};

/* Layers and pause: Lucide (ISC, lucide.dev) */
const layersIcon = svg`<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"></path><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"></path><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"></path>`;
const pauseIcon = html`<svg class="ui-ap__mini" viewBox="0 0 24 24" aria-hidden="true">${svg`<rect x="14" y="4" width="4" height="16" rx="1"></rect><rect x="6" y="4" width="4" height="16" rx="1"></rect>`}</svg>`;
const chevronIcon = html`<svg class="ui-ap__mini" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="m6 9 6 6 6-6"></path>`}</svg>`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** The keys whose values differ */
const changedKeys = (a: ApprovalArgs = {}, b: ApprovalArgs = {}) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
const fmtCache = new Map<string, Intl.DateTimeFormat>();
/** "6m ago" against `now`; without it the time of day */
function when(t: number | undefined, now: number | undefined, locale: string | undefined, justNow: string) {
  if (t === undefined) return "";
  if (now === undefined) {
    const key = locale ?? "";
    let f = fmtCache.get(key);
    if (!f) fmtCache.set(key, (f = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" })));
    return f.format(t);
  }
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return justNow;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** The stack: what's open, the decided list's tab stop and folds, and focus after a decision */
export class ApprovalStack implements ReactiveController {
  /** The decided row folded open, by request id */
  expanded: string | null = null;
  /** The decided row with the list's tab stop */
  activeRow: string | null = null;
  /** Requests decided here, most recent first – they head the list and say "just now" without a decision time */
  decidedHere: string[] = [];
  /** The card rising after a decision, and the row landing */
  rising: string | null = null;
  landing: string | null = null;
  /** After a decision, focus follows once the request has left the stack */
  private focusAfter: string | null = null;

  constructor(
    private readonly host: TcApprovalCard,
    private readonly uid: string,
  ) {
    host.addController(this);
  }
  hostConnected() {}

  private get words(): ApprovalStackLabels {
    return { ...defaultApprovalStackLabels, ...this.host.stackLabels };
  }
  get open() {
    return (this.host.requests ?? []).filter((r) => r.status === "pending");
  }
  /** Decided requests: those decided here first (most recent first), then the rest, latest decision first */
  private get decided() {
    const here = this.decidedHere;
    const rank = (r: ApprovalRequest) => {
      const i = here.indexOf(r.id);
      return i < 0 ? Infinity : i;
    };
    return (this.host.requests ?? [])
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => r.status !== "pending")
      .sort((a, b) => rank(a.r) - rank(b.r) || (b.r.decidedAt ?? -Infinity) - (a.r.decidedAt ?? -Infinity) || a.i - b.i)
      .map(({ r }) => r);
  }

  /** The top card decided: the request moves to the list, the next one rises */
  private decide(r: ApprovalRequest, e: CustomEvent<ApprovalStatusChange>) {
    // The top card never decides itself – the stack does, so a page that keeps `requests` keeps the card open
    e.stopPropagation();
    e.preventDefault();
    const { status, note, args } = e.detail;
    if (status === "pending") return;
    const host = this.host;
    const edited = status === "approved" && !!e.detail.edited;
    const next: ApprovalRequest = {
      ...r,
      status,
      ...(host.now !== undefined ? { decidedAt: host.now } : {}),
      ...(note ? { note } : {}),
      ...(edited ? { args, edited: true, originalArgs: r.args } : {}),
    };
    const requests = (host.requests ?? []).map((x) => (x.id === r.id ? next : x));
    const following = requests.find((x) => x.status === "pending");
    const w = this.words;
    this.decidedHere = [r.id, ...this.decidedHere.filter((id) => id !== r.id)];
    this.landing = r.id;
    this.rising = following?.id ?? null;
    this.focusAfter = host.contains(document.activeElement) ? r.id : null;
    host.announce = `${edited ? w.approvedEdited : w[status]}: ${r.heading}. ${following ? `Next: ${following.heading}.` : `${w.nothingWaits}.`}`;
    const detail: ApprovalRequestsChange = { requests, request: next, status, ...(note ? { note } : {}), ...(args && status === "approved" ? { args, edited } : {}) };
    if (host.dispatchEvent(new CustomEvent("tc-requests-change", { detail, bubbles: true, composed: true, cancelable: true }))) host.requests = requests;
    host.requestUpdate();
  }

  private focusRow(id: string) {
    this.activeRow = id;
    this.host.requestUpdate();
    void this.host.updateComplete.then(() => this.host.querySelector<HTMLElement>(`.ui-ap__row[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  }
  private onListKey(e: KeyboardEvent, ids: string[]) {
    const at = ids.indexOf(this.activeRow ?? ids[0]);
    const to = e.key === "ArrowDown" ? Math.min(ids.length - 1, at + 1) : e.key === "ArrowUp" ? Math.max(0, at - 1) : e.key === "Home" ? 0 : e.key === "End" ? ids.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    this.focusRow(ids[to]);
  }

  hostUpdate() {
    if (!this.host.requests) return;
    const decided = this.decided;
    if (!decided.some((r) => r.id === this.activeRow)) this.activeRow = decided[0]?.id ?? null;
  }
  hostUpdated() {
    const id = this.focusAfter;
    if (!id || this.open.some((r) => r.id === id)) return;
    this.focusAfter = null;
    const next = this.host.querySelector<HTMLElement>(".ui-ap__top");
    if (next) next.focus({ preventScroll: true });
    else this.focusRow(id);
  }

  private renderStats(open: ApprovalRequest[], decidedCount: number) {
    const w = this.words;
    const held = [...new Set(open.flatMap((r) => r.holds ?? []))];
    const holding = open.filter((r) => r.holds?.length).length;
    const runText = held.length
      ? `Paused – ${plural(held.length, "step waits", "steps wait")} on ${plural(holding, "request", "requests")}`
      : open.length
        ? `Running – ${plural(open.length, "request waits", "requests wait")} on you`
        : `Running – ${w.allDecided.toLowerCase()}`;
    return html`<dl class=${`${p}__stats`}>
      <div class="ui-ap__tally"><dt>${w.waiting}</dt><dd>${open.length}</dd></div>
      <div class="ui-ap__tally"><dt>${w.decided}</dt><dd><span>${decidedCount}<span class="ui-ap__of">/${this.host.requests?.length ?? 0}</span></span></dd></div>
      <div class="ui-ap__tally ui-ap__tally--run" ?data-paused=${held.length > 0}><dt>${w.run}</dt><dd>${held.length ? pauseIcon : nothing}${runText}</dd></div>
    </dl>`;
  }

  /** The top request: who asks, when and where it is in the stack, then the request as a card of its own */
  private renderTop(r: ApprovalRequest, count: number) {
    const host = this.host;
    const w = this.words;
    const meta = [r.agent?.name, r.kind, when(r.at, host.now, host.locale, "just now")].filter(Boolean).join(" · ");
    const holds = r.holds ?? [];
    const stop = (e: Event) => e.stopPropagation();
    const approve = host.onApprove;
    return html`<div class=${`${p}__meta`}>
        <span class="ui-ap__meta-text">${meta}</span>
        ${r.blocking ? html`<span class="ui-ap__blocking"><span class="ui-ap__dot" aria-hidden="true"></span>${w.blocking}</span>` : nothing}
        ${count > 1 ? html`<span class="ui-ap__pos">1 of ${count}</span>` : nothing}
      </div>
      <tc-approval-card
        class=${`${p}__top`}
        tabindex="-1"
        ?data-rise=${this.rising === r.id}
        .look=${host.look}
        .hideIcon=${host.hideIcon}
        .heading=${r.heading}
        .description=${r.description}
        .risk=${r.risk}
        .agent=${r.agent}
        .why=${r.why}
        .details=${r.details}
        .diff=${r.diff}
        .args=${r.args}
        .argsSchema=${r.argsSchema}
        .editableArgs=${host.editableArgs}
        .consequences=${r.consequences}
        .evidence=${r.evidence}
        .allowAlways=${false}
        .allowChanges=${true}
        .shortcuts=${host.shortcuts}
        .onApprove=${approve ? (d: ApprovalDecision) => approve({ ...d, request: r }) : undefined}
        @tc-status-change=${(e: CustomEvent<ApprovalStatusChange>) => this.decide(r, e)}
        @tc-deny=${stop}
      ></tc-approval-card>
      ${holds.length ? html`<p class=${`${p}__holds`}>${pauseIcon}<span>${w.holds} ${plural(holds.length, "step", "steps")}: ${holds.join(", ")}</span></p>` : nothing}`;
  }

  private renderStack(open: ApprovalRequest[]) {
    const w = this.words;
    if (!this.host.requests?.length) return html`<p class="ui-ap__empty">${w.empty}</p>`;
    if (!open.length) return html`<p class="ui-ap__empty" data-clear><span class="ui-ap__mark" aria-hidden="true">${checkIcon}</span>${w.nothingWaits}</p>`;
    const peeks = Math.min(open.length - 1, 2);
    return html`<div class=${`${p}__stack`} data-peeks=${peeks}>
      ${Array.from({ length: peeks }, (_, i) => html`<div class="ui-ap__peek" data-depth=${peeks - i} aria-hidden="true"></div>`)}
      ${keyed(open[0].id, this.renderTop(open[0], open.length))}
    </div>`;
  }

  private renderDecided(decided: ApprovalRequest[]) {
    if (!decided.length) return nothing;
    const host = this.host;
    const w = this.words;
    const ids = decided.map((r) => r.id);
    const active = this.activeRow ?? ids[0];
    const headId = `${this.uid}-decided`;
    return html`<div class=${`${p}__decided`}>
      <h4 class="ui-ap__sub" id=${headId}>${w.decided} <span class="ui-ap__count">${decided.length}</span></h4>
      <ul class="ui-ap__list" aria-labelledby=${headId} @keydown=${(e: KeyboardEvent) => this.onListKey(e, ids)}>
        ${repeat(decided, (r) => r.id, (r, n) => {
          const open = this.expanded === r.id;
          const detailId = `${this.uid}-d-${n}`;
          const time = r.decidedAt !== undefined ? when(r.decidedAt, host.now, host.locale, "just now") : this.decidedHere.includes(r.id) ? "just now" : "";
          const status = r.status as Exclude<ApprovalStatus, "pending">;
          const edited = status === "approved" && !!r.edited;
          const changed = edited ? changedKeys(r.originalArgs, r.args) : [];
          const hasDetail = !!(r.description || r.note || r.diff?.lines.length || r.args || r.holds?.length);
          return html`<li class="ui-ap__item" ?data-land=${this.landing === r.id}>
            <button
              type="button"
              class=${`${p}__row`}
              data-id=${r.id}
              data-status=${status}
              tabindex=${r.id === active ? "0" : "-1"}
              aria-expanded=${ifDefined(hasDetail ? (open ? "true" : "false") : undefined)}
              aria-controls=${ifDefined(hasDetail ? detailId : undefined)}
              @focus=${() => (this.activeRow = r.id)}
              @click=${() => {
                if (!hasDetail) return;
                this.expanded = open ? null : r.id;
                host.requestUpdate();
              }}
            >
              <span class="ui-ap__mark" data-status=${status} aria-hidden="true">${status === "approved" ? checkIcon : status === "denied" ? crossIcon : pencilIcon}</span>
              <span class="ui-ap__item-title">${r.heading}</span><span class="tc-sr-only">, </span>
              <span class="ui-ap__item-meta">${r.agent ? `${r.agent.name} · ` : nothing}${edited ? w.approvedEdited : w[status]}${time ? ` · ${time}` : nothing}</span>
              ${hasDetail ? html`<span class="ui-ap__chev" aria-hidden="true">${chevronIcon}</span>` : nothing}
            </button>
            ${hasDetail
              ? html`<div class=${`${p}__fold`} id=${detailId} ?hidden=${!open}>
                  ${r.description ? html`<p class="ui-ap__said">${r.description}</p>` : nothing}
                  ${r.note ? html`<p class="ui-ap__said"><span class="ui-ap__eyebrow">${w.note}</span>${r.note}</p>` : nothing}
                  ${open && r.diff?.lines.length ? renderApprovalDiff(r.diff, w.diff) : nothing}
                  ${changed.length ? html`<p class="ui-ap__said"><span class="ui-ap__eyebrow">${w.changed}</span><span class="tc-sr-only">: </span>${changed.join(", ")}</p>` : nothing}
                  ${open && r.args ? renderApprovalArgs(r.args, w.args) : nothing}
                  ${open && edited && r.originalArgs ? renderApprovalArgs(r.originalArgs, w.asked) : nothing}
                  ${r.holds?.length ? html`<p class="ui-ap__holds">${pauseIcon}<span>${status === "approved" ? w.released : w.held} ${plural(r.holds.length, "step", "steps")}: ${r.holds.join(", ")}</span></p>` : nothing}
                </div>`
              : nothing}
          </li>`;
        })}
      </ul>
    </div>`;
  }

  render() {
    const host = this.host;
    const w = this.words;
    const open = this.open;
    const decided = this.decided;
    const clean = host.resolvedLook === "clean";
    const any = !!host.requests?.length;
    const head = cardHead({
      icon: host.icon ? (host.icon.cloneNode(true) as Element) : layersIcon,
      title: host.heading || w.heading,
      id: `${this.uid}-title`,
      subtitle: host.description ? html`<span id=${`${this.uid}-desc`}>${typeof host.description === "string" ? host.description : host.description.cloneNode(true)}</span>` : nothing,
      aside: any ? html`<span class="ui-ap__pill" data-tone=${open.length ? "waiting" : "done"}><span class="ui-ap__dot" aria-hidden="true"></span>${open.length ? w.waiting : w.allDecided}</span>` : nothing,
    });
    return html`${clean ? nothing : head}
      <div class="ui-ap__card">
        ${clean ? head : nothing}
        ${any ? this.renderStats(open, decided.length) : nothing}
        <div class="ui-ap__stack-body">${this.renderStack(open)}${this.renderDecided(decided)}</div>
      </div>`;
  }
}

/** The stack's styles, appended to tc-approval-card's; scoped to [data-stack] where the card's own would apply */
export const approvalStackCss = /* css */ `
[data-ui="ap"][data-stack] {
  /* How far each card behind the top one peeks out */
  --tc-approval-card-peek: 6px;
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-stack] { padding: 0; border-radius: var(--tc-card-radius); background: transparent; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ap"][data-stack] > .ui-ap__card { background: var(--tc-surface-raised); }
.ui-ap__pill {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  height: var(--tc-pill-h-lg);
  padding: 0 var(--tc-pill-px-lg);
  border-radius: var(--tc-pill-radius);
  font-size: var(--tc-pill-font-size-lg);
  font-weight: var(--tc-pill-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
}
.ui-ap__pill[data-tone="waiting"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-ap__pill[data-tone="done"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-ap__dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
/* The strip in words: waiting, decided, the run */
.ui-ap__stats { display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: var(--tc-space-1) var(--tc-space-6); margin: 0; padding: var(--tc-space-3) var(--tc-space-4); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
:where([data-look="clean"], [data-look="clean"] *).ui-ap__stats { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-ap__tally { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-ap__tally dt,
.ui-ap__eyebrow { color: var(--tc-eyebrow-color); font-size: var(--tc-eyebrow-font-size); font-weight: var(--tc-eyebrow-font-weight); line-height: var(--tc-eyebrow-line-height); letter-spacing: var(--tc-eyebrow-tracking); text-transform: var(--tc-eyebrow-transform); }
.ui-ap__tally dd { display: flex; align-items: center; gap: var(--tc-space-1-5); min-width: 0; margin: 0; color: var(--tc-text-primary); font-size: var(--tc-font-size-lg); font-weight: var(--tc-font-weight-medium); font-variant-numeric: tabular-nums; }
.ui-ap__of { color: var(--tc-text-muted); font-weight: var(--tc-font-weight-regular); }
.ui-ap__tally--run dd { font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-regular); }
.ui-ap__tally--run[data-paused] dd { color: var(--tc-status-warning-fg); }
.ui-ap__stack-body { display: grid; gap: var(--tc-space-5); padding: var(--tc-space-4); }
/* The stack: the top card, with up to two peeking out under it */
.ui-ap__stack { position: relative; isolation: isolate; display: grid; gap: var(--tc-space-2); }
.ui-ap__stack[data-peeks="1"] { padding-bottom: var(--tc-approval-card-peek); }
.ui-ap__stack[data-peeks="2"] { padding-bottom: calc(2 * var(--tc-approval-card-peek)); }
.ui-ap__peek { position: absolute; right: 0; bottom: 0; left: 0; z-index: -1; height: var(--tc-space-8); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); transform: scale(0.965); transform-origin: 50% 100%; }
.ui-ap__peek[data-depth="2"] { z-index: -2; transform: translateY(var(--tc-approval-card-peek)) scale(0.93); }
.ui-ap__top { outline: none; }
.ui-ap__top:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-ap__top[data-rise] { animation: ui-ap-in var(--tc-duration-slower) var(--tc-ease-move) both; }
.ui-ap__meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-2); min-width: 0; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
.ui-ap__meta-text { min-width: 0; }
.ui-ap__blocking { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); }
.ui-ap__pos { margin-left: auto; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-ap__holds { display: flex; align-items: flex-start; gap: var(--tc-space-1-5); margin: 0; color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
.ui-ap__holds > .ui-ap__mini { margin-top: var(--tc-space-0-5); color: var(--tc-status-warning-fg); }
.ui-ap__empty { display: flex; align-items: center; gap: var(--tc-space-2); margin: 0; padding: var(--tc-space-3) 0; color: var(--tc-text-muted); }
/* Decided: a row per decision, folding open */
.ui-ap__decided { display: grid; gap: var(--tc-space-2); }
.ui-ap__sub { display: flex; align-items: center; gap: var(--tc-space-1-5); margin: 0; color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); }
.ui-ap__count { color: var(--tc-text-muted); font-weight: var(--tc-font-weight-regular); font-variant-numeric: tabular-nums; }
.ui-ap__list { display: grid; gap: var(--tc-space-0-5); margin: 0; padding: 0; list-style: none; }
.ui-ap__item[data-land] { animation: ui-ap-in var(--tc-duration-slower) var(--tc-ease-move) both; }
.ui-ap__row { display: flex; align-items: center; gap: var(--tc-space-2-5); width: 100%; min-height: var(--tc-control-h-md); padding: var(--tc-space-1-5) var(--tc-space-2); border: 0; border-radius: var(--tc-control-radius-md); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.ui-ap__row:hover { background: var(--tc-action-ghost-bg-hover); }
.ui-ap__row:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-ap__mark[data-status="denied"],
.ui-ap__mark[data-status="changes-requested"] { background: var(--tc-fill-default); color: var(--tc-text-muted); }
.ui-ap__empty .ui-ap__mark { animation: none; }
.ui-ap__item-title { flex: 1 1 auto; min-width: 0; overflow: hidden; color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); white-space: nowrap; text-overflow: ellipsis; }
.ui-ap__item-meta { flex: none; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); white-space: nowrap; }
.ui-ap__chev { display: inline-flex; color: var(--tc-icon-muted); }
.ui-ap__chev .ui-ap__mini { transition: transform var(--tc-duration-base) var(--tc-ease-move); }
.ui-ap__row[aria-expanded="true"] .ui-ap__chev .ui-ap__mini { transform: rotate(180deg); }
.ui-ap__fold { display: grid; gap: var(--tc-space-2-5); padding: var(--tc-space-1) var(--tc-space-2) var(--tc-space-3) var(--tc-space-10); }
.ui-ap__fold[hidden] { display: none; }
/* The marks here are icons, not the resolved row's drawn path */
.ui-ap__mark .ui-ap__mini path { stroke-dasharray: none; stroke-dashoffset: 0; animation: none; }
.ui-ap__said { display: grid; gap: var(--tc-space-0-5); margin: 0; color: var(--tc-text-secondary); }
@container (max-width: 400px) {
  .ui-ap__stats { grid-template-columns: auto minmax(0, 1fr); }
  .ui-ap__tally--run { grid-column: 1 / -1; }
  .ui-ap__item-meta { display: none; }
  .ui-ap__fold { padding-left: var(--tc-space-2); }
}
`;
