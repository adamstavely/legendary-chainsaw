/*
 * <tc-state-machine>'s styles, kept apart so the element stays inside its size budget. One look: a white card with the header as
 * its first row; states as boxes over an SVG of the arrows. The stage keeps its size and scrolls sideways when the card is narrower.
 */
export const stateMachineCss = /* css */ `
[data-ui="stm"] {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  overflow: hidden;
  border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised);
  box-shadow: var(--tc-card-shadow);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  font-weight: var(--tc-font-weight-regular);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="stm"] *, [data-ui="stm"] *::before, [data-ui="stm"] *::after { box-sizing: border-box; }
[data-ui="stm"] ul, [data-ui="stm"] ol { margin: 0; padding: 0; list-style: none; }
[data-ui="stm"] p, [data-ui="stm"] h4, [data-ui="stm"] h5 { margin: 0; }
.ui-stm__stage { padding: 0 var(--tc-space-2); }
.ui-stm__states { position: absolute; inset: 0; }
.ui-stm__item { position: absolute; display: flex; }
/* ----- A state ----- */
.ui-stm__state { position: relative; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: var(--tc-space-0-5); min-width: 0; margin: 0; padding: 0 var(--tc-space-3); border: 0; border-radius: var(--tc-radius-lg); background: var(--tc-surface-raised); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-strong); color: var(--tc-text-primary); font: inherit; text-align: left; cursor: pointer; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-stm__state:hover { box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-strong), 0 0 0 4px var(--tc-fill-subtle); }
.ui-stm__state:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-stm__state[data-kind="final"] { box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-strong), inset 0 0 0 3px var(--tc-surface-raised), inset 0 0 0 4px var(--tc-border-strong); }
.ui-stm__state[data-kind="error"] { box-shadow: inset 0 0 0 1.5px var(--tc-status-danger-border); background: var(--tc-status-danger-bg); }
.ui-stm__state[data-unreachable] { box-shadow: none; outline: 1.5px dashed var(--tc-border-control); outline-offset: -1.5px; background: var(--tc-fill-subtle); color: var(--tc-text-secondary); }
.ui-stm__state[data-unreachable]:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-stm__state[data-current] { box-shadow: inset 0 0 0 2px var(--tc-accent-solid), 0 0 0 5px var(--tc-accent-subtle); }
.ui-stm__state[data-open] { box-shadow: inset 0 0 0 2px var(--tc-text-primary), 0 0 0 4px var(--tc-fill-default); }
.ui-stm__state[data-current][data-open] { box-shadow: inset 0 0 0 2px var(--tc-accent-solid), 0 0 0 2px var(--tc-surface-raised), 0 0 0 4px var(--tc-accent-solid); }
.ui-stm__name { display: flex; align-items: center; gap: var(--tc-space-1-5); min-width: 0; }
.ui-stm__mark { flex: none; color: var(--tc-text-primary); }
.ui-stm__state[data-kind="error"] .ui-stm__mark { color: var(--tc-status-danger-fg); }
.ui-stm__label { overflow: hidden; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-tight); text-overflow: ellipsis; white-space: nowrap; }
.ui-stm__meta { overflow: hidden; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-stm__state[data-kind="error"] .ui-stm__meta { color: var(--tc-status-danger-fg); }
.ui-stm__now { position: absolute; top: 0; left: var(--tc-space-2-5); display: inline-flex; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-surface-raised); box-shadow: inset 0 0 0 1.5px var(--tc-accent-solid); color: var(--tc-accent-text); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); line-height: var(--tc-line-height-tight); letter-spacing: var(--tc-tracking-caps); text-transform: uppercase; transform: translateY(-55%); }
/* ----- The arrows: taken ones darker, the ones that can fire now in the accent ----- */
[data-ui="stm"] .ui-stm__edge--taken .tc-dg__line { stroke: var(--tc-text-secondary); stroke-width: 2; }
[data-ui="stm"] .ui-stm__edge--taken .tc-dg__head { fill: var(--tc-text-secondary); }
[data-ui="stm"] .ui-stm__edge--next .tc-dg__line { stroke: var(--tc-accent-solid); stroke-width: 2; }
[data-ui="stm"] .ui-stm__edge--next .tc-dg__head { fill: var(--tc-accent-solid); }
[data-ui="stm"] .ui-stm__edge--next .tc-dg__label { fill: var(--tc-accent-text); }
/* ----- Under the drawing: the path so far and the events that can fire ----- */
.ui-stm__trail-row, .ui-stm__next { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5) var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-stm__next { padding-bottom: var(--tc-space-3); }
.ui-stm__next-label { margin-right: var(--tc-space-1); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); }
.ui-stm__next-label strong { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-strong); }
.ui-stm__arrow { color: var(--tc-text-muted); }
.ui-stm__trail { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
.ui-stm__crumb { color: var(--tc-text-secondary); }
.ui-stm__crumb:not(:first-child)::before, .ui-stm__more + .ui-stm__crumb::before { content: "→"; margin-right: var(--tc-space-1); color: var(--tc-text-muted); }
.ui-stm__more { color: var(--tc-text-muted); }
.ui-stm__crumb[data-last] { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-strong); }
.ui-stm__none, .ui-stm__note { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-muted); }
.ui-stm__note { padding: var(--tc-space-2) var(--tc-space-3); }
.ui-stm__tag { display: inline-flex; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-accent-subtle); color: var(--tc-accent-text); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-line-height-tight); vertical-align: middle; }
.ui-stm__table { padding: 0 var(--tc-space-1) var(--tc-space-2); }
.ui-stm__num { font-variant-numeric: tabular-nums; }
/* ----- A state's transitions ----- */
.ui-stm__detail { margin-top: var(--tc-space-1); }
.ui-stm__desc { line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.ui-stm__warn { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-status-warning-fg); }
.ui-stm__cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: var(--tc-space-3) var(--tc-space-5); }
.ui-stm__sub { margin-bottom: var(--tc-space-1) !important; font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); line-height: var(--tc-line-height-tight); letter-spacing: var(--tc-tracking-caps); text-transform: uppercase; color: var(--tc-text-muted); }
.ui-stm__rows { display: grid; gap: var(--tc-space-1); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
.ui-stm__row { display: grid; color: var(--tc-text-secondary); }
.ui-stm__row strong { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-stm__count { color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-stm__blocked { font-size: var(--tc-font-size-xs); color: var(--tc-status-warning-fg); }
.ui-stm__fires { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); margin-top: var(--tc-space-2); }
.ui-stm__empty { padding: var(--tc-space-6) var(--tc-space-4) !important; color: var(--tc-text-muted); text-align: center; }
@media (forced-colors: active) {
  .ui-stm__state { border: 1px solid CanvasText; }
  .ui-stm__state[data-current] { border: 3px solid Highlight; }
  .ui-stm__state[data-unreachable] { border-style: dashed; }
  .ui-stm__now { border: 1px solid CanvasText; }
  [data-ui="stm"] .ui-stm__edge--next .tc-dg__line { stroke: Highlight; }
  [data-ui="stm"] .ui-stm__edge--next .tc-dg__head { fill: Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="stm"] *, [data-ui="stm"] *::before, [data-ui="stm"] *::after { transition: none !important; }
}
`;
