import { html, nothing } from "lit";
import { property } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { TcSettingsElement, settingsCss } from "./internal/settings";
import { prefersReducedMotion, tokenMs } from "./internal/util";

/*
 * <tc-slider-field> – a slider and a number box that stay in step, for a setting such as temperature.
 * `ticks` draws marks under the track: `true` one per step, a number one every that many units, or a list of stops
 * ({ value, label }) with their words under them. `snap` makes the slider land on a mark when it's let go – a short
 * eased settle, instant with reduced motion – and the arrow keys then move from mark to mark; without `snap` the keys
 * move by `step`. The number box still takes any value in range.
 *
 *   <tc-slider-field label="Temperature" min="0" max="2" step="0.1" ticks="0.5" snap></tc-slider-field>
 */

/** A mark under the track, with optional words under it */
export type SliderTick = { value: number; label?: string };
/** `true` a mark per step, a number a mark every that many units, or the marks themselves */
export type SliderTicks = boolean | number | SliderTick[];

/** The most marks drawn for `true` or a number; past this the marks would merge into a bar */
const MAX_MARKS = 101;

const ticksConverter = {
  fromAttribute(value: string | null): SliderTicks {
    if (value === null || value === "false") return false;
    if (value === "" || value === "true") return true;
    const n = Number(value);
    if (Number.isFinite(n)) return n;
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? (parsed as SliderTick[]) : false;
    } catch {
      return false;
    }
  },
};

const sliderCss =
  settingsCss +
  /* css */ `
[data-ui="slider-field"] { --tc-slider-thumb: var(--tc-space-4); }
[data-ui="slider-field"] .tc-slider-track { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
[data-ui="slider-field"] .tc-slider-ticks { position: relative; height: var(--tc-space-1-5); margin: 0; padding: 0; list-style: none; }
[data-ui="slider-field"] .tc-slider-ticks[data-labelled] { height: calc(var(--tc-space-1-5) + var(--tc-space-1) + var(--tc-space-4)); }
[data-ui="slider-field"] .tc-slider-tick { position: absolute; top: 0; left: calc(var(--tc-slider-thumb) / 2 + (100% - var(--tc-slider-thumb)) * var(--tc-slider-at)); display: grid; justify-items: center; gap: var(--tc-space-1); transform: translateX(-50%); }
[data-ui="slider-field"] .tc-slider-tick::before { content: ""; width: var(--tc-space-0-5); height: var(--tc-space-1-5); border-radius: var(--tc-radius-2xs); background: var(--tc-border-control); }
[data-ui="slider-field"] .tc-slider-tick[data-reached]::before { background: var(--tc-accent); }
[data-ui="slider-field"] .tc-slider-tick > span { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-regular); line-height: var(--tc-line-height-tight); white-space: nowrap; }
@media (forced-colors: active) { [data-ui="slider-field"] .tc-slider-tick::before { background: CanvasText; } }
`;

/**
 * Slider field for AI product settings.
 * @tag tc-slider-field
 * @fires tc-value-change - Proposed value (detail: { value }); cancelable to keep application control.
 */
export class TcSliderField extends TcSettingsElement<number | null> {
  static override ui = "slider-field";
  static override css = sliderCss;
  constructor() {
    super(0);
    this.label = "Slider Field";
  }
  /** Smallest accepted number. */
  @property({ type: Number }) accessor min = 0;
  /** Largest accepted number. */
  @property({ type: Number }) accessor max = 100;
  /** Increment used by the native controls. */
  @property({ type: Number }) accessor step = 1;
  /** Marks under the track: true for every step, a number for a mark every that many units, or a list of { value, label } stops */
  @property({ converter: ticksConverter }) accessor ticks: SliderTicks = false;
  /** Land on the nearest mark when the slider is let go, and move from mark to mark with the arrow keys */
  @property({ type: Boolean, reflect: true }) accessor snap = false;

  private settle = 0;

  /** The marks' values, in order: what `ticks` draws and what `snap` lands on */
  get stops(): number[] {
    const { min, max, step, ticks } = this;
    if (!(max > min)) return [];
    const near = (v: number) => Math.round(v * 1e6) / 1e6;
    if (Array.isArray(ticks))
      return [...new Set(ticks.map((t) => t.value).filter((v) => Number.isFinite(v) && v >= min && v <= max))].sort((a, b) => a - b);
    const every = ticks === true ? step : typeof ticks === "number" ? ticks : 0;
    if (!(every > 0) || (max - min) / every > MAX_MARKS - 1) return [];
    const out: number[] = [];
    for (let i = 0; min + i * every <= max + 1e-9; i++) out.push(near(min + i * every));
    return out;
  }

  /** Custom stops that aren't on the step grid can't use the native step */
  private get freeStops() {
    return this.snap && Array.isArray(this.ticks);
  }

  protected override validate() {
    // Empty is only an error when required, which the base class reports.
    if (this.value === null) return "";
    if (
      !Number.isFinite(this.value) ||
      this.value < this.min ||
      this.value > this.max
    )
      return `Enter a number from ${this.min} to ${this.max}.`;
    if (this.freeStops && this.stops.some((s) => Math.abs(s - this.value!) < 0.000001)) return "";
    const steps = (this.value - this.min) / this.step;
    return this.step > 0 && Math.abs(steps - Math.round(steps)) > 0.000001
      ? `Use increments of ${this.step}.`
      : "";
  }
  private input(e: Event) {
    const input = e.target as HTMLInputElement;
    // A cleared box empties the value rather than keeping the last number; a half-typed one ("-", "1e") is badInput.
    if (input.value === "" && !input.validity.badInput) this.commit(null);
    else if (input.validity.valid && Number.isFinite(input.valueAsNumber))
      this.commit(input.valueAsNumber);
  }
  private nearest(v: number) {
    const stops = this.stops;
    return stops.length ? stops.reduce((best, s) => (Math.abs(s - v) < Math.abs(best - v) ? s : best), stops[0]) : v;
  }
  /** Let go: land on the nearest mark, gliding the thumb there */
  private release(e: Event) {
    if (!this.snap) return;
    const range = e.target as HTMLInputElement;
    const from = range.valueAsNumber;
    const to = this.nearest(from);
    if (!Number.isFinite(from) || to === from) return;
    if (!this.commit(to)) return;
    this.glide(range, from, to);
  }
  private glide(range: HTMLInputElement, from: number, to: number) {
    cancelAnimationFrame(this.settle);
    const ms = prefersReducedMotion() ? 0 : tokenMs(this, "--tc-duration-fast", 150);
    if (!(ms > 0)) return;
    void this.updateComplete.then(() => {
      let start = -1;
      const frame = (now: number) => {
        if (start < 0) start = now;
        const t = Math.min(1, (now - start) / ms);
        const eased = 1 - (1 - t) ** 3;
        // A later change (the page's, or the person's) wins: stop gliding once the value moved on
        if (this.value !== to) return;
        range.value = String(t >= 1 ? to : from + (to - from) * eased);
        if (t < 1) this.settle = requestAnimationFrame(frame);
      };
      range.value = String(from);
      this.settle = requestAnimationFrame(frame);
    });
  }
  /** With snap, the arrows go from mark to mark */
  private key(e: KeyboardEvent) {
    const stops = this.snap ? this.stops : [];
    if (!stops.length) return;
    const v = this.value ?? this.min;
    let next: number | undefined;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = stops.find((s) => s > v + 1e-9);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = [...stops].reverse().find((s) => s < v - 1e-9);
    else if (e.key === "Home") next = stops[0];
    else if (e.key === "End") next = stops[stops.length - 1];
    else return;
    e.preventDefault();
    if (next !== undefined && next !== this.value) this.commit(next);
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.settle);
    super.disconnectedCallback();
  }
  private renderTicks() {
    const stops = this.ticks ? this.stops : [];
    if (!stops.length) return nothing;
    const labels = new Map(Array.isArray(this.ticks) ? this.ticks.map((t) => [t.value, t.label] as const) : []);
    const span = this.max - this.min;
    const labelled = [...labels.values()].some(Boolean);
    return html`<ol class="tc-slider-ticks" aria-hidden="true" ?data-labelled=${labelled}>
      ${stops.map((s) => {
        const label = labels.get(s);
        return html`<li
          class="tc-slider-tick"
          style=${`--tc-slider-at: ${(s - this.min) / span}`}
          ?data-reached=${this.value !== null && s <= this.value + 1e-9}
        >${label ? html`<span>${label}</span>` : nothing}</li>`;
      })}
    </ol>`;
  }
  protected override render() {
    const rangeStep = this.freeStops ? "any" : String(this.step);
    const stopWords = Array.isArray(this.ticks) ? this.ticks.find((t) => t.value === this.value)?.label : undefined;
    return html`<div class="tc-settings tc-settings-control">
      <fieldset ?disabled=${this.blocked}>
        <label class="tc-settings-field"
          ><span>${this.label}</span
          ><input
            type="number"
            .value=${live(this.value === null ? "" : String(this.value))}
            min=${this.min}
            max=${this.max}
            .step=${rangeStep}
            ?required=${this.required}
            @input=${this.input}
            aria-describedby=${`${this.uid}-description`}
        /></label>
        <div class="tc-slider-track">
          <input
            type="range"
            aria-label=${this.label}
            aria-valuetext=${stopWords ?? nothing}
            .value=${live(this.value === null ? "" : String(this.value))}
            min=${this.min}
            max=${this.max}
            .step=${rangeStep}
            @input=${this.input}
            @change=${this.release}
            @keydown=${this.key}
          />
          ${this.renderTicks()}
        </div>
        <p ?hidden=${!this.description} id=${`${this.uid}-description`}>
          ${this.description}
        </p>
      </fieldset>
    </div>`;
  }
}
if (!customElements.get("tc-slider-field"))
  customElements.define("tc-slider-field", TcSliderField);
declare global {
  interface HTMLElementTagNameMap {
    "tc-slider-field": TcSliderField;
  }
}
