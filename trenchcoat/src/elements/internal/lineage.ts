import { html, nothing } from "lit";

/*
 * What <tc-lineage-graph> keeps out of its module: its stylesheet, a node's status pill and the "+N more" footer row
 * under the columns. Each helper takes the element's `static ui` prefix ("lng"), so the markup stays the element's own.
 */

/** The height of the "+N more" row under the columns, in px (the gap above it included) */
export const LINEAGE_MORE_H = 40;

/** A node's status – a short pill in a tone, e.g. "Open", "Blocked"; hidden from assistive technology (the node says it) */
export function lineageStatus(ui: string, status: string | undefined, tone: string | undefined) {
  const c = `ui-${ui}`;
  return status ? html`<span class=${`${c}__status`} data-tone=${tone ?? "neutral"} aria-hidden="true">${status}</span>` : nothing;
}

/** One column's "+N more" footer: where it sits, and what it says */
export type LineageMoreCell = { column: string; label: string; more: number; x: number; top: number; colIndex: number };

/** The grid row under the columns holding each column's "+N more" button, which calls `onMore` with the column's id */
export function lineageMoreRow(ui: string, cells: LineageMoreCell[], rowIndex: number, onMore: (column: string) => void) {
  if (!cells.length) return nothing;
  const c = `ui-${ui}`;
  return html`<div class=${`${c}__more-row`} role="row" aria-rowindex=${rowIndex}>
    ${cells.map(
      (m) => html`<div role="gridcell" aria-colindex=${m.colIndex}>
        <button type="button" class=${`${c}__more`} style=${`left: ${m.x}px; top: ${m.top}px`} @click=${() => onMore(m.column)}>
          +${m.more} more<span class=${`${c}__sr`}> ${m.label.toLowerCase()}</span>
        </button>
      </div>`,
    )}
  </div>`;
}

/** <tc-lineage-graph>'s styles */
export const lineageCss = /* css */ `
/* Colours and sizes as variables – override them on [data-ui="lng"] */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="lng"] {
  /* Three layers: the gray tray, the white panel on it and the nodes on the panel */
  --tc-lineage-graph-tray-bg: var(--tc-surface-tray);
  --tc-lineage-graph-panel-bg: var(--tc-surface-on-tray);
  --tc-lineage-graph-node-bg: var(--tc-surface-raised);
  --tc-lineage-graph-edge: var(--tc-border-strong);
  --tc-lineage-graph-edge-lit: var(--tc-accent-text);
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-lineage-graph-tray-bg);
  container: ui-lng / inline-size;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-lg);
  font-weight: var(--tc-font-weight-regular);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-muted);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="lng"] {
  --tc-lineage-graph-panel-bg: var(--tc-surface-raised);
  --tc-lineage-graph-node-bg: var(--tc-surface-raised);
  --tc-lineage-graph-edge: var(--tc-border-strong);
  --tc-lineage-graph-edge-lit: var(--tc-accent-text);
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  container: ui-lng / inline-size;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-regular);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="lng"] *, [data-ui="lng"] *::before, [data-ui="lng"] *::after { box-sizing: border-box; }
:where([data-ui="lng"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; letter-spacing: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="lng"]) :is(h4, h5, p, ol, ul, dl, dd, blockquote) { margin: 0; padding: 0; }
:where([data-ui="lng"]) :is(ol, ul) { list-style: none; }
[data-ui="lng"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="lng"] svg { display: block; flex: none; overflow: visible; }
.ui-lng__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-lng__glyph { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__glyph { stroke-width: 1.8; }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__glyph { stroke-width: 1.4; }
/* Tones: the mark of a node and the pill of its column */
[data-ui="lng"] [data-tone] { --tc-lineage-graph-tone: var(--tc-text-muted); --tc-lineage-graph-tone-fg: var(--tc-text-secondary); --tc-lineage-graph-tone-bg: var(--tc-fill-default); }
[data-ui="lng"] [data-tone="blue"] { --tc-lineage-graph-tone: var(--tc-status-info-solid); --tc-lineage-graph-tone-fg: var(--tc-status-info-fg); --tc-lineage-graph-tone-bg: var(--tc-status-info-bg); }
[data-ui="lng"] [data-tone="green"] { --tc-lineage-graph-tone: var(--tc-status-success-solid); --tc-lineage-graph-tone-fg: var(--tc-status-success-fg); --tc-lineage-graph-tone-bg: var(--tc-status-success-bg); }
[data-ui="lng"] [data-tone="teal"] { --tc-lineage-graph-tone: var(--tc-tone-teal-solid); --tc-lineage-graph-tone-fg: var(--tc-tone-teal-fg); --tc-lineage-graph-tone-bg: var(--tc-tone-teal-bg); }
[data-ui="lng"] [data-tone="violet"] { --tc-lineage-graph-tone: var(--tc-tone-violet-solid); --tc-lineage-graph-tone-fg: var(--tc-tone-violet-fg); --tc-lineage-graph-tone-bg: var(--tc-tone-violet-bg); }
[data-ui="lng"] [data-tone="amber"] { --tc-lineage-graph-tone: var(--tc-tone-amber-solid); --tc-lineage-graph-tone-fg: var(--tc-tone-amber-fg); --tc-lineage-graph-tone-bg: var(--tc-tone-amber-bg); }
[data-ui="lng"] [data-tone="pink"] { --tc-lineage-graph-tone: var(--tc-tone-pink-solid); --tc-lineage-graph-tone-fg: var(--tc-tone-pink-fg); --tc-lineage-graph-tone-bg: var(--tc-tone-pink-bg); }
[data-ui="lng"] [data-tone="rose"] { --tc-lineage-graph-tone: var(--tc-tone-rose-solid); --tc-lineage-graph-tone-fg: var(--tc-tone-rose-fg); --tc-lineage-graph-tone-bg: var(--tc-tone-rose-bg); }
/* ----- In the header's aside: how many steps and weak links, the view ----- */
.ui-lng__sum { display: flex; align-items: center; gap: var(--tc-space-3); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__sum { font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-snug); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__sum { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
.ui-lng__sum b { color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__sum b { font-weight: var(--tc-font-weight-semibold); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__sum b { font-weight: var(--tc-font-weight-medium); }
.ui-lng__sum-weak, .ui-lng__sum-weak b { color: var(--tc-status-warning-fg); }
/* The view: run-compare's tabs */
.ui-lng__tabs { display: flex; flex: none; margin-left: auto; padding: var(--tc-seg-pad); border-radius: var(--tc-seg-track-radius); background: var(--tc-seg-track-bg); }
.ui-lng__tab { display: inline-flex; align-items: center; height: calc(var(--tc-control-h-md) - 2 * var(--tc-seg-pad)); padding: 0 var(--tc-space-2-5); border-radius: calc(var(--tc-seg-track-radius) - var(--tc-seg-pad)); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-text-secondary); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__tab { padding: 0 var(--tc-space-2); }
[data-ui="lng"] .ui-lng__tab:hover { color: var(--tc-text-primary); }
[data-ui="lng"] .ui-lng__tab[aria-selected="true"] { background: var(--tc-seg-thumb-bg); box-shadow: var(--tc-seg-thumb-shadow); color: var(--tc-text-primary); }
/* ----- The white card ----- */
.ui-lng__card { position: relative; overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-lineage-graph-panel-bg); box-shadow: var(--tc-card-shadow); }
.ui-lng__empty { padding: var(--tc-space-8) var(--tc-space-4); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); text-align: center; }
/* ----- The graph: columns of nodes, curved links behind them; it scrolls sideways when it's wider than the card ----- */
.ui-lng__scroll { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__scroll { padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-4); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__scroll { padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-3-5); }
.ui-lng__canvas { position: relative; flex: none; }
.ui-lng__heads, .ui-lng__row, .ui-lng__more-row { display: block; height: 0; }
.ui-lng__head { position: absolute; top: 0; display: flex; align-items: baseline; gap: var(--tc-space-1-5); min-width: 0; padding: 0 var(--tc-space-0-5); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); white-space: nowrap; }
.ui-lng__head-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-lng__head-count { color: var(--tc-text-disabled); font-variant-numeric: tabular-nums; }
.ui-lng__edges { position: absolute; left: 0; pointer-events: none; }
.ui-lng__edge { fill: none; stroke: var(--tc-lineage-graph-edge); stroke-width: 1.25; transition: stroke var(--tc-duration-base) var(--tc-ease-standard), opacity var(--tc-duration-base) var(--tc-ease-standard); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__edge { stroke-width: 1; }
.ui-lng__edge[data-weak] { stroke-dasharray: 4 3; }
.ui-lng__edge[data-lit] { stroke: var(--tc-lineage-graph-edge-lit); stroke-width: 1.75; }
.ui-lng__edge[data-dim] { opacity: 0.35; }
/* A node: a small card with its column's mark, the label and a quieter detail */
.ui-lng__node {
  position: absolute;
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr);
  grid-template-rows: auto auto;
  align-content: center;
  column-gap: var(--tc-space-2);
  padding: 0 var(--tc-space-2-5);
  background: var(--tc-lineage-graph-node-bg);
  box-shadow: var(--tc-shadow-raised);
  outline: none;
  cursor: pointer;
  transition: opacity var(--tc-duration-base) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
:where([data-look="standard"], [data-look="standard"] *).ui-lng__node { border-radius: var(--tc-radius-lg); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__node { border-radius: var(--tc-radius-md); }
.ui-lng__node:hover { box-shadow: var(--tc-shadow-raised-hover); }
.ui-lng__node[data-dim] { opacity: 0.42; }
.ui-lng__node[data-lit] { box-shadow: var(--tc-shadow-raised-hover); }
.ui-lng__node[aria-selected="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1.5px var(--tc-border-selected); }
.ui-lng__node:focus-visible { box-shadow: 0 0 0 var(--tc-focus-ring-width) var(--tc-focus-ring); }
@media (forced-colors: active) {
  .ui-lng__node { border: 1px solid CanvasText; }
  .ui-lng__node[aria-selected="true"] { border: 2px solid Highlight; }
  .ui-lng__node:focus-visible, .ui-lng__event:focus-visible { outline: 2px solid Highlight; outline-offset: 2px; }
  .ui-lng__edge { stroke: CanvasText; }
  .ui-lng__edge[data-lit] { stroke: Highlight; }
}
.ui-lng__dot { grid-row: 1 / -1; align-self: center; width: 8px; height: 8px; border-radius: 50%; background: var(--tc-lineage-graph-tone); }
.ui-lng__node .ui-lng__label { overflow: hidden; color: var(--tc-text-primary); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-snug); text-overflow: ellipsis; white-space: nowrap; }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__label { font-weight: var(--tc-font-weight-medium); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__label { font-weight: var(--tc-font-weight-medium); }
.ui-lng__node .ui-lng__detail { overflow: hidden; color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); text-overflow: ellipsis; white-space: nowrap; }
/* What the lines mean */
.ui-lng__legend { display: flex; flex-wrap: wrap; gap: var(--tc-space-1) var(--tc-space-4); padding: 0 var(--tc-space-4) var(--tc-space-3); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
.ui-lng__legend span { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); }
.ui-lng__legend svg { width: 22px; height: 8px; }
.ui-lng__legend-line { fill: none; stroke: var(--tc-lineage-graph-edge); stroke-width: 1.5; }
.ui-lng__legend-line[data-weak] { stroke-dasharray: 4 3; }
.ui-lng__legend-line[data-lit] { stroke: var(--tc-lineage-graph-edge-lit); stroke-width: 2; }
/* ----- The event chain: the same nodes in the order they happened ----- */
.ui-lng__chain { display: grid; padding: var(--tc-space-1-5); }
.ui-lng__event {
  position: relative;
  display: grid;
  grid-template-columns: 44px 10px minmax(0, 1fr);
  align-items: start;
  column-gap: var(--tc-space-3);
  padding: var(--tc-space-2) var(--tc-space-2-5);
  outline: none;
  cursor: pointer;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-base) var(--tc-ease-standard);
}
:where([data-look="standard"], [data-look="standard"] *).ui-lng__event { border-radius: var(--tc-radius-lg); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__event { border-radius: var(--tc-radius-sm); }
.ui-lng__event:hover { background: var(--tc-fill-subtle); }
/* In the lineage of the focused step: its mark gets a ring – the text keeps its contrast */
.ui-lng__event[data-lit] .ui-lng__dot { box-shadow: 0 0 0 2px var(--tc-lineage-graph-panel-bg), 0 0 0 3.5px var(--tc-lineage-graph-tone); }
.ui-lng__event[aria-selected="true"] :is(.ui-lng__time, .ui-lng__from, .ui-lng__detail) { color: var(--tc-text-secondary); }
.ui-lng__event[aria-selected="true"], .ui-lng__event[aria-selected="true"]:hover { background: var(--tc-fill-selected); box-shadow: inset var(--tc-focus-ring-width) 0 0 var(--tc-border-selected); }
.ui-lng__event:focus-visible { box-shadow: inset 0 0 0 var(--tc-focus-ring-width) var(--tc-focus-ring); }
.ui-lng__time { padding-top: var(--tc-space-0-5); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
.ui-lng__marker { position: relative; display: grid; justify-items: center; align-self: stretch; padding-top: var(--tc-space-1-5); }
.ui-lng__marker .ui-lng__dot { position: relative; z-index: 1; box-shadow: 0 0 0 3px var(--tc-lineage-graph-panel-bg); }
.ui-lng__rail { position: absolute; top: var(--tc-space-4); bottom: calc(-1 * var(--tc-space-3)); left: calc(50% - 0.5px); width: 1px; background: var(--tc-border-default); }
.ui-lng__event-main { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-lng__kind { color: var(--tc-lineage-graph-tone-fg); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); }
.ui-lng__event .ui-lng__label { color: var(--tc-text-primary); overflow-wrap: anywhere; }
.ui-lng__event .ui-lng__detail { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); overflow-wrap: anywhere; }
.ui-lng__from { display: block; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); overflow-wrap: anywhere; }
.ui-lng__from .ui-lng__glyph { display: inline-block; width: 12px; height: 12px; margin-right: var(--tc-space-1); vertical-align: -1px; color: var(--tc-icon-muted); }
.ui-lng__from .ui-lng__weak { margin-left: var(--tc-space-1-5); vertical-align: 1px; }
/* A weak link: an amber tag wherever it's named */
.ui-lng__weak { display: inline-flex; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); white-space: nowrap; }
/* ----- The record: what the node is, its fields, what it came from and feeds ----- */
.ui-lng__record { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3-5) var(--tc-space-4) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); animation: ui-lng-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-lng__record-head { display: flex; align-items: center; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); }
.ui-lng__pill { display: inline-flex; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-lineage-graph-tone-bg); color: var(--tc-lineage-graph-tone-fg); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); white-space: nowrap; }
.ui-lng__record-at { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; }
.ui-lng__close { display: grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); margin-left: auto; border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-lng__close:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-lng__record-title { color: var(--tc-text-strong); font-size: var(--tc-font-size-lg-plus); line-height: var(--tc-line-height-relaxed); overflow-wrap: anywhere; }
:where([data-look="standard"], [data-look="standard"] *).ui-lng__record-title { font-weight: var(--tc-font-weight-semibold); }
:where([data-look="clean"], [data-look="clean"] *).ui-lng__record-title { font-weight: var(--tc-font-weight-medium); }
.ui-lng__record-detail { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
.ui-lng__quote { padding: var(--tc-space-2) var(--tc-space-3); border-left: 2px solid var(--tc-lineage-graph-tone, var(--tc-border-strong)); border-radius: var(--tc-radius-xs); background: var(--tc-surface-well); color: var(--tc-text-secondary); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); overflow-wrap: anywhere; }
.ui-lng__fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: var(--tc-space-2) var(--tc-space-4); }
.ui-lng__field { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-lng__field dt { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
.ui-lng__field dd { overflow: hidden; color: var(--tc-text-primary); font-size: var(--tc-font-size-md); font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.ui-lng__record-links { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--tc-space-4); margin-top: var(--tc-space-1); }
.ui-lng__links { display: grid; align-content: start; gap: var(--tc-space-1); min-width: 0; }
.ui-lng__caption { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-lng__links ul { display: grid; gap: var(--tc-space-0-5); }
.ui-lng__link { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; min-height: var(--tc-control-h-md); padding: var(--tc-space-1) var(--tc-space-2); border-radius: var(--tc-control-radius-sm); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-lng__link:hover { background: var(--tc-fill-subtle); }
.ui-lng__link > .ui-lng__glyph { width: 12px; height: 12px; color: var(--tc-lineage-graph-tone); }
.ui-lng__link-text { display: grid; flex: 1; min-width: 0; }
.ui-lng__link-label { overflow: hidden; color: var(--tc-text-primary); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-snug); text-overflow: ellipsis; white-space: nowrap; }
.ui-lng__link-kind { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
@keyframes ui-lng-in { from { opacity: 0; transform: translateY(3px); } }
/* Touch screens: bigger targets */
@media (pointer: coarse) {
  .ui-lng__tab { height: var(--tc-control-h-md); }
}
/* Narrow: the view takes its own line, the record's links stack */
@container ui-lng (max-width: 480px) {
  .ui-lng__tabs { flex: 1 1 100%; margin-left: 0; }
  .ui-lng__tab { flex: 1; justify-content: center; }
  .ui-lng__record-links { grid-template-columns: minmax(0, 1fr); gap: var(--tc-space-3); }
  .ui-lng__event { grid-template-columns: 36px 10px minmax(0, 1fr); column-gap: var(--tc-space-2-5); padding-inline: var(--tc-space-1-5); }
  .ui-lng__record { padding-inline: var(--tc-space-3-5); }
  .ui-lng__scroll { padding-inline: var(--tc-space-3); }
  .ui-lng__legend { padding-inline: var(--tc-space-3); }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="lng"] *, [data-ui="lng"] *::before, [data-ui="lng"] *::after { animation: none !important; transition: none !important; }
}
/* A node's status pill, beside its label */
.ui-lng__node[data-status] { grid-template-columns: 8px minmax(0, 1fr) auto; }
.ui-lng__node .ui-lng__status { grid-column: 3; grid-row: 1; margin-inline-start: var(--tc-space-1); }
.ui-lng__node[data-status] .ui-lng__detail { grid-column: 2 / -1; }
.ui-lng__status { display: inline-flex; align-items: center; justify-self: end; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-lineage-graph-tone-bg); color: var(--tc-lineage-graph-tone-fg); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); white-space: nowrap; }
/* Dimmed off the lit path, the pill drops its fill and keeps the label's ink, so it stays legible */
.ui-lng__node[data-dim] .ui-lng__status { background: none; box-shadow: inset 0 0 0 1px var(--tc-border-default); color: var(--tc-text-primary); }
.ui-lng__event .ui-lng__status { justify-self: start; width: fit-content; }
/* A column's "+N more" footer, under its last node */
.ui-lng__more { position: absolute; display: inline-flex; align-items: center; height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border: 0; border-radius: var(--tc-radius-md); background: none; color: var(--tc-accent-text); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); white-space: nowrap; cursor: pointer; }
.ui-lng__more:hover { background: var(--tc-fill-hover); }
.ui-lng__more:focus-visible { outline: none; box-shadow: 0 0 0 var(--tc-focus-ring-width) var(--tc-focus-ring); }
@media (forced-colors: active) { .ui-lng__more:focus-visible { outline: 2px solid Highlight; } .ui-lng__status { border: 1px solid CanvasText; } }
`;
