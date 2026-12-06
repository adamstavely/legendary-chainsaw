import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { HotkeyController } from "./internal/controllers";
import { lucideLight as lucide } from "./internal/icons";
import { isMac } from "./internal/util";
import { changeCount, wordDiff } from "./internal/word-diff";

/*
 * <tc-prompt-enhancer> – turns a rough prompt into a better one without losing the draft. The draft sits in a field;
 * Enhance (or ⌘E / Ctrl E while focus is inside) asks for a rewrite, which comes back as a suggestion shown against
 * the draft – removed words struck through, new words underlined – with a short list of why ("Added the audience",
 * "Asked for a format"). Use this replaces the draft and offers Undo; Edit puts the suggestion in the field to change
 * it; Keep mine (or Esc) drops it.
 *   · the page writes the suggestion: either set `enhancer`, an async function the element calls with the draft and
 *     an AbortSignal (it shows Enhancing… with Stop, and an error with Try again if it rejects), or answer the
 *     cancelable tc-enhance yourself – prevent it, set `pending` while you work, then `suggestion` and `reasons`
 *   · every change to the draft fires a cancelable tc-value-change ({ value, reason }); Use this also fires tc-use
 *     ({ text }) so a page can hand the prompt to its composer
 * Standard: the header on a gray tray above a white card. Clean: one white card, the header its first row.
 *
 *   <tc-prompt-enhancer value="summarise the grant apps" .enhancer=${(draft, signal) => api.enhance(draft, { signal })}>
 *   </tc-prompt-enhancer>
 */

/** What an enhancer returns: the rewritten prompt, alone or with the reasons for the changes */
export type EnhancerSuggestion = string | { suggestion: string; reasons?: string[] };
/** Writes a better prompt from the draft; reject to show the error. Stop (or a new draft) aborts `signal` */
export type EnhancerFn = (draft: string, signal: AbortSignal) => Promise<EnhancerSuggestion>;

/** Details of the events */
export type EnhancerValueChange = { value: string; reason: "input" | "use" | "edit" | "undo" };
export type EnhancerRequest = { value: string };
export type EnhancerUse = { text: string };
export type EnhancerDismiss = { suggestion: string };

export type PromptEnhancerLabels = {
  draft: string;
  placeholder: string;
  enhance: string;
  enhancing: string;
  stop: string;
  suggested: string;
  change: string;
  changes: string;
  noChanges: string;
  why: string;
  use: string;
  edit: string;
  keep: string;
  used: string;
  undo: string;
  undone: string;
  ready: string;
  failed: string;
  retry: string;
};
export const defaultPromptEnhancerLabels: PromptEnhancerLabels = {
  draft: "Your prompt",
  placeholder: "Describe what you want…",
  enhance: "Enhance",
  enhancing: "Enhancing…",
  stop: "Stop",
  suggested: "Suggested",
  change: "change",
  changes: "changes",
  noChanges: "No changes – your prompt already reads well.",
  why: "What changed",
  use: "Use this",
  edit: "Edit",
  keep: "Keep mine",
  used: "Using the suggestion",
  undo: "Undo",
  undone: "Back to your draft",
  ready: "Suggestion ready",
  failed: "Couldn't improve the prompt.",
  retry: "Try again",
};

let uidCount = 0;

/* wand-sparkles, sparkles, check, square, undo-2: Lucide (ISC, lucide.dev) */
const wandIcon = svg`<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"></path><path d="m14 7 3 3"></path><path d="M5 6v4"></path><path d="M19 14v4"></path><path d="M10 2v2"></path><path d="M7 8H3"></path><path d="M21 16h-4"></path><path d="M11 3H9"></path>`;
const sparkIcon = () =>
  lucide(15, svg`<path d="M9.94 14.5A2 2 0 0 0 8.5 13.06L2.37 11.48a.5.5 0 0 1 0-.96L8.5 8.94A2 2 0 0 0 9.94 7.5l1.58-6.13a.5.5 0 0 1 .96 0L14.06 7.5A2 2 0 0 0 15.5 8.94l6.13 1.58a.5.5 0 0 1 0 .96L15.5 13.06a2 2 0 0 0-1.44 1.44l-1.58 6.13a.5.5 0 0 1-.96 0z"></path>`);
const checkIcon = () => lucide(14, svg`<path d="M20 6 9 17l-5-5"></path>`);
const stopIcon = () => lucide(13, svg`<rect width="14" height="14" x="5" y="5" rx="2"></rect>`);
const undoIcon = () => lucide(14, svg`<path d="M9 14 4 9l5-5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>`);
const spinner = () => html`<svg class="ui-pen__spin" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" stroke-dasharray="40 60" stroke-linecap="round"></circle></svg>`;

/**
 * A rough prompt made better: Enhance shows a rewrite against the draft, with reasons, and Use this / Edit / Keep mine.
 * @tag tc-prompt-enhancer
 * @fires tc-value-change - The draft changed – typing, Use this, Edit or Undo ({ value, reason }: EnhancerValueChange); cancelable – prevented, `value` stays as it was
 * @fires tc-enhance - Enhance was asked for ({ value }: EnhancerRequest); cancelable – prevented, the page writes `suggestion` itself (set `pending` meanwhile)
 * @fires tc-use - The suggestion was taken with Use this ({ text }: EnhancerUse) – hand it to your composer
 * @fires tc-dismiss - Keep mine dropped the suggestion ({ suggestion }: EnhancerDismiss); cancelable – prevented, the suggestion stays
 */
export class TcPromptEnhancer extends TcElement {
  static override ui = "pen";

  /** The heading */
  @property() accessor heading = "Prompt";
  /** One line under the heading */
  @property() accessor description: string | undefined = undefined;
  /** The draft. Changed by the user unless tc-value-change is prevented */
  @property() accessor value = "";
  /** The rewritten prompt to offer; cleared by Use this, Edit and Keep mine */
  @property() accessor suggestion: string | undefined = undefined;
  /** Why the suggestion reads better, one short line each */
  @property({ attribute: false }) accessor reasons: string[] = [];
  /** Writes the suggestion: called with the draft and an AbortSignal; without it, answer tc-enhance yourself */
  @property({ attribute: false }) accessor enhancer: EnhancerFn | undefined = undefined;
  /** Shows Enhancing… – set it while your own tc-enhance handler works */
  @property({ type: Boolean, reflect: true }) accessor pending = false;
  /** An error to show under the field, with Try again; set "" to clear it */
  @property() accessor error = "";
  /** Turns the field and the buttons off */
  @property({ type: Boolean, reflect: true }) accessor disabled = false;
  /** The shortcut for Enhance while focus is inside, e.g. "mod+e" (⌘E on a Mac, Ctrl E elsewhere); false turns it off */
  @property({ attribute: false }) accessor hotkey: string | false = "mod+e";
  /** Rows the field shows before it scrolls */
  @property({ type: Number }) accessor rows = 3;
  /** The form field name; a hidden input holds the draft */
  @property() accessor name: string | undefined = undefined;
  /** Words to use instead of the defaults */
  @property({ attribute: false }) accessor labels: Partial<PromptEnhancerLabels> = {};

  @state() private accessor previous: string | undefined = undefined;
  @state() private accessor running = false;
  @state() private accessor announce = "";

  private uid = `tc-pen-${++uidCount}`;
  private abort: AbortController | undefined;
  private mac = false;
  private keys = new HotkeyController(
    this,
    () => this.isConnected && !this.disabled && this.hotkey,
    () => {
      // Only while focus is inside: the key belongs to whatever the person is working in
      if (!this.contains(document.activeElement)) return false;
      void this.enhance();
    },
  );

  private get l(): PromptEnhancerLabels {
    return { ...defaultPromptEnhancerLabels, ...this.labels };
  }
  private get busy() {
    return this.pending || this.running;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.mac = isMac();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.abort?.abort();
    this.abort = undefined;
    this.running = false;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("suggestion") && this.suggestion !== undefined && changed.get("suggestion") !== this.suggestion) {
      // A suggestion from the page ends its own pending state
      this.pending = false;
      this.error = "";
      const n = changeCount(wordDiff(this.value, this.suggestion));
      this.announce = `${this.l.ready}: ${n} ${n === 1 ? this.l.change : this.l.changes}`;
    }
  }

  /* ---------- Actions ---------- */

  /** Asks for a suggestion for the draft – what Enhance does */
  async enhance() {
    if (this.disabled || !this.value.trim()) return;
    if (this.running) {
      this.stop();
      return;
    }
    if (this.pending) return;
    const draft = this.value;
    if (!this.emit<EnhancerRequest>("tc-enhance", { value: draft }, { cancelable: true })) return;
    const run = this.enhancer;
    if (!run) return;
    const ac = new AbortController();
    this.abort = ac;
    this.running = true;
    this.error = "";
    this.announce = this.l.enhancing;
    try {
      const r = await run(draft, ac.signal);
      if (ac.signal.aborted || !this.isConnected) return;
      this.reasons = typeof r === "string" ? [] : (r.reasons ?? []);
      this.suggestion = typeof r === "string" ? r : r.suggestion;
    } catch {
      if (ac.signal.aborted || !this.isConnected) return;
      this.error = this.l.failed;
      this.announce = this.l.failed;
    } finally {
      if (this.abort === ac) {
        this.abort = undefined;
        this.running = false;
      }
    }
  }

  /** Stops a suggestion the enhancer is still writing */
  stop() {
    this.abort?.abort();
    this.abort = undefined;
    this.running = false;
    this.announce = "";
  }

  private setValue(value: string, reason: EnhancerValueChange["reason"]) {
    if (!this.emit<EnhancerValueChange>("tc-value-change", { value, reason }, { cancelable: true })) {
      this.requestUpdate();
      return false;
    }
    this.value = value;
    return true;
  }

  private use() {
    const text = this.suggestion;
    if (text === undefined) return;
    const before = this.value;
    this.setValue(text, "use");
    this.previous = before;
    this.clearSuggestion();
    this.emit<EnhancerUse>("tc-use", { text });
    this.announce = this.l.used;
    this.focusField();
  }

  private edit() {
    const text = this.suggestion;
    if (text === undefined) return;
    const before = this.value;
    this.setValue(text, "edit");
    this.previous = before;
    this.clearSuggestion();
    this.focusField(true);
  }

  private keep() {
    const suggestion = this.suggestion;
    if (suggestion === undefined) return;
    if (!this.emit<EnhancerDismiss>("tc-dismiss", { suggestion }, { cancelable: true })) return;
    this.clearSuggestion();
    void this.updateComplete.then(() => this.querySelector<HTMLElement>(".ui-pen__enhance")?.focus());
  }

  private undo() {
    const back = this.previous;
    if (back === undefined) return;
    this.setValue(back, "undo");
    this.previous = undefined;
    this.announce = this.l.undone;
    this.focusField();
  }

  private clearSuggestion() {
    this.suggestion = undefined;
    this.reasons = [];
  }

  private focusField(toEnd = false) {
    void this.updateComplete.then(() => {
      const f = this.querySelector<HTMLTextAreaElement>(".ui-pen__draft");
      f?.focus();
      if (toEnd && f) f.setSelectionRange(f.value.length, f.value.length);
    });
  }

  private onInput(e: Event) {
    const value = (e.target as HTMLTextAreaElement).value;
    if (this.setValue(value, "input")) this.previous = undefined;
    if (this.running) this.stop();
  }

  private onKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && !e.isComposing && this.suggestion !== undefined) {
      e.preventDefault();
      this.keep();
    }
  }

  /* ---------- Rendering ---------- */

  private renderKeys() {
    const hk = this.hotkey;
    if (!hk || this.disabled || !this.keys.owns) return nothing;
    const parts = hk.split("+").map((p) => (p.toLowerCase() === "mod" ? (this.mac ? "⌘" : "Ctrl") : p.length === 1 ? p.toUpperCase() : p));
    return html`<span class="ui-pen__keys" aria-hidden="true">${parts.map((k) => html`<kbd>${k}</kbd>`)}</span>`;
  }

  private renderSuggestion(text: string) {
    const l = this.l;
    const runs = wordDiff(this.value, text);
    const n = changeCount(runs);
    return html`<section class="ui-pen__suggestion" aria-labelledby=${`${this.uid}-sug`}>
      <p class="ui-pen__label" id=${`${this.uid}-sug`}>
        ${sparkIcon()}<span>${l.suggested}</span><span class="ui-pen__count">${n ? `${n} ${n === 1 ? l.change : l.changes}` : l.noChanges}</span>
      </p>
      <p class="ui-pen__diff" aria-hidden="true">${runs.map((r) =>
        r.kind === "same" ? r.text : r.kind === "removed" ? html`<del class="ui-pen__del">${r.text}</del>` : html`<ins class="ui-pen__ins">${r.text}</ins>`,
      )}</p>
      <p class="tc-sr-only">${text}</p>
      ${this.reasons.length
        ? html`<div class="ui-pen__why"><p class="ui-pen__why-label" id=${`${this.uid}-why`}>${l.why}</p>
            <ul class="ui-pen__reasons" aria-labelledby=${`${this.uid}-why`}>${this.reasons.map((r) => html`<li>${checkIcon()}<span>${r}</span></li>`)}</ul></div>`
        : nothing}
      <div class="ui-pen__actions">
        <button type="button" class="ui-pen__btn" ?disabled=${this.disabled} @click=${() => this.keep()}>${l.keep}</button>
        <button type="button" class="ui-pen__btn" ?disabled=${this.disabled} @click=${() => this.edit()}>${l.edit}</button>
        <button type="button" class="ui-pen__btn ui-pen__btn--primary ui-pen__use" ?disabled=${this.disabled} @click=${() => this.use()}>${checkIcon()}${l.use}</button>
      </div>
    </section>`;
  }

  protected override render() {
    const l = this.l;
    const busy = this.busy;
    const empty = !this.value.trim();
    const errorId = `${this.uid}-err`;
    return html`
      <span class="tc-sr-only" role="status">${this.announce}</span>
      ${cardHead({ icon: wandIcon, title: this.heading, subtitle: this.description, id: `${this.uid}-title`, aside: this.renderKeys() })}
      <div class="ui-pen__card" @keydown=${(e: KeyboardEvent) => this.onKeydown(e)}>
        <div class="ui-pen__field" aria-busy=${busy ? "true" : "false"}>
          <label class="tc-sr-only" for=${`${this.uid}-draft`}>${l.draft}</label>
          <textarea
            id=${`${this.uid}-draft`}
            class="ui-pen__draft"
            rows=${this.rows}
            placeholder=${l.placeholder}
            ?disabled=${this.disabled}
            aria-describedby=${ifDefined(this.error ? errorId : undefined)}
            .value=${live(this.value)}
            @input=${(e: Event) => this.onInput(e)}
          ></textarea>
          ${this.name ? html`<input type="hidden" name=${this.name} .value=${this.value} />` : nothing}
        </div>
        <div class="ui-pen__bar">
          ${this.previous !== undefined
            ? html`<span class="ui-pen__used">${checkIcon()}<span>${l.used}</span>
                <button type="button" class="ui-pen__link ui-pen__undo" ?disabled=${this.disabled} @click=${() => this.undo()}>${undoIcon()}${l.undo}</button></span>`
            : nothing}
          <button
            type="button"
            class="ui-pen__btn ui-pen__enhance"
            ?disabled=${this.disabled || (empty && !busy) || (this.pending && !this.running)}
            data-busy=${ifDefined(busy ? "" : undefined)}
            @click=${() => void this.enhance()}
          >
            ${this.running ? html`${spinner()}<span>${l.enhancing}</span><span class="ui-pen__stop">${stopIcon()}${l.stop}</span>` : busy ? html`${spinner()}${l.enhancing}` : html`${sparkIcon()}${l.enhance}`}
          </button>
        </div>
        ${this.error
          ? html`<p class="ui-pen__error" id=${errorId}><span>${this.error}</span>
              <button type="button" class="ui-pen__link" ?disabled=${this.disabled || empty} @click=${() => void this.enhance()}>${l.retry}</button></p>`
          : nothing}
        ${this.suggestion !== undefined ? this.renderSuggestion(this.suggestion) : nothing}
      </div>
    `;
  }

  static override css = /* css */ `
:where([data-look="standard"], [data-look="clean"], [data-look="standard"] *, [data-look="clean"] *)[data-ui="pen"] {
  --tc-pen-spin: var(--tc-duration-reveal-slow);
  --tc-pen-del-bg: light-dark(rgba(220, 38, 38, 0.1), rgba(248, 113, 113, 0.16));
  --tc-pen-ins-bg: light-dark(rgba(22, 163, 74, 0.12), rgba(74, 222, 128, 0.16));
  position: relative;
  box-sizing: border-box;
  display: block;
  width: 100%;
  container-type: inline-size;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
:where([data-look="standard"], [data-look="standard"] *)[data-ui="pen"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *).ui-pen__card { border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="pen"] { border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-pen__card { border-top: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="pen"] *, [data-ui="pen"] *::before, [data-ui="pen"] *::after { box-sizing: border-box; }
:where([data-ui="pen"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="pen"]) :is(p, ul) { margin: 0; padding: 0; }
[data-ui="pen"] :is(button, textarea):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="pen"] svg { display: block; flex: none; }
.ui-pen__card { display: grid; gap: var(--tc-space-2-5); padding: var(--tc-space-3); }
.ui-pen__keys { display: inline-flex; gap: var(--tc-space-0-5); }
.ui-pen__keys kbd { display: inline-flex; align-items: center; justify-content: center; min-width: var(--tc-kbd-h); height: var(--tc-kbd-h); padding: 0 var(--tc-kbd-px); border-radius: var(--tc-kbd-radius); background: var(--tc-kbd-bg); box-shadow: var(--tc-kbd-shadow); font-family: var(--tc-font-sans); font-size: var(--tc-kbd-font-size); font-weight: var(--tc-kbd-font-weight); color: var(--tc-kbd-fg); }
/* ----- The draft ----- */
.ui-pen__draft { display: block; width: 100%; padding: var(--tc-space-2-5) var(--tc-field-px); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; color: var(--tc-text-primary); resize: vertical; outline: none; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-pen__draft:hover:not(:disabled) { box-shadow: var(--tc-field-shadow-hover); }
.ui-pen__draft:focus-visible { box-shadow: var(--tc-field-shadow-focus); outline: none; }
.ui-pen__draft::placeholder { color: var(--tc-text-placeholder); }
.ui-pen__draft:disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-pen__field[aria-busy="true"] .ui-pen__draft { color: var(--tc-text-muted); }
.ui-pen__bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--tc-space-2); }
.ui-pen__used { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); margin-right: auto; font-size: var(--tc-font-size-sm); color: var(--tc-status-success-fg); }
.ui-pen__link { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-height: var(--tc-space-6); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: 2px; }
.ui-pen__link:disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
/* ----- Buttons ----- */
.ui-pen__btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-secondary-fg); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-pen__btn:hover:not(:disabled) { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-pen__btn--primary { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
.ui-pen__btn--primary:hover:not(:disabled) { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-pen__btn:disabled { background: var(--tc-fill-default); box-shadow: none; color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-pen__enhance[data-busy] { color: var(--tc-text-secondary); }
.ui-pen__stop { display: inline-flex; align-items: center; gap: var(--tc-space-1); margin-left: var(--tc-space-1); padding-left: var(--tc-space-2); border-left: var(--tc-hairline) solid var(--tc-divider); color: var(--tc-text-primary); }
.ui-pen__spin { animation: ui-pen-spin var(--tc-pen-spin) linear infinite; }
/* ----- Error ----- */
.ui-pen__error { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-2-5); border-radius: var(--tc-radius-md); background: var(--tc-status-danger-bg); font-size: var(--tc-font-size-sm); color: var(--tc-status-danger-fg); }
/* ----- The suggestion ----- */
.ui-pen__suggestion { display: grid; gap: var(--tc-space-2-5); padding: var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); box-shadow: var(--tc-shadow-sunken); animation: ui-pen-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-pen__label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-pen__label > svg { color: var(--tc-accent-text); }
.ui-pen__count { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-muted); }
.ui-pen__count::before { content: "·"; margin-right: var(--tc-space-1-5); }
.ui-pen__diff { color: var(--tc-text-primary); white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-pen__del { border-radius: var(--tc-radius-2xs); background: var(--tc-pen-del-bg); color: var(--tc-text-secondary); text-decoration: line-through; text-decoration-thickness: 1px; }
.ui-pen__ins { border-radius: var(--tc-radius-2xs); background: var(--tc-pen-ins-bg); color: var(--tc-text-primary); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 2px; }
.ui-pen__del + .ui-pen__ins { margin-left: var(--tc-space-0-5); }
.ui-pen__why { display: grid; gap: var(--tc-space-1); }
.ui-pen__why-label { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-pen__reasons { display: grid; gap: var(--tc-space-1); list-style: none; }
.ui-pen__reasons li { display: flex; gap: var(--tc-space-1-5); align-items: flex-start; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-pen__reasons svg { margin-top: var(--tc-space-0-5); color: var(--tc-status-success-fg); }
.ui-pen__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--tc-space-2); }
@container (max-width: 380px) {
  .ui-pen__actions, .ui-pen__bar { justify-content: stretch; }
  .ui-pen__actions .ui-pen__btn, .ui-pen__bar .ui-pen__enhance { flex: 1; }
  .ui-pen__used { width: 100%; }
}
@keyframes ui-pen-in { from { opacity: 0; transform: translateY(-2px); } }
@keyframes ui-pen-spin { to { transform: rotate(360deg); } }
@media (forced-colors: active) {
  .ui-pen__del, .ui-pen__ins { background: none; color: CanvasText; }
  .ui-pen__suggestion { border: 1px solid CanvasText; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="pen"] *, [data-ui="pen"] *::before, [data-ui="pen"] *::after { animation: none !important; transition: none !important; }
}
`;
}

if (!customElements.get("tc-prompt-enhancer")) customElements.define("tc-prompt-enhancer", TcPromptEnhancer);

declare global {
  interface HTMLElementTagNameMap {
    "tc-prompt-enhancer": TcPromptEnhancer;
  }
}
