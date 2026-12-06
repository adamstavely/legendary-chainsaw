import { html, nothing, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import { reducedMotion } from "../internal/reduced-motion";
import { TcElement } from "./internal/base";

/*
 * <tc-skeleton> and <tc-shimmer-text> – the Lit port of motion/shimmer-loader.tsx: loading states with a soft light
 * sweep. Skeleton draws a placeholder block with a band of light that moves across it; every skeleton starts together
 * and runs on the same beat. ShimmerText runs a brighter band through the letters of a label, like an AI "Thinking…"
 * state – the label itself stays readable the whole time.
 *
 *   <tc-skeleton circle width="40"></tc-skeleton>
 *   <tc-shimmer-text text="Thinking…"></tc-shimmer-text>
 *
 * The bands move on transform only, run a few passes and then rest (WCAG 2.2.2; set --tc-shimmer-loader-passes to
 * change that), and hold while the element is off screen (data-off). Reduced motion (live, via the media query) shows
 * plain blocks and plain text. The React file had two components, so this module has two elements, sharing one
 * stylesheet.
 *
 * <tc-shimmer-fade> wraps the real content and stands in for it while it loads, without flashing on fast loads:
 * while `loading`, nothing changes for `delay` ms; then skeleton lines (or the child with slot="placeholder") take the
 * content's place and stay at least `min-duration` ms, and when loading ends they cross-fade to the content.
 * Reduced motion swaps them without the fade. aria-busy is set for as long as it's loading or still showing lines.
 *
 *   <tc-shimmer-fade ?loading=${pending} lines="3"><p>${summary}</p></tc-shimmer-fade>
 */

const len = (v: number | string | undefined) => (typeof v === "number" ? `${v}px` : v);
/** Attributes are strings: "40" is a number of px, as the React prop's 40 was */
const lengthConverter = { fromAttribute: (v: string | null) => (v == null ? undefined : /^\d+(\.\d+)?$/.test(v) ? Number(v) : v) };

/* One observer for every shimmer on the page: off screen, an element gets data-off and its sweep holds */
let observer: IntersectionObserver | null = null;
function watch(el: Element) {
  if (typeof IntersectionObserver !== "function") return () => {};
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) e.target.toggleAttribute("data-off", !e.isIntersecting);
  });
  observer.observe(el);
  return () => observer?.unobserve(el);
}

/**
 * A placeholder block with a soft band of light sweeping over it. Hidden from assistive tech unless the page sets
 * aria-hidden itself.
 * @tag tc-skeleton
 */
export class TcSkeleton extends TcElement {
  static override ui = "shm";
  static override scoped = false;

  /** Width – a number is px, a string any CSS length; defaults to 100% */
  @property({ converter: lengthConverter }) accessor width: number | string | undefined = undefined;
  /** Height – a number is px, a string any CSS length; defaults to 12px */
  @property({ converter: lengthConverter }) accessor height: number | string | undefined = undefined;
  /** Corner radius; defaults to 6px */
  @property({ converter: lengthConverter }) accessor radius: number | string | undefined = undefined;
  /** Round shape, e.g. for avatars – uses width for both sides */
  @property({ type: Boolean }) accessor circle = false;

  private stop?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("aria-hidden")) this.setAttribute("aria-hidden", "true");
    this.stop = watch(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (!changed.has("width") && !changed.has("height") && !changed.has("radius") && !changed.has("circle")) return;
    const w = len(this.width);
    const set = (name: string, value: string | undefined) => (value === undefined ? this.style.removeProperty(name) : this.style.setProperty(name, value));
    set("width", w);
    set("height", this.circle ? (w ?? len(this.height)) : len(this.height));
    set("border-radius", this.circle ? "50%" : len(this.radius));
  }

  protected override render() {
    return nothing;
  }

  static override css = /* css */ `
/* Theme: the --tc- fallbacks use light-dark(), which follows color-scheme */
:where([data-tc-theme="system"]) { color-scheme: light dark; }
:where([data-theme="light"], [data-tc-theme="light"]) { color-scheme: light; }
:where(.dark, [data-theme="dark"], [data-tc-theme="dark"]) { color-scheme: dark; }

[data-ui="shm"],
[data-ui="shm-text"] {
  /* Opaque placeholder blocks, so they read on any card; a soft band of light sweeps over them */
  --tc-shimmer-loader-base: light-dark(#ececec, #2f2f33);
  --tc-shimmer-loader-glow: var(--tc-shimmer, light-dark(rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.28)));
  /* The band in the label: the strong text colour, so the label never drops below 4.5:1 */
  --tc-shimmer-loader-text-glow: var(--tc-text-strong, light-dark(#171717, #f5f5f5));
  --tc-shimmer-loader-dur: var(--tc-duration-shimmer, 1600ms);
  /* Passes before the sweep rests (2.2.2: a few seconds); \`infinite\` only with a pause of your own */
  --tc-shimmer-loader-passes: 3;
}

/* Skeleton: the band is a pseudo-element moved on transform, clipped by the block */
[data-ui="shm"] {
  position: relative;
  display: block;
  flex: none;
  width: 100%;
  height: 12px;
  max-width: 100%;
  overflow: hidden;
  border-radius: var(--tc-radius-sm, 6px);
  background-color: var(--tc-shimmer-loader-base);
}
[data-ui="shm"]::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, var(--tc-shimmer-loader-glow) 50%, transparent 80%);
  transform: translateX(-100%);
  animation: ui-shm-sweep var(--tc-shimmer-loader-dur) linear var(--tc-shimmer-loader-passes) both;
}
@keyframes ui-shm-sweep {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}

/* Text: the label in a readable muted colour; the band window (40% wide) slides right while the copy inside it
   slides left by the same distance, so the brighter letters line up with the real ones */
[data-ui="shm-text"] {
  position: relative;
  display: inline-block;
  color: var(--tc-text-muted, light-dark(#646464, #9a9aa1));
}
.ui-shm-text__clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.ui-shm-text__band {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 40%;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 50%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 50%, transparent);
  transform: translateX(-100%);
  animation: ui-shm-band var(--tc-shimmer-loader-text-dur, 1.6s) linear var(--tc-shimmer-loader-passes) both;
}
.ui-shm-text__copy {
  position: absolute;
  top: 0;
  left: 0;
  width: 250%;
  color: var(--tc-shimmer-loader-text-glow);
  -webkit-text-fill-color: currentColor;
  transform: translateX(40%);
  animation: ui-shm-copy var(--tc-shimmer-loader-text-dur, 1.6s) linear var(--tc-shimmer-loader-passes) both;
}
@keyframes ui-shm-band {
  from { transform: translateX(-100%); }
  to { transform: translateX(250%); }
}
@keyframes ui-shm-copy {
  from { transform: translateX(40%); }
  to { transform: translateX(-100%); }
}

/* Off screen: hold the sweep */
[data-ui="shm"][data-off]::after,
[data-ui="shm-text"][data-off] .ui-shm-text__band,
[data-ui="shm-text"][data-off] .ui-shm-text__copy {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  [data-ui="shm"]::after,
  .ui-shm-text__clip { display: none; }
}
`;
}

/**
 * A label with a brighter band running through its letters, like an AI "Thinking…" state. The label stays readable;
 * the brighter copy in the band is hidden from assistive tech.
 * @tag tc-shimmer-text
 */
export class TcShimmerText extends TcElement {
  static override ui = "shm-text";
  static override scoped = false;
  static override css = TcSkeleton.css;

  /** The label */
  @property() accessor text = "";
  /** Rich content instead of `text`: an element that's cloned for the label and for the band's copy */
  @property({ attribute: false }) accessor content: Element | undefined = undefined;
  /** Seconds for one pass of the highlight */
  @property({ type: Number }) accessor duration = 1.6;

  private stop?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    this.stop = watch(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("duration")) this.style.setProperty("--tc-shimmer-loader-text-dur", `${this.duration}s`);
  }

  private label() {
    return this.content ? this.content.cloneNode(true) : this.text;
  }

  protected override render() {
    // The band: a window that slides across, showing a brighter copy of the label that stays in place
    return html`${this.label()}<span class="ui-shm-text__clip" aria-hidden="true"><span class="ui-shm-text__band"><span class="ui-shm-text__copy">${this.label()}</span></span></span>`;
  }
}

/** Where a shimmer fade is: showing the content, loading but still waiting, showing the lines, or fading to the content */
export type ShimmerFadePhase = "content" | "waiting" | "shimmer" | "fading";

/**
 * Wraps content that loads: skeleton lines take its place only once loading has taken longer than `delay`, stay at
 * least `min-duration`, then cross-fade to the content. Its content is its children; a child with slot="placeholder"
 * replaces the lines.
 * @tag tc-shimmer-fade
 */
export class TcShimmerFade extends TcElement {
  static override ui = "shm-fade";
  static override scoped = false;
  static override css = /* css */ `
[data-ui="shm-fade"] { position: relative; display: block; }
/* The lines, and a placeholder of the page's own, only while they stand in for the content */
.ui-shm-fade__lines { display: grid; gap: var(--tc-space-2, 8px); }
.ui-shm-fade__lines > [data-ui="shm"]:last-child:not(:first-child) { width: 60%; }
[data-ui="shm-fade"]:not([data-phase="shimmer"]):not([data-phase="fading"]) > .ui-shm-fade__lines,
[data-ui="shm-fade"]:not([data-phase="shimmer"]):not([data-phase="fading"]) > [slot="placeholder"] { display: none; }
/* Showing the lines: the content is out of the layout, so the lines take its place */
[data-ui="shm-fade"][data-phase="shimmer"] > :not(.ui-shm-fade__lines):not([slot="placeholder"]) { display: none; }
/* Fading: the content back in its place, the lines over it fading out */
[data-ui="shm-fade"][data-phase="fading"] > .ui-shm-fade__lines,
[data-ui="shm-fade"][data-phase="fading"] > [slot="placeholder"] { position: absolute; inset: 0; overflow: hidden; pointer-events: none; animation: ui-shm-fade-out var(--tc-duration-moderate, 240ms) var(--tc-ease-standard, ease) both; }
[data-ui="shm-fade"][data-phase="fading"] > :not(.ui-shm-fade__lines):not([slot="placeholder"]) { animation: ui-shm-fade-in var(--tc-duration-moderate, 240ms) var(--tc-ease-standard, ease) both; }
@keyframes ui-shm-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes ui-shm-fade-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  [data-ui="shm-fade"] > * { animation: none !important; }
}
`;

  /** The content is loading: after `delay` the lines stand in for it, until loading ends */
  @property({ type: Boolean, reflect: true }) accessor loading = false;
  /** How long a load may take, in ms, before the lines show – loads faster than this never flash */
  @property({ type: Number }) accessor delay = 200;
  /** Once shown, the least time the lines stay, in ms, so they don't blink */
  @property({ type: Number, attribute: "min-duration" }) accessor minDuration = 500;
  /** How many skeleton lines stand in for the content, when there's no child with slot="placeholder" */
  @property({ type: Number }) accessor lines = 3;
  /** Height of each skeleton line – a number is px, a string any CSS length */
  @property({ converter: lengthConverter, attribute: "line-height" }) accessor lineHeight: number | string = 12;

  /** @internal Where it is: the content, waiting, the lines, or fading */
  phase: ShimmerFadePhase = "content";
  private timer = 0;
  /** Running from when the lines show until min-duration has passed */
  private holdTimer = 0;
  private holding = false;

  override connectedCallback() {
    super.connectedCallback();
    // Back on the page: it starts again from where `loading` says
    if (this.hasUpdated) this.go(this.loading ? "waiting" : "content");
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
    clearTimeout(this.holdTimer);
    this.holding = false;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (!changed.has("loading")) return;
    if (this.loading) {
      if (this.phase === "content" || this.phase === "fading") this.go("waiting");
    } else if (this.phase === "waiting") this.go("content");
    // Shown for at least min-duration, then the fade – the hold's timer finishes it if it's still running
    else if (this.phase === "shimmer" && !this.holding) this.finish();
  }

  /** Loading is over and the lines have stayed long enough: fade to the content, or swap at once */
  private finish() {
    if (this.loading) return;
    if (reducedMotion()) return this.go("content");
    this.go("fading");
  }

  private go(phase: ShimmerFadePhase) {
    clearTimeout(this.timer);
    this.phase = phase;
    this.dataset.phase = phase;
    // Busy while loading and while the lines are still up
    if (phase === "content") this.removeAttribute("aria-busy");
    else this.setAttribute("aria-busy", "true");
    if (phase === "waiting") this.timer = window.setTimeout(() => this.loading && this.show(), Math.max(0, this.delay));
    if (phase === "fading") {
      const lines = this.querySelector<HTMLElement>(":scope > .ui-shm-fade__lines, :scope > [slot='placeholder']");
      const anims = lines?.getAnimations?.() ?? [];
      if (!anims.length) this.go("content");
      else void Promise.all(anims.map((a) => a.finished)).then(() => this.phase === "fading" && this.go("content"), () => {});
    }
  }

  private show() {
    this.go("shimmer");
    this.holding = true;
    clearTimeout(this.holdTimer);
    this.holdTimer = window.setTimeout(() => {
      this.holding = false;
      if (this.phase === "shimmer") this.finish();
    }, Math.max(0, this.minDuration));
  }

  protected override render() {
    if (this.querySelector(":scope > [slot='placeholder']")) return nothing;
    const n = Math.max(1, Math.floor(this.lines));
    const h = len(this.lineHeight);
    return html`<div class="ui-shm-fade__lines" aria-hidden="true">${Array.from({ length: n }, () => html`<tc-skeleton .height=${h}></tc-skeleton>`)}</div>`;
  }
}

if (!customElements.get("tc-skeleton")) customElements.define("tc-skeleton", TcSkeleton);
if (!customElements.get("tc-shimmer-text")) customElements.define("tc-shimmer-text", TcShimmerText);
if (!customElements.get("tc-shimmer-fade")) customElements.define("tc-shimmer-fade", TcShimmerFade);

declare global {
  interface HTMLElementTagNameMap {
    "tc-skeleton": TcSkeleton;
    "tc-shimmer-text": TcShimmerText;
    "tc-shimmer-fade": TcShimmerFade;
  }
}
