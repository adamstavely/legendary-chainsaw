/* The marks, controls and detail card of <tc-symbol-map>; the card and its header come from the chart base */
export const symbolMapCss = /* css */ `
/* The basemap: land on a quiet sea, hairline borders that stay thin when zoomed */
.ui-smap__sea { fill: color-mix(in oklab, var(--tc-fill-default) 55%, var(--tc-plot-bg)); }
.ui-smap__land { fill: var(--tc-plot-bg); stroke: color-mix(in oklab, var(--tc-text-muted) 40%, var(--tc-plot-bg)); stroke-width: 0.75; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
/* Symbols: a ring of the card round each so overlaps stay readable */
.ui-smap__symbol { stroke: var(--tc-plot-bg); stroke-width: 1.25; fill-opacity: 0.88; cursor: pointer; }
.ui-smap__key { width: 12px; height: 12px; flex: none; }
.ui-smap__cluster { cursor: pointer; }
.ui-smap__bubble { fill: var(--tc-plot-bg); stroke: var(--tc-plot-accent); stroke-width: 2; }
.ui-smap__count { font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-strong); fill: var(--tc-text-primary); font-variant-numeric: tabular-nums; pointer-events: none; }
.ui-smap__ring { fill: none; stroke: var(--tc-plot-focus); stroke-width: 1.5; pointer-events: none; }
.ui-smap__selected { fill: none; stroke: var(--tc-plot-focus); stroke-width: 2.5; stroke-dasharray: 3 2; pointer-events: none; }
.ui-smap__size { fill: none; stroke: var(--tc-text-muted); stroke-width: 1; }
/* Zoom: three small buttons in the top-left corner */
.ui-smap__zoom { position: absolute; top: var(--tc-space-2); left: var(--tc-space-2); display: flex; flex-direction: column; gap: var(--tc-space-0-5); }
.ui-smap__zoom-btn, .ui-smap__card-close {
  display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; margin: 0;
  border: 1px solid var(--tc-border-default); border-radius: var(--tc-radius-sm);
  background: var(--tc-surface-raised); color: var(--tc-text-secondary); cursor: pointer;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-smap__zoom-btn:hover:not(:disabled), .ui-smap__card-close:hover { background: var(--tc-fill-default); color: var(--tc-text-primary); }
.ui-smap__zoom-btn:disabled { color: var(--tc-text-disabled); cursor: default; }
.ui-smap__zoom-btn:focus-visible, .ui-smap__card-close:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-smap__zoom-btn svg, .ui-smap__card-close svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
/* The selected symbol's card, in the top-right corner */
.ui-smap__card {
  position: absolute; top: var(--tc-space-2); right: var(--tc-space-2); box-sizing: border-box; width: min(240px, calc(100% - 64px));
  padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-3); border: 1px solid var(--tc-border-subtle); border-radius: var(--tc-card-radius);
  background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); color: var(--tc-text-primary);
}
.ui-smap__card-head { display: flex; align-items: center; justify-content: space-between; gap: var(--tc-space-2); }
.ui-smap__card-title { margin: 0; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-semibold); line-height: var(--tc-line-height-tight); }
.ui-smap__card-close { width: 24px; height: 24px; border-color: transparent; background: transparent; }
.ui-smap__card-list { display: grid; gap: var(--tc-space-1); margin: var(--tc-space-1-5) 0 0; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
.ui-smap__card-list > div { display: flex; justify-content: space-between; gap: var(--tc-space-3); }
.ui-smap__card-list dt { color: var(--tc-text-muted); }
.ui-smap__card-list dd { margin: 0; color: var(--tc-text-primary); font-variant-numeric: tabular-nums; text-align: right; }
@container (max-width: 420px) {
  .ui-smap__card { top: auto; bottom: var(--tc-space-2); }
}
@media (prefers-reduced-motion: reduce) { .ui-smap__zoom-btn, .ui-smap__card-close { transition: none; } }
@media (forced-colors: active) {
  .ui-smap__symbol, .ui-smap__key path, .ui-smap__land, .ui-smap__sea { forced-color-adjust: none; }
  .ui-smap__bubble { stroke: CanvasText; }
  .ui-smap__ring, .ui-smap__selected { stroke: Highlight; }
  .ui-smap__zoom-btn, .ui-smap__card { border-color: CanvasText; }
}
`;
