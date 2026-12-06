import { html, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController, rescueFocus } from "./internal/controllers";
import { cleanIcons, easeOutQuart, grow, isPromise, memoryPanelPartsCss, MoreWatcher, radioStep, SCOPES, scopeLabel, scopePicker, standardIcons, wait, type IconName, type MemoryScope } from "./internal/memory-panel-parts";
import { prefersReducedMotion as reducedMotion } from "./internal/util";

export type { MemoryScope } from "./internal/memory-panel-parts";

/*
 * <tc-memory-panel> – the Lit port of src/components/memory-panel.tsx: what an AI assistant remembers about someone,
 * and a calm place to change it. Memories are short facts grouped by category, each with where it came from.
 *   · a master switch turns memory off: the list dims and a short note unfolds under the head
 *   · category chips (and a small search) filter the list – rows fold away instead of jumping
 *   · hover a memory for its actions: edit the text in place, pause it or forget it
 *   · a forgotten memory folds away and the tray offers Undo for a few seconds
 *   · "New memory" at the bottom unfolds into an inline editor with a category picker
 *   · the tray line counts memories and paused ones with rolling numbers and says what you are pointing at
 *
 *   <tc-memory-panel .memories=${memories} .categories=${["Work", "Preferences"]}></tc-memory-panel>
 *
 * Memories the assistant picked up on its own (`pending: true`) don't join their category until the person says so:
 * they wait at the top under "Waiting for your OK", each with Keep and Don't keep. Either fires a cancelable
 * `tc-consent` ({ memory, keep }); unless prevented, Keep moves it into its category and Don't keep drops it (both
 * through `tc-memories-change`, and `onConsent` when given).
 *
 * Every change to the list fires a cancelable `tc-memories-change` with the whole list, applied unless prevented; the
 * switch fires a cancelable `tc-enabled-change`. The granular callbacks (onAdd, onEdit, onPause, onForget, onRestore)
 * are function properties: each may return a promise – the row waits while it runs and a rejection rolls the change
 * back and says so on the tray. The host is the group, named by the heading.
 *
 * Personality (leave it out with `hide-personality`): how the assistant talks to this person, across chats – a tone
 * picked from `tones` (a radio group; the picked one shows a sample reply), and `instructions` in their own words with
 * a character count. They fire cancelable `tc-tone-change` and `tc-instructions-change`.
 *
 * Scope: a memory applies to this chat, this project or everywhere (`scope`). Once one has a scope, or `chat-title` /
 * `project-name` is set, rows show it (click to change: tc-scope-change), a filter picks one (`scopeFilter`), and New
 * memory and Keep ask where it applies.
 */

export type Memory = {
  id: string;
  /** The remembered fact, one short sentence */
  text: string;
  /** Group of the memory, e.g. "Work", "Preferences", "Projects" */
  category: string;
  /** Where it came from, ready to show, e.g. "From chat" */
  source?: string;
  /** When it was learned, ready to show, e.g. "Oct 12" */
  date?: string;
  /** Kept, but not used in answers */
  paused?: boolean;
  /** Picked up by the assistant on its own – it waits for the person's OK before it's kept */
  pending?: boolean;
  /** Where it applies: this chat, this project or everywhere ("account", the default) */
  scope?: MemoryScope;
};

/** tc-consent: Keep or Don't keep on a memory that waits for the person's OK – and, kept, where it applies */
export type MemoryConsent = { memory: Memory; keep: boolean; scope?: MemoryScope };
/** tc-scope-change: a memory now applies somewhere else */
export type MemoryScopeChange = { id: string; scope: MemoryScope; memory: Memory };
/** tc-scope-filter-change: the scope the list shows (null: every scope) */
export type MemoryScopeFilterChange = { scopeFilter: MemoryScope | null };

/** A way the assistant can talk – one choice in Personality */
export type AssistantTone = {
  id: string;
  /** Its name, e.g. "Direct" */
  label: string;
  /** What it means, in a few words, e.g. "Short answers, no preamble" */
  description: string;
  /** One reply in that tone, so people hear the difference */
  sample: string;
};

/** Personality's tones, in order – `tones` replaces them */
export const defaultTones: AssistantTone[] = [
  { id: "default", label: "Default", description: "Balanced – how it answers everyone", sample: "Here's a summary of the report, with the three points worth checking first." },
  { id: "professional", label: "Professional", description: "Precise and formal", sample: "Please find a summary of the report below, followed by three items that merit review." },
  { id: "friendly", label: "Friendly", description: "Warm and conversational", sample: "Here's the gist! Three things jumped out that are worth a look first." },
  { id: "direct", label: "Direct", description: "Short answers, no preamble", sample: "Summary below. Check points 1–3 first." },
  { id: "thorough", label: "Thorough", description: "Explains its reasoning and caveats", sample: "Below is a summary of the report, why each point matters and what would confirm it – starting with the three that matter most." },
];

/** A granular callback's result: a promise makes the row wait, and its rejection rolls the change back */
export type MemoryCallbackResult = void | Promise<unknown>;

/* ---------- Helpers ---------- */

const today = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
const newId = () => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

type Line = { id: string; node: TemplateResult | string };
type Counts = { total: number; paused: number };
let uidCount = 0;

/**
 * What an assistant remembers – grouped memories with filters, search, in-place editing, pause, forget with Undo, and
 * a master switch.
 * @tag tc-memory-panel
 * @fires tc-memories-change - The list changed (added, edited, paused, forgotten, restored or rolled back); detail
 *   `{ memories: Memory[] }`. Cancelable: preventDefault() keeps the change out until the app passes the list back.
 * @fires tc-enabled-change - The master switch was flipped; detail `{ enabled: boolean }`. Cancelable.
 * @fires tc-consent - Keep or Don't keep on a memory waiting for the person's OK ({ memory, keep }: MemoryConsent);
 *   cancelable – prevented, it keeps waiting
 * @fires tc-action - The action button (`actionLabel`) was pressed; detail: null
 * @fires tc-tone-change - A tone was picked in Personality; detail `{ tone: string }`. Cancelable: preventDefault() keeps the current one
 * @fires tc-instructions-change - The instructions were typed in; detail `{ instructions: string }`. Cancelable: preventDefault() keeps them as they were
 * @fires tc-scope-change - A memory's scope was changed from its row ({ id, scope, memory }: MemoryScopeChange). Cancelable: prevented, it stays where it was
 * @fires tc-scope-filter-change - A scope was picked in the scope filter ({ scopeFilter }: MemoryScopeFilterChange). Cancelable: prevent it to control `scopeFilter`
 */
export class TcMemoryPanel extends TcElement {
  static override ui = "mp";

  /** The memories shown, grouped by their category */
  @property({ attribute: false }) accessor memories: Memory[] = [];
  /** The master switch */
  @property({ type: Boolean }) accessor enabled = true;
  /** Order of the groups and the choices for new memories – defaults to the categories in the order they appear */
  @property({ attribute: false }) accessor categories: string[] | undefined = undefined;
  /** The heading, and the group's name */
  @property() accessor heading = "Memory";
  /** Height of the list before it scrolls, in px */
  @property({ type: Number, attribute: "max-height" }) accessor maxHeight = 360;
  /**
   * How long Undo stays on the tray (Clean: in the card's last row), in ms. It waits while the pointer or focus is on
   * the tray and starts over after; `Infinity` keeps it until the next forget (WCAG 2.2.1)
   */
  @property({ type: Number, attribute: "undo-for" }) accessor undoFor = 5000;
  /** Source given to memories added here */
  @property({ attribute: "added-source" }) accessor addedSource = "You added";
  /** A button on the tray that fires tc-action – Undo takes its place for a moment */
  @property({ attribute: "action-label" }) accessor actionLabel = "";
  /** Called with a memory added here */
  @property({ attribute: false }) accessor onAdd: ((memory: Memory) => MemoryCallbackResult) | undefined = undefined;
  /** Called when a memory's text was edited */
  @property({ attribute: false }) accessor onEdit: ((id: string, text: string) => MemoryCallbackResult) | undefined = undefined;
  /** Called when a memory was paused or resumed */
  @property({ attribute: false }) accessor onPause: ((id: string, paused: boolean) => MemoryCallbackResult) | undefined = undefined;
  /** Called when a memory was forgotten */
  @property({ attribute: false }) accessor onForget: ((id: string) => MemoryCallbackResult) | undefined = undefined;
  /** Called when a forgotten memory is brought back with Undo */
  @property({ attribute: false }) accessor onRestore: ((memory: Memory) => MemoryCallbackResult) | undefined = undefined;
  /** Called when a memory waiting for the person's OK is kept (true) or not (false) */
  @property({ attribute: false }) accessor onConsent: ((id: string, keep: boolean) => MemoryCallbackResult) | undefined = undefined;
  /** The assistant's tone – the id of one of `tones` */
  @property() accessor tone = "default";
  /** The tones to pick from, in order */
  @property({ attribute: false }) accessor tones: AssistantTone[] = defaultTones;
  /** What else the assistant should know about how to answer, in the person's own words */
  @property() accessor instructions = "";
  /** The most characters `instructions` may have */
  @property({ type: Number, attribute: "instructions-max" }) accessor instructionsMax = 500;
  /** Leaves out the Personality section */
  @property({ type: Boolean, attribute: "hide-personality" }) accessor hidePersonality = false;
  /** The open chat's title, for “This chat” in scopes; set, scopes show */
  @property({ attribute: "chat-title" }) accessor chatTitle = "";
  /** The project's name, for “This project” in scopes; set, scopes show */
  @property({ attribute: "project-name" }) accessor projectName = "";
  /** The scope the list shows; null shows every memory */
  @property({ attribute: "scope-filter" }) accessor scopeFilter: MemoryScope | null = null;

  /** @internal Rows whose call is still running, with how many */
  @state() accessor saving: Record<string, number> = {};
  /** @internal A failed call, said on the tray */
  @state() accessor failed: { text: string; key: number } | null = null;
  /** @internal Rows folding away before they go */
  @state() accessor leaving: Record<string, true> = {};
  /** @internal Rows that just arrived: closed once, unfolded on the next frame */
  @state() accessor born: Record<string, true> = {};
  /** @internal */
  @state() accessor filter: string | null = null;
  /** @internal */
  @state() accessor searching = false;
  /** @internal */
  @state() accessor query = "";
  /** @internal */
  @state() accessor hot: string | null = null;
  /** @internal */
  @state() accessor editing: string | null = null;
  /** @internal */
  @state() accessor draft = "";
  /** @internal */
  @state() accessor adding = false;
  /** @internal */
  @state() accessor newText = "";
  /** @internal */
  @state() accessor newCat: string | null = null;
  /** @internal */
  @state() accessor forgot: { memory: Memory; index: number; key: number } | null = null;
  /** @internal Undo waits while the pointer or focus is on the tray */
  @state() accessor holdUndo = { hover: false, focus: false };
  /** @internal The counts as rendered – they change when a roll starts and ends; frames are written into the DOM */
  @state() accessor shownCounts: Counts | null = null;
  /** @internal The caption line fading out underneath the new one */
  @state() accessor swapOut: Line | null = null;
  /** @internal What the last Keep or Don't keep did, for screen readers */
  @state() accessor consentSaid = "";
  /** @internal The memory whose scope picker is open */
  @state() accessor scoping: string | null = null;
  /** @internal Where a new memory, or each waiting one, will apply */
  @state() accessor picked: Record<string, MemoryScope> = {};

  private uid = `tc-mp-${++uidCount}`;
  /** The list as last committed – the property, or a change not passed back yet */
  private latest: Memory[] = [];
  private failures = 0;
  private forgets = 0;
  private failedTimer = 0;
  private forgotTimer = 0;
  private forgotTimerFor = "";
  private bornFrames: number[] = [];
  private reveal: string | null = null;
  private revealTimer = 0;
  private swapTimer = 0;
  private swapLine: Line | null = null;
  private rollCurrent: Counts | null = null;
  private rollSignature = "";
  private rollFrame = 0;
  private watchers = new Map<Element, MoreWatcher>();
  private ownName = false;

  constructor() {
    super();
    // Whatever takes the focused control away (a row folding, a button turning off) – focus goes to New memory
    new FocusRescueController(this, () => this.querySelector(".ui-mp__add"));
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "group");
    this.ownName ||= this.hasAttribute("aria-label") || (this.hasAttribute("aria-labelledby") && this.getAttribute("aria-labelledby") !== `${this.uid}-title`);
    if (!this.ownName) this.setAttribute("aria-labelledby", `${this.uid}-title`);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    for (const t of [this.failedTimer, this.forgotTimer, this.revealTimer, this.swapTimer]) window.clearTimeout(t);
    this.forgotTimerFor = "";
    this.bornFrames.forEach((f) => cancelAnimationFrame(f));
    cancelAnimationFrame(this.rollFrame);
    this.rollFrame = 0;
    this.watchers.forEach((w) => w.stop());
    this.watchers.clear();
  }

  /* ---------- Derived ---------- */

  private get groups() {
    const groups = [...(this.categories ?? [])];
    for (const m of this.kept) if (!groups.includes(m.category)) groups.push(m.category);
    return groups;
  }
  /** The memories the person has (not the ones waiting for their OK) */
  private get kept() {
    return this.memories.filter((m) => !m.pending);
  }
  private get present() {
    return this.kept.filter((m) => !this.leaving[m.id]);
  }
  private get waiting() {
    return this.memories.filter((m) => m.pending);
  }
  /** Scopes show once a memory has one, or the chat or project is named */
  private get scoped() {
    return !!(this.chatTitle || this.projectName || this.memories.some((m) => m.scope));
  }
  private scopeOf(m: Memory, id = m.id) {
    return this.picked[id] ?? m.scope ?? "account";
  }
  /** A click picks and closes the picker; the arrow keys pick and keep it open */
  private setScope(m: Memory, scope: MemoryScope, keyed = false) {
    if (!keyed) {
      this.scoping = null;
      this.refocus(`[data-memory="${CSS.escape(m.id)}"] .ui-mp__scope-badge`);
    }
    if (scope === this.scopeOf(m) || !this.emit<MemoryScopeChange>("tc-scope-change", { id: m.id, scope, memory: m }, { cancelable: true })) return;
    this.commit(this.latest.map((x) => (x.id === m.id ? { ...x, scope } : x)));
    this.consentSaid = `“${m.text}” now applies to ${scopeLabel(scope, this)}`;
  }
  private pickScope(scopeFilter: MemoryScope | null) {
    if (scopeFilter !== this.scopeFilter && this.emit<MemoryScopeFilterChange>("tc-scope-filter-change", { scopeFilter }, { cancelable: true })) this.scopeFilter = scopeFilter;
  }
  private shows(m: Memory) {
    const q = this.query.trim().toLowerCase();
    return (!this.filter || m.category === this.filter) && (!this.scoped || !this.scopeFilter || this.scopeOf(m) === this.scopeFilter) && (!q || m.text.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("memories")) this.latest = this.memories;
    this.toggleAttribute("data-off", !this.enabled);
    this.style.setProperty("--tc-memory-panel-max", `${this.maxHeight}px`);
    // The counts roll: `shownCounts` holds where a roll starts and ends; frames are painted into the DOM
    const present = this.present;
    const target = { total: present.length, paused: present.filter((m) => m.paused).length };
    const signature = JSON.stringify(target);
    if (signature !== this.rollSignature) {
      this.rollSignature = signature;
      this.roll(target);
    }
    // The caption: when it says something else, the old line fades out underneath for a moment
    const line = this.trayLine();
    const before = this.swapLine;
    if (before && before.id !== line.id) {
      this.swapOut = before;
      window.clearTimeout(this.swapTimer);
      this.swapTimer = window.setTimeout(() => (this.swapOut = null), 260);
    }
    this.swapLine = line;
  }

  protected override updated(changed: PropertyValues) {
    // A render in the middle of a roll shows where it started – put the frame's values back
    this.paint();
    // Chip rows fade at their right edge only while more chips hide past it
    const rows = new Set(this.querySelectorAll(".ui-mp__chips, .ui-mp__cats"));
    for (const [row, w] of this.watchers) {
      if (rows.has(row)) continue;
      w.stop();
      this.watchers.delete(row);
    }
    if (typeof ResizeObserver === "function") {
      for (const row of rows) if (!this.watchers.has(row)) this.watchers.set(row, new MoreWatcher(row as HTMLElement));
    }
    for (const t of this.querySelectorAll<HTMLTextAreaElement>("textarea")) grow(t);
    // Focus moves into what just opened
    if (changed.has("searching") && this.searching) this.querySelector<HTMLElement>(".ui-mp__search .ui-mp__input")?.focus({ preventScroll: true });
    if (changed.has("adding") && this.adding) this.querySelector<HTMLElement>(".ui-mp__edit--new")?.focus({ preventScroll: true });
    if (changed.has("editing") && this.editing) {
      const t = this.querySelector<HTMLTextAreaElement>(`[data-memory="${CSS.escape(this.editing)}"] .ui-mp__edit`);
      t?.focus({ preventScroll: true });
      t?.setSelectionRange(t.value.length, t.value.length);
    }
    // Rows that just arrived unfold on the next frame; then the list scrolls to the one `reveal` names
    if (changed.has("born")) {
      this.bornFrames.forEach((f) => cancelAnimationFrame(f));
      this.bornFrames = [];
      if (Object.keys(this.born).length) {
        this.bornFrames.push(requestAnimationFrame(() => this.bornFrames.push(requestAnimationFrame(() => (this.born = {})))));
      } else if (this.reveal) {
        const id = this.reveal;
        this.reveal = null;
        window.clearTimeout(this.revealTimer);
        this.revealTimer = window.setTimeout(() => {
          const list = this.querySelector<HTMLElement>(".ui-mp__list");
          const row = list?.querySelector<HTMLElement>(`[data-memory="${CSS.escape(id)}"]`);
          if (!list || !row) return;
          const top = row.offsetTop - list.offsetTop;
          if (top < list.scrollTop || top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTo({ top: top - 8, behavior: reducedMotion() ? "auto" : "smooth" });
        }, 120);
      }
    }
    // Undo stays for `undoFor` – the clock stops while the tray is held, and starts over after
    const held = this.holdUndo.hover || this.holdUndo.focus;
    const want = this.forgot && !held && Number.isFinite(this.undoFor) ? `${this.forgot.key}:${this.undoFor}` : "";
    if (want !== this.forgotTimerFor) {
      window.clearTimeout(this.forgotTimer);
      this.forgotTimerFor = want;
      if (want) this.forgotTimer = window.setTimeout(() => (this.forgot = null), this.undoFor);
    }
  }

  /* ---------- Rolling counts ---------- */

  private roll(to: Counts) {
    cancelAnimationFrame(this.rollFrame);
    const from = this.rollCurrent ?? to;
    if (!this.rollCurrent || reducedMotion() || (from.total === to.total && from.paused === to.paused)) {
      this.rollCurrent = to;
      this.shownCounts = to;
      return;
    }
    this.shownCounts = { ...from };
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 520);
      const e = easeOutQuart(t);
      this.rollCurrent = { total: from.total + (to.total - from.total) * e, paused: from.paused + (to.paused - from.paused) * e };
      this.paint();
      if (t < 1) this.rollFrame = requestAnimationFrame(step);
      else {
        this.rollFrame = 0;
        this.shownCounts = to;
      }
    };
    this.rollFrame = requestAnimationFrame(step);
  }

  /** Writes the rolling values into each `[data-roll]` text (not into lines fading out) */
  private paint() {
    const current = this.rollCurrent;
    if (!current) return;
    this.querySelectorAll<HTMLElement>("[data-roll]").forEach((n) => {
      const value = current[n.dataset.roll as keyof Counts];
      const text = [...n.childNodes].find((c) => c.nodeType === Node.TEXT_NODE);
      if (value === undefined || !text || n.closest("[data-out]")) return;
      const next = String(Math.round(value));
      if (text.nodeValue !== next) text.nodeValue = next;
    });
  }

  /* ---------- Changes ---------- */

  private commit(next: Memory[]) {
    this.latest = next;
    if (this.emit("tc-memories-change", { memories: next }, { cancelable: true })) this.memories = next;
  }

  /** A granular call that returned a promise: the row waits, and a rejection rolls back and says so on the tray */
  private track(id: string, result: unknown, rollback: () => void, what: string) {
    if (!isPromise(result)) return;
    const bump = (by: number) => {
      const { [id]: count = 0, ...others } = this.saving;
      this.saving = count + by > 0 ? { ...others, [id]: count + by } : others;
    };
    bump(1);
    result.then(
      () => this.isConnected && bump(-1),
      () => {
        if (!this.isConnected) return;
        bump(-1);
        rollback();
        this.failed = { text: `Couldn't ${what}. Try again.`, key: ++this.failures };
        window.clearTimeout(this.failedTimer);
        if (Number.isFinite(this.undoFor)) this.failedTimer = window.setTimeout(() => (this.failed = null), this.undoFor);
      },
    );
  }

  private setEnabled(next: boolean) {
    if (this.emit("tc-enabled-change", { enabled: next }, { cancelable: true })) this.enabled = next;
  }

  private setTone(next: string) {
    if (next === this.tone) return;
    if (this.emit("tc-tone-change", { tone: next }, { cancelable: true })) this.tone = next;
  }

  private setInstructions(field: HTMLTextAreaElement) {
    const next = field.value.slice(0, this.instructionsMax);
    if (this.emit("tc-instructions-change", { instructions: next }, { cancelable: true })) {
      this.instructions = next;
      return;
    }
    // Prevented: a controlling page passes the text back; if it doesn't by the next frame, the field goes back to what
    // it was (not at once, which would move the caret on every keystroke)
    requestAnimationFrame(() => {
      if (field.value !== this.instructions) field.value = this.instructions;
    });
  }

  /** Personality: the tone as a radio group, the picked one's sample, and instructions in the person's own words */
  private personality() {
    const tones = this.tones;
    if (this.hidePersonality || !tones.length) return nothing;
    const id = `${this.uid}-persona`;
    const at = Math.max(0, tones.findIndex((t) => t.id === this.tone));
    const picked = tones[at];
    const used = this.instructions.length;
    return html`<section class="ui-mp__persona" aria-labelledby="${id}-title">
      <h3 id="${id}-title" class="ui-mp__group ui-mp__persona-title">How it talks to you</h3>
      <div
        class="ui-mp__tones"
        role="radiogroup"
        aria-labelledby="${id}-title"
        @keydown=${(e: KeyboardEvent) => {
          const next = radioStep(e, at, tones.length, true);
          if (next < 0) return;
          e.preventDefault();
          this.setTone(tones[next].id);
          this.updateComplete.then(() => this.querySelectorAll<HTMLElement>(".ui-mp__tone")[tones.findIndex((t) => t.id === this.tone)]?.focus());
        }}
      >
        ${repeat(
          tones,
          (t) => t.id,
          (t, i) => html`<button
            type="button"
            role="radio"
            class="ui-mp__tone"
            data-tone=${t.id}
            aria-checked=${i === at ? "true" : "false"}
            aria-describedby=${i === at ? `${id}-desc-${i} ${id}-sample` : `${id}-desc-${i}`}
            tabindex=${i === at ? 0 : -1}
            @click=${() => this.setTone(t.id)}
          >
            <span class="ui-mp__tone-dot" aria-hidden="true"></span>
            <span class="ui-mp__tone-text"><span class="ui-mp__tone-label">${t.label}</span><span id="${id}-desc-${i}" class="ui-mp__tone-desc">${t.description}</span></span>
          </button>`,
        )}
      </div>
      <p class="ui-mp__sample">
        <span class="ui-mp__sample-label">Sounds like</span>
        ${keyed(picked.id, html`<span id="${id}-sample" class="ui-mp__sample-text">“${picked.sample}”</span>`)}
      </p>
      <label class="ui-mp__instr-label" for="${id}-instr">Anything else it should know about how to answer you?</label>
      <textarea
        id="${id}-instr"
        class="ui-mp__instr"
        rows="2"
        maxlength=${this.instructionsMax}
        placeholder="For example: use plain words, and say when you're unsure."
        aria-describedby="${id}-count"
        .value=${this.instructions}
        @input=${(e: Event) => this.setInstructions(e.target as HTMLTextAreaElement)}
      ></textarea>
      <span id="${id}-count" class="ui-mp__instr-count" ?data-full=${used >= this.instructionsMax}>${used} / ${this.instructionsMax}<span class="ui-mp__sr"> characters</span></span>
    </section>`;
  }

  private async forget(m: Memory) {
    if (this.leaving[m.id]) return;
    // The row goes inert as it folds: focus moves first – to the next memory's Forget, the one before, or New memory
    const rows = [...this.querySelectorAll<HTMLElement>("[data-memory]")].filter((r) => !r.closest("[inert]"));
    const at = rows.findIndex((r) => r.dataset.memory === m.id);
    const forgetOf = (r?: HTMLElement) => r?.querySelector<HTMLElement>('[data-act="forget"]');
    rescueFocus(rows[at], [forgetOf(rows[at + 1]), forgetOf(rows[at - 1]), this.querySelector(".ui-mp__add")]);
    if (this.editing === m.id) this.editing = null;
    this.hot = null;
    this.leaving = { ...this.leaving, [m.id]: true };
    if (!reducedMotion()) await wait(320);
    if (!this.isConnected) return;
    const index = this.latest.findIndex((x) => x.id === m.id);
    this.commit(this.latest.filter((x) => x.id !== m.id));
    const forgetting = this.onForget?.(m.id);
    const { [m.id]: _gone, ...others } = this.leaving;
    this.leaving = others;
    const key = ++this.forgets;
    this.forgot = { memory: m, index, key };
    this.track(
      m.id,
      forgetting,
      () => {
        if (this.forgot?.key === key) this.forgot = null;
        if (this.latest.some((x) => x.id === m.id)) return;
        const next = [...this.latest];
        next.splice(Math.max(0, Math.min(index, next.length)), 0, m);
        this.born = { [m.id]: true };
        this.commit(next);
      },
      "forget it",
    );
  }

  private undo() {
    const forgot = this.forgot;
    if (!forgot) return;
    const { memory, index } = forgot;
    const next = [...this.latest];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, memory);
    this.born = { [memory.id]: true };
    this.reveal = memory.id;
    if (this.filter && this.filter !== memory.category) this.filter = null;
    this.commit(next);
    const restoring = this.onRestore?.(memory);
    this.forgot = null;
    // Undo goes away – focus lands on the memory it brought back (once it has unfolded)
    requestAnimationFrame(() => this.refocus(`[data-memory="${CSS.escape(memory.id)}"] [data-act="forget"]`));
    this.track(memory.id, restoring, () => this.commit(this.latest.filter((x) => x.id !== memory.id)), "bring it back");
  }

  /** Keep or Don't keep a memory that waits for the person's OK */
  private consent(m: Memory, keep: boolean) {
    const scope = keep && this.scoped ? this.scopeOf(m) : undefined;
    if (!this.emit<MemoryConsent>("tc-consent", { memory: m, keep, scope }, { cancelable: true })) return;
    const waiting = this.waiting;
    const at = waiting.findIndex((x) => x.id === m.id);
    const nextWaiting = waiting[at + 1] ?? waiting[at - 1];
    const index = this.latest.findIndex((x) => x.id === m.id);
    if (keep) {
      this.born = { [m.id]: true };
      this.commit(this.latest.map((x) => (x.id === m.id ? { ...x, pending: false, ...(scope && { scope }) } : x)));
    } else this.commit(this.latest.filter((x) => x.id !== m.id));
    this.consentSaid = `${keep ? "Kept" : "Not kept"}: “${m.text}”`;
    this.refocus(nextWaiting ? `[data-waiting="${CSS.escape(nextWaiting.id)}"] [data-act="keep"]` : ".ui-mp__add");
    this.track(
      m.id,
      this.onConsent?.(m.id, keep),
      () => {
        if (keep) this.commit(this.latest.map((x) => (x.id === m.id ? { ...x, pending: true } : x)));
        else if (!this.latest.some((x) => x.id === m.id)) {
          const next = [...this.latest];
          next.splice(Math.max(0, Math.min(index, next.length)), 0, m);
          this.commit(next);
        }
      },
      keep ? "keep it" : "drop it",
    );
  }

  private togglePause(m: Memory) {
    const paused = !m.paused;
    this.commit(this.latest.map((x) => (x.id === m.id ? { ...x, paused } : x)));
    this.track(
      m.id,
      this.onPause?.(m.id, paused),
      () => this.commit(this.latest.map((x) => (x.id === m.id && !!x.paused === paused ? { ...x, paused: !paused } : x))),
      paused ? "pause it" : "resume it",
    );
  }

  /** Back to a button after an editor closes, so the keyboard keeps its place */
  private refocus(selector: string) {
    requestAnimationFrame(() => this.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));
  }

  private startEdit(m: Memory) {
    this.adding = false;
    this.draft = m.text;
    this.editing = m.id;
  }
  private saveEdit() {
    const id = this.editing;
    const text = this.draft.trim().replace(/\s+/g, " ");
    this.editing = null;
    if (!id) return;
    const before = this.latest.find((x) => x.id === id);
    if (!before || !text || text === before.text) return;
    this.commit(this.latest.map((x) => (x.id === id ? { ...x, text } : x)));
    this.track(id, this.onEdit?.(id, text), () => this.commit(this.latest.map((x) => (x.id === id && x.text === text ? { ...x, text: before.text } : x))), "save the edit");
    this.refocus(`[data-memory="${CSS.escape(id)}"] [data-act="edit"]`);
  }
  private cancelEdit() {
    const id = this.editing;
    this.editing = null;
    if (id) this.refocus(`[data-memory="${CSS.escape(id)}"] [data-act="edit"]`);
  }

  private get addCategory() {
    return this.newCat ?? this.filter ?? this.groups[0] ?? "General";
  }
  private openAdd() {
    this.editing = null;
    this.newText = "";
    this.newCat = this.filter ?? this.groups[0] ?? "General";
    this.adding = true;
  }
  private closeAdd() {
    this.adding = false;
    this.refocus(".ui-mp__add");
  }
  private saveAdd() {
    const text = this.newText.trim().replace(/\s+/g, " ");
    if (!text) return;
    const memory: Memory = { id: newId(), text, category: this.addCategory, source: this.addedSource, date: today(), ...(this.scoped && { scope: this.picked[""] ?? "account" }) };
    this.born = { [memory.id]: true };
    this.reveal = memory.id;
    if (this.filter && this.filter !== memory.category) this.filter = null;
    if (this.query.trim()) this.query = "";
    this.commit([...this.latest, memory]);
    this.track(memory.id, this.onAdd?.(memory), () => this.commit(this.latest.filter((x) => x.id !== memory.id)), "save the memory");
    this.newText = "";
    this.closeAdd();
  }

  private closeSearch() {
    this.searching = false;
    this.query = "";
    this.refocus(".ui-mp__search-open");
  }

  /* ---------- What the tray says ---------- */

  /** By priority: a failure, Undo after forgetting, editing hints, the memory pointed at, the counts */
  private trayLine(): Line {
    const { failed, forgot } = this;
    const on = this.enabled;
    const hotMemory = this.kept.find((m) => m.id === this.hot) ?? null;
    if (failed) return { id: `failed-${failed.key}`, node: failed.text };
    if (forgot)
      return {
        id: `forgot-${forgot.key}`,
        node: html`<span class="ui-mp__forgot"><span class="ui-mp__flat">Forgot “</span><b class="ui-mp__quote">${forgot.memory.text}</b><span class="ui-mp__flat">”</span></span>`,
      };
    if (this.editing) return { id: "editing", node: "Enter to save · Esc to cancel" };
    if (this.adding) return { id: "adding", node: "Pick a category · Enter to save" };
    if (hotMemory)
      return {
        id: `hot-${hotMemory.id}-${hotMemory.paused ? 1 : 0}-${on ? 1 : 0}`,
        node: html`<b>${hotMemory.category}</b> · ${!on ? "memory is off" : hotMemory.paused ? "paused, not used in answers" : "used in answers"}`,
      };
    if (!on) return { id: "off", node: "Memory is off" };
    const { total, paused } = this.counts();
    const waiting = this.waiting.length;
    return {
      id: `rest-${waiting}`,
      node: html`<b data-roll="total">${total}</b> ${total === 1 ? "memory" : "memories"}${paused > 0 ? html` · <span data-roll="paused">${paused}</span> paused` : nothing}${waiting > 0 ? html` · ${waiting} waiting` : nothing}`,
    };
  }

  /** The counts as rendered: where the roll starts or ends */
  private counts(): Counts {
    const present = this.present;
    const pausedCount = present.filter((m) => m.paused).length;
    const shown = this.shownCounts;
    return { total: Math.round(shown?.total ?? present.length), paused: Math.round(Math.max(shown?.paused ?? 0, pausedCount)) };
  }

  /* ---------- Parts ---------- */

  private filters(icons: Record<IconName, TemplateResult>, chips: (string | null)[], counts: number[], linked: string | null) {
    const searching = this.searching;
    // Chips move with the arrow keys like any radio group
    const onChipsKey = (e: KeyboardEvent) => {
      const next = radioStep(e, chips.indexOf(this.filter), chips.length, true);
      if (next < 0) return;
      e.preventDefault();
      this.filter = chips[next];
      const buttons = (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[role='radio']");
      buttons[next]?.focus();
      buttons[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    return html`<div class="ui-mp__filters" ?data-searching=${searching}>
      <div class="ui-mp__chips" role="radiogroup" aria-label="Category" .inert=${searching} @keydown=${onChipsKey}>
        ${chips.map((c, i) => {
          const checked = this.filter === c;
          return html`<button
            type="button"
            role="radio"
            aria-checked=${checked ? "true" : "false"}
            tabindex=${checked ? 0 : -1}
            class="ui-mp__chip"
            ?data-linked=${!!c && linked === c}
            @click=${() => (this.filter = c)}
          >${c ?? "All"}<span class="ui-mp__chip-count">${counts[i]}</span></button>`;
        })}
      </div>
      <div class="ui-mp__search" .inert=${!searching}>
        ${icons.search}
        <input
          class="ui-mp__input"
          type="text"
          .value=${this.query}
          placeholder="Search memories"
          aria-label="Search memories"
          @input=${(e: Event) => (this.query = (e.target as HTMLInputElement).value)}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              this.closeSearch();
            }
          }}
        />
        <button type="button" class="ui-mp__icon" aria-label="Close search" @click=${() => this.closeSearch()}>${icons.close}</button>
      </div>
      <button
        type="button"
        class="ui-mp__icon ui-mp__search-open"
        aria-label="Search memories"
        aria-expanded=${searching ? "true" : "false"}
        .inert=${searching}
        @click=${() => {
          this.filter = null;
          this.searching = true;
        }}
      >
        ${icons.search}
      </button>
      ${this.scoped ? scopePicker([null, ...SCOPES], this.scopeFilter, (f) => this.pickScope(f), "Scope", this, { all: "All scopes", cls: "ui-mp__scope-filter" }) : nothing}
    </div>`;
  }

  /** One memory: its text (or the editor), where it came from, Paused, and the actions on hover */
  private item(m: Memory, icons: Record<IconName, TemplateResult>) {
    const editing = this.editing === m.id;
    const pending = !!this.saving[m.id];
    return html`<div
      class="ui-mp__item"
      data-memory=${m.id}
      ?data-paused=${!!m.paused}
      ?data-hot=${this.hot === m.id}
      ?data-editing=${editing}
      ?data-pending=${pending}
      aria-busy=${ifDefined(pending ? "true" : undefined)}
      @pointerenter=${(e: PointerEvent) => e.pointerType === "mouse" && (this.hot = m.id)}
      @focusin=${() => (this.hot = m.id)}
      @focusout=${(e: FocusEvent) => {
        if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) this.hot = null;
      }}
    >
      ${editing
        ? html`<textarea
            class="ui-mp__edit"
            .value=${this.draft}
            rows="1"
            aria-label="Edit memory"
            @input=${(e: Event) => {
              this.draft = (e.target as HTMLTextAreaElement).value;
              grow(e.target as HTMLTextAreaElement);
            }}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                this.saveEdit();
              } else if (e.key === "Escape") {
                e.stopPropagation();
                this.cancelEdit();
              }
            }}
          ></textarea>`
        : html`<p class="ui-mp__text">${m.text}</p>`}
      <div class="ui-mp__meta">
        <span class="ui-mp__source">${m.source}${m.source && m.date ? html`<span class="ui-mp__dot"> · </span>` : nothing}${m.date}</span>
        ${this.scoped ? this.badge(m) : nothing}
        <span class="ui-mp__tag" ?data-on=${!!m.paused} aria-hidden=${m.paused ? "false" : "true"}>Paused</span>
        ${editing
          ? html`<span class="ui-mp__acts ui-mp__acts--edit">
              <button type="button" class="ui-mp__text-btn" @click=${() => this.cancelEdit()}>Cancel</button>
              <button type="button" class="ui-mp__text-btn ui-mp__text-btn--main" @click=${() => this.saveEdit()}>Save</button>
            </span>`
          : html`<span class="ui-mp__acts">
              <button type="button" class="ui-mp__icon" data-act="edit" aria-label=${`Edit “${m.text}”`} title="Edit" @click=${() => this.startEdit(m)}>${icons.edit}</button>
              <button
                type="button"
                class="ui-mp__icon"
                data-act="pause"
                aria-label=${`${m.paused ? "Resume" : "Pause"} “${m.text}”`}
                title=${m.paused ? "Resume" : "Pause"}
                @click=${() => this.togglePause(m)}
              >
                ${keyed(m.paused ? "play" : "pause", html`<span class="ui-mp__icon-swap">${m.paused ? icons.play : icons.pause}</span>`)}
              </button>
              <button type="button" class="ui-mp__icon ui-mp__icon--forget" data-act="forget" aria-label=${`Forget “${m.text}”`} title="Forget" @click=${() => void this.forget(m)}>${icons.forget}</button>
            </span>`}
      </div>
      ${this.scoping === m.id ? this.scopeRow(m.id, (s, k) => this.setScope(m, s, k), `Where “${m.text}” applies`) : nothing}
    </div>`;
  }

  /** The scope on a row: a button that opens the picker under it */
  private badge(m: Memory) {
    const scope = this.scopeOf(m);
    const open = this.scoping === m.id;
    return html`<button type="button" class="ui-mp__scope-badge" data-scope=${scope} aria-expanded=${open ? "true" : "false"} @click=${() => (this.scoping = open ? null : m.id)}><span class="ui-mp__sr">Applies to </span>${scopeLabel(scope, this)}</button>`;
  }

  /** “Applies to” and the scopes; Escape closes a row's picker */
  private scopeRow(id: string, pick: (s: MemoryScope, keyed: boolean) => void, label: string) {
    const m = this.memories.find((x) => x.id === id);
    return html`<div class="ui-mp__scope-row" @keydown=${(e: KeyboardEvent) => {
      if (e.key !== "Escape" || !this.scoping) return;
      e.stopPropagation();
      this.scoping = null;
      this.refocus(`[data-memory="${CSS.escape(id)}"] .ui-mp__scope-badge`);
    }}><span class="ui-mp__scope-caption" aria-hidden="true">Applies to</span>${scopePicker(SCOPES, m ? this.scopeOf(m) : (this.picked[id] ?? "account"), pick, label, this)}</div>`;
  }

  /** The memories by category: a group folds away when none of its rows are listed, a row when it's filtered out */
  private groupsPart(groups: string[], icons: Record<IconName, TemplateResult>) {
    const list = this.kept;
    const listed = (m: Memory) => this.shows(m) && !this.leaving[m.id];
    const visible = (m: Memory) => listed(m) && !this.born[m.id];
    // repeat(): rows and groups keep their DOM (and focus) when others come and go
    const filled = groups.filter((g) => list.some((m) => m.category === g));
    return repeat(filled, (g) => g, (g) => {
      const items = list.filter((m) => m.category === g);
      const open = items.some(listed);
      return html`<section class="ui-mp__fold" ?data-open=${open} .inert=${!open} aria-label=${g}>
          <div class="ui-mp__clip">
            <h3 class="ui-mp__group">${g}</h3>
            <ul class="ui-mp__items">
              ${repeat(items, (m) => m.id, (m) => {
                const shown = visible(m);
                return html`<li class="ui-mp__fold ui-mp__fold--row" ?data-open=${shown} ?data-leaving=${!!this.leaving[m.id]} .inert=${!shown}>
                  <div class="ui-mp__clip">${this.item(m, icons)}</div>
                </li>`;
              })}
            </ul>
          </div>
        </section>`;
    });
  }

  /** Memories the assistant picked up on its own, waiting for the person's OK – Keep or Don't keep each */
  private waitingPart() {
    const waiting = this.waiting;
    if (!waiting.length || !this.enabled) return nothing;
    const hid = `${this.uid}-waiting`;
    return html`<section class="ui-mp__waiting" aria-labelledby=${hid}>
      <h3 class="ui-mp__group ui-mp__group--waiting" id=${hid}>Waiting for your OK <span class="ui-mp__waiting-count">${waiting.length}</span></h3>
      <ul class="ui-mp__items">
        ${repeat(
          waiting,
          (m) => m.id,
          (m) => html`<li class="ui-mp__item ui-mp__item--waiting" data-waiting=${m.id} ?data-pending=${!!this.saving[m.id]}>
            <p class="ui-mp__text">${m.text}</p>
            <div class="ui-mp__meta">
              <span class="ui-mp__source">${m.category}${m.source ? html`<span class="ui-mp__dot"> · </span>${m.source}` : nothing}${m.date ? html`<span class="ui-mp__dot"> · </span>${m.date}` : nothing}</span>
              <span class="ui-mp__acts ui-mp__acts--edit ui-mp__acts--consent">
                <button type="button" class="ui-mp__text-btn" data-act="drop" @click=${() => this.consent(m, false)}>Don't keep<span class="ui-mp__sr"> “${m.text}”</span></button>
                <button type="button" class="ui-mp__text-btn ui-mp__text-btn--main" data-act="keep" @click=${() => this.consent(m, true)}>Keep<span class="ui-mp__sr"> “${m.text}”</span></button>
              </span>
            </div>
            ${this.scoped ? this.scopeRow(m.id, (s) => (this.picked = { ...this.picked, [m.id]: s }), `Where “${m.text}” applies`) : nothing}
          </li>`,
        )}
      </ul>
    </section>`;
  }

  /** "New memory" at the bottom: a row that unfolds into an inline editor with a category picker */
  private newMemory(icons: Record<IconName, TemplateResult>, categories: string[], category: string) {
    const adding = this.adding;
    return html`<div class="ui-mp__bottom">
      <div class="ui-mp__fold" ?data-open=${!adding} .inert=${adding}>
        <div class="ui-mp__clip">
          <button type="button" class="ui-mp__add" aria-expanded=${adding ? "true" : "false"} aria-controls="${this.uid}-new" @click=${() => this.openAdd()}>${icons.plus}New memory</button>
        </div>
      </div>
      <div id="${this.uid}-new" class="ui-mp__fold" ?data-open=${adding} .inert=${!adding}>
        <div class="ui-mp__clip">
          <div class="ui-mp__new">
            <textarea
              class="ui-mp__edit ui-mp__edit--new"
              .value=${this.newText}
              rows="1"
              placeholder="Something the assistant should remember…"
              aria-label="New memory"
              @input=${(e: Event) => {
                this.newText = (e.target as HTMLTextAreaElement).value;
                grow(e.target as HTMLTextAreaElement);
              }}
              @keydown=${(e: KeyboardEvent) => {
                if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
                  e.preventDefault();
                  this.saveAdd();
                } else if (e.key === "Escape") {
                  e.stopPropagation();
                  this.closeAdd();
                }
              }}
            ></textarea>
            ${this.scoped ? this.scopeRow("", (s) => (this.picked = { ...this.picked, "": s }), "Where the new memory applies") : nothing}
            <div class="ui-mp__new-row">
              <div
                class="ui-mp__cats"
                role="radiogroup"
                aria-label="Category of the new memory"
                @keydown=${(e: KeyboardEvent) => {
                  const next = radioStep(e, categories.indexOf(category), categories.length);
                  if (next < 0) return;
                  e.preventDefault();
                  this.newCat = categories[next];
                  (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[role='radio']")[next]?.focus();
                }}
              >
                ${categories.map(
                  (g) => html`<button type="button" role="radio" aria-checked=${category === g ? "true" : "false"} tabindex=${category === g ? 0 : -1} class="ui-mp__cat" @click=${() => (this.newCat = g)}>${g}</button>`,
                )}
              </div>
              <span class="ui-mp__acts ui-mp__acts--edit">
                <button type="button" class="ui-mp__text-btn" @click=${() => this.closeAdd()}>Cancel</button>
                <button type="button" class="ui-mp__text-btn ui-mp__text-btn--main" ?disabled=${!this.newText.trim()} @click=${() => this.saveAdd()}>Save</button>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  protected override render() {
    const look = this.resolvedLook;
    const clean = look === "clean";
    const icons = clean ? cleanIcons : standardIcons;
    const list = this.kept;
    const groups = this.groups;
    const present = this.present;
    const q = this.query.trim();
    const anyVisible = list.some((m) => this.shows(m) && !this.leaving[m.id]);
    const hotMemory = list.find((m) => m.id === this.hot) ?? null;
    const chips = [null, ...groups.filter((g) => list.some((m) => m.category === g))];
    const { total } = this.counts();
    const forgot = this.forgot;
    const failed = this.failed;
    const line = this.swapLine!;
    const out = this.swapOut;
    const setHold = (h: { hover?: boolean; focus?: boolean }) => (this.holdUndo = { ...this.holdUndo, ...h });

    // The tray (Standard) or the card's last row (Clean): counts, what you point at, and Undo after forgetting
    const foot = html`<div
      class="ui-mp__foot"
      @pointerenter=${() => setHold({ hover: true })}
      @pointerleave=${() => setHold({ hover: false })}
      @focusin=${() => setHold({ focus: true })}
      @focusout=${(e: FocusEvent) => !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null) && setHold({ focus: false })}
    >
      <span class="ui-mp__caption"><span class="ui-mp__swap">${out ? keyed(`out-${out.id}`, html`<span class="ui-mp__swap-item" data-out="" aria-hidden="true">${out.node}</span>`) : nothing}${keyed(line.id, html`<span class="ui-mp__swap-item">${line.node}</span>`)}</span></span>
      <span class="ui-mp__sr" role="status">${failed ? failed.text : forgot ? `Forgot “${forgot.memory.text}”. Undo is on the tray.` : this.consentSaid}</span>
      ${forgot
        ? keyed(`undo-${forgot.key}`, html`<button type="button" class="ui-mp__action ui-mp__action--undo" @click=${() => this.undo()}>${icons.undo}Undo</button>`)
        : this.actionLabel
          ? keyed("action", html`<button type="button" class="ui-mp__action" @click=${() => this.emit("tc-action", null)}>${this.actionLabel}${icons.arrow}</button>`)
          : nothing}
    </div>`;

    // The header (.tc-head): on the tray above the card in Standard, the card's first row in Clean
    const head = cardHead({
      icon: svg`<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"></path><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"></path><path d="M12 5v13"></path>`,
      title: this.heading,
      id: `${this.uid}-title`,
      aside: html`<span class="ui-mp__count" aria-hidden="true" data-roll="total">${total}</span>
          <button type="button" role="switch" aria-checked=${this.enabled ? "true" : "false"} aria-controls="${this.uid}-note" class="ui-mp__switch" @click=${() => this.setEnabled(!this.enabled)}>
            <span class="ui-mp__switch-label">Use memory</span>
            <span class="ui-mp__track" aria-hidden="true"><span class="ui-mp__knob"></span></span>
          </button>`,
    });

    return html`
      ${clean ? nothing : head}
      <div class="ui-mp__card">
        ${clean ? head : nothing}
        <div id="${this.uid}-note" class="ui-mp__fold" ?data-open=${!this.enabled} .inert=${this.enabled}>
          <div class="ui-mp__clip">
            <p class="ui-mp__note">${icons.info}<span>The assistant won't use or save memories in new chats. Nothing here is deleted.</span></p>
          </div>
        </div>
        ${this.filters(
          icons,
          chips,
          chips.map((c) => present.filter((m) => !c || m.category === c).length),
          hotMemory?.category ?? null,
        )}
        <div class="ui-mp__list" @pointerleave=${() => (this.hot = null)}>
          ${this.waitingPart()}
          ${this.groupsPart(groups, icons)}
          <div class="ui-mp__fold" ?data-open=${!anyVisible} .inert=${anyVisible}>
            <div class="ui-mp__clip">
              <p class="ui-mp__empty">${list.length === 0 ? "Nothing remembered yet" : q ? `No memory mentions “${q}”` : "No memories here"}</p>
            </div>
          </div>
        </div>
        ${this.newMemory(icons, groups.length ? groups : ["General"], this.addCategory)}
        ${this.personality()}
        ${clean ? foot : nothing}
      </div>
      ${!clean ? foot : nothing}
    `;
  }

  static override css = /* css */ `
:where([data-look="standard"], [data-look="standard"] *)[data-ui="mp"] {
  /* insets and hover fills: a light grey on the card, lighter than the card in dark mode */
  --tc-memory-panel-well: light-dark(#f4f4f5, #222225);
  box-sizing: border-box;
  width: 100%;
  max-width: 380px;
  min-width: 0;
  container-type: inline-size;
  /* A gray tray: the header on it, the white card, the line below */
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
/* Colors and motion as variables – override them on [data-ui="mp"] */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="mp"] {
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  box-sizing: border-box;
  width: 100%;
  max-width: 400px;
  min-width: 0;
  container-type: inline-size;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  font-weight: var(--tc-font-weight-regular);
  color: var(--tc-text-primary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="mp"] *, [data-ui="mp"] *::before, [data-ui="mp"] *::after { box-sizing: border-box; }
:where([data-ui="mp"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="mp"]) :is(p, h3, ul) { margin: 0; padding: 0; list-style: none; font: inherit; }
[data-ui="mp"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-mp__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="mp"] svg { display: block; flex: none; }
/* Text fields: the search box and the memory being edited show the field focus ring instead of an outline */
[data-ui="mp"] :is(input, textarea):focus-visible { outline: none; }
.ui-mp__search:focus-within, .ui-mp__item:has(.ui-mp__edit:focus) { box-shadow: var(--tc-field-shadow-focus); }
:where([data-look="clean"], [data-look="clean"] *):where([data-ui="mp"]) svg { display: block; flex: none; }
[data-ui="mp"] b { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__card { padding-top: var(--tc-space-2-5); border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
/* Everything that opens or goes does it the same quiet way: it unfolds or folds and fades, nothing travels */
/* Waiting for your OK: always shows its Keep and Don't keep */
.ui-mp__waiting { margin-bottom: var(--tc-space-1); padding-bottom: var(--tc-space-1); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="mp"] .ui-mp__group--waiting { display: flex; align-items: baseline; gap: var(--tc-space-1-5); color: var(--tc-status-warning-fg); }
.ui-mp__waiting-count { font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
[data-ui="mp"] .ui-mp__item--waiting { list-style: none; }
[data-ui="mp"] .ui-mp__item--waiting .ui-mp__acts--consent { opacity: 1; pointer-events: auto; visibility: visible; }
.ui-mp__fold { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows var(--tc-duration-slower) var(--tc-ease-move), opacity var(--tc-duration-base) var(--tc-ease-standard); }
.ui-mp__fold[data-open] { grid-template-rows: 1fr; opacity: 1; transition: grid-template-rows var(--tc-duration-slower) var(--tc-ease-move), opacity var(--tc-duration-slow) var(--tc-ease-standard) 80ms; }
.ui-mp__fold--row[data-leaving] { transition: grid-template-rows var(--tc-duration-slow) var(--tc-ease-move), opacity var(--tc-duration-base) var(--tc-ease-standard), filter var(--tc-duration-base) var(--tc-ease-standard); filter: blur(2px); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__glyph { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__glyph[data-solid] { fill: currentColor; stroke: none; }
/* One white card – the edge is a shadow, not a border */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__card { border-radius: var(--tc-radius-lg); background: var(--tc-surface-raised); box-shadow: var(--tc-shadow-raised); }
.ui-mp__clip { min-height: 0; overflow: hidden; }
/* ----- In the header's aside: the count and the switch ----- */
:where([data-look="standard"], [data-look="standard"] *).ui-mp__count { flex: none; min-width: 20px; height: 20px; padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-xs); background: var(--tc-memory-panel-well); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); text-align: center; color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__switch { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-2); height: 28px; padding: 0 var(--tc-space-0-5) 0 var(--tc-space-2); border-radius: var(--tc-radius-md); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__switch:hover { background: var(--tc-memory-panel-well); }
.ui-mp__track { position: relative; width: var(--tc-switch-w); height: var(--tc-switch-h); border-radius: var(--tc-switch-radius); background: var(--tc-switch-off); transition: background-color var(--tc-duration-moderate) var(--tc-ease-standard); }
.ui-mp__knob { position: absolute; top: calc((var(--tc-switch-h) - var(--tc-switch-knob)) / 2); left: calc((var(--tc-switch-h) - var(--tc-switch-knob)) / 2); width: var(--tc-switch-knob); height: var(--tc-switch-knob); border-radius: calc(var(--tc-switch-radius) - 2px); background: var(--tc-switch-knob-bg); box-shadow: var(--tc-shadow-control); transition: transform var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-mp__switch[aria-checked="true"] .ui-mp__track { background: var(--tc-switch-on); }
.ui-mp__switch[aria-checked="true"] .ui-mp__knob { transform: translateX(calc(var(--tc-switch-w) - var(--tc-switch-h))); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__note { display: flex; gap: var(--tc-space-2); margin: 0 var(--tc-space-3) var(--tc-space-2-5) !important; padding: var(--tc-space-2) var(--tc-space-2-5); border-radius: var(--tc-radius-lg); background: var(--tc-memory-panel-well); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__note svg { margin-top: var(--tc-space-0-5); color: var(--tc-text-muted); }
/* ----- Filters ----- */
:where([data-look="standard"], [data-look="standard"] *).ui-mp__filters { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--tc-space-1); padding: 0 var(--tc-space-2-5) var(--tc-space-2-5) var(--tc-space-3); }
/* ----- In the header's aside: the count and the switch ----- */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__count { flex: none; min-width: 20px; height: 18px; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-badge); background: var(--tc-fill-default); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); text-align: center; color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__switch { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-2); height: 28px; padding: 0 var(--tc-space-1-5) 0 var(--tc-space-2); border-radius: var(--tc-radius-sm); color: var(--tc-text-secondary); transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__switch:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
/* The note while memory is off: a soft gray fill, no stroke */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__note { display: flex; gap: var(--tc-space-2); margin: var(--tc-space-2-5) var(--tc-space-3) 0 var(--tc-space-4) !important; padding: var(--tc-space-2) var(--tc-space-2-5); border-radius: var(--tc-radius-md); background: var(--tc-fill-subtle); font-size: var(--tc-font-size-sm) !important; line-height: var(--tc-line-height-tight) !important; color: var(--tc-text-secondary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__note .ui-mp__glyph { color: var(--tc-icon-muted); }
/* ----- Filters: the button-switch look ----- */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__filters { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--tc-space-2); padding: 0 var(--tc-space-2-5) var(--tc-space-3) var(--tc-space-4); border-bottom: 0.5px solid var(--tc-border-default); transition: opacity var(--tc-duration-slow) var(--tc-ease-standard); }
.ui-mp__chips, .ui-mp__search { grid-area: 1 / 1; transition: opacity var(--tc-duration-base) var(--tc-ease-standard), filter var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chips { display: flex; gap: var(--tc-space-1); min-width: 0; margin: -2px -4px; padding: var(--tc-space-0-5) var(--tc-space-1); overflow-x: auto; scrollbar-width: none; mask-image: linear-gradient(90deg, #000 calc(100% - 14px), transparent); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chips { display: flex; gap: var(--tc-space-1); min-width: 0; margin: -3px; padding: var(--tc-space-1); overflow-x: auto; scrollbar-width: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chips[data-more],
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cats[data-more] { -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 24px), transparent); }
.ui-mp__chips::-webkit-scrollbar { display: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: 26px; padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-md); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip:hover { background: var(--tc-memory-panel-well); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1-5); padding: var(--tc-space-1) var(--tc-space-2-5); border-radius: var(--tc-radius-sm); box-shadow: inset 0 0 0 0.5px var(--tc-border-default); font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); white-space: nowrap; transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip:hover { background: var(--tc-fill-subtle); }
.ui-mp__chip[data-linked] { color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip[data-linked]:not([aria-checked="true"]) { background: var(--tc-memory-panel-well); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip[aria-checked="true"] { background: var(--tc-memory-panel-well); color: var(--tc-text-primary); box-shadow: inset 0 0 0 1px var(--tc-border-default); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip-count { font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__search { display: flex; align-items: center; gap: var(--tc-space-1-5); height: 28px; padding: 0 var(--tc-space-0-5) 0 var(--tc-space-2); border-radius: var(--tc-field-radius); background: var(--tc-field-bg-sunken); box-shadow: var(--tc-field-shadow); color: var(--tc-text-muted); opacity: 0; visibility: hidden; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__input { flex: 1; min-width: 0; height: 28px; margin: 0; padding: 0; border: 0; background: none; font: inherit; font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); outline: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__input::placeholder { color: var(--tc-text-placeholder); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip[aria-checked="true"] { background: var(--tc-fill-default); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip-count { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-regular); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip[aria-checked="true"] .ui-mp__chip-count { color: var(--tc-text-secondary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__search { display: flex; align-items: center; gap: var(--tc-space-1-5); height: 28px; padding: 0 var(--tc-space-0-5) 0 var(--tc-space-2); border-radius: var(--tc-field-radius); box-shadow: var(--tc-field-shadow); background: var(--tc-field-bg-sunken); color: var(--tc-icon-muted); opacity: 0; visibility: hidden; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__input { flex: 1; min-width: 0; height: 28px; margin: 0; padding: 0; border: 0; background: none; font: inherit; font-size: var(--tc-font-size-md); color: var(--tc-text-strong); caret-color: var(--tc-accent); outline: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__input::placeholder { color: var(--tc-text-placeholder); opacity: 1; }
.ui-mp__search .ui-mp__icon { width: 24px; height: 24px; }
.ui-mp__filters[data-searching] .ui-mp__chips { opacity: 0; filter: blur(2px); }
.ui-mp__filters[data-searching] .ui-mp__search { grid-area: 1 / 1 / 2 / 3; opacity: 1; visibility: visible; }
.ui-mp__filters[data-searching] .ui-mp__search-open { opacity: 0; visibility: hidden; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__search-open { grid-area: 1 / 2; transition: opacity var(--tc-duration-base) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
/* ----- List ----- */
:where([data-look="standard"], [data-look="standard"] *).ui-mp__list { max-height: var(--tc-memory-panel-max); padding: var(--tc-space-0-5) var(--tc-space-1-5) var(--tc-space-1-5); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--tc-fill-strong) transparent; border-top: 1px solid var(--tc-border-default); transition: opacity var(--tc-duration-slow) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__search-open { grid-area: 1 / 2; transition: opacity var(--tc-duration-base) var(--tc-ease-standard), background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
/* ----- List ----- */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__list { max-height: var(--tc-memory-panel-max); padding: var(--tc-space-0-5) var(--tc-space-1-5) var(--tc-space-1-5); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--tc-fill-strong) transparent; transition: opacity var(--tc-duration-slow) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__filters { transition: opacity var(--tc-duration-slow) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__group { padding: var(--tc-space-2-5) var(--tc-space-2) var(--tc-space-0-5); font-size: var(--tc-caption-font-size) !important; font-weight: var(--tc-caption-font-weight) !important; line-height: var(--tc-caption-line-height) !important; color: var(--tc-caption-color); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__item { padding: var(--tc-space-1-5) var(--tc-space-2) var(--tc-space-1); border-radius: var(--tc-radius-lg); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__item[data-hot],
:where([data-look="standard"], [data-look="standard"] *).ui-mp__item[data-editing] { background: var(--tc-memory-panel-well); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__group { padding: var(--tc-space-3) var(--tc-space-2-5) var(--tc-space-1); font-size: var(--tc-caption-font-size) !important; font-weight: var(--tc-caption-font-weight) !important; line-height: var(--tc-caption-line-height) !important; letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
/* The hovered row gets a soft wash – short and crisp, and gone when the pointer leaves */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item { padding: var(--tc-space-2) var(--tc-space-2-5) var(--tc-space-2); border-radius: var(--tc-radius-md); transition: background-color var(--tc-duration-instant) var(--tc-ease-decelerate), opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item[data-hot],
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item[data-editing] { background: var(--tc-fill-subtle); }
.ui-mp__text { color: var(--tc-text-primary); overflow-wrap: anywhere; transition: color var(--tc-duration-moderate) var(--tc-ease-standard); }
.ui-mp__item[data-paused] .ui-mp__text { color: var(--tc-text-muted); }
/* A change whose callback is still running */
.ui-mp__item[data-pending] .ui-mp__text { opacity: 0.6; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__meta { display: flex; align-items: center; gap: var(--tc-space-1-5); min-height: 24px; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__meta { display: flex; align-items: center; gap: var(--tc-space-1-5); min-height: 20px; margin-top: var(--tc-space-0-5); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-mp__source { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__tag { display: inline-flex; flex: none; align-items: center; height: 18px; padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-xs); background: var(--tc-fill-strong); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-secondary); opacity: 0; transform: scale(0.9); transition: opacity var(--tc-duration-base) var(--tc-ease-standard), transform var(--tc-duration-moderate) var(--tc-ease-move); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__dot { color: var(--tc-text-disabled); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__tag { display: inline-flex; flex: none; align-items: center; height: 18px; padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-badge); background: var(--tc-status-warning-bg); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); color: var(--tc-status-warning-fg); opacity: 0; transform: scale(0.9); transition: opacity var(--tc-duration-base) var(--tc-ease-standard), transform var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-mp__tag:not([data-on]) { position: absolute; visibility: hidden; }
.ui-mp__tag[data-on] { opacity: 1; transform: none; animation: ui-mp-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__acts { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-0-5); margin: -1px -4px -1px auto; opacity: 0; transition: opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__acts { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-0-5); margin: -4px -6px -4px auto; opacity: 0; transition: opacity var(--tc-duration-quick) var(--tc-ease-standard); }
.ui-mp__item:is([data-hot], :focus-within) .ui-mp__acts, .ui-mp__acts--edit { opacity: 1; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__icon { display: grid; flex: none; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__icon:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__icon--forget:hover { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__acts--edit { gap: var(--tc-space-1); margin-top: var(--tc-space-1); margin-right: -2px; margin-bottom: 0; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item[data-editing] { padding-bottom: var(--tc-space-2); }
/* Ghost icon button */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__icon { display: grid; flex: none; place-items: center; width: var(--tc-control-h-md); height: var(--tc-control-h-md); border-radius: var(--tc-control-radius-md); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard), opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__icon:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item .ui-mp__icon:hover { background: var(--tc-fill-default); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__item .ui-mp__icon--forget:hover { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-mp__icon-swap { display: grid; animation: ui-mp-in var(--tc-duration-moderate) var(--tc-ease-standard) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__text-btn { display: inline-flex; align-items: center; height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__text-btn:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
[data-ui="mp"] .ui-mp__text-btn--main { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
[data-ui="mp"] .ui-mp__text-btn--main:hover { background: var(--tc-action-primary-bg-hover); color: var(--tc-action-primary-fg); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__text-btn:disabled { cursor: default; opacity: 0.35; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__edit { display: block; width: 100%; min-height: 20px; margin: 0; padding: 0; border: 0; background: none; font: inherit; color: var(--tc-text-primary); resize: none; overflow: hidden; outline: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__edit::placeholder { color: var(--tc-text-placeholder); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__empty { padding: var(--tc-space-4-5) var(--tc-space-2) var(--tc-space-3); font-size: var(--tc-font-size-sm); text-align: center; color: var(--tc-text-muted); }
/* ----- New memory ----- */
:where([data-look="standard"], [data-look="standard"] *).ui-mp__bottom { padding: var(--tc-space-1) var(--tc-space-1-5) var(--tc-space-1-5); border-top: 1px solid var(--tc-border-default); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__add { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; height: 32px; padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-lg); font-size: var(--tc-font-size-md); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__add:hover { background: var(--tc-memory-panel-well); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__new { margin: var(--tc-space-0-5) 0 0; padding: var(--tc-space-2) var(--tc-space-2) var(--tc-space-1-5); border-radius: var(--tc-radius-lg); background: var(--tc-memory-panel-well); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__new-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--tc-space-1-5); margin-top: var(--tc-space-2); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__cats { display: flex; flex: 1 1 auto; flex-wrap: wrap; gap: var(--tc-space-1); min-width: 0; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__cat { display: inline-flex; align-items: center; height: 24px; padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-sm); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__cat:hover { color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__cat[aria-checked="true"] { background: var(--tc-surface-raised); color: var(--tc-text-primary); box-shadow: var(--tc-shadow-raised); }
/* ----- Tray ----- */
:where([data-look="standard"], [data-look="standard"] *).ui-mp__foot { display: flex; align-items: center; gap: var(--tc-space-2); min-height: 38px; padding: var(--tc-space-1) var(--tc-space-1) 0 var(--tc-space-2-5); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__caption { flex: 1; min-width: 0; overflow: hidden; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
/* Cancel: ghost text; Save: the dark chip */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__text-btn { display: inline-flex; flex: none; align-items: center; height: var(--tc-control-h-md); padding: 0 var(--tc-control-px-md); border-radius: var(--tc-control-radius-md); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); white-space: nowrap; transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__text-btn:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__text-btn:disabled { cursor: default; opacity: 0.3; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__edit { display: block; width: 100%; min-height: 20px; margin: 0; padding: 0; border: 0; background: none; font: inherit; color: var(--tc-text-strong); caret-color: var(--tc-accent); resize: none; overflow: hidden; outline: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__edit::placeholder { color: var(--tc-text-placeholder); opacity: 1; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__empty { padding: var(--tc-space-5) var(--tc-space-2) var(--tc-space-3-5); font-size: var(--tc-font-size-md); text-align: center; color: var(--tc-text-muted); }
/* ----- New memory ----- */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__bottom { padding: var(--tc-space-1-5); border-top: 0.5px solid var(--tc-border-default); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__add { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; height: 32px; padding: 0 var(--tc-space-2-5); border-radius: var(--tc-radius-sm); color: var(--tc-text-secondary); transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__add .ui-mp__glyph { color: var(--tc-icon-muted); transition: color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__add:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__add:hover .ui-mp__glyph { color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__new { padding: var(--tc-space-1-5) var(--tc-space-1) var(--tc-space-0-5) var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__new-row { display: flex; align-items: center; gap: var(--tc-space-2); margin-top: var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cats { display: flex; flex: 1 1 auto; gap: var(--tc-space-1); min-width: 0; margin: -3px; padding: var(--tc-space-1); overflow-x: auto; scrollbar-width: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cats::-webkit-scrollbar { display: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cat { display: inline-flex; flex: none; align-items: center; padding: var(--tc-space-1) var(--tc-space-2); border-radius: var(--tc-radius-sm); box-shadow: inset 0 0 0 0.5px var(--tc-border-default); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); white-space: nowrap; transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cat:hover { background: var(--tc-fill-subtle); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cat[aria-checked="true"] { background: var(--tc-fill-default); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__new .ui-mp__acts--edit { margin: 0; }
/* ----- The last row of the card ----- */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__foot { display: flex; align-items: center; gap: var(--tc-space-2); min-height: 44px; padding: 0 var(--tc-space-2) 0 var(--tc-space-4); border-top: 0.5px solid var(--tc-border-default); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__caption { flex: 1; min-width: 0; overflow: hidden; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-mp__swap { display: grid; min-width: 0; }
.ui-mp__swap-item { grid-area: 1 / 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; animation: ui-mp-swap-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
.ui-mp__swap-item[data-out] { animation: ui-mp-swap-out var(--tc-duration-base) var(--tc-ease-standard) both; }
.ui-mp__forgot { display: flex; min-width: 0; }
.ui-mp__flat { flex: none; white-space: pre; }
.ui-mp__quote { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); white-space: nowrap; animation: ui-mp-swap-in var(--tc-duration-slow) var(--tc-ease-standard) both; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action:hover { background: var(--tc-surface-raised); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action--undo { padding: 0 var(--tc-space-2) 0 var(--tc-space-2); background: var(--tc-action-secondary-bg); color: var(--tc-action-secondary-fg); box-shadow: var(--tc-action-secondary-shadow); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action:not(.ui-mp__action--undo) svg { transition: transform var(--tc-duration-base) var(--tc-ease-move); }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action:not(.ui-mp__action--undo):hover svg { transform: translateX(2px); }
/* The action button: ghost text with an arrow */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-md); padding: 0 var(--tc-space-1-5) 0 var(--tc-space-2-5); border-radius: var(--tc-control-radius-md); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); white-space: nowrap; animation: ui-mp-swap-in var(--tc-duration-slow) var(--tc-ease-standard) both; transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action .ui-mp__glyph { color: var(--tc-icon-muted); transition: transform var(--tc-duration-base) var(--tc-ease-move), color var(--tc-duration-instant) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action:not(.ui-mp__action--undo):hover .ui-mp__glyph { transform: translateX(2px); color: var(--tc-text-primary); }
/* Undo: the white button with the hairline shadow */
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action--undo { gap: var(--tc-space-1-5); padding: 0 var(--tc-space-2-5) 0 var(--tc-space-2); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); }
.ui-mp__action--undo:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
/* ----- Personality: the tone as a list of radio rows, the picked one's sample, and instructions ----- */
.ui-mp__persona { display: grid; gap: var(--tc-space-1); padding: var(--tc-space-0-5) var(--tc-space-1-5) var(--tc-space-2-5); border-top: var(--tc-hairline) solid var(--tc-border-default); }
[data-ui="mp"] .ui-mp__persona-title { padding-bottom: var(--tc-space-1); }
.ui-mp__tones { display: grid; gap: var(--tc-space-0-5); }
.ui-mp__tone { display: flex; align-items: flex-start; gap: var(--tc-space-2-5); width: 100%; padding: var(--tc-space-1-5) var(--tc-space-2); border-radius: var(--tc-radius-md); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-mp__tone:hover { background: var(--tc-fill-subtle); }
.ui-mp__tone[aria-checked="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1px var(--tc-border-selected); }
.ui-mp__tone-dot { position: relative; flex: none; width: var(--tc-space-3-5); height: var(--tc-space-3-5); margin-top: var(--tc-space-0-5); border-radius: var(--tc-radius-full); box-shadow: inset 0 0 0 1.5px var(--tc-border-strong); transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-mp__tone-dot::after { content: ""; position: absolute; inset: 3.5px; border-radius: var(--tc-radius-full); background: var(--tc-accent); transform: scale(0); transition: transform var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-mp__tone[aria-checked="true"] .ui-mp__tone-dot { box-shadow: inset 0 0 0 1.5px var(--tc-accent); }
.ui-mp__tone[aria-checked="true"] .ui-mp__tone-dot::after { transform: scale(1); }
.ui-mp__tone-text { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--tc-space-2); min-width: 0; }
.ui-mp__tone-label { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-mp__tone-desc { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-mp__tone[aria-checked="true"] .ui-mp__tone-desc { color: var(--tc-text-secondary); }
.ui-mp__sample { display: grid; gap: var(--tc-space-0-5); margin: var(--tc-space-1) var(--tc-space-2) 0 !important; padding: var(--tc-space-2) var(--tc-space-2-5) !important; border-left: 2px solid var(--tc-border-selected); font-size: var(--tc-font-size-sm) !important; line-height: var(--tc-line-height-snug) !important; color: var(--tc-text-secondary); }
.ui-mp__sample-label { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-mp__sample-text { color: var(--tc-text-primary); animation: ui-mp-swap-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
.ui-mp__instr-label { display: block; margin: var(--tc-space-2-5) var(--tc-space-2) 0; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-mp__instr { display: block; width: calc(100% - 2 * var(--tc-space-2)); min-height: calc(2 * var(--tc-field-h)); margin: var(--tc-space-1) var(--tc-space-2) 0; padding: var(--tc-space-1-5) var(--tc-field-px); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; font-size: var(--tc-field-font-size); line-height: var(--tc-line-height-normal); color: var(--tc-text-primary); resize: vertical; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-mp__instr:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-mp__instr:focus { box-shadow: var(--tc-field-shadow-focus); }
.ui-mp__instr::placeholder { color: var(--tc-text-placeholder); }
.ui-mp__instr-count { justify-self: end; margin-right: var(--tc-space-2); font-size: var(--tc-font-size-xs); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-mp__instr-count[data-full] { color: var(--tc-status-warning-fg); }
@media (forced-colors: active) {
  .ui-mp__tone[aria-checked="true"] { outline: 2px solid Highlight; }
  .ui-mp__tone-dot { border: 1px solid CanvasText; }
  .ui-mp__tone-dot::after { background: Highlight; }
}
@keyframes ui-mp-in { from { opacity: 0; transform: scale(0.9); } }
@keyframes ui-mp-swap-in { from { opacity: 0; filter: blur(2px); } }
@keyframes ui-mp-swap-out { from { opacity: 1; } to { opacity: 0; filter: blur(2px); } }
/* Narrow panels: chips drop their counts, so the filters fit */
@container (max-width: 340px) {
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip-count { display: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip { padding: 0 var(--tc-space-2); }
}
@media (pointer: coarse) {
:where([data-look="standard"], [data-look="standard"] *).ui-mp__acts { opacity: 1; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__icon { width: 32px; height: 32px; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__meta { min-height: 32px; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__chip,
:where([data-look="standard"], [data-look="standard"] *).ui-mp__text-btn { height: 32px; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__cat { height: 30px; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__switch,
:where([data-look="standard"], [data-look="standard"] *).ui-mp__add { height: 36px; }
:where([data-look="standard"], [data-look="standard"] *).ui-mp__action { height: 30px; }
}
/* Narrow panels: chips drop their counts, so the filters fit */
@container (max-width: 360px) {
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip-count { display: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__filters { padding-left: var(--tc-space-3-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__foot { padding-left: var(--tc-space-3-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__note { margin-left: var(--tc-space-3-5) !important; }
}
@container (max-width: 320px) {
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip { padding: var(--tc-space-1) var(--tc-space-2); }
}
/* Touch screens: actions always visible, taller targets */
@media (pointer: coarse) {
:where([data-look="clean"], [data-look="clean"] *).ui-mp__acts { opacity: 1; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__icon { width: 34px; height: 34px; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__acts { margin-top: -7px; margin-bottom: -7px; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__acts--edit { margin-top: var(--tc-space-1); margin-bottom: 0; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__chip { padding: var(--tc-space-1-5) var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__cat { padding: var(--tc-space-1) var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__text-btn,
:where([data-look="clean"], [data-look="clean"] *).ui-mp__action { height: 34px; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__switch,
:where([data-look="clean"], [data-look="clean"] *).ui-mp__add { height: 36px; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__search,
:where([data-look="clean"], [data-look="clean"] *).ui-mp__input { height: 34px; }
:where([data-look="clean"], [data-look="clean"] *).ui-mp__foot { min-height: 52px; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="mp"] *, [data-ui="mp"] *::before, [data-ui="mp"] *::after { animation: none !important; transition: none !important; }
}
` + memoryPanelPartsCss;
}

if (!customElements.get("tc-memory-panel")) customElements.define("tc-memory-panel", TcMemoryPanel);

declare global {
  interface HTMLElementTagNameMap {
    "tc-memory-panel": TcMemoryPanel;
  }
}
