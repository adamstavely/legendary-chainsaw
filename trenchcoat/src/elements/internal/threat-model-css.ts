/*
 * <tc-threat-model>'s styles, kept apart so the element stays inside its size budget. One look: a white card with the
 * header as its first row. Wide, the diagram is on the left and the threat list beside it; narrow, the list comes
 * first and the diagram scrolls sideways under it.
 */
export const threatModelCss = /* css */ `
[data-ui="tmod"] {
  --tc-threat-model-list-w: 320px;
  --tc-threat-model-zone: var(--tc-border-strong);
  --tc-threat-model-line: var(--tc-border-strong);
  --tc-threat-model-lit: var(--tc-accent);
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  container: ui-tmod / inline-size;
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
[data-ui="tmod"] *, [data-ui="tmod"] *::before, [data-ui="tmod"] *::after { box-sizing: border-box; }
:where([data-ui="tmod"]) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where([data-ui="tmod"]) :is(p, ul, ol, h4) { margin: 0; padding: 0; }
[data-ui="tmod"] :is(ul, ol) { list-style: none; }
[data-ui="tmod"] button:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-tmod__tally { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); white-space: nowrap; }
/* ----- Layout ----- */
.ui-tmod__body { display: grid; grid-template-areas: "list" "diagram"; gap: var(--tc-space-4); padding: 0 var(--tc-space-4) var(--tc-space-4); }
.ui-tmod__pane { grid-area: list; min-width: 0; }
.ui-tmod__diagram { grid-area: diagram; min-width: 0; }
@container ui-tmod (min-width: 760px) {
  .ui-tmod__body { grid-template-areas: "diagram list"; grid-template-columns: minmax(0, 1fr) var(--tc-threat-model-list-w); }
}
/* ----- Diagram ----- */
.ui-tmod__scroll { overflow: auto; border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); }
.ui-tmod__stage { position: relative; }
.ui-tmod__lines { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.ui-tmod__zone { fill: none; stroke: var(--tc-threat-model-zone); stroke-width: 1.5; stroke-dasharray: 6 5; }
.ui-tmod__zone-label { position: absolute; color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); white-space: nowrap; }
.ui-tmod__line { stroke: var(--tc-threat-model-line); stroke-width: 1.5; transition: stroke var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-tmod__line[data-cross] { stroke-width: 2; }
.ui-tmod__line[data-lit] { stroke: var(--tc-threat-model-lit); stroke-width: 2.5; }
.ui-tmod__line[data-dim] { opacity: 0.4; }
.ui-tmod__arrow { fill: var(--tc-threat-model-line); }
.ui-tmod__node {
  position: absolute;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 148px;
  height: 56px;
  padding: var(--tc-space-1-5) var(--tc-space-2-5);
  border-radius: var(--tc-radius-md);
  background: var(--tc-surface-raised);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default);
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-tmod__node:hover { background: var(--tc-fill-hover); }
.ui-tmod__node[data-kind="actor"] { border-radius: var(--tc-radius-full); padding-inline: var(--tc-space-4); }
.ui-tmod__node[data-kind="process"] { border-radius: var(--tc-radius-xl); }
.ui-tmod__node[data-kind="store"] { border-radius: 0; box-shadow: inset 0 2px 0 var(--tc-border-strong), inset 0 -2px 0 var(--tc-border-strong); background: var(--tc-surface-raised); }
.ui-tmod__node[data-kind="external"] { border-radius: 0; box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-strong), inset 0 0 0 3px var(--tc-surface-raised), inset 0 0 0 4px var(--tc-border-default); }
.ui-tmod__node[data-kind="model"] { background: var(--tc-accent-subtle); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-accent); }
.ui-tmod__node[aria-pressed="true"] { background: var(--tc-fill-selected); }
.ui-tmod__node[data-lit] { box-shadow: inset 0 0 0 2px var(--tc-threat-model-lit); }
.ui-tmod__node[data-dim], .ui-tmod__flow[data-dim] { opacity: 0.55; }
.ui-tmod__kind { color: var(--tc-text-muted); font-size: var(--tc-font-size-2xs); line-height: var(--tc-line-height-tight); text-transform: uppercase; }
.ui-tmod__label { overflow: hidden; color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); text-overflow: ellipsis; white-space: nowrap; }
.ui-tmod__flow {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1);
  max-width: 180px;
  min-height: var(--tc-control-h-sm);
  padding: 0 var(--tc-space-2);
  border-radius: var(--tc-radius-full);
  background: var(--tc-surface-raised);
  box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-subtle);
  color: var(--tc-text-secondary);
  font-size: var(--tc-font-size-xs);
  line-height: var(--tc-line-height-tight);
  white-space: nowrap;
  transform: translate(-50%, -50%);
  transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard), opacity var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-tmod__flow:hover { background: var(--tc-fill-hover); }
.ui-tmod__flow[aria-pressed="true"] { background: var(--tc-fill-selected); }
.ui-tmod__flow[data-lit] { box-shadow: inset 0 0 0 2px var(--tc-threat-model-lit); }
.ui-tmod__flow-label { overflow: hidden; text-overflow: ellipsis; }
.ui-tmod__mark { display: inline-flex; flex: none; align-items: center; padding: 0 var(--tc-space-1); border-radius: var(--tc-radius-xs); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); }
.ui-tmod__mark[data-mark="personal"] { background: var(--tc-tone-pink-bg); color: var(--tc-tone-pink-fg); }
.ui-tmod__mark[data-mark="secret"] { background: var(--tc-tone-amber-bg); color: var(--tc-tone-amber-fg); }
.ui-tmod__mark[data-mark="cross"] { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); }
.ui-tmod__badges { position: absolute; top: -9px; right: -6px; display: flex; gap: var(--tc-space-0-5); }
.ui-tmod__badge {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 var(--tc-space-1);
  border-radius: var(--tc-radius-full);
  background: var(--tc-status-danger-solid);
  color: var(--tc-text-on-accent);
  font-size: var(--tc-font-size-2xs);
  font-weight: var(--tc-font-weight-strong);
  line-height: var(--tc-line-height-none);
  font-variant-numeric: tabular-nums;
}
.ui-tmod__badge[data-status="mitigated"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); box-shadow: inset 0 0 0 1px var(--tc-status-success-border); }
.ui-tmod__badge[data-status="accepted"], .ui-tmod__badge[data-status="more"] { background: var(--tc-surface-raised); color: var(--tc-text-secondary); box-shadow: inset 0 0 0 1px var(--tc-border-strong); }
.ui-tmod__badge[data-lit] { outline: 2px solid var(--tc-threat-model-lit); outline-offset: 1px; }
.ui-tmod__legend { display: flex; flex-wrap: wrap; gap: var(--tc-space-1) var(--tc-space-3); margin-top: var(--tc-space-2); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); }
.ui-tmod__legend li { display: inline-flex; align-items: center; gap: var(--tc-space-1); white-space: nowrap; }
.ui-tmod__swatch[data-swatch="zone"] { width: 18px; height: 12px; border: 1.5px dashed var(--tc-threat-model-zone); border-radius: var(--tc-radius-2xs); }
/* ----- Threat list ----- */
.ui-tmod__pane-title { color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-semibold); }
.ui-tmod__filters { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); margin: var(--tc-space-2) 0; padding: var(--tc-seg-pad); border-radius: var(--tc-seg-track-radius); background: var(--tc-seg-track-bg); }
.ui-tmod__filter { display: inline-flex; flex: 1 1 auto; align-items: center; justify-content: center; gap: var(--tc-space-1); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-radius-sm); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
.ui-tmod__filter[aria-pressed="true"] { background: var(--tc-seg-thumb-bg); box-shadow: var(--tc-seg-thumb-shadow); color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-tmod__count { color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-tmod__scope { display: flex; align-items: center; gap: var(--tc-space-2); margin-bottom: var(--tc-space-2); font-size: var(--tc-font-size-sm); }
.ui-tmod__scope strong { overflow: hidden; flex: 1 1 auto; color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); text-overflow: ellipsis; white-space: nowrap; }
.ui-tmod__list { display: grid; gap: var(--tc-space-1); }
.ui-tmod__threat { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: var(--tc-space-2); row-gap: var(--tc-space-0-5); width: 100%; padding: var(--tc-space-2); border-radius: var(--tc-radius-md); text-align: left; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-tmod__threat:hover { background: var(--tc-fill-hover); }
.ui-tmod__threat[aria-pressed="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1.5px var(--tc-border-selected); }
.ui-tmod__num { grid-row: span 2; display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: var(--tc-radius-full); background: var(--tc-status-danger-solid); color: var(--tc-text-on-accent); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-strong); font-variant-numeric: tabular-nums; }
.ui-tmod__num[data-status="mitigated"] { background: var(--tc-status-success-bg); color: var(--tc-status-success-fg); box-shadow: inset 0 0 0 1px var(--tc-status-success-border); }
.ui-tmod__num[data-status="accepted"] { background: var(--tc-surface-raised); color: var(--tc-text-secondary); box-shadow: inset 0 0 0 1px var(--tc-border-strong); }
.ui-tmod__threat-title { color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); }
.ui-tmod__meta { display: flex; flex-wrap: wrap; gap: var(--tc-space-0-5) var(--tc-space-2); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-snug); }
.ui-tmod__cat abbr { text-decoration: none; font-weight: var(--tc-font-weight-strong); color: var(--tc-text-secondary); }
.ui-tmod__sev[data-severity="critical"], .ui-tmod__sev[data-severity="high"] { color: var(--tc-status-danger-fg); font-weight: var(--tc-font-weight-medium); }
.ui-tmod__sev[data-severity="medium"] { color: var(--tc-status-warning-fg); }
.ui-tmod__status[data-status="open"] { color: var(--tc-status-danger-fg); }
.ui-tmod__status[data-status="mitigated"] { color: var(--tc-status-success-fg); }
.ui-tmod__mitigation { margin: 0 var(--tc-space-2) var(--tc-space-1) var(--tc-space-8); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-relaxed); }
.ui-tmod__mitigation strong { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-tmod__empty { padding: var(--tc-space-3) var(--tc-space-2); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
@media (prefers-reduced-motion: reduce) {
  [data-ui="tmod"] * { transition: none !important; }
}
@media (forced-colors: active) {
  .ui-tmod__node, .ui-tmod__flow, .ui-tmod__threat { border: 1px solid CanvasText; }
  .ui-tmod__node[data-lit], .ui-tmod__flow[data-lit], .ui-tmod__threat[aria-pressed="true"] { outline: 2px solid Highlight; }
  .ui-tmod__line, .ui-tmod__zone { stroke: CanvasText; }
  .ui-tmod__arrow { fill: CanvasText; }
}
`;
