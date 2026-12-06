import { html, type TemplateResult } from "lit";
import type { PdfHighlight } from "../pdf-viewer";

/* PDF Viewer's parts kept out of the element for its size budget: the quote marker for text pages, and its CSS */

/** Splits a text page's paragraph into text and marked quotes */
export function marked(text: string, quotes: { q: string; h: PdfHighlight; n: number }[], active: string | null): (string | TemplateResult)[] {
  const out: (string | TemplateResult)[] = [];
  let rest = text;
  for (;;) {
    let best: { at: number; m: (typeof quotes)[number] } | null = null;
    for (const m of quotes) {
      const at = m.q ? rest.indexOf(m.q) : -1;
      if (at >= 0 && (!best || at < best.at)) best = { at, m };
    }
    if (!best) break;
    out.push(rest.slice(0, best.at));
    const { m } = best;
    out.push(html`<mark class="ui-pdfv__mark" data-tone=${m.h.tone ?? "accent"} ?data-active=${m.h.id === active} data-hl=${m.h.id}><span class="ui-pdfv__sr">Passage ${m.n}: </span>${m.q}</mark>`);
    rest = rest.slice(best.at + m.q.length);
  }
  out.push(rest);
  return out;
}

export const pdfViewerCss = /* css */ `
:where([data-look="standard"], [data-look="standard"] *)[data-ui="pdfv"] { --tc-pdf-viewer-height: 520px; --tc-pdf-viewer-height-narrow: 360px; --tc-pdf-viewer-well: var(--tc-surface-well); padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); color: var(--tc-text-secondary); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="pdfv"] { --tc-pdf-viewer-height: 500px; --tc-pdf-viewer-height-narrow: 360px; --tc-pdf-viewer-well: var(--tc-fill-subtle); color: var(--tc-text-primary); }
[data-ui="pdfv"] { box-sizing: border-box; container-type: inline-size; display: grid; grid-template-columns: minmax(0, 1fr); width: 100%; max-width: 980px; min-width: 0; font-family: var(--tc-font-sans); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); text-align: left; -webkit-font-smoothing: antialiased; }
[data-ui="pdfv"] *, [data-ui="pdfv"] *::before, [data-ui="pdfv"] *::after { box-sizing: border-box; }
:where([data-ui="pdfv"]) :is(button, input) { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; }
:where([data-ui="pdfv"]) button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="pdfv"] :is(button, .ui-pdfv__view):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-pdfv__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-pdfv__glyph { display: block; flex: none; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="clean"], [data-look="clean"] *).ui-pdfv__glyph { stroke-width: 1.5; }
:where([data-look="standard"], [data-look="standard"] *).ui-pdfv__card { min-width: 0; overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-pdfv__card { min-width: 0; overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-shadow-raised); }
:where([data-look="clean"], [data-look="clean"] *).ui-pdfv__card > .tc-head + .ui-pdfv__body { border-top: var(--tc-hairline) solid var(--tc-divider); }
/* The body: thumbnails, the page, the passages */
.ui-pdfv__body { display: grid; grid-template-columns: minmax(0, 1fr); }
.ui-pdfv__body[data-thumbs] { grid-template-columns: 88px minmax(0, 1fr); }
.ui-pdfv__body[data-list] { grid-template-columns: minmax(0, 1fr) minmax(0, 280px); }
.ui-pdfv__body[data-thumbs][data-list] { grid-template-columns: 88px minmax(0, 1fr) minmax(0, 280px); }
.ui-pdfv__main { display: grid; grid-template-rows: auto minmax(0, 1fr); min-width: 0; }
.ui-pdfv__bar { display: flex; align-items: center; gap: var(--tc-space-0-5); min-height: 40px; padding: 0 var(--tc-space-2); border-bottom: var(--tc-hairline) solid var(--tc-divider); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-pdfv__icon-btn { display: grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-action-ghost-fg); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-pdfv__icon-btn:hover:not([aria-disabled]), .ui-pdfv__zoom:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-pdfv__icon-btn[aria-disabled] { color: var(--tc-text-disabled); cursor: default; }
.ui-pdfv__jump { display: contents; }
.ui-pdfv__page { width: 40px; height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1); border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); text-align: center; color: var(--tc-text-primary); }
.ui-pdfv__page:focus-visible { outline: none; box-shadow: var(--tc-field-shadow-focus); }
.ui-pdfv__of { padding: 0 var(--tc-space-1); white-space: nowrap; }
.ui-pdfv__sep { flex: 1; }
.ui-pdfv__zoom { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-width: 64px; height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-action-ghost-fg); }
.ui-pdfv__zoom[aria-pressed="true"] { background: var(--tc-fill-selected); color: var(--tc-text-primary); }
/* The page view: a well that scrolls; each sheet the page at the view's width, or at its zoom */
.ui-pdfv__view { position: relative; display: grid; align-content: start; justify-items: center; gap: var(--tc-space-4); height: var(--tc-pdf-viewer-height); overflow: auto; padding: var(--tc-space-4); background: var(--tc-pdf-viewer-well); overscroll-behavior: contain; outline-offset: calc(var(--tc-focus-ring-width) * -1) !important; container-type: inline-size; }
.ui-pdfv__sheet { position: relative; flex: none; width: 100%; max-width: none; border-radius: var(--tc-radius-xs); background: var(--tc-gray-0); box-shadow: var(--tc-shadow-raised); }
.ui-pdfv__img { display: block; width: 100%; height: 100%; border-radius: inherit; user-select: none; -webkit-user-drag: none; }
.ui-pdfv__text { padding: 8% 9%; font-family: var(--tc-font-sans); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-relaxed); color: var(--tc-gray-900); }
.ui-pdfv__text p { margin: 0 0 var(--tc-space-3); }
.ui-pdfv__mark { border-radius: var(--tc-radius-2xs); background: color-mix(in srgb, var(--tc-pdfv-tone) 22%, transparent); color: inherit; box-shadow: 0 0 0 1px color-mix(in srgb, var(--tc-pdfv-tone) 40%, transparent); }
.ui-pdfv__mark[data-active] { background: color-mix(in srgb, var(--tc-pdfv-tone) 34%, transparent); box-shadow: 0 0 0 2px var(--tc-pdfv-tone); }
/* Tones of a passage: the box, the mark and the number in the list */
[data-ui="pdfv"] [data-tone] { --tc-pdfv-tone: var(--tc-accent); }
[data-ui="pdfv"] [data-tone="info"] { --tc-pdfv-tone: var(--tc-status-info-fg); }
[data-ui="pdfv"] [data-tone="success"] { --tc-pdfv-tone: var(--tc-status-success-fg); }
[data-ui="pdfv"] [data-tone="warning"] { --tc-pdfv-tone: var(--tc-status-warning-fg); }
[data-ui="pdfv"] [data-tone="danger"] { --tc-pdfv-tone: var(--tc-status-danger-fg); }
.ui-pdfv__box { position: absolute; border-radius: var(--tc-radius-2xs); background: color-mix(in srgb, var(--tc-pdfv-tone) 14%, transparent); box-shadow: 0 0 0 1px var(--tc-pdfv-tone); cursor: pointer; transition: box-shadow var(--tc-duration-base) var(--tc-ease-standard), background-color var(--tc-duration-base) var(--tc-ease-standard); }
.ui-pdfv__box:hover { box-shadow: 0 0 0 2px var(--tc-pdfv-tone); }
.ui-pdfv__box[data-active] { z-index: 1; background: color-mix(in srgb, var(--tc-pdfv-tone) 22%, transparent); box-shadow: 0 0 0 2px var(--tc-pdfv-tone), 0 0 0 5px color-mix(in srgb, var(--tc-pdfv-tone) 22%, transparent); animation: ui-pdfv-pulse var(--tc-duration-slower) var(--tc-ease-move) both; }
.ui-pdfv__box:not([data-n=""])::after { content: attr(data-n); position: absolute; left: -2px; bottom: calc(100% + 4px); max-width: 220px; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); overflow: hidden; border-radius: var(--tc-pill-radius); background: var(--tc-surface-inverse); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-pill-h); color: var(--tc-text-on-inverse); white-space: nowrap; text-overflow: ellipsis; pointer-events: none; }
.ui-pdfv__empty { display: grid; justify-items: center; align-content: center; gap: var(--tc-space-2); height: 100%; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
/* Thumbnails */
.ui-pdfv__thumbs { display: grid; align-content: start; gap: var(--tc-space-2); max-height: calc(var(--tc-pdf-viewer-height) + 40px); overflow: auto; padding: var(--tc-space-3) var(--tc-space-2); border-right: var(--tc-hairline) solid var(--tc-divider); }
.ui-pdfv__thumb { display: grid; justify-items: center; gap: var(--tc-space-1); padding: var(--tc-space-1); border-radius: var(--tc-radius-md); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-pdfv__thumb:hover { background: var(--tc-fill-subtle); }
.ui-pdfv__mini { display: block; width: 56px; overflow: hidden; border-radius: var(--tc-radius-2xs); background: var(--tc-gray-0); box-shadow: 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-pdfv__mini img { display: block; width: 100%; height: 100%; }
.ui-pdfv__lines { display: block; height: 100%; margin: 18% 14%; background: repeating-linear-gradient(var(--tc-gray-200) 0 2px, transparent 2px 6px); }
.ui-pdfv__thumb[aria-current="page"] { color: var(--tc-text-primary); }
.ui-pdfv__thumb[aria-current="page"] .ui-pdfv__mini { box-shadow: 0 0 0 2px var(--tc-accent); }
.ui-pdfv__tn { display: inline-flex; align-items: center; gap: var(--tc-space-1); font-variant-numeric: tabular-nums; }
.ui-pdfv__tc { min-width: 16px; height: 16px; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-full); background: var(--tc-accent-subtle); display: inline-grid; place-items: center; font-size: var(--tc-font-size-2xs); color: var(--tc-accent-text); }
/* The passages */
.ui-pdfv__list { display: grid; align-content: start; gap: var(--tc-space-1); max-height: calc(var(--tc-pdf-viewer-height) + 40px); overflow: auto; padding: var(--tc-space-3) var(--tc-space-2); border-left: var(--tc-hairline) solid var(--tc-divider); }
.ui-pdfv__lt { margin: 0 var(--tc-space-2) var(--tc-space-1); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-pdfv__items { display: grid; gap: var(--tc-space-0-5); margin: 0; padding: 0; list-style: none; }
.ui-pdfv__item { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: var(--tc-space-2); width: 100%; min-height: var(--tc-control-h-sm); padding: var(--tc-space-2); border-radius: var(--tc-radius-md); text-align: left; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-pdfv__item:hover { background: var(--tc-fill-subtle); }
.ui-pdfv__item[aria-current="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-selected); }
.ui-pdfv__n { display: grid; place-items: center; width: 20px; height: 20px; border-radius: var(--tc-radius-full); background: color-mix(in srgb, var(--tc-pdfv-tone) 16%, transparent); box-shadow: inset 0 0 0 1px var(--tc-pdfv-tone); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); color: var(--tc-text-primary); }
.ui-pdfv__it { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-pdfv__il { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.ui-pdfv__ip { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-secondary); }
.ui-pdfv__iq { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 3; -webkit-box-orient: vertical; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); }
@keyframes ui-pdfv-pulse { from { box-shadow: 0 0 0 2px var(--tc-pdfv-tone), 0 0 0 12px transparent; } }
/* Narrow: no thumbnails, the passages under the page */
@container (max-width: 640px) {
  .ui-pdfv__body[data-thumbs], .ui-pdfv__body[data-list], .ui-pdfv__body[data-thumbs][data-list] { grid-template-columns: minmax(0, 1fr); }
  .ui-pdfv__thumbs { display: none; }
  .ui-pdfv__list { max-height: none; border-left: 0; border-top: var(--tc-hairline) solid var(--tc-divider); }
  .ui-pdfv__view { height: var(--tc-pdf-viewer-height-narrow); }
}
@container (max-width: 360px) {
  .ui-pdfv__zoom { min-width: 0; }
  .ui-pdfv__zoom > .ui-pdfv__glyph { display: none; }
}
@media (pointer: coarse) {
  .ui-pdfv__icon-btn { width: 36px; height: 36px; }
}
@media (forced-colors: active) {
  .ui-pdfv__box, .ui-pdfv__mark { outline: 2px solid Highlight; }
  .ui-pdfv__item[aria-current="true"] { outline: 2px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="pdfv"] *, [data-ui="pdfv"] *::before { animation: none !important; transition: none !important; }
}
`;
