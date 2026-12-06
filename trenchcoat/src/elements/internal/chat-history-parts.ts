import { html, nothing, svg, type TemplateResult } from "lit";
import type { Look } from "./look";

/*
 * The parts <tc-chat-history> shares out of its module: the icons, the match marks, the message excerpts that
 * content search shows, the tag pills on a row and the tag filter above the list – with their styles.
 */

/* ---------- Icons: Standard 24-unit outlines at 16px, Clean thin 16px glyphs ---------- */

export type IconName = "search" | "close" | "compose" | "pin" | "more" | "chevron" | "folder" | "undo" | "context" | "tag";
const outline = (d: string) => html`<svg viewBox="0 0 24 24" class="ui-chh__glyph" aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
const thin = (d: string, solid = false) => html`<svg viewBox="0 0 16 16" class="ui-chh__glyph" ?data-solid=${solid} aria-hidden="true">${svg`<path d=${d}></path>`}</svg>`;
export const ICONS: Record<Look, Record<IconName, TemplateResult>> = {
  standard: {
    search: outline("M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6ZM15.8 15.8 20 20"),
    close: outline("m7.5 7.5 9 9m0-9-9 9"),
    compose: outline("M11 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V13M17.6 4.4a1.9 1.9 0 0 1 2.7 2.7L12.5 15l-3.5.8.8-3.5 7.8-7.9Z"),
    pin: outline("M9.5 4.5h5M10.5 4.5v5.2L7.5 13v1.5h9V13l-3-3.3V4.5M12 14.5v5"),
    more: outline("M6 12h.01M12 12h.01M18 12h.01"),
    chevron: outline("M6.5 9.5 12 15l5.5-5.5"),
    folder: outline("M4 7.5A1.5 1.5 0 0 1 5.5 6h3.8l2 2h7.2A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-10Z"),
    undo: outline("M8 6 4.5 9.5 8 13M5 9.5h9a4.5 4.5 0 0 1 0 9h-3"),
    context: outline("M12 4 4 8l8 4 8-4-8-4ZM4 12l8 4 8-4M4 16l8 4 8-4"),
    tag: outline("M4.5 4.5h6.6l8.4 8.4-6.6 6.6-8.4-8.4V4.5ZM8.5 8.5h.01"),
  },
  clean: {
    search: thin("M7.2 11.9a4.7 4.7 0 1 0 0-9.4 4.7 4.7 0 0 0 0 9.4ZM10.6 10.6l2.9 2.9"),
    close: thin("m4.5 4.5 7 7m0-7-7 7"),
    compose: thin("M7.5 2.5h-4a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-4M11.8 2.2a1.3 1.3 0 0 1 1.9 1.9L8.2 9.6l-2.4.6.6-2.4 5.4-5.6Z"),
    pin: thin("M6 2.5h4M6.8 2.5v3.6L4.8 8.5v1h6.4v-1l-2-2.4V2.5M8 9.5v4"),
    more: thin("M3.5 9.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Zm4.5 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Zm4.5 0a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z", true),
    chevron: thin("M4.5 6.25 8 9.75l3.5-3.5"),
    folder: thin("M2 4.5a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-7.5Z"),
    undo: thin("M5.5 3.5 3 6l2.5 2.5M3.2 6h6.3a3.5 3.5 0 0 1 0 7H7"),
    context: thin("M8 2.5 2.5 5.25 8 8l5.5-2.75L8 2.5ZM2.5 8 8 10.75 13.5 8M2.5 10.75 8 13.5l5.5-2.75"),
    tag: thin("M2.5 2.5h4.6l6.4 6.4-4.6 4.6-6.4-6.4V2.5ZM5.25 5.25h.01"),
  },
};

/** The title with every match of `query` marked */
export const marked = (text: string, query: string) => {
  if (!query) return text;
  const lower = text.toLowerCase();
  const parts: (string | TemplateResult)[] = [];
  let at = 0;
  for (let i = lower.indexOf(query); i >= 0; i = lower.indexOf(query, i + query.length)) {
    if (i > at) parts.push(text.slice(at, i));
    parts.push(html`<mark class="ui-chh__mark">${text.slice(i, i + query.length)}</mark>`);
    at = i + query.length;
  }
  parts.push(text.slice(at));
  return parts;
};

/**
 * A short excerpt of `text` around the first match of `query` (lower case): a few words before it, then the rest –
 * the row's CSS cuts the end. An ellipsis says something was left out at the start
 */
export const excerpt = (text: string, query: string, before = 32) => {
  const flat = text.replace(/\s+/g, " ").trim();
  const i = flat.toLowerCase().indexOf(query);
  if (i <= before) return flat;
  // Start at a word: the first space after the cut, if there's one before the match
  const cut = i - before;
  const space = flat.indexOf(" ", cut);
  const from = space >= 0 && space < i ? space + 1 : cut;
  return `…${flat.slice(from)}`;
};

/** Every tag in use, the page's `tags` first in their order, then the rest by name */
export const allTags = (known: readonly string[], chats: readonly { tags?: string[] }[]) => {
  const seen = new Set(known);
  const more = new Set<string>();
  for (const c of chats) for (const t of c.tags ?? []) if (!seen.has(t)) more.add(t);
  return [...known, ...[...more].sort((a, b) => a.localeCompare(b))];
};

/** A row's tags as small pills – up to `max`, then "+N" */
export const tagPills = (tags: readonly string[] | undefined, max = 2) => {
  if (!tags?.length) return nothing;
  const shown = tags.slice(0, max);
  const more = tags.length - shown.length;
  return html`<span class="ui-chh__tags" aria-hidden="true">${shown.map((t) => html`<span class="ui-chh__tag">${t}</span>`)}${more > 0 ? html`<span class="ui-chh__tag ui-chh__tag--more">+${more}</span>` : nothing}</span>`;
};

/**
 * The tag filter: All, then each tag – a radio group with one tab stop; ← → Home End move and pick
 * (`pick(null)` is All)
 */
export const tagFilter = (tags: readonly string[], value: string | null, pick: (tag: string | null) => void, label = "Filter by tag") => {
  if (!tags.length) return nothing;
  const options = [null, ...tags];
  const onKey = (e: KeyboardEvent) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const at = Math.max(0, options.indexOf(value));
    const n = options.length;
    const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (at + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + n) % n;
    pick(options[next]);
    const buttons = (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="radio"]');
    buttons[next]?.focus();
    buttons[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return html`<div class="ui-chh__tagbar" role="radiogroup" aria-label=${label} @keydown=${onKey}>
    ${options.map((t) => {
      const on = value === t;
      return html`<button type="button" role="radio" class="ui-chh__chip" aria-checked=${on ? "true" : "false"} tabindex=${on ? 0 : -1} @click=${() => pick(t)}>${t ?? "All"}</button>`;
    })}
  </div>`;
};

/**
 * The Tags part of a chat's menu: every tag as a checkbox item (`set` gets the chat's tags with it ticked or not),
 * then `add` – the Add tag… item
 */
export const tagMenu = (tags: readonly string[], on: readonly string[], set: (tags: string[]) => void, add: TemplateResult) =>
  html`<div class="ui-chh__menu-sep" role="separator"></div>
    <div role="group" aria-label="Tags">
      <div class="ui-chh__menu-label" aria-hidden="true">Tags</div>
      ${tags.map((t) => {
        const checked = on.includes(t);
        return html`<button
          type="button"
          role="menuitemcheckbox"
          tabindex="-1"
          class="ui-chh__menu-item"
          aria-checked=${checked ? "true" : "false"}
          @click=${() => set(checked ? on.filter((x) => x !== t) : [...on, t])}
        ><span>${t}</span><span class="ui-chh__menu-check" aria-hidden="true">${checked ? "✓" : ""}</span></button>`;
      })}
      ${add}
    </div>`;

/** The styles of the parts above, added to the element's own */
export const chatHistoryPartsCss = /* css */ `
/* Rename in place: the field pattern inside the row */
.ui-chh__rename { flex: 1; min-width: 0; height: 26px; margin: 0 0 0 calc(-1 * var(--tc-space-1-5)); padding: 0 var(--tc-space-1-5); border: 0; border-radius: var(--tc-radius-sm); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow-focus); font: inherit; color: var(--tc-text-primary); caret-color: var(--tc-accent); outline: none; }
.ui-chh__empty { padding: var(--tc-space-6) var(--tc-space-2) var(--tc-space-5); font-size: var(--tc-font-size-md); text-align: center; color: var(--tc-text-muted); overflow-wrap: anywhere; }
/* ----- In context: what's loaded from earlier chats, each with Remove ----- */
.ui-chh__ctx { display: grid; border-top: var(--tc-hairline) solid var(--tc-divider); }
:where([data-look="standard"], [data-look="standard"] *).ui-chh__ctx { padding: var(--tc-space-2) var(--tc-space-2-5) var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-chh__ctx { padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-2-5); }
.ui-chh__ctx-head { display: flex; align-items: center; gap: var(--tc-space-1-5); margin: 0 0 var(--tc-space-1-5); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-chh__ctx-head .ui-chh__glyph { width: 14px; height: 14px; color: var(--tc-accent-text); }
.ui-chh__ctx-count { min-width: 18px; height: 18px; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-badge); background: var(--tc-accent-subtle); color: var(--tc-accent-text); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-none); letter-spacing: normal; text-align: center; display: inline-grid; place-items: center; text-transform: none; font-variant-numeric: tabular-nums; }
.ui-chh__ctx-body { display: grid; gap: var(--tc-space-2); max-height: 220px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.ui-chh__ctx-src { display: grid; gap: var(--tc-space-0-5); padding: var(--tc-space-1-5) var(--tc-space-1) var(--tc-space-1-5) var(--tc-space-2-5); border-radius: var(--tc-radius-md); background: var(--tc-fill-subtle); box-shadow: inset 2px 0 0 var(--tc-accent); }
.ui-chh__ctx-title { display: flex; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-chh__ctx-name { flex: 1; min-width: 0; overflow: hidden; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); white-space: nowrap; text-overflow: ellipsis; }
.ui-chh__ctx-list { display: grid; margin: 0; padding: 0; list-style: none; }
.ui-chh__ctx-item { display: flex; align-items: flex-start; gap: var(--tc-space-1); min-width: 0; }
.ui-chh__ctx-text { flex: 1; min-width: 0; padding: var(--tc-space-1) 0; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); overflow-wrap: anywhere; }
.ui-chh__ctx-kind { margin-right: var(--tc-space-1-5); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-muted); }
.ui-chh__ctx-remove { display: grid; flex: none; place-items: center; width: 24px; height: 24px; border-radius: var(--tc-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-instant) var(--tc-ease-standard), color var(--tc-duration-instant) var(--tc-ease-standard); }
.ui-chh__ctx-remove:hover { background: var(--tc-fill-default); color: var(--tc-text-primary); }
.ui-chh__ctx-remove .ui-chh__glyph { width: 14px; height: 14px; }
.ui-chh__ctx-mark { display: grid; flex: none; place-items: center; color: var(--tc-accent-text); }
.ui-chh__ctx-mark .ui-chh__glyph { width: 14px; height: 14px; }
.ui-chh__item:is(:hover, [data-menu]) .ui-chh__ctx-mark { display: none; }
/* ----- Tags: small neutral pills on a row ----- */
.ui-chh__tags { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); max-width: 45%; overflow: hidden; }
.ui-chh__tag { display: inline-flex; flex: none; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fill-default); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); white-space: nowrap; }
.ui-chh__tag--more { background: none; color: var(--tc-text-muted); }
.ui-chh__item:is(:hover, [data-menu]) .ui-chh__tags { display: none; }
/* ----- The tag filter: chips under the search ----- */
.ui-chh__tagbar { display: flex; gap: var(--tc-space-1); min-width: 0; padding: var(--tc-space-0-5) var(--tc-space-1); overflow-x: auto; scrollbar-width: none; }
.ui-chh__tagbar::-webkit-scrollbar { display: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-chh__tagbar { margin: var(--tc-space-0-5) var(--tc-space-1-5) var(--tc-space-1); }
:where([data-look="clean"], [data-look="clean"] *).ui-chh__tagbar { margin: var(--tc-space-0-5) var(--tc-space-2) var(--tc-space-1); }
.ui-chh__chip { display: inline-flex; flex: none; align-items: center; height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm) !important; border-radius: var(--tc-control-radius-sm); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-secondary); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-chh__chip:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-chh__chip[aria-checked="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-selected); color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
/* ----- Content search: a matching message on one line, its chat's title after it (rows keep one height) ----- */
.ui-chh__hit { display: flex; flex: 1 1 auto; align-items: baseline; gap: var(--tc-space-1-5); min-width: 0; }
.ui-chh__hit-text, .ui-chh__hit-from { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-chh__hit-text { flex: 1 1 auto; }
.ui-chh__hit-from { flex: 0 1 auto; max-width: 40%; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); font-weight: var(--tc-font-weight-regular); }
.ui-chh__menu-item[role="menuitemcheckbox"] .ui-chh__glyph { width: 14px; height: 14px; }
`;
