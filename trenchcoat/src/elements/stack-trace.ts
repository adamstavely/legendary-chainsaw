import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { lucide } from "./internal/icons";
import { displayFile, formatStack, isLibraryFrame, parseStack, type StackError, type StackFrame, type StackSource, type StackTraceData } from "./internal/stack-parse";

export type { StackError, StackFrame, StackSource, StackTraceData } from "./internal/stack-parse";
export { parseStack, formatStack, displayFile as stackDisplayFile } from "./internal/stack-parse";
export { isLibraryFrame as isStackLibraryFrame } from "./internal/stack-parse";

/*
 * <tc-stack-trace> – an error and its stack, readable: the error's type as the heading and its message under it, then
 * the calls, most recent first. Calls into dependencies and the runtime (node_modules, node:, site-packages, java.* …,
 * or anything outside `project-root`) fold into "4 library frames" rows; the project's own frames stand out, each with
 * its function and a file:line button that asks the page to open it (tc-open). A frame with source lines shows them,
 * its own line marked. The error that caused it follows as "Caused by …", nested, as deep as the chain goes.
 *
 *   <tc-stack-trace .stack=${err.stack} project-root="/srv/pipeline"></tc-stack-trace>
 *
 * `stack` is the text as printed – V8 (Chrome, Node), Firefox / Safari, Python (chained exceptions too) or Java
 * ("Caused by:", "... 12 more") – or pass `error` and `frames` as data, with `cause` for the chain. Copy copies the
 * trace as text (the raw `stack` when there is one) after a cancelable tc-copy.
 * Keyboard: the file buttons and the fold rows are one tab stop – ↑ ↓ move, Home / End go to the ends, → opens a fold,
 * ← closes it (or moves from a library frame up to its fold). Standard is the header on a gray tray above a white card;
 * Clean is one white card.
 */

/** The error that caused this one, as data: its own error, frames (or stack text) and cause */
export type StackTraceCause = { error: StackError; frames?: StackFrame[]; stack?: string; omitted?: number; cause?: StackTraceCause };
/** Detail of tc-open: the frame to open */
export type StackTraceOpen = { file: string; line?: number; column?: number; fn?: string };
/** Detail of tc-copy: the text to copy */
export type StackTraceCopy = { text: string };
/** Words the element says itself; {n} is a number */
export type StackTraceLabels = {
  copy: string;
  copied: string;
  causedBy: string;
  /** The list's name */
  stack: string;
  libraryFrame: string;
  libraryFrames: string;
  /** "... 12 more" from the JVM */
  omitted: string;
  /** A source line's mark, read before it */
  here: string;
  /** No frames at all */
  noFrames: string;
  keys: string;
  /** Top-level code, where there's no function name */
  topLevel: string;
};
export const defaultStackTraceLabels: StackTraceLabels = {
  copy: "Copy",
  copied: "Copied",
  causedBy: "Caused by",
  stack: "Stack, most recent call first",
  libraryFrame: "1 library frame",
  libraryFrames: "{n} library frames",
  omitted: "{n} more frames, the same as the error above",
  here: "Failed here:",
  noFrames: "No stack frames",
  keys: "Up and down arrows move between frames; right opens library frames, left closes them",
  topLevel: "(top level)",
};

// Lucide (ISC): bug, copy, chevron-right, check
const bugIcon = svg`<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>`;
const copyIcon = svg`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`;
const checkIcon = svg`<path d="M20 6 9 17l-5-5"/>`;
const chevronIcon = svg`<path d="m9 18 6-6-6-6"/>`;

/** A frame with a place to open: not <anonymous>, native code or "index 0" */
const openable = (file: string) => !!file && !/^<anonymous>$|^index \d+$|^native$|^\[native code\]$/.test(file);
const fill = (s: string, n: number) => s.replace("{n}", n.toLocaleString());

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** A run of frames: the project's own ones one by one, library ones folded together */
type Run = { kind: "own"; frame: StackFrame } | { kind: "lib"; frames: StackFrame[]; key: string };

let instances = 0;

/**
 * An error and its stack: the message, the project's own frames with file:line buttons, library frames folded, source lines, and the "Caused by" chain.
 * @tag tc-stack-trace
 * @fires tc-open - A frame's file:line was pressed ({ file, line, column, fn }: StackTraceOpen); cancelable
 * @fires tc-copy - Copy was pressed ({ text }: StackTraceCopy); cancelable – prevented, nothing is copied
 */
export class TcStackTrace extends TcElement {
  static override ui = "strc";

  /** The stack as printed (V8, Firefox / Safari, Python or Java); parsed for the error, frames and causes */
  @property() accessor stack = "";
  /** The error's type and message – overrides what `stack` says (a Firefox stack has no message line) */
  @property({ attribute: false }) accessor error: StackError | undefined = undefined;
  /** The frames as data, most recent first – used instead of `stack` */
  @property({ attribute: false }) accessor frames: StackFrame[] | undefined = undefined;
  /** The error that caused this one, as data – used instead of the causes `stack` lists */
  @property({ attribute: false }) accessor cause: StackTraceCause | undefined = undefined;
  /** The project's folder: frames outside it are library frames, and it's left off the paths shown */
  @property({ attribute: "project-root" }) accessor projectRoot = "";
  /** Shows every frame, with nothing folded */
  @property({ type: Boolean, attribute: "show-library" }) accessor showLibrary = false;
  /** Words the element says itself, merged over defaultStackTraceLabels */
  @property({ attribute: false }) accessor labels: Partial<StackTraceLabels> = {};

  @state() private accessor openRuns: string[] = [];
  @state() private accessor active = "";
  @state() private accessor copied = false;
  @state() private accessor said = "";

  private readonly uid = `tc-strc${++instances}`;
  private copiedTimer?: ReturnType<typeof setTimeout>;

  private get words(): StackTraceLabels {
    return { ...defaultStackTraceLabels, ...this.labels };
  }

  /** The trace as shown: `stack` parsed, with `error`, `frames` and `cause` laid over it */
  get trace(): StackTraceData {
    const parsed = this.stack ? parseStack(this.stack) : { error: { name: "Error", message: "" }, frames: [] };
    const fromCause = (c: StackTraceCause): StackTraceData => {
      const base = c.stack ? parseStack(c.stack) : { error: c.error, frames: [] as StackFrame[] };
      return { error: c.error ?? base.error, frames: c.frames ?? base.frames, omitted: c.omitted ?? base.omitted, cause: c.cause ? fromCause(c.cause) : base.cause };
    };
    return {
      error: this.error ?? parsed.error,
      frames: this.frames ?? parsed.frames,
      omitted: parsed.omitted,
      cause: this.cause ? fromCause(this.cause) : parsed.cause,
    };
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.copiedTimer);
  }

  /** The trace as last rendered */
  private data: StackTraceData = { error: { name: "Error", message: "" }, frames: [] };

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("stack") || changed.has("frames") || changed.has("cause") || changed.has("error")) {
      if (this.hasUpdated) this.openRuns = [];
      this.data = this.trace;
    }
    // The tab stop: the chosen item while it's still shown, else the first one
    const ids: string[] = [];
    const collect = (tr: StackTraceData, level: number) => {
      this.runsOf(tr.frames, level).forEach((r, k) => {
        if (r.kind === "own") {
          if (openable(r.frame.file)) ids.push(`f-${level}-${k}`);
          return;
        }
        ids.push(`fold-${r.key}`);
        if (this.openRuns.includes(r.key)) r.frames.forEach((f, j) => openable(f.file) && ids.push(`l-${r.key}-${j}`));
      });
      if (tr.cause) collect(tr.cause, level + 1);
    };
    collect(this.data, 0);
    if (!ids.includes(this.active)) this.active = ids[0] ?? "";
  }

  /* ---------- Actions ---------- */

  private copy = async () => {
    const text = this.stack || formatStack(this.trace);
    if (!this.emit<StackTraceCopy>("tc-copy", { text }, { cancelable: true })) return;
    const ok = await writeClipboard(text);
    if (!ok) return;
    this.copied = true;
    this.said = this.words.copied;
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => (this.copied = false), 1600);
  };

  private open(f: StackFrame) {
    this.emit<StackTraceOpen>("tc-open", { file: f.file, line: f.line, column: f.column, fn: f.fn }, { cancelable: true });
  }

  private toggleRun(key: string, to?: boolean) {
    const isOpen = this.openRuns.includes(key);
    const next = to ?? !isOpen;
    if (next === isOpen) return;
    this.openRuns = next ? [...this.openRuns, key] : this.openRuns.filter((k) => k !== key);
  }

  /* ---------- Keyboard: one tab stop over the file buttons and fold rows ---------- */

  private navItems() {
    return [...this.querySelectorAll<HTMLElement>("[data-nav]")].filter((el) => el.closest("[data-ui]") === this && !el.closest("[hidden]"));
  }

  private focusNav(id: string) {
    this.active = id;
    void this.updateComplete.then(() => this.navItems().find((el) => el.dataset.nav === id)?.focus());
  }

  private onKey = (e: KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-nav]");
    if (!el || e.altKey || e.metaKey || e.ctrlKey) return;
    const items = this.navItems();
    const i = items.indexOf(el);
    const run = el.dataset.run;
    if (e.key === "ArrowRight" && el.dataset.fold !== undefined && run) {
      e.preventDefault();
      this.toggleRun(run, true);
      return;
    }
    if (e.key === "ArrowLeft") {
      if (el.dataset.fold !== undefined && run && this.openRuns.includes(run)) {
        e.preventDefault();
        this.toggleRun(run, false);
        return;
      }
      if (el.dataset.in) {
        e.preventDefault();
        this.focusNav(`fold-${el.dataset.in}`);
        return;
      }
      return;
    }
    const to: Record<string, number> = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const target = items[Math.max(0, Math.min(items.length - 1, next))];
    if (target) this.focusNav(target.dataset.nav!);
  };

  /* ---------- Render ---------- */

  private runsOf(frames: StackFrame[], level: number): Run[] {
    const out: Run[] = [];
    frames.forEach((frame, k) => {
      const lib = !this.showLibrary && isLibraryFrame(frame, this.projectRoot);
      const last = out[out.length - 1];
      if (!lib) out.push({ kind: "own", frame });
      else if (last?.kind === "lib") last.frames.push(frame);
      else out.push({ kind: "lib", frames: [frame], key: `${level}-${k}` });
    });
    return out;
  }

  private renderSource(src: StackSource, line: number | undefined) {
    return html`<pre class="ui-strc__src">${src.lines.map((text, k) => {
      const n = src.start + k;
      const here = n === line;
      return html`<span class="ui-strc__src-line" ?data-here=${here}
        ><span class="ui-strc__src-num" aria-hidden="true">${n}</span>${here ? html`<span class="ui-strc__sr">${this.words.here} </span>` : nothing}${text}</span
      >`;
    })}</pre>`;
  }

  private renderFrame(f: StackFrame, nav: string, lib: boolean, inRun?: string) {
    const where = `${displayFile(f.file, this.projectRoot)}${f.line !== undefined ? `:${f.line}` : ""}${f.column !== undefined ? `:${f.column}` : ""}`;
    return html`<li class="ui-strc__frame" ?data-library=${lib} ?data-own=${!lib}>
      <span class="ui-strc__fn" ?data-none=${!f.fn}>${f.fn || this.words.topLevel}</span>
      ${openable(f.file)
        ? html`<button
            type="button"
            class="ui-strc__loc"
            data-nav=${nav}
            data-in=${inRun ?? ""}
            tabindex=${this.active === nav ? 0 : -1}
            @click=${() => this.open(f)}
            @focus=${() => (this.active = nav)}
          >${where}</button>`
        : html`<span class="ui-strc__loc" data-static>${where}</span>`}
      ${f.source?.lines.length ? this.renderSource(f.source, f.line) : nothing}
    </li>`;
  }

  private renderTrace(t: StackTraceData, level: number): unknown {
    const w = this.words;
    const runs = this.runsOf(t.frames, level);
    const frames = runs.map((r, k) => {
      if (r.kind === "own") return this.renderFrame(r.frame, `f-${level}-${k}`, false);
      const isOpen = this.openRuns.includes(r.key);
      const id = `${this.uid}-run-${r.key}`;
      const nav = `fold-${r.key}`;
      return html`<li class="ui-strc__run">
        <button
          type="button"
          class="ui-strc__fold"
          data-nav=${nav}
          data-run=${r.key}
          data-fold
          tabindex=${this.active === nav ? 0 : -1}
          aria-expanded=${isOpen ? "true" : "false"}
          aria-controls=${id}
          @click=${() => this.toggleRun(r.key)}
          @focus=${() => (this.active = nav)}
        >
          <span class="ui-strc__chev">${lucide(14, chevronIcon)}</span>${r.frames.length === 1 ? w.libraryFrame : fill(w.libraryFrames, r.frames.length)}
        </button>
        <ol class="ui-strc__frames ui-strc__frames--lib" id=${id} ?hidden=${!isOpen}>
          ${r.frames.map((f, j) => this.renderFrame(f, `l-${r.key}-${j}`, true, r.key))}
        </ol>
      </li>`;
    });
    return html`${t.frames.length
        ? html`<ol class="ui-strc__frames" aria-label=${level ? `${w.stack} (${t.error.name})` : w.stack} aria-describedby=${`${this.uid}-keys`}>${frames}</ol>`
        : html`<p class="ui-strc__empty">${w.noFrames}</p>`}
      ${t.omitted ? html`<p class="ui-strc__omitted">${fill(w.omitted, t.omitted)}</p>` : nothing}
      ${t.cause
        ? html`<section class="ui-strc__cause" aria-label=${`${w.causedBy} ${t.cause.error.name}`}>
            <p class="ui-strc__caused">
              <span class="ui-strc__caused-by">${w.causedBy}</span> <span class="ui-strc__name">${t.cause.error.name}</span>
            </p>
            ${t.cause.error.message ? html`<p class="ui-strc__message">${t.cause.error.message}</p>` : nothing}
            ${this.renderTrace(t.cause, level + 1)}
          </section>`
        : nothing}`;
  }

  protected override render() {
    const t = this.data;
    const w = this.words;
    const head = cardHead({
      icon: bugIcon,
      title: t.error.name || "Error",
      id: `${this.uid}-title`,
      aside: html`<button type="button" class="ui-strc__copy" ?data-copied=${this.copied} @click=${this.copy}>
        ${lucide(14, this.copied ? checkIcon : copyIcon)}<span>${this.copied ? w.copied : w.copy}</span>
      </button>`,
    });
    const body = html`<div class="ui-strc__body" @keydown=${this.onKey}>
      ${t.error.message ? html`<p class="ui-strc__message ui-strc__message--top">${t.error.message}</p>` : nothing}
      ${this.renderTrace(t, 0)}
    </div>`;
    const clean = this.resolvedLook === "clean";
    return html`${clean ? html`<div class="ui-strc__card">${head}${body}</div>` : html`${head}<div class="ui-strc__card">${body}</div>`}
      <span class="ui-strc__sr" id=${`${this.uid}-keys`}>${w.keys}</span>
      <span class="ui-strc__sr" role="status">${this.said}</span>`;
  }

  static override css = /* css */ `
:where([data-look="standard"], [data-look="standard"] *)[data-ui="strc"] {
  box-sizing: border-box;
  container-type: inline-size;
  display: block;
  width: 100%;
  max-width: 760px;
  min-width: 0;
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
:where([data-look="clean"], [data-look="clean"] *)[data-ui="strc"] {
  box-sizing: border-box;
  container-type: inline-size;
  display: block;
  width: 100%;
  max-width: 740px;
  min-width: 0;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-primary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="strc"] *, [data-ui="strc"] *::before, [data-ui="strc"] *::after { box-sizing: border-box; }
:where([data-ui="strc"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="strc"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: calc(var(--tc-focus-ring-width) * -1); }
[data-ui="strc"] ol { margin: 0; padding: 0; list-style: none; }
.ui-strc__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
:where([data-look="standard"], [data-look="standard"] *).ui-strc__card { min-width: 0; overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-strc__card { min-width: 0; overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-strc__card > .tc-head + .ui-strc__body { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-strc__copy { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2-5); border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); white-space: nowrap; }
.ui-strc__copy:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-strc__copy[data-copied] { color: var(--tc-status-success-fg); }
.ui-strc__body { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-4); }
.ui-strc__message { margin: 0; font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-status-danger-fg); white-space: pre-wrap; overflow-wrap: anywhere; }
.ui-strc__message--top { font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); }
/* ----- Frames ----- */
.ui-strc__frames { display: grid; }
.ui-strc__frames[hidden] { display: none; }
.ui-strc__frame { display: grid; grid-template-columns: minmax(0, auto) minmax(0, 1fr); align-items: baseline; column-gap: var(--tc-space-2); padding: var(--tc-space-0-5) 0; font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
.ui-strc__fn { color: var(--tc-text-primary); overflow-wrap: anywhere; }
.ui-strc__frame[data-own] .ui-strc__fn { font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-strong); }
.ui-strc__fn[data-none] { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-muted); }
.ui-strc__frame[data-library] .ui-strc__fn { color: var(--tc-text-secondary); }
.ui-strc__loc { justify-self: start; display: inline-flex; align-items: center; min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-sm); color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: 2px; text-align: left; overflow-wrap: anywhere; }
.ui-strc__loc:hover { background: var(--tc-fill-hover); }
.ui-strc__loc[data-static] { color: var(--tc-text-muted); text-decoration: none; }
.ui-strc__frame[data-library] .ui-strc__loc:not([data-static]) { color: var(--tc-text-secondary); }
.ui-strc__src { grid-column: 1 / -1; margin: var(--tc-space-1) 0 var(--tc-space-1-5); padding: var(--tc-space-1-5) 0; overflow-x: auto; border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); white-space: pre; }
.ui-strc__src-line { display: block; padding: 0 var(--tc-space-2-5) 0 0; }
.ui-strc__src-line[data-here] { background: var(--tc-status-danger-bg); color: var(--tc-text-primary); }
.ui-strc__src-num { display: inline-block; min-width: 4ch; padding: 0 var(--tc-space-2) 0 var(--tc-space-2-5); text-align: right; color: var(--tc-text-muted); user-select: none; }
.ui-strc__src-line[data-here] .ui-strc__src-num { color: var(--tc-status-danger-fg); font-weight: var(--tc-font-weight-semibold); }
/* ----- Library runs ----- */
.ui-strc__fold { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1-5) 0 var(--tc-space-0-5); border-radius: var(--tc-radius-sm); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-strc__fold:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-strc__chev { display: inline-flex; color: var(--tc-icon-muted); transition: transform var(--tc-duration-fast) var(--tc-ease-move); }
[aria-expanded="true"] > .ui-strc__chev { transform: rotate(90deg); }
.ui-strc__frames--lib { padding-left: var(--tc-space-5); border-left: var(--tc-hairline) solid var(--tc-divider); margin-left: var(--tc-space-2); }
.ui-strc__omitted, .ui-strc__empty { margin: 0; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
/* ----- Caused by ----- */
.ui-strc__cause { display: grid; gap: var(--tc-space-1-5); margin-top: var(--tc-space-2); padding: var(--tc-space-3) 0 0 var(--tc-space-3); border-top: var(--tc-hairline) solid var(--tc-divider); border-left: var(--tc-hairline) solid var(--tc-divider); }
.ui-strc__caused { margin: 0; color: var(--tc-text-primary); }
.ui-strc__caused-by { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-strc__name { font-weight: var(--tc-font-weight-strong); color: var(--tc-text-strong); }
@container (max-width: 480px) {
  .ui-strc__frame { grid-template-columns: minmax(0, 1fr); }
  .ui-strc__body { padding-inline: var(--tc-space-3); }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="strc"] *, [data-ui="strc"] *::before, [data-ui="strc"] *::after { animation: none !important; transition: none !important; }
}
@media (forced-colors: active) {
  .ui-strc__src-line[data-here] { outline: var(--tc-hairline) solid CanvasText; }
}
`;
}

if (!customElements.get("tc-stack-trace")) customElements.define("tc-stack-trace", TcStackTrace);

declare global {
  interface HTMLElementTagNameMap {
    "tc-stack-trace": TcStackTrace;
  }
}
