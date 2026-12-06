import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { assistantSetupCss } from "./internal/assistant-setup-css";
import { lucide } from "./internal/icons";

/*
 * <tc-assistant-setup> – first-run setup for an assistant, before the first message. Three short steps: what the
 * person wants help with (choice cards from `goals`, plus "Something else" with a line of their own), who they are
 * (`roles`; left out when there are none), then a review of what that sets up – a persona, starter templates and
 * tools to turn on – each of which can be switched off before Start.
 *   · the review's contents come from the page: `recommend(answers, { signal })` returns them (a spinner while it
 *     runs, Try again when it fails), or the page answers the cancelable tc-recommend by setting `recommendation`
 *     (prevent it to make the element wait for that); unprevented, `recommendation` is used as it is
 *   · `step` and `answers` are controllable: changes ask first with tc-step-change and tc-answers-change
 *   · Start fires a cancelable tc-complete with the result and runs `onComplete` (a promise shows "Setting up…";
 *     a rejection says so and Start can be pressed again); "Skip for now" fires tc-skip
 *   · choices are radio groups – arrows pick, Enter continues; Continue says what's missing rather than doing nothing
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-assistant-setup .goals=${[{ id: "write", label: "Write grant proposals" }]} .roles=${[…]}></tc-assistant-setup>
 */

/** A goal or a role to pick */
export type SetupChoice = { id: string; label: string; /** A quiet line under the label */ description?: string };
/** A persona, template or tool the review offers */
export type SetupItem = { id: string; label: string; description?: string; /** Starts switched on (default true; for personas, the first is picked) */ on?: boolean };
/** What the answers set up – the page's recommendation */
export type SetupRecommendation = { personas?: SetupItem[]; templates?: SetupItem[]; tools?: SetupItem[] };
/** The answers so far: a goal id (or "other" with `goalText`), and a role id */
export type SetupAnswers = { goal?: string; goalText?: string; role?: string };
/** What Start hands over */
export type SetupResult = { goal: string; goalText?: string; role?: string; persona: string | null; templates: string[]; tools: string[] };
/** Details of the events */
export type SetupStepChange = { step: number };
export type SetupAnswersChange = { answers: SetupAnswers };
export type SetupRecommend = { answers: SetupAnswers };
export type SetupRecommender = (answers: SetupAnswers, options: { signal: AbortSignal }) => Promise<SetupRecommendation>;
export type SetupCompleter = (result: SetupResult, options: { signal: AbortSignal }) => void | Promise<unknown>;

export type AssistantSetupLabels = Record<
  | "heading" | "goalStep" | "roleStep" | "reviewStep" | "goalQuestion" | "roleQuestion" | "reviewQuestion" | "other" | "otherDescription"
  | "otherPlaceholder" | "persona" | "templates" | "tools" | "back" | "next" | "finish" | "finishing" | "skip" | "stepOf" | "pickGoal"
  | "describeGoal" | "pickRole" | "recommending" | "recommendFailed" | "retry" | "completeFailed" | "done" | "templateCount" | "templatesCount" | "toolCount" | "toolsCount" | "nothing" | "progress",
  string
>;
export const defaultAssistantSetupLabels: AssistantSetupLabels = {
  heading: "Set up your assistant",
  goalStep: "Goal",
  roleStep: "Role",
  reviewStep: "Review",
  goalQuestion: "What do you want help with?",
  roleQuestion: "What best describes you?",
  reviewQuestion: "Here's what we'll set up",
  other: "Something else",
  otherDescription: "Say it in your own words",
  otherPlaceholder: "Describe it in a few words",
  persona: "Persona",
  templates: "Starter templates",
  tools: "Tools to turn on",
  back: "Back",
  next: "Continue",
  finish: "Start",
  finishing: "Setting up…",
  skip: "Skip for now",
  stepOf: "Step {n} of {total}",
  pickGoal: "Pick what you want help with to continue.",
  describeGoal: "Say what you want help with to continue.",
  pickRole: "Pick the one that fits best to continue.",
  recommending: "Putting your setup together…",
  recommendFailed: "Couldn't put a setup together.",
  retry: "Try again",
  completeFailed: "Couldn't finish setting up. Nothing was saved – try again.",
  done: "Your assistant is ready",
  templateCount: "{n} template",
  templatesCount: "{n} templates",
  toolCount: "{n} tool",
  toolsCount: "{n} tools",
  nothing: "Nothing to turn on.",
  progress: "Setup progress",
};

type StepKind = "goal" | "role" | "review";
const OTHER = "other";
const fill = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
const sameAnswers = (a: SetupAnswers, b: SetupAnswers) => a.goal === b.goal && (a.goalText ?? "") === (b.goalText ?? "") && a.role === b.role;

// Lucide (ISC): sparkles, check, arrow-left
const setupIcon = svg`<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"></path><path d="M20 3v4M22 5h-4"></path>`;
const check = (size = 12) => lucide(size, svg`<path d="M20 6 9 17l-5-5"></path>`);
const backIcon = () => lucide(14, svg`<path d="m12 19-7-7 7-7M19 12H5"></path>`);

let instances = 0;

/**
 * First-run setup for an assistant: a goal, a role, then a review of the persona, templates and tools it sets up.
 * @tag tc-assistant-setup
 * @fires tc-step-change - Another step opens ({ step }: SetupStepChange); cancelable – prevented, `step` stays
 * @fires tc-answers-change - A goal, its own words or a role was picked ({ answers }: SetupAnswersChange); cancelable – prevented, `answers` stay
 * @fires tc-recommend - The review opened with new answers ({ answers }: SetupRecommend); cancelable – prevented, the review waits for `recommendation`
 * @fires tc-complete - Start was pressed (detail: SetupResult); cancelable – prevented, `onComplete` doesn't run and the setup stays open
 * @fires tc-skip - "Skip for now" was pressed (detail: null)
 */
export class TcAssistantSetup extends TcElement {
  static override ui = "asu";

  /** The heading */
  @property() accessor heading = defaultAssistantSetupLabels.heading;
  /** A quiet line under the heading */
  @property() accessor description = "";
  /** The goals to pick from; "Something else" is added after them */
  @property({ attribute: false }) accessor goals: SetupChoice[] = [];
  /** The roles to pick from; none leaves the role step out */
  @property({ attribute: false }) accessor roles: SetupChoice[] = [];
  /** The open step, from 0 */
  @property({ type: Number }) accessor step = 0;
  /** The answers so far */
  @property({ attribute: false }) accessor answers: SetupAnswers = {};
  /** What the answers set up – the page's recommendation, used when `recommend` isn't set */
  @property({ attribute: false }) accessor recommendation: SetupRecommendation | null = null;
  /** Returns the recommendation for the answers; the review shows a spinner while it runs and Try again if it fails */
  @property({ attribute: false }) accessor recommend: SetupRecommender | undefined = undefined;
  /** Runs on Start with the result; a promise shows "Setting up…" until it settles, a rejection an error Start can retry */
  @property({ attribute: false }) accessor onComplete: SetupCompleter | undefined = undefined;
  /** Hides "Skip for now" */
  @property({ type: Boolean, attribute: "no-skip" }) accessor noSkip = false;
  /** Any of the words, merged over the defaults */
  @property({ attribute: false }) accessor labels: Partial<AssistantSetupLabels> = {};

  @state() private accessor missing = "";
  @state() private accessor fetched: SetupRecommendation | null = null;
  @state() private accessor recState: "idle" | "pending" | "failed" | "waiting" = "idle";
  @state() private accessor persona: string | null = null;
  @state() private accessor off = new Set<string>();
  @state() private accessor busy = false;
  @state() private accessor failed = false;
  @state() private accessor done: SetupResult | null = null;
  @state() private accessor announce = "";

  private readonly uid = `tc-asu-${++instances}`;
  private recFor: SetupAnswers | null = null;
  private fetching?: AbortController;
  private completing?: AbortController;
  private moved = false;

  private get l(): AssistantSetupLabels {
    return { ...defaultAssistantSetupLabels, ...this.labels };
  }

  private get kinds(): StepKind[] {
    return this.roles.length ? ["goal", "role", "review"] : ["goal", "review"];
  }

  private get index() {
    return Math.max(0, Math.min(this.kinds.length - 1, Math.floor(this.step) || 0));
  }

  /** The recommendation on show: the one `recommend` returned, else the page's */
  private get shown(): SetupRecommendation | null {
    return this.recommend ? this.fetched : this.recommendation;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.fetching?.abort();
    this.completing?.abort();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    // The page answered tc-recommend: the review stops waiting and its switches start from the new one
    if (changed.has("recommendation") && !this.recommend) {
      if (this.recState === "waiting") this.recState = "idle";
      this.resetChoices(this.recommendation);
    }
  }

  protected override updated(changed: PropertyValues<this>) {
    if ((changed.has("step") || changed.has("roles") || changed.has("answers")) && this.kinds[this.index] === "review" && !this.done) this.openReview();
    if (this.moved) {
      this.moved = false;
      this.querySelector<HTMLElement>(".ui-asu__q")?.focus();
    }
  }

  private resetChoices(rec: SetupRecommendation | null) {
    const personas = rec?.personas ?? [];
    this.persona = (personas.find((p) => p.on) ?? personas[0])?.id ?? null;
    this.off = new Set([...(rec?.templates ?? []), ...(rec?.tools ?? [])].filter((i) => i.on === false).map((i) => i.id));
  }

  /** On the review with answers it hasn't recommended for yet: ask the page, or run `recommend` */
  private openReview(force = false) {
    const answers = { ...this.answers };
    if (!force && this.recFor && sameAnswers(this.recFor, answers)) return;
    this.recFor = answers;
    if (this.recommend) {
      this.fetching?.abort();
      const abort = (this.fetching = new AbortController());
      this.recState = "pending";
      this.announce = this.l.recommending;
      this.recommend(answers, { signal: abort.signal }).then(
        (rec) => {
          if (abort.signal.aborted) return;
          this.fetched = rec;
          this.resetChoices(rec);
          this.recState = "idle";
          this.announce = "";
        },
        () => {
          if (abort.signal.aborted) return;
          this.recState = "failed";
          this.announce = this.l.recommendFailed;
        },
      );
    } else if (!this.emit<SetupRecommend>("tc-recommend", { answers }, { cancelable: true })) this.recState = "waiting";
  }

  private goTo(next: number) {
    if (this.busy || next === this.index || next < 0 || next >= this.kinds.length) return;
    this.missing = "";
    this.failed = false;
    if (!this.emit<SetupStepChange>("tc-step-change", { step: next }, { cancelable: true })) return;
    this.step = next;
    this.moved = true;
  }

  private setAnswers(patch: SetupAnswers) {
    const answers = { ...this.answers, ...patch };
    if (patch.goal && patch.goal !== OTHER) delete answers.goalText;
    if (!this.emit<SetupAnswersChange>("tc-answers-change", { answers }, { cancelable: true })) return;
    this.answers = answers;
    this.missing = "";
  }

  /** Continue: says what's missing, else opens the next step */
  private next() {
    const l = this.l;
    const kind = this.kinds[this.index];
    const a = this.answers;
    const missing =
      kind === "goal"
        ? !a.goal ? l.pickGoal : a.goal === OTHER && !a.goalText?.trim() ? l.describeGoal : ""
        : kind === "role" && !a.role ? l.pickRole : "";
    if (missing) {
      this.missing = missing;
      void this.updateComplete.then(() => this.querySelector<HTMLElement>(a.goal === OTHER && kind === "goal" ? ".ui-asu__other" : '.ui-asu__choices [tabindex="0"]')?.focus());
      return;
    }
    if (kind === "review") void this.finish();
    else this.goTo(this.index + 1);
  }

  private result(): SetupResult {
    const rec = this.shown;
    const on = (items: SetupItem[] | undefined) => (items ?? []).filter((i) => !this.off.has(i.id)).map((i) => i.id);
    const a = this.answers;
    return {
      goal: a.goal ?? "",
      ...(a.goal === OTHER && a.goalText ? { goalText: a.goalText.trim() } : {}),
      ...(a.role ? { role: a.role } : {}),
      persona: this.persona,
      templates: on(rec?.templates),
      tools: on(rec?.tools),
    };
  }

  private async finish() {
    if (this.busy || this.recState !== "idle") return;
    const result = this.result();
    if (!this.emit<SetupResult>("tc-complete", result, { cancelable: true })) return;
    this.failed = false;
    const abort = (this.completing = new AbortController());
    let run: void | Promise<unknown>;
    try {
      run = this.onComplete?.(result, { signal: abort.signal });
      if (run && typeof (run as Promise<unknown>).then === "function") {
        this.busy = true;
        this.announce = this.l.finishing;
        await run;
      }
    } catch {
      if (abort.signal.aborted) return;
      this.busy = false;
      this.failed = true;
      this.announce = this.l.completeFailed;
      return;
    }
    if (abort.signal.aborted) return;
    this.busy = false;
    this.done = result;
    this.announce = this.l.done;
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".ui-asu__done-title")?.focus());
  }

  /** A radio group of cards: arrows move and pick, Enter continues */
  private choices(name: string, options: SetupChoice[], picked: string | undefined, pick: (id: string) => void, labelledby: string) {
    const ids = options.map((o) => o.id);
    const focusId = picked && ids.includes(picked) ? picked : ids[0];
    const onKey = (e: KeyboardEvent) => {
      const at = ids.indexOf((e.target as HTMLElement).dataset.id ?? "");
      if (at < 0) return;
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        if (picked !== ids[at]) pick(ids[at]);
        this.next();
        return;
      }
      const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const id = ids[(to + ids.length) % ids.length];
      pick(id);
      void this.updateComplete.then(() => this.querySelector<HTMLElement>(`.ui-asu__choices[data-name="${name}"] [data-id="${CSS.escape(id)}"]`)?.focus());
    };
    return html`<div class="ui-asu__choices" data-name=${name} role="radiogroup" aria-labelledby=${labelledby} aria-describedby=${this.missing ? `${this.uid}-missing` : nothing} @keydown=${onKey}>
      ${options.map(
        (o) => html`<button type="button" class="ui-asu__choice" role="radio" data-id=${o.id} aria-checked=${o.id === picked ? "true" : "false"} tabindex=${o.id === focusId ? 0 : -1} @click=${() => pick(o.id)}>
          <span class="ui-asu__mark" aria-hidden="true">${o.id === picked ? check(10) : nothing}</span>
          <span class="ui-asu__choice-text"><span class="ui-asu__choice-label">${o.label}</span>${o.description ? html`<span class="ui-asu__choice-desc">${o.description}</span>` : nothing}</span>
        </button>`,
      )}
    </div>`;
  }

  private renderGoal(qid: string) {
    const l = this.l;
    const options = [...this.goals, { id: OTHER, label: l.other, description: l.otherDescription }];
    return html`${this.choices("goal", options, this.answers.goal, (goal) => this.setAnswers({ goal }), qid)}
      ${this.answers.goal === OTHER
        ? html`<label class="tc-sr-only" for=${`${this.uid}-other`}>${l.other}</label>
            <input
              id=${`${this.uid}-other`}
              class="ui-asu__other"
              type="text"
              placeholder=${l.otherPlaceholder}
              .value=${live(this.answers.goalText ?? "")}
              aria-invalid=${this.missing === l.describeGoal ? "true" : "false"}
              aria-describedby=${this.missing ? `${this.uid}-missing` : nothing}
              @input=${(e: Event) => this.setAnswers({ goalText: (e.target as HTMLInputElement).value })}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter" && !e.isComposing) {
                  e.preventDefault();
                  this.next();
                }
              }}
            />`
        : nothing}`;
  }

  private renderItems(kind: "templates" | "tools", items: SetupItem[]) {
    const id = `${this.uid}-${kind}`;
    return html`<fieldset class="ui-asu__group">
      <legend class="ui-asu__legend" id=${id}>${this.l[kind]}</legend>
      ${items.length
        ? html`<ul class="ui-asu__items">
            ${items.map(
              (item) => html`<li>
                <label class="ui-asu__item">
                  <input
                    type="checkbox"
                    .checked=${live(!this.off.has(item.id))}
                    ?disabled=${this.busy}
                    @change=${(e: Event) => {
                      const next = new Set(this.off);
                      if ((e.target as HTMLInputElement).checked) next.delete(item.id);
                      else next.add(item.id);
                      this.off = next;
                    }}
                  />
                  <span class="ui-asu__choice-text"><span class="ui-asu__choice-label">${item.label}</span>${item.description ? html`<span class="ui-asu__choice-desc">${item.description}</span>` : nothing}</span>
                </label>
              </li>`,
            )}
          </ul>`
        : html`<p class="ui-asu__nothing">${this.l.nothing}</p>`}
    </fieldset>`;
  }

  private renderReview() {
    const l = this.l;
    if (this.recState === "pending" || this.recState === "waiting")
      return html`<div class="ui-asu__pending" aria-busy="true">
        <p class="ui-asu__pending-text">${l.recommending}</p>
        <span class="ui-asu__bone"></span><span class="ui-asu__bone" data-short></span><span class="ui-asu__bone"></span>
      </div>`;
    if (this.recState === "failed")
      return html`<div class="ui-asu__failed">
        <p>${l.recommendFailed}</p>
        <button type="button" class="ui-asu__btn" @click=${() => this.openReview(true)}>${l.retry}</button>
      </div>`;
    const rec = this.shown ?? {};
    const personas = rec.personas ?? [];
    const pid = `${this.uid}-persona`;
    return html`<div class="ui-asu__review">
      ${personas.length
        ? html`<div class="ui-asu__group">
            <p class="ui-asu__legend" id=${pid}>${l.persona}</p>
            ${personas.length > 1
              ? this.choices("persona", personas, this.persona ?? undefined, (p) => (this.persona = p), pid)
              : html`<p class="ui-asu__persona"><span class="ui-asu__choice-label">${personas[0].label}</span>${personas[0].description ? html`<span class="ui-asu__choice-desc">${personas[0].description}</span>` : nothing}</p>`}
          </div>`
        : nothing}
      ${this.renderItems("templates", rec.templates ?? [])} ${this.renderItems("tools", rec.tools ?? [])}
    </div>`;
  }

  private renderDone(done: SetupResult) {
    const l = this.l;
    const persona = (this.shown?.personas ?? []).find((p) => p.id === done.persona);
    return html`<div class="ui-asu__done">
      <span class="ui-asu__done-mark" aria-hidden="true">${check(14)}</span>
      <div>
        <h4 class="ui-asu__done-title" tabindex="-1">${l.done}</h4>
        <p class="ui-asu__choice-desc">${[
          persona?.label,
          fill(done.templates.length === 1 ? l.templateCount : l.templatesCount, { n: done.templates.length }),
          fill(done.tools.length === 1 ? l.toolCount : l.toolsCount, { n: done.tools.length }),
        ].filter(Boolean).join(" · ")}</p>
      </div>
    </div>`;
  }

  protected override render() {
    const l = this.l;
    const kinds = this.kinds;
    const at = this.index;
    const kind = kinds[at];
    const qid = `${this.uid}-q`;
    const last = at === kinds.length - 1;
    const stepNames = { goal: l.goalStep, role: l.roleStep, review: l.reviewStep };
    const question = { goal: l.goalQuestion, role: l.roleQuestion, review: l.reviewQuestion }[kind];
    return html`
      <span class="tc-sr-only" role="status">${this.announce}</span>
      ${cardHead({ icon: setupIcon, title: this.heading, subtitle: this.description || undefined, id: `${this.uid}-title` })}
      <div class="ui-asu__card">
        ${this.done
          ? this.renderDone(this.done)
          : html`<ol class="ui-asu__steps" aria-label=${l.progress}>
                ${kinds.map(
                  (k, i) => html`<li class="ui-asu__step" data-state=${i < at ? "done" : i === at ? "current" : "next"} aria-current=${ifDefined(i === at ? "step" : undefined)}>
                    <span class="ui-asu__dot" aria-hidden="true">${i < at ? check(10) : i + 1}</span><span class="ui-asu__step-name">${stepNames[k]}</span>
                  </li>`,
                )}
              </ol>
              <div class="ui-asu__body" data-step=${kind}>
                <h4 class="ui-asu__q" id=${qid} tabindex="-1">${question}</h4>
                ${kind === "goal" ? this.renderGoal(qid) : kind === "role" ? this.choices("role", this.roles, this.answers.role, (role) => this.setAnswers({ role }), qid) : this.renderReview()}
                ${this.missing ? html`<p class="ui-asu__msg" id=${`${this.uid}-missing`}>${this.missing}</p>` : nothing}
                ${this.failed ? html`<p class="ui-asu__msg">${l.completeFailed}</p>` : nothing}
              </div>
              <div class="ui-asu__foot">
                ${this.noSkip ? nothing : html`<button type="button" class="ui-asu__btn ui-asu__btn--ghost" ?disabled=${this.busy} @click=${() => this.emit("tc-skip", null)}>${l.skip}</button>`}
                <span class="ui-asu__count">${fill(l.stepOf, { n: at + 1, total: kinds.length })}</span>
                ${at > 0 ? html`<button type="button" class="ui-asu__btn" ?disabled=${this.busy} @click=${() => this.goTo(at - 1)}>${backIcon()}${l.back}</button>` : nothing}
                <button type="button" class="ui-asu__btn ui-asu__btn--primary" ?disabled=${last && this.recState !== "idle"} aria-busy=${ifDefined(this.busy ? "true" : undefined)} @click=${() => this.next()}>
                  ${last ? (this.busy ? l.finishing : l.finish) : l.next}
                </button>
              </div>`}
      </div>
    `;
  }

  static override css = assistantSetupCss;
}

if (!customElements.get("tc-assistant-setup")) customElements.define("tc-assistant-setup", TcAssistantSetup);

declare global {
  interface HTMLElementTagNameMap {
    "tc-assistant-setup": TcAssistantSetup;
  }
}
