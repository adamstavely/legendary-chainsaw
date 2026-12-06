import { html, nothing, svg } from "lit";

/*
 * The node-and-arrow drawing that state-machine is built on: geometry for arrows between
 * boxes, columns ranked from where a graph starts, the Diagram / Table switch, and the scrolling stage that keeps a
 * drawing at its own size. Pure geometry, plus a small stylesheet adopted once as "tc-diagram".
 *   · rankFrom – a column per node: its distance from the start nodes (breadth first); nodes nothing reaches go last
 *   · onBox – where a line from a box's centre toward a point leaves the box
 *   · arc – a quadratic curve between two points, bowed sideways by `bend` px, with its midpoint for a label
 *   · loopAbove – a self-loop over the top of a box
 *   · arrowHead – a filled head at a line's end, pointing along the line
 *   · viewSwitch – two pressed-state buttons that swap the drawing for its text alternative
 *   · nearestBox – for arrow keys: the nearest shape in a direction, favouring ones in line
 *   · closeIcon – the × on a detail panel's Close button
 * The stylesheet also carries the shared chrome: the small action button (.tc-dg__btn), the detail panel
 * (.tc-dg__detail), its Close button and the visually hidden text (.tc-dg__sr).
 */

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };

/** Columns by distance from the start nodes; anything the start doesn't reach takes the column after the last */
export function rankFrom(ids: string[], edges: { from: string; to: string }[], starts: string[]) {
  const out = new Map<string, string[]>();
  for (const e of edges) out.set(e.from, [...(out.get(e.from) ?? []), e.to]);
  const column = new Map<string, number>();
  let frontier = starts.filter((s) => ids.includes(s));
  if (!frontier.length && ids.length) frontier = [ids[0]];
  frontier.forEach((s) => column.set(s, 0));
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier)
      for (const to of out.get(id) ?? [])
        if (!column.has(to) && ids.includes(to)) {
          column.set(to, column.get(id)! + 1);
          next.push(to);
        }
    frontier = next;
  }
  const reached = new Set(column.keys());
  const last = Math.max(-1, ...column.values());
  for (const id of ids) if (!column.has(id)) column.set(id, last + 1);
  return { column, reached };
}

/** Where a line from the box's centre toward `p` crosses its edge */
export function onBox(b: Box, p: Point): Point {
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const dx = p.x - cx;
  const dy = p.y - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const s = Math.min(dx ? b.width / 2 / Math.abs(dx) : Infinity, dy ? b.height / 2 / Math.abs(dy) : Infinity);
  return { x: cx + dx * s, y: cy + dy * s };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The control point of a curve from a to b bowed `bend` px to the left of the a → b direction */
export function bow(a: Point, b: Point, bend: number): Point {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  // Twice the bend: a quadratic's apex sits halfway to its control point
  return { x: mx + ((a.y - b.y) / d) * bend * 2, y: my + ((b.x - a.x) / d) * bend * 2 };
}

/** A quadratic curve a → b through control `c`; `mid` is its halfway point, `tail` the point its end comes from */
export function arc(a: Point, c: Point, b: Point) {
  return {
    path: `M${r1(a.x)} ${r1(a.y)} Q${r1(c.x)} ${r1(c.y)} ${r1(b.x)} ${r1(b.y)}`,
    mid: { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y },
    tail: c,
  };
}

/** A loop over the top of a box, leaving and arriving on its top edge */
export function loopAbove(b: Box, rise = 30) {
  const cx = b.x + b.width / 2;
  const top = b.y;
  const a = { x: cx - 14, y: top };
  const e = { x: cx + 14, y: top };
  return {
    path: `M${r1(a.x)} ${r1(a.y)} C${r1(a.x - 10)} ${r1(top - rise)} ${r1(e.x + 10)} ${r1(top - rise)} ${r1(e.x)} ${r1(e.y)}`,
    mid: { x: cx, y: top - rise * 0.78 },
    tail: { x: e.x + 10, y: top - rise },
  };
}

/** A filled arrowhead at `end`, pointing away from `from` */
export function arrowHead(end: Point, from: Point, size = 7) {
  const d = Math.hypot(end.x - from.x, end.y - from.y) || 1;
  const ux = (end.x - from.x) / d;
  const uy = (end.y - from.y) / d;
  const bx = end.x - ux * size;
  const by = end.y - uy * size;
  const w = size * 0.55;
  return `M${r1(end.x)} ${r1(end.y)} L${r1(bx - uy * w)} ${r1(by + ux * w)} L${r1(bx + uy * w)} ${r1(by - ux * w)} Z`;
}

/** The text-alternative switch: two buttons, one pressed */
export function viewSwitch<V extends string>(o: { label: string; view: V; views: [V, string][]; pick: (v: V) => void }) {
  return html`<div class="tc-dg__switch" role="group" aria-label=${o.label}>
    ${o.views.map(
      ([v, words]) => html`<button type="button" class="tc-dg__switch-btn" aria-pressed=${o.view === v ? "true" : "false"} @click=${() => o.pick(v)}>${words}</button>`,
    )}
  </div>`;
}

/** The index of the nearest box from boxes[i] in the direction of an arrow key; i when there's none that way */
export function nearestBox(boxes: (Box | undefined)[], i: number, key: string) {
  const from = boxes[i];
  if (!from) return i;
  let best = i;
  let score = Infinity;
  boxes.forEach((b, j) => {
    if (!b || j === i) return;
    const dx = b.x + b.width / 2 - (from.x + from.width / 2);
    const dy = b.y + b.height / 2 - (from.y + from.height / 2);
    const along = key === "ArrowRight" ? dx : key === "ArrowLeft" ? -dx : key === "ArrowDown" ? dy : -dy;
    const across = key === "ArrowRight" || key === "ArrowLeft" ? Math.abs(dy) : Math.abs(dx);
    if (along < 1 || along + across * 2 >= score) return;
    score = along + across * 2;
    best = j;
  });
  return best;
}

/** x: Lucide (ISC, lucide.dev) */
export const closeIcon = () =>
  html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>`;

/** The arrow and label paint for one edge; `cls` adds the edge's own classes */
export function edgeSvg(e: { path: string; head: string; label?: string; at?: Point; cls?: string }) {
  return svg`<g class=${`tc-dg__edge ${e.cls ?? ""}`}>
    <path class="tc-dg__line" d=${e.path}></path>
    <path class="tc-dg__head" d=${e.head}></path>
    ${e.label && e.at ? svg`<text class="tc-dg__label" x=${r1(e.at.x)} y=${r1(e.at.y)} text-anchor="middle" dominant-baseline="middle">${e.label}</text>` : nothing}
  </g>`;
}

export const diagramCss = /* css */ `
.tc-dg__switch { display: inline-flex; gap: var(--tc-seg-pad); padding: var(--tc-seg-pad); border-radius: var(--tc-seg-track-radius); background: var(--tc-seg-track-bg); }
.tc-dg__switch-btn { height: calc(var(--tc-control-h-sm) - 2 * var(--tc-seg-pad)); margin: 0; padding: 0 var(--tc-space-2-5); border: 0; border-radius: calc(var(--tc-seg-track-radius) - var(--tc-seg-pad)); background: none; color: var(--tc-text-secondary); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); white-space: nowrap; cursor: pointer; }
.tc-dg__switch-btn[aria-pressed="true"] { background: var(--tc-seg-thumb-bg); box-shadow: var(--tc-seg-thumb-shadow); color: var(--tc-text-primary); }
.tc-dg__switch-btn:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.tc-dg__stage { overflow: auto; scrollbar-width: thin; }
.tc-dg__canvas { position: relative; margin: 0 auto; }
.tc-dg__svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
.tc-dg__line { fill: none; stroke: var(--tc-border-strong); stroke-width: 1.5; }
.tc-dg__head { fill: var(--tc-border-strong); }
.tc-dg__label { font-family: var(--tc-font-sans); font-size: var(--tc-font-size-2xs); font-weight: var(--tc-font-weight-medium); fill: var(--tc-text-secondary); paint-order: stroke; stroke: var(--tc-surface-raised); stroke-width: 4px; stroke-linejoin: round; }
.tc-dg__table-wrap { overflow-x: auto; }
.tc-dg__table { width: 100%; border-collapse: collapse; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
.tc-dg__table th { padding: var(--tc-space-1-5) var(--tc-space-3); border-bottom: calc(2 * var(--tc-hairline)) solid var(--tc-divider); color: var(--tc-text-secondary); font-weight: var(--tc-font-weight-strong); text-align: left; white-space: nowrap; }
.tc-dg__table td { padding: var(--tc-space-1-5) var(--tc-space-3); border-bottom: var(--tc-hairline) solid var(--tc-divider); color: var(--tc-text-primary); vertical-align: top; }
.tc-dg__sr { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.tc-dg__btn { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); min-height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-space-2-5); border: 0; border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); white-space: nowrap; cursor: pointer; transition: box-shadow var(--tc-duration-fast) var(--tc-ease-standard); }
.tc-dg__btn:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.tc-dg__btn[aria-disabled="true"] { color: var(--tc-text-muted); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-subtle); background: none; cursor: not-allowed; }
.tc-dg__btn:focus-visible, .tc-dg__close:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.tc-dg__detail { display: grid; gap: var(--tc-space-2); margin: 0 var(--tc-space-3) var(--tc-space-3); padding: var(--tc-space-3) var(--tc-space-3-5); border-radius: var(--tc-radius-lg); background: var(--tc-fill-subtle); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.tc-dg__detail-head { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.tc-dg__detail-title { flex: 1; min-width: 0; margin: 0; font-size: var(--tc-font-size-md); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.tc-dg__close { display: grid; flex: none; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); margin: 0 calc(-1 * var(--tc-space-1-5)) 0 0; padding: 0; border: 0; border-radius: var(--tc-control-radius-sm); background: none; color: var(--tc-icon-muted); cursor: pointer; }
.tc-dg__close:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
@media (forced-colors: active) {
  .tc-dg__btn, .tc-dg__switch-btn { border: 1px solid ButtonText; }
  .tc-dg__switch-btn[aria-pressed="true"] { background: Highlight; color: HighlightText; }
  .tc-dg__line { stroke: CanvasText; }
  .tc-dg__head { fill: CanvasText; }
  .tc-dg__label { fill: CanvasText; stroke: Canvas; }
}
`;
