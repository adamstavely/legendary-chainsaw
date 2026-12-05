import { html, nothing, svg, type ReactiveController, type ReactiveControllerHost } from "lit";
import { keyed } from "lit/directives/keyed.js";
import type { Look } from "./look";
import { ModalController } from "./modal";
import { safeUrl } from "./safe-url";

/*
 * tc-ai-answer's passage mode (it was tc-cited-answer): the quoted passage that unfolds in place under the answer, with
 * the words that back the answer marked, Open source, View in document and Copy quote – and the source viewer, a side
 * sheet (a modal dialog) with the source's whole document scrolled to the cited passage and Previous / Next through
 * every passage the answer cites from that document. Kept here so the element module stays within its size budget.
 */

/** What the preview and the viewer need of a source; `key` is its id, or its number when it has none */
export type PassageSource = {
  key: string;
  title: string;
  /** Short name, e.g. "Notion" */
  site: string;
  url?: string;
  date?: string;
  quote?: string;
  highlight?: string[];
  icon?: Element;
  document?: string;
};

/** Loads a document's full text for the source viewer. The signal aborts when the viewer closes or moves to another document */
export type DocumentLoader = (sourceId: string, signal: AbortSignal) => Promise<string>;

/** A cited passage found in a document's text: the source and where its quote sits */
type Passage = { source: PassageSource; start: number; end: number };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const STOP = new Set([
  "about", "after", "again", "their", "there", "these", "those", "which", "while", "would", "could", "should",
  "every", "other", "being", "still", "where", "until", "since", "under", "first", "people", "thing", "things",
]);

/** Where the quote sits in the text – matched without regard to case or how the whitespace runs */
export function findQuote(text: string, quote: string | undefined) {
  const words = (quote ?? "").replace(/^[\s“"'‘…]+|[\s”"'’…]+$/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const m = new RegExp(words.map(escape).join("\\s+"), "i").exec(text);
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}

/** The quote with the phrases (or, without them, the words shared with the answer) wrapped in <mark> */
export function marked(quote: string, phrases: string[] | undefined, answer: string) {
  let pattern: RegExp | null = null;
  if (phrases?.length) {
    const list = phrases.filter((p) => p.trim()).map(escape);
    if (list.length) pattern = new RegExp(`(${list.join("|")})`, "gi");
  } else {
    const words = [...new Set((answer.toLowerCase().match(/[a-z0-9%]+/g) ?? []).filter((w) => (w.length >= 5 || /\d/.test(w)) && !STOP.has(w)))];
    if (words.length) pattern = new RegExp(`\\b(${words.map(escape).join("|")})\\b`, "gi");
  }
  if (!pattern) return quote;
  return quote.split(pattern).map((part, i) => (i % 2 ? html`<mark>${part}</mark>` : part));
}

const domain = (url?: string) => {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/* ---------- Icons – Standard: 10–12px with 1.4px lines; Clean: 16px, thin 1.1px lines with round caps ---------- */

const stroke = (d: string, w = 1.4) => svg`<path d=${d} stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round"></path>`;
const standardIcons = {
  close: html`<svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">${stroke("m2.5 2.5 5 5m0-5-5 5")}</svg>`,
  out: html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroke("M4.5 3h4.5v4.5M8.8 3.2 3 9")}</svg>`,
  copy: html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${svg`<rect x="4.2" y="4.2" width="5.8" height="5.8" rx="1.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></rect>`}${stroke("M7.8 2.6A1.2 1.2 0 0 0 6.6 2H3.2A1.2 1.2 0 0 0 2 3.2v3.4a1.2 1.2 0 0 0 .6 1")}</svg>`,
  done: html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroke("m2.6 6.3 2.2 2.2 4.6-5", 1.6)}</svg>`,
  arrow: html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroke("M2.5 6h7M6.5 3l3 3-3 3")}</svg>`,
};
const cleanIcons = {
  close: "M4.75 4.75l6.5 6.5m0-6.5-6.5 6.5",
  out: "M6.5 4.5h5v5M11.25 4.75 4.5 11.5",
  copy: "M6.75 5.5h5c.69 0 1.25.56 1.25 1.25v5c0 .69-.56 1.25-1.25 1.25h-5c-.69 0-1.25-.56-1.25-1.25v-5c0-.69.56-1.25 1.25-1.25ZM10.5 3.5A1.25 1.25 0 0 0 9.25 3h-5C3.56 3 3 3.56 3 4.25v5c0 .54.34 1 .82 1.17",
  done: "M3.75 8.4 6.6 11.2 12.25 5",
  arrow: "M3.5 8h9M8.75 4.25 12.5 8l-3.75 3.75",
};
/** The passage's icons: close, out (Open source), copy, done and arrow */
export const passageIcon = (name: keyof typeof cleanIcons, look: Look) =>
  look === "clean" ? html`<svg viewBox="0 0 16 16" class="ui-ans__pv-icon" aria-hidden="true">${svg`<path d=${cleanIcons[name]}></path>`}</svg>` : standardIcons[name];

/* The source viewer's icons, after Lucide (ISC): file-text, chevron-up, chevron-down, x – drawn on its 24px grid at 12px (Standard) or 16px (Clean) */
const lucide = {
  doc: ["M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4", "M10 9H8", "M16 13H8", "M16 17H8"],
  up: ["m18 15-6-6-6 6"],
  down: ["m6 9 6 6 6-6"],
  x: ["M18 6 6 18", "m6 6 12 12"],
};
const licon = (name: keyof typeof lucide, look: Look) => {
  const clean = look === "clean";
  return html`<svg class="ui-ans__licon" width=${clean ? 16 : 12} height=${clean ? 16 : 12} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${clean ? 1.6 : 2.4} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lucide[name].map((d) => svg`<path d=${d}></path>`)}</svg>`;
};

const favicon = (s: PassageSource) => (s.icon ? html`<span class="ui-ans__favicon" aria-hidden="true">${s.icon.cloneNode(true)}</span>` : nothing);

/** The quoted passage that unfolds in place: the source, its quote with the backing words marked, and its buttons */
export function passagePreview(o: {
  source: PassageSource;
  look: Look;
  number: number;
  /** The answer's sentences that cite the source – their words are marked when the source names no `highlight` */
  answer: string;
  copied: boolean;
  openHandled: boolean;
  canView: boolean;
  onClose: () => void;
  onOpen: (e: Event) => void;
  onView: () => void;
  onCopy: () => void;
}) {
  const { source, look } = o;
  const clean = look === "clean";
  const link = safeUrl(source.url);
  const openLabel = html`${clean ? passageIcon("out", look) : nothing}Open source${!clean ? passageIcon("out", look) : nothing}`;
  return html`<div class="ui-ans__pv">
    <div class="ui-ans__pv-head">
      ${favicon(source)}
      <span class="ui-ans__pv-meta"><span class="ui-ans__pv-domain">${domain(source.url) || source.site}</span>${source.date ? html`<span class="ui-ans__pv-date"><span class="ui-ans__dot"> · </span>${source.date}</span>` : nothing}</span>
      <span class="ui-ans__pv-num">${o.number}</span>
      <button type="button" class="ui-ans__pv-close" data-focus-key="preview" aria-label="Close source" @click=${o.onClose}>${passageIcon("close", look)}</button>
    </div>
    <div class="ui-ans__pv-title">${source.title}</div>
    ${source.quote ? html`<blockquote class="ui-ans__pv-quote">${marked(source.quote, source.highlight, o.answer)}</blockquote>` : nothing}
    <div class="ui-ans__pv-actions">
      ${link
        ? html`<a class="ui-ans__pv-btn ui-ans__pv-btn--main" data-focus-key="preview" href=${link} target="_blank" rel="noreferrer noopener" @click=${o.onOpen}>${openLabel}</a>`
        : o.openHandled
          ? html`<button type="button" class="ui-ans__pv-btn ui-ans__pv-btn--main" data-focus-key="preview" @click=${o.onOpen}>${openLabel}</button>`
          : nothing}
      ${o.canView
        ? html`<button type="button" class="ui-ans__pv-btn ui-ans__pv-view" data-focus-key="preview" @click=${o.onView}><span class="ui-ans__pv-btn-icon">${licon("doc", look)}</span><span class="ui-ans__pv-btn-text">View in document</span></button>`
        : nothing}
      ${source.quote
        ? html`<button type="button" class="ui-ans__pv-btn" data-focus-key="preview" ?data-done=${o.copied} aria-label=${o.copied ? "Copied" : "Copy quote"} @click=${o.onCopy}>
            ${keyed(o.copied ? "done" : "idle", html`<span class="ui-ans__pv-btn-icon">${passageIcon(o.copied ? "done" : "copy", look)}</span>`)}
            <span class="ui-ans__pv-btn-text">${o.copied ? "Copied" : "Copy quote"}</span>
          </button>`
        : nothing}
    </div>
  </div>`;
}

type ViewerOptions = {
  uid: string;
  sources: () => PassageSource[];
  documents: () => Record<string, string>;
  load: () => DocumentLoader | undefined;
  openHandled: () => boolean;
  /** The answer's sentences that cite a source, as text */
  answerFor: (key: string) => string;
  onOpenSource: (e: Event, key: string) => void;
};

/**
 * The source viewer: a side sheet with a source's document scrolled to the cited passage. The host renders
 * `render(look)` (while `rendered`) and fires its own cancelable event before `open()`.
 */
export class SourceViewer implements ReactiveController {
  /** The source whose passage the viewer shows (null: closed) */
  viewing: string | null = null;
  private doc: { id: string; status: "loading" | "ready" | "error"; text: string } | null = null;
  private said = "";
  private loading: AbortController | null = null;
  private scrollPending = false;
  private readonly modal: ModalController;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly o: ViewerOptions,
  ) {
    host.addController(this);
    this.modal = new ModalController(host, {
      dialog: () => host.querySelector<HTMLDialogElement>(".ui-ans__viewer"),
      focus: () => host.querySelector<HTMLElement>(".ui-ans__vw-doc"),
      lockScroll: true,
    });
  }

  /** Whether the dialog is open or still on its way out – render it while this is true */
  get rendered() {
    return this.viewing !== null || this.modal.showing;
  }

  private docId(s: PassageSource) {
    return s.document ?? s.key;
  }
  private set(fn: () => void) {
    fn();
    this.host.requestUpdate();
  }

  /** Whether View in document is offered for a source */
  canView(s: PassageSource) {
    return !!this.o.load() || Object.prototype.hasOwnProperty.call(this.o.documents(), this.docId(s));
  }

  /** Points the viewer at a source's passage, loading its document when it isn't the one showing */
  open(s: PassageSource) {
    const id = this.docId(s);
    this.viewing = s.key;
    this.scrollPending = true;
    if (this.doc?.id === id && this.doc.status !== "error") this.announce();
    else this.loadDoc(s);
    this.host.requestUpdate();
  }

  close() {
    if (this.viewing === null) return;
    this.loading?.abort();
    this.loading = null;
    this.set(() => {
      this.viewing = null;
      this.said = "";
    });
  }

  hostUpdated() {
    // The viewer follows the sources: a source that's gone closes it
    if (this.viewing !== null && !this.o.sources().some((s) => s.key === this.viewing)) this.close();
    this.modal.sync(this.viewing !== null);
    if (this.scrollPending && this.doc?.status === "ready") {
      this.scrollPending = false;
      this.scrollToPassage();
    }
  }

  hostDisconnected() {
    this.loading?.abort();
    this.loading = null;
  }

  private loadDoc(s: PassageSource) {
    const id = this.docId(s);
    this.loading?.abort();
    this.loading = null;
    const documents = this.o.documents();
    if (Object.prototype.hasOwnProperty.call(documents, id)) {
      this.doc = { id, status: "ready", text: documents[id] };
      this.announce();
      return;
    }
    const load = this.o.load();
    if (!load) {
      this.doc = { id, status: "error", text: "" };
      return;
    }
    const abort = new AbortController();
    this.loading = abort;
    this.doc = { id, status: "loading", text: "" };
    this.said = "Loading the document";
    load(s.key, abort.signal).then(
      (text) => {
        if (abort.signal.aborted) return;
        this.loading = null;
        this.set(() => {
          this.doc = { id, status: "ready", text: String(text ?? "") };
          this.announce();
        });
      },
      () => {
        if (abort.signal.aborted) return;
        this.loading = null;
        this.set(() => {
          this.doc = { id, status: "error", text: "" };
          this.said = "Couldn't load the document";
        });
      },
    );
  }

  /** The browser closed the dialog on its own (a repeated Escape): follow it */
  private onClose = () => {
    if (this.modal.ownClose()) return;
    this.close();
  };

  /** Every source cited from the viewer's document whose quote was found in it, in reading order */
  private passages(): Passage[] {
    const doc = this.doc;
    if (!doc || doc.status !== "ready") return [];
    const list: Passage[] = [];
    for (const s of this.o.sources()) {
      if (this.docId(s) !== doc.id) continue;
      const at = findQuote(doc.text, s.quote);
      if (at) list.push({ source: s, ...at });
    }
    return list.sort((a, b) => a.start - b.start);
  }

  private announce() {
    const s = this.o.sources().find((x) => x.key === this.viewing);
    if (!s) return;
    const list = this.passages();
    const i = list.findIndex((p) => p.source.key === s.key);
    this.said = this.doc?.status !== "ready" ? "" : i < 0 ? `${s.title} – the cited passage wasn't found in the document` : `Passage ${i + 1} of ${list.length} in ${s.title}`;
  }

  private step(by: 1 | -1) {
    const list = this.passages();
    const i = list.findIndex((p) => p.source.key === this.viewing);
    const next = list[i + by];
    if (next) this.open(next.source);
  }

  /** Brings the current passage to the middle of the document pane (not with scrollIntoView, which would move the page too) */
  private scrollToPassage() {
    const pane = this.host.querySelector<HTMLElement>(".ui-ans__vw-doc");
    const mark = pane?.querySelector<HTMLElement>(".ui-ans__passage[data-current]");
    if (!pane || !mark) return;
    const pr = pane.getBoundingClientRect();
    const mr = mark.getBoundingClientRect();
    pane.scrollTop += mr.top - pr.top - Math.max(0, (pr.height - mr.height) / 2);
  }

  private docText(text: string, list: Passage[], current: string | null, answer: string) {
    const paras: [number, number][] = [];
    const gap = /\n\s*\n/g;
    let from = 0;
    for (let m = gap.exec(text); m; m = gap.exec(text)) {
      paras.push([from, m.index]);
      from = m.index + m[0].length;
    }
    paras.push([from, text.length]);
    return paras
      .filter(([a, b]) => text.slice(a, b).trim())
      .map(([a, b]) => {
        const parts: unknown[] = [];
        let at = a;
        for (const p of list) {
          const start = Math.max(p.start, a);
          const end = Math.min(p.end, b);
          if (end <= start || start < at) continue;
          parts.push(text.slice(at, start));
          const now = p.source.key === current;
          const slice = text.slice(start, end);
          parts.push(
            html`<mark class="ui-ans__passage" data-source=${p.source.key} ?data-current=${now}>${now && start === p.start ? html`<span class="ui-ans__sr">Cited passage: </span>` : nothing}${now ? marked(slice, p.source.highlight, answer) : slice}</mark>`,
          );
          at = end;
        }
        parts.push(text.slice(at, b));
        return html`<p class="ui-ans__vw-p">${parts}</p>`;
      });
  }

  render(look: Look) {
    const s = this.o.sources().find((x) => x.key === this.viewing) ?? null;
    const doc = this.doc;
    const list = this.passages();
    const i = s ? list.findIndex((p) => p.source.key === s.key) : -1;
    const titleId = `${this.o.uid}-vw-title`;
    const link = s ? safeUrl(s.url) : undefined;
    const openHandled = this.o.openHandled();
    return html`<dialog
      class="ui-ans__viewer"
      aria-labelledby=${titleId}
      @keydown=${(e: KeyboardEvent) => e.key === "Escape" && e.stopPropagation()}
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.close();
      }}
      @close=${this.onClose}
    >
      ${s
        ? html`<div class="ui-ans__vw-panel">
            <div class="ui-ans__vw-head">
              ${favicon(s)}
              <div class="ui-ans__vw-titles">
                <h2 class="ui-ans__vw-title" id=${titleId}>${s.title}</h2>
                <span class="ui-ans__vw-meta"><span class="ui-ans__pv-domain">${domain(s.url) || s.site}</span>${s.date ? html`<span class="ui-ans__dot"> · </span>${s.date}` : nothing}</span>
              </div>
              <button type="button" class="ui-ans__vw-close" aria-label="Close document" @click=${() => this.close()}>${licon("x", look)}</button>
            </div>
            <div class="ui-ans__vw-card">
              <div class="ui-ans__vw-bar">
                <span class="ui-ans__vw-count">${doc?.status !== "ready" ? "" : i < 0 ? "Passage not found" : `Passage ${i + 1} of ${list.length}`}</span>
                <button type="button" class="ui-ans__vw-step" ?disabled=${i <= 0} @click=${() => this.step(-1)}>${licon("up", look)}<span class="ui-ans__vw-step-text">Previous<span class="ui-ans__sr"> passage</span></span></button>
                <button type="button" class="ui-ans__vw-step" ?disabled=${i < 0 || i >= list.length - 1} @click=${() => this.step(1)}>${licon("down", look)}<span class="ui-ans__vw-step-text">Next<span class="ui-ans__sr"> passage</span></span></button>
                ${link
                  ? html`<a class="ui-ans__vw-open" href=${link} target="_blank" rel="noreferrer noopener" @click=${(e: Event) => this.o.onOpenSource(e, s.key)}>Open source${passageIcon("out", look)}</a>`
                  : openHandled
                    ? html`<button type="button" class="ui-ans__vw-open" @click=${(e: Event) => this.o.onOpenSource(e, s.key)}>Open source${passageIcon("out", look)}</button>`
                    : nothing}
              </div>
              <div class="ui-ans__vw-doc" tabindex="0" role="region" aria-label=${`${s.title} text`} aria-busy=${doc?.status === "loading" ? "true" : "false"}>
                ${doc?.status === "loading"
                  ? html`<p class="ui-ans__vw-state">Loading the document…</p>`
                  : doc?.status === "error"
                    ? html`<p class="ui-ans__vw-state" data-tone="error">Couldn't load the document.</p>
                        ${this.o.load() ? html`<button type="button" class="ui-ans__pv-btn" @click=${() => this.set(() => this.loadDoc(s))}>Try again</button>` : nothing}`
                    : doc
                      ? html`${i < 0 ? html`<p class="ui-ans__vw-state">The cited passage wasn't found in this document.</p>` : nothing}${this.docText(doc.text, list, s.key, this.o.answerFor(s.key))}`
                      : nothing}
              </div>
            </div>
          </div>`
        : nothing}
      <span class="ui-ans__sr" role="status">${this.said}</span>
    </dialog>`;
  }
}

/** The preview's and the viewer's CSS, adopted next to tc-ai-answer's own */
export const answerPassageCss = /* css */ `
:where([data-look="standard"], [data-look="standard"] *)[data-ui="ans"] {
  /* the preview's well: a light grey on the card, lighter than the card in dark mode */
  --tc-ai-answer-well: light-dark(#f4f4f5, #222225);
}
[data-ui="ans"] { --tc-ai-answer-viewer-w: 560px; }
.ui-ans__dot { color: var(--tc-text-disabled); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-icon { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
/* "3 sources · 14 pages read" beside the label */
.ui-ans__meta { min-width: 0; overflow: hidden; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-regular); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.ui-ans__meta::before { content: "· "; }
/* The last row's action: Standard's ghost button, Clean's secondary */
.ui-ans__cta { gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1-5) 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-ans__cta:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__cta { height: var(--tc-control-h-md); padding: 0 var(--tc-space-2) 0 var(--tc-control-px-md); border-radius: var(--tc-control-radius-md); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__cta:hover { background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-ans__cta :is(svg, .ui-ans__pv-icon) { transition: transform var(--tc-duration-base) var(--tc-ease-move); }
.ui-ans__cta:hover :is(svg, .ui-ans__pv-icon) { transform: translateX(2px); }
/* ----- Preview: unfolds in place under the answer, nothing travels ----- */
.ui-ans__pv-fold { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows var(--tc-duration-slower) var(--tc-ease-move), opacity var(--tc-duration-base) var(--tc-ease-standard); }
.ui-ans__pv-fold[data-open] { grid-template-rows: 1fr; opacity: 1; transition: grid-template-rows var(--tc-duration-slower) var(--tc-ease-move), opacity var(--tc-duration-slow) var(--tc-ease-standard) var(--tc-duration-instant); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-clip { min-height: 0; overflow: hidden; }
/* A few pixels of room so the preview's shadow isn't cut off */
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-clip { min-height: 0; overflow: hidden; margin: 0 -4px -4px; padding: 0 var(--tc-space-1) var(--tc-space-1); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv { margin-top: var(--tc-space-3); padding: var(--tc-space-2-5) var(--tc-space-3) var(--tc-space-3); border-radius: var(--tc-radius-xl); background: var(--tc-ai-answer-well); animation: ui-ans-pv-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv { margin-top: var(--tc-space-3); padding: var(--tc-space-2-5) var(--tc-space-3) var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-surface-raised); box-shadow: var(--tc-shadow-raised); animation: ui-ans-pv-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-head { display: flex; align-items: center; gap: var(--tc-space-2); height: 22px; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-head { display: flex; align-items: center; gap: var(--tc-space-2); height: 24px; }
.ui-ans__pv-meta { flex: 1; min-width: 0; overflow: hidden; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; text-overflow: ellipsis; }
.ui-ans__pv-domain { color: var(--tc-text-secondary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-num { display: grid; flex: none; place-items: center; min-width: 18px; height: 18px; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-xs); background: var(--tc-surface-raised); box-shadow: inset 0 0 0 1px var(--tc-border-default); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-num { display: grid; flex: none; place-items: center; min-width: 16px; height: 16px; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-xs); background: var(--tc-fill-default); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-close { display: grid; flex: none; place-items: center; width: 24px; height: 24px; margin-right: -5px; border-radius: var(--tc-radius-sm); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-close:hover { background: var(--tc-fill-default); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-close { display: grid; flex: none; place-items: center; width: 24px; height: 24px; margin-right: -6px; border-radius: var(--tc-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-close:hover { background: var(--tc-fill-subtle); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-title { display: -webkit-box; margin-top: var(--tc-space-1-5); overflow: hidden; font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-semibold); line-height: var(--tc-line-height-normal); color: var(--tc-text-primary); -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-title { display: -webkit-box; margin-top: var(--tc-space-1-5); overflow: hidden; font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); color: var(--tc-text-strong); -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.ui-ans__pv-quote { margin: var(--tc-space-2) 0 0; padding: 0 0 0 var(--tc-space-2-5); border-left: 2px solid var(--tc-border-default); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-quote { border-left-color: var(--tc-fill-default); }
.ui-ans__pv-quote mark { margin: 0 -1px; padding: 1px 1px; border-radius: var(--tc-radius-2xs); background: var(--tc-accent-highlight); color: var(--tc-text-primary); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); margin-top: var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); margin-top: var(--tc-space-3); }
/* Copy quote and View in document: the library's ghost button; Open source: its secondary button */
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-btn { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); text-decoration: none; white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-btn:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__pv-btn--main { padding: 0 var(--tc-space-2) 0 var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-md); padding: 0 var(--tc-space-2-5) 0 var(--tc-space-2); border-radius: var(--tc-control-radius-md); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); line-height: var(--tc-line-height-normal); color: var(--tc-action-ghost-fg); text-decoration: none; white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn .ui-ans__pv-icon { color: var(--tc-icon-muted); transition: color var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-base) var(--tc-ease-move); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn:hover .ui-ans__pv-icon { color: var(--tc-text-primary); }
[data-ui="ans"] .ui-ans__pv-btn--main { background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); }
[data-ui="ans"] .ui-ans__pv-btn--main:hover { background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow-hover); color: var(--tc-action-secondary-fg); }
.ui-ans__pv-btn--main :is(svg, .ui-ans__pv-icon) { transition: transform var(--tc-duration-base) var(--tc-ease-move), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-ans__pv-btn--main:hover :is(svg, .ui-ans__pv-icon) { transform: translate(1px, -1px); }
.ui-ans__pv-btn[data-done],
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn[data-done] .ui-ans__pv-icon { color: var(--tc-status-success-fg); }
.ui-ans__pv-btn-icon { display: grid; place-items: center; width: 12px; height: 12px; animation: ui-ans-pv-in var(--tc-duration-moderate) var(--tc-ease-standard) both; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__pv-btn-icon { width: 16px; height: 16px; }
/* ----- The source viewer: a side sheet over the page ----- */
.ui-ans__viewer { box-sizing: border-box; width: min(var(--tc-ai-answer-viewer-w), 100vw); height: 100dvh; max-width: none; max-height: none; margin: 0 0 0 auto; padding: 0; overflow: hidden; border: 0; color: var(--tc-text-primary); font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); text-align: left; -webkit-font-smoothing: antialiased; }
.ui-ans__viewer:not([open]) { display: none; }
.ui-ans__viewer::backdrop { background: var(--tc-scrim); }
.ui-ans__viewer[open] { animation: ui-ans-sheet-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__viewer { padding: var(--tc-tray-inset); background: var(--tc-surface-tray); box-shadow: var(--tc-shadow-overlay); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__viewer { background: var(--tc-surface-overlay); box-shadow: var(--tc-shadow-overlay); font-weight: var(--tc-font-weight-regular); }
.ui-ans__vw-panel { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.ui-ans__vw-head { display: flex; align-items: center; gap: var(--tc-space-2-5); padding: var(--tc-space-3) var(--tc-space-2) var(--tc-space-3) var(--tc-space-4); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__vw-head { padding: var(--tc-space-4) var(--tc-space-3) var(--tc-space-3) var(--tc-space-5); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
.ui-ans__vw-titles { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.ui-ans__vw-title { margin: 0; overflow: hidden; font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-semibold); line-height: var(--tc-line-height-tight); color: var(--tc-text-primary); white-space: nowrap; text-overflow: ellipsis; }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__vw-title { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-strong); }
.ui-ans__vw-meta { overflow: hidden; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); white-space: nowrap; text-overflow: ellipsis; }
.ui-ans__vw-close { display: grid; flex: none; place-items: center; width: var(--tc-control-h-md); height: var(--tc-control-h-md); border-radius: var(--tc-control-radius-md); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-ans__vw-close:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-ans__vw-card { display: flex; flex: 1; flex-direction: column; min-height: 0; }
:where([data-look="standard"], [data-look="standard"] *).ui-ans__vw-card { border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); overflow: hidden; }
.ui-ans__vw-bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1); padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-2) var(--tc-space-4); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__vw-bar { padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-2) var(--tc-space-5); }
.ui-ans__vw-count { flex: 1; min-width: 0; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:is(.ui-ans__vw-step, .ui-ans__vw-open) { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); text-decoration: none; white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
:is(.ui-ans__vw-step, .ui-ans__vw-open):hover:not(:disabled) { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-ans__vw-step:disabled { color: var(--tc-text-disabled); cursor: default; }
.ui-ans__vw-doc { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--tc-space-4) var(--tc-space-4) var(--tc-space-6); }
:where([data-look="clean"], [data-look="clean"] *).ui-ans__vw-doc { padding: var(--tc-space-4) var(--tc-space-5) var(--tc-space-6); }
.ui-ans__vw-doc:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(-1 * var(--tc-focus-ring-width)); }
.ui-ans__vw-p { margin: 0; font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-relaxed); color: var(--tc-text-secondary); white-space: pre-line; }
.ui-ans__vw-p + .ui-ans__vw-p { margin-top: var(--tc-space-3); }
.ui-ans__vw-state { margin: 0 0 var(--tc-space-3); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-ans__vw-state[data-tone="error"] { color: var(--tc-status-danger-fg); }
/* Other passages from this document: a quiet fill. The current one: the highlight with an accent underline, so colour isn't the only cue */
.ui-ans__passage { border-radius: var(--tc-radius-2xs); background: var(--tc-fill-subtle); color: inherit; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.ui-ans__passage[data-current] { background: var(--tc-accent-highlight); box-shadow: inset 0 -2px 0 var(--tc-accent); color: var(--tc-text-primary); }
.ui-ans__passage mark { padding: 0; border-radius: var(--tc-radius-2xs); background: var(--tc-accent-highlight); color: var(--tc-text-strong); font-weight: var(--tc-font-weight-medium); }
@keyframes ui-ans-sheet-in { from { transform: translateX(24px); opacity: 0; } }
@keyframes ui-ans-pv-in { from { opacity: 0; filter: blur(2px); } }
@media (forced-colors: active) {
  .ui-ans__passage[data-current] { outline: 2px solid Highlight; }
}
/* Narrow: the preview drops its number tag, then its buttons keep only their icons */
@container (max-width: 360px) {
  .ui-ans__pv-num { display: none; }
}
@container (max-width: 280px) {
  .ui-ans__pv-btn-text { display: none; }
}
@media (pointer: coarse) {
  .ui-ans__pv-btn { height: 34px; }
  .ui-ans__pv-close { width: 30px; height: 30px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-ans__viewer, .ui-ans__viewer * { animation: none !important; transition: none !important; }
}
`;
