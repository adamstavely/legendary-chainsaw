import { html, svg, type TemplateResult } from "lit";

/*
 * The parts <tc-memory-panel> shares out of its module: the icons, and memory scope – where a memory applies (this
 * chat, this project or everywhere): the words for each, the picker, the badge on a row and the filter, with their
 * styles.
 */

/* ---------- Helpers ---------- */

export const isPromise = (value: unknown): value is Promise<unknown> => !!value && typeof (value as Promise<unknown>).then === "function";
export const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
export const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
/** Textareas grow with their text */
export const grow = (el: HTMLTextAreaElement | null) => {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
};
/** Arrow keys (and Home / End with `ends`) move through a radio group: the index of the option to go to, or -1 */
export const radioStep = (e: KeyboardEvent, at: number, count: number, ends = false) => {
  if (ends && e.key === "Home") return 0;
  if (ends && e.key === "End") return count - 1;
  if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return -1;
  return (at + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + count) % count;
};

/** Sets data-more on a sideways-scrolling row while more content hides past its right edge (the port of useMore) */
export class MoreWatcher {
  private ro: ResizeObserver;
  private mo: MutationObserver;
  constructor(private row: HTMLElement) {
    this.ro = new ResizeObserver(this.check);
    this.ro.observe(row);
    this.mo = new MutationObserver(this.check);
    this.mo.observe(row, { childList: true, subtree: true, characterData: true });
    row.addEventListener("scroll", this.check, { passive: true });
    this.check();
  }
  check = () => this.row.toggleAttribute("data-more", this.row.scrollLeft + this.row.clientWidth < this.row.scrollWidth - 1);
  stop() {
    this.ro.disconnect();
    this.mo.disconnect();
    this.row.removeEventListener("scroll", this.check);
  }
}

/* ---------- Icons ---------- */

export type IconName = "edit" | "pause" | "play" | "forget" | "undo" | "plus" | "search" | "close" | "info" | "arrow";
/* Standard: 14px outline icons */
const ln = (d: string, w = 1.4) => svg`<path d=${d} stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round"></path>`;
const box = (children: TemplateResult, size = 14) => html`<svg width=${size} height=${size} viewBox="0 0 14 14" fill="none" aria-hidden="true">${children}</svg>`;
export const standardIcons: Record<IconName, TemplateResult> = {
  edit: box(ln("M8.6 3.1 10.9 5.4M2.8 11.2l.5-2.6 6-6a1.2 1.2 0 0 1 1.7 0l.6.6a1.2 1.2 0 0 1 0 1.7l-6 6-2.8.3Z")),
  pause: box(ln("M5.3 3.8v6.4M8.7 3.8v6.4", 1.6)),
  play: box(ln("M4.8 3.6v6.8a.4.4 0 0 0 .6.3l5.2-3.4a.4.4 0 0 0 0-.6L5.4 3.3a.4.4 0 0 0-.6.3Z")),
  forget: box(ln("M2.8 4.2h8.4M5.6 4.2V3a.8.8 0 0 1 .8-.8h1.2a.8.8 0 0 1 .8.8v1.2M3.9 4.2l.5 6.6a1 1 0 0 0 1 .9h3.2a1 1 0 0 0 1-.9l.5-6.6")),
  undo: box(ln("M4.6 2.8 2.4 5l2.2 2.2M2.6 5h5.6a3.2 3.2 0 0 1 0 6.4H6"), 12),
  plus: box(ln("M7 3v8M3 7h8")),
  search: box(svg`<circle cx="6.2" cy="6.2" r="3.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></circle>${ln("m8.9 8.9 2.4 2.4")}`),
  close: box(ln("m4 4 6 6m0-6-6 6"), 12),
  info: box(svg`<circle cx="7" cy="7" r="5.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></circle>${ln("M7 6.4v3M7 4.6v.01", 1.6)}`),
  arrow: box(ln("M2.5 7h8M7.5 4l3 3-3 3"), 12),
};
/* Clean: 16px, thin 1.1px lines with round caps – or solid shapes */
const glyph = (d: string, solid = false) =>
  html`<svg viewBox="0 0 16 16" class="ui-mp__glyph" ?data-solid=${solid} aria-hidden="true">${svg`<path d=${d} fill-rule="evenodd"></path>`}</svg>`;
export const cleanIcons: Record<IconName, TemplateResult> = {
  edit: glyph("M9.8 3.7l2.5 2.5M3 13l.6-3 6.9-6.9a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2L6 12.4 3 13Z"),
  pause: glyph("M4.5 3.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-9Zm4 0a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-9Z", true),
  play: glyph("M4.5 3.4v9.2a.9.9 0 0 0 1.37.77l7.4-4.6a.9.9 0 0 0 0-1.54l-7.4-4.6a.9.9 0 0 0-1.37.77Z", true),
  forget: glyph("M2.5 4.5h11M6.5 4.5V3.2a.7.7 0 0 1 .7-.7h1.6a.7.7 0 0 1 .7.7v1.3M4 4.5l.6 8a1.1 1.1 0 0 0 1.1 1h4.6a1.1 1.1 0 0 0 1.1-1l.6-8M6.8 7.2v3.6M9.2 7.2v3.6"),
  undo: glyph("M5.5 3.5 3 6l2.5 2.5M3.2 6h6.3a3.5 3.5 0 0 1 0 7H7"),
  plus: glyph("M8 3.5v9M3.5 8h9"),
  search: glyph("M7.2 11.9a4.7 4.7 0 1 0 0-9.4 4.7 4.7 0 0 0 0 9.4ZM10.6 10.6l2.9 2.9"),
  close: glyph("m4.5 4.5 7 7m0-7-7 7"),
  info: glyph("M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm0 5.4a.6.6 0 0 0-.6.6v3.6a.6.6 0 0 0 1.2 0V7.5a.6.6 0 0 0-.6-.6Zm0-2.3a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6Z", true),
  arrow: glyph("M3.5 8h9M9 4.5 12.5 8 9 11.5"),
};

/* ---------- Scope ---------- */

/** Where a memory applies: only in this chat, in this project, or everywhere (the account) */
export type MemoryScope = "chat" | "project" | "account";
export const SCOPES: MemoryScope[] = ["chat", "project", "account"];

/** The words for a scope; a named chat or project shows its name */
export const scopeLabel = (scope: MemoryScope, names: { chatTitle?: string; projectName?: string }) =>
  scope === "chat" ? names.chatTitle || "This chat" : scope === "project" ? names.projectName || "This project" : "Everywhere";

/**
 * A radio group of scopes – one tab stop, arrows (and Home / End) move and pick (`keyed`), a click picks. `options`
 * may start with null (shown as `all`), for a filter
 */
export const scopePicker = <T extends MemoryScope | null>(
  options: T[],
  value: T,
  pick: (scope: T, keyed: boolean) => void,
  label: string,
  names: { chatTitle?: string; projectName?: string },
  { all = "All", cls = "ui-mp__scopes" } = {},
) => {
  const onKey = (e: KeyboardEvent) => {
    const n = options.length;
    const at = Math.max(0, options.indexOf(value));
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? (at + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (at - 1 + n) % n : -1;
    if (next < 0) return;
    e.preventDefault();
    e.stopPropagation();
    pick(options[next], true);
    (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };
  return html`<div class=${cls} role="radiogroup" aria-label=${label} @keydown=${onKey}>
    ${options.map((o) => {
      const on = o === value;
      return html`<button type="button" role="radio" class="ui-mp__scope" data-scope=${o ?? "all"} aria-checked=${on ? "true" : "false"} tabindex=${on ? 0 : -1} @click=${() => pick(o, false)}>${o ? scopeLabel(o, names) : all}</button>`;
    })}
  </div>`;
};

/** The styles of the parts above, added to the element's own */
export const memoryPanelPartsCss = /* css */ `
/* ----- Scope: a small label on each memory, a picker where it's chosen, a filter under the categories ----- */
.ui-mp__scope-badge { display: inline-flex; flex: none; align-items: center; max-width: 50%; min-height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fill-default); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.ui-mp__scope-badge:hover, .ui-mp__scope-badge[aria-expanded="true"] { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-mp__scope-badge[data-scope="chat"] { background: var(--tc-tone-amber-bg); color: var(--tc-tone-amber-fg); }
.ui-mp__scope-badge[data-scope="project"] { background: var(--tc-tone-violet-bg); color: var(--tc-tone-violet-fg); }
.ui-mp__scopes, .ui-mp__scope-filter { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-mp__scope-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); min-width: 0; margin-top: var(--tc-space-1-5); }
.ui-mp__scope-caption { font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-mp__scope-filter { grid-column: 1 / -1; padding: var(--tc-space-0-5) 0 0; }
.ui-mp__scope { display: inline-flex; flex: none; align-items: center; max-width: 100%; height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-mp__scope:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-mp__scope[aria-checked="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-selected); color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
`;
