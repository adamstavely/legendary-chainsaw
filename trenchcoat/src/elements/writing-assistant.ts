import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import "./chat-composer";
import type { ChatDictationSession } from "./chat-composer";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { OffScreenController } from "./internal/controllers";
import "./prompt-starters";
import type { PromptStarterPick } from "./prompt-starters";

/*
 * <tc-writing-assistant> – a compact AI chat card. A soft pink-violet-blue glow behind a welcome line and suggestions
 * (tc-prompt-starters), with the library's message box (tc-chat-composer) at the bottom: pick a suggestion, type, or
 * dictate – the heard words show in the field while you speak, and nothing is sent until you send it. Replies stream
 * in word by word. Dictation uses the browser's speech recognition where available; with `demo` (or
 * `speech="simulate"`) a short simulated take stands in. Clean is one white card with the gradient kept as a small
 * accent. The composer is set up for a small card: one model, no attachments, apps, project or approval.
 *
 *   <tc-writing-assistant .respond=${(message) => fetchReply(message)}></tc-writing-assistant>
 *
 * The conversation is `messages` and the composer's text is `draft`; every change fires a cancelable
 * `tc-messages-change` ({ messages }) or `tc-draft-change` ({ draft }) – call preventDefault() to keep control of the
 * value yourself.
 */

/** One message of the conversation */
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string };
export type ChatMessagesChange = { messages: ChatMessage[] };
export type ChatDraftChange = { draft: string };
export type WritingAssistantRespond = (message: string, context: { signal: AbortSignal; history: ChatMessage[] }) => string | Promise<string>;

const NO_MESSAGES: ChatMessage[] = [];
/** The composer's models: none, so it has no model switch to show */
const NO_MODELS: [] = [];
/* The header's icon: a sparkle with a small one beside it */
const headIcon = svg`<path d="M10 3.5c.5 3.6 2 5.1 5.6 5.6-3.6.5-5.1 2-5.6 5.6-.5-3.6-2-5.1-5.6-5.6 3.6-.5 5.1-2 5.6-5.6Z"></path><path d="M18 14v6M15 17h6"></path>`;

const sampleReply = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes("remind"))
    return "Hi team, just a friendly nudge: the report is due this Friday. If anything is holding you up, let me know today and we'll sort it out together. Thanks!";
  if (m.includes("shorter") || m.includes("short"))
    return "Here's a tighter version: “Thanks for the quick turnaround – the new draft reads much better. Let's ship it Friday.”";
  if (m.includes("tone"))
    return "I softened the opening and swapped the direct ask for a question, so it sounds friendly but still clear about the deadline.";
  if (m.includes("reply"))
    return "Hi Sam, thanks for the update! Thursday works for me – I'll bring the revised numbers so we can decide on the spot.";
  if (m.includes("email") || m.includes("polish"))
    return "I fixed two typos, split the long second paragraph and moved your main ask to the first line, so it's the first thing they read.";
  return "Got it. Here's a first draft – tell me if it should sound more formal, shorter or more playful, and I'll adjust it.";
};

// Warns once per page (not per instance) when the sample writer stands in for a missing `respond`
let warnedSampleReplies = false;
const warnSampleReplies = () => {
  if (warnedSampleReplies) return;
  warnedSampleReplies = true;
  console.warn(
    "WritingAssistant: no respond handler – simulating replies. Pass `demo` to keep the simulation, or `respond` to wire it up. The simulation will be off by default in the next major version.",
  );
};

// Minimal typing for the Web Speech API, which isn't in the DOM lib yet
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;
/** The browser's speech recognition, where it has one */
const speechRecognition = () => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** The composer's live dictation, on the browser's speech recognition: it listens until the composer's signal aborts
 *  (Use recording, Discard, removal); a blocked or missing microphone rejects, which the composer reports */
const browserDictation =
  (Ctor: RecognitionCtor) =>
  ({ onTranscript, onLevel, signal }: ChatDictationSession) =>
    new Promise<void>((resolve, reject) => {
      const rec = new Ctor();
      rec.lang = navigator.language || "en-US";
      rec.interimResults = true;
      rec.continuous = true;
      let final = "";
      rec.onresult = (e) => {
        let heard = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) final += r[0].transcript;
          else heard += r[0].transcript;
        }
        onTranscript(`${final}${heard}`);
        // No input level from the speech API: each result moves the trace
        onLevel(heard ? 0.8 : 0.4);
      };
      // No speech or a stop of our own just ends the take; anything else (no mic access, no service) is an error
      rec.onerror = (e) => (e.error === "no-speech" || e.error === "aborted" ? resolve() : reject(new Error(e.error)));
      rec.onend = () => resolve();
      signal.addEventListener("abort", () => rec.abort(), { once: true });
      try {
        rec.start();
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
/** Where the browser has no speech recognition (and the card isn't a demo): the composer says dictation didn't work */
const noDictation = () => Promise.reject(new Error("Speech recognition isn't supported in this browser."));

let instances = 0;

/**
 * A compact AI chat card with suggestions, the chat composer and dictation.
 * @tag tc-writing-assistant
 * @fires tc-messages-change - A message was added or the chat was reset ({ messages }: ChatMessagesChange, the whole conversation); cancelable
 * @fires tc-draft-change - The text in the composer changed ({ draft }: ChatDraftChange); cancelable
 */
export class TcWritingAssistant extends TcElement {
  static override ui = "wa";

  /** The assistant's name, in the header */
  @property() accessor name = "Quill";
  /** Short line under the name */
  @property() accessor tagline = "Your writing companion.";
  /** Big line on the welcome screen */
  @property() accessor greeting = "What should we write?";
  /** Suggestions on the welcome screen (tc-prompt-starters); choosing one sends it, → puts it in the composer to edit first */
  @property({ attribute: false }) accessor suggestions: string[] = ["Polish my email", "Make it shorter", "Fix the tone", "Draft a reply"];
  /** Text in the empty composer */
  @property() accessor placeholder = "Ask anything…";
  /**
   * Your answer for a message – return text or a promise of text. A rejected promise shows an error and lets the
   * message be sent again. `signal` aborts when the chat is reset or the element is removed. Without it a sample
   * writer answers (and warns once, unless `demo` is set). `history` is the conversation so far, ending with this message
   */
  @property({ attribute: false }) accessor respond: WritingAssistantRespond | undefined = undefined;
  /** The conversation. Changed by the element unless a tc-messages-change listener calls preventDefault() */
  @property({ attribute: false }) accessor messages: ChatMessage[] = NO_MESSAGES;
  /** Text in the composer. Changed by the element unless a tc-draft-change listener calls preventDefault() */
  @property() accessor draft = "";
  /** "auto" uses real speech recognition when the browser has it and shows an error otherwise (or plays the sample
   *  take with `demo`); "simulate" always plays a sample take */
  @property() accessor speech: "auto" | "simulate" = "auto";
  /** Demo mode: the sample writer answers without a warning, and dictation plays the sample take where the browser
   *  has no speech recognition */
  @property({ type: Boolean }) accessor demo = false;
  /** Sample sentence for simulated dictation */
  @property() accessor dictation = "Write a friendly reminder that the report is due on Friday";

  @state() private accessor busy = false;
  @state() private accessor error = "";
  /** What screen readers hear: "Writing…" while waiting, then the whole reply once it's in – never word by word */
  @state() private accessor said = "";
  /** The reply streaming in, and how many of its words show */
  @state() private accessor streamed: { id: string; words: number } | null = null;

  private readonly idBase = `ui-wa-tc${++instances}`;
  private nextId = 1;
  private timers: number[] = [];
  /** Bumped by reset and removal, so a reply that arrives afterwards is dropped */
  private run = 0;
  /** Aborts the reply on its way when the chat is reset or the element is removed */
  private pending: AbortController | null = null;
  /** Messages sent while a reply is on its way: the composer holds each (pending) until it goes */
  private queued: { go: () => void; drop: () => void }[] = [];
  private ro?: ResizeObserver;
  private observedList: HTMLElement | null = null;

  constructor() {
    super();
    // The typing dots loop – paused while the card is scrolled away
    new OffScreenController(this, () => this.busy);
  }

  private get list() {
    return this.querySelector<HTMLElement>(".ui-wa__messages");
  }

  private makeId() {
    return `${this.idBase}-${this.nextId++}`;
  }
  private later(fn: () => void, ms: number) {
    this.timers.push(window.setTimeout(fn, ms));
  }
  private focusComposer() {
    this.querySelector<HTMLTextAreaElement>("tc-chat-composer textarea")?.focus({ preventScroll: true });
  }
  private dropQueued() {
    const queued = this.queued;
    this.queued = [];
    queued.forEach((q) => q.drop());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.run++;
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.pending?.abort();
    this.pending = null;
    this.dropQueued();
    this.ro?.disconnect();
    this.ro = undefined;
    this.observedList = null;
    if (this.busy || this.streamed) {
      this.busy = false;
      this.streamed = null;
      this.said = "";
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) this.requestUpdate();
  }

  /* ---------- Values ---------- */

  private setMessages(next: ChatMessage[]) {
    if (this.emit<ChatMessagesChange>("tc-messages-change", { messages: next }, { cancelable: true })) this.messages = next;
  }

  /** The composer's text changed: it becomes `draft` unless a tc-draft-change listener prevents it – then the
   *  composer puts its text back too */
  private onDraft = (e: CustomEvent<{ value: string }>) => {
    e.stopPropagation();
    const next = e.detail.value;
    if (next === this.draft) return;
    if (this.emit<ChatDraftChange>("tc-draft-change", { draft: next }, { cancelable: true })) this.draft = next;
    else e.preventDefault();
  };

  /* ---------- Layout after each render ---------- */

  protected override updated(changed: PropertyValues) {
    // Keep the newest message in view
    if (changed.has("messages") || changed.has("streamed")) this.follow();
    // A message sent while the last reply was on its way goes once the reply is in
    if (changed.has("busy") && !this.busy) this.queued.shift()?.go();
    // When the composer grows and the chat gets shorter, the messages move up with it instead of being cut off
    const list = this.list;
    if (list !== this.observedList) {
      this.ro?.disconnect();
      this.ro = undefined;
      this.observedList = list;
      if (list && typeof ResizeObserver === "function") {
        let lastHeight = list.clientHeight;
        this.ro = new ResizeObserver(() => {
          if (list.clientHeight < lastHeight) list.scrollTop = list.scrollHeight;
          lastHeight = list.clientHeight;
        });
        this.ro.observe(list);
      }
    }
  }

  private follow() {
    this.list?.scrollTo({ top: this.list.scrollHeight, behavior: "smooth" });
  }

  /* ---------- Sending ---------- */

  /** The composer's onSend: while a reply is on its way the message waits in the composer (pending) and goes next */
  private onSend = (message: string): void | Promise<void> => {
    if (!this.busy) return void this.send(message);
    return new Promise<void>((resolve, reject) =>
      this.queued.push({
        go: () => {
          resolve();
          void this.send(message);
        },
        drop: () => reject(new Error("The chat was reset")),
      }),
    );
  };

  private async send(raw: string) {
    const text = raw.trim();
    if (!text || this.busy) return;
    this.error = "";
    const userMsg: ChatMessage = { id: this.makeId(), role: "user", text };
    const history = [...this.messages, userMsg];
    this.setMessages(history);
    this.busy = true;
    this.said = "Writing…";
    const current = this.run;
    const controller = new AbortController();
    this.pending = controller;
    const respond = this.respond;
    const answer = async () => {
      if (respond) return respond(text, { signal: controller.signal, history });
      if (!this.demo) warnSampleReplies();
      return sampleReply(text);
    };
    let reply: string;
    try {
      [reply] = await Promise.all([answer(), new Promise((r) => this.later(() => r(null), 700))]);
    } catch {
      if (this.pending === controller) this.pending = null;
      // The typing dots go and the composer is free again, so the message can be sent once more
      if (this.run === current) {
        this.busy = false;
        this.said = "";
        this.error = "Couldn't get a reply. Try again.";
      }
      return;
    }
    if (this.pending === controller) this.pending = null;
    if (this.run !== current) return;
    const id = this.makeId();
    this.setMessages([...this.messages, { id, role: "assistant", text: reply }]);
    const announce = () => (this.said = `${this.name}: ${reply}`);
    // Stream the reply in word by word
    const parts = reply.split(/\s+/);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.streamed = null;
      this.busy = false;
      announce();
      return;
    }
    this.streamed = { id, words: 1 };
    const next = () => {
      const s = this.streamed;
      if (!s || s.id !== id) return;
      if (s.words < parts.length) {
        this.streamed = { id, words: s.words + 1 };
        this.later(next, 38);
        return;
      }
      this.later(() => {
        this.streamed = null;
        this.busy = false;
        announce();
      }, 60);
    };
    this.later(next, 38);
  }

  /** The composer's dictation: the browser's speech recognition, or the composer's sample take (simulate, demo).
   *  Looked up when recording starts, so the composer isn't handed a new function on every render */
  private onDictate = (session: ChatDictationSession) => {
    const Ctor = speechRecognition();
    return Ctor ? browserDictation(Ctor)(session) : noDictation();
  };
  /** Whether the composer plays its sample take instead of calling onDictate */
  private get simulated() {
    return this.speech === "simulate" || (this.demo && !speechRecognition());
  }

  private reset() {
    this.run++;
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.pending?.abort();
    this.pending = null;
    this.dropQueued();
    this.setMessages(NO_MESSAGES);
    this.busy = false;
    this.error = "";
    this.said = "";
    this.streamed = null;
    // New chat hides itself – focus goes to the composer, where the next chat starts
    this.focusComposer();
  }

  /* ---------- Render ---------- */

  /** The header (.tc-head): on the tray in Standard, the card's first row in Clean; New chat at the right */
  private header(clean: boolean, chatting: boolean) {
    return cardHead({
      icon: headIcon,
      title: this.name,
      subtitle: this.tagline || undefined,
      aside: html`<button type="button" class="ui-wa__new" aria-label="New chat" @click=${() => this.reset()} tabindex=${chatting ? 0 : -1}>
        <svg viewBox="0 0 24 24" aria-hidden="true">${clean ? svg`<path d="M12 5v14M5 12h14"></path>` : svg`<path d="M12 5.5v13M5.5 12h13"></path>`}</svg>
      </button>`,
    });
  }

  /** The messages – the reply streaming in shows the words so far – or the welcome with the suggestions */
  private conversation(clean: boolean) {
    const messages = this.messages;
    const streamed = this.streamed;
    const typing = this.busy && !streamed && messages[messages.length - 1]?.role === "user";
    const shownText = (m: ChatMessage) => (streamed?.id === m.id ? m.text.split(/\s+/).slice(0, streamed.words).join(" ") : m.text);
    // Not a live region: the reply streams in word by word – the status region says it once, finished
    return messages.length > 0
      ? html`<div class="ui-wa__messages">
          ${repeat(messages, (m) => m.id, (m) => html`<p class=${`ui-wa__msg ui-wa__msg--${m.role}`} data-msg=${m.id}>${shownText(m)}</p>`)}
          ${typing
            ? html`<p class="ui-wa__msg ui-wa__msg--assistant ui-wa__typing" aria-hidden="true">${clean
                ? html`<span class="ui-wa__shimmer" data-text="Writing…" aria-hidden="true">Writing…</span>`
                : html`<i></i><i></i><i></i>`}</p>`
            : nothing}
        </div>`
      : html`<div class="ui-wa__welcome">
          <p class="ui-wa__greeting">${this.greeting}</p>
          <tc-prompt-starters
            look=${this.resolvedLook}
            heading="Try"
            .hints=${false}
            .items=${this.suggestions.map((text, i) => ({ id: `s${i}`, text }))}
            @tc-send=${(e: CustomEvent<PromptStarterPick>) => {
              e.stopPropagation();
              // The suggestions go with the welcome – focus moves to the composer first
              this.focusComposer();
              void this.send(e.detail.text);
            }}
            @tc-fill=${(e: CustomEvent<PromptStarterPick>) => {
              e.stopPropagation();
              this.onDraft(new CustomEvent("tc-value-change", { detail: { value: e.detail.text }, cancelable: true }));
              this.focusComposer();
            }}
          ></tc-prompt-starters>
        </div>`;
  }

  /** The prompt: the library's chat composer, set up for a small card – one model, no files, apps or approval */
  private composer() {
    return html`<tc-chat-composer
      class="ui-wa__composer"
      look=${this.resolvedLook}
      placeholder=${this.placeholder}
      .value=${this.draft}
      .models=${NO_MODELS}
      model-switcher="none"
      hide-attach
      hide-connect-apps
      hide-project
      hide-approval
      dictation=${this.dictation}
      .onDictate=${this.simulated ? undefined : this.onDictate}
      .onSend=${this.onSend}
      ?demo=${this.demo || this.speech === "simulate"}
      @tc-value-change=${this.onDraft}
      @tc-send=${(e: Event) => e.stopPropagation()}
    ></tc-chat-composer>`;
  }

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this.toggleAttribute("data-chat", this.messages.length > 0);
  }

  protected override render() {
    const clean = this.resolvedLook === "clean";
    const chatting = this.messages.length > 0;
    const glow = html`<div class="ui-wa__glow" aria-hidden="true">
      <span class="ui-wa__blob ui-wa__blob--pink"></span>
      <span class="ui-wa__blob ui-wa__blob--violet"></span>
      <span class="ui-wa__blob ui-wa__blob--blue"></span>
    </div>`;
    const errorLine = this.error ? html`<p class="ui-wa__error" role="alert">${this.error}</p>` : nothing;
    return html`
      <span class="ui-wa__sr" role="status">${this.said}</span>
      ${this.header(clean, chatting)}
      ${clean
        ? html`<div class="ui-wa__body">${glow}<div class="ui-wa__content">${this.conversation(clean)}</div>${errorLine}${this.composer()}</div>`
        : html`<div class="ui-wa__panel">${glow}<div class="ui-wa__body">${this.conversation(clean)}${errorLine}${this.composer()}</div></div>`}
    `;
  }

  static override css = /* css */ `
:where([data-look="standard"], [data-look="standard"] *)[data-ui="wa"] {
  --tc-writing-assistant-bubble-bg: light-dark(rgba(255, 255, 255, 0.85), rgba(42, 42, 45, 0.85));
  /* The library's gradient: Pro pink, violet and accent blue */
  --tc-writing-assistant-glow: 0.28;
  width: 100%;
  max-width: 380px;
  /* The gray tray: the header on it, the panel (the white card) under it */
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  color: var(--tc-text-primary);
  -webkit-font-smoothing: antialiased;
}
/* Colors and motion as variables – override them on [data-ui="wa"] */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="wa"] {
  /* the shimmer band over the label: brighter than --tc-shimmer, so it reads on light text in dark mode */
  --tc-writing-assistant-shimmer: light-dark(rgba(255, 255, 255, 0.82), #ffffff);
  /* The classic gradient: Pro pink, violet and accent blue – only a small accent here */
  --tc-writing-assistant-glow: 0.13;
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 380px;
  overflow: hidden;
  border-radius: var(--tc-radius-lg);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-shadow-raised);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  font-weight: var(--tc-font-weight-regular);
  color: var(--tc-text-primary);
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
[data-ui="wa"] *, [data-ui="wa"] *::before, [data-ui="wa"] *::after { box-sizing: border-box; }
:where([data-look="standard"], [data-look="standard"] *):where([data-ui="wa"]) .ui-wa__new { font: inherit; color: inherit; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="wa"] .ui-wa__new:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-wa__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* ---------- New chat, at the header's right ---------- */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__new {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: var(--tc-fill-default);
  color: var(--tc-text-secondary) !important;
  opacity: 0;
  transform: scale(0.8);
  pointer-events: none;
  transition: opacity var(--tc-duration-base) var(--tc-ease-standard), transform var(--tc-duration-slow) var(--tc-ease-move), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
:where([data-look="clean"], [data-look="clean"] *):where([data-ui="wa"]) .ui-wa__new {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
:where([data-look="clean"], [data-look="clean"] *):where([data-ui="wa"]) svg { display: block; flex: none; }
/* New chat: a ghost icon button that shows up once there's a conversation */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__new {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: var(--tc-radius-sm);
  color: var(--tc-icon-muted);
  opacity: 0;
  transform: scale(0.8);
  pointer-events: none;
  transition: opacity var(--tc-duration-base) var(--tc-ease-standard), transform var(--tc-duration-slow) var(--tc-ease-move), background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
[data-ui="wa"][data-chat] .ui-wa__new { opacity: 1; transform: none; pointer-events: auto; }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__new:hover { background: var(--tc-fill-hover); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__new svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
/* ---------- Panel with the glow ---------- */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__panel {
  position: relative;
  overflow: hidden;
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-on-tray);
  box-shadow: var(--tc-card-shadow);
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__glow { position: absolute; inset: 0; pointer-events: none; }
/* The glow sits in the lower part and keeps moving – clearly visible, never still */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(34px);
  opacity: var(--tc-writing-assistant-glow);
  animation: ui-wa-drift-a 6s ease-in-out 4 alternate;
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__blob--pink { left: -18%; top: 46%; width: 60%; height: 42%; background: var(--tc-tone-pink-solid); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__blob--violet { right: -16%; top: 36%; width: 56%; height: 44%; background: var(--tc-tone-violet-solid); animation-name: ui-wa-drift-b; animation-duration: 7s; }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__blob--blue { left: 22%; bottom: -16%; width: 64%; height: 42%; background: var(--tc-accent); animation-name: ui-wa-drift-c; animation-duration: 5.5s; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="wa"][data-chat] .ui-wa__blob { opacity: calc(var(--tc-writing-assistant-glow) * 0.6); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__body {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: var(--tc-space-4-5);
  height: max(440px, 27.5rem);
  padding: var(--tc-space-4-5) var(--tc-space-3-5) var(--tc-space-3-5);
}
/* Welcome */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__welcome { display: grid; gap: var(--tc-space-3-5); padding: 0 var(--tc-space-1); animation: ui-wa-in var(--tc-duration-slower) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__greeting {
  margin: 0;
  /* Display-sized on purpose: the welcome greeting is the panel's hero line, not its title */
  font-size: var(--tc-font-size-3xl);
  font-weight: var(--tc-font-weight-medium);
  line-height: var(--tc-line-height-display-sm);
  letter-spacing: var(--tc-tracking-tight);
  color: var(--tc-text-primary);
}
:where([data-look="clean"], [data-look="clean"] *).ui-wa__new:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__new svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
/* ---------- Body: content above, the prompt as the last row ---------- */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__body { position: relative; display: flex; flex-direction: column; height: max(440px, 27.5rem); overflow: hidden; border-top: 0.5px solid var(--tc-border-default); }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__content {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  overflow: hidden;
}
/* A faint glow in the lower part – it keeps drifting, and quiets down once you chat */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__glow { position: absolute; inset: 0; pointer-events: none; opacity: 1; transition: opacity var(--tc-duration-slowest) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="wa"][data-chat] .ui-wa__glow { opacity: 0.4; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(36px);
  opacity: var(--tc-writing-assistant-glow);
  animation: ui-wa-drift-a 6s ease-in-out 4 alternate;
}
:where([data-look="clean"], [data-look="clean"] *).ui-wa__blob--pink { left: -18%; top: 54%; width: 58%; height: 40%; background: var(--tc-tone-pink-solid); }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__blob--violet { right: -16%; top: 46%; width: 54%; height: 42%; background: var(--tc-tone-violet-solid); animation-name: ui-wa-drift-b; animation-duration: 7s; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__blob--blue { left: 22%; bottom: -22%; width: 62%; height: 40%; background: var(--tc-accent); animation-name: ui-wa-drift-c; animation-duration: 5.5s; }
/* Welcome */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__welcome { position: relative; display: grid; gap: var(--tc-space-3); padding: var(--tc-space-4); animation: ui-wa-in var(--tc-duration-slower) var(--tc-ease-move) both; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__greeting { margin: 0; font-size: var(--tc-font-size-lg-plus); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-loose); color: var(--tc-text-strong); }
/* Chat */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__messages {
  display: flex;
  flex-direction: column;
  gap: var(--tc-space-2);
  min-height: 0;
  margin: -4px -4px 0;
  padding: var(--tc-space-1);
  overflow-y: auto;
  scrollbar-width: none;
  /* Soft edges at the top and towards the prompt, so nothing ends in a hard cut */
  -webkit-mask-image: linear-gradient(transparent, #000 18px, #000 calc(100% - 16px), transparent);
  mask-image: linear-gradient(transparent, #000 18px, #000 calc(100% - 16px), transparent);
  padding-bottom: var(--tc-space-3-5);
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__msg {
  max-width: 86%;
  margin: 0;
  padding: var(--tc-space-2) var(--tc-space-3);
  font-size: var(--tc-font-size-md);
  line-height: 1.45;
  white-space: pre-wrap;
  animation: ui-wa-in var(--tc-duration-slow) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__msg--user { align-self: flex-end; border-radius: 18px 18px var(--tc-radius-sm) 18px; background: var(--tc-fill-default); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__msg--assistant {
  align-self: flex-start;
  border-radius: 18px 18px 18px var(--tc-radius-sm);
  background: var(--tc-writing-assistant-bubble-bg);
  box-shadow: 0 0 0 1px var(--tc-border-default);
  backdrop-filter: blur(10px);
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__typing { display: inline-flex; gap: var(--tc-space-1); padding: var(--tc-space-3) var(--tc-space-3-5); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__typing i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tc-text-muted);
  animation: ui-wa-dot 1s ease-in-out infinite;
}
:where([data-look="standard"], [data-look="standard"] *).ui-wa__typing i:nth-child(2) { animation-delay: var(--tc-duration-fast); }
:where([data-look="standard"], [data-look="standard"] *).ui-wa__typing i:nth-child(3) { animation-delay: var(--tc-duration-slow); }
/* A failed reply or dictation, said plainly above the prompt */
:where([data-look="standard"], [data-look="standard"] *).ui-wa__error { position: relative; margin: -10px var(--tc-space-1-5) 0; font-size: var(--tc-font-size-sm); line-height: 1.4; color: var(--tc-status-danger-fg); }
/* Chat */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__messages {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--tc-space-3);
  min-height: 0;
  padding: var(--tc-space-4) var(--tc-space-4) var(--tc-space-3-5);
  overflow-y: auto;
  scrollbar-width: none;
  /* Soft edges at the top and towards the prompt, so nothing ends in a hard cut */
  -webkit-mask-image: linear-gradient(transparent, #000 16px, #000 calc(100% - 12px), transparent);
  mask-image: linear-gradient(transparent, #000 16px, #000 calc(100% - 12px), transparent);
}
:where([data-look="clean"], [data-look="clean"] *).ui-wa__messages::-webkit-scrollbar { display: none; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__msg {
  max-width: 86%;
  margin: 0;
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  white-space: pre-wrap;
  overflow-wrap: break-word;
  color: var(--tc-text-primary);
  animation: ui-wa-in var(--tc-duration-slow) var(--tc-ease-move) both;
}
:where([data-look="clean"], [data-look="clean"] *).ui-wa__msg--user { align-self: flex-end; padding: var(--tc-space-1-5) var(--tc-space-2-5); border-radius: var(--tc-radius-lg); background: var(--tc-fill-default); }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__msg--assistant { align-self: flex-start; max-width: 94%; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__typing { color: var(--tc-text-muted); }
/* "Writing…": a dark band sweeps across a copy of the label */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__shimmer { position: relative; display: inline-block; }
:where([data-look="clean"], [data-look="clean"] *).ui-wa__shimmer::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--tc-writing-assistant-shimmer) 50%, transparent 62%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  animation: ui-wa-sweep 1.3s linear 3;
  pointer-events: none;
}
/* A failed reply or dictation, said plainly above the prompt */
:where([data-look="clean"], [data-look="clean"] *).ui-wa__error { position: relative; flex: none; margin: 0; padding: var(--tc-space-1) var(--tc-space-4) 0; font-size: var(--tc-font-size-md); line-height: 1.4; color: var(--tc-status-danger-fg); }
@keyframes ui-wa-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes ui-wa-sweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@keyframes ui-wa-dot { 0%, 100% { opacity: 0.3; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-2px); } }
@keyframes ui-wa-drift-a {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(55%, -22%) scale(1.25); }
  100% { transform: translate(20%, 14%) scale(0.85); }
}
@keyframes ui-wa-drift-b {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-55%, 24%) scale(0.85); }
  100% { transform: translate(-22%, -16%) scale(1.25); }
}
@keyframes ui-wa-drift-c {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-45%, -26%) scale(1.2); }
  100% { transform: translate(30%, -10%) scale(0.88); }
}
@media (prefers-reduced-motion: reduce) {
:where([data-look="standard"], [data-look="standard"] *).ui-wa__blob,
:where([data-look="standard"], [data-look="standard"] *).ui-wa__welcome,
:where([data-look="standard"], [data-look="standard"] *).ui-wa__msg,
:where([data-look="standard"], [data-look="standard"] *).ui-wa__typing i { animation: none; }
}
/* Narrow containers: a little less padding */
@container (max-width: 330px) {
:where([data-look="clean"], [data-look="clean"] *).ui-wa__welcome,
:where([data-look="clean"], [data-look="clean"] *).ui-wa__messages { padding-left: var(--tc-space-3); padding-right: var(--tc-space-3); }
}
/* Touch screens: taller hit targets */
@media (pointer: coarse) {
:where([data-look="clean"], [data-look="clean"] *).ui-wa__new { width: 34px; height: 34px; }
}
@media (prefers-reduced-motion: reduce) {
:where([data-look="clean"], [data-look="clean"] *).ui-wa__blob,
:where([data-look="clean"], [data-look="clean"] *).ui-wa__welcome,
:where([data-look="clean"], [data-look="clean"] *).ui-wa__msg,
:where([data-look="clean"], [data-look="clean"] *).ui-wa__shimmer::after { animation: none; }
}
/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) :where([data-look="standard"], [data-look="standard"] *)[data-ui="wa"] {
  --tc-writing-assistant-glow: 0.26; /* an opacity, not a colour */
}
/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) :where([data-look="clean"], [data-look="clean"] *)[data-ui="wa"] {
  --tc-writing-assistant-glow: 0.14; /* an opacity, not a colour */
}

/* Lit port: the looping animations (typing dots, the glow) pause while the card is scrolled away */
[data-ui="wa"][data-offscreen] * { animation-play-state: paused !important; }
`;
}

if (!customElements.get("tc-writing-assistant")) customElements.define("tc-writing-assistant", TcWritingAssistant);

declare global {
  interface HTMLElementTagNameMap {
    "tc-writing-assistant": TcWritingAssistant;
  }
}
