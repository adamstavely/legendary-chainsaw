/*
 * Some of tc-trace-waterfall's own styles, kept out of the element module so it stays inside its size budget: Order by
 * with the critical path in words, and the cost list. The element puts them back in place in its CSS.
 */

export const traceListsCss = /* css */ `
/* ----- Order by, and the critical path in words ----- */
.ui-tw__tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tc-space-2) var(--tc-space-3); padding: var(--tc-space-2-5) var(--tc-space-4); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
.ui-tw__critical { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); font-variant-numeric: tabular-nums; }
.ui-tw__critical-key { flex: none; width: 14px; height: 8px; border-radius: var(--tc-radius-2xs); background: var(--tc-fill-subtle); box-shadow: inset 0 0 0 max(1px, var(--tc-hairline)) var(--tc-accent); }
.ui-tw__sorts { display: inline-flex; gap: var(--tc-space-0-5); margin-left: auto; padding: var(--tc-space-0-5); border-radius: var(--tc-control-radius-sm); background: var(--tc-fill-default); }
.ui-tw__sort { height: calc(var(--tc-control-h-sm) - 4px); padding: 0 var(--tc-space-2-5); border-radius: var(--tc-radius-xs); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-tw__sort:hover { color: var(--tc-text-primary); }
.ui-tw__sort[aria-checked="true"] { background: var(--tc-surface-raised); box-shadow: var(--tc-shadow-raised); color: var(--tc-text-primary); }
/* ----- The cost list: the calls most expensive first, their bars in their kind's colours ----- */
.ui-tw__costs { display: grid; margin: 0; padding: var(--tc-space-2) 0 var(--tc-space-4); list-style: none; }
.ui-tw__cost { display: grid; grid-template-columns: var(--tc-space-5) auto minmax(0, var(--tc-trace-waterfall-name)) minmax(0, 1fr) auto; align-items: center; column-gap: var(--tc-space-2); min-height: var(--tc-trace-waterfall-row); padding: 0 var(--tc-trace-waterfall-end) 0 var(--tc-trace-waterfall-pad); }
.ui-tw__cost .ui-tw__icon { margin-right: 0; }
.ui-tw__cost-rank { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); text-align: right; font-variant-numeric: tabular-nums; }
.ui-tw__cost-bar { position: relative; height: var(--tc-trace-waterfall-bar); }
.ui-tw__cost-bar > span { position: absolute; top: 0; bottom: 0; left: 0; min-width: 3px; border-radius: var(--tc-trace-waterfall-bar-radius); background: var(--tc-trace-waterfall-span-bg); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-trace-waterfall-span-edge); transition: width var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-tw__cost[data-critical="on"] .ui-tw__cost-bar > span { box-shadow: inset 0 0 0 max(1px, var(--tc-hairline)) var(--tc-accent); }
.ui-tw__cost-amount { color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-tw__cost-share { color: var(--tc-text-muted); }
`;
