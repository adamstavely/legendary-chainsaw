import { html, nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { styleMap } from "lit/directives/style-map.js";

/*
 * Progress Tracker's rows and its grouped, collapsible form (what Setup Guide and Tips Panel used to be): a step row –
 * a checkbox, a status row, or a row with its own action button (with a description and a done label) – a group
 * header with its own count and a chevron, and the header's Minimize / Close buttons. The element passes its `ui`
 * prefix ("progress"), so the markup and CSS stay its own; the state (ticks, open groups, the order lock) stays in it.
 */

/** The fields a row reads – the element's ProgressStep */
export type ProgressRowStep = {
  id: string;
  label: string;
  icon?: Element;
  state?: "failed" | "pending";
  disabled?: boolean;
  description?: string | Node;
  action?: string;
  doneLabel?: string;
  primary?: boolean;
};

export type ProgressRow = {
  index: number;
  /** done, open, failed or pending */
  status: "done" | "open" | "failed" | "pending";
  /** A checkbox (else a status row or an action row) */
  control: boolean;
  /** An action row: its button, or its done mark once taken */
  action: boolean;
  /** Waiting for the step before it (sequential) */
  locked: boolean;
  /** Words after the label: the state on screen, or done / not done for screen readers */
  said: unknown;
  /** Ties the row's control to its done mark and its group header (focus rescue) */
  focusKey: string;
  /** Id stem for the label and description, unique in the page */
  uid: string;
  toggle: () => void;
  act: () => void;
};

const LOCKED = "finish the step before it first";

/* x (failed) and the drawn tick */
const crossMark = html`<svg viewBox="0 0 24 24">${svg`<path d="M8 8l8 8M16 8l-8 8"></path>`}</svg>`;
const tickMark = html`<svg viewBox="0 0 24 24">${svg`<path d="M6.5 12.5l3.5 3.5 7.5-8" pathLength="1"></path>`}</svg>`;

/* chevron-down, minimize-2, maximize-2, x: Lucide (ISC, lucide.dev) */
const icon = (body: TemplateResult) =>
  html`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const chevron = icon(svg`<path d="m6 9 6 6 6-6"></path>`);
const minimizeIcon = icon(svg`<path d="m14 10 7-7M20 10h-6V4M3 21l7-7M4 14h6v6"></path>`);
const expandIcon = icon(svg`<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"></path>`);
const closeIcon = icon(svg`<path d="M18 6 6 18M6 6l12 12"></path>`);

const desc = (p: string, step: ProgressRowStep, id: string) =>
  step.description == null || step.description === ""
    ? nothing
    : html`<span class=${`ui-${p}__desc`} id=${id}>${typeof step.description === "string" ? step.description : step.description.cloneNode(true)}</span>`;

/** One step: a checkbox, a status row, or a row with its action (and, once taken, its done mark) */
export function progressRow(p: string, step: ProgressRowStep, r: ProgressRow) {
  const described = step.description != null && step.description !== "";
  const check = html`<span class=${`ui-${p}__check`} aria-hidden="true">${step.state === "failed" ? crossMark : step.state === "pending" ? nothing : tickMark}</span>`;
  const label = html`<span class=${`ui-${p}__label`}><span id=${ifDefined(r.control && described ? `${r.uid}-l` : undefined)}>${step.label}</span>${r.said}${
    r.locked ? html`<span class=${`ui-${p}__sr`}> – ${LOCKED}</span>` : nothing
  }${desc(p, step, `${r.uid}-d`)}</span>`;
  const trail = step.icon ? html`<span class=${`ui-${p}__icon`} aria-hidden="true">${step.icon.cloneNode(true)}</span>` : nothing;
  const style = styleMap({ animationDelay: `${180 + r.index * 90}ms` });
  if (r.action) {
    const done = r.status === "done";
    return html`<li style=${style}><div class=${`ui-${p}__step`} data-status=${r.status} data-kind="action">
      ${check}${label}${trail}
      ${done
        ? html`<span class=${`ui-${p}__done`} tabindex="-1" data-focus-key=${r.focusKey}>${step.doneLabel ?? "Done"}</span>`
        : html`<button
            type="button"
            class=${`ui-${p}__act${step.primary ? ` ui-${p}__act--primary` : ""}`}
            data-focus-key=${r.focusKey}
            aria-disabled=${ifDefined(r.locked || step.disabled ? "true" : undefined)}
            aria-describedby=${ifDefined(described ? `${r.uid}-d` : undefined)}
            title=${ifDefined(r.locked ? `Finish the step before it first` : undefined)}
            @click=${r.act}
          >${step.action}</button>`}
    </div></li>`;
  }
  if (!r.control) return html`<li style=${style}><div class=${`ui-${p}__step`} data-status=${r.status}>${check}${label}${trail}</div></li>`;
  return html`<li style=${style}><button
      type="button"
      role="checkbox"
      aria-checked=${r.status === "done" ? "true" : "false"}
      aria-disabled=${ifDefined(step.disabled || r.locked ? "true" : undefined)}
      aria-labelledby=${ifDefined(described ? `${r.uid}-l` : undefined)}
      aria-describedby=${ifDefined(described ? `${r.uid}-d` : undefined)}
      class=${`ui-${p}__step`}
      data-status=${r.status}
      data-locked=${ifDefined(r.locked ? "" : undefined)}
      data-focus-key=${r.focusKey}
      title=${ifDefined(r.locked ? "Finish the step before it first" : undefined)}
      @click=${r.toggle}
    >${check}${label}${trail}</button></li>`;
}

/** A collapsible group: a header button with the title, its own count and a chevron; the panel folds away (inert) */
export function progressGroup(
  p: string,
  g: { index: number; title: string; count: number; total: number; open: boolean; finished: boolean; panelId: string; toggle: () => void; rows: unknown },
) {
  return html`<div class=${`ui-${p}__group`} data-open=${ifDefined(g.open ? "" : undefined)}>
    <button type="button" class=${`ui-${p}__group-head`} data-group-head=${g.index} aria-expanded=${g.open ? "true" : "false"} aria-controls=${g.panelId} @click=${g.toggle}>
      <span class=${`ui-${p}__group-title`} data-done=${ifDefined(g.finished ? "" : undefined)}>${g.title}</span>
      <span class=${`ui-${p}__group-count`} aria-hidden="true">${g.count}/${g.total}</span>
      <span class=${`ui-${p}__sr`}>, ${g.finished ? "done" : `${g.count} of ${g.total} done`}</span>
      <span class=${`ui-${p}__chevron`}>${chevron}</span>
    </button>
    <div class=${`ui-${p}__panel`} id=${g.panelId} .inert=${!g.open}><ul class=${`ui-${p}__list`}>${g.rows}</ul></div>
  </div>`;
}

/** Minimize / Expand and Close, for the header's aside */
export function progressHeadButtons(p: string, o: { heading: string; minimizable: boolean; minimized: boolean; bodyId: string; closable: boolean; minimize: () => void; close: () => void }) {
  return html`${o.minimizable
    ? html`<button
        type="button"
        class=${`ui-${p}__tool ui-${p}__min`}
        aria-label=${`${o.minimized ? "Expand" : "Minimize"} ${o.heading}`}
        aria-expanded=${o.minimized ? "false" : "true"}
        aria-controls=${o.bodyId}
        @click=${o.minimize}
      >${o.minimized ? expandIcon : minimizeIcon}</button>`
    : nothing}${o.closable ? html`<button type="button" class=${`ui-${p}__tool`} aria-label=${`Close ${o.heading}`} @click=${o.close}>${closeIcon}</button>` : nothing}`;
}

/** The CSS for the parts above – descriptions, action buttons, done marks, groups, the order lock, Minimize / Close */
export const progressStepsCss = (p: string) => /* css */ `
.ui-${p}__desc {
  display: block;
  margin-top: var(--tc-space-0-5);
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
}
.ui-${p}__label > .ui-${p}__desc { background: none; }
/* A key in a description (the wrapper's <Kbd>): the kbd pattern */
.ui-${p}__kbd {
  display: inline-grid;
  place-items: center;
  min-width: var(--tc-kbd-h);
  height: var(--tc-kbd-h);
  padding: 0 var(--tc-kbd-px);
  border-radius: var(--tc-kbd-radius);
  background: var(--tc-kbd-bg);
  box-shadow: var(--tc-kbd-shadow);
  font-family: inherit;
  font-size: var(--tc-kbd-font-size);
  font-weight: var(--tc-kbd-font-weight);
  line-height: var(--tc-line-height-none);
  color: var(--tc-kbd-fg);
  vertical-align: 1px;
}
.ui-${p}__step[data-kind="action"] { align-items: flex-start; }
.ui-${p}__step[data-kind="action"] > .ui-${p}__check { margin-top: var(--tc-space-0-5); }
/* A step's action looks like Button: secondary, or primary (flat ink) for the one that matters most */
.ui-${p}__act {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  white-space: nowrap;
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-${p}__act:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-${p}__act--primary { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
.ui-${p}__act--primary:hover { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-${p}__act[aria-disabled="true"] { cursor: not-allowed; opacity: 0.5; }
.ui-${p}__act:focus-visible, .ui-${p}__done:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-${p}__done {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: var(--tc-control-h-sm);
  font-size: var(--tc-font-size-sm);
  font-weight: var(--tc-font-weight-medium);
  color: var(--tc-accent-text);
  white-space: nowrap;
}
/* Waiting for the step before it: dimmed, still in the tab order */
.ui-${p}__step[data-locked] { cursor: not-allowed; color: var(--tc-text-muted); }
.ui-${p}__step[data-locked] .ui-${p}__check { border-style: dashed; }
/* Groups: each a header with its own count, folding its steps away */
.ui-${p}__groups { display: grid; gap: var(--tc-space-0-5); }
.ui-${p}__group { border-radius: var(--tc-radius-lg); transition: background-color var(--tc-duration-base) var(--tc-ease-standard); }
.ui-${p}__group[data-open] { background: var(--tc-fill-subtle); }
.ui-${p}__group-head {
  display: flex;
  align-items: center;
  gap: var(--tc-space-2);
  width: 100%;
  min-height: var(--tc-control-h-sm);
  padding: var(--tc-space-2) var(--tc-space-2-5);
  border-radius: var(--tc-radius-lg);
  text-align: left;
}
.ui-${p}__group-head:hover { background: var(--tc-fill-hover); }
.ui-${p}__group[data-open] .ui-${p}__group-head:hover { background: none; }
.ui-${p}__group-head:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-${p}__group-title {
  flex: 1;
  min-width: 0;
  font-weight: var(--tc-font-weight-medium);
  color: var(--tc-text-strong);
  text-decoration-line: line-through;
  text-decoration-color: transparent;
  transition: color var(--tc-duration-slow) var(--tc-ease-standard), text-decoration-color var(--tc-duration-moderate) var(--tc-ease-standard);
}
.ui-${p}__group-title[data-done] { color: var(--tc-text-muted); text-decoration-color: currentColor; }
.ui-${p}__group-count { font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-${p}__chevron { display: grid; place-items: center; color: var(--tc-icon-muted); transition: transform var(--tc-duration-slow) var(--tc-ease-move); }
.ui-${p}__group[data-open] .ui-${p}__chevron { transform: rotate(180deg); }
.ui-${p}__panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--tc-duration-slower) var(--tc-ease-move); }
.ui-${p}__group[data-open] .ui-${p}__panel { grid-template-rows: 1fr; }
.ui-${p}__panel > .ui-${p}__list { min-height: 0; overflow: hidden; }
/* Minimize folds the body away; Minimize / Close are ghost icon buttons */
.ui-${p}__body[data-hidden] { display: none; }
.ui-${p}__tool {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: var(--tc-control-h-sm);
  height: var(--tc-control-h-sm);
  border-radius: var(--tc-control-radius-sm);
  color: var(--tc-action-ghost-fg);
}
.ui-${p}__tool:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__tool:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
@media (forced-colors: active) {
  .ui-${p}__act { border: 1px solid ButtonText; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-${p}__panel, .ui-${p}__chevron, .ui-${p}__group, .ui-${p}__group-title { transition: none; }
}
`;
