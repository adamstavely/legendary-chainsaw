import { html, nothing, svg } from "lit";
import { property, state } from "lit/decorators.js";
import { styleMap } from "lit/directives/style-map.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController } from "./internal/controllers";

/*
 * <tc-tips-panel> – the Lit port of src/components/tips-panel.tsx: a panel of short tips, each with one action, in a
 * white card with a hairline shadow. Taking an action marks the tip as done; the list scrolls inside the card. Quieter
 * tip tiles and a green done check.
 *
 *   <tc-tips-panel heading="Tips" .tips=${[{ id: "a", title: "Daily digest", description: "…", action: "Turn on" }]}>
 *   </tc-tips-panel>
 *
 * The host is the region (role="region", named by the heading). Taking an action moves focus onto the tip's Done
 * mark, and one persistent status line says which tip was done and the new count.
 */

export type TipsPanelTip = {
  id: string;
  title: string;
  /** Short explanation – text, or a node (cloned) that may hold <kbd class="ui-tp__kbd"> keys */
  description: string | Node;
  /** Button text */
  action: string;
  /** Text after the action was taken, e.g. "Enabled" */
  doneLabel?: string;
  /** Shows the action as the dark button – use once for the most important tip */
  primary?: boolean;
};

export type TipsPanelDoneChange = { done: string[]; tip: TipsPanelTip };

/* After Lucide: lightbulb – the header's icon */
const headIcon = svg`<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6M10 22h4"></path>`;
const checkIcon = () =>
  html`<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${svg`<circle cx="8" cy="8" r="6.5" fill="currentColor"></circle><path d="m5.6 8.1 1.7 1.7 3.2-3.4" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"></path>`}</svg>`;

/**
 * A panel of short tips, each with one action that marks it done.
 * @tag tc-tips-panel
 * @fires tc-done-change - A tip's action was taken; detail `{ done: string[], tip }: TipsPanelDoneChange` is the new list of done ids. Cancelable: preventDefault() keeps `done` as it is (controlled use)
 * @fires tc-tip-action - A tip's action was taken; detail `{ id: string }`
 * @fires tc-close - The Close button was pressed; detail: null
 */
export class TcTipsPanel extends TcElement {
  static override ui = "tp";

  /** The heading, and the region's name */
  @property() accessor heading = "Tips";
  /** The tips, in order – each with a title, a short description and one action */
  @property({ attribute: false }) accessor tips: TipsPanelTip[] = [];
  /** Ids of the tips whose action was taken */
  @property({ attribute: false }) accessor done: string[] = [];
  /** Shows the Close button in the footer */
  @property({ type: Boolean }) accessor closable = false;
  /** Text of the Close button */
  @property({ attribute: "close-label" }) accessor closeLabel = "Close";

  /** @internal One persistent status line: which tip was done and the new count */
  @state() accessor status = "";

  /** The page named the region itself (aria-label or aria-labelledby on the host) */
  private ownName = false;

  constructor() {
    super();
    // The action turns into its Done mark (same data-focus-key): focus moves onto it, not to <body>
    new FocusRescueController(this);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "region");
    if (!this.hasAttribute("tabindex")) this.setAttribute("tabindex", "-1");
    this.ownName ||= (this.hasAttribute("aria-label") && this.getAttribute("aria-label") !== this.heading) || this.hasAttribute("aria-labelledby");
  }

  protected override updated() {
    if (!this.ownName) this.setAttribute("aria-label", this.heading);
  }

  private take(tip: TipsPanelTip, doneCount: number) {
    const next = this.done.includes(tip.id) ? this.done : [...this.done, tip.id];
    if (this.emit<TipsPanelDoneChange>("tc-done-change", { done: next, tip }, { cancelable: true })) this.done = next;
    this.status = `${tip.title}: ${tip.doneLabel ?? "Done"}. ${doneCount + 1} of ${this.tips.length} done.`;
    this.emit("tc-tip-action", { id: tip.id });
  }

  protected override render() {
    const done = new Set(this.done);
    const doneCount = this.tips.filter((t) => done.has(t.id)).length;
    return html`
      ${/* The header (.tc-head): the card's first row; the done count at the right */ cardHead({
        icon: headIcon,
        title: this.heading,
        aside: html`<span class="ui-tp__count">${doneCount}/${this.tips.length} done</span>`,
      })}
      <div class="ui-tp__card">
        <ul class="ui-tp__grid">
          ${this.tips.map((tip, i) => {
            const isDone = done.has(tip.id);
            return html`<li class="ui-tp__tip" ?data-done=${isDone} style=${styleMap({ animationDelay: `${80 + i * 50}ms` })}>
              <p class="ui-tp__tip-title">${tip.title}</p>
              <p class="ui-tp__tip-text">${typeof tip.description === "string" ? tip.description : tip.description.cloneNode(true)}</p>
              ${isDone
                ? html`<span class="ui-tp__done" tabindex="-1" data-focus-key=${`tip-${tip.id}`}>${checkIcon()}${tip.doneLabel ?? "Done"}</span>`
                : html`<button type="button" class=${tip.primary ? "ui-tp__btn ui-tp__btn--primary" : "ui-tp__btn"} data-focus-key=${`tip-${tip.id}`} @click=${() => this.take(tip, doneCount)}>${tip.action}</button>`}
            </li>`;
          })}
        </ul>
      </div>
      <span class="ui-tp__sr" role="status">${this.status}</span>
      ${this.closable
        ? html`<footer class="ui-tp__foot"><button type="button" class="ui-tp__btn" @click=${() => this.emit("tc-close", null)}>${this.closeLabel}</button></footer>`
        : nothing}
    `;
  }

  static override css = /* css */ `
/* Colors and motion as variables – override them on [data-ui="tp"] */
[data-ui="tp"] {
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  /* Height of the tip list before it scrolls */
  --tc-tips-panel-max-height: 420px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 760px;
  /* One white card – the edge is a shadow, not a border */
  border-radius: var(--tc-radius-lg);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-shadow-raised);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  font-weight: var(--tc-font-weight-regular);
  color: var(--tc-text-primary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="tp"] *, [data-ui="tp"] *::before, [data-ui="tp"] *::after { box-sizing: border-box; }
:where([data-ui="tp"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="tp"] button:focus-visible,
.ui-tp__done:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
:where([data-ui="tp"]) svg { display: block; flex: none; }
/* ----- The done count, at the header's right ----- */
.ui-tp__count {
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
  font-variant-numeric: tabular-nums;
  color: var(--tc-text-muted);
  white-space: nowrap;
}
/* ----- The tip list: the only part that scrolls (no card of its own) ----- */
.ui-tp__card {
  container-type: inline-size;
  max-height: var(--tc-tips-panel-max-height);
  overflow-y: auto;
  scrollbar-width: thin;
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
.ui-tp__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--tc-space-2);
  margin: 0;
  padding: var(--tc-space-3);
  list-style: none;
}
@container (max-width: 560px) { .ui-tp__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 380px) { .ui-tp__grid { grid-template-columns: minmax(0, 1fr); } }
/* Each tip is a quiet tile: a hairline drawn as an inset shadow */
.ui-tp__tip {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: var(--tc-space-3);
  border-radius: var(--tc-radius-md);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
  animation: ui-tp-in var(--tc-duration-slower) var(--tc-ease-move) both;
  transition: background-color var(--tc-duration-moderate) var(--tc-ease-standard);
}
.ui-tp__tip[data-done] { background: var(--tc-fill-subtle); }
.ui-tp__tip-title {
  margin: 0;
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-medium);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-strong);
}
.ui-tp__tip-text {
  flex: 1;
  margin: var(--tc-space-0-5) 0 var(--tc-space-3);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
}
/* Secondary: white with the card shadow */
/* Key chip: the kbd pattern */
.ui-tp__kbd {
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
/* Actions look exactly like Button: secondary by default, primary (flat ink) for the one important tip */
.ui-tp__btn {
  display: inline-flex;
  align-items: center;
  height: var(--tc-control-h-md);
  padding: 0 var(--tc-control-px-md);
  border: 0;
  border-radius: var(--tc-control-radius-md);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-action-secondary-fg);
  white-space: nowrap;
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-fast) var(--tc-ease-move);
}
.ui-tp__btn:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-tp__btn--primary {
  background: var(--tc-action-primary-bg);
  box-shadow: var(--tc-action-primary-shadow);
  color: var(--tc-action-primary-fg);
}
.ui-tp__btn--primary:hover { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-tp__btn--primary:active { background: var(--tc-action-primary-bg-active); }
.ui-tp__btn:active { transform: scale(0.98); }
.ui-tp__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* Primary: the dark chip */
.ui-tp__done {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  height: var(--tc-control-h-md);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-medium);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-accent-text);
  animation: ui-tp-pop var(--tc-duration-slow) var(--tc-ease-move);
}
/* ----- The last row inside the card ----- */
.ui-tp__foot {
  display: flex;
  justify-content: flex-end;
  padding: var(--tc-space-2);
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
@keyframes ui-tp-in {
  from { opacity: 0; transform: translateY(4px); }
}
@keyframes ui-tp-pop {
  from { opacity: 0; transform: scale(0.94); }
}
@media (pointer: coarse) {
.ui-tp__btn,
.ui-tp__done { height: 34px; }
}
@media (prefers-reduced-motion: reduce) {
.ui-tp__tip,
.ui-tp__done { animation: none; }
.ui-tp__tip,
.ui-tp__btn { transition: none; }
}
`;
}

if (!customElements.get("tc-tips-panel")) customElements.define("tc-tips-panel", TcTipsPanel);

declare global {
  interface HTMLElementTagNameMap {
    "tc-tips-panel": TcTipsPanel;
  }
}
