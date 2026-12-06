/* The styles of <tc-dry-run> (dry-run.ts), kept apart so the element stays within its size budget */
export const dryRunCss = /* css */ `
:where([data-look="standard"], [data-look="clean"], [data-look="standard"] *, [data-look="clean"] *)[data-ui="dry"] {
  --tc-dry-spin: 900ms;
  position: relative;
  box-sizing: border-box;
  display: block;
  width: 100%;
  container-type: inline-size;
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
:where([data-look="standard"], [data-look="standard"] *)[data-ui="dry"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *).ui-dry__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="dry"] { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-dry__card { border-top: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="dry"] *, [data-ui="dry"] *::before, [data-ui="dry"] *::after { box-sizing: border-box; }
:where([data-ui="dry"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="dry"]) :is(p, h4, ul) { margin: 0; padding: 0; }
:where([data-ui="dry"]) ul { list-style: none; }
[data-ui="dry"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="dry"] svg { display: block; flex: none; }
/* ----- Status pill ----- */
.ui-dry__pill { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); white-space: nowrap; background: var(--tc-status-info-bg); color: var(--tc-status-info-fg); }
.ui-dry__pill[data-status="simulating"] { background: var(--tc-fill-default); color: var(--tc-text-secondary); }
.ui-dry__pill[data-status="failed"] { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-dry__pill[data-status="ran"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-dry__spin { width: var(--tc-space-2-5); height: var(--tc-space-2-5); border-radius: 50%; border: var(--tc-focus-ring-width) solid currentColor; border-right-color: transparent; animation: ui-dry-spin var(--tc-dry-spin) linear infinite; }
/* ----- Banner, warnings ----- */
.ui-dry__banner { display: flex; align-items: center; gap: var(--tc-space-2); padding: var(--tc-space-2-5) var(--tc-space-4); background: var(--tc-status-info-bg); color: var(--tc-status-info-fg); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); }
.ui-dry__banner[data-status="ran"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-dry__warnings { display: grid; gap: var(--tc-space-1-5); margin: var(--tc-space-3) var(--tc-space-4) 0; }
.ui-dry__warning { display: flex; align-items: flex-start; gap: var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); font-size: var(--tc-font-size-sm); }
.ui-dry__warning svg { margin-top: var(--tc-space-0-5); }
/* ----- Groups and effects ----- */
.ui-dry__groups { display: grid; gap: var(--tc-space-3); padding: var(--tc-space-3) var(--tc-space-2) 0; }
.ui-dry__group-head { display: flex; align-items: center; gap: var(--tc-space-1-5); padding: 0 var(--tc-space-2); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-dry__kind { display: inline-grid; place-items: center; width: var(--tc-space-5); height: var(--tc-space-5); border-radius: var(--tc-radius-sm); background: var(--tc-fill-default); color: var(--tc-text-secondary); }
.ui-dry__group[data-kind="create"] .ui-dry__kind { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-dry__group[data-kind="update"] .ui-dry__kind { background: var(--tc-status-info-bg); color: var(--tc-status-info-fg); }
.ui-dry__group[data-kind="delete"] .ui-dry__kind { background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-dry__group[data-kind="charge"] .ui-dry__kind { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-dry__count { margin-left: auto; font-variant-numeric: tabular-nums; }
.ui-dry__list { display: grid; margin-top: var(--tc-space-1); }
.ui-dry__row { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; min-height: var(--tc-control-h-md); padding: var(--tc-space-1-5) var(--tc-space-2); border-radius: var(--tc-radius-md); text-align: left; }
button.ui-dry__row:hover { background: var(--tc-fill-hover); }
.ui-dry__chev { color: var(--tc-icon-muted); transition: transform var(--tc-duration-fast) var(--tc-ease-move); }
.ui-dry__row[aria-expanded="true"] .ui-dry__chev { transform: rotate(90deg); }
div.ui-dry__row { padding-left: calc(var(--tc-space-2) * 2 + var(--tc-space-3-5)); }
.ui-dry__text { display: grid; flex: 1; gap: var(--tc-space-0-5); min-width: 0; }
.ui-dry__target { overflow: hidden; font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); white-space: nowrap; text-overflow: ellipsis; }
.ui-dry__summary { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-dry__aside { flex: none; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); font-variant-numeric: tabular-nums; }
.ui-dry__detail { display: grid; gap: var(--tc-space-2); margin: 0 var(--tc-space-2) var(--tc-space-2) calc(var(--tc-space-2) * 2 + var(--tc-space-3-5)); animation: ui-dry-in var(--tc-duration-base) var(--tc-ease-move) both; }
.ui-dry__diff { display: grid; overflow: hidden; border-radius: var(--tc-radius-md); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); }
.ui-dry__diff p { display: flex; gap: var(--tc-space-2); padding: var(--tc-space-1) var(--tc-space-2); overflow-wrap: anywhere; }
.ui-dry__del { background: var(--tc-status-danger-bg); color: var(--tc-text-secondary); text-decoration: line-through; }
.ui-dry__ins { background: var(--tc-status-success-bg); color: var(--tc-text-primary); }
.ui-dry__fields { width: 100%; border-collapse: collapse; font-size: var(--tc-font-size-sm); }
.ui-dry__fields th, .ui-dry__fields td { padding: var(--tc-space-1) var(--tc-space-2); border-bottom: var(--tc-hairline) solid var(--tc-divider); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.ui-dry__fields thead th { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-muted); }
.ui-dry__fields tbody th { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-dry__old { color: var(--tc-text-muted); text-decoration: line-through; }
.ui-dry__new { color: var(--tc-text-primary); }
.ui-dry__receipt { display: flex; justify-content: space-between; gap: var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); font-size: var(--tc-font-size-sm); }
.ui-dry__receipt strong { font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-dry__totals { margin: var(--tc-space-2) var(--tc-space-4) 0; padding-top: var(--tc-space-2); border-top: var(--tc-hairline) solid var(--tc-divider); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-dry__empty { padding: var(--tc-space-5) var(--tc-space-4); color: var(--tc-text-muted); text-align: center; }
/* ----- Simulating, failed ----- */
.ui-dry__pending { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-4); }
.ui-dry__pending-text { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-dry__bone { position: relative; overflow: hidden; height: var(--tc-control-h-sm); border-radius: var(--tc-radius-md); background: var(--tc-fill-default); }
.ui-dry__bone[data-short] { width: 60%; }
.ui-dry__bone::after { content: ""; position: absolute; inset: 0; background: var(--tc-shimmer); transform: translateX(-100%); animation: ui-dry-sweep var(--tc-duration-shimmer) linear infinite; }
.ui-dry__failed { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tc-space-2); margin: var(--tc-space-4); padding: var(--tc-space-3); border-radius: var(--tc-radius-lg); background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
.ui-dry__msg { margin: var(--tc-space-3) var(--tc-space-4) 0; font-size: var(--tc-font-size-sm); color: var(--tc-status-danger-fg); }
/* ----- Footer ----- */
.ui-dry__foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tc-space-2); margin-top: var(--tc-space-3); padding: var(--tc-space-3) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-dry__when { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-2); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-dry__link { min-height: var(--tc-space-6); color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: 2px; }
.ui-dry__link:disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-dry__actions { display: flex; flex-wrap: wrap; gap: var(--tc-space-2); margin-left: auto; }
.ui-dry__btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-md); padding: 0 var(--tc-control-px-md); border-radius: var(--tc-control-radius-md); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-secondary-fg); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-dry__btn:hover:not(:disabled) { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-dry__btn--ghost { background: none; box-shadow: none; color: var(--tc-action-ghost-fg); }
.ui-dry__btn--ghost:hover:not(:disabled) { background: var(--tc-action-ghost-bg-hover); box-shadow: none; }
.ui-dry__btn--primary { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
.ui-dry__btn--primary:hover:not(:disabled) { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-dry__btn:disabled { background: var(--tc-fill-default); box-shadow: none; color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-dry__btn[aria-busy="true"] { cursor: progress; }
@container (max-width: 420px) {
  .ui-dry__actions { width: 100%; }
  .ui-dry__actions .ui-dry__btn { flex: 1; }
  .ui-dry__row { flex-wrap: wrap; }
  .ui-dry__aside { margin-left: calc(var(--tc-space-2) + var(--tc-space-3-5)); }
}
@keyframes ui-dry-in { from { opacity: 0; transform: translateY(calc(-1 * var(--tc-space-1))); } }
@keyframes ui-dry-sweep { to { transform: translateX(100%); } }
@keyframes ui-dry-spin { to { transform: rotate(360deg); } }
@media (forced-colors: active) {
  .ui-dry__pill, .ui-dry__kind, .ui-dry__warning, .ui-dry__banner { border: 1px solid CanvasText; }
  .ui-dry__del, .ui-dry__ins { border-left: 2px solid CanvasText; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-dry__detail, .ui-dry__bone::after, .ui-dry__spin { animation: none; }
  .ui-dry__chev, .ui-dry__btn { transition: none; }
}
`;
