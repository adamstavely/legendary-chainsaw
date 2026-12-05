import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { styleMap } from "lit/directives/style-map.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController, OnScreenController, rescueFocus } from "./internal/controllers";
import { progressCss } from "./internal/progress-css";
import { progressGroup, progressHeadButtons, progressRow, progressStepsCss } from "./internal/progress-steps";
import { prefersReducedMotion as reducedMotion } from "./internal/util";

/*
 * <tc-progress-tracker> – the Lit port of src/components/progress-tracker.tsx: a checklist with a progress bar.
 * Standard puts the header on a gray tray above the white card with the bar and the steps. Clean is one white card
 * with hairline shadows (the header is its first row), quiet gray type, a thin blue bar and blue checks.
 *
 *   <tc-progress-tracker heading="Getting started" .steps=${[{ id: "a", label: "Create your account", done: true }]}>
 *   </tc-progress-tracker>
 *
 * `done` unset: the tracker keeps its own ticks, starting from `defaultDone` (else the steps' `done` flags); when the
 * flags change, the new flags win. `auto-play` ticks the open steps one after another, then starts over – it stops on
 * the first interaction, shows a Pause / Play button (WCAG 2.2.2), waits while off screen and doesn't run when the
 * user asked for reduced motion.
 *
 * Steps the app drives: a step's `state` ("failed" or "pending") shows in place of its check and says so in words; such
 * a step, a `disabled` one and a `readonly` one can't be ticked. `readonly` on the tracker turns the whole list into a
 * status list – no checkboxes, no auto play. `done-style="plain"` drops the line through done steps; `fit` widens the
 * card ("wide") or lets it fill its container ("fill").
 *
 * `groups` splits the list into collapsible sections, each with its own count; `sequential` unlocks the steps in order
 * and folds a finished group away, unfolding the next (focus moves to its header first, WCAG 2.4.3). A step with an
 * `action` is a row with a button (and a `description`) instead of a checkbox: taking it fires `tc-step-action` and
 * marks the step done, showing its `doneLabel`. `minimizable` and `closable` add Minimize and Close to the header.
 */

/** A step the app drives: "failed" (it went wrong) or "pending" (under way) */
export type ProgressStepState = "failed" | "pending";

export type ProgressStep = {
  id: string;
  label: string;
  done?: boolean;
  /** Small icon on the right, e.g. the app the step belongs to (cloned) */
  icon?: Element;
  /** "failed" or "pending": shown in place of the check and in words; the step doesn't count as done and can't be ticked */
  state?: ProgressStepState;
  /** Can't be ticked or cleared – it stays in the tab order, dimmed and announced as unavailable */
  disabled?: boolean;
  /** Shows its state as text, not as a checkbox */
  readonly?: boolean;
  /** A line under the label – text, or a node (cloned) */
  description?: string | Node;
  /** Button text: the step becomes a row with this button in place of a checkbox; taking it marks the step done */
  action?: string;
  /** Text once the action was taken, e.g. "Enabled" (default "Done") */
  doneLabel?: string;
  /** Shows the action as the dark button – use once for the step that matters most */
  primary?: boolean;
};

/** A collapsible section of steps with its own count */
export type ProgressGroup = { id: string; title: string; steps: ProgressStep[] };

/** How done steps look: a line through them ("strike"), or grayed only ("plain") */
export type ProgressDoneStyle = "strike" | "plain";
/** The card's width: "compact" (up to 360 px), "wide" (up to 560 px) or "fill" (its container's width) */
export type ProgressFit = "compact" | "wide" | "fill";

const STATUS_TEXT = { done: "Done", open: "Not done", failed: "Failed", pending: "In progress" } as const;

export type ProgressDoneChange = { done: string[]; steps: ProgressStep[] };
export type ProgressStepAction = { id: string; step: ProgressStep };
export type ProgressOpenGroupsChange = { openGroups: string[] };
export type ProgressMinimizedChange = { minimized: boolean };

const FOLD_DELAY = 420;
let instances = 0;

const isPlayButton = (target: EventTarget | null) => target instanceof Element && !!target.closest(".ui-progress__play");

/* pause / play: Lucide (ISC, lucide.dev) */
const pauseIcon = html`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<rect x="14" y="4" width="4" height="16" rx="1"></rect><rect x="6" y="4" width="4" height="16" rx="1"></rect>`}</svg>`;
const playIcon = html`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<polygon points="6 3 20 12 6 21 6 3"></polygon>`}</svg>`;

/**
 * A checklist with a progress bar.
 * @tag tc-progress-tracker
 * @fires tc-done-change - A step was ticked or cleared (by a click, an action or auto play); detail `{ done: string[], steps }: ProgressDoneChange` – the ticked ids and every step with its new `done` flag. Cancelable: preventDefault() leaves the ticks as they are (controlled use)
 * @fires tc-step-action - A step's action button was pressed; detail `{ id, step }: ProgressStepAction`. Cancelable: preventDefault() leaves the step open
 * @fires tc-open-groups-change - A group unfolded or folded, also when a finished group folds away on its own; detail `{ openGroups: string[] }: ProgressOpenGroupsChange`. Cancelable
 * @fires tc-minimized-change - Minimize or Expand was pressed; detail `{ minimized: boolean }: ProgressMinimizedChange`. Cancelable
 * @fires tc-close - The Close button was pressed (with `closable`); detail: null
 */
export class TcProgressTracker extends TcElement {
  static override ui = "progress";

  /** The heading, and the progress bar's name */
  @property() accessor heading = "Getting started";
  /** The checklist. Each step's `done` flag is where it starts; when the flags change, the tracker follows them */
  @property({ attribute: false }) accessor steps: ProgressStep[] = [];
  /** Ids of the ticked steps; unset, the tracker keeps its own */
  @property({ attribute: false }) accessor done: string[] | undefined = undefined;
  /** Ids ticked at first when `done` is unset – defaults to the steps marked `done` */
  @property({ attribute: false }) accessor defaultDone: string[] | undefined = undefined;
  /** Ticks the open steps one after another, then starts over */
  @property({ type: Boolean, attribute: "auto-play" }) accessor autoPlay = false;
  /** Pause between two automatic steps, in ms */
  @property({ type: Number }) accessor interval = 2200;
  /** A status list: every step shows its state as text, nothing can be ticked and auto play stays off */
  @property({ type: Boolean, reflect: true }) accessor readonly = false;
  /** How done steps look: "strike" draws a line through them, "plain" only grays them */
  @property({ attribute: "done-style", reflect: true }) accessor doneStyle: ProgressDoneStyle = "strike";
  /** The card's width: "compact" (up to 360 px), "wide" (up to 560 px) or "fill" (no maximum) */
  @property({ reflect: true }) accessor fit: ProgressFit = "compact";
  /** Collapsible sections of steps, each with its own count; when set, they're the checklist in place of `steps` */
  @property({ attribute: false }) accessor groups: ProgressGroup[] | undefined = undefined;
  /** Ids of the unfolded groups; unset, the tracker keeps its own (every group, or with `sequential` the first unfinished one) */
  @property({ attribute: false }) accessor openGroups: string[] | undefined = undefined;
  /** Steps unlock in order – one waits until the steps before it are done – and a finished group folds away */
  @property({ type: Boolean, reflect: true }) accessor sequential = false;
  /** Shows a Minimize / Expand button in the header */
  @property({ type: Boolean }) accessor minimizable = false;
  /** The body is folded away under the header */
  @property({ type: Boolean, reflect: true }) accessor minimized = false;
  /** Shows a Close button in the header (fires tc-close) */
  @property({ type: Boolean }) accessor closable = false;

  /** @internal Own ticks, with the steps' flags they were made on */
  @state() accessor own: { base: string; ids: string[] } | undefined = undefined;
  /** @internal Auto play stopped by an interaction */
  @state() accessor interrupted = false;
  /** @internal Reduced motion: no auto play (read after connecting) */
  @state() accessor still = false;
  /** @internal Open groups the tracker keeps itself, once they were toggled */
  @state() accessor ownOpen: string[] | undefined = undefined;
  /** @internal One persistent status line: which action was taken and the new count */
  @state() accessor status = "";

  private screen = new OnScreenController(this);
  private timer = 0;
  private timerKey = "";
  private foldTimer = 0;
  private readonly uid = `tc-progress${++instances}`;

  constructor() {
    super();
    // A control that goes away (an action turning into its done mark, a group folding) hands focus on, not to <body>
    new FocusRescueController(this, (key) => this.querySelector(`[data-group-head="${key?.split("|")[0]}"]`) ?? this.querySelector(`.ui-${TcProgressTracker.ui}__min`));
    const interrupt = (e: Event) => {
      if (!isPlayButton(e.target)) this.interrupted = true;
    };
    this.addEventListener("pointerdown", interrupt);
    this.addEventListener("keydown", interrupt);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.still = reducedMotion();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
    clearTimeout(this.foldTimer);
    this.timerKey = "";
  }

  /** Every step, the groups' in order when there are groups */
  private get all(): ProgressStep[] {
    return this.groups ? this.groups.flatMap((g) => g.steps) : this.steps;
  }

  /** A step waits for an open step before it that people can tick or act on (sequential) */
  private lockedIds(done: Set<string>) {
    const locked = new Set<string>();
    if (!this.sequential) return locked;
    let waiting = false;
    for (const s of this.all) {
      if (waiting) locked.add(s.id);
      else if (!done.has(s.id) && !this.readonly && !s.readonly && !s.state && !s.disabled) waiting = true;
    }
    return locked;
  }

  private finished(g: ProgressGroup, done: Set<string>) {
    return g.steps.every((s) => !s.state && done.has(s.id));
  }

  private get openIds(): string[] {
    if (this.openGroups) return this.openGroups;
    if (this.ownOpen) return this.ownOpen;
    const groups = this.groups ?? [];
    const done = new Set(this.doneIds);
    if (!this.sequential) return groups.map((g) => g.id);
    const first = groups.find((g) => !this.finished(g, done));
    return first ? [first.id] : [];
  }

  private setOpen(next: string[]) {
    if (!this.emit<ProgressOpenGroupsChange>("tc-open-groups-change", { openGroups: next }, { cancelable: true })) return;
    if (this.openGroups) this.openGroups = next;
    else this.ownOpen = next;
  }

  private setMinimized(next: boolean) {
    if (this.emit<ProgressMinimizedChange>("tc-minimized-change", { minimized: next }, { cancelable: true })) this.minimized = next;
  }

  private get flagged() {
    return this.all.filter((s) => s.done).map((s) => s.id);
  }

  private get doneIds(): string[] {
    if (this.done) return this.done;
    const flagged = this.flagged;
    const key = flagged.join("\u0000");
    if (!this.own) return this.defaultDone ?? flagged;
    return this.own.base === key ? this.own.ids : flagged;
  }

  /** A step a click or auto play may tick (an action step is done by its button) */
  private canTick(step: ProgressStep, locked = this.lockedIds(new Set(this.doneIds))) {
    return !this.readonly && !step.readonly && !step.disabled && !step.state && !step.action && !locked.has(step.id);
  }

  private get tickable() {
    const locked = this.lockedIds(new Set(this.doneIds));
    return this.all.filter((s) => this.canTick(s, locked));
  }

  private get playing() {
    return this.autoPlay && !this.interrupted && !this.still && this.tickable.length > 0;
  }

  private commit(next: Set<string>) {
    const before = new Set(this.doneIds);
    const ids = this.all.filter((s) => next.has(s.id)).map((s) => s.id);
    const steps = this.all.map((s) => ({ ...s, done: next.has(s.id) }));
    if (!this.emit<ProgressDoneChange>("tc-done-change", { done: ids, steps }, { cancelable: true })) return false;
    if (this.done) this.done = ids;
    else this.own = { base: this.flagged.join("\u0000"), ids };
    // Sequential: a group that just finished folds away and the next unfinished one unfolds
    const groups = this.groups ?? [];
    const index = groups.findIndex((g) => !this.finished(g, before) && this.finished(g, next));
    if (this.sequential && index >= 0) {
      clearTimeout(this.foldTimer);
      this.foldTimer = window.setTimeout(() => {
        // The step just ticked is about to go inert: its group's header takes focus first (2.4.3)
        rescueFocus(this.querySelector(`#${this.uid}-panel-${index}`), [this.querySelector(`[data-group-head="${index}"]`)]);
        const following = groups.find((g) => !this.finished(g, next));
        this.setOpen([...this.openIds.filter((id) => id !== groups[index].id && id !== following?.id), ...(following ? [following.id] : [])]);
      }, FOLD_DELAY);
    }
    return true;
  }

  /** A step's action: fires tc-step-action, then marks the step done and says so */
  private act(step: ProgressStep) {
    const done = new Set(this.doneIds);
    if (step.disabled || this.lockedIds(done).has(step.id) || done.has(step.id)) return;
    if (!this.emit<ProgressStepAction>("tc-step-action", { id: step.id, step }, { cancelable: true })) return;
    done.add(step.id);
    this.commit(done);
    this.status = `${step.label}: ${step.doneLabel ?? "Done"}. ${this.all.filter((s) => !s.state && done.has(s.id)).length} of ${this.all.length} done.`;
  }

  private toggle(id: string) {
    const step = this.all.find((s) => s.id === id);
    if (!step || !this.canTick(step)) return;
    const next = new Set(this.doneIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.commit(next);
  }

  /** Tick the next open step; when all are done, start over from the steps' own flags */
  private autoStep = () => {
    this.timerKey = "";
    const done = new Set(this.doneIds);
    const open = this.tickable.find((s) => !done.has(s.id));
    if (open) this.toggle(open.id);
    else this.commit(new Set(this.flagged));
    this.requestUpdate();
  };

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    // Own ticks start from defaultDone, else the flags, remembered with the flags of the first render
    if (!this.hasUpdated && !this.own) this.own = { base: this.flagged.join("\u0000"), ids: this.defaultDone ?? this.flagged };
    // Auto play starts again when it's switched back on
    if (changed.has("autoPlay") && this.autoPlay) this.interrupted = false;
  }

  protected override updated() {
    const done = new Set(this.doneIds);
    const count = this.all.filter((s) => !s.state && done.has(s.id)).length;
    this.toggleAttribute("data-complete", count === this.all.length);
    // The timer restarts whenever what it depends on changes, like the React effect
    const allDone = this.tickable.every((s) => done.has(s.id));
    const run = this.playing && this.screen.onScreen && this.isConnected;
    const key = run ? `${[...done].join("\u0000")}|${allDone}|${this.interval}|${this.all.length}` : "";
    if (key === this.timerKey) return;
    clearTimeout(this.timer);
    this.timerKey = key;
    if (run) this.timer = window.setTimeout(this.autoStep, allDone ? this.interval * 2 : this.interval);
  }

  protected override render() {
    const done = new Set(this.doneIds);
    const total = this.all.length;
    const count = this.all.filter((s) => !s.state && done.has(s.id)).length;
    const progress = total ? count / total : 0;
    const playing = this.playing;
    // The header (.tc-head): on the tray above the card in Standard, the card's first row in Clean
    const head = cardHead({
      icon: svg`<path d="m3 7 2 2 4-4"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>`,
      title: this.heading,
      aside: html`
        <span class="ui-progress__count" aria-hidden="true">${keyed(count, html`<span class="ui-progress__digit">${count}</span>`)}/${total}</span>
        ${this.autoPlay && this.tickable.length
          ? html`<button
              type="button"
              class="ui-progress__play"
              aria-label=${playing ? "Pause auto-play" : "Play auto-play"}
              title=${playing ? "Pause" : "Play"}
              @click=${() => {
                if (playing) this.interrupted = true;
                else {
                  this.interrupted = false;
                  this.still = false;
                }
              }}
            >${playing ? pauseIcon : playIcon}</button>`
          : nothing}${progressHeadButtons("progress", {
          heading: this.heading,
          minimizable: this.minimizable,
          minimized: this.minimized,
          bodyId: `${this.uid}-body`,
          closable: this.closable,
          minimize: () => this.setMinimized(!this.minimized),
          close: () => this.emit("tc-close", null),
        })}
      `,
    });
    const locked = this.lockedIds(done);
    const rows = (steps: ProgressStep[], key: string, offset: number) =>
      steps.map((step, i) => {
        const checked = !step.state && done.has(step.id);
        const status = step.state ?? (checked ? "done" : "open");
        const live = !this.readonly && !step.readonly && !step.state;
        const action = live && !!step.action;
        const control = live && !action;
        // Failed and pending say so on screen; a read-only row says done / not done to screen readers only
        const said = step.state
          ? html`<span class="ui-progress__sr">, </span><span class="ui-progress__state">${STATUS_TEXT[step.state]}</span>`
          : live
            ? nothing
            : html`<span class="ui-progress__sr">, ${STATUS_TEXT[status].toLowerCase()}</span>`;
        return progressRow("progress", step, {
          index: offset + i,
          status,
          control,
          action,
          locked: live && locked.has(step.id),
          said,
          focusKey: action ? `${key}|${step.id}` : key,
          uid: `${this.uid}-${offset + i}`,
          toggle: () => this.toggle(step.id),
          act: () => this.act(step),
        });
      });
    const open = new Set(this.openIds);
    let offset = 0;
    const list = this.groups
      ? html`<div class="ui-progress__groups">${this.groups.map((g, index) => {
          const isOpen = open.has(g.id);
          const r = rows(g.steps, String(index), offset);
          offset += g.steps.length;
          return progressGroup("progress", {
            index,
            title: g.title,
            count: g.steps.filter((s) => !s.state && done.has(s.id)).length,
            total: g.steps.length,
            open: isOpen,
            finished: this.finished(g, done),
            panelId: `${this.uid}-panel-${index}`,
            toggle: () => this.setOpen(isOpen ? [...open].filter((id) => id !== g.id) : [...open, g.id]),
            rows: r,
          });
        })}</div>`
      : html`<ul class="ui-progress__list">${rows(this.steps, "s", 0)}</ul>`;
    const hidden = this.minimizable && this.minimized;
    return html`${head}<div class="ui-progress__body" id=${`${this.uid}-body`} data-hidden=${ifDefined(hidden ? "" : undefined)} .inert=${hidden}>
      <div
        class="ui-progress__bar"
        role="progressbar"
        aria-label=${this.heading}
        aria-valuemin="0"
        aria-valuemax=${total}
        aria-valuenow=${count}
        aria-valuetext=${`${count} of ${total} done`}
      >
        <span class="ui-progress__fill" style=${styleMap({ transform: `scaleX(${progress})` })}>${keyed(count, html`<span class="ui-progress__shine"></span>`)}</span>
      </div>
      ${list}${this.all.some((st) => st.action) ? html`<span class="ui-progress__sr" role="status">${this.status}</span>` : nothing}
    </div>`;
  }

  static override css = progressCss("progress") + progressStepsCss("progress");
}

if (!customElements.get("tc-progress-tracker")) customElements.define("tc-progress-tracker", TcProgressTracker);

declare global {
  interface HTMLElementTagNameMap {
    "tc-progress-tracker": TcProgressTracker;
  }
}
