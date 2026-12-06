/* <tc-nl-filter>'s styles – kept apart so the element stays within its size budget */
export const nlFilterCss = /* css */ `
:where([data-look="standard"], [data-look="clean"], [data-look="standard"] *, [data-look="clean"] *)[data-ui="nlf"] {
  --tc-nlf-spin: var(--tc-duration-reveal-slow);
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
:where([data-look="standard"], [data-look="standard"] *)[data-ui="nlf"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *).ui-nlf__card { border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="nlf"] { border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-nlf__card { border-top: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="nlf"] *, [data-ui="nlf"] *::before, [data-ui="nlf"] *::after { box-sizing: border-box; }
:where([data-ui="nlf"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="nlf"]) p { margin: 0; }
[data-ui="nlf"] :is(button, input):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="nlf"] svg { display: block; flex: none; }
.ui-nlf__card { display: grid; gap: var(--tc-space-2-5); padding: var(--tc-space-3); }
.ui-nlf__count { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
/* ----- The words ----- */
.ui-nlf__search { display: flex; gap: var(--tc-space-2); margin: 0; }
.ui-nlf__field { position: relative; display: flex; flex: 1; min-width: 0; align-items: center; height: var(--tc-field-h); border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); color: var(--tc-text-muted); transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-nlf__field:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-nlf__field:focus-within { box-shadow: var(--tc-field-shadow-focus); }
.ui-nlf__field > svg { position: absolute; left: var(--tc-field-px); pointer-events: none; }
.ui-nlf__input { width: 100%; height: 100%; padding: 0 var(--tc-field-px) 0 calc(var(--tc-field-px) + var(--tc-space-6)); border: 0; border-radius: inherit; background: transparent; font: inherit; font-size: var(--tc-field-font-size); color: var(--tc-text-primary); outline: none; }
.ui-nlf__input:focus-visible { outline: none; }
.ui-nlf__input::placeholder { color: var(--tc-text-placeholder); }
.ui-nlf__search[aria-busy="true"] .ui-nlf__input { color: var(--tc-text-muted); }
/* ----- Buttons ----- */
.ui-nlf__btn { display: inline-flex; flex: none; align-items: center; justify-content: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-secondary-fg); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-nlf__btn:hover:not(:disabled) { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-nlf__go { align-self: center; height: var(--tc-field-h); }
.ui-nlf__btn--primary { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
.ui-nlf__btn--primary:hover:not(:disabled) { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-nlf__btn--quiet { margin-right: auto; background: none; box-shadow: none; color: var(--tc-status-danger-fg); }
.ui-nlf__btn--quiet:hover:not(:disabled) { background: var(--tc-status-danger-bg); box-shadow: none; }
.ui-nlf__btn:disabled { background: var(--tc-fill-default); box-shadow: none; color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-nlf__link { display: inline-flex; align-items: center; min-height: var(--tc-space-6); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: 2px; }
.ui-nlf__link:disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-nlf__spin { animation: ui-nlf-spin var(--tc-nlf-spin) linear infinite; }
/* ----- Lines ----- */
.ui-nlf__error { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-2-5); border-radius: var(--tc-radius-md); background: var(--tc-status-danger-bg); font-size: var(--tc-font-size-sm); color: var(--tc-status-danger-fg); }
.ui-nlf__interp { display: flex; flex-wrap: wrap; align-items: center; column-gap: var(--tc-space-2); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-nlf__interp q { color: var(--tc-text-primary); }
/* ----- Chips ----- */
.ui-nlf__toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); }
.ui-nlf__chip { display: inline-flex; align-items: center; max-width: 100%; min-height: var(--tc-control-h-sm); border-radius: var(--tc-pill-radius); background: var(--tc-accent-subtle); color: var(--tc-accent-text); }
.ui-nlf__chip[data-free] { background: var(--tc-fill-default); color: var(--tc-text-primary); }
.ui-nlf__chip[data-open] { box-shadow: 0 0 0 var(--tc-hairline) var(--tc-border-selected); }
.ui-nlf__chip-btn { min-width: 0; min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1) 0 var(--tc-space-2-5); border-radius: var(--tc-pill-radius) 0 0 var(--tc-pill-radius); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-nlf__chip-x { display: inline-flex; align-items: center; justify-content: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: 0 var(--tc-pill-radius) var(--tc-pill-radius) 0; }
:is(.ui-nlf__chip-btn, .ui-nlf__chip-x):disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
:is(.ui-nlf__add, .ui-nlf__clear) { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-pill-radius); font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-nlf__add { box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
:is(.ui-nlf__add, .ui-nlf__clear):hover:not(:disabled) { background: var(--tc-fill-default); color: var(--tc-text-primary); }
:is(.ui-nlf__add, .ui-nlf__clear):disabled { color: var(--tc-text-disabled); cursor: not-allowed; }
/* ----- The editor ----- */
.ui-nlf__editor { display: grid; gap: var(--tc-space-2-5); padding: var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); box-shadow: var(--tc-shadow-sunken); animation: ui-nlf-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-nlf__editor-title { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-nlf__editor-title span { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-secondary); }
.ui-nlf__controls { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--tc-space-2); align-items: end; }
.ui-nlf__control { min-width: 0; }
.ui-nlf__value { display: grid; gap: var(--tc-space-1); }
.ui-nlf__value label { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-secondary); }
.ui-nlf__value-input { width: 100%; height: var(--tc-control-h-md); padding: 0 var(--tc-field-px); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; font-size: var(--tc-field-font-size); color: var(--tc-text-primary); color-scheme: light dark; }
.ui-nlf__value-input:focus-visible { box-shadow: var(--tc-field-shadow-focus); outline: none; }
.ui-nlf__editor-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--tc-space-2); }
@container (max-width: 420px) {
  .ui-nlf__controls { grid-template-columns: minmax(0, 1fr); }
  .ui-nlf__editor-actions .ui-nlf__btn:not(.ui-nlf__btn--quiet) { flex: 1; }
}
@keyframes ui-nlf-in { from { opacity: 0; transform: translateY(-2px); } }
@keyframes ui-nlf-spin { to { transform: rotate(360deg); } }
@media (forced-colors: active) {
  .ui-nlf__chip { border: 1px solid CanvasText; }
  .ui-nlf__chip[data-open] { outline: 2px solid Highlight; }
  .ui-nlf__editor { border: 1px solid CanvasText; }
}
@media (prefers-reduced-motion: reduce) {
  [data-ui="nlf"] *, [data-ui="nlf"] *::before, [data-ui="nlf"] *::after { animation: none !important; transition: none !important; }
}
`;
