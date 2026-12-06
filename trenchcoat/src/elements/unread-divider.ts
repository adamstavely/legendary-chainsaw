import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { TcElement } from "./internal/base";
import { PopoverController } from "./internal/popover";

/*
 * <tc-unread-divider> – the "New" line in a conversation: where the messages the reader hasn't seen begin, when they
 * come back to a chat they left. The page puts it just before the first unread message.
 *   · a line each side of the word "New" – wavy, zigzag, straight, dashed or dotted – and the count when given ("3 new")
 *   · on arrival it brings itself into view in its scrolling thread, a little below the top, so the reader starts at
 *     the first unread message rather than the bottom (`no-scroll` leaves the scroll alone); a thread that's the page
 *     itself is never scrolled for them
 *   · while it's out of view a pill floats at that edge of the thread – "↑ 3 new messages" – that jumps back to it and
 *     puts focus there, with Mark as read beside it (`no-jump` leaves the pill out)
 *   · Mark as read fires tc-mark-read (cancelable) and hides the line; the page records the new last-read point
 *   · tc-seen fires once, the first time the line has been on screen – the page can move its last-read point then
 *   · a screen reader hears "3 new messages since you were last here" once, politely, and reads the line as a
 *     separator named "New messages below"
 * Both looks draw the same line; Standard in the accent, Clean quieter, the word in secondary text.
 *
 *   <tc-unread-divider count="3"></tc-unread-divider>
 *
 * The page owns the last-read point: render the divider before the first message newer than it, and leave it in
 * place while the reader is in the thread – it marks where "new" began on this visit, not what's unread now.
 */

/** The line's style: a drawn "wavy" or "zigzag", or a rule – "line" (straight), "dashed" or "dotted" */
export type UnreadDividerVariant = "wavy" | "zigzag" | "line" | "dashed" | "dotted";
/** Where the line is, from the thread's point of view */
export type UnreadDividerPlace = "in-view" | "above" | "below";
export type UnreadDividerLabels = {
  /** The word on the line */
  new: string;
  /** The word with a count: "{count} new" */
  newCount: string;
  /** Read as the separator's name, after the word: "messages below" */
  below: string;
  /** The pill: "{count} new messages", or `jumpNoCount` without a count */
  jump: string;
  /** The pill without a count */
  jumpNoCount: string;
  /** The pill's second button */
  markRead: string;
  /** Said once on arrival: "{count} new messages since you were last here" */
  arrived: string;
  /** Said once on arrival without a count */
  arrivedNoCount: string;
  /** The pill's name */
  pill: string;
};
export const defaultUnreadDividerLabels: UnreadDividerLabels = {
  new: "New",
  newCount: "{count} new",
  below: "messages below",
  jump: "{count} new messages",
  jumpNoCount: "New messages",
  markRead: "Mark as read",
  arrived: "{count} new messages since you were last here",
  arrivedNoCount: "New messages since you were last here",
  pill: "Unread messages",
};
export type UnreadDividerJump = { place: UnreadDividerPlace };

const fill = (t: string, count: number | undefined) => t.replace("{count}", String(count ?? ""));
let instances = 0;

const arrowUp = svg`<path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path>`;
const arrowDown = svg`<path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path>`;
const check = svg`<path d="M20 6 9 17l-5-5"></path>`;

/** The nearest ancestor set to scroll vertically, or null for the page */
function scrollerOf(el: Element): HTMLElement | null {
  for (let e = el.parentElement; e; e = e.parentElement) {
    const oy = getComputedStyle(e).overflowY;
    // By its style, not its size: a thread that doesn't overflow yet still is the thread
    if (oy === "auto" || oy === "scroll" || oy === "overlay") return e;
  }
  return null;
}

/**
 * Marks where the unread messages begin in a conversation – the "New" line – brings it into view on arrival, and
 * offers a way back to it while it's out of view.
 * @tag tc-unread-divider
 * @fires tc-seen - The line was on screen for the first time; detail `{}`. The page can move its last-read point.
 * @fires tc-jump - The pill was pressed; detail `{ place }` (UnreadDividerJump). Cancelable – prevented, nothing scrolls.
 * @fires tc-mark-read - Mark as read was pressed; detail `{}`. Cancelable – prevented, the line stays.
 */
export class TcUnreadDivider extends TcElement {
  static override ui = "unr";

  /** How many messages are new; shown on the line and the pill, and said on arrival. Leave it out to say only "New" */
  @property({ type: Number }) accessor count: number | undefined = undefined;
  /** The line's style: "wavy" (default), "zigzag", "line" (straight), "dashed" or "dotted" */
  @property({ reflect: true }) accessor variant: UnreadDividerVariant = "wavy";
  /** Everything is read: the line, the pill and the announcement go */
  @property({ type: Boolean, reflect: true }) accessor read = false;
  /** Leave the thread's scroll alone on arrival */
  @property({ type: Boolean, attribute: "no-scroll" }) accessor noScroll = false;
  /** No pill while the line is out of view */
  @property({ type: Boolean, attribute: "no-jump" }) accessor noJump = false;
  /** No Mark as read on the pill */
  @property({ type: Boolean, attribute: "no-mark-read" }) accessor noMarkRead = false;
  /** Rename the words */
  @property({ attribute: false }) accessor labels: Partial<UnreadDividerLabels> = {};

  /** @internal Where the line is relative to the thread's visible area */
  @state() accessor place: UnreadDividerPlace = "in-view";
  /** @internal The polite announcement */
  @state() accessor said = "";

  private readonly uid = `tc-unr-${++instances}`;
  private scroller: HTMLElement | null = null;
  private watch: IntersectionObserver | null = null;
  private arrived = false;
  private seen = false;
  /** The pill, at the top edge of the thread (the line is above) or the bottom edge (below) */
  private readonly pops = (["above", "below"] as const).map(
    (edge) =>
      new PopoverController(this, {
        popover: () => (this.place === edge ? this.querySelector<HTMLElement>(".ui-unr__pill") : null),
        anchor: () => {
          const s = this.scroller;
          const r = s ? s.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
          // The thread's edge – or, when part of the thread is off the window, the edge of the part that shows. A
          // thread wholly off the window leaves the edge off it too, and the pill hides
          let y = edge === "above" ? r.top : r.top + r.height;
          if (r.top < innerHeight && r.top + r.height > 0) y = Math.min(Math.max(y, 0), innerHeight);
          return { left: r.left, top: y, width: r.width, height: 0 };
        },
        side: edge === "above" ? "bottom" : "top",
        gap: 8,
        onClose: (reason) => {
          // Escape or a click elsewhere puts the pill away until the line has been in view again
          if (reason !== "api") this.dismissed = true;
        },
      }),
  );
  private dismissed = false;

  private get words(): UnreadDividerLabels {
    return { ...defaultUnreadDividerLabels, ...this.labels };
  }
  private get hasCount() {
    return typeof this.count === "number" && Number.isFinite(this.count) && this.count > 0;
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.tabIndex < 0 && !this.hasAttribute("tabindex")) this.tabIndex = -1;
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.watch?.disconnect();
    this.watch = null;
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    if (this.read) {
      this.watch?.disconnect();
      this.watch = null;
      this.closePills();
      return;
    }
    if (!this.watch) this.observe();
    if (!this.arrived) {
      this.arrived = true;
      this.arrive();
    }
    const want = this.place !== "in-view" && !this.noJump && !this.dismissed ? this.place : null;
    this.pops.forEach((pop, i) => {
      const edge = i === 0 ? "above" : "below";
      if (want === edge && !pop.open) pop.show();
      else if (want !== edge && pop.open) pop.close("api");
      else if (pop.open) pop.reposition();
    });
  }
  private closePills() {
    for (const pop of this.pops) if (pop.open) pop.close("api");
  }

  /** First render: bring the line into view in its thread, and say what's new */
  private arrive() {
    this.scroller = scrollerOf(this);
    const s = this.scroller;
    if (s && !this.noScroll) {
      const top = this.getBoundingClientRect().top - s.getBoundingClientRect().top;
      // A little of what came before stays in view above the line
      const room = Math.min(s.clientHeight * 0.2, 96);
      if (top < 0 || top > s.clientHeight - this.offsetHeight) s.scrollTop += top - room;
    }
    const w = this.words;
    void this.updateComplete.then(() => {
      this.said = this.hasCount ? fill(w.arrived, this.count) : w.arrivedNoCount;
    });
  }

  private observe() {
    this.scroller ??= scrollerOf(this);
    if (typeof IntersectionObserver === "undefined") return;
    this.watch = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        if (e.isIntersecting) {
          this.place = "in-view";
          this.dismissed = false;
          if (!this.seen) {
            this.seen = true;
            this.emit("tc-seen", {});
          }
          return;
        }
        const root = e.rootBounds;
        this.place = root && e.boundingClientRect.top >= root.bottom ? "below" : "above";
      },
      { root: this.scroller, threshold: 0 },
    );
    // The host itself: it stays put while its contents re-render
    this.watch.observe(this);
  }

  /** Back to the line: scrolls it into view in its thread and puts focus on it */
  jumpToNew() {
    if (!this.emit<UnreadDividerJump>("tc-jump", { place: this.place }, { cancelable: true })) return;
    const s = this.scroller;
    if (s) {
      const top = this.getBoundingClientRect().top - s.getBoundingClientRect().top;
      s.scrollTop += top - Math.min(s.clientHeight * 0.2, 96);
    } else this.scrollIntoView({ block: "center" });
    this.closePills();
    this.focus({ preventScroll: true });
  }

  /** Mark everything read: the line and the pill go */
  markRead() {
    if (!this.emit("tc-mark-read", {}, { cancelable: true })) return;
    const fromPill = !!this.querySelector(".ui-unr__pill")?.contains(document.activeElement);
    this.read = true;
    // Focus doesn't drop to the page: back to where the reader was before the pill, or the thread
    if (fromPill) (this.scroller ?? this.parentElement)?.focus?.({ preventScroll: true });
  }

  private icon(d: ReturnType<typeof svg>) {
    return html`<svg class="ui-unr__icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  }

  private side(id: string) {
    const v = this.variant;
    // The rules are a border in that style; the waves and zigzags a repeating stroke, one period per pattern tile
    if (v === "line" || v === "dashed" || v === "dotted") return html`<span class="ui-unr__line" data-style=${v} aria-hidden="true"></span>`;
    const zig = v === "zigzag";
    return html`<svg class="ui-unr__wave" aria-hidden="true" preserveAspectRatio="none"
      ><defs
        ><pattern id=${id} width=${zig ? 8 : 12} height="6" patternUnits="userSpaceOnUse"
          ><path d=${zig ? "M0 5 L2 1 L4 5 L6 1 L8 5" : "M0 3 Q3 0 6 3 T12 3"}></path></pattern
      ></defs
      ><rect width="100%" height="100%" fill=${`url(#${id})`}></rect
    ></svg>`;
  }

  protected override render() {
    if (this.read) return nothing;
    const w = this.words;
    const word = this.hasCount ? fill(w.newCount, this.count) : w.new;
    const pill = this.place !== "in-view" && !this.noJump && !this.dismissed;
    return html`<div class="ui-unr__rule" role="separator" aria-labelledby=${`${this.uid}-word`}>
        ${this.side(`${this.uid}-l`)}<span class="ui-unr__word" id=${`${this.uid}-word`}>${word}<span class="ui-unr__sr"> ${w.below}</span></span>${this.side(`${this.uid}-r`)}
      </div>
      <span class="ui-unr__sr" role="status">${this.said}</span>
      ${pill
        ? html`<div class="tc-pop ui-unr__pill" role="toolbar" aria-label=${w.pill}>
            <button type="button" class="ui-unr__jump" @click=${() => this.jumpToNew()}>${this.icon(this.place === "below" ? arrowDown : arrowUp)}${this.hasCount ? fill(w.jump, this.count) : w.jumpNoCount}</button>
            ${this.noMarkRead ? nothing : html`<button type="button" class="ui-unr__mark" @click=${() => this.markRead()}>${this.icon(check)}${w.markRead}</button>`}
          </div>`
        : nothing}`;
  }

  static override css = /* css */ `
[data-ui="unr"] { --tc-unr-color: var(--tc-accent); --tc-unr-word: var(--tc-accent-text); --tc-unr-wave-h: 6px; --tc-unr-line-w: var(--tc-hairline); --tc-unr-dot: 2px; display: block; margin: var(--tc-space-3) 0; outline: none; }
[data-ui="unr"][read] { display: none; }
[data-ui="unr"]:focus-visible .ui-unr__word { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); border-radius: var(--tc-radius-sm); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="unr"] { --tc-unr-word: var(--tc-text-secondary); }
.ui-unr__rule { display: flex; align-items: center; gap: var(--tc-space-3); color: var(--tc-unr-color); }
.ui-unr__wave { flex: 1 1 0; min-width: var(--tc-space-4); height: var(--tc-unr-wave-h); overflow: visible; }
.ui-unr__wave path { fill: none; stroke: currentColor; stroke-width: 1.25; stroke-linecap: round; stroke-linejoin: round; }
.ui-unr__line { flex: 1 1 0; min-width: var(--tc-space-4); border-top: var(--tc-unr-line-w) solid currentColor; }
.ui-unr__line[data-style="dashed"] { border-top-style: dashed; }
/* Dots need some weight to read as dots */
.ui-unr__line[data-style="dotted"] { border-top: var(--tc-unr-dot) dotted currentColor; }
.ui-unr__word { flex: none; color: var(--tc-unr-word); font-family: var(--tc-font-sans); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); white-space: nowrap; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="unr"] .ui-unr__word { font-weight: var(--tc-font-weight-normal); }
.ui-unr__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* The pill: floats at the thread's edge while the line is out of view */
.ui-unr__pill { display: flex; align-items: center; gap: var(--tc-space-0-5); padding: var(--tc-space-0-5); border-radius: var(--tc-radius-full); }
.ui-unr__pill button { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-control-px-sm); border: 0; border-radius: var(--tc-radius-full); background: none; color: var(--tc-text-primary); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); white-space: nowrap; cursor: pointer; }
.ui-unr__pill .ui-unr__jump { background: var(--tc-surface-inverse); color: var(--tc-text-on-inverse); }
.ui-unr__pill button:hover { background: var(--tc-menu-item-hover); }
.ui-unr__pill .ui-unr__jump:hover { background: var(--tc-surface-inverse-hover); color: var(--tc-text-on-inverse); }
.ui-unr__pill .ui-unr__jump:active { background: var(--tc-surface-inverse-active); }
.ui-unr__pill button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-unr__icon { flex: none; width: var(--tc-space-4); height: var(--tc-space-4); fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (forced-colors: active) { .ui-unr__rule { color: CanvasText; } .ui-unr__pill .ui-unr__jump { border: 1px solid ButtonText; } }
`;
}

if (!customElements.get("tc-unread-divider")) customElements.define("tc-unread-divider", TcUnreadDivider);
declare global {
  interface HTMLElementTagNameMap {
    "tc-unread-divider": TcUnreadDivider;
  }
}
