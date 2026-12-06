/* The basemap, arrows, places and their buttons of <tc-flow-map>; the card and its header come from the chart base */
export const flowMapCss = /* css */ `
[data-ui="flm"] { --tc-flm-ink: var(--tc-plot-accent); }
.ui-flm__sea { fill: color-mix(in oklab, var(--tc-fill-default) 55%, var(--tc-plot-bg)); }
.ui-flm__land { fill: var(--tc-plot-bg); stroke: color-mix(in oklab, var(--tc-text-muted) 40%, var(--tc-plot-bg)); stroke-width: 0.75; stroke-linejoin: round; }
/* Arrows: the ink, a little lighter so crossings read; the rest go gray while one is pointed at */
.ui-flm__flow { cursor: pointer; }
.ui-flm__shaft { fill: none; stroke: color-mix(in oklab, var(--tc-flm-ink) 78%, var(--tc-plot-bg)); stroke-linecap: butt; }
.ui-flm__head { fill: color-mix(in oklab, var(--tc-flm-ink) 78%, var(--tc-plot-bg)); }
.ui-flm__flow[data-active] .ui-flm__shaft { stroke: var(--tc-flm-ink); }
.ui-flm__flow[data-active] .ui-flm__head { fill: var(--tc-flm-ink); }
.ui-flm__flow[data-rest] .ui-flm__shaft { stroke: color-mix(in oklab, var(--tc-plot-rest) 45%, var(--tc-plot-bg)); }
.ui-flm__flow[data-rest] .ui-flm__head { fill: color-mix(in oklab, var(--tc-plot-rest) 45%, var(--tc-plot-bg)); }
.ui-flm__focus { fill: none; stroke-opacity: 0.35; pointer-events: none; }
/* Places: a dot ringed in the card's colour, its name beside it */
.ui-flm__place-mark circle { fill: var(--tc-text-primary); stroke: var(--tc-plot-bg); stroke-width: 2; }
.ui-flm__place-mark[data-on] circle { fill: var(--tc-flm-ink); }
.ui-flm__place-mark[data-rest] circle { fill: var(--tc-text-disabled); }
.ui-flm__place-mark[data-rest] .tc-chart__value { fill: var(--tc-text-muted); }
.ui-flm__sample { stroke: color-mix(in oklab, var(--tc-flm-ink) 78%, var(--tc-plot-bg)); }
/* Each place is a tab stop: a round button over its dot */
.ui-flm__place {
  position: absolute; box-sizing: border-box; width: 24px; height: 24px; margin: -12px 0 0 -12px; padding: 0;
  border: 0; border-radius: 50%; background: transparent; cursor: pointer;
}
.ui-flm__place:focus-visible { outline: var(--tc-focus-outline); outline-offset: 0; }
.ui-flm__list { pointer-events: none; }
@media (forced-colors: active) {
  .ui-flm__shaft, .ui-flm__head, .ui-flm__sample, .ui-flm__place-mark circle, .ui-flm__land, .ui-flm__sea { forced-color-adjust: none; }
  .ui-flm__flow[data-active] .ui-flm__shaft { stroke: Highlight; }
  .ui-flm__flow[data-active] .ui-flm__head { fill: Highlight; }
}
`;
