/*
 * Reference lines (lifted from Line Chart's, so Bar Chart draws them too): dashed lines across the plot at a value – a
 * target, a limit, a goal – each with an optional label on a backing of the card's colour, as a mark may pass behind it.
 * Across the value axis: horizontal on an upright chart, vertical on a lying-down one.
 */
import { nothing, svg } from "lit";
import { txt } from "./axis";
import { AXIS_FONT, registerChartSheet } from "./element";
import { textWidth } from "./text";

/** A dashed line at a value, with an optional label: { y: 40, label: "Goal" } */
export type ReferenceLine = { y: number; label?: string };

/** The lines, from a0 to a1 across the plot; `part` is the chart's own class for them */
export function referenceLines(lines: readonly ReferenceLine[], v: (n: number) => number, a0: number, a1: number, o: { horizontal?: boolean; part?: string } = {}) {
  const cls = `tc-chart__ref${o.part ? ` ${o.part}` : ""}`;
  return lines.map((r) =>
    o.horizontal ? svg`<line class=${cls} x1=${v(r.y)} x2=${v(r.y)} y1=${a0} y2=${a1}></line>` : svg`<line class=${cls} x1=${a0} x2=${a1} y1=${v(r.y)} y2=${v(r.y)}></line>`,
  );
}

/** Their labels: above the line's right end, or – lying down – beside its top */
export function referenceLabels(lines: readonly ReferenceLine[], v: (n: number) => number, at: number, o: { horizontal?: boolean } = {}) {
  return lines.map((r) => {
    if (!r.label) return nothing;
    const w = textWidth(r.label, AXIS_FONT);
    const p = v(r.y);
    return o.horizontal
      ? svg`<g pointer-events="none"><rect class="tc-chart__ref-back" x=${p + 2} y=${at} width=${w + 8} height="15" rx="5"></rect>${txt(p + 6, at + 7.5, r.label)}</g>`
      : svg`<g pointer-events="none"><rect class="tc-chart__ref-back" x=${at - w - 8} y=${p - 17} width=${w + 8} height="15" rx="5"></rect>${txt(at - 4, p - 9.5, r.label, { anchor: "end" })}</g>`;
  });
}

registerChartSheet(
  "tc-ref",
  /* css */ `
.tc-chart__ref { stroke: var(--tc-plot-zero); stroke-dasharray: 3 3; }
.tc-chart__ref-back { fill: var(--tc-plot-bg); opacity: 0.94; }
`,
);
