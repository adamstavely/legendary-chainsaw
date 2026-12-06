import { html, type ReactiveController, type ReactiveControllerHost } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import type { TraceSpan, TraceSpanKind, TraceSpanStatus } from "../trace-waterfall";

/*
 * tc-trace-waterfall's flame graph, kept out of the element module so it stays inside its size budget. The run as an
 * icicle: the root across the top, each span's children under it side by side in the order they started, each as wide
 * as its time (or cost, or tokens). Siblings with the same name and kind can be merged (`aggregate`). Hover or focus
 * says a span's name, total and self; click or Enter zooms into it, the breadcrumb (or Escape) zooms back out. The
 * markup keeps the element's `ui-tw` classes; traceFlameCss is appended to the element's own.
 */

export type TraceView = "waterfall" | "flame";
export type TraceMetric = "time" | "cost" | "tokens";

/** A box in the flame graph: one span, or with `aggregate` the siblings of one name and kind */
export type FlameNode = {
  id: string;
  name: string;
  kind: TraceSpanKind;
  status: TraceSpanStatus;
  spans: TraceSpan[];
  /** Its value with everything under it, and without */
  total: number;
  self: number;
  /** Where it sits across the whole run, 0–1 */
  x: number;
  w: number;
  depth: number;
  parent?: FlameNode;
  children: FlameNode[];
  critical: boolean;
};

const KIND_WORD: Record<TraceSpanKind, string> = { agent: "Agent run", subagent: "Sub-agent", llm: "LLM call", tool: "Tool call" };

/** The flame tree of a run: `value` is a span's total (its own and everything under it) for the metric */
export function flameTree(root: TraceSpan, value: (s: TraceSpan) => number, aggregate: boolean, critical: Set<string> | null): FlameNode {
  const build = (spans: TraceSpan[], id: string, depth: number, parent?: FlameNode): FlameNode => {
    const node: FlameNode = {
      id,
      name: spans[0].name,
      kind: spans[0].kind,
      status: spans.some((s) => s.status === "failed") ? "failed" : spans.some((s) => s.status === "running") ? "running" : "done",
      spans,
      total: spans.reduce((sum, s) => sum + Math.max(0, value(s)), 0),
      self: 0,
      x: 0,
      w: 0,
      depth,
      parent,
      children: [],
      critical: !!critical && spans.some((s) => critical.has(s.id)),
    };
    const kids = spans.flatMap((s) => s.children ?? []).sort((a, b) => a.start - b.start);
    const groups = new Map<string, TraceSpan[]>();
    for (const k of kids) {
      const key = aggregate ? `${k.kind}:${k.name}` : k.id;
      groups.set(key, [...(groups.get(key) ?? []), k]);
    }
    node.children = [...groups].map(([key, g]) => build(g, aggregate ? `${id}/${key}` : key, depth + 1, node));
    node.self = Math.max(0, node.total - node.children.reduce((sum, c) => sum + c.total, 0));
    return node;
  };
  // Children side by side from their parent's left edge; when parallel ones add up to more than the parent, they
  // shrink together to fit under it
  const place = (n: FlameNode, x: number, w: number) => {
    n.x = x;
    n.w = w;
    const sum = n.children.reduce((s, c) => s + c.total, 0);
    const unit = Math.max(n.total, sum) > 0 ? w / Math.max(n.total, sum) : 0;
    let at = x;
    for (const c of n.children) {
      place(c, at, c.total * unit);
      at += c.total * unit;
    }
  };
  const top = build([root], root.id, 0);
  place(top, 0, 1);
  return top;
}

const under = (n: FlameNode): FlameNode[] => [n, ...n.children.flatMap(under)];

/** The view switch: a small segmented radio group – arrows, Home and End move and pick */
export function viewSwitch(view: TraceView, pick: (v: TraceView, focus: boolean) => void) {
  const opts: [TraceView, string][] = [
    ["waterfall", "Waterfall"],
    ["flame", "Flame graph"],
  ];
  const key = (e: KeyboardEvent) => {
    const to = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: 0, ArrowUp: 0, Home: 0, End: 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(opts[to][0], true);
  };
  return html`<div class="ui-tw__views" role="radiogroup" aria-label="View" @keydown=${key}>
    ${opts.map(([v, label]) => html`<button type="button" class="ui-tw__view" role="radio" aria-checked=${v === view ? "true" : "false"} tabindex=${v === view ? 0 : -1} @click=${() => pick(v, false)}>${label}</button>`)}
  </div>`;
}

export type FlameInput = {
  root: TraceSpan;
  value: (s: TraceSpan) => number;
  aggregate: boolean;
  critical: Set<string> | null;
  /** The metric, and a value in it as words */
  metric: TraceMetric;
  format: (n: number) => string;
  label: string;
};

/** The flame graph's state – the span zoomed into, the one focused and the one under the pointer – and its drawing */
export class TraceFlame implements ReactiveController {
  zoom: string | undefined;
  private focus: string | undefined;
  private hover: string | undefined;
  private said = "";
  private tree?: FlameNode;

  constructor(private host: ReactiveControllerHost & HTMLElement) {
    host.addController(this);
  }
  hostConnected() {}

  private find(id: string | undefined) {
    return id && this.tree ? under(this.tree).find((n) => n.id === id) : undefined;
  }
  private node(id: string) {
    return this.host.querySelector<HTMLElement>(`.ui-tw__flame-node[data-id="${CSS.escape(id)}"]`);
  }
  private moveTo(n: FlameNode) {
    this.focus = n.id;
    this.host.requestUpdate();
    void this.host.updateComplete.then(() => this.node(n.id)?.focus());
  }
  /** Zooms into a span – it fills the width – or, with none, out to the whole run; focus goes to `focusId` or the span */
  zoomTo(n: FlameNode | undefined, focusId?: string) {
    const to = n && n.parent ? n : undefined;
    this.zoom = to?.id;
    this.said = to ? `Zoomed into ${to.name}` : "Zoomed out to the whole run";
    if (n || focusId) this.moveTo(this.find(focusId) ?? n ?? this.tree!);
    else this.host.requestUpdate();
  }

  private onKey = (e: KeyboardEvent) => {
    const z = this.find(this.zoom) ?? this.tree;
    const n = this.find(this.focus);
    if (!z || !n) return;
    const sibs = n === z ? [n] : (n.parent?.children ?? [n]);
    const i = sibs.indexOf(n);
    const to: FlameNode | undefined =
      e.key === "ArrowUp" ? (n === z ? undefined : n.parent)
      : e.key === "ArrowDown" ? n.children[0]
      : e.key === "ArrowLeft" ? sibs[i - 1]
      : e.key === "ArrowRight" ? sibs[i + 1]
      : e.key === "Home" ? z
      : undefined;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (n !== z) this.zoomTo(n);
      return;
    }
    if (e.key === "Escape") {
      if (!z.parent) return;
      e.preventDefault();
      this.zoomTo(z.parent.parent ? z.parent : undefined, z.id);
      return;
    }
    if (!to) return;
    e.preventDefault();
    this.moveTo(to);
  };

  private setHover(id: string | undefined) {
    if (id === this.hover) return;
    this.hover = id;
    this.host.requestUpdate();
  }

  private describe(n: FlameNode, z: FlameNode, o: FlameInput) {
    const share = z.total ? Math.round((n.total / z.total) * 100) : 0;
    const merged = n.spans.length > 1 ? `, ${n.spans.length} spans` : "";
    return `${n.name}, ${KIND_WORD[n.kind]}${merged}, ${o.format(n.total)} total, ${o.format(n.self)} self, ${share}% of ${z.parent ? z.name : "the run"}${n.status === "failed" ? ", failed" : n.status === "running" ? ", running" : ""}${n.critical ? ", on the critical path" : ""}`;
  }

  render(o: FlameInput) {
    const tree = (this.tree = flameTree(o.root, o.value, o.aggregate, o.critical));
    let z = this.find(this.zoom) ?? tree;
    if (!this.find(this.zoom)) this.zoom = undefined;
    if (!z.w) z = tree;
    const nodes = under(z);
    if (!nodes.some((n) => n.id === this.focus)) this.focus = z.id;
    const shown = this.find(this.hover) ?? this.find(this.focus) ?? z;
    const depth = Math.max(...nodes.map((n) => n.depth)) - z.depth + 1;
    const path: FlameNode[] = [];
    for (let p: FlameNode | undefined = z; p; p = p.parent) path.unshift(p);
    const at = (t: EventTarget | null) => this.find((t as Element | null)?.closest<HTMLElement>("[data-id]")?.dataset.id);
    if (!tree.total)
      return html`<p class="ui-tw__flame-empty">${o.metric === "cost" ? "No costs recorded for this run." : o.metric === "tokens" ? "No tokens recorded for this run." : "Nothing has run yet."}</p>`;
    return html`<section class="ui-tw__flame" aria-label=${`${o.label}, flame graph`}>
      <span class="tc-sr-only" role="status">${this.said}</span>
      <nav class="ui-tw__crumbs" aria-label="Zoom">
        <ol>
          ${path.map((p, i) =>
            i === path.length - 1
              ? html`<li><span aria-current="location">${p.name}</span></li>`
              : html`<li><button type="button" class="ui-tw__crumb" @click=${() => this.zoomTo(p.parent ? p : undefined, z.id)}>${p.name}</button></li>`,
          )}
        </ol>
      </nav>
      <p class="ui-tw__flame-info" aria-hidden="true">
        <span class="ui-tw__title">${shown.name}</span><span>${KIND_WORD[shown.kind]}${shown.spans.length > 1 ? ` × ${shown.spans.length}` : ""}</span><span>Total <b>${o.format(shown.total)}</b></span><span
          >Self <b>${o.format(shown.self)}</b></span
        >
      </p>
      <div
        class="ui-tw__flame-graph"
        role="tree"
        aria-label=${`${o.label}: ${o.metric} by span`}
        style=${styleMap({ "--depth": String(depth) })}
        @keydown=${this.onKey}
        @click=${(e: Event) => {
          const n = at(e.target);
          if (n && n !== z) this.zoomTo(n);
        }}
        @pointerover=${(e: Event) => this.setHover(at(e.target)?.id)}
        @pointerleave=${() => this.setHover(undefined)}
        @focusin=${(e: Event) => {
          const id = at(e.target)?.id;
          if (!id || id === this.focus) return;
          this.focus = id;
          this.host.requestUpdate();
        }}
      >
        ${repeat(
          nodes,
          (n) => n.id,
          (n) => {
            const sibs = n === z ? [n] : n.parent!.children;
            const w = n.w / z.w;
            return html`<span
              class="ui-tw__flame-node"
              role="treeitem"
              data-id=${n.id}
              data-kind=${n.kind}
              data-status=${n.status}
              data-critical=${ifDefined(o.critical ? (n.critical ? "on" : "off") : undefined)}
              ?data-narrow=${w < 0.06}
              aria-level=${n.depth - z.depth + 1}
              aria-setsize=${sibs.length}
              aria-posinset=${sibs.indexOf(n) + 1}
              aria-expanded=${ifDefined(n.children.length ? "true" : undefined)}
              aria-label=${this.describe(n, z, o)}
              tabindex=${n.id === this.focus ? 0 : -1}
              style=${styleMap({ left: `${((n.x - z.x) / z.w) * 100}%`, width: `${w * 100}%`, "--level": String(n.depth - z.depth) })}
              ><span class="ui-tw__flame-name" aria-hidden="true">${n.name}</span></span
            >`;
          },
        )}
      </div>
    </section>`;
  }
}

export const traceFlameCss = /* css */ `
/* ----- The view switch, in the header ----- */
.ui-tw__head-aside { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--tc-space-2); }
.ui-tw__views { display: inline-flex; flex: none; padding: var(--tc-seg-pad); border-radius: var(--tc-seg-track-radius); background: var(--tc-seg-track-bg); }
.ui-tw__view { height: calc(var(--tc-control-h-sm) - 2 * var(--tc-seg-pad)); padding: 0 var(--tc-space-2-5); border-radius: calc(var(--tc-seg-track-radius) - var(--tc-seg-pad)); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-normal); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-tw__view:hover { color: var(--tc-text-primary); }
.ui-tw__view[aria-checked="true"] { background: var(--tc-seg-thumb-bg); box-shadow: var(--tc-seg-thumb-shadow); color: var(--tc-text-primary); }
/* ----- The flame graph: the root on top, children under their parent, as wide as their share ----- */
[data-ui="tw"] { --tc-trace-waterfall-flame-row: 24px; }
.ui-tw__flame { display: grid; gap: var(--tc-space-2); padding: var(--tc-space-3) var(--tc-space-4) var(--tc-space-4); }
.ui-tw__crumbs ol { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1); margin: 0; padding: 0; list-style: none; font-size: var(--tc-font-size-sm); }
.ui-tw__crumbs li { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-tw__crumbs li + li::before { content: "/"; color: var(--tc-text-muted); }
.ui-tw__crumbs [aria-current] { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-tw__crumb { color: var(--tc-accent-text); text-decoration: underline; text-underline-offset: var(--tc-space-0-5); }
.ui-tw__flame-info { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--tc-space-1) var(--tc-space-3); min-height: var(--tc-line-height-normal); margin: 0; color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; }
.ui-tw__flame-info b { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-tw__flame-graph { position: relative; height: calc(var(--depth) * var(--tc-trace-waterfall-flame-row)); }
.ui-tw__flame-node { position: absolute; top: calc(var(--level) * var(--tc-trace-waterfall-flame-row)); height: calc(var(--tc-trace-waterfall-flame-row) - var(--tc-space-0-5)); min-width: 2px; display: flex; align-items: center; overflow: hidden; padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-xs); background: var(--tc-trace-waterfall-span-bg); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-trace-waterfall-span-edge); color: var(--tc-trace-waterfall-span-ink); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); white-space: nowrap; cursor: zoom-in; transition: left var(--tc-duration-moderate) var(--tc-ease-move), width var(--tc-duration-moderate) var(--tc-ease-move); }
.ui-tw__flame-node:hover { box-shadow: inset 0 0 0 1px var(--tc-trace-waterfall-span-mark); }
.ui-tw__flame-node:focus-visible { z-index: 1; outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-tw__flame-node[aria-level="1"] { cursor: default; }
.ui-tw__flame-node[data-narrow] { padding: 0; }
.ui-tw__flame-node[data-narrow] .ui-tw__flame-name { display: none; }
.ui-tw__flame-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
[data-ui="tw"] .ui-tw__flame-node[data-critical="off"] { --tc-trace-waterfall-span-bg: var(--tc-fill-subtle); --tc-trace-waterfall-span-edge: var(--tc-border-subtle); --tc-trace-waterfall-span-ink: var(--tc-text-secondary); --tc-trace-waterfall-span-mark: var(--tc-border-strong); }
.ui-tw__flame-node[data-critical="on"] { box-shadow: inset 0 0 0 max(1px, var(--tc-hairline)) var(--tc-accent); }
.ui-tw__flame-empty { margin: 0; padding: var(--tc-space-6) var(--tc-space-4); color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); text-align: center; }
@media (forced-colors: active) {
  .ui-tw__flame-node { border: 1px solid CanvasText; }
  .ui-tw__flame-node[data-critical="on"] { outline: 2px solid Highlight; outline-offset: -2px; }
  .ui-tw__view[aria-checked="true"] { outline: 2px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) { .ui-tw__flame-node { transition: none; } }
`;
