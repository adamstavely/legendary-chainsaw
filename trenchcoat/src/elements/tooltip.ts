import { html } from "lit";
import { property, state } from "lit/decorators.js";
import { TcElement } from "./internal/base";
import { settingsCss } from "./internal/settings";
let next = 0;

/*
 * <tc-tooltip> – a "?" help trigger whose text shows on hover, focus and touch. Hover waits `openDelay` before it
 * opens, so a pointer passing over doesn't flash it; focus and a tap open it at once. Tooltips in the same `group`
 * share a warm-up: while one is open, or for `skipDelay` after it closes, the next opens with no delay and replaces
 * it – moving along a toolbar of help marks reads as one tooltip that follows the pointer. Closing is instant unless
 * `closeDelay` is set; Escape always closes at once.
 *
 *   <tc-tooltip label="About sampling" text="Temperature changes sampling variability." open-delay="500"></tc-tooltip>
 */

/** The tooltips that share a warm-up: the one open now, and whether the next may skip its delay */
type Group = { open?: TcTooltip; warm: boolean; cool?: ReturnType<typeof setTimeout> };
const groups = new Map<string, Group>();
const groupOf = (name: string) => {
  let g = groups.get(name);
  if (!g) groups.set(name, (g = { warm: false }));
  return g;
};

/** Text help available by pointer, focus and touch.
 * @tag tc-tooltip
 */
export class TcTooltip extends TcElement {
  static override ui = "tooltip";
  static override css =
    settingsCss +
    `
[data-ui="tooltip"] { display: inline-block; }
[data-ui="tooltip"] > .tc-settings > button { width: var(--tc-control-h-md); padding: 0; }
[data-ui="tooltip"] > .tc-settings { position: relative; display: inline-flex; }
[data-ui="tooltip"] [role="tooltip"] { position: absolute; z-index: var(--tc-z-dropdown); bottom: calc(100% + var(--tc-space-2)); left: 0; width: max-content; max-width: min(280px, 80vw); padding: var(--tc-tooltip-py) var(--tc-tooltip-px); border-radius: var(--tc-tooltip-radius); background: var(--tc-tooltip-bg); color: var(--tc-tooltip-fg); box-shadow: var(--tc-shadow-overlay); font-size: var(--tc-tooltip-font-size); }
`;
  /** Accessible name of the help trigger. */
  @property() accessor label = "More information";
  /** Plain-text help content. */
  @property() accessor text = "";
  /** Milliseconds the pointer rests on the trigger before the text opens; focus and taps open it at once */
  @property({ type: Number, attribute: "open-delay" }) accessor openDelay = 500;
  /** Milliseconds the text stays after the pointer leaves; 0 closes it at once */
  @property({ type: Number, attribute: "close-delay" }) accessor closeDelay = 0;
  /** Milliseconds after a tooltip in the group closes during which the next opens with no delay */
  @property({ type: Number, attribute: "skip-delay" }) accessor skipDelay = 300;
  /** Tooltips with the same group share a warm-up and show one at a time; unset, every ungrouped tooltip is one group */
  @property() accessor group = "";
  @state() private accessor open = false;
  private readonly tipId = `tc-tip-${++next}`;
  private timer?: ReturnType<typeof setTimeout>;

  /** Whether the text is showing */
  get isOpen(): boolean {
    return this.open;
  }

  private clearTimer() {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Open now, or after the delay; a warm group skips it */
  private show(instant: boolean) {
    this.clearTimer();
    if (this.open) return;
    const g = groupOf(this.group);
    if (instant || g.warm || (g.open && g.open !== this) || !(this.openDelay > 0)) this.openNow();
    else this.timer = setTimeout(() => this.openNow(), this.openDelay);
  }

  private openNow() {
    this.clearTimer();
    const g = groupOf(this.group);
    if (g.cool !== undefined) clearTimeout(g.cool);
    g.cool = undefined;
    if (g.open && g.open !== this) g.open.hideNow();
    g.open = this;
    g.warm = true;
    this.open = true;
  }

  /** Close after `closeDelay`, or at once */
  private hide() {
    this.clearTimer();
    if (!this.open) return;
    if (this.closeDelay > 0) this.timer = setTimeout(() => this.hideNow(), this.closeDelay);
    else this.hideNow();
  }

  private hideNow() {
    this.clearTimer();
    if (!this.open) return;
    this.open = false;
    const g = groupOf(this.group);
    if (g.open !== this) return;
    g.open = undefined;
    if (g.cool !== undefined) clearTimeout(g.cool);
    g.cool = setTimeout(() => {
      g.warm = false;
      g.cool = undefined;
    }, Math.max(0, this.skipDelay));
  }

  override disconnectedCallback() {
    this.hideNow();
    this.clearTimer();
    super.disconnectedCallback();
  }
  protected override render() {
    return html`<span
      class="tc-settings tc-settings-control"
      @pointerenter=${(e: PointerEvent) => this.show(e.pointerType === "touch")}
      @pointerleave=${() => {
        if (!this.contains(document.activeElement)) this.hide();
      }}
      @focusout=${(e: FocusEvent) => {
        if (!this.contains(e.relatedTarget as Node | null)) this.hideNow();
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === "Escape") this.hideNow();
      }}
      ><button
        type="button"
        data-variant="ghost"
        aria-label=${this.label}
        aria-describedby=${this.tipId}
        @focus=${() => this.show(true)}
        @click=${() => this.show(true)}
      >
        ?</button
      ><span id=${this.tipId} role="tooltip" ?hidden=${!this.open}
        >${this.text}</span
      ></span
    >`;
  }
}
if (!customElements.get("tc-tooltip"))
  customElements.define("tc-tooltip", TcTooltip);
declare global {
  interface HTMLElementTagNameMap {
    "tc-tooltip": TcTooltip;
  }
}
