import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController } from "./internal/controllers";
import { duration } from "./internal/format";
import { layoutColumns, type PlacedEdge, type PlacedNode } from "./internal/layered-graph";
import { LINEAGE_MORE_H, lineageCss, lineageMoreRow, lineageStatus } from "./internal/lineage";

/*
 * <tc-lineage-graph> – where an output came from. The run, its turns, the queries and tools they called, the source
 * chunks that came back, the claims made from them and the artifacts that carry those claims, laid out as columns
 * (left to right, cause to effect) with layoutColumns(). The column set is data: an app can drop, rename or add
 * columns.
 *   · point at or focus a node and its whole lineage lights up – everything it came from and everything it feeds
 *   · a weak link (the context was truncated, so the source may not have reached the model in full) is dashed
 *   · click a node, or press Enter on it, and its record opens below the graph: what it is, its fields, what it
 *     came from and what it feeds – each a link to that node
 *   · two views: the graph, and the event chain – the same nodes as a list in the order they happened
 *   · a node can carry a short `status` pill, and a column a "+N more" footer (`more`, fires tc-action) – enough for a
 *     traceability spine: questions → gaps → work → papers → citing work as columns, picking one lights its path
 *
 *   <tc-lineage-graph .nodes=${nodes} .edges=${[{ from: "q1", to: "c3", weak: true }]}></tc-lineage-graph>
 *
 * The graph is an ARIA grid: one row of column headers, then a row per layout row; arrow keys move up and down a
 * column, and left and right along the links. The event chain is a listbox. `selected` (the open record) and `view`
 * are values with cancelable `tc-selected-change` and `tc-view-change` events.
 */

export type LineageTone = "neutral" | "blue" | "teal" | "green" | "violet" | "amber" | "pink" | "rose";
export type LineageView = "graph" | "chain";

export type LineageColumn = {
  id: string;
  /** The column's heading, e.g. "Source chunks" */
  label: string;
  /** The colour of its nodes' marks */
  tone?: LineageTone;
  /** Items in the column that aren't shown, as a "+N more" footer under it that fires tc-action */
  more?: number;
};

/** A line of a node's record, e.g. { label: "Score", value: "0.82" } */
export type LineageField = { label: string; value: string };

export type LineageNode = {
  id: string;
  /** The id of the column it sits in */
  column: string;
  /** What it is, in a few words – e.g. "search: renewal terms 2024" */
  label: string;
  /** One quieter line under the label – e.g. "policy-handbook.pdf · p. 14" */
  detail?: string;
  /** When it happened, in ms from the start of the run – orders the event chain and shows there */
  at?: number;
  /** A passage shown in the record – the chunk's text, the claim as written */
  text?: string;
  /** Key–value lines shown in the record */
  fields?: LineageField[];
  /** Overrides the column's tone for this node – e.g. a claim coloured by where it came from */
  tone?: LineageTone;
  /** A short status pill beside the label – "Open", "Blocked", "Critical" */
  status?: string;
  /** The status pill's tone – neutral by default */
  statusTone?: LineageTone;
};

export type LineageEdge = {
  /** Where it came from … */
  from: string;
  /** … and what it fed */
  to: string;
  /** A weak link – the context was truncated, so the source may not have reached the model in full. Drawn dashed */
  weak?: boolean;
  /** Why it's weak, e.g. "3 of 8 chunks fit the context" – shown in the record */
  note?: string;
};

/** Details of the events */
export type LineageSelectedChange = { selected: string | null; node?: LineageNode; path: string[] };
/** Detail of tc-action: a column's "+N more" was pressed */
export type LineageAction = { action: "more"; column: string };
export type LineageViewChange = { view: LineageView };

/** The columns of an AI output's lineage, cause to effect */
export const LINEAGE_COLUMNS: LineageColumn[] = [
  { id: "run", label: "Run", tone: "neutral" },
  { id: "turn", label: "Turns", tone: "blue" },
  { id: "query", label: "Queries & tools", tone: "amber" },
  { id: "chunk", label: "Source chunks", tone: "teal" },
  { id: "claim", label: "Claims", tone: "violet" },
  { id: "artifact", label: "Artifacts", tone: "rose" },
];

const VIEWS: Record<LineageView, string> = { graph: "Graph", chain: "Event chain" };

/** Node and column geometry, in px – narrower nodes and gaps in a narrow container */
const NODE_H = 50;
const ROW_GAP = 12;
const HEAD_H = 30;
const WIDE = { node: 156, gap: 44 };
const COMPACT = { node: 128, gap: 30 };
/** Below this width the graph uses the compact geometry */
const COMPACT_BELOW = 600;

/** Everything a node came from (nearest first) or feeds, following the links */
function walk(start: string, next: Map<string, string[]>) {
  const out = new Set<string>();
  const queue = [start];
  while (queue.length)
    for (const id of next.get(queue.shift()!) ?? []) {
      if (out.has(id)) continue;
      out.add(id);
      queue.push(id);
    }
  return out;
}

const names = (list: string[]) => (list.length <= 3 ? list.join(", ") : `${list.slice(0, 3).join(", ")} and ${list.length - 3} more`);

/* ---------- Icons ---------- */

/** Three columns of nodes, linked – the title mark (drawn for Trenchcoat) */
/* The header's mark: a source branching into what it feeds */
const lineageMark = svg`<circle cx="5" cy="12" r="2"></circle><circle cx="19" cy="6" r="2"></circle><circle cx="19" cy="18" r="2"></circle><path d="M7 12h2c3 0 3-6 6.5-6H17"></path><path d="M9 12c3 0 3 6 6.5 6H17"></path>`;
/* x, arrow-left, arrow-right: Lucide (ISC, lucide.dev) */
const closeIcon = html`<svg class="ui-lng__glyph" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`}</svg>`;
const fromIcon = html`<svg class="ui-lng__glyph" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path>`}</svg>`;
const toIcon = html`<svg class="ui-lng__glyph" viewBox="0 0 24 24" aria-hidden="true">${svg`<path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path>`}</svg>`;

let instances = 0;

/**
 * Where an output came from: run, turns, queries and tools, source chunks, claims and artifacts in columns, every
 * node's record a click away.
 * @tag tc-lineage-graph
 * @fires tc-selected-change - A node's record was opened or closed ({ selected, node }: LineageSelectedChange; selected is null when closed); cancelable
 * @fires tc-view-change - The Graph or Event chain tab was picked ({ view }: LineageViewChange); cancelable
 * @fires tc-action - A column's "+N more" was pressed ({ action: "more", column }: LineageAction)
 */
export class TcLineageGraph extends TcElement {
  static override ui = "lng";

  /** The heading in the bar, and the graph's name */
  @property() accessor heading = "Lineage";
  /** The columns, cause to effect – a node sits in the column its `column` names; columns without nodes don't show */
  @property({ attribute: false }) accessor columns: LineageColumn[] = LINEAGE_COLUMNS;
  /** Everything in the lineage: the run, turns, queries and tools, source chunks, claims, artifacts */
  @property({ attribute: false }) accessor nodes: LineageNode[] = [];
  /** The links, from what came first to what it fed */
  @property({ attribute: false }) accessor edges: LineageEdge[] = [];
  /** The node whose record is open (null = none). Changed by the user unless a tc-selected-change listener calls
   *  preventDefault() */
  @property() accessor selected: string | null = null;
  /** "graph" or "chain" (the event chain). Changed by the user unless a tc-view-change listener calls
   *  preventDefault() */
  @property({ reflect: true }) accessor view: LineageView = "graph";
  /** What a weak link means – in the legend, and in a node's links when the link has no note of its own */
  @property({ attribute: "weak-label" }) accessor weakLabel = "Truncated context";
  /** Shown when there are no nodes */
  @property({ attribute: "empty-text" }) accessor emptyText = "No lineage recorded yet";

  /** @internal The node the keyboard is on */
  @state() accessor cursor: string | null = null;
  /** @internal The node under the pointer */
  @state() accessor hover: string | null = null;
  /** @internal Focus is inside the graph or the chain */
  @state() accessor focused = false;
  /** @internal The container is narrow: smaller nodes and gaps */
  @state() accessor compact = false;

  private readonly uid = `tc-lng${++instances}`;
  private layout: { nodes: Map<string, PlacedNode>; edges: PlacedEdge[]; width: number; height: number; columns: { col: LineageColumn; x: number; count: number; bottom: number }[] } = {
    nodes: new Map(),
    edges: [],
    width: 0,
    height: 0,
    columns: [],
  };
  private into = new Map<string, string[]>();
  private outOf = new Map<string, string[]>();
  private byId = new Map<string, LineageNode>();
  private focusNode: string | null = null;
  private ro?: ResizeObserver;

  constructor() {
    super();
    // A record or node that goes away hands focus to the node the keyboard was on, else the first one
    new FocusRescueController(this, () => this.querySelector<HTMLElement>('[data-lng-node][tabindex="0"]') ?? this.querySelector<HTMLElement>(".ui-lng__tab[aria-selected='true']"));
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "region");
    if (typeof ResizeObserver === "undefined") return;
    this.ro = new ResizeObserver(([entry]) => {
      const compact = entry.contentRect.width > 0 && entry.contentRect.width < COMPACT_BELOW;
      if (compact !== this.compact) this.compact = compact;
    });
    this.ro.observe(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.ro?.disconnect();
    this.ro = undefined;
  }

  /* ---------- Derived state ---------- */

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("nodes") || changed.has("edges") || changed.has("columns") || changed.has("compact")) this.relayout();
    if (this.selected !== null && !this.byId.has(this.selected)) this.selected = null;
    if (this.cursor !== null && !this.byId.has(this.cursor)) this.cursor = null;
    if (this.hover !== null && !this.byId.has(this.hover)) this.hover = null;
  }

  private relayout() {
    const colIndex = new Map(this.columns.map((c, i) => [c.id, i]));
    const nodes = this.nodes.filter((n) => colIndex.has(n.column));
    this.byId = new Map(nodes.map((n) => [n.id, n]));
    const edges = this.edges.filter((e) => this.byId.has(e.from) && this.byId.has(e.to) && e.from !== e.to);
    this.into = new Map();
    this.outOf = new Map();
    for (const e of edges) {
      this.into.set(e.to, [...(this.into.get(e.to) ?? []), e.from]);
      this.outOf.set(e.from, [...(this.outOf.get(e.from) ?? []), e.to]);
    }
    const placed = layoutColumns(
      nodes.map((n) => ({ id: n.id, column: colIndex.get(n.column)! })),
      edges,
      { nodeWidth: this.geometry.node, nodeHeight: NODE_H, columnGap: this.geometry.gap, rowGap: ROW_GAP },
    );
    const at = new Map(placed.nodes.map((p) => [p.id, p]));
    const columns = [...new Set(placed.nodes.map((p) => p.column))]
      .sort((a, b) => a - b)
      .map((c) => {
        const inCol = placed.nodes.filter((p) => p.column === c);
        return { col: this.columns[c], x: inCol[0].x, count: inCol.length, bottom: Math.max(...inCol.map((p) => p.y + p.height)) };
      });
    this.layout = { nodes: at, edges: placed.edges, width: placed.width, height: placed.height, columns };
  }

  /** @internal */
  private get geometry() {
    return this.compact ? COMPACT : WIDE;
  }

  /** @internal The nodes in a column, top to bottom */
  private inColumn(column: number) {
    return [...this.layout.nodes.values()].filter((p) => p.column === column).sort((a, b) => a.row - b.row);
  }

  /** @internal The nodes in the order they happened: by time, then column, then row */
  private get chain() {
    return [...this.byId.values()].sort((a, b) => {
      const pa = this.layout.nodes.get(a.id)!;
      const pb = this.layout.nodes.get(b.id)!;
      return (a.at ?? Infinity) - (b.at ?? Infinity) || pa.column - pb.column || pa.row - pb.row;
    });
  }

  /** @internal The tone of a node: its own, else its column's */
  private toneOf(n: LineageNode): LineageTone {
    return n.tone ?? this.columns.find((c) => c.id === n.column)?.tone ?? "neutral";
  }

  /** @internal */
  private columnLabel(n: LineageNode) {
    return this.columns.find((c) => c.id === n.column)?.label ?? n.column;
  }

  /** @internal The link between two nodes */
  private edge(from: string, to: string) {
    return this.edges.find((e) => e.from === from && e.to === to);
  }

  /** @internal What lights up: the node pointed at, else the one the keyboard is on, else the open one */
  private get active() {
    return this.hover ?? (this.focused ? this.cursor : null) ?? this.selected;
  }

  /* ---------- Actions ---------- */

  private select(id: string | null) {
    if (id === this.selected) return;
    const node = id === null ? undefined : this.byId.get(id);
    if (id !== null && !node) return;
    const path = id === null ? [] : [id, ...walk(id, this.into), ...walk(id, this.outOf)];
    if (!this.emit<LineageSelectedChange>("tc-selected-change", { selected: id, node, path }, { cancelable: true })) return;
    this.selected = id;
  }

  private pickView(view: LineageView, focus = false) {
    if (view !== this.view && this.emit<LineageViewChange>("tc-view-change", { view }, { cancelable: true })) this.view = view;
    if (focus) this.updateComplete.then(() => this.querySelector<HTMLElement>(`#${this.uid}-tab-${this.view}`)?.focus());
  }

  private moveTo(id: string | undefined) {
    if (!id) return;
    this.cursor = id;
    this.focusNode = id;
  }

  /** The node in the next or previous column along the links – the linked one nearest in height, else the nearest */
  private across(id: string, dir: 1 | -1) {
    const here = this.layout.nodes.get(id)!;
    const linked = (dir > 0 ? this.outOf : this.into).get(id) ?? [];
    const placedCols = [...new Set([...this.layout.nodes.values()].map((p) => p.column))].sort((a, b) => a - b);
    const nearest = (list: PlacedNode[]) => list.sort((a, b) => Math.abs(a.y - here.y) - Math.abs(b.y - here.y))[0]?.id;
    const linkedPlaced = linked.map((l) => this.layout.nodes.get(l)!).filter((p) => (dir > 0 ? p.column > here.column : p.column < here.column));
    if (linkedPlaced.length) {
      const closest = dir > 0 ? Math.min(...linkedPlaced.map((p) => p.column)) : Math.max(...linkedPlaced.map((p) => p.column));
      return nearest(linkedPlaced.filter((p) => p.column === closest));
    }
    const ci = placedCols.indexOf(here.column) + dir;
    return ci >= 0 && ci < placedCols.length ? nearest(this.inColumn(placedCols[ci])) : undefined;
  }

  /* ---------- Keyboard ---------- */

  private onGridKey = (e: KeyboardEvent) => {
    const cell = (e.target as Element).closest<HTMLElement>("[data-lng-node]");
    if (!cell || e.altKey || e.metaKey) return;
    const id = cell.dataset.id!;
    const here = this.layout.nodes.get(id);
    if (!here) return;
    const col = this.inColumn(here.column);
    const at = col.findIndex((p) => p.id === id);
    const placedCols = [...new Set([...this.layout.nodes.values()].map((p) => p.column))].sort((a, b) => a - b);
    let to: string | undefined;
    if (e.key === "ArrowDown") to = col[at + 1]?.id;
    else if (e.key === "ArrowUp") to = col[at - 1]?.id;
    else if (e.key === "ArrowRight") to = this.across(id, 1);
    else if (e.key === "ArrowLeft") to = this.across(id, -1);
    else if (e.key === "Home") to = e.ctrlKey ? this.inColumn(placedCols[0])[0]?.id : col[0]?.id;
    else if (e.key === "End") to = e.ctrlKey ? this.inColumn(placedCols[placedCols.length - 1]).at(-1)?.id : col.at(-1)?.id;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.select(this.selected === id ? null : id);
      return;
    } else if (e.key === "Escape" && this.selected !== null) {
      e.preventDefault();
      this.select(null);
      return;
    } else return;
    e.preventDefault();
    this.moveTo(to ?? id);
  };

  private onChainKey = (e: KeyboardEvent) => {
    const row = (e.target as Element).closest<HTMLElement>("[data-lng-node]");
    if (!row || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = this.chain;
    const i = list.findIndex((n) => n.id === row.dataset.id);
    let to: LineageNode | undefined;
    if (e.key === "ArrowDown") to = list[i + 1];
    else if (e.key === "ArrowUp") to = list[i - 1];
    else if (e.key === "Home") to = list[0];
    else if (e.key === "End") to = list.at(-1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.select(this.selected === list[i].id ? null : list[i].id);
      return;
    } else if (e.key === "Escape" && this.selected !== null) {
      e.preventDefault();
      this.select(null);
      return;
    } else return;
    e.preventDefault();
    this.moveTo(to?.id ?? list[i].id);
  };

  private onTabKey = (e: KeyboardEvent) => {
    const views: LineageView[] = ["graph", "chain"];
    const at = views.indexOf(this.view);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") next = (at + 1) % 2;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 1;
    if (next < 0) return;
    e.preventDefault();
    this.pickView(views[next], true);
  };

  private onRecordKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || this.selected === null) return;
    e.preventDefault();
    const id = this.selected;
    this.select(null);
    if (this.selected === null) this.moveTo(id);
  };

  /** A link in the record: go to that node – its record opens and the keyboard lands on it */
  private follow(id: string) {
    this.select(id);
    this.moveTo(id);
  }

  /* ---------- Update ---------- */

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    if (!this.hasAttribute("aria-label") && !this.hasAttribute("aria-labelledby")) this.setAttribute("aria-labelledby", `${this.uid}-title`);
    if (this.focusNode) {
      const el = this.querySelector<HTMLElement>(`[data-lng-node][data-id="${CSS.escape(this.focusNode)}"]`);
      this.focusNode = null;
      if (el) {
        el.focus();
        el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
    }
    // A record opened from outside (or from a link): the graph scrolls sideways to its node
    if ((changed.has("selected") || changed.has("view")) && this.selected) this.reveal(this.selected);
  }

  /** Scrolls the graph sideways, not the page, until a node is in view */
  private reveal(id: string) {
    const sc = this.querySelector<HTMLElement>(".ui-lng__scroll");
    const el = sc?.querySelector<HTMLElement>(`[data-lng-node][data-id="${CSS.escape(id)}"]`);
    if (!sc || !el) return;
    const box = sc.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.left >= box.left && r.right <= box.right) return;
    sc.scrollLeft += r.left - box.left - (box.width - r.width) / 2;
  }

  /* ---------- Render ---------- */

  /** What screen readers hear for a node: what it is, where it sits, what it came from and feeds */
  private spoken(n: LineageNode) {
    const from = (this.into.get(n.id) ?? []).map((f) => `${this.byId.get(f)!.label}${this.edge(f, n.id)?.weak ? ` (weak link: ${this.edge(f, n.id)?.note ?? this.weakLabel})` : ""}`);
    const feeds = (this.outOf.get(n.id) ?? []).map((t) => this.byId.get(t)!.label);
    return `${this.columnLabel(n)}${n.status ? `, ${n.status}` : ""}${n.detail ? `, ${n.detail}` : ""}.${from.length ? ` From ${names(from)}.` : ""}${feeds.length ? ` Feeds ${names(feeds)}.` : ""}`;
  }

  private renderGraph(tabbable: string | undefined, lit: { up: Set<string>; down: Set<string>; id: string } | null) {
    const L = this.layout;
    const rows = Math.max(0, ...[...L.nodes.values()].map((p) => p.row + 1));
    const nodes = [...L.nodes.values()];
    const inLineage = (id: string) => !lit || id === lit.id || lit.up.has(id) || lit.down.has(id);
    const more = L.columns.flatMap(({ col, x, bottom }, i) => (col.more ? [{ column: col.id, label: col.label, more: col.more, x, top: bottom + ROW_GAP + HEAD_H, colIndex: i + 1 }] : []));
    const edgeLit = (e: PlacedEdge) => !!lit && (((e.from === lit.id || lit.up.has(e.from)) && (e.to === lit.id || lit.up.has(e.to))) || ((e.from === lit.id || lit.down.has(e.from)) && (e.to === lit.id || lit.down.has(e.to))));
    return html`<div class="ui-lng__scroll">
      <div
        class="ui-lng__canvas"
        role="grid"
        aria-labelledby=${`${this.uid}-title`}
        aria-rowcount=${rows + 1 + (more.length ? 1 : 0)}
        aria-colcount=${L.columns.length}
        style=${styleMap({ width: `${L.width}px`, height: `${L.height + HEAD_H + (more.length ? LINEAGE_MORE_H : 0)}px` })}
        @keydown=${this.onGridKey}
      >
        <div class="ui-lng__heads" role="row" aria-rowindex="1">
          ${L.columns.map(
            ({ col, x, count }, i) => html`<div class="ui-lng__head" role="columnheader" aria-colindex=${i + 1} style=${styleMap({ left: `${x}px`, width: `${this.geometry.node}px` })}>
              <span class="ui-lng__head-label">${col.label}</span><span class="ui-lng__head-count" aria-hidden="true">${count + (col.more ?? 0)}</span>
            </div>`,
          )}
        </div>
        <svg class="ui-lng__edges" width=${L.width} height=${L.height} style=${styleMap({ top: `${HEAD_H}px` })} aria-hidden="true">
          ${repeat(
            L.edges,
            (e) => `${e.from}>${e.to}`,
            (e) => svg`<path class="ui-lng__edge" d=${e.path} ?data-weak=${e.weak} ?data-lit=${edgeLit(e)} ?data-dim=${!!lit && !edgeLit(e)}></path>`,
          )}
        </svg>
        ${Array.from({ length: rows }, (_, r) => {
          const cells = nodes.filter((p) => p.row === r).sort((a, b) => a.column - b.column);
          return html`<div class="ui-lng__row" role="row" aria-rowindex=${r + 2}>
            ${repeat(
              cells,
              (p) => p.id,
              (p) => {
                const n = this.byId.get(p.id)!;
                const ci = L.columns.findIndex((c) => c.col.id === n.column);
                const open = this.selected === n.id;
                return html`<div
                  class="ui-lng__node"
                  role="gridcell"
                  data-lng-node=""
                  data-id=${n.id}
                  data-tone=${this.toneOf(n)}
                  ?data-status=${!!n.status}
                  aria-colindex=${ci + 1}
                  aria-selected=${open ? "true" : "false"}
                  tabindex=${n.id === tabbable ? "0" : "-1"}
                  title=${n.detail ? `${n.label}\n${n.detail}` : n.label}
                  ?data-dim=${!inLineage(n.id)}
                  ?data-lit=${!!lit && lit.id === n.id}
                  style=${styleMap({ left: `${p.x}px`, top: `${p.y + HEAD_H}px`, width: `${p.width}px`, height: `${p.height}px` })}
                  @click=${() => {
                    this.cursor = n.id;
                    this.select(open ? null : n.id);
                  }}
                  @focus=${() => (this.cursor = n.id)}
                  @pointerenter=${(e: PointerEvent) => e.pointerType === "mouse" && (this.hover = n.id)}
                  @pointerleave=${() => this.hover === n.id && (this.hover = null)}
                >
                  <span class="ui-lng__dot" aria-hidden="true"></span>
                  <span class="ui-lng__label">${n.label}</span>
                  ${lineageStatus("lng", n.status, n.statusTone)}
                  ${n.detail ? html`<span class="ui-lng__detail" aria-hidden="true">${n.detail}</span>` : nothing}
                  <span class="ui-lng__sr">, ${this.spoken(n)}</span>
                </div>`;
              },
            )}
          </div>`;
        })}
        ${lineageMoreRow("lng", more, rows + 2, (column) => this.emit<LineageAction>("tc-action", { action: "more", column }))}
      </div>
    </div>`;
  }

  private renderChain(tabbable: string | undefined, lit: { up: Set<string>; down: Set<string>; id: string } | null) {
    const list = this.chain;
    return html`<ol class="ui-lng__chain" role="listbox" aria-labelledby=${`${this.uid}-title`} @keydown=${this.onChainKey}>
      ${repeat(
        list,
        (n) => n.id,
        (n, i) => {
          const from = this.into.get(n.id) ?? [];
          const weak = from.filter((f) => this.edge(f, n.id)?.weak);
          const open = this.selected === n.id;
          return html`<li
            class="ui-lng__event"
            role="option"
            data-lng-node=""
            data-id=${n.id}
            data-tone=${this.toneOf(n)}
            aria-selected=${open ? "true" : "false"}
            tabindex=${n.id === tabbable ? "0" : "-1"}
            ?data-lit=${!!lit && (n.id === lit.id || lit.up.has(n.id) || lit.down.has(n.id))}
            @click=${() => {
              this.cursor = n.id;
              this.select(open ? null : n.id);
            }}
            @focus=${() => (this.cursor = n.id)}
            @pointerenter=${(e: PointerEvent) => e.pointerType === "mouse" && (this.hover = n.id)}
            @pointerleave=${() => this.hover === n.id && (this.hover = null)}
          >
            <span class="ui-lng__time" aria-hidden="true">${n.at === undefined ? "" : n.at ? `+${duration(n.at)}` : "0s"}</span>
            <span class="ui-lng__marker" aria-hidden="true"><span class="ui-lng__dot"></span>${i < list.length - 1 ? html`<span class="ui-lng__rail"></span>` : nothing}</span>
            <span class="ui-lng__event-main">
              <span class="ui-lng__kind" aria-hidden="true">${this.columnLabel(n)}</span>
              <span class="ui-lng__label">${n.label}</span>
              ${lineageStatus("lng", n.status, n.statusTone)}
              ${n.detail ? html`<span class="ui-lng__detail" aria-hidden="true">${n.detail}</span>` : nothing}
              ${from.length
                ? html`<span class="ui-lng__from" aria-hidden="true">${fromIcon}${names(from.map((f) => this.byId.get(f)!.label))}${weak.length
                    ? html`<span class="ui-lng__weak">${this.weakLabel}</span>`
                    : nothing}</span>`
                : nothing}
              <span class="ui-lng__sr">, ${n.at !== undefined ? `at ${n.at ? duration(n.at) : "the start"}, ` : ""}${this.spoken(n)}</span>
            </span>
          </li>`;
        },
      )}
    </ol>`;
  }

  private renderLinks(n: LineageNode, dir: "from" | "to") {
    const ids = (dir === "from" ? this.into : this.outOf).get(n.id) ?? [];
    if (!ids.length) return nothing;
    const titleId = `${this.uid}-${dir}`;
    return html`<div class="ui-lng__links">
      <h5 class="ui-lng__caption" id=${titleId}>${dir === "from" ? "Came from" : "Feeds"}</h5>
      <ul aria-labelledby=${titleId}>
        ${repeat(
          ids,
          (id) => id,
          (id) => {
            const other = this.byId.get(id)!;
            const e = dir === "from" ? this.edge(id, n.id) : this.edge(n.id, id);
            return html`<li>
              <button type="button" class="ui-lng__link" data-tone=${this.toneOf(other)} ?data-weak=${!!e?.weak} @click=${() => this.follow(id)}>
                ${dir === "from" ? fromIcon : toIcon}
                <span class="ui-lng__link-text"><span class="ui-lng__link-label">${other.label}</span><span class="ui-lng__link-kind">${this.columnLabel(other)}</span></span>
                ${e?.weak ? html`<span class="ui-lng__weak"><span class="ui-lng__sr">, weak link: </span>${e.note ?? this.weakLabel}</span>` : nothing}
              </button>
            </li>`;
          },
        )}
      </ul>
    </div>`;
  }

  private renderRecord() {
    const n = this.selected === null ? undefined : this.byId.get(this.selected);
    if (!n) return nothing;
    const titleId = `${this.uid}-record`;
    return html`<section class="ui-lng__record" aria-labelledby=${titleId} @keydown=${this.onRecordKey}>
      <div class="ui-lng__record-head">
        <span class="ui-lng__pill" data-tone=${this.columns.find((c) => c.id === n.column)?.tone ?? "neutral"}>${this.columnLabel(n)}</span>
        ${n.status ? html`<span class="ui-lng__pill" data-tone=${n.statusTone ?? "neutral"}>${n.status}</span>` : nothing}
        ${n.at !== undefined ? html`<span class="ui-lng__record-at">${n.at ? `+${duration(n.at)}` : "Start of the run"}</span>` : nothing}
        <button type="button" class="ui-lng__close" aria-label="Close record" @click=${() => {
          const id = n.id;
          this.select(null);
          if (this.selected === null) this.moveTo(id);
        }}>${closeIcon}</button>
      </div>
      <h4 class="ui-lng__record-title" id=${titleId}>${n.label}</h4>
      ${n.detail ? html`<p class="ui-lng__record-detail">${n.detail}</p>` : nothing}
      ${n.text ? html`<blockquote class="ui-lng__quote">${n.text}</blockquote>` : nothing}
      ${n.fields?.length
        ? html`<dl class="ui-lng__fields">
            ${n.fields.map((f) => html`<div class="ui-lng__field"><dt>${f.label}</dt><dd>${f.value}</dd></div>`)}
          </dl>`
        : nothing}
      <div class="ui-lng__record-links">${this.renderLinks(n, "from")}${this.renderLinks(n, "to")}</div>
    </section>`;
  }

  protected override render() {
    const count = this.byId.size;
    const weak = this.layout.edges.filter((e) => e.weak).length;
    const view = this.view === "chain" ? "chain" : "graph";
    const activeId = this.active;
    const lit = activeId && this.byId.has(activeId) ? { id: activeId, up: walk(activeId, this.into), down: walk(activeId, this.outOf) } : null;
    // One node takes Tab: the one the keyboard was on, else the open one, else the first in the view
    const first = view === "chain" ? this.chain[0]?.id : [...this.layout.nodes.values()].sort((a, b) => a.column - b.column || a.row - b.row)[0]?.id;
    const tabbable = this.cursor ?? this.selected ?? first;
    const titleId = `${this.uid}-title`;
    // The header (.tc-head): on the tray above the card in Standard, the card's first row in Clean
    const head = cardHead({
      icon: lineageMark,
      title: this.heading,
      id: titleId,
      aside: html`<span class="ui-lng__sum">
          <span><b>${count}</b> ${count === 1 ? "step" : "steps"}</span>
          ${weak ? html`<span class="ui-lng__sum-weak"><b>${weak}</b> weak ${weak === 1 ? "link" : "links"}</span>` : nothing}
        </span>
        ${count
          ? html`<div class="ui-lng__tabs" role="tablist" aria-label="View" @keydown=${this.onTabKey}>
              ${(["graph", "chain"] as const).map(
                (v) => html`<button
                  type="button"
                  role="tab"
                  class="ui-lng__tab"
                  id=${`${this.uid}-tab-${v}`}
                  aria-selected=${v === view ? "true" : "false"}
                  aria-controls=${`${this.uid}-panel`}
                  tabindex=${v === view ? 0 : -1}
                  @click=${() => this.pickView(v)}
                >${VIEWS[v]}</button>`,
              )}
            </div>`
          : nothing}`,
    });
    const clean = this.resolvedLook === "clean";
    return html`
      ${clean ? nothing : head}
      <div class="ui-lng__card">
        ${clean ? head : nothing}
        ${count
          ? html`<div
                class="ui-lng__panel"
                role="tabpanel"
                id=${`${this.uid}-panel`}
                aria-labelledby=${`${this.uid}-tab-${view}`}
                @focusin=${() => (this.focused = true)}
                @focusout=${(e: FocusEvent) => {
                  if (!(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) this.focused = false;
                }}
              >
                ${view === "graph" ? this.renderGraph(tabbable, lit) : this.renderChain(tabbable, lit)}
              </div>
              ${view === "graph"
                ? html`<div class="ui-lng__legend" aria-hidden="true">
                    <span><svg viewBox="0 0 22 8">${svg`<path d="M1 4H21" class="ui-lng__legend-line"></path>`}</svg>Link</span>
                    <span><svg viewBox="0 0 22 8">${svg`<path d="M1 4H21" class="ui-lng__legend-line" data-weak=""></path>`}</svg>${this.weakLabel}</span>
                    <span><svg viewBox="0 0 22 8">${svg`<path d="M1 4H21" class="ui-lng__legend-line" data-lit=""></path>`}</svg>Lineage of the focused step</span>
                  </div>`
                : nothing}
              ${this.renderRecord()}`
          : html`<p class="ui-lng__empty">${this.emptyText}</p>`}
      </div>
    `;
  }

  static override css = lineageCss;
}

if (!customElements.get("tc-lineage-graph")) customElements.define("tc-lineage-graph", TcLineageGraph);

declare global {
  interface HTMLElementTagNameMap {
    "tc-lineage-graph": TcLineageGraph;
  }
}
