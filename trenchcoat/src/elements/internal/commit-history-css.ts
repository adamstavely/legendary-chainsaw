/*
 * The styles of <tc-commit-history>, kept apart from the element so the element stays inside its size budget.
 */
export const commitHistoryCss = /* css */ `
/* Standard: a gray tray holding a white card */
:where([data-look="standard"], [data-look="standard"] *)[data-ui="cmth"] {
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  padding: var(--tc-tray-inset);
  border-radius: var(--tc-tray-radius);
  background: var(--tc-surface-tray);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
/* Clean: one quiet white card */
:where([data-look="clean"], [data-look="clean"] *)[data-ui="cmth"] {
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
  line-height: var(--tc-line-height-normal);
  color: var(--tc-text-secondary);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
[data-ui="cmth"] { container-type: inline-size; --tc-cmth-check: 1rem; }
[data-ui="cmth"][bare] { padding: 0; overflow: visible; border-radius: 0; background: none; box-shadow: none; }
[data-ui="cmth"] *, [data-ui="cmth"] *::before, [data-ui="cmth"] *::after { box-sizing: border-box; }
:where([data-ui="cmth"] button:not(.tc-btn-sm)) { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
[data-ui="cmth"] button:focus-visible, [data-ui="cmth"] input:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="cmth"] svg { display: block; flex: none; }
:where([data-look="standard"], [data-look="standard"] *).ui-cmth__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
[data-ui="cmth"][bare] .ui-cmth__card { border-radius: 0; background: none; box-shadow: none; }

.ui-cmth__bar { display: flex; align-items: center; justify-content: flex-end; gap: var(--tc-space-3); padding: var(--tc-space-2) var(--tc-space-3); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
.ui-cmth__hint { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); }
.ui-cmth__compare { font-variant-numeric: tabular-nums; }
.ui-cmth__grid { display: grid; padding: var(--tc-space-1) 0; }
.ui-cmth__row { display: flex; align-items: flex-start; gap: var(--tc-space-2); padding: var(--tc-space-2) var(--tc-space-3); }
.ui-cmth__row:not(.ui-cmth__day-row):hover { background: var(--tc-fill-hover); }
.ui-cmth__row[data-picked] { background: var(--tc-fill-selected); box-shadow: inset 2px 0 0 var(--tc-border-selected); }
.ui-cmth__row[data-nested] { padding-left: var(--tc-space-8); }
.ui-cmth__day-row { padding-top: var(--tc-space-3); padding-bottom: var(--tc-space-1); }
.ui-cmth__day { color: var(--tc-caption-color); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); }
.ui-cmth__cell { min-width: 0; }
.ui-cmth__pick { display: grid; place-items: center; flex: none; min-height: var(--tc-control-h-sm); }
.ui-cmth__select { width: var(--tc-cmth-check); height: var(--tc-cmth-check); margin: 0; accent-color: var(--tc-accent-solid); cursor: pointer; }
.ui-cmth__main { flex: 1 1 0; display: flex; gap: var(--tc-space-2); align-items: flex-start; }
.ui-cmth__avatar { display: grid; flex: none; place-items: center; width: var(--tc-avatar-sm); height: var(--tc-avatar-sm); margin-top: var(--tc-space-0-5); border-radius: var(--tc-radius-full); background: var(--tc-fill-default); color: var(--tc-text-secondary); font-size: var(--tc-avatar-font-size); font-weight: var(--tc-avatar-font-weight); }
.ui-cmth__text { flex: 1 1 0; display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-cmth__line { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); min-width: 0; }
.ui-cmth__subject { min-width: 0; min-height: var(--tc-space-6); color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); text-align: left; overflow-wrap: anywhere; }
.ui-cmth__subject:hover { text-decoration: underline; text-underline-offset: 2px; }
.ui-cmth__ref { display: inline-flex; align-items: center; height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-tone-violet-bg); color: var(--tc-tone-violet-fg); font-family: var(--tc-font-mono); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); white-space: nowrap; }
.ui-cmth__meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-3); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
/* The selected fill is darker than the card: quiet text steps up a shade to keep its contrast */
.ui-cmth__row[data-picked] .ui-cmth__meta { color: var(--tc-text-secondary); }
.ui-cmth__checks { display: inline-flex; align-items: center; gap: var(--tc-space-1); }
.ui-cmth__checks[data-checks="passed"] { color: var(--tc-status-success-fg); }
.ui-cmth__checks[data-checks="failed"] { color: var(--tc-status-danger-fg); }
.ui-cmth__checks[data-checks="running"] { color: var(--tc-status-info-fg); }
.ui-cmth__body { margin: var(--tc-space-1) 0 0; padding: var(--tc-space-2); border-radius: var(--tc-radius-sm); background: var(--tc-surface-sunken); color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); white-space: pre-line; overflow-wrap: anywhere; }
.ui-cmth__body[hidden] { display: none; }
.ui-cmth__tools { display: flex; flex: none; align-items: center; gap: var(--tc-space-1); }
.ui-cmth__icon-btn, .ui-cmth__hash { display: inline-flex; align-items: center; justify-content: center; gap: var(--tc-space-1); min-width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); padding: 0 var(--tc-space-1-5); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); }
.ui-cmth__icon-btn:hover, .ui-cmth__hash:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-cmth__icon-btn[aria-expanded="true"] { color: var(--tc-accent-text); }
.ui-cmth__hash code { color: var(--tc-text-secondary); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-xs); }
.ui-cmth__merge { flex: 1 1 0; }
.ui-cmth__merge-row { padding-top: 0; }
.ui-cmth__merge-toggle { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); margin-left: var(--tc-space-6); border-radius: var(--tc-control-radius-sm); color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); }
.ui-cmth__merge-toggle:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-cmth__chev { display: inline-flex; color: var(--tc-icon-muted); transition: transform var(--tc-duration-fast) var(--tc-ease-move); }
.ui-cmth__merge-toggle[aria-expanded="true"] .ui-cmth__chev { transform: rotate(90deg); }
.ui-cmth__empty { margin: 0; padding: var(--tc-space-6); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); text-align: center; }
.ui-cmth__more { display: flex; justify-content: center; padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-3); border-top: var(--tc-hairline) solid var(--tc-divider); }
@container (max-width: 26rem) {
  .ui-cmth__author { display: none; }
  .ui-cmth__row { padding-left: var(--tc-space-2); padding-right: var(--tc-space-2); }
  .ui-cmth__row[data-nested] { padding-left: var(--tc-space-5); }
  .ui-cmth__hash code { display: none; }
}
@media (prefers-reduced-motion: reduce) { .ui-cmth__chev { transition: none; } }
@media (forced-colors: active) {
  .ui-cmth__row[data-picked] { outline: 1px solid Highlight; }
  .ui-cmth__ref { border: 1px solid CanvasText; }
}
`;
