import { html, nothing, type TemplateResult } from "lit";

/*
 * The parts <tc-chat-history> keeps out of its module: the message excerpts that content search shows, the tag
 * pills on a row and the tag filter above the list – with their styles.
 */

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

/** The foot (hints, Undo) and the actions menu – in the element's CSS where they were, ahead of its media rules */
export const chatHistoryFootCss = /* css */ `
/* ----- Foot: the keyboard hints, or Undo after a delete ----- */
.ui-chh__foot { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
:where([data-look="standard"], [data-look="standard"] *).ui-chh__foot { min-height: 38px; padding: var(--tc-space-1) var(--tc-space-1) 0 var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-chh__foot { min-height: 40px; padding: 0 var(--tc-space-2) 0 var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-chh__hints { display: flex; flex: 1; align-items: center; gap: var(--tc-space-3); min-width: 0; overflow: hidden; white-space: nowrap; }
.ui-chh__hint { display: inline-flex; align-items: center; gap: var(--tc-space-1); }
.ui-chh__hint kbd, .ui-chh__kbd { display: inline-grid; place-items: center; min-width: var(--tc-kbd-h); height: var(--tc-kbd-h); padding: 0 var(--tc-kbd-px); border-radius: var(--tc-kbd-radius); background: var(--tc-kbd-bg); box-shadow: var(--tc-kbd-shadow); font-family: inherit; font-size: var(--tc-kbd-font-size); line-height: var(--tc-kbd-h); font-weight: var(--tc-kbd-font-weight); color: var(--tc-kbd-fg); }
.ui-chh__hint kbd + kbd { margin-left: calc(-1 * var(--tc-space-0-5)); }
.ui-chh__deleted { display: flex; flex: 1; min-width: 0; animation: ui-chh-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
.ui-chh__deleted-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
/* Undo: Button's secondary (small in Standard, the default size in Clean) */
.ui-chh__undo { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm) 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); line-height: var(--tc-line-height-normal); color: var(--tc-action-secondary-fg); white-space: nowrap; animation: ui-chh-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
:where([data-look="clean"], [data-look="clean"] *).ui-chh__undo { gap: var(--tc-space-1-5); height: var(--tc-control-h-md); padding: 0 var(--tc-control-px-md) 0 var(--tc-space-2); border-radius: var(--tc-control-radius-md); }
.ui-chh__undo:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-chh__undo .ui-chh__glyph { width: 14px; height: 14px; }
/* ----- The actions menu: the menu pattern, hung from the row ----- */
[data-ui="chh"] { position: relative; }
.ui-chh__menu { position: absolute; z-index: var(--tc-z-dropdown); display: grid; gap: var(--tc-space-0-5); width: 200px; padding: var(--tc-menu-padding); border-radius: var(--tc-menu-radius); background: var(--tc-menu-bg); box-shadow: var(--tc-menu-shadow); animation: ui-chh-drop var(--tc-duration-fast) var(--tc-ease-move) both; }
.ui-chh__menu [role="group"] { display: grid; gap: var(--tc-space-0-5); }
.ui-chh__menu-item { display: flex; align-items: center; justify-content: space-between; gap: var(--tc-space-3); width: 100%; height: var(--tc-menu-item-h); padding: 0 var(--tc-menu-item-px) !important; border-radius: var(--tc-menu-item-radius); font-size: var(--tc-menu-item-font-size); line-height: var(--tc-line-height-normal); color: var(--tc-text-primary); transition: background-color var(--tc-duration-instant) var(--tc-ease-standard); }
.ui-chh__menu-item:hover, .ui-chh__menu-item:focus-visible { background: var(--tc-menu-item-hover); }
[data-ui="chh"] .ui-chh__menu-item:focus-visible { outline: none; }
.ui-chh__menu-item[aria-checked="true"] { color: var(--tc-menu-item-selected-fg); }
.ui-chh__menu-item[data-danger] { color: var(--tc-status-danger-fg); }
.ui-chh__menu-item[data-danger]:hover, .ui-chh__menu-item[data-danger]:focus-visible { background: var(--tc-status-danger-bg); }
.ui-chh__menu-label { padding: var(--tc-space-1) var(--tc-menu-item-px) var(--tc-space-0-5); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-chh__menu-sep { height: 1px; margin: var(--tc-space-0-5) var(--tc-space-1); background: var(--tc-divider); }
`;
