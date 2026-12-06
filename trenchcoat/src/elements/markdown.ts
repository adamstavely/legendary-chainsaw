import { html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { guard } from "lit/directives/guard.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { MarkdownStream, type MarkdownBlock, type MarkdownInline, plainText } from "./internal/markdown-parse";
import { safeMediaUrl } from "./internal/safe-media";
import { safeUrl } from "./internal/safe-url";
import "./code-block";

export type { MarkdownAlign, MarkdownBlock, MarkdownInline, MarkdownListItem } from "./internal/markdown-parse";
export { parseMarkdown, MarkdownStream } from "./internal/markdown-parse";

/*
 * <tc-markdown> – Markdown an assistant writes, rendered as prose while it streams in. Headings, paragraphs, **strong**,
 * *emphasis*, ~~strikethrough~~, `code`, links, images, ordered, unordered and task lists (nested), blockquotes, tables
 * with alignment, rules and fenced code (drawn by <tc-code-block>: its language, colours and Copy).
 *
 *   <tc-markdown .content=${answer} streaming></tc-markdown>
 *
 * `content` can grow every frame: only the last block is parsed and rendered again – every block before it is settled
 * and kept. Nothing half-typed flashes: an unclosed `**` stays the characters it is until its closer arrives, and a
 * fence that isn't closed yet is an open code block, its caret blinking. While `streaming`, a caret sits at the end.
 * Raw HTML is never injected – `<b>` shows as the text "<b>". Links go through safeUrl (a `javascript:` link becomes
 * plain text); links to other sites open in a new tab with rel="noopener noreferrer" and say so to screen readers, and
 * each click fires a cancelable tc-link-click. Images go through the media rule and always carry their alt text.
 * A wide table scrolls sideways inside its own box, which then takes focus so keyboard users can scroll it.
 * Frameless in both looks – prose inside the page's own card; the looks differ only in heading weight.
 */

/** Detail of tc-link-click: the link that was clicked */
export type MarkdownLinkClick = { href: string; text: string; external: boolean };
/** Words the element says itself */
export type MarkdownLabels = {
  /** Read after a link that opens in a new tab */
  newTab: string;
  /** A scrolling table's name */
  table: string;
  /** A task item that's done / not done, read with its checkbox */
  done: string;
  notDone: string;
};
export const defaultMarkdownLabels: MarkdownLabels = { newTab: "(opens in a new tab)", table: "Table", done: "Done", notDone: "Not done" };

const isExternal = (href: string) => /^https?:\/\//i.test(href);
const caret = html`<span class="ui-md__caret" aria-hidden="true"></span>`;

let instances = 0;

/**
 * Markdown rendered as prose, safe to stream: only the last block is parsed again, nothing half-typed flashes, raw HTML is escaped and links are checked.
 * @tag tc-markdown
 * @fires tc-link-click - A link was clicked ({ href, text, external }: MarkdownLinkClick); cancelable – prevented, the browser doesn't follow it
 */
export class TcMarkdown extends TcElement {
  static override ui = "md";

  /** The Markdown to render; may grow every frame while it streams */
  @property() accessor content = "";
  /** More is coming: a caret blinks at the end and an open fence's code streams */
  @property({ type: Boolean, reflect: true }) accessor streaming = false;
  /** A single newline is a line break, as in chat; off, it's a space (CommonMark) */
  @property({ type: Boolean }) accessor breaks = false;
  /** Added to every heading level: 1 makes `#` an h2, for Markdown inside a page that has its own h1 */
  @property({ type: Number, attribute: "heading-offset" }) accessor headingOffset = 0;
  /** Line numbers in fenced code */
  @property({ type: Boolean, attribute: "code-line-numbers" }) accessor codeLineNumbers = false;
  /** Words the element says itself, merged over defaultMarkdownLabels */
  @property({ attribute: false }) accessor labels: Partial<MarkdownLabels> = {};

  private readonly uid = `tc-md${++instances}`;
  private readonly stream = new MarkdownStream();
  private ro?: ResizeObserver;

  private get words(): MarkdownLabels {
    return { ...defaultMarkdownLabels, ...this.labels };
  }

  /** How many characters the last update parsed – an append parses only the last block */
  get parsedLength() {
    return this.stream.parsed;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.ro?.disconnect();
    this.ro = undefined;
  }

  protected override updated(changed: PropertyValues) {
    super.updated(changed);
    // A table that overflows becomes a focusable region, so it can be scrolled from the keyboard
    const wraps = [...this.querySelectorAll<HTMLElement>(".ui-md__table-wrap")].filter((w) => w.closest("[data-ui]") === this);
    if (wraps.length && !this.ro && typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(() => this.syncTables());
      this.ro.observe(this);
    }
    this.syncTables();
  }

  private syncTables() {
    for (const w of this.querySelectorAll<HTMLElement>(".ui-md__table-wrap")) {
      if (w.closest("[data-ui]") !== this) continue;
      const scrolls = w.scrollWidth > w.clientWidth + 1;
      if (scrolls) {
        w.tabIndex = 0;
        w.setAttribute("role", "region");
        w.setAttribute("aria-label", this.words.table);
      } else if (w.hasAttribute("tabindex")) {
        w.removeAttribute("tabindex");
        w.removeAttribute("role");
        w.removeAttribute("aria-label");
      }
    }
  }

  private onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a.ui-md__link");
    if (!a || a.closest("[data-ui]") !== this) return;
    const href = a.getAttribute("href") ?? "";
    const detail: MarkdownLinkClick = { href, text: a.dataset.text ?? a.textContent ?? "", external: a.target === "_blank" };
    if (!this.emit<MarkdownLinkClick>("tc-link-click", detail, { cancelable: true })) e.preventDefault();
  };

  /* ---------- Inline ---------- */

  private runs(runs: MarkdownInline[], end?: TemplateResult): unknown[] {
    const out: unknown[] = runs.map((r) => this.run(r));
    if (end) out.push(end);
    return out;
  }

  private text(v: string) {
    if (!this.breaks || !v.includes("\n")) return v;
    return v.split("\n").map((line, i) => (i ? html`<br />${line}` : line));
  }

  private run(r: MarkdownInline): unknown {
    switch (r.t) {
      case "text":
        return this.text(r.v);
      case "br":
        return html`<br />`;
      case "code":
        return html`<code class="ui-md__code-inline">${r.v}</code>`;
      case "strong":
        return html`<strong class="ui-md__strong">${this.runs(r.c)}</strong>`;
      case "em":
        return html`<em>${this.runs(r.c)}</em>`;
      case "del":
        return html`<del class="ui-md__del">${this.runs(r.c)}</del>`;
      case "img": {
        const src = safeMediaUrl(r.src);
        if (!src) return r.alt ? html`<span class="ui-md__img-alt">${r.alt}</span>` : nothing;
        return html`<img class="ui-md__img" src=${src} alt=${r.alt} title=${ifDefined(r.title)} loading="lazy" />`;
      }
      case "link": {
        const href = safeUrl(r.href);
        if (!href) return html`<span class="ui-md__unsafe">${this.runs(r.c)}</span>`;
        const ext = isExternal(href);
        return html`<a
          class="ui-md__link"
          href=${href}
          title=${ifDefined(r.title)}
          target=${ifDefined(ext ? "_blank" : undefined)}
          rel=${ifDefined(ext ? "noopener noreferrer" : undefined)}
          data-text=${plainText(r.c)}
          >${this.runs(r.c)}${ext ? html`<span class="ui-md__sr"> ${this.words.newTab}</span>` : nothing}</a
        >`;
      }
    }
  }

  /* ---------- Blocks ---------- */

  private heading(level: number, body: unknown) {
    switch (Math.max(1, Math.min(6, level + Math.max(0, Math.round(this.headingOffset || 0))))) {
      case 1:
        return html`<h1 class="ui-md__h" data-level="1">${body}</h1>`;
      case 2:
        return html`<h2 class="ui-md__h" data-level="2">${body}</h2>`;
      case 3:
        return html`<h3 class="ui-md__h" data-level="3">${body}</h3>`;
      case 4:
        return html`<h4 class="ui-md__h" data-level="4">${body}</h4>`;
      case 5:
        return html`<h5 class="ui-md__h" data-level="5">${body}</h5>`;
      default:
        return html`<h6 class="ui-md__h" data-level="6">${body}</h6>`;
    }
  }

  /** One block. `tail` is true for the document's last block while streaming: the caret goes at its end */
  private block(b: MarkdownBlock, key: string, tail: boolean): unknown {
    const end = tail ? caret : undefined;
    switch (b.t) {
      case "p":
        return html`<p class="ui-md__p">${this.runs(b.c, end)}</p>`;
      case "h":
        return this.heading(b.level, this.runs(b.c, end));
      case "hr":
        return html`<hr class="ui-md__hr" />${end ?? nothing}`;
      case "code":
        return html`<tc-code-block
          class="ui-md__code"
          .code=${b.v}
          language=${b.lang}
          ?streaming=${tail && b.open}
          .lineNumbers=${this.codeLineNumbers}
        ></tc-code-block>`;
      case "quote":
        return html`<blockquote class="ui-md__quote">${this.blocks(b.blocks, `${key}q`, tail)}</blockquote>`;
      case "table":
        return html`<div class="ui-md__table-wrap">
          <table class="ui-md__table">
            <thead>
              <tr>
                ${b.head.map((c, k) => html`<th scope="col" data-align=${ifDefined(b.align[k] ?? undefined)}>${this.runs(c)}</th>`)}
              </tr>
            </thead>
            <tbody>
              ${b.rows.map(
                (row, r) =>
                  html`<tr>
                    ${row.map((c, k) => html`<td data-align=${ifDefined(b.align[k] ?? undefined)}>${this.runs(c, tail && r === b.rows.length - 1 && k === row.length - 1 ? end : undefined)}</td>`)}
                  </tr>`,
              )}
            </tbody>
          </table>
        </div>`;
      case "list": {
        const items = b.items.map((item, k) => {
          const last = tail && k === b.items.length - 1;
          const id = `${this.uid}-${key}-${k}`;
          // A tight item's single paragraph is its text, without a <p> around it
          const body =
            b.tight && item.blocks[0]?.t === "p"
              ? html`<span class="ui-md__item-text" id=${id}>${this.runs(item.blocks[0].c, last && item.blocks.length === 1 ? caret : undefined)}</span>${this.blocks(item.blocks.slice(1), `${key}-${k}`, last, 1)}`
              : item.task === null
                ? this.blocks(item.blocks, `${key}-${k}`, last)
                : html`<div class="ui-md__item-body" id=${id}>${this.blocks(item.blocks, `${key}-${k}`, last)}</div>`;
          if (item.task === null) return html`<li class="ui-md__item">${body}</li>`;
          return html`<li class="ui-md__item ui-md__task" ?data-done=${item.task}>
            <input
              class="ui-md__check"
              type="checkbox"
              disabled
              .checked=${item.task}
              aria-labelledby=${`${id}-state ${id}`}
            /><span class="ui-md__sr" id=${`${id}-state`}>${item.task ? this.words.done : this.words.notDone}:</span>${body}
          </li>`;
        });
        return b.ordered
          ? html`<ol class="ui-md__list" start=${ifDefined(b.start !== 1 ? b.start : undefined)}>${items}</ol>`
          : html`<ul class="ui-md__list" ?data-tasks=${b.items.some((i) => i.task !== null)}>${items}</ul>`;
      }
    }
  }

  /** Nested blocks (inside a quote or a list item); `from` keeps keys stable when the first was drawn on its own */
  private blocks(list: MarkdownBlock[], key: string, tail: boolean, from = 0): unknown[] {
    return list.map((b, k) => this.block(b, `${key}.${k + from}`, tail && k === list.length - 1));
  }

  protected override render() {
    const blocks = this.stream.update(this.content ?? "");
    const streaming = this.streaming;
    return html`<div class="ui-md__body" aria-busy=${streaming ? "true" : "false"} @click=${this.onClick}>
      ${repeat(
        blocks,
        (b) => b.start,
        (b, k) => {
          const tail = streaming && k === blocks.length - 1;
          // A settled block is the same object every frame: guard skips it, so only the last one renders again
          return guard([b.block, tail, this.breaks, this.headingOffset, this.codeLineNumbers, this.labels], () => this.block(b.block, `b${b.start}`, tail));
        },
      )}
      ${streaming && !blocks.length ? html`<p class="ui-md__p">${caret}</p>` : nothing}
    </div>`;
  }

  static override css = /* css */ `
[data-ui="md"] {
  --tc-md-quote-bar: 3px;
  --tc-md-check: 14px;
  box-sizing: border-box;
  container-type: inline-size;
  display: block;
  min-width: 0;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-lg);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-primary);
  text-align: left;
  overflow-wrap: anywhere;
  -webkit-font-smoothing: antialiased;
}
[data-ui="md"] *, [data-ui="md"] *::before, [data-ui="md"] *::after { box-sizing: border-box; }
.ui-md__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-md__body > :first-child, .ui-md__quote > :first-child, .ui-md__item > :first-child { margin-top: 0; }
.ui-md__body > :last-child, .ui-md__quote > :last-child, .ui-md__item > :last-child { margin-bottom: 0; }
.ui-md__p { margin: 0 0 var(--tc-space-3); }
/* ----- Headings ----- */
.ui-md__h { margin: var(--tc-space-5) 0 var(--tc-space-2); color: var(--tc-text-strong); font-weight: var(--tc-font-weight-semibold); }
:where([data-look="clean"], [data-look="clean"] *) .ui-md__h { font-weight: var(--tc-font-weight-strong); }
.ui-md__h[data-level="1"] { font-size: var(--tc-font-size-2xl); line-height: var(--tc-line-height-display-sm); }
.ui-md__h[data-level="2"] { font-size: var(--tc-font-size-xl); line-height: var(--tc-line-height-loose); }
.ui-md__h[data-level="3"] { font-size: var(--tc-font-size-lg-plus); line-height: var(--tc-line-height-relaxed); }
.ui-md__h[data-level="4"], .ui-md__h[data-level="5"], .ui-md__h[data-level="6"] { font-size: var(--tc-font-size-lg); line-height: var(--tc-line-height-normal); }
.ui-md__h[data-level="6"] { color: var(--tc-text-secondary); }
/* ----- Inline ----- */
.ui-md__strong { font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-strong); }
.ui-md__del { color: var(--tc-text-secondary); }
.ui-md__code-inline { padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-xs); background: var(--tc-surface-sunken); font-family: var(--tc-font-mono); font-size: 0.9em; overflow-wrap: anywhere; }
.ui-md__link { color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: 2px; border-radius: var(--tc-radius-2xs); }
.ui-md__link:hover { text-decoration-thickness: 2px; }
.ui-md__link:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-md__img { display: inline-block; max-width: 100%; height: auto; border-radius: var(--tc-radius-md); vertical-align: middle; }
.ui-md__img-alt { color: var(--tc-text-secondary); font-style: italic; }
/* ----- Lists ----- */
.ui-md__list { margin: 0 0 var(--tc-space-3); padding-left: var(--tc-space-6); }
.ui-md__item + .ui-md__item { margin-top: var(--tc-space-1); }
.ui-md__item > .ui-md__list { margin: var(--tc-space-1) 0 0; }
.ui-md__item::marker { color: var(--tc-text-muted); }
.ui-md__list[data-tasks] { padding-left: var(--tc-space-1); list-style: none; }
.ui-md__task { position: relative; padding-left: var(--tc-space-6); }
.ui-md__check { position: absolute; left: 0; top: 0.2em; width: var(--tc-md-check); height: var(--tc-md-check); margin: 0; accent-color: var(--tc-accent); }
.ui-md__task[data-done] > .ui-md__item-text { color: var(--tc-text-secondary); text-decoration: line-through; }
/* ----- Quotes, rules, code ----- */
.ui-md__quote { margin: 0 0 var(--tc-space-3); padding: var(--tc-space-0-5) 0 var(--tc-space-0-5) var(--tc-space-3); border-left: var(--tc-md-quote-bar) solid var(--tc-border-default); color: var(--tc-text-secondary); }
.ui-md__hr { margin: var(--tc-space-4) 0; border: 0; border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-md__code { display: block; margin: 0 0 var(--tc-space-3); }
/* ----- Tables ----- */
.ui-md__table-wrap { max-width: 100%; margin: 0 0 var(--tc-space-3); overflow-x: auto; border-radius: var(--tc-radius-md); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-md__table-wrap:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-md__table { width: 100%; border-collapse: collapse; font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); font-variant-numeric: tabular-nums; }
.ui-md__table th, .ui-md__table td { padding: var(--tc-space-1-5) var(--tc-space-2-5); text-align: left; vertical-align: top; }
.ui-md__table th { font-weight: var(--tc-font-weight-strong); color: var(--tc-text-strong); white-space: nowrap; background: var(--tc-surface-sunken); }
.ui-md__table tbody tr { border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-md__table [data-align="center"] { text-align: center; }
.ui-md__table [data-align="right"] { text-align: right; }
/* ----- The caret while streaming ----- */
.ui-md__caret { display: inline-block; width: 0.5em; height: 1.1em; margin-left: var(--tc-space-0-5); border-radius: var(--tc-radius-2xs); background: var(--tc-text-primary); vertical-align: text-bottom; animation: ui-md-blink var(--tc-duration-shimmer) steps(2, start) infinite; }
@keyframes ui-md-blink { to { visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  .ui-md__caret { animation: none; }
}
@media (forced-colors: active) {
  .ui-md__caret { background: CanvasText; forced-color-adjust: none; }
  .ui-md__quote { border-left-color: CanvasText; }
}
`;
}

if (!customElements.get("tc-markdown")) customElements.define("tc-markdown", TcMarkdown);

declare global {
  interface HTMLElementTagNameMap {
    "tc-markdown": TcMarkdown;
  }
}
