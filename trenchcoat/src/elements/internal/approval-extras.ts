import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";

/*
 * More of tc-approval-card's parts, kept out of the element module so it stays inside its size budget
 * (audit/shared-internals-adr.md): the blast radius (what an approval touches, with a sample and "Adjust scope"), the
 * reversibility tag and its line, the payment receipt, and the delayed run ("Runs in 10s · Cancel") as a controller
 * with its own timer. The element's buttons, resolved row, narrow layouts and motion styles live here too
 * (approvalCardTailCss), appended to the element's own CSS in the order they always had, then the styles of the parts
 * drawn here (approvalExtrasCss).
 */

/** One group an approval touches: how many of what */
export type ApprovalBlastGroup = { label: string; count: number };
/** What an approval touches: counts per group, a few of the items, and whether the person may narrow it */
export type ApprovalBlastRadius = {
  groups: ApprovalBlastGroup[];
  /** The first few affected items, by name */
  sample?: string[];
  /** How many the sample is drawn from, for "and 1,236 more" – defaults to every group's count added up */
  sampleOf?: number;
  /** The word for what's counted, after the total on the buttons and in the summary – default "items" */
  noun?: string;
  /** false hides "Adjust scope" */
  adjustable?: boolean;
};
/** Whether an action can be taken back afterwards */
export type ApprovalReversibility = "reversible" | "partial" | "irreversible";
/** One line of a payment */
export type ApprovalPaymentItem = { label: string; amount: number };
/** A purchase the action makes – the card is only ever shown masked ("Visa ···· 4242"); long digit runs are masked anyway */
export type ApprovalPayment = {
  merchant: string;
  items: ApprovalPaymentItem[];
  /** ISO 4217 code, e.g. "USD" */
  currency: string;
  /** Defaults to the items added up */
  total?: number;
  /** The card or account charged, e.g. "Visa ···· 4242" */
  card?: string;
};
/** The words of the blast radius, the reversibility tag, the payment and the delayed run – rename any through `extrasLabels` */
export type ApprovalExtrasLabels = Record<
  "affects" | "more" | "adjustScope" | "narrowNote" | "items" | ApprovalReversibility | `${ApprovalReversibility}Note` | "payment" | "total" | "chargedTo" | "runsIn" | "runsInSr" | "cancelRun" | "running",
  string
>;
export const defaultApprovalExtrasLabels: ApprovalExtrasLabels = {
  affects: "Affects",
  more: "and {n} more",
  adjustScope: "Adjust scope",
  narrowNote: "Narrow the scope: ",
  items: "items",
  reversible: "Reversible",
  partial: "Partly reversible",
  irreversible: "Irreversible",
  reversibleNote: "It can be undone afterwards.",
  partialNote: "Some of it can be undone afterwards; the rest stays.",
  irreversibleNote: "It can't be undone once it runs.",
  payment: "Payment",
  total: "Total",
  chargedTo: "Charged to",
  runsIn: "Runs in {s}s",
  runsInSr: "Runs in {s} seconds unless cancelled.",
  cancelRun: "Cancel",
  running: "Running",
};
/** Details of the events */
export type ApprovalScopeAdjust = { groups: ApprovalBlastGroup[]; total: number };
export type ApprovalRunCancel = { left: number };

/** "{n}" and "{s}" in a label, filled in */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
/** Every group's count added up */
export const blastTotal = (b: ApprovalBlastRadius | undefined) => (b ? b.groups.reduce((sum, g) => sum + Math.max(0, g.count), 0) : 0);
const num = (n: number, locale?: string) => n.toLocaleString(locale);
/** A digit run of 8 or more (a card or account number) becomes "···· 4242" */
export const maskCard = (s: string) =>
  s.replace(/\d[\d -]{6,}\d/g, (m) => {
    const d = m.replace(/\D/g, "");
    return d.length >= 8 ? `···· ${d.slice(-4)}` : m;
  });
function money(n: number, currency: string, locale?: string) {
  try {
    return n.toLocaleString(locale, { style: "currency", currency });
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

/* Undo-2, contrast and lock: Lucide (ISC, lucide.dev) */
const REV_ICON: Record<ApprovalReversibility, ReturnType<typeof svg>> = {
  reversible: svg`<path d="M9 14 4 9l5-5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>`,
  partial: svg`<circle cx="12" cy="12" r="10"></circle><path d="M12 18a6 6 0 0 0 0-12v12z"></path>`,
  irreversible: svg`<rect width="18" height="11" x="3" y="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>`,
};

/** The reversibility tag beside the risk badge: an icon and a word, never colour alone */
export const renderReversibility = (r: ApprovalReversibility | undefined, l: ApprovalExtrasLabels) =>
  r && r in REV_ICON
    ? html`<span class="ui-ap__rev" data-rev=${r}><svg viewBox="0 0 24 24" aria-hidden="true">${REV_ICON[r]}</svg>${l[r]}</span>`
    : nothing;
/** Its line in the card: the page's words, or the default for the kind */
export const renderReversibilityNote = (r: ApprovalReversibility | undefined, note: string | undefined, l: ApprovalExtrasLabels) =>
  r && r in REV_ICON ? html`<p class="ui-ap__rev-note" data-rev=${r}>${note ?? l[`${r}Note`]}</p>` : nothing;

/** The count on Approve and Deny: "1,243", with the noun for screen readers */
export const renderButtonTotal = (b: ApprovalBlastRadius | undefined, l: ApprovalExtrasLabels, locale?: string) => {
  const total = blastTotal(b);
  return b?.groups.length ? html`<span class="ui-ap__total"> ${num(total, locale)}<span class="ui-ap__sr"> ${b.noun ?? l.items}</span></span>` : nothing;
};

/** What the approval touches: the groups' counts, a sample with "and N more", and "Adjust scope" */
export function renderBlast(b: ApprovalBlastRadius | undefined, l: ApprovalExtrasLabels, o: { id: string; locale?: string; busy: boolean; adjust: () => void }) {
  if (!b?.groups.length) return nothing;
  const total = blastTotal(b);
  const sample = b.sample ?? [];
  const more = Math.max(0, (b.sampleOf ?? total) - sample.length);
  return html`<div class="ui-ap__blast">
    <div class="ui-ap__blast-head">
      <span class="ui-ap__blast-label" id=${o.id}>${l.affects}
        <span class="ui-ap__sr">${num(total, o.locale)} ${b.noun ?? l.items}:</span></span>
      <ul class="ui-ap__blast-groups">
        ${b.groups.map((g) => html`<li class="ui-ap__blast-group"><span class="ui-ap__blast-count">${num(g.count, o.locale)}</span> ${g.label}</li>`)}
      </ul>
      ${b.adjustable === false
        ? nothing
        : html`<button type="button" class="ui-ap__btn ui-ap__btn--ghost ui-ap__adjust" aria-disabled=${ifDefined(o.busy ? "true" : undefined)} @click=${o.adjust}>${l.adjustScope}</button>`}
    </div>
    ${sample.length
      ? html`<ul class="ui-ap__blast-sample">
          ${sample.map((s) => html`<li class="ui-ap__blast-item">${s}</li>`)}
          ${more ? html`<li class="ui-ap__blast-more">${fill(l.more, { n: num(more, o.locale) })}</li>` : nothing}
        </ul>`
      : nothing}
  </div>`;
}

/** A purchase as a compact receipt: merchant, lines, total, and the (masked) card charged */
export function renderPayment(pay: ApprovalPayment | undefined, l: ApprovalExtrasLabels, locale?: string) {
  if (!pay) return nothing;
  const total = pay.total ?? pay.items.reduce((sum, i) => sum + i.amount, 0);
  return html`<div class="ui-ap__pay">
    <div class="ui-ap__pay-head"><span class="ui-ap__pay-label">${l.payment}</span><span class="ui-ap__pay-merchant">${pay.merchant}</span></div>
    <dl class="ui-ap__pay-lines">
      ${pay.items.map((i) => html`<div class="ui-ap__pay-line"><dt>${i.label}</dt><dd>${money(i.amount, pay.currency, locale)}</dd></div>`)}
      <div class="ui-ap__pay-line ui-ap__pay-total"><dt>${l.total}</dt><dd>${money(total, pay.currency, locale)}</dd></div>
    </dl>
    ${pay.card ? html`<p class="ui-ap__pay-card">${l.chargedTo} <span class="ui-ap__pay-card-name">${maskCard(pay.card)}</span></p>` : nothing}
  </div>`;
}

type DelayContext = {
  /** Approved, with a delay, not decided otherwise */
  active: boolean;
  /** The delay, ms */
  ms: number;
  /** The page's clock, when it keeps one */
  now: number | undefined;
  /** The element's one clock read */
  wall: () => number;
  /** The delay ran out – once per approval */
  fire: () => void;
};

/**
 * The delayed run: from the approval it counts down `ms` – on the page's `now` when given, else on its own clock, one
 * timeout per second (no animation frames) – and fires once when it runs out. Cancel stops it for this approval;
 * a new approval starts it again
 */
export class ApprovalDelay implements ReactiveController {
  /** When the run starts, epoch ms – null while not counting */
  at: number | null = null;
  private clock = 0;
  private done = false;
  private stopped = false;
  private timer = 0;

  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly get: () => DelayContext,
  ) {
    host.addController(this);
  }

  /** Counting down now: the Cancel row shows */
  get counting() {
    return this.at !== null && !this.done && !this.stopped && this.get().active;
  }
  /** Milliseconds left */
  get left() {
    return this.at === null ? 0 : Math.max(0, this.at - (this.get().now ?? this.clock));
  }
  /** Cancel pressed: never fires for this approval */
  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.host.requestUpdate();
  }

  hostUpdated() {
    const c = this.get();
    if (!c.active || !(c.ms > 0)) {
      if (this.at !== null || this.stopped) {
        clearTimeout(this.timer);
        this.at = null;
        this.done = this.stopped = false;
      }
      return;
    }
    if (this.at === null) {
      const t = c.wall();
      this.clock = t;
      this.at = t + c.ms;
      if (c.now === undefined) this.tick();
    }
    if (!this.done && !this.stopped && (c.now ?? this.clock) >= this.at) {
      this.done = true;
      clearTimeout(this.timer);
      c.fire();
      this.host.requestUpdate();
    }
  }

  hostDisconnected() {
    clearTimeout(this.timer);
    this.at = null;
    this.done = this.stopped = false;
  }

  private tick() {
    clearTimeout(this.timer);
    const wait = this.left % 1000 || 1000;
    this.timer = window.setTimeout(() => {
      this.clock += wait;
      this.host.requestUpdate();
      if (this.left > 0 && !this.stopped) this.tick();
    }, wait);
  }
}

/** The styles of the parts drawn here, after the element's own */
export const approvalExtrasCss = /* css */ `
/* ---------- Reversibility, blast radius, payment, delayed run ---------- */
.ui-ap__aside {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: var(--tc-space-1-5);
}
/* The reversibility tag: an outlined pill (the risk badge is the filled one), its icon and word say which */
.ui-ap__rev {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1);
  height: var(--tc-pill-h-lg);
  padding: 0 var(--tc-pill-px-lg);
  border-radius: var(--tc-pill-radius);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
  color: var(--tc-text-muted);
  font-size: var(--tc-pill-font-size-lg);
  font-weight: var(--tc-pill-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
}
.ui-ap__rev svg {
  width: 12px;
  height: 12px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ui-ap__rev[data-rev="partial"] { color: var(--tc-status-warning-fg); }
.ui-ap__rev[data-rev="irreversible"] { color: var(--tc-status-danger-fg); }
.ui-ap__rev-note {
  margin: var(--tc-space-3) 0 0;
  color: var(--tc-text-secondary);
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
}
.ui-ap__body > .ui-ap__rev-note:first-child { margin-top: 0; }
/* Blast radius: the counts on one line, "Adjust scope" at its end, the sample under it */
.ui-ap__blast {
  display: grid;
  gap: var(--tc-space-2);
  min-width: 0;
}
.ui-ap__blast-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tc-space-1) var(--tc-space-2-5);
  min-width: 0;
}
.ui-ap__blast-label { color: var(--tc-text-muted); }
.ui-ap__blast-groups,
.ui-ap__blast-sample {
  display: flex;
  flex-wrap: wrap;
  gap: var(--tc-space-1) var(--tc-space-2-5);
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ui-ap__blast-group { color: var(--tc-text-secondary); }
.ui-ap__blast-count {
  color: var(--tc-text-primary);
  font-weight: var(--tc-font-weight-strong);
  font-variant-numeric: tabular-nums;
}
.ui-ap__adjust {
  height: var(--tc-control-h-sm);
  margin-left: auto;
  padding: 0 var(--tc-space-2);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-font-size-sm);
}
.ui-ap__blast-sample { gap: var(--tc-space-1); }
.ui-ap__blast-item,
.ui-ap__blast-more {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  height: var(--tc-pill-h);
  padding: 0 var(--tc-pill-px);
  overflow: hidden;
  border-radius: var(--tc-pill-radius);
  background: var(--tc-fill-default);
  color: var(--tc-text-secondary);
  font-size: var(--tc-pill-font-size);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__blast-more {
  background: transparent;
  color: var(--tc-text-muted);
}
/* The total on Approve and Deny */
.ui-ap__total { font-variant-numeric: tabular-nums; }
/* Payment: a small receipt */
.ui-ap__pay {
  display: grid;
  gap: var(--tc-space-2);
  min-width: 0;
}
.ui-ap__pay-head {
  display: flex;
  align-items: baseline;
  gap: var(--tc-space-2);
  min-width: 0;
}
.ui-ap__pay-label { color: var(--tc-text-muted); }
.ui-ap__pay-merchant {
  min-width: 0;
  overflow: hidden;
  color: var(--tc-text-primary);
  font-weight: var(--tc-font-weight-medium);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__pay-lines {
  display: grid;
  gap: var(--tc-space-1);
  margin: 0;
}
.ui-ap__pay-line {
  display: flex;
  justify-content: space-between;
  gap: var(--tc-space-3);
}
.ui-ap__pay-line dt {
  min-width: 0;
  overflow: hidden;
  color: var(--tc-text-secondary);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__pay-line dd {
  margin: 0;
  color: var(--tc-text-primary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ui-ap__pay-total {
  padding-top: var(--tc-space-1-5);
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
.ui-ap__pay-total dt,
.ui-ap__pay-total dd {
  color: var(--tc-text-primary);
  font-weight: var(--tc-font-weight-strong);
}
.ui-ap__pay-card {
  margin: 0;
  color: var(--tc-text-muted);
  font-size: var(--tc-font-size-sm);
}
.ui-ap__pay-card-name { color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
/* The delayed run: "Runs in 8s" and Cancel at the row's end, the bar draining under it */
.ui-ap__runs { color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-ap__cancel-run {
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-space-2);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-font-size-sm);
}
.ui-ap__resolved[data-running] .ui-ap__drain > span { background: var(--tc-text-muted); }
@container (max-width: 340px) {
  .ui-ap__adjust { margin-left: 0; }
}
@media (forced-colors: active) {
  .ui-ap__rev,
  .ui-ap__blast-item { border: 1px solid CanvasText; }
}
`;

/** tc-approval-card's own styles from its buttons on – the buttons, the resolved row, narrow layouts and motion – moved here, unchanged and in order, to keep the element module inside its budget */
export const approvalCardTailCss = /* css */ `
/* Buttons: the control pattern, primary/secondary/ghost exactly like Button */
.ui-ap__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--tc-space-2);
  height: var(--tc-control-h-md);
  padding: 0 var(--tc-control-px-md);
  border: 0;
  border-radius: var(--tc-control-radius-md);
  font: inherit;
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-fast) var(--tc-ease-move), opacity var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ap__btn:active {
  transform: scale(0.97);
}
.ui-ap__btn:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: var(--tc-focus-ring-offset);
}
.ui-ap__btn--primary {
  padding-right: var(--tc-space-2);
  background: var(--tc-action-primary-bg);
  color: var(--tc-action-primary-fg);
  box-shadow: var(--tc-action-primary-shadow);
}
.ui-ap__btn--primary:hover {
  background: var(--tc-action-primary-bg-hover);
}
.ui-ap__btn--primary:active {
  background: var(--tc-action-primary-bg-active);
}
/* Deny – Standard: quiet on the tray, a soft fill on hover; Clean: the secondary button */
.ui-ap__btn--quiet {
  padding-right: var(--tc-space-2);
  background: transparent;
  color: var(--tc-text-primary);
}
.ui-ap__btn--quiet:hover {
  background: var(--tc-action-ghost-bg-hover);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__btn--quiet {
  background: var(--tc-action-secondary-bg);
  color: var(--tc-action-secondary-fg);
  box-shadow: var(--tc-action-secondary-shadow);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ap__btn--quiet:hover {
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow-hover);
}
.ui-ap__btn--ghost {
  background: transparent;
  color: var(--tc-action-ghost-fg);
}
.ui-ap__btn--ghost:hover {
  background: var(--tc-action-ghost-bg-hover);
  color: var(--tc-text-primary);
}
/* "Stop": a small ghost button next to the countdown */
.ui-ap__stop {
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-space-1-5);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-font-size-sm);
}
[data-ui="ap"][data-busy] .ui-ap__btn:not(.ui-ap__approve),
[data-ui="ap"][data-busy] .ui-ap__always {
  opacity: 0.5;
}
[data-ui="ap"][data-busy] .ui-ap__approve {
  cursor: progress;
}
.ui-ap__kbd {
  display: inline-grid;
  place-items: center;
  min-width: var(--tc-kbd-h);
  height: var(--tc-kbd-h);
  padding: 0 var(--tc-kbd-px);
  border-radius: var(--tc-kbd-radius);
  background: var(--tc-kbd-bg);
  box-shadow: var(--tc-kbd-shadow);
  color: var(--tc-kbd-fg);
  font: inherit;
  font-size: var(--tc-kbd-font-size);
  font-weight: var(--tc-kbd-font-weight);
  line-height: var(--tc-line-height-none);
}
.ui-ap__btn--primary .ui-ap__kbd {
  background: var(--tc-kbd-on-inverse-bg);
  box-shadow: none;
  color: var(--tc-approval-card-primary-kbd-fg);
}
.ui-ap__spinner {
  width: 20px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 26 38;
  transform-origin: 50% 50%;
  animation: ui-ap-spin var(--tc-approval-card-spin) linear infinite;
}
/* ---------- Resolved row ---------- */
.ui-ap__resolved {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2-5);
  min-height: 48px;
  padding: var(--tc-space-3) var(--tc-space-3-5);
  animation: ui-ap-in var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-quick) both;
}
.ui-ap__resolved:focus-visible {
  outline: var(--tc-focus-outline);
  outline-offset: calc(-1 * var(--tc-focus-ring-width));
}
.ui-ap__mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--tc-status-success-bg);
  color: var(--tc-status-success-fg);
  animation: ui-ap-pop var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-fast) both;
}
.ui-ap__resolved[data-status="denied"] .ui-ap__mark {
  background: var(--tc-fill-default);
  color: var(--tc-text-muted);
}
.ui-ap__mark svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ui-ap__mark path {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: ui-ap-draw var(--tc-duration-slower) var(--tc-ease-move) var(--tc-duration-slow) forwards;
}
.ui-ap__row-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--tc-text-primary);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-medium);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-ap__row-status {
  flex: none;
  color: var(--tc-text-muted);
  white-space: nowrap;
}
.ui-ap__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
/* Narrow cards: buttons share the full width, the hints go */
@container (max-width: 400px) {
  .ui-ap__actions {
    flex: 1 1 100%;
    margin-left: 0;
  }
  .ui-ap__foot {
    padding-left: var(--tc-space-0-5);
  }
  .ui-ap__timer {
    padding-left: var(--tc-space-2);
  }
  .ui-ap__actions .ui-ap__btn {
    flex: 1 1 0;
    min-width: 0;
    padding: 0 var(--tc-space-2-5);
  }
  .ui-ap__kbd {
    display: none;
  }
}
@container (max-width: 340px) {
  .ui-ap__body { padding: var(--tc-space-3-5); }
  .ui-ap__risk-word { display: none; }
  .ui-ap__row-time { display: none; }
  .ui-ap__details { column-gap: var(--tc-space-3); }
}
/* Touch screens have no shortcuts */
@media (hover: none) {
  .ui-ap__kbd { display: none; }
}
@keyframes ui-ap-out {
  to { opacity: 0; transform: translateY(-6px) scale(0.985); filter: blur(2px); }
}
@keyframes ui-ap-in {
  from { opacity: 0; transform: translateY(4px); filter: blur(2px); }
  to { opacity: 1; transform: none; filter: none; }
}
@keyframes ui-ap-pop {
  from { opacity: 0; transform: scale(0.5); }
  to { opacity: 1; transform: none; }
}
@keyframes ui-ap-draw {
  to { stroke-dashoffset: 0; }
}
@keyframes ui-ap-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="ap"],
  [data-ui="ap"] *,
  [data-ui="ap"] *::before,
  [data-ui="ap"] *::after {
    animation-duration: 1ms !important;
    animation-delay: 0ms !important;
    transition-duration: 1ms !important;
  }
  .ui-ap__spinner { animation: ui-ap-spin var(--tc-duration-shimmer) linear infinite !important; }
  .ui-ap__mark path { stroke-dashoffset: 0; }
}
`;
