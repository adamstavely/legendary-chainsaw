import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { styleMap } from "lit/directives/style-map.js";
import { answerPassageCss, passageIcon, passagePreview, SourceViewer, type DocumentLoader, type PassageSource } from "./internal/answer-passage";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController, OnScreenController, rescueFocus } from "./internal/controllers";
import type { Look } from "./internal/look";
import { safeUrl } from "./internal/safe-url";
import { cloudMark, sparkleMark } from "./internal/answer-mark";
import { blockStarts, edgeOf, firstIndex, keyOf, paintWords, parse, plain, segmentsText, type Block, type Seg, type Token } from "./internal/answer-text";
import { adoptStyles } from "./internal/styles";
import "./message-actions";
import type { MessageActionKey, MessageFeedbackDetail } from "./message-actions";

/*
 * <tc-ai-answer> – the Lit port of src/components/ai-answer.tsx: an assistant's answer with its sources. The sources
 * pop in first, then the answer streams in word by word with citation chips. Hovering a chip previews its source,
 * lights up the matching card above and the sentence it ends; hovering a card lights up its chips and every sentence
 * that cites it. When it's done, tc-message-actions gives copy, regenerate and thumbs up / down with a reason, and
 * follow-up questions follow. The answer is plain text: blank lines make paragraphs, "- " makes a list, **bold**,
 * [1] or [1,3] cite sources – or `segments`, sentences that name the ids of the sources they rely on. Clean has no
 * tray – one white card that also holds the last row.
 *
 *   <tc-ai-answer question="Can I work from abroad?" .sources=${sources} answer="Yes [1]."></tc-ai-answer>
 *
 * Passage mode (it was tc-cited-answer): a source with a `quote` – or whose document the page gives in `documents` /
 * `loadDocument` – turns its chips into disclosures. A click unfolds the quoted passage in place (`preview`, with a
 * cancelable tc-preview-change) with the words that back the answer marked, Open source (tc-open-source; with
 * `open-handled` the link doesn't navigate), View in document and Copy quote. View in document (a cancelable
 * tc-source-open) opens a side sheet with the document scrolled to the passage and Previous / Next through every
 * passage cited from it. Those parts – .ui-ans__pv, .ui-ans__pv-quote, .ui-ans__pv-view, the viewer .ui-ans__viewer with
 * .ui-ans__vw-step, .ui-ans__vw-doc and .ui-ans__passage – are drawn by internal/answer-passage.ts.
 *
 * The typing is written straight to the DOM (data-on on each word): the element re-renders only when a new paragraph
 * or list item begins.
 *
 * Two states for when things go wrong. `interrupted` ({ reason: "stopped" | "network" | "length" }) keeps the text
 * written so far, says in words why it stopped, and offers Continue (tc-continue) and Retry (tc-retry). `unavailable`
 * ({ model, reason: "busy" | "down", retryAt, fallback }) shows that the model can't answer right now, when it will
 * try again – a countdown that keeps itself fresh, or follows `now` – with Try now and "Use <fallback>" (tc-retry).
 */

// The header icon: a speech bubble with a sparkle – an assistant's answer
const answerIcon = svg`<path d="M20 12.5a7.5 7.5 0 0 1-11.1 6.6L4 20l.9-4.4A7.5 7.5 0 1 1 20 12.5Z"></path><path d="M12.5 8.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z"></path>`;

export type AnswerSource = {
  /** Names the source for `segments`, `preview`, `documents` and the events – defaults to its number ("1" for the first) */
  id?: string;
  /** Headline of the page, message or document */
  title: string;
  /** Short name shown on the citation chip, e.g. "Notion" */
  name: string;
  /** Opens in a new tab */
  href?: string;
  /** A favicon or logo element, ideally square (cloned) */
  icon?: Element;
  /** A line about the source – shown in the hover preview */
  snippet?: string;
  /** Ready-to-show date, e.g. "Sep 12, 2026" – shown with the passage */
  date?: string;
  /** The passage the answer relies on: its chips then unfold it in place, with the words that back the answer marked */
  quote?: string;
  /** Words or phrases of the quote to mark. Without it, words the quote shares with the citing sentences are marked */
  highlight?: string[];
  /** Id of the full document the quote comes from, for View in document – sources that share one are its passages. Defaults to the source's id */
  document?: string;
};

/** A sentence (or part of one) of the answer, naming the sources it relies on – the alternative to [1] in `answer` */
export type AnswerSegment = {
  /** The text. Spaces at the start or end are kept outside the highlight */
  text: string;
  /** Ids of the sources this text relies on (a source's `id`, else its number) – one chip after the text */
  cite?: string[];
  /** Starts a new paragraph */
  paragraph?: boolean;
};
/** Loads a document's full text for View in document; the signal aborts when the viewer closes or moves on */
export type AnswerDocumentLoader = DocumentLoader;
/** tc-preview-change: the source whose passage is unfolded (null: closed) */
export type AnswerPreviewChange = { preview: string | null };
/** tc-open-source: Open source was pressed (or a source card clicked) */
export type AnswerOpenSource = { source: AnswerSource };
/** tc-source-open: the source whose document the viewer is about to show */
export type AnswerSourceOpen = { sourceId: string };

/** The reader's verdict: a thumb, and for a thumbs down the reason picked */
export type AnswerFeedback = { value: "up" | "down"; reason?: string };
/** Why an answer stopped part way: the reader stopped it, the connection dropped, or it hit the length limit */
export type AnswerInterruptReason = "stopped" | "network" | "length";
/** An answer that stopped before it finished – the text so far stays */
export type AnswerInterruption = {
  reason: AnswerInterruptReason;
  /** Your own words in place of the built-in sentence */
  message?: string;
};
/** The model can't answer right now */
export type AnswerUnavailable = {
  /** The model's name, e.g. "Atlas" – "The model" when left out */
  model?: string;
  /** Busy (overloaded, rate-limited) or down (not responding) – busy by default */
  reason?: "busy" | "down";
  /** When it will try again, epoch ms – a countdown shows until then */
  retryAt?: number;
  /** Another model to offer instead – "Use Nova" */
  fallback?: string;
  /** Your own words in place of the built-in sentence */
  message?: string;
};
/** tc-retry: which model to try (the same one, or the fallback), and from which state */
export type AnswerRetry = { model?: string; from: "interrupted" | "unavailable" };
/** tc-continue: the reason the answer had stopped */
export type AnswerContinue = { reason: AnswerInterruptReason };

type Phase = "reading" | "writing" | "done" | "stopped" | "unavailable";
type Pop = { ids: number[]; seg: number; left: number; top: number; width: number };

const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : typeof e === "string" && e ? e : "something went wrong");

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** The one monotonic clock: how long reading and writing took */
const elapsed = () => performance.now();
/** The one wall clock: the retry countdown, when the page gives no `now` */
const wallClock = () => Date.now();

const INTERRUPTED: Record<AnswerInterruptReason, { said: string; status: string }> = {
  stopped: { said: "You stopped this answer before it finished.", status: "Stopped before it finished" },
  network: { said: "The connection dropped before the answer finished.", status: "Connection lost" },
  length: { said: "The answer reached its length limit before it finished.", status: "Reached the length limit" },
};
/** "42 s", "2 min 5 s", "1 h 4 min" */
function waitText(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`;
}
/** The notice's icons, Lucide's circle-pause and clock (ISC) */
const pauseIcon = svg`<circle cx="12" cy="12" r="10"></circle><path d="M10 15V9M14 15V9"></path>`;
const clockIcon = svg`<circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path>`;

/* ---------- Icons ---------- */

/** Standard: 24px outlined icons. Clean: 16px solid shapes */
const glyph = (d: string, look: Look, solid = false) =>
  html`<svg viewBox=${look === "clean" ? "0 0 16 16" : "0 0 24 24"} class="ui-ans__glyph" ?data-solid=${look === "clean" && solid} aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
/** The follow-up questions' trailing arrow */
const arrowIcon: Record<Look, string> = {
  standard: "M5 12h14M13 6l6 6-6 6",
  clean: "M10.85 7.65a.5.5 0 0 1 0 .7L7.2 12a.5.5 0 0 1-.7-.7L9.79 8 6.5 4.7a.5.5 0 1 1 .7-.7l3.65 3.65Z",
};
/** The finished answer's actions, as tc-message-actions draws them */
const ACTIONS: MessageActionKey[] = ["copy", "regenerate", "feedback"];

const READ_MS = 700;
const CARD_MS = 90;
/** New words are shown in batches at most this often */
const REVEAL_MS = 50;

let uidSeq = 0;

/**
 * An assistant's answer with its sources, citation chips, the quoted passages behind them, actions, feedback and follow-up questions.
 * @tag tc-ai-answer
 * @fires tc-feedback-change - The verdict changes (a thumb, a reason, clearing it, a new answer starting over); detail `{ feedback: AnswerFeedback | null }`. Cancelable: preventDefault() keeps `feedback` as it is (controlled use)
 * @fires tc-feedback - A thumb up, or a thumbs down once its reason is sent; detail `{ value: "up" | "down", reason?: string }`
 * @fires tc-follow-up - A follow-up question was picked; detail `{ question: string }`
 * @fires tc-stop - Stop was pressed while writing; detail: null
 * @fires tc-copy - The answer is on the clipboard; detail `{ text: string }`
 * @fires tc-continue - Continue on an interrupted answer; detail `{ reason }` (AnswerContinue). Cancelable – prevented, `interrupted` stays; otherwise it clears and the element waits for more text
 * @fires tc-retry - Retry on an interrupted answer, or Try now / Use <fallback> while unavailable; detail `{ model?, from }` (AnswerRetry). Cancelable – prevented, the state stays; otherwise it clears and the answer starts over
 * @fires tc-preview-change - The unfolded passage changes; detail `{ preview: string | null }` (AnswerPreviewChange, null: closed). Cancelable: preventDefault() keeps `preview` as it is
 * @fires tc-open-source - Open source was pressed in a passage or the viewer, or a source card was clicked; detail `{ source: AnswerSource }`
 * @fires tc-source-open - View in document was pressed; detail `{ sourceId }` (AnswerSourceOpen). Cancelable – prevented, the viewer doesn't open (the page shows the document its own way)
 * @fires tc-action - The button named by `actionLabel` was pressed; detail: null
 */
export class TcAiAnswer extends TcElement {
  static override ui = "ans";

  /** The question above the answer */
  @property() accessor question = "";
  /** The sources the answer cites, numbered from 1 in the order given – [1] in the answer is the first */
  @property({ attribute: false }) accessor sources: AnswerSource[] = [];
  /** The answer text – may grow while `streaming` is set */
  @property() accessor answer = "";
  /** The answer as sentences that name the sources they rely on (by `id`) – used instead of `answer` when given */
  @property({ attribute: false }) accessor segments: AnswerSegment[] = [];
  /** More text is still coming from your model, keep the cursor going */
  @property({ type: Boolean }) accessor streaming = false;
  /** Stream the text in; false shows it at once */
  @property({ attribute: false }) accessor animated = true;
  /** Words per second while streaming in */
  @property({ type: Number }) accessor speed = 38;
  /** Follow-up questions offered under the finished answer */
  @property({ attribute: false }) accessor followUps: string[] = [];
  /** The verdict shown (null: none) */
  @property({ attribute: false }) accessor feedback: AnswerFeedback | null = null;
  /** Reasons offered after a thumbs down */
  @property({ attribute: false }) accessor feedbackReasons = ["Not accurate", "Wrong source", "Too long", "Out of date"];
  /** Leave out the built-in actions under a finished answer (copy, regenerate, thumbs and the status beside them) –
   *  for an app that puts its own row there, such as `tc-message-actions`. Stop still shows while the answer is written */
  @property({ type: Boolean, attribute: "hide-actions" }) accessor hideActions = false;
  /** Regenerate: may return a promise – a rejection shows in the last row, and Regenerate can be tried again */
  @property({ attribute: false }) accessor onRegenerate: (() => void | Promise<unknown>) | undefined = undefined;
  /** The answer stopped part way – the text so far stays, with why and Continue / Retry (null: it didn't) */
  @property({ attribute: false }) accessor interrupted: AnswerInterruption | null = null;
  /** The model can't answer right now – busy or down, when it tries again, Try now and a fallback (null: it can) */
  @property({ attribute: false }) accessor unavailable: AnswerUnavailable | null = null;
  /** The time for the retry countdown, epoch ms – the element keeps its own clock when unset */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** Pages the model read while searching – shown beside the source count once the answer is done */
  @property({ type: Number, attribute: "pages-read" }) accessor pagesRead: number | undefined = undefined;
  /** The source whose passage is unfolded (its `id`, else its number; null: closed) */
  @property({ attribute: false }) accessor preview: string | null = null;
  /** The app opens sources itself (it listens to tc-open-source): links don't navigate, and passages without a link get Open source too */
  @property({ type: Boolean, attribute: "open-handled" }) accessor openHandled = false;
  /** A button at the end of the last row that fires tc-action, e.g. "Follow up" */
  @property({ attribute: "action-label" }) accessor actionLabel = "";
  /** Full text of the sources' documents, by document id (a source's `document`, else its id) – turns on View in document */
  @property({ attribute: false }) accessor documents: Record<string, string> = {};
  /** Loads a document's full text when `documents` doesn't have it – turns on View in document for every source */
  @property({ attribute: false }) accessor loadDocument: AnswerDocumentLoader | undefined = undefined;

  /** @internal */
  @state() accessor run = 0;
  /** @internal */
  @state() accessor phase: Phase = "reading";
  /** @internal */
  @state() accessor seconds = 0;
  /** @internal */
  @state() accessor failed: string | null = null;
  /** @internal */
  @state() accessor copied = false;
  /** @internal */
  @state() accessor pop: Pop | null = null;
  /** @internal */
  @state() accessor hoverSource: number | null = null;
  /** @internal How far the typing has got, rounded to the paragraph – the only part that renders */
  @state() accessor visible = 0;
  /** @internal The element's own clock for the retry countdown */
  @state() accessor clock = 0;
  /** @internal While the passage folds away it keeps showing the last source */
  @state() accessor lastOpen: string | null = null;
  /** @internal The last Copy quote; `ok` is false when the clipboard refused it */
  @state() accessor quoteCopied: { id: number; key: string; ok: boolean } | null = null;

  private uid = `tc-ans-${++uidSeq}`;
  private screen = new OnScreenController(this);
  private parsed: { blocks: Block[]; total: number; segs: Seg[] } = { blocks: [], total: 0, segs: [] };
  private starts: number[] = [];
  private shown = 0;
  private progress = 0;
  private started = 0;
  private prevAnswer: string | null = null;
  private lastRun = -1;
  private feedbackRun = 0;
  private readTimer = 0;
  private copiedTimer = 0;
  private closeTimer = 0;
  private frame = 0;
  private loopKey = "";
  private clockTimer = 0;
  private quoteCopies = 0;
  private opener: HTMLElement | null = null;
  private cardRo?: { ro: ResizeObserver; card: HTMLElement; inner: HTMLElement };
  private readonly viewer = new SourceViewer(this, {
    uid: this.uid,
    sources: () => this.passageSources(),
    documents: () => this.documents,
    load: () => this.loadDocument,
    openHandled: () => this.openHandled,
    answerFor: (key) => this.citingText(this.indexOf(key)),
    onOpenSource: (e, key) => this.openSource(e, this.sources[this.indexOf(key)]),
  });

  constructor() {
    super();
    // Focus never drops to <body>: a folded passage gives it back to the chip that opened it, Stop gives way to the
    // actions (Copy), a new run sends it to Stop
    new FocusRescueController(this, (key) => {
      if (key === "preview" && this.lastOpen !== null) return this.returnTo(this.lastOpen);
      return this.querySelector<HTMLElement>(".ui-ma__btn") ?? this.querySelector<HTMLElement>(".ui-ans__stop");
    });
    this.addEventListener("mouseleave", () => (this.hoverSource = null));
  }

  override connectedCallback() {
    adoptStyles("ui-ans-passage", answerPassageCss, this.ownerDocument);
    super.connectedCallback();
    // Capture: the actions bar keeps its own Escape (it hides its tooltips) from bubbling
    document.addEventListener("keydown", this.onDocKey, true);
    this.addEventListener("keydown", this.onKeyDown);
    if (this.hasUpdated) {
      this.loopKey = "";
      this.requestUpdate();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.onDocKey, true);
    this.removeEventListener("keydown", this.onKeyDown);
    clearTimeout(this.readTimer);
    clearTimeout(this.copiedTimer);
    clearTimeout(this.closeTimer);
    clearInterval(this.clockTimer);
    this.clockTimer = 0;
    cancelAnimationFrame(this.frame);
    this.loopKey = "";
    this.cardRo?.ro.disconnect();
    this.cardRo = undefined;
  }

  /** The answer text in use: `segments` when given, else `answer` */
  private get text() {
    return this.segments.length ? segmentsText(this.segments, this.sources) : this.answer;
  }

  /** The source's index for its key (-1: none) */
  private indexOf(key: string | null | undefined) {
    return key == null ? -1 : this.sources.findIndex((s, i) => keyOf(s, i) === key);
  }

  /** @internal The unfolded passage: `preview` when it names a source with one */
  get openKey() {
    const i = this.indexOf(this.preview);
    return i >= 0 && this.hasPassage(i) ? this.preview : null;
  }

  private passageSource(s: AnswerSource, i: number): PassageSource {
    return { key: keyOf(s, i), title: s.title, site: s.name, url: s.href, date: s.date, quote: s.quote, highlight: s.highlight, icon: s.icon, document: s.document };
  }
  private passageSources() {
    return this.sources.map((s, i) => this.passageSource(s, i));
  }
  /** A source's chips unfold its passage when it has a quote, or its document can be shown */
  private hasPassage(i: number) {
    const s = this.sources[i];
    return !!s && (!!s.quote || this.viewer.canView(this.passageSource(s, i)));
  }
  /** The words of the sentences that cite a source */
  private citingText(i: number) {
    return this.parsed.segs
      .filter((seg) => seg.cites.has(i))
      .map((seg) => seg.text)
      .join(" ");
  }

  private get instant() {
    return !this.animated || reducedMotion();
  }

  private setFeedback(next: AnswerFeedback | null) {
    if (next === this.feedback) return;
    if (this.emit("tc-feedback-change", { feedback: next }, { cancelable: true })) this.feedback = next;
  }

  /** Writes the first `n` words to the DOM; renders only when a new paragraph begins */
  private show(n: number) {
    if (n !== this.shown) {
      this.shown = n;
      paintWords(this.querySelector(".ui-ans__answer"), n);
    }
    const edge = edgeOf(this.starts, n);
    if (edge !== this.visible) this.visible = edge;
  }

  private onDocKey = (e: KeyboardEvent) => {
    // Esc closes the hover preview wherever focus is, without moving it (WCAG 1.4.13)
    if (e.key === "Escape" && this.pop) this.pop = null;
  };

  /** Esc closes the unfolded passage and returns focus to what opened it (the viewer keeps its own Esc) */
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || this.viewer.viewing !== null) return;
    if (e.key === "Escape" && this.openKey !== null) {
      e.stopPropagation();
      this.closePreview();
    }
  };

  /* ---------- Lifecycle ---------- */

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    const text = this.text;
    if (changed.has("answer") || changed.has("segments") || changed.has("sources") || !this.hasUpdated) {
      this.parsed = parse(text, this.sources.length);
      this.starts = blockStarts(this.parsed.blocks);
    }
    const open = this.openKey;
    if (open !== null && open !== this.lastOpen) this.lastOpen = open;
    // A new answer (not just more of the same one) starts over; more of the same one after it finished is written on
    if (this.prevAnswer !== null && text !== this.prevAnswer) {
      if (!text.startsWith(this.prevAnswer)) {
        this.run++;
        this.failed = null;
      } else if (this.phase === "done" && this.progress < this.parsed.total) {
        if (this.instant) this.progress = Infinity;
        this.phase = "writing";
      }
    }
    this.prevAnswer = text;
    // Each run: read the sources, then write
    if (this.run !== this.lastRun) this.willUpdateRun();
    this.applyTrouble(changed);
    if (this.dataset.phase !== this.phase) this.dataset.phase = this.phase;
  }

  /** Interrupted: everything written so far shows at once and the answer stops. Unavailable: no answer, a notice */
  private applyTrouble(changed: PropertyValues<this>) {
    if (this.unavailable) {
      if (this.phase !== "unavailable") {
        clearTimeout(this.readTimer);
        this.phase = "unavailable";
      }
    } else if (changed.has("unavailable") && changed.get("unavailable")) {
      // The model is back: start over
      this.run++;
      this.willUpdateRun();
    }
    if (this.interrupted && !this.unavailable) {
      if (this.phase !== "stopped" || this.progress < this.parsed.total) {
        clearTimeout(this.readTimer);
        this.progress = this.parsed.total;
        this.show(this.parsed.total);
        if (this.phase !== "stopped") this.seconds = Math.max(0.1, Math.round((elapsed() - this.started) / 100) / 10);
        this.phase = "stopped";
      }
    } else if (changed.has("interrupted") && changed.get("interrupted") && this.phase === "stopped") {
      // Cleared: write on – more text may be streaming in
      this.phase = "writing";
    }
  }
  /** Starts a new run now (reading, then writing), as willUpdate does when `run` moves */
  private willUpdateRun() {
    this.lastRun = this.run;
    this.started = elapsed();
    this.progress = 0;
    this.show(0);
    if (this.feedbackRun !== this.run) {
      this.feedbackRun = this.run;
      this.setFeedback(null);
    }
    this.copied = false;
    this.pop = null;
    clearTimeout(this.readTimer);
    if (this.instant) {
      this.progress = Infinity;
      this.phase = "writing";
    } else {
      this.phase = "reading";
      this.readTimer = window.setTimeout(() => (this.phase = "writing"), this.sources.length ? READ_MS + this.sources.length * CARD_MS : 0);
    }
  }

  /** The retry countdown's clock: ticks each second while there's a `retryAt` and no `now` */
  private syncClock() {
    const want = !!this.unavailable?.retryAt && this.now === undefined && this.isConnected;
    if (want && !this.clockTimer) {
      this.clock = wallClock();
      this.clockTimer = window.setInterval(() => (this.clock = wallClock()), 1000);
    } else if (!want && this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = 0;
    }
  }

  protected override updated() {
    this.toggleAttribute("data-offscreen", !this.screen.onScreen);
    this.syncClock();
    // New text may regroup the paragraphs; newly rendered words start hidden until painted
    paintWords(this.querySelector(".ui-ans__answer"), this.shown);
    const edge = edgeOf(this.starts, this.shown);
    if (edge !== this.visible) this.visible = edge;
    this.writingLoop();
    // The card glides to its new height (Clean: only the content above the last row)
    const card = this.querySelector<HTMLElement>(this.resolvedLook === "clean" ? ".ui-ans__body" : ".ui-ans__card");
    const inner = this.querySelector<HTMLElement>(".ui-ans__inner");
    if (card && inner && (this.cardRo?.card !== card || this.cardRo.inner !== inner)) {
      this.cardRo?.ro.disconnect();
      const set = () => (card.style.height = `${inner.offsetHeight}px`);
      set();
      const ro = new ResizeObserver(set);
      ro.observe(inner);
      this.cardRo = { ro, card, inner };
    }
  }

  /** Writing: words appear at `speed`; waits for more text while `streaming` */
  private writingLoop() {
    const total = this.parsed.total;
    const key = this.phase === "writing" && this.isConnected ? `${total}|${this.streaming}|${this.speed}|${this.run}` : "";
    if (key === this.loopKey) return;
    this.loopKey = key;
    cancelAnimationFrame(this.frame);
    if (!key) return;
    let last = elapsed();
    let revealed = last;
    const tick = (now: number) => {
      this.progress = Math.min(total, this.progress + ((now - last) / 1000) * this.speed);
      last = now;
      if (now - revealed >= REVEAL_MS || this.progress >= total) {
        revealed = now;
        this.show(Math.floor(this.progress));
      }
      if (this.progress >= total) {
        // Caught up: done, or – while more text is streaming in – idle until it arrives
        if (!this.streaming) {
          this.seconds = Math.max(0.1, Math.round((elapsed() - this.started) / 100) / 10);
          this.phase = "done";
        }
        return;
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /* ---------- Actions ---------- */

  private openPop(ids: number[], el: HTMLElement, seg: number) {
    clearTimeout(this.closeTimer);
    const box = this.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const width = Math.min(300, box.width - 16);
    const left = Math.max(8, Math.min(box.width - width - 8, r.left - box.left + r.width / 2 - width / 2));
    this.pop = { ids, seg, left, top: r.bottom - box.top + 6, width };
  }
  private closePop = () => {
    clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => (this.pop = null), 140);
  };

  /** The actions bar copied the answer: say so, and tell the page */
  private onBarCopy = (e: CustomEvent<{ text?: string }>) => {
    e.stopPropagation();
    this.copied = true;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = window.setTimeout(() => (this.copied = false), 1800);
    this.emit("tc-copy", { text: e.detail.text ?? "" });
  };
  /** The actions bar's thumbs and reasons, as this element's verdict */
  private onBarFeedback = (e: CustomEvent<MessageFeedbackDetail>) => {
    e.stopPropagation();
    const { feedback: value, reason } = e.detail;
    if (!value) {
      this.setFeedback(null);
      return;
    }
    const next: AnswerFeedback = reason === undefined ? { value } : { value, reason };
    this.setFeedback(next);
    // A thumbs down is a verdict once its reason is sent
    if (value === "up" || reason !== undefined) this.emit("tc-feedback", next);
  };
  private stop() {
    const hadFocus = this.querySelector(".ui-ans__stop")?.contains(document.activeElement) ?? false;
    this.seconds = Math.max(0.1, Math.round((elapsed() - this.started) / 100) / 10);
    this.phase = "stopped";
    this.emit("tc-stop", null);
    // Stop gives way to the actions: focus goes to Copy once the bar has drawn its buttons
    if (hadFocus)
      void this.updateComplete.then(async () => {
        const bar = this.querySelector("tc-message-actions");
        await bar?.updateComplete;
        const active = document.activeElement;
        if (!active || active === document.body || active === this) bar?.querySelector<HTMLElement>(".ui-ma__btn")?.focus({ preventScroll: true });
      });
  }
  private regenerate() {
    this.run++;
    this.failed = null;
    let work: unknown;
    try {
      work = this.onRegenerate?.();
    } catch (e) {
      this.failed = messageOf(e);
      return;
    }
    if (work && typeof (work as Promise<unknown>).then === "function")
      (work as Promise<unknown>).then(undefined, (e: unknown) => {
        if (this.isConnected) this.failed = messageOf(e);
      });
  }
  private continueAnswer() {
    const reason = this.interrupted?.reason;
    if (!reason) return;
    if (this.emit("tc-continue", { reason } satisfies AnswerContinue, { cancelable: true })) this.interrupted = null;
  }
  private retry(from: AnswerRetry["from"], model?: string) {
    if (!this.emit("tc-retry", { model, from } satisfies AnswerRetry, { cancelable: true })) return;
    if (from === "interrupted") {
      this.interrupted = null;
      this.regenerate();
    } else this.unavailable = null;
  }

  /* ---------- Passages ---------- */

  private setPreview(next: string | null) {
    if (this.emit("tc-preview-change", { preview: next } satisfies AnswerPreviewChange, { cancelable: true })) this.preview = next;
  }
  private togglePreview(key: string, from: HTMLElement) {
    this.opener = from;
    this.pop = null;
    this.setPreview(this.openKey === key ? null : key);
  }
  /** Where focus goes when the passage of `key` folds: what opened it, else its first chip */
  private returnTo(key: string) {
    const back = this.opener;
    if (back?.isConnected && back.getAttribute("data-source") === key) return back;
    return this.querySelector<HTMLElement>(`.ui-ans__cite[data-source="${CSS.escape(key)}"]`);
  }
  private closePreview() {
    const was = this.openKey;
    if (was === null) return;
    this.setPreview(null);
    rescueFocus(this, [this.returnTo(was)]);
  }
  private openSource(e: Event, s: AnswerSource | undefined) {
    if (!s) return;
    if (this.openHandled) e.preventDefault();
    this.emit("tc-open-source", { source: s } satisfies AnswerOpenSource);
  }
  private viewSource(i: number) {
    const s = this.passageSource(this.sources[i], i);
    if (this.emit("tc-source-open", { sourceId: s.key } satisfies AnswerSourceOpen, { cancelable: true })) this.viewer.open(s);
  }
  private async copyQuote(i: number) {
    const s = this.sources[i];
    const text = `“${s.quote ?? s.title}” – ${s.title}, ${s.name}${s.href ? ` (${s.href})` : ""}`;
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Denied, or no clipboard at all (insecure page): no check, the status says so
      ok = false;
    }
    if (!this.isConnected) return;
    this.quoteCopied = { id: ++this.quoteCopies, key: keyOf(s, i), ok };
    clearTimeout(this.copiedTimer);
    this.copiedTimer = window.setTimeout(() => (this.quoteCopied = null), 1800);
  }

  /* ---------- Render ---------- */

  /** Whether a sentence lights up or steps back: the chip pointed at lights its sentence; a source card lights every
   *  sentence that cites it and the rest step back; an unfolded passage lights the sentences that cite it */
  private segState() {
    const { pop, hoverSource: hover } = this;
    const segs = this.parsed.segs;
    const open = this.indexOf(this.openKey);
    return (seg: number): "hl" | "dim" | undefined => {
      if (pop) return pop.seg === seg ? "hl" : undefined;
      if (hover !== null) return segs[seg]?.cites.has(hover) ? "hl" : "dim";
      return open >= 0 && segs[seg]?.cites.has(open) ? "hl" : undefined;
    };
  }

  private renderTokens(tokens: Token[], lit: Set<number>, state: (seg: number) => "hl" | "dim" | undefined) {
    const sources = this.sources;
    const pop = this.pop;
    const open = this.openKey;
    return tokens.map((t) => {
      if (t.kind === "word") {
        const st = state(t.seg);
        return html`<span class="ui-ans__w" data-i=${t.i} ?data-bold=${!!t.bold} ?data-hl=${st === "hl"} ?data-dim=${st === "dim"}>${t.text}</span>`;
      }
      const first = sources[t.ids[0]];
      // A chip whose source has a passage unfolds it
      const at = t.ids.find((id) => this.hasPassage(id));
      const key = at === undefined ? undefined : keyOf(sources[at], at);
      return html`<span class="ui-ans__w" data-i=${t.i}
        ><button
          type="button"
          class="ui-ans__cite"
          data-source=${ifDefined(key)}
          ?data-lit=${t.ids.some((id) => lit.has(id))}
          aria-expanded=${ifDefined(key === undefined ? undefined : open === key ? "true" : "false")}
          aria-controls=${ifDefined(key === undefined ? undefined : `${this.uid}-preview`)}
          aria-describedby=${ifDefined(pop && pop.ids === t.ids ? `${this.uid}-pop` : undefined)}
          @mouseenter=${(e: Event) => this.openPop(t.ids, e.currentTarget as HTMLElement, t.seg)}
          @mouseleave=${this.closePop}
          @focus=${(e: Event) => this.openPop(t.ids, e.currentTarget as HTMLElement, t.seg)}
          @blur=${this.closePop}
          @click=${(e: Event) => {
            const el = e.currentTarget as HTMLElement;
            if (key !== undefined) this.togglePreview(key, el);
            else if (this.pop?.ids === t.ids) this.pop = null;
            else this.openPop(t.ids, el, t.seg);
          }}
          @keydown=${(e: KeyboardEvent) => e.key === "Escape" && (this.pop = null)}
        >${first.name}${t.ids.length > 1 ? html`<span class="ui-ans__more">+${t.ids.length - 1}</span>` : nothing}<span class="ui-ans__sr">${` – ${t.ids.map((id) => sources[id].title).join("; ")}`}</span></button
      >${t.space ? " " : nothing}</span>`;
    });
  }

  private renderSources(lit: Set<number>) {
    const sources = this.sources;
    if (!sources.length) return nothing;
    const instant = this.instant;
    return keyed(
      `s${this.run}`,
      // With no link among the cards, the row itself takes focus so it can be scrolled from the keyboard
      html`<div class="ui-ans__sources" aria-label="Sources" role="list" tabindex=${ifDefined(sources.some((s) => safeUrl(s.href)) ? undefined : "0")}>
        ${sources.map((s, i) => {
          const inner = html`<span class="ui-ans__site">${s.icon ? html`<span class="ui-ans__favicon">${s.icon.cloneNode(true)}</span>` : nothing}<span class="ui-ans__site-name">${s.name}</span><span class="ui-ans__num">${i + 1}</span></span><span class="ui-ans__title">${s.title}</span>`;
          const style = styleMap({ animationDelay: instant ? "0ms" : `${120 + i * CARD_MS}ms` });
          const link = safeUrl(s.href);
          return html`<div role="listitem" class="ui-ans__source-wrap">
            ${link
              ? html`<a class="ui-ans__source" ?data-lit=${lit.has(i)} style=${style} href=${link} target="_blank" rel="noreferrer" @click=${(e: Event) => this.openSource(e, s)} @focus=${() => (this.hoverSource = i)} @blur=${() => (this.hoverSource = null)} @mouseenter=${() => (this.hoverSource = i)} @mouseleave=${() => (this.hoverSource = null)}>${inner}</a>`
              : html`<div class="ui-ans__source" ?data-lit=${lit.has(i)} style=${style} @mouseenter=${() => (this.hoverSource = i)} @mouseleave=${() => (this.hoverSource = null)}>${inner}</div>`}
          </div>`;
        })}
      </div>`,
    );
  }

  private renderAnswer(lit: Set<number>) {
    const { phase, visible, run } = this;
    const finished = phase === "done" || phase === "stopped";
    const state = this.segState();
    return html`<div class="ui-ans__answer" aria-busy=${finished ? "false" : "true"}>
      ${phase === "writing" && visible === 0 ? html`<p><span class="ui-ans__caret" aria-hidden="true"></span></p>` : nothing}
      ${phase === "stopped" && visible === 0 ? html`<p class="ui-ans__empty">Stopped before answering.</p>` : nothing}
      ${keyed(
        run,
        html`${this.parsed.blocks.map((b) =>
          firstIndex(b) >= visible
            ? nothing
            : b.kind === "p"
              ? html`<p>${this.renderTokens(b.tokens, lit, state)}</p>`
              : html`<ul>${b.items.map((item) => (item[0] && item[0].i < visible ? html`<li>${this.renderTokens(item, lit, state)}</li>` : nothing))}</ul>`,
        )}`,
      )}
    </div>`;
  }

  /** The passage that unfolds under the answer – there only when a source has one */
  private renderPassage() {
    if (!this.sources.some((_, i) => this.hasPassage(i))) return nothing;
    const open = this.openKey;
    const i = this.indexOf(open ?? this.lastOpen);
    const s = i >= 0 && this.hasPassage(i) ? this.passageSource(this.sources[i], i) : null;
    const copied = !!s && this.quoteCopied?.ok === true && this.quoteCopied.key === s.key;
    return html`<div id=${`${this.uid}-preview`} class="ui-ans__pv-fold" ?data-open=${open !== null} .inert=${open === null} role="region" aria-label=${s ? `Source ${i + 1}: ${s.site}` : "Source"}>
      <div class="ui-ans__pv-clip">
        ${s
          ? keyed(
              s.key,
              passagePreview({
                source: s,
                look: this.resolvedLook,
                number: i + 1,
                answer: this.citingText(i),
                copied,
                openHandled: this.openHandled,
                canView: this.viewer.canView(s),
                onClose: () => this.closePreview(),
                onOpen: (e) => this.openSource(e, this.sources[i]),
                onView: () => this.viewSource(i),
                onCopy: () => void this.copyQuote(i),
              }),
            )
          : nothing}
      </div>
    </div>`;
  }

  /** The countdown's words: "Trying again in 42 s." – or "Trying again now…" once it's due */
  private retryText(u: AnswerUnavailable) {
    if (u.retryAt === undefined) return "";
    const left = u.retryAt - (this.now ?? this.clock);
    return left > 500 ? `Trying again in ${waitText(left)}.` : "Trying again now…";
  }
  private unavailableSaid(u: AnswerUnavailable) {
    if (u.message) return u.message;
    const who = u.model || "The model";
    return u.reason === "down" ? `${who} isn't responding right now.` : `${who} is busy right now.`;
  }

  private renderNotice() {
    const u = this.unavailable;
    const i = this.interrupted;
    if (u) {
      const retry = this.retryText(u);
      return html`<div class="ui-ans__notice" data-kind="unavailable" role="group" aria-labelledby=${`${this.uid}-notice`}>
        <svg class="ui-ans__notice-icon" viewBox="0 0 24 24" aria-hidden="true">${clockIcon}</svg>
        <p class="ui-ans__notice-text" id=${`${this.uid}-notice`}>
          <span>${this.unavailableSaid(u)}</span>${retry ? html` <span class="ui-ans__notice-when">${retry}</span>` : nothing}
        </p>
        <div class="ui-ans__notice-actions">
          <button type="button" class="ui-ans__notice-btn" data-primary data-action="try-now" @click=${() => this.retry("unavailable", u.model)}>Try now</button>
          ${u.fallback ? html`<button type="button" class="ui-ans__notice-btn" data-action="fallback" @click=${() => this.retry("unavailable", u.fallback)}>Use ${u.fallback}</button>` : nothing}
        </div>
      </div>`;
    }
    if (i) {
      return html`<div class="ui-ans__notice" data-kind="interrupted" data-reason=${i.reason} role="group" aria-labelledby=${`${this.uid}-notice`}>
        <svg class="ui-ans__notice-icon" viewBox="0 0 24 24" aria-hidden="true">${pauseIcon}</svg>
        <p class="ui-ans__notice-text" id=${`${this.uid}-notice`}>${i.message ?? INTERRUPTED[i.reason]?.said ?? INTERRUPTED.stopped.said}</p>
        <div class="ui-ans__notice-actions">
          <button type="button" class="ui-ans__notice-btn" data-primary data-action="continue" @click=${() => this.continueAnswer()}>Continue</button>
          <button type="button" class="ui-ans__notice-btn" data-action="retry" @click=${() => this.retry("interrupted")}>Retry</button>
        </div>
      </div>`;
    }
    return nothing;
  }

  private renderFooter(status: string) {
    if (this.phase === "unavailable") return nothing;
    const look = this.resolvedLook;
    const finished = this.phase === "done" || this.phase === "stopped";
    const actions = finished && !this.hideActions;
    const cta = finished && this.actionLabel;
    if (finished && !actions && !cta) return nothing;
    return html`<div class="ui-ans__foot">
      ${!finished
        ? html`<button type="button" class="ui-ans__stop" data-focus-key="stop" @click=${() => this.stop()}><span class="ui-ans__stop-icon" aria-hidden="true"></span>Stop</button>`
        : actions
          ? html`<tc-message-actions
              class="ui-ans__actions"
              .look=${look}
              label="Answer actions"
              .quiet=${false}
              .text=${plain(this.text, this.sources)}
              .actions=${ACTIONS}
              .feedback=${this.feedback?.value ?? null}
              .reasons=${this.feedbackReasons}
              .onRegenerate=${() => this.regenerate()}
              @tc-copy=${this.onBarCopy}
              @tc-feedback=${this.onBarFeedback}
            ></tc-message-actions>`
          : html`<span class="ui-ans__actions"></span>`}
      ${actions
        ? keyed(
            status,
            html`<span class="ui-ans__status" aria-hidden="true">${status.startsWith("Answered in ")
              ? html`<span class="ui-ans__status-lead">Answered in </span>${status.slice("Answered in ".length)}`
              : status}</span>`,
          )
        : nothing}
      ${cta ? html`<button type="button" class="ui-ans__cta" @click=${() => this.emit("tc-action", null)}>${this.actionLabel}${passageIcon("arrow", look)}</button>` : nothing}
    </div>`;
  }

  private renderPop() {
    const pop = this.pop;
    if (!pop) return nothing;
    return html`<div
      id=${`${this.uid}-pop`}
      role="tooltip"
      class="ui-ans__pop"
      style=${styleMap({ left: `${pop.left}px`, top: `${pop.top}px`, width: `${pop.width}px` })}
      @mouseenter=${() => clearTimeout(this.closeTimer)}
      @mouseleave=${this.closePop}
    >
      ${pop.ids.map((id) => {
        const s = this.sources[id];
        return html`<a class="ui-ans__pop-item" href=${ifDefined(safeUrl(s.href))} target="_blank" rel="noreferrer" tabindex="-1">
          <span class="ui-ans__site">${s.icon ? html`<span class="ui-ans__favicon">${s.icon.cloneNode(true)}</span>` : nothing}<span class="ui-ans__site-name">${s.href ? s.href.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] : s.name}</span><span class="ui-ans__num">${id + 1}</span></span>
          <span class="ui-ans__pop-title">${s.title}</span>
          ${s.snippet && pop.ids.length === 1 ? html`<span class="ui-ans__snippet">${s.snippet}</span>` : nothing}
        </a>`;
      })}
    </div>`;
  }

  protected override render() {
    const look = this.resolvedLook;
    const clean = look === "clean";
    const { phase, failed } = this;
    const finished = phase === "done" || phase === "stopped";
    const vote = this.feedback?.value ?? null;
    const reason = this.feedback?.reason ?? null;
    const lit = new Set(this.pop ? this.pop.ids : this.hoverSource !== null ? [this.hoverSource] : []);
    const quote = this.quoteCopied ? (this.quoteCopied.ok ? "Quote copied" : "Couldn't copy the quote") : "";
    const interrupted = this.interrupted ? (INTERRUPTED[this.interrupted.reason] ?? INTERRUPTED.stopped) : null;
    // How the answer ended – what the status region says (the actions bar announces its own copy and feedback)
    const result = phase === "stopped" ? (interrupted ? interrupted.status : "Stopped") : `Answered in ${this.seconds}s`;
    const status =
      quote ||
      (this.copied
        ? "Copied"
        : failed
          ? `Couldn't regenerate: ${failed}`
          : vote === "up" || reason
            ? "Thanks for the feedback"
            : vote === "down"
              ? "What went wrong?"
              : result);
    const unavailable = this.unavailable;
    const label =
      phase === "unavailable"
        ? `Waiting for ${unavailable?.model || "the model"}`
        : phase === "reading"
          ? `Reading ${this.sources.length} sources`
          : phase === "writing"
            ? "Writing"
            : "Answer";
    const count = this.sources.length;
    const meta = finished && this.pagesRead !== undefined ? `${count} ${count === 1 ? "source" : "sources"} · ${this.pagesRead} ${this.pagesRead === 1 ? "page" : "pages"} read` : "";
    // Said once per change: a copied quote, the trouble in words, else how the answer ended
    const spoken =
      quote ||
      (unavailable ? this.unavailableSaid(unavailable) : finished && !failed ? (this.interrupted ? (this.interrupted.message ?? interrupted!.said) : result) : "");

    const content = html`<div class="ui-ans__inner">
      ${unavailable ? nothing : this.renderSources(lit)}
      <div class="ui-ans__label">
        ${clean ? sparkleMark : cloudMark(this.uid)}
        ${keyed(label, html`<span class="ui-ans__label-text">${label}${!finished && !unavailable ? html`<span class="ui-ans__shine" aria-hidden="true"><span>${label}</span></span>` : nothing}</span>`)}
        ${meta ? html`<span class="ui-ans__meta">${meta}</span>` : nothing}
      </div>
      ${unavailable ? nothing : this.renderAnswer(lit)}
      ${unavailable ? nothing : this.renderPassage()}
      ${this.renderNotice()}
      ${phase === "done" && this.followUps.length
        ? html`<div class="ui-ans__follow">
            <span class="ui-ans__follow-label">Related</span>
            ${this.followUps.map(
              (q, i) => html`<button type="button" class="ui-ans__follow-item" style=${styleMap({ animationDelay: `${this.instant ? 0 : 80 + i * 60}ms` })} @click=${() => this.emit("tc-follow-up", { question: q })}>
                <span>${q}</span>${glyph(arrowIcon[look], look, true)}
              </button>`,
            )}
          </div>`
        : nothing}
    </div>`;
    const footer = this.renderFooter(status);
    // The question is the card's title; with no question there's no header
    const head = this.question ? cardHead({ icon: answerIcon, title: this.question }) : nothing;

    return html`
      ${clean ? html`<div class="ui-ans__card">${head}<div class="ui-ans__body">${content}</div>${footer}</div>` : html`${head}<div class="ui-ans__card">${content}</div>${footer}`}
      <span class="ui-ans__sr" role="status">${spoken}</span>
      <span class="ui-ans__sr" role="alert">${finished && failed ? `Couldn't regenerate: ${failed}` : ""}</span>
      ${this.renderPop()}
      ${this.viewer.rendered ? this.viewer.render(look) : nothing}
    `;
  }

  static override css = /* css */ `
/* Colors and motion as variables – override them on [data-ui="ans"] */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"] {
  /* the shimmer band over the label: brighter than --tc-shimmer, so it reads on light text in dark mode */
  --tc-ai-answer-shimmer: light-dark(rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.95));
  --tc-ai-answer-source-ring-lit: light-dark(#cfcfd3, #4a4a50);
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  display: grid;
  width: 100%;
  max-width: 640px;
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-sunken);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-lg);
  line-height: 1.5;
  color: var(--tc-text-secondary);
  -webkit-font-smoothing: antialiased;
}
/* Colors and motion as variables – override them on [data-ui="ans"] */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"] {
  /* the shimmer band over the label: brighter than --tc-shimmer, so it reads on light text in dark mode */
  --tc-ai-answer-shimmer: light-dark(rgba(255, 255, 255, 0.82), #ffffff);
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  display: grid;
  width: 100%;
  max-width: 640px;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  font-weight: var(--tc-font-weight-regular);
  color: var(--tc-text-primary);
  -webkit-font-smoothing: antialiased;
}
[data-ui="ans"] *, [data-ui="ans"] *::before, [data-ui="ans"] *::after { box-sizing: border-box; }
:where([data-ui="ans"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where([data-ui="ans"]) svg { display: block; flex: none; }
[data-ui="ans"] button:focus-visible,
[data-ui="ans"] a:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
/* Source cards sit in a scroller that would clip an outside ring */
[data-ui="ans"] .ui-ans__source:focus-visible { outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-ans__sources:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-ans__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* The white card */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__card {
  overflow: hidden;
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-card-shadow);
  transition: height var(--tc-duration-slow) var(--tc-ease-move);
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__inner { display: flow-root; padding: 22px var(--tc-space-6) var(--tc-space-5); }
/* The question leads the answer: deliberately a step above the card-title size in Standard */
/* Sources: a row of small cards that scrolls sideways */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__sources {
  display: flex;
  gap: var(--tc-space-2);
  margin: 0 -24px;
  padding: 0 var(--tc-space-6) var(--tc-space-0-5);
  overflow-x: auto;
  scroll-padding: 0 24px;
  scrollbar-width: none;
  -webkit-mask: linear-gradient(90deg, transparent, #000 16px, #000 calc(100% - 24px), transparent);
  mask: linear-gradient(90deg, transparent, #000 16px, #000 calc(100% - 24px), transparent);
}
/* One white card – the edge is a shadow, not a border */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__card {
  overflow: hidden;
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-card-shadow);
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__body { overflow: hidden; transition: height var(--tc-duration-slow) var(--tc-ease-move); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__inner { display: flow-root; padding: var(--tc-space-5) var(--tc-space-5) var(--tc-space-4); }
/* Sources: small white cards in a row that scrolls sideways */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__sources {
  display: flex;
  gap: var(--tc-space-2);
  margin: 0 -20px;
  padding: var(--tc-space-0-5) var(--tc-space-5) var(--tc-space-1);
  overflow-x: auto;
  scroll-padding: 0 20px;
  scrollbar-width: none;
  -webkit-mask: linear-gradient(90deg, transparent, transparent 6px, #000 20px, #000 calc(100% - 120px), transparent calc(100% - 20px));
  mask: linear-gradient(90deg, transparent, transparent 6px, #000 20px, #000 calc(100% - 120px), transparent calc(100% - 20px));
}
.ui-ans__sources::-webkit-scrollbar { display: none; }
.ui-ans__source-wrap { flex: none; display: flex; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__source {
  display: flex;
  flex-direction: column;
  gap: var(--tc-space-1-5);
  width: 172px;
  padding: var(--tc-space-2-5) var(--tc-space-3) var(--tc-space-3);
  border-radius: var(--tc-radius-xl);
  background: var(--tc-fill-default);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-base) var(--tc-ease-standard);
  animation: ui-ans-card var(--tc-duration-slower) var(--tc-ease-move) both;
}
a:where([data-look="standard"], [data-look="standard"] *).ui-ans__source:hover { background: var(--tc-fill-hover); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__source[data-lit] { box-shadow: inset 0 0 0 1.5px var(--tc-ai-answer-source-ring-lit); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__site { display: flex; align-items: center; gap: var(--tc-space-1-5); min-width: 0; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__source {
  display: flex;
  flex-direction: column;
  gap: var(--tc-space-1);
  width: 168px;
  padding: var(--tc-space-2) var(--tc-space-2-5) var(--tc-space-2);
  border-radius: var(--tc-radius-md);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-shadow-raised);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-base) var(--tc-ease-standard);
  animation: ui-ans-card-clean var(--tc-duration-slower) var(--tc-ease-move) both;
}
a:where([data-look="clean"], [data-look="clean"] *).ui-ans__source:hover { background: var(--tc-fill-subtle); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__source[data-lit] { background: var(--tc-fill-subtle); box-shadow: var(--tc-shadow-raised-hover); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__site { display: flex; align-items: center; gap: var(--tc-space-1-5); min-width: 0; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); }
.ui-ans__site-name { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__num { flex: none; font-size: var(--tc-font-size-xs); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__favicon {
  display: grid;
  flex: none;
  width: 16px;
  height: 16px;
  overflow: hidden;
  border-radius: var(--tc-radius-xs);
  box-shadow: 0 0 0 1px light-dark(rgba(0, 0, 0, 0.06), rgba(255, 255, 255, 0.08));
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__num { flex: none; font-size: var(--tc-font-size-2xs); line-height: var(--tc-line-height-tight); font-weight: var(--tc-font-weight-medium); letter-spacing: var(--tc-tracking-caps); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__favicon {
  display: grid;
  flex: none;
  width: 14px;
  height: 14px;
  overflow: hidden;
  border-radius: var(--tc-radius-xs);
  box-shadow: 0 0 0 0.5px light-dark(rgba(0, 0, 0, 0.1), rgba(255, 255, 255, 0.14));
}
.ui-ans__favicon svg { width: 100%; height: 100%; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-size: var(--tc-font-size-sm);
  line-height: 1.4;
  color: var(--tc-text-primary);
}
/* "Reading 6 sources" → "Writing" → "Answer" */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__label { display: flex; align-items: center; gap: var(--tc-space-2); margin: var(--tc-space-5) 0 var(--tc-space-2-5); font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__mark { width: 27px; height: 24px; margin: -3px -1px -3px -2px; overflow: visible; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__mark {
  /* Reversed for dark mode: deep at the top, brighter at the bottom, a dark glow inside the edge; the eyes stay white */
  --tc-ai-answer-mark-top: light-dark(#7ccbff, #1a4f9e);
  --tc-ai-answer-mark-bottom: light-dark(#2f8fea, #3d9cf0);
  --tc-ai-answer-mark-glow: light-dark(#ffffff, #081a36);
  --tc-ai-answer-mark-edge: light-dark(#b3dcff, #173866);
  --tc-ai-answer-mark-eye-top: #ffffff;
  --tc-ai-answer-mark-eye-bottom: #d6f0ff;
  --tc-ai-answer-mark-eye-shade: rgba(30, 140, 230, 0.3);
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__mark-edge { fill: var(--tc-ai-answer-mark-edge); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__mark-eye-shade { stroke: var(--tc-ai-answer-mark-eye-shade); }
/* The eyes: look around, blink and wink once done; scan while reading; follow the lines while writing */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__eyes { animation: ui-ans-look 7s ease-in-out 2; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__eye { transform-box: fill-box; transform-origin: center; animation: ui-ans-blink 7s ease-in-out 2; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__eye-r { animation-name: ui-ans-blink-r; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"][data-phase="reading"] .ui-ans__eyes { animation: ui-ans-scan var(--tc-duration-shimmer) ease-in-out infinite; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"][data-phase="writing"] .ui-ans__eyes { animation: ui-ans-follow 1.9s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
@keyframes ui-ans-look {
  0%, 26% { transform: none; }
  32%, 44% { transform: translate(-12px, 1px); }
  50%, 62% { transform: translate(12px, -2px); }
  68%, 100% { transform: none; }
}
@keyframes ui-ans-blink {
  0%, 16%, 21%, 100% { transform: none; }
  18.5% { transform: scaleY(0.1); }
}
@keyframes ui-ans-blink-r {
  0%, 16%, 21%, 84%, 93%, 100% { transform: none; }
  18.5% { transform: scaleY(0.1); }
  87%, 90% { transform: scaleY(0.1); }
}
@keyframes ui-ans-scan {
  0%, 100% { transform: translate(-11px, 1px); }
  50% { transform: translate(11px, 1px); }
}
@keyframes ui-ans-follow {
  0% { transform: translate(-10px, 5px); }
  82% { transform: translate(10px, 5px); }
  100% { transform: translate(-10px, 5px); }
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-medium);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-strong);
}
/* "Reading 6 sources" → "Writing" → "Answer" */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__label { display: flex; align-items: center; gap: var(--tc-space-1-5); margin: var(--tc-space-4) 0 var(--tc-space-1-5); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__mark { width: 16px; height: 16px; fill: var(--tc-accent); overflow: visible; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__mark path { transform-box: fill-box; transform-origin: center; }
/* While it works the big sparkle breathes and the small one twinkles */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="reading"] .ui-ans__mark-big,
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="writing"] .ui-ans__mark-big { animation: ui-ans-breathe var(--tc-duration-shimmer) ease-in-out infinite; }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="reading"] .ui-ans__mark-small,
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="writing"] .ui-ans__mark-small { animation: ui-ans-twinkle var(--tc-duration-shimmer) ease-in-out infinite; }
.ui-ans__label-text { position: relative; animation: ui-ans-fade var(--tc-duration-slow) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"][data-phase="reading"] .ui-ans__label-text,
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"][data-phase="writing"] .ui-ans__label-text { color: var(--tc-text-muted); }
/* The answer */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__answer { font-size: var(--tc-font-size-lg-plus); line-height: 1.65; color: var(--tc-text-secondary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__answer p { margin: 0 0 var(--tc-space-3); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__answer ul { margin: 0 0 var(--tc-space-3); padding: 0 0 0 var(--tc-space-5); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__answer li { margin: 0 0 var(--tc-space-1-5); padding-left: var(--tc-space-0-5); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="done"] .ui-ans__label-text,
:where([data-look="clean"], [data-look="clean"] *)[data-ui="ans"][data-phase="stopped"] .ui-ans__label-text { color: var(--tc-text-secondary); }
/* The answer */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__answer { font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__answer p { margin: 0 0 var(--tc-space-2); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__answer ul { margin: 0 0 var(--tc-space-2); padding: 0 0 0 var(--tc-space-4-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__answer li { margin: 0 0 var(--tc-space-1); padding-left: var(--tc-space-0-5); }
.ui-ans__answer li::marker { color: var(--tc-text-disabled); }
.ui-ans__answer > :last-child { margin-bottom: 0; }
.ui-ans__empty { color: var(--tc-text-muted); }

/* ----- The notice: an answer that stopped part way, or a model that can't answer right now ----- */
.ui-ans__notice {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: var(--tc-space-2) var(--tc-space-2-5);
  margin-top: var(--tc-space-3);
  padding: var(--tc-space-3);
  border-radius: var(--tc-radius-md);
  background: var(--tc-fill-default);
  animation: ui-ans-notice var(--tc-duration-moderate) var(--tc-ease-move) both;
}
.ui-ans__notice-icon { width: 16px; height: 16px; margin-top: var(--tc-space-0-5); fill: none; stroke: var(--tc-text-muted); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__notice-icon { stroke-width: 1.5; }
.ui-ans__notice-text { margin: 0; font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); }
.ui-ans__notice-when { font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-ans__notice-actions { grid-column: 2; display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); }
.ui-ans__notice-btn {
  display: inline-flex;
  align-items: center;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  white-space: nowrap;
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-ans__notice-btn:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-ans__notice-btn[data-primary] { background: var(--tc-action-primary-bg); box-shadow: none; color: var(--tc-action-primary-fg); }
.ui-ans__notice-btn[data-primary]:hover { background: var(--tc-action-primary-bg-hover); }
@keyframes ui-ans-notice { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
@media (forced-colors: active) {
  .ui-ans__notice { border: 1px solid CanvasText; }
  .ui-ans__notice-icon { stroke: CanvasText; }
}
.ui-ans__w { animation: ui-ans-word var(--tc-duration-slower) var(--tc-ease-move) both; }
/* Words are rendered ahead of the typing and shown by it (data-on); the caret follows the last one shown */
.ui-ans__w:not([data-on]) { display: none; }
[data-ui="ans"][data-phase="writing"] .ui-ans__w[data-caret]::after { content: ""; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__w[data-bold] { font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__caret,
:where([data-look="standard"][data-phase="writing"]) .ui-ans__w[data-caret]::after {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: var(--tc-space-1);
  border-radius: 50%;
  background: var(--tc-text-primary);
  vertical-align: 0.05em;
  animation: ui-ans-pulse var(--tc-duration-reveal-slow) ease-in-out infinite;
}
/* Citation chips */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__cite {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1);
  height: 20px;
  margin: 0 1px 0 var(--tc-space-1);
  padding: 0 var(--tc-space-2);
  border-radius: var(--tc-radius-sm);
  background: var(--tc-fill-default);
  font-size: var(--tc-font-size-xs);
  font-weight: var(--tc-font-weight-medium);
  line-height: 1;
  color: var(--tc-text-muted);
  vertical-align: 0.12em;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
  animation: ui-ans-chip var(--tc-duration-slower) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__cite:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__cite[data-lit] { background: var(--tc-surface-inverse); color: var(--tc-text-on-inverse); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__w[data-bold] { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-strong); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__caret,
:where([data-look="clean"][data-phase="writing"]) .ui-ans__w[data-caret]::after {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-left: var(--tc-space-1);
  border-radius: 1.5px;
  background: var(--tc-accent);
  vertical-align: 0.1em;
  animation: ui-ans-pulse-clean var(--tc-duration-reveal-slow) ease-in-out infinite;
}
/* Citation chips: the gray tab look; the linked one gets a touch darker */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__cite {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1);
  height: var(--tc-pill-h);
  margin: 0 1px 0 var(--tc-space-1);
  padding: 0 var(--tc-pill-px);
  border-radius: var(--tc-pill-radius);
  background: var(--tc-fill-default);
  box-shadow: inset 0 0 0 0.5px var(--tc-border-default);
  font-size: var(--tc-pill-font-size);
  font-weight: var(--tc-font-weight-medium);
  line-height: 1;
  color: var(--tc-text-secondary);
  vertical-align: 0.1em;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
  animation: ui-ans-chip var(--tc-duration-slower) var(--tc-ease-move) both;
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__cite:hover,
:where([data-look="clean"], [data-look="clean"] *).ui-ans__cite[data-lit] { background: var(--tc-fill-strong); color: var(--tc-text-primary); }
/* The open passage's chip: the selected fill with a ≥ 3:1 ring */
.ui-ans__cite[aria-expanded="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1px var(--tc-border-selected); color: var(--tc-accent-text); }
/* The sentence a chip ends lights up; pointing at a source card, sentences that don't cite it step back – muted, still readable */
.ui-ans__w { border-radius: var(--tc-radius-xs); -webkit-box-decoration-break: clone; box-decoration-break: clone; transition: background-color var(--tc-duration-base) var(--tc-ease-standard), color var(--tc-duration-base) var(--tc-ease-standard); }
.ui-ans__w[data-hl] { background: var(--tc-accent-highlight); color: var(--tc-text-primary); }
.ui-ans__w[data-dim] { color: var(--tc-text-muted); }
/* "+2" in the chip's own colour – opacity took it below 4.5:1 */
.ui-ans__more { font-variant-numeric: tabular-nums; }
/* Preview of the cited source */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pop {
  position: absolute;
  z-index: var(--tc-z-dropdown);
  display: grid;
  gap: var(--tc-space-0-5);
  padding: var(--tc-space-1-5);
  border-radius: var(--tc-menu-radius);
  background: var(--tc-menu-bg);
  box-shadow: var(--tc-menu-shadow);
  animation: ui-ans-pop var(--tc-duration-base) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pop-item { display: grid; gap: var(--tc-space-1); padding: var(--tc-space-2) var(--tc-space-2-5) var(--tc-space-2-5); border-radius: var(--tc-menu-item-radius); color: inherit; text-decoration: none; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pop-item[href]:hover { background: var(--tc-fill-default); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pop-title { font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); line-height: 1.4; color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__snippet {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  font-size: var(--tc-font-size-sm);
  line-height: 1.5;
  color: var(--tc-text-muted);
}
/* Follow-up questions */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow { display: grid; margin-top: var(--tc-space-5); padding-top: var(--tc-space-3-5); border-top: var(--tc-hairline) solid var(--tc-divider); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow-label { padding-bottom: var(--tc-space-1); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-muted); animation: ui-ans-fade var(--tc-duration-slow) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tc-space-3);
  min-height: 40px;
  padding: var(--tc-space-2) 0;
  border-bottom: var(--tc-hairline) solid var(--tc-divider);
  text-align: left;
  color: var(--tc-text-primary);
  animation: ui-ans-fade var(--tc-duration-slower) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow-item:last-child { border-bottom: 0; padding-bottom: 0; }
/* Preview of the cited source */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pop {
  position: absolute;
  z-index: var(--tc-z-dropdown);
  display: grid;
  gap: var(--tc-space-0-5);
  padding: var(--tc-menu-padding);
  border-radius: var(--tc-menu-radius);
  background: var(--tc-menu-bg);
  box-shadow: var(--tc-menu-shadow);
  animation: ui-ans-pop var(--tc-duration-base) var(--tc-ease-move) both;
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pop-item { display: grid; gap: var(--tc-space-0-5); padding: var(--tc-space-2) var(--tc-space-2-5) var(--tc-space-2); border-radius: var(--tc-menu-item-radius); color: inherit; text-decoration: none; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pop-item[href]:hover { background: var(--tc-fill-subtle); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pop-title { font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); color: var(--tc-text-strong); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__snippet {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  font-size: var(--tc-font-size-sm);
  line-height: var(--tc-line-height-tight);
  color: var(--tc-text-secondary);
}
/* Follow-up questions */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__follow { display: grid; margin-top: var(--tc-space-4); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__follow-label {
  padding-bottom: var(--tc-space-1);
  font-size: var(--tc-caption-font-size);
  font-weight: var(--tc-caption-font-weight);
  line-height: var(--tc-caption-line-height);
  letter-spacing: var(--tc-caption-tracking);
  text-transform: var(--tc-caption-transform);
  color: var(--tc-caption-color);
  animation: ui-ans-fade var(--tc-duration-slow) var(--tc-ease-move) both;
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__follow-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tc-space-3);
  min-height: 32px;
  padding: var(--tc-space-1-5) 0;
  border-top: var(--tc-hairline) solid var(--tc-divider);
  text-align: left;
  color: var(--tc-text-primary);
  animation: ui-ans-fade var(--tc-duration-slower) var(--tc-ease-move) both;
}
.ui-ans__follow-item .ui-ans__glyph { color: var(--tc-icon-muted); transition: transform var(--tc-duration-base) var(--tc-ease-move), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow-item:hover .ui-ans__glyph { color: var(--tc-text-primary); transform: translateX(3px); }
/* The tray below the card: the actions bar (its feedback row unfolds under it), the status and the action */
.ui-ans__foot { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: start; column-gap: var(--tc-space-3); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__foot { min-height: 42px; padding: var(--tc-space-2) var(--tc-space-2) var(--tc-space-2) var(--tc-space-1-5); }
.ui-ans__foot > :not(.ui-ans__actions) { align-self: start; display: inline-flex; align-items: center; min-height: var(--tc-control-h-sm); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__foot > :not(.ui-ans__actions) { min-height: var(--tc-control-h-md); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__follow-item:hover .ui-ans__glyph { color: var(--tc-text-primary); transform: translateX(2px); }
/* The last row inside the card */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__foot {
  min-height: 44px;
  padding: var(--tc-space-1-5) var(--tc-space-3) var(--tc-space-1-5) var(--tc-space-2);
  border-top: var(--tc-hairline) solid var(--tc-divider);
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__glyph { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__glyph { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__glyph[data-solid] { fill: currentColor; stroke: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__status { font-size: var(--tc-font-size-sm); white-space: nowrap; color: var(--tc-text-muted); animation: ui-ans-fade var(--tc-duration-moderate) var(--tc-ease-move) both; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__status { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); white-space: nowrap; color: var(--tc-text-muted); animation: ui-ans-fade var(--tc-duration-moderate) var(--tc-ease-move) both; }
@container (max-width: 330px) {
  .ui-ans__status-lead { display: none; }
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__stop {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-2);
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-md) 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-ghost-fg);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard);
  animation: ui-ans-fade var(--tc-duration-moderate) var(--tc-ease-move) both;
}
:where([data-look="standard"], [data-look="standard"] *).ui-ans__stop:hover { background: var(--tc-action-ghost-bg-hover); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__stop-icon { width: 9px; height: 9px; border-radius: var(--tc-radius-2xs); background: var(--tc-text-primary); }
/* Stop: the white button with the hairline shadow */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__stop {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  height: var(--tc-control-h-md);
  padding: 0 var(--tc-control-px-md) 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-md);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard);
  animation: ui-ans-fade var(--tc-duration-moderate) var(--tc-ease-move) both;
}
:where([data-look="clean"], [data-look="clean"] *).ui-ans__stop:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__stop-icon { width: 8px; height: 8px; margin: 0 var(--tc-space-0-5); border-radius: var(--tc-radius-2xs); background: var(--tc-text-primary); }
/* Shine over the working label: a soft band (a mask) moves across by transform while the light copy of the text
   inside it moves back, so the letters stay put – composited, no repaint per frame */
.ui-ans__shine {
  position: absolute;
  inset: 0;
  pointer-events: none;
  -webkit-mask: linear-gradient(90deg, transparent 14%, #000 50%, transparent 86%);
  mask: linear-gradient(90deg, transparent 14%, #000 50%, transparent 86%);
  animation: ui-ans-shine var(--tc-duration-shimmer) linear infinite;
}
.ui-ans__shine > span { display: block; white-space: nowrap; color: var(--tc-ai-answer-shimmer); animation: ui-ans-shine-back var(--tc-duration-shimmer) linear infinite; }
/* Off-screen, the working animations pause */
[data-ui="ans"][data-offscreen] *, [data-ui="ans"][data-offscreen] *::after { animation-play-state: paused; }
@keyframes ui-ans-word { from { opacity: 0; filter: blur(3px); } to { opacity: 1; filter: none; } }
@keyframes ui-ans-card { from { opacity: 0; transform: translateY(6px) scale(0.96); } to { opacity: 1; transform: none; } }
@keyframes ui-ans-card-clean { from { opacity: 0; transform: translateY(4px) scale(0.97); } to { opacity: 1; transform: none; } }
@keyframes ui-ans-chip { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: none; } }
@keyframes ui-ans-fade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
@keyframes ui-ans-pop { from { opacity: 0; transform: translateY(-4px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes ui-ans-pulse { 50% { transform: scale(0.6); opacity: 0.45; } }
@keyframes ui-ans-pulse-clean { 50% { opacity: 0.3; } }
@keyframes ui-ans-breathe { 50% { transform: scale(0.86); } }
@keyframes ui-ans-twinkle { 0%, 100% { opacity: 1; transform: none; } 50% { opacity: 0.3; transform: scale(0.6) rotate(45deg); } }
@keyframes ui-ans-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes ui-ans-shine-back { from { transform: translateX(100%); } to { transform: translateX(-100%); } }
/* Narrow (phones) */
@container (max-width: 480px) {
:where([data-look="standard"], [data-look="standard"] *).ui-ans__inner { padding: var(--tc-space-4-5) var(--tc-space-4-5) var(--tc-space-4); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__sources { margin: 0 -18px; padding: 0 var(--tc-space-4-5) var(--tc-space-0-5); scroll-padding: 0 18px; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__source { width: 152px; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__answer { font-size: var(--tc-font-size-lg); }
}
/* Touch screens: bigger tap targets – the citation chips keep their size but get a larger invisible hit area */
@media (hover: none) and (pointer: coarse) {
:where([data-look="standard"], [data-look="standard"] *).ui-ans__stop { height: 36px; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__follow-item { min-height: 46px; }
.ui-ans__cite { position: relative; }
.ui-ans__cite::after { content: ""; position: absolute; inset: -10px -4px; }
}
/* Narrow (phones) */
@container (max-width: 480px) {
:where([data-look="clean"], [data-look="clean"] *).ui-ans__inner { padding: var(--tc-space-4) var(--tc-space-4) var(--tc-space-3-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__sources { margin: 0 -16px; padding: var(--tc-space-0-5) var(--tc-space-4) var(--tc-space-1); scroll-padding: 0 16px; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__source { width: 150px; }
}
/* Touch screens: bigger tap targets – the citation chips keep their size but get a larger invisible hit area */
@media (hover: none) and (pointer: coarse) {
:where([data-look="clean"], [data-look="clean"] *).ui-ans__stop { height: 34px; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__follow-item { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="ans"] *, [data-ui="ans"] *::before, [data-ui="ans"] *::after { animation: none !important; transition: none !important; }
}
`;
}

if (!customElements.get("tc-ai-answer")) customElements.define("tc-ai-answer", TcAiAnswer);

declare global {
  interface HTMLElementTagNameMap {
    "tc-ai-answer": TcAiAnswer;
  }
}
