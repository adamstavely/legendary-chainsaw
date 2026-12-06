/* The styles of <tc-assistant-setup> (assistant-setup.ts), kept apart so the element stays within its size budget */
export const assistantSetupCss = /* css */ `
:where([data-look="standard"], [data-look="clean"], [data-look="standard"] *, [data-look="clean"] *)[data-ui="asu"] {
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
:where([data-look="standard"], [data-look="standard"] *)[data-ui="asu"] { padding: var(--tc-tray-inset); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *).ui-asu__card { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-on-tray); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="asu"] { overflow: hidden; border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
:where([data-look="clean"], [data-look="clean"] *).ui-asu__card { border-top: var(--tc-hairline) solid var(--tc-divider); }
[data-ui="asu"] *, [data-ui="asu"] *::before, [data-ui="asu"] *::after { box-sizing: border-box; }
:where([data-ui="asu"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="asu"]) :is(p, h4, ol, ul, fieldset) { margin: 0; padding: 0; }
:where([data-ui="asu"]) fieldset { border: 0; min-width: 0; }
:where([data-ui="asu"]) :is(ol, ul) { list-style: none; }
[data-ui="asu"] :is(button, input, [tabindex="-1"]):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="asu"] svg { display: block; flex: none; }
/* ----- Progress ----- */
.ui-asu__steps { display: flex; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) 0; }
.ui-asu__step { display: flex; flex: 1; align-items: center; gap: var(--tc-space-1-5); min-width: 0; padding-top: var(--tc-space-2); border-top: var(--tc-meter-h) solid var(--tc-meter-track); font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-asu__step:not([data-state="next"]) { border-top-color: var(--tc-meter-fill); }
.ui-asu__step[data-state="current"] { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-asu__dot { display: inline-grid; flex: none; place-items: center; width: var(--tc-space-4); height: var(--tc-space-4); border-radius: 50%; background: var(--tc-fill-default); font-size: var(--tc-font-size-2xs); font-variant-numeric: tabular-nums; }
.ui-asu__step[data-state="current"] .ui-asu__dot { background: var(--tc-surface-inverse); color: var(--tc-text-on-inverse); }
.ui-asu__step[data-state="done"] .ui-asu__dot { background: var(--tc-accent); color: var(--tc-text-on-inverse); }
.ui-asu__step-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
/* ----- The step ----- */
.ui-asu__body { display: grid; gap: var(--tc-space-3); padding: var(--tc-space-4); animation: ui-asu-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-asu__q { font-size: var(--tc-font-size-lg-plus); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-relaxed); color: var(--tc-text-primary); }
.ui-asu__q:focus { outline: none; }
.ui-asu__q:focus-visible { outline: var(--tc-focus-outline); }
.ui-asu__choices { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--tc-space-2); }
.ui-asu__choice { display: flex; align-items: flex-start; gap: var(--tc-space-2-5); min-height: var(--tc-control-h-lg); padding: var(--tc-space-2-5) var(--tc-space-3); border-radius: var(--tc-radius-lg); background: var(--tc-surface-control); box-shadow: var(--tc-action-secondary-shadow); text-align: left; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-asu__choice:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-asu__choice[aria-checked="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 var(--tc-focus-ring-width) var(--tc-border-selected); }
.ui-asu__mark { display: inline-grid; flex: none; place-items: center; width: var(--tc-space-4); height: var(--tc-space-4); margin-top: var(--tc-space-0-5); border-radius: 50%; box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-control); color: var(--tc-text-on-inverse); }
.ui-asu__choice[aria-checked="true"] .ui-asu__mark { background: var(--tc-accent); box-shadow: none; }
.ui-asu__choice-text { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-asu__choice-label { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
.ui-asu__choice-desc { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-asu__choice[aria-checked="true"] .ui-asu__choice-desc { color: var(--tc-text-secondary); }
.ui-asu__other { width: 100%; height: var(--tc-field-h); padding: 0 var(--tc-field-px); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; font-size: var(--tc-field-font-size); color: var(--tc-text-primary); outline: none; }
.ui-asu__other:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-asu__other:focus-visible { box-shadow: var(--tc-field-shadow-focus); outline: none; }
.ui-asu__other[aria-invalid="true"] { box-shadow: var(--tc-field-shadow-invalid); }
.ui-asu__other::placeholder { color: var(--tc-text-placeholder); }
.ui-asu__msg { display: flex; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-font-size-sm); color: var(--tc-status-danger-fg); }
.ui-asu__msg::before { content: "!"; display: inline-grid; flex: none; place-items: center; width: var(--tc-space-3-5); height: var(--tc-space-3-5); border-radius: 50%; background: var(--tc-status-danger-bg); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-semibold); }
/* ----- Review ----- */
.ui-asu__review { display: grid; gap: var(--tc-space-4); }
.ui-asu__group { display: grid; gap: var(--tc-space-2); }
.ui-asu__legend { padding: 0; font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-asu__persona { display: grid; gap: var(--tc-space-0-5); padding: var(--tc-space-2-5) var(--tc-space-3); border-radius: var(--tc-radius-lg); background: var(--tc-surface-sunken); }
.ui-asu__items { display: grid; gap: var(--tc-space-1); }
.ui-asu__item { display: flex; align-items: flex-start; gap: var(--tc-space-2-5); min-height: var(--tc-control-h-sm); padding: var(--tc-space-1-5) var(--tc-space-2); border-radius: var(--tc-radius-md); cursor: pointer; }
.ui-asu__item:hover { background: var(--tc-fill-hover); }
.ui-asu__item input { flex: none; width: var(--tc-space-4); height: var(--tc-space-4); margin: var(--tc-space-0-5) 0 0; accent-color: var(--tc-accent); }
.ui-asu__nothing { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-asu__pending { display: grid; gap: var(--tc-space-2); }
.ui-asu__pending-text { font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); }
.ui-asu__bone { position: relative; overflow: hidden; height: var(--tc-control-h-sm); border-radius: var(--tc-radius-md); background: var(--tc-fill-default); }
.ui-asu__bone[data-short] { width: 60%; }
.ui-asu__bone::after { content: ""; position: absolute; inset: 0; background: var(--tc-shimmer); transform: translateX(-100%); animation: ui-asu-sweep var(--tc-duration-shimmer) linear infinite; }
.ui-asu__failed { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--tc-space-2); padding: var(--tc-space-3); border-radius: var(--tc-radius-lg); background: var(--tc-status-danger-bg); color: var(--tc-status-danger-fg); }
/* ----- Footer ----- */
.ui-asu__foot { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-asu__count { margin-left: auto; font-size: var(--tc-font-size-sm); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-asu__btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-md); padding: 0 var(--tc-control-px-md); border-radius: var(--tc-control-radius-md); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-secondary-fg); white-space: nowrap; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-asu__btn:hover:not(:disabled) { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-asu__btn--ghost { background: none; box-shadow: none; color: var(--tc-action-ghost-fg); }
.ui-asu__btn--ghost:hover:not(:disabled) { background: var(--tc-action-ghost-bg-hover); box-shadow: none; }
.ui-asu__btn--primary { background: var(--tc-action-primary-bg); box-shadow: var(--tc-action-primary-shadow); color: var(--tc-action-primary-fg); }
.ui-asu__btn--primary:hover:not(:disabled) { background: var(--tc-action-primary-bg-hover); box-shadow: var(--tc-action-primary-shadow); }
.ui-asu__btn:disabled { background: var(--tc-fill-default); box-shadow: none; color: var(--tc-text-disabled); cursor: not-allowed; }
.ui-asu__btn[aria-busy="true"] { cursor: progress; }
/* ----- Done ----- */
.ui-asu__done { display: flex; align-items: center; gap: var(--tc-space-3); padding: var(--tc-space-4); animation: ui-asu-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
.ui-asu__done-mark { display: inline-grid; flex: none; place-items: center; width: var(--tc-space-7); height: var(--tc-space-7); border-radius: 50%; background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); }
.ui-asu__done-title { font-size: var(--tc-font-size-lg); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-asu__done-title:focus { outline: none; }
@container (max-width: 420px) {
  .ui-asu__step-name { display: none; }
  .ui-asu__step[data-state="current"] .ui-asu__step-name { display: inline; }
  .ui-asu__choices { grid-template-columns: minmax(0, 1fr); }
  .ui-asu__count { flex-basis: 100%; order: -1; margin-left: 0; }
  .ui-asu__btn--primary { flex: 1; }
}
@keyframes ui-asu-in { from { opacity: 0; transform: translateY(var(--tc-space-1)); } }
@keyframes ui-asu-sweep { to { transform: translateX(100%); } }
@media (forced-colors: active) {
  .ui-asu__choice { border: 1px solid ButtonText; }
  .ui-asu__choice[aria-checked="true"] { outline: 2px solid Highlight; }
  .ui-asu__step:not([data-state="next"]) { border-top-color: Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-asu__body, .ui-asu__done { animation: none; }
  .ui-asu__bone::after { animation: none; }
  .ui-asu__choice, .ui-asu__btn { transition: none; }
}
`;
