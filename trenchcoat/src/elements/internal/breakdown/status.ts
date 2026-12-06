import type { Look } from "../look";

/* The small status icons a breakdown dimension can show per value (Breakdown Chart re-exports them) */

export type BreakdownStatusKind = "backlog" | "todo" | "progress" | "review" | "done" | "canceled";

/** @internal The shapes of the small status icons: [tag, attributes] – "done" fills its square with the icon's color */
export function breakdownStatusShapes(kind: BreakdownStatusKind, color: string): [string, Record<string, string>][] {
  switch (kind) {
    case "backlog":
      return [["path", { d: "M2.5 9.5 4 3.5h8l1.5 6M2.5 9.5v3h11v-3M2.5 9.5H6l.8 1.5h2.4l.8-1.5h3.5" }]];
    case "todo":
      return [["rect", { x: "3", y: "3", width: "10", height: "10", rx: "2.5" }]];
    case "progress":
      return [["circle", { cx: "8", cy: "8", r: "5.5" }], ["path", { d: "M8 5v3l2 1.5" }]];
    case "review":
      return [["path", { d: "M1.8 8S4 3.8 8 3.8 14.2 8 14.2 8 12 12.2 8 12.2 1.8 8 1.8 8Z" }], ["circle", { cx: "8", cy: "8", r: "1.8" }]];
    case "done":
      return [
        ["rect", { x: "2.5", y: "2.5", width: "11", height: "11", rx: "3", fill: color, stroke: "none" }],
        ["path", { d: "m5.5 8.2 1.8 1.8 3.3-3.6", stroke: "#fff", "stroke-width": "1.3" }],
      ];
    case "canceled":
      return [["circle", { cx: "8", cy: "8", r: "5.5" }], ["path", { d: "m4.2 11.8 7.6-7.6" }]];
  }
}

/** @internal The attributes of a status icon's <svg> */
export function breakdownStatusFrame(color: string): Record<string, string> {
  return { viewBox: "0 0 16 16", width: "16", height: "16", fill: "none", stroke: color, "stroke-width": "1.1", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" };
}

/** @internal Marks a status icon drawn without a look of its own: the chart redraws it */
export const STATUS_KIND_ATTR = "data-tc-status";

/** A small status icon element, for a dimension's `icons`. Without `look` the chart draws it */
export function breakdownStatusIcon({ kind, color = "currentColor", look }: { kind: BreakdownStatusKind; color?: string; look?: Look }): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const el = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries(breakdownStatusFrame(color))) el.setAttribute(k, v);
  if (!look) el.setAttribute(STATUS_KIND_ATTR, kind);
  for (const [tag, attrs] of breakdownStatusShapes(kind, color)) {
    const child = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) child.setAttribute(k, v);
    el.append(child);
  }
  return el;
}
