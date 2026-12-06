import { html, nothing } from "lit";
import type { TcElement } from "./base";

/*
 * <tc-page-state>'s call to action, kept apart to hold the element under its size budget: the actions row (its own
 * primary and secondary buttons, or links with href), the page's slot="actions" children, and which part is the image.
 */

/** A call to action under the drawing: a button, or a link when `href` is set */
export type PageStateAction = { label: string; href?: string };
/** tc-action's detail: which button was pressed, and its action */
export type PageStateActionEvent = { id: "primary" | "secondary"; action: PageStateAction };

export const pageStateActionsCss = /* css */ `/* With a call to action the host grows to hold it: the drawing keeps its 3 : 2 frame, the buttons (its own, then the
   page's slot="actions" children) wrap centred on the line below */
[data-ui="pgs"][data-actions] { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--tc-space-2); aspect-ratio: auto; overflow: visible; }
[data-ui="pgs"][data-actions] > [slot="actions"] { order: 1; }
[data-ui="pgs"][data-actions] > .ui-pgs-frame { order: -1; position: relative; inset: auto; flex: 0 0 100%; aspect-ratio: 3 / 2; overflow: hidden; margin-bottom: var(--tc-space-2); }
.ui-pgs-actions { display: contents; }
.ui-pgs-btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-md); margin: 0; padding: 0 var(--tc-control-px-md); border: 0; border-radius: var(--tc-control-radius-md); font: inherit; font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); line-height: var(--tc-line-height-tight); text-decoration: none; white-space: nowrap; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-pgs-btn[data-variant="primary"] { background: var(--tc-action-primary-bg); color: var(--tc-action-primary-fg); box-shadow: var(--tc-action-primary-shadow); }
.ui-pgs-btn[data-variant="primary"]:hover { background: var(--tc-action-primary-bg-hover); }
.ui-pgs-btn[data-variant="primary"]:active { background: var(--tc-action-primary-bg-active); }
.ui-pgs-btn[data-variant="secondary"] { background: var(--tc-action-secondary-bg); color: var(--tc-action-secondary-fg); box-shadow: var(--tc-action-secondary-shadow); }
.ui-pgs-btn[data-variant="secondary"]:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-pgs-btn:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
@media (prefers-reduced-motion: reduce) { .ui-pgs-btn { transition: none; } }
@media (forced-colors: active) { .ui-pgs-btn { border: 1px solid ButtonText; } }
`;

/** Whether the page put children in the actions row */
export const hasSlotted = (host: Element) => [...host.children].some((c) => c.getAttribute("slot") === "actions");

/** Redraws the host when its slot="actions" children come or go */
export function watchSlotted(host: TcElement, drawn: () => boolean) {
  const watch = new MutationObserver(() => {
    if (hasSlotted(host) !== drawn()) host.requestUpdate();
  });
  watch.observe(host, { childList: true, subtree: true, attributeFilter: ["slot"] });
  return watch;
}

/** Makes `el` an image named `name`, decorative with no name; null takes the image role away */
export function nameImage(el: HTMLElement | null, name: string | null) {
  if (!el) return;
  if (name) {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", name);
    el.removeAttribute("aria-hidden");
    return;
  }
  if (el.getAttribute("role") === "img") el.removeAttribute("role");
  el.removeAttribute("aria-label");
  if (name === null) el.removeAttribute("aria-hidden");
  else el.setAttribute("aria-hidden", "true");
}

function button(host: TcElement, id: PageStateActionEvent["id"], action: PageStateAction | undefined) {
  if (!action?.label) return nothing;
  const press = (e: Event) => {
    if (!host.dispatchEvent(new CustomEvent<PageStateActionEvent>("tc-action", { detail: { id, action }, bubbles: true, composed: true, cancelable: true })))
      e.preventDefault();
  };
  const variant = id === "primary" ? "primary" : "secondary";
  return action.href
    ? html`<a class="ui-pgs-btn" data-variant=${variant} data-action=${id} href=${action.href} @click=${press}>${action.label}</a>`
    : html`<button type="button" class="ui-pgs-btn" data-variant=${variant} data-action=${id} @click=${press}>${action.label}</button>`;
}

/** The element's own buttons, before the page's slot="actions" children */
export const actionsRow = (host: TcElement, primary?: PageStateAction, secondary?: PageStateAction) =>
  primary?.label || secondary?.label
    ? html`<div class="ui-pgs-actions">${button(host, "primary", primary)}${button(host, "secondary", secondary)}</div>`
    : nothing;
