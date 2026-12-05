import { html, nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { cardHead } from "./card-head";

/*
 * Agent Plan's compact trail and the parts of a running step it shares with the full plan, kept here so the element
 * stays inside its size budget.
 *   · the trail – one quiet card for a chat answer or a side panel: the goal with "3/5" and Hide steps in the header,
 *     a mark per step on a rail, the current step's detail, and a short light down the line of the step under way
 *   · the sub-steps a current step branches into, each with its mark, and a live timer on the one under way
 *   · "Needs your OK" with Approve and Decline on a step that waits for a person
 * The markup is the element's own (`ui-${p}__…`, p its `static ui`); the element owns the state and passes it in.
 * Live timers are empty spans marked `data-pl-live` with the timer's key: the element writes their text, no re-render
 * per tick.
 */

/** The status and sub-step shapes the parts need – the element's own types satisfy them */
type Status = "pending" | "active" | "done" | "failed" | "skipped";
type Sub = { id: string; title: string; status?: Status; duration?: number };
type Step = Sub & { detail?: string; error?: string; approval?: boolean; substeps?: Sub[] };

export type PlanParts = {
  /** The element's `static ui` */
  p: string;
  /** How long a finished step or sub-step took, in ms, by its key (`step` or `step/sub`), if known */
  took: (key: string, given?: number) => number | undefined;
  /** 0.8s · 12s · 1m 05s */
  fmt: (ms: number) => string;
  /** The status in words */
  words: Record<Status, string>;
  decide: (step: Step, decision: "approve" | "decline") => void;
};

export type TrailOptions<S extends Step> = PlanParts & {
  steps: S[];
  heading: string;
  icon: TemplateResult<2>;
  clean: boolean;
  collapsed: boolean;
  uid: string;
  toggle: () => void;
  /** Shows Retry from here on a failed step */
  retry?: (id: string) => void;
};

/* check, x: Lucide (ISC, lucide.dev) */
const CHECK = svg`<path d="M20 6 9 17l-5-5"></path>`;
const CROSS = svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`;
const NEEDS = "Needs your OK";

const statusOf = (s: Sub): Status => s.status ?? "pending";
/** What the mark shows: the step's status, or "waiting" while it waits for a person */
const shown = (s: Step) => (s.approval && statusOf(s) !== "done" && statusOf(s) !== "failed" ? "waiting" : statusOf(s));

function mark(p: string, status: string) {
  const glyph = status === "done" ? CHECK : status === "failed" ? CROSS : null;
  return html`<span class=${`ui-${p}__tmark`} data-status=${status} aria-hidden="true">${glyph ? html`<svg viewBox="0 0 24 24">${glyph}</svg>` : nothing}</span>`;
}

/** The sub-steps of the current step – nothing for any other step */
export function substeps(o: PlanParts, step: Step) {
  const { p } = o;
  const subs = step.substeps ?? [];
  const st = statusOf(step);
  if (!subs.length || (st !== "active" && !step.approval)) return nothing;
  return html`<ol class=${`ui-${p}__subs`} aria-label=${step.title}>
    ${subs.map((x) => {
      const xs = statusOf(x);
      const key = `${step.id}/${x.id}`;
      const t = xs === "done" ? o.took(key, x.duration) : undefined;
      return html`<li class=${`ui-${p}__substep`} data-status=${xs}>
        ${mark(p, xs)}<span class=${`ui-${p}__substep-title`}>${x.title}</span>
        ${xs === "active"
          ? html`<span class=${`ui-${p}__clock`} data-pl-live=${key} aria-hidden="true"></span>`
          : t !== undefined
            ? html`<span class=${`ui-${p}__took`}>${o.fmt(t)}</span>`
            : nothing}
        <span class=${`ui-${p}__sr`}>, ${o.words[xs]}</span>
      </li>`;
    })}
  </ol>`;
}

/** The steps after a decision: approved, the step runs; declined, it fails */
export function decided<S extends Step>(steps: S[], id: string, decision: "approve" | "decline"): S[] {
  return steps.map((s) => (s.id !== id ? s : decision === "approve" ? { ...s, approval: false, status: "active" } : { ...s, approval: false, status: "failed", error: "Declined" }));
}

/** Approve and Decline on a step that waits for a person */
export function decision(o: PlanParts, step: Step, word = false) {
  const { p } = o;
  if (shown(step) !== "waiting") return nothing;
  return html`${word ? html`<span class=${`ui-${p}__ask`}>${NEEDS}</span>` : nothing}<span class=${`ui-${p}__decide`}>
    <button type="button" class=${`tc-btn-sm ui-${p}__approve`} data-decision="approve" @click=${() => o.decide(step, "approve")}>Approve<span class=${`ui-${p}__sr`}>: ${step.title}</span></button>
    <button type="button" class=${`tc-btn-sm ui-${p}__decline`} data-decision="decline" @click=${() => o.decide(step, "decline")}>Decline<span class=${`ui-${p}__sr`}>: ${step.title}</span></button>
  </span>`;
}

function trailStep<S extends Step>(o: TrailOptions<S>, s: S) {
  const { p } = o;
  const st = statusOf(s);
  const look = shown(s);
  const current = st === "active" || look === "waiting";
  const t = st === "done" ? o.took(s.id, s.duration) : undefined;
  const note = st === "failed" ? (s.error ?? s.detail) : current ? s.detail : undefined;
  // The word shows for what needs a look – the current, waiting and failed steps; the rest say theirs to screen readers
  const quiet = look === "pending" || look === "done" || look === "skipped";
  return html`<li class=${`ui-${p}__tstep`} data-step=${look} data-id=${s.id} ?data-current=${current} aria-current=${ifDefined(st === "active" ? "step" : undefined)}>
    <span class=${`ui-${p}__trail-rail`} aria-hidden="true"
      >${mark(p, look)}<span class=${`ui-${p}__trail-line`}>${st === "active" ? html`<span class=${`ui-${p}__light`}></span>` : nothing}</span></span
    >
    <div class=${`ui-${p}__tbody`}>
      <div class=${`ui-${p}__trow`}>
        <span class=${`ui-${p}__ttitle`}>${s.title}</span>
        ${t !== undefined
          ? html`<span class=${`ui-${p}__took`}><span class=${`ui-${p}__sr`}>took </span>${o.fmt(t)}</span>`
          : st === "active" && !s.substeps?.length
            ? html`<span class=${`ui-${p}__clock`} data-pl-live=${s.id} aria-hidden="true"></span>`
            : nothing}
        ${quiet
          ? html`<span class=${`ui-${p}__sr`}>, ${o.words[st]}</span>`
          : html`<span class=${`ui-${p}__word`} data-status=${look}>${look === "waiting" ? NEEDS : o.words[st]}</span>`}
      </div>
      ${note ? html`<p class=${`ui-${p}__tdetail`}>${note}</p>` : nothing}
      ${substeps(o, s)}${decision(o, s)}
      ${st === "failed" && o.retry
        ? html`<span class=${`ui-${p}__decide`}><button type="button" class=${`tc-btn-sm ui-${p}__tretry`} @click=${() => o.retry!(s.id)}>Retry from here<span class=${`ui-${p}__sr`}>: ${s.title}</span></button></span>`
        : nothing}
    </div>
  </li>`;
}

/** The compact plan: the header, and the trail in a card the header folds */
export function trail<S extends Step>(o: TrailOptions<S>) {
  const { p, steps, clean, uid } = o;
  const total = steps.length;
  const done = steps.filter((s) => statusOf(s) === "done").length;
  const folded = o.collapsed && total > 0;
  const titleId = `${uid}-title`;
  const listId = `${uid}-trail`;
  const head = cardHead({
    icon: o.icon,
    title: o.heading || "Plan",
    id: titleId,
    aside: html`<span class=${`ui-${p}__count`}>${done}/${total}<span class=${`ui-${p}__sr`}> steps done</span></span>
      ${total
        ? html`<button type="button" class=${`tc-btn-sm ui-${p}__toggle`} aria-expanded=${folded ? "false" : "true"} aria-controls=${listId} @click=${o.toggle}>${folded ? "Show steps" : "Hide steps"}</button>`
        : nothing}`,
  });
  const body = total
    ? html`<ol class=${`ui-${p}__trail`} aria-labelledby=${titleId}>${steps.map((s) => trailStep(o, s))}</ol>`
    : html`<p class=${`ui-${p}__none`}>No steps yet.</p>`;
  // Standard: the header on the tray above the white card, which folds away. Clean: the card's first row, the rest folds
  return clean
    ? html`<div class=${`ui-${p}__card`}>${head}<div class=${`ui-${p}__tcard`} id=${listId} ?hidden=${folded}>${body}</div></div>`
    : html`${head}<div class=${`ui-${p}__card`} id=${listId} ?hidden=${folded}><div class=${`ui-${p}__tcard`}>${body}</div></div>`;
}

/** The trail's CSS, and the sub-steps' and the decision's in either presentation */
export const trailCss = (p: string) => /* css */ `
[data-ui="${p}"] { --tc-${p}-tmark: var(--tc-space-4); --tc-${p}-submark: var(--tc-space-2-5); --tc-${p}-light: calc(var(--tc-duration-slow) * 4); }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"][compact] {
  display: block; max-width: none; padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray);
  color: var(--tc-text-primary); font-size: var(--tc-font-size-sm);
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="${p}"][compact] { display: block; max-width: none; font-size: var(--tc-font-size-sm); }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="${p}"][compact] .ui-${p}__card { border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
[data-ui="${p}"][compact] [hidden] { display: none !important; }
[data-ui="${p}"] :where(.ui-${p}__trail, .ui-${p}__subs, .ui-${p}__tdetail) { margin: 0; padding: 0; list-style: none; }
.ui-${p}__tcard { padding: var(--tc-space-3) var(--tc-space-4); }
.ui-${p}__count { color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); font-variant-numeric: tabular-nums; white-space: nowrap; }
[data-ui="${p}"] .ui-${p}__toggle { margin-left: var(--tc-space-2); }
.ui-${p}__trail { display: grid; }
.ui-${p}__tstep { display: grid; grid-template-columns: var(--tc-${p}-tmark) minmax(0, 1fr); gap: var(--tc-space-2-5); }
.ui-${p}__trail-rail { display: flex; flex-direction: column; align-items: center; padding-top: var(--tc-space-0-5); }
.ui-${p}__trail-line { position: relative; flex: 1 1 auto; width: 1px; min-height: var(--tc-space-2); margin-top: var(--tc-space-1); overflow: hidden; background: var(--tc-border-default); }
.ui-${p}__tstep:last-child .ui-${p}__trail-line { background: none; }
.ui-${p}__tstep[data-step="done"] .ui-${p}__trail-line { background: var(--tc-text-muted); }
.ui-${p}__light { position: absolute; left: 0; top: 0; width: 100%; height: var(--tc-space-6); background: linear-gradient(to bottom, transparent, var(--tc-status-info-fg), transparent); animation: tc-${p}-light var(--tc-${p}-light) var(--tc-ease-standard) infinite; }
@keyframes tc-${p}-light { from { transform: translateY(-100%); } to { transform: translateY(400%); } }
.ui-${p}__tmark { display: inline-grid; place-items: center; flex: none; width: var(--tc-${p}-tmark); height: var(--tc-${p}-tmark); border: 1px solid var(--tc-border-strong); border-radius: var(--tc-radius-full); background: var(--tc-surface-raised); color: var(--tc-surface-raised); }
[data-ui="${p}"] .ui-${p}__tmark svg { width: 70%; height: 70%; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.ui-${p}__tmark[data-status="done"] { border-color: var(--tc-text-primary); background: var(--tc-text-primary); }
.ui-${p}__tmark[data-status="failed"] { border-color: var(--tc-status-danger-fg); background: var(--tc-status-danger-fg); }
.ui-${p}__tmark[data-status="active"] { border-color: var(--tc-status-info-fg); box-shadow: inset 0 0 0 var(--tc-space-0-5) var(--tc-surface-raised), inset 0 0 0 var(--tc-space-2) var(--tc-status-info-fg); }
.ui-${p}__tmark[data-status="waiting"] { border-style: dashed; border-color: var(--tc-status-warning-fg); }
.ui-${p}__tmark[data-status="skipped"] { border-style: dotted; }
.ui-${p}__tbody { display: grid; gap: var(--tc-space-1); min-width: 0; padding-bottom: var(--tc-space-3); }
.ui-${p}__tstep:last-child .ui-${p}__tbody { padding-bottom: 0; }
.ui-${p}__trow { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--tc-space-0-5) var(--tc-space-2); min-height: var(--tc-${p}-tmark); }
.ui-${p}__ttitle { flex: 1 1 10em; min-width: 0; overflow-wrap: anywhere; }
.ui-${p}__tstep[data-current] .ui-${p}__ttitle { font-weight: var(--tc-font-weight-medium); }
.ui-${p}__tstep:is([data-step="pending"], [data-step="skipped"]) .ui-${p}__ttitle { color: var(--tc-text-secondary); }
.ui-${p}__took, .ui-${p}__clock { color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ui-${p}__clock { color: var(--tc-status-info-fg); font-weight: var(--tc-font-weight-medium); }
.ui-${p}__word, .ui-${p}__ask { font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); white-space: nowrap; color: var(--tc-status-info-fg); }
:is(.ui-${p}__word[data-status="waiting"], .ui-${p}__ask) { color: var(--tc-status-warning-fg); }
.ui-${p}__word[data-status="failed"] { color: var(--tc-status-danger-fg); }
.ui-${p}__tdetail { color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); overflow-wrap: anywhere; }
.ui-${p}__none { margin: 0; color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); }
.ui-${p}__subs { display: grid; gap: var(--tc-space-1); margin-top: var(--tc-space-1) !important; padding-left: var(--tc-space-2) !important; border-left: 1px solid var(--tc-border-default); }
.ui-${p}__substep { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-2); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.ui-${p}__substep .ui-${p}__tmark { width: var(--tc-${p}-submark); height: var(--tc-${p}-submark); }
.ui-${p}__substep[data-status="active"] .ui-${p}__tmark { box-shadow: inset 0 0 0 var(--tc-space-0-5) var(--tc-status-info-fg); }
.ui-${p}__substep-title { flex: 1 1 8em; min-width: 0; overflow-wrap: anywhere; }
.ui-${p}__substep[data-status="pending"] .ui-${p}__substep-title { color: var(--tc-text-secondary); }
.ui-${p}__decide { display: flex; flex-wrap: wrap; gap: var(--tc-space-2); margin-top: var(--tc-space-1); }
.ui-${p}__ask { display: block; margin-top: var(--tc-space-1); }
@media (prefers-reduced-motion: reduce) { .ui-${p}__light { display: none; } }
@media (forced-colors: active) {
  .ui-${p}__tmark { border-color: CanvasText; }
  .ui-${p}__tmark:is([data-status="done"], [data-status="failed"]) { background: CanvasText; color: Canvas; forced-color-adjust: none; }
  .ui-${p}__trail-line, .ui-${p}__light { background: CanvasText; }
}
`;
