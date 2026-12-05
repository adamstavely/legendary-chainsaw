import { html, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";

/*
 * <tc-heatmap layout="clock"> (from tc-activity-clock): a clock per row – a day – with its 24 columns as hours on two
 * rings of twelve segments, the inner ring AM and the outer PM, 12 at the top so the 3 PM segment sits where 3 is on
 * a clock face. Each segment is shaded as the grid's cell would be (the same scale, steps and inks); an hour with no
 * data is outlined, not shaded. The middle shows the row's name, or the hour under the pointer or focus and its value.
 * The clocks keep the heatmap's WAI-ARIA grid – a row per clock, a gridcell per segment – so its keys, selection and
 * events are the heatmap's own; Page Up / Down swap between AM and PM. Kept out of heatmap.ts for its size budget,
 * with the CSS of its other alternate layout, canvas mode: the element passes its `static ui` prefix; the classes and
 * CSS are its own.
 */

type Cell = { row: number; column: number };

/** What the clocks need from the heatmap */
export type HeatClockContext = {
  rows: string[];
  columns: string[];
  /** The value at a row and column, null for no data */
  value: (r: number, c: number) => number | null;
  /** A value's CSS colour */
  fill: (v: number) => string;
  /** A value in words */
  say: (v: number | null) => string;
  /** A cell's name: "Mon · 3 PM" */
  name: (r: number, c: number) => string;
  /** The cell with the tab stop, the one under the pointer or focus, and the selected one */
  stop: Cell;
  hot: Cell | null;
  selected: Cell | null;
  /** The grid's name and description ids */
  labelledby: string;
  describedby: string;
  onKey: (e: KeyboardEvent) => void;
  /** The pointer moved to a cell, or off them */
  hover: (p: Cell | null) => void;
  /** A cell took focus */
  activate: (p: Cell) => void;
  /** A cell was clicked */
  toggle: (p: Cell) => void;
};

export const HOURS = 24;
/** The rings in viewBox units (0–100): inner AM, outer PM, and the gap between segments in degrees */
const RINGS = { am: [27, 37], pm: [38.5, 48.5] } as const;
const GAP = 1.4;
const point = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(50 + r * Math.cos(a)).toFixed(3)} ${(50 + r * Math.sin(a)).toFixed(3)}`;
};
/** Each hour's segment, clockwise from 12 o'clock, worked out once */
const SEGMENTS = Array.from({ length: HOURS }, (_, h) => {
  const [r0, r1] = h < 12 ? RINGS.am : RINGS.pm;
  const a0 = (h % 12) * 30 + GAP / 2;
  const a1 = (h % 12) * 30 + 30 - GAP / 2;
  return `M${point(r1, a0)}A${r1} ${r1} 0 0 1 ${point(r1, a1)}L${point(r0, a1)}A${r0} ${r0} 0 0 0 ${point(r0, a0)}Z`;
});

/** The cell a pointer or focus event is on */
const cellOf = (e: Event): Cell | null => {
  const at = (e.target as Element).closest?.("[data-cell]")?.getAttribute("data-cell");
  if (!at) return null;
  const [row, column] = at.split(":").map(Number);
  return { row, column };
};

/** The clocks, a row each */
export function heatClocks(p: string, o: HeatClockContext) {
  const k = `ui-${p}`;
  const same = (a: Cell | null, r: number, c: number) => !!a && a.row === r && a.column === c;
  return html`<div
    class=${`${k}__clocks`}
    role="grid"
    aria-labelledby=${o.labelledby}
    aria-describedby=${o.describedby}
    @keydown=${o.onKey}
    @focusin=${(e: FocusEvent) => {
      const at = cellOf(e);
      if (at) o.activate(at);
    }}
    @focusout=${(e: FocusEvent) => {
      if (!(e.currentTarget as Element).contains(e.relatedTarget as Node)) o.hover(null);
    }}
    @pointerover=${(e: PointerEvent) => o.hover(cellOf(e))}
    @pointerleave=${() => o.hover(null)}
    @pointerdown=${(e: PointerEvent) => {
      const seg = (e.target as Element).closest?.<SVGElement>("[data-cell]");
      if (!seg) return;
      if (e.pointerType === "mouse") e.preventDefault();
      seg.focus({ preventScroll: true });
    }}
    @click=${(e: MouseEvent) => {
      const at = cellOf(e);
      if (at) o.toggle(at);
    }}
  >
    ${repeat(
      o.rows,
      (name, r) => `${r}:${name}`,
      (name, r) => {
        const shown = o.hot?.row === r ? o.hot.column : o.selected?.row === r ? o.selected.column : null;
        const v = shown === null ? null : o.value(r, shown);
        return html`<div class=${`${k}__clock`} role="row" aria-label=${name}>
          <div class=${`${k}__face`}>
            <svg viewBox="0 0 100 100" role="none">
              ${SEGMENTS.map((d, c) => {
                const value = o.value(r, c);
                const sel = same(o.selected, r, c);
                return svg`<path
                  class=${`${k}__seg`}
                  role="gridcell"
                  d=${d}
                  data-cell=${`${r}:${c}`}
                  ?data-none=${value === null}
                  ?data-selected=${sel}
                  style=${value === null ? "" : `fill: ${o.fill(value)}`}
                  tabindex=${same(o.stop, r, c) ? 0 : -1}
                  aria-label=${`${o.name(r, c)}: ${o.say(value)}`}
                  aria-selected=${sel ? "true" : "false"}
                ></path>`;
              })}
            </svg>
            <span class=${`${k}__ring-label`} data-ring="pm" aria-hidden="true">PM</span>
            <span class=${`${k}__ring-label`} data-ring="am" aria-hidden="true">AM</span>
            <span class=${`${k}__centre`} aria-hidden="true">
              ${shown === null
                ? html`<strong>${name}</strong>`
                : html`<span>${o.columns[shown] ?? ""}</span> <strong>${v === null ? "–" : o.say(v)}</strong>`}
            </span>
          </div>
        </div>`;
      },
    )}
  </div>`;
}

/** The canvas mode's and the clocks' CSS, under the element's prefix */
export const heatClockCss = (p: string) => /* css */ `
/* ----- Canvas mode: the painted cells, thinned labels, and one cell element over the canvas for the focus ----- */
.ui-${p}__matrix { display: grid; grid-template-columns: calc(var(--tc-${p}-label) + var(--tc-space-4)) minmax(var(--tc-${p}-min), 1fr); grid-template-rows: auto auto; }
.ui-${p}__xlabels { position: relative; grid-column: 2; height: 18px; overflow: visible; }
.ui-${p}__xlabel { position: absolute; bottom: var(--tc-space-1); transform: translateX(-50%); font-size: var(--tc-font-size-2xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; }
.ui-${p}__ylabels { position: sticky; left: 0; z-index: 1; grid-column: 1; grid-row: 2; background: var(--tc-${p}-bg); }
.ui-${p}__ylabel { position: absolute; left: var(--tc-space-4); right: var(--tc-space-2); overflow: hidden; transform: translateY(-50%); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); text-overflow: ellipsis; white-space: nowrap; }
.ui-${p}__xlabel[data-hot], .ui-${p}__ylabel[data-hot] { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-${p}__plot { position: relative; grid-column: 2; grid-row: 2; cursor: pointer; }
.ui-${p}__plot > .tc-chart__canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
.ui-${p}__band { position: absolute; box-shadow: inset 0 0 0 1px var(--tc-border-strong); pointer-events: none; }
.ui-${p}__mark, .ui-${p}__vcell { position: absolute; border-radius: var(--tc-radius-2xs); outline: none; pointer-events: none; }
.ui-${p}__mark[data-hot] { box-shadow: 0 0 0 1px var(--tc-text-primary); }
.ui-${p}__mark[data-selected], .ui-${p}__vcell[data-selected] { box-shadow: 0 0 0 2px var(--tc-text-primary); }
.ui-${p}__vcell:focus-visible { outline: var(--tc-focus-outline); outline-offset: 1px; }
.ui-${p}__clocks { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: var(--tc-space-5) var(--tc-space-3); padding: var(--tc-space-5) var(--tc-space-4) var(--tc-space-2); }
.ui-${p}__clock { display: grid; justify-items: center; min-width: 0; }
.ui-${p}__face { position: relative; width: 100%; max-width: 160px; aspect-ratio: 1; }
.ui-${p}__face svg { display: block; width: 100%; height: 100%; overflow: visible; }
/* A segment: the track when nothing happened, the ink mixed in by its shade, outlined when there's no data */
.ui-${p}__seg { fill: var(--tc-${p}-track); stroke: transparent; stroke-width: 1px; vector-effect: non-scaling-stroke; cursor: pointer; outline: none; transition: fill var(--tc-duration-moderate) var(--tc-ease-standard), stroke var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${p}__seg[data-none] { fill: transparent; stroke: var(--tc-border-default); stroke-dasharray: 2 2; }
.ui-${p}__seg:hover { stroke: var(--tc-border-strong); stroke-dasharray: none; }
.ui-${p}__seg[data-selected] { stroke: var(--tc-text-primary); stroke-width: 1.5px; stroke-dasharray: none; }
.ui-${p}__seg:focus-visible { stroke: var(--tc-focus-ring); stroke-width: var(--tc-focus-ring-width); stroke-dasharray: none; }
/* Which ring is which, at 12 o'clock: AM inside the inner ring, PM outside the outer one */
.ui-${p}__ring-label { position: absolute; left: 50%; font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-none); letter-spacing: var(--tc-tracking-caps); color: var(--tc-text-muted); pointer-events: none; transform: translateX(-50%); }
.ui-${p}__ring-label[data-ring="pm"] { bottom: calc(100% + var(--tc-space-1)); }
.ui-${p}__ring-label[data-ring="am"] { top: 25.5%; }
/* The middle: the row's name, or the hour under the pointer or focus and its value */
.ui-${p}__centre { position: absolute; inset: 30%; display: grid; place-content: center; justify-items: center; font-size: var(--tc-font-size-2xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); text-align: center; pointer-events: none; }
.ui-${p}__centre > * { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-${p}__centre strong { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
@media (forced-colors: active) {
  .ui-${p}__seg { stroke: CanvasText; }
  .ui-${p}__seg[data-selected], .ui-${p}__seg:focus-visible { stroke: Highlight; stroke-width: 2px; }
}
`;
