import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { threatModelCss } from "./internal/threat-model-css";

/*
 * <tc-threat-model> – a data-flow diagram of an AI feature with its trust boundaries, and the threats found in it.
 *   · elements (actors, processes, data stores, external services, models) sit inside dashed, named boundaries
 *   · flows are arrows between them, marked when they carry personal data or secrets, and when they cross a boundary
 *   · threats (STRIDE) are numbered badges on what they threaten, and a list beside the diagram – the list is the
 *     accessible primary view; pick a threat and its target lights up on the diagram
 *   · filter the list (and the badges) by status; Enter on a diagram element lists only that element's threats
 *
 *   <tc-threat-model .elements=${els} .boundaries=${zones} .flows=${flows} .threats=${threats}></tc-threat-model>
 *
 * `selected` (a threat id) and `statusFilter` are values with cancelable `tc-selected-change` and
 * `tc-status-filter-change` events. Narrow, the list comes first and the diagram scrolls sideways under it.
 */

export type ThreatElementKind = "actor" | "process" | "store" | "external" | "model";

export type ThreatElement = {
  id: string;
  kind: ThreatElementKind;
  /** What it is, in a few words – "Upload API" */
  label: string;
  /** One quieter line in its tooltip and record – "Node service on Fly" */
  detail?: string;
  /** The id of the trust boundary it sits inside */
  boundary?: string;
  /** Its column on the diagram's grid (from 0) – left out, elements are placed by boundary */
  x?: number;
  /** Its row on the diagram's grid (from 0) */
  y?: number;
};

/** A trust boundary: a named zone drawn as a dashed box round its elements */
export type ThreatBoundary = { id: string; label: string };

export type ThreatFlow = {
  id: string;
  from: string;
  to: string;
  /** What moves, in a few words – "PDF upload" */
  label?: string;
  /** What the flow carries: "personal" and "secret" are marked on the diagram; anything else is listed with it */
  data?: string[];
};

/** STRIDE: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege */
export type ThreatCategory = "S" | "T" | "R" | "I" | "D" | "E";
export type ThreatSeverity = "low" | "medium" | "high" | "critical";
export type ThreatStatus = "open" | "mitigated" | "accepted";
export type ThreatStatusFilter = "all" | ThreatStatus;

export type Threat = {
  id: string;
  /** The id of the element or flow it threatens */
  target: string;
  category: ThreatCategory;
  /** The threat, in a line – "Prompt injection in an uploaded PDF" */
  title: string;
  severity: ThreatSeverity;
  status: ThreatStatus;
  /** What's done about it, or why it's accepted */
  mitigation?: string;
};

export type ThreatSelectedChangeDetail = { selected: string | null; threat: Threat | null };
export type ThreatStatusFilterChangeDetail = { statusFilter: ThreatStatusFilter };

const CATEGORY: Record<ThreatCategory, string> = {
  S: "Spoofing",
  T: "Tampering",
  R: "Repudiation",
  I: "Information disclosure",
  D: "Denial of service",
  E: "Elevation of privilege",
};
const KIND: Record<ThreatElementKind, string> = { actor: "Actor", process: "Process", store: "Data store", external: "External service", model: "Model" };
const SEVERITY: Record<ThreatSeverity, string> = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };
const STATUS: Record<ThreatStatus, string> = { open: "Open", mitigated: "Mitigated", accepted: "Accepted" };
const FILTERS: ThreatStatusFilter[] = ["all", "open", "mitigated", "accepted"];

// The diagram's grid, in px
const COL_W = 204;
const ROW_H = 104;
const NODE_W = 148;
const NODE_H = 56;
const LEFT = 28;
const TOP = 52;

type Placed = ThreatElement & { left: number; top: number };
type Box = { id: string; label: string; x: number; y: number; w: number; h: number };
type Line = { flow: ThreatFlow; x1: number; y1: number; x2: number; y2: number; mx: number; my: number; cross: boolean };

const headIcon = svg`<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z"/><path d="M9.5 12.5 11 14l3.5-3.5"/>`;

let instances = 0;

/**
 * A data-flow diagram of an AI feature: elements inside trust boundaries, the flows between them and the STRIDE
 * threats found in them, as numbered badges and a list.
 *
 * @fires tc-selected-change – a threat was picked or cleared; detail ThreatSelectedChangeDetail `{ selected, threat }`; cancelable
 * @fires tc-status-filter-change – the status filter changed; detail ThreatStatusFilterChangeDetail `{ statusFilter }`; cancelable
 */
export class TcThreatModel extends TcElement {
  static override ui = "tmod";

  /** The card's title */
  @property() accessor heading = "Threat model";
  /** A quiet line under the title – what's modelled */
  @property() accessor description = "";
  /** The diagram's elements – actors, processes, data stores, external services and models */
  @property({ attribute: false }) accessor elements: ThreatElement[] = [];
  /** The trust boundaries, drawn as dashed zones round their elements */
  @property({ attribute: false }) accessor boundaries: ThreatBoundary[] = [];
  /** The data flows between elements */
  @property({ attribute: false }) accessor flows: ThreatFlow[] = [];
  /** The threats, numbered in this order */
  @property({ attribute: false }) accessor threats: Threat[] = [];
  /** The picked threat's id: its target lights up on the diagram */
  @property({ reflect: true }) accessor selected: string | null = null;
  /** Which threats the list and the badges show, by status */
  @property({ attribute: "status-filter" }) accessor statusFilter: ThreatStatusFilter = "all";

  /** The element or flow the list is narrowed to (Enter on the diagram) */
  @state() private accessor target: string | null = null;
  @state() private accessor diagramFocus: string | null = null;
  @state() private accessor listFocus: string | null = null;
  @state() private accessor announce = "";

  private readonly uid = `tc-tmod${++instances}`;
  private placed: Placed[] = [];
  private boxes: Box[] = [];
  private lines: Line[] = [];
  private size = { w: 0, h: 0 };
  private focusNext: string | null = null;

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has("elements") || changed.has("boundaries") || changed.has("flows")) this.layout();
  }

  private layout() {
    // Columns by boundary, in the order the elements meet them; rows in order within a column
    const groups: string[] = [];
    const rows = new Map<string, number>();
    this.placed = this.elements.map((el) => {
      const g = el.boundary ?? `~${el.id}`;
      if (!groups.includes(g) && el.x == null) groups.push(g);
      const col = el.x ?? groups.indexOf(g);
      const row = el.y ?? rows.get(g) ?? 0;
      rows.set(g, row + 1);
      return { ...el, left: LEFT + col * COL_W, top: TOP + row * ROW_H };
    });
    const right = Math.max(0, ...this.placed.map((p) => p.left + NODE_W));
    const bottom = Math.max(0, ...this.placed.map((p) => p.top + NODE_H));
    this.size = { w: right + LEFT, h: bottom + LEFT };
    this.boxes = this.boundaries.flatMap((b) => {
      const inside = this.placed.filter((p) => p.boundary === b.id);
      if (!inside.length) return [];
      const x = Math.min(...inside.map((p) => p.left)) - 18;
      const y = Math.min(...inside.map((p) => p.top)) - 34;
      const w = Math.max(...inside.map((p) => p.left + NODE_W)) + 18 - x;
      const h = Math.max(...inside.map((p) => p.top + NODE_H)) + 18 - y;
      return [{ id: b.id, label: b.label, x, y, w, h }];
    });
    const byId = new Map(this.placed.map((p) => [p.id, p]));
    const pairs = new Map<string, ThreatFlow[]>();
    for (const f of this.flows) {
      const key = [f.from, f.to].sort().join("|");
      pairs.set(key, [...(pairs.get(key) ?? []), f]);
    }
    this.lines = this.flows.flatMap((flow) => {
      const a = byId.get(flow.from);
      const b = byId.get(flow.to);
      if (!a || !b) return [];
      const cross = (a.boundary ?? null) !== (b.boundary ?? null);
      const ca = { x: a.left + NODE_W / 2, y: a.top + NODE_H / 2 };
      const cb = { x: b.left + NODE_W / 2, y: b.top + NODE_H / 2 };
      if (a === b) return [{ flow, x1: ca.x, y1: a.top, x2: ca.x, y2: a.top, mx: ca.x, my: a.top - 16, cross }];
      // Flows between the same two elements sit side by side
      const pair = pairs.get([flow.from, flow.to].sort().join("|"))!;
      const lo = [flow.from, flow.to].sort()[0] === flow.from ? 1 : -1;
      const off = (pair.indexOf(flow) - (pair.length - 1) / 2) * 22 * lo;
      const dx = cb.x - ca.x;
      const dy = cb.y - ca.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * off;
      const ny = (dx / len) * off;
      const clip = (c: { x: number; y: number }, sx: number, sy: number) => {
        const t = Math.min(sx ? NODE_W / 2 / Math.abs(sx) : Infinity, sy ? NODE_H / 2 / Math.abs(sy) : Infinity);
        return { x: c.x + nx + sx * t, y: c.y + ny + sy * t };
      };
      const p1 = clip(ca, dx / len, dy / len);
      const p2 = clip(cb, -dx / len, -dy / len);
      return [{ flow, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2, cross }];
    });
  }

  private get shown() {
    return this.threats.filter((t) => this.statusFilter === "all" || t.status === this.statusFilter);
  }

  private get listed() {
    return this.shown.filter((t) => !this.target || t.target === this.target);
  }

  private number(t: Threat) {
    return this.threats.indexOf(t) + 1;
  }

  private nameOf(id: string): string {
    const el = this.elements.find((e) => e.id === id);
    if (el) return el.label;
    const f = this.flows.find((x) => x.id === id);
    if (!f) return id;
    return f.label || `${this.nameOf(f.from)} to ${this.nameOf(f.to)}`;
  }

  private pickThreat(t: Threat) {
    const next = this.selected === t.id ? null : t.id;
    const threat = next ? t : null;
    if (!this.emit<ThreatSelectedChangeDetail>("tc-selected-change", { selected: next, threat }, { cancelable: true })) return;
    this.selected = next;
    this.announce = next ? `Threat ${this.number(t)} selected. ${this.nameOf(t.target)} is highlighted on the diagram.` : "Selection cleared.";
  }

  private setFilter(f: ThreatStatusFilter) {
    if (f === this.statusFilter) return;
    if (!this.emit<ThreatStatusFilterChangeDetail>("tc-status-filter-change", { statusFilter: f }, { cancelable: true })) return;
    this.statusFilter = f;
    this.announce = `${this.listed.length} ${this.listed.length === 1 ? "threat" : "threats"} shown.`;
  }

  private narrow(id: string | null) {
    this.target = this.target === id ? null : id;
    const n = this.listed.length;
    this.announce = this.target ? `${n} ${n === 1 ? "threat" : "threats"} on ${this.nameOf(this.target)}.` : "Showing all threats.";
  }

  private get diagramOrder() {
    return [...this.placed.map((p) => p.id), ...this.lines.map((l) => l.flow.id)];
  }

  private onDiagramKey = (e: KeyboardEvent) => {
    const order = this.diagramOrder;
    const at = order.indexOf(this.diagramFocus ?? order[0]);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = Math.min(order.length - 1, at + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = Math.max(0, at - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = order.length - 1;
    else if (e.key === "Escape" && this.target) {
      e.preventDefault();
      this.narrow(null);
      return;
    } else return;
    e.preventDefault();
    this.diagramFocus = order[next];
    this.focusNext = `d:${order[next]}`;
  };

  private onListKey = (e: KeyboardEvent) => {
    const order = this.listed.map((t) => t.id);
    const at = order.indexOf(this.listFocus ?? order[0]);
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(order.length - 1, at + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, at - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = order.length - 1;
    else return;
    e.preventDefault();
    this.listFocus = order[next];
    this.focusNext = `l:${order[next]}`;
  };

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    if (!this.hasAttribute("aria-label") && !this.hasAttribute("aria-labelledby")) this.setAttribute("aria-labelledby", `${this.uid}-title`);
    if (this.focusNext) {
      const [where, id] = [this.focusNext.slice(0, 1), this.focusNext.slice(2)];
      this.focusNext = null;
      const sel = where === "d" ? ".ui-tmod__node, .ui-tmod__flow" : ".ui-tmod__threat";
      [...this.querySelectorAll<HTMLElement>(sel)].find((b) => b.dataset.id === id)?.focus();
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "region");
  }

  private badges(id: string) {
    const on = this.shown.filter((t) => t.target === id);
    if (!on.length) return nothing;
    return html`<span class="ui-tmod__badges" aria-hidden="true"
      >${on.slice(0, 3).map((t) => html`<span class="ui-tmod__badge" data-status=${t.status} ?data-lit=${t.id === this.selected}>${this.number(t)}</span>`)}${on.length > 3
        ? html`<span class="ui-tmod__badge" data-status="more">+${on.length - 3}</span>`
        : nothing}</span
    >`;
  }

  private srThreats(id: string) {
    const on = this.shown.filter((t) => t.target === id);
    const open = on.filter((t) => t.status === "open").length;
    if (!on.length) return "";
    return `. ${on.length} ${on.length === 1 ? "threat" : "threats"}${open ? `, ${open} open` : ""}`;
  }

  private renderDiagram() {
    const lit = this.threats.find((t) => t.id === this.selected)?.target ?? this.target;
    const first = this.diagramOrder[0];
    const focus = this.diagramOrder.includes(this.diagramFocus ?? "") ? this.diagramFocus : first;
    const boundaryName = (id?: string) => this.boundaries.find((b) => b.id === id)?.label;
    return html`<div class="ui-tmod__scroll">
      <div
        class="ui-tmod__stage"
        role="group"
        aria-label="Data-flow diagram"
        style=${`width: ${this.size.w}px; height: ${this.size.h}px`}
        @keydown=${this.onDiagramKey}
      >
        <svg class="ui-tmod__lines" width=${this.size.w} height=${this.size.h} aria-hidden="true">
          <defs
            ><marker id=${`${this.uid}-arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"
              ><path class="ui-tmod__arrow" d="M0 0 8 4 0 8Z"></path></marker
          ></defs>
          ${this.boxes.map((b) => svg`<rect class="ui-tmod__zone" x=${b.x} y=${b.y} width=${b.w} height=${b.h} rx="10"></rect>`)}
          ${this.lines.map(
            (l) =>
              svg`<line class="ui-tmod__line" x1=${l.x1} y1=${l.y1} x2=${l.x2} y2=${l.y2} ?data-cross=${l.cross} ?data-lit=${lit === l.flow.id} ?data-dim=${!!lit && lit !== l.flow.id} marker-end=${`url(#${this.uid}-arrow)`}></line>`,
          )}
        </svg>
        ${this.boxes.map((b) => html`<span class="ui-tmod__zone-label" aria-hidden="true" style=${`left: ${b.x + 10}px; top: ${b.y + 6}px`}>${b.label}</span>`)}
        ${repeat(
          this.placed,
          (p) => p.id,
          (p) => html`<button
            type="button"
            class="ui-tmod__node"
            data-id=${p.id}
            data-kind=${p.kind}
            title=${p.detail ?? p.label}
            style=${`left: ${p.left}px; top: ${p.top}px`}
            tabindex=${focus === p.id ? 0 : -1}
            aria-pressed=${this.target === p.id ? "true" : "false"}
            aria-describedby=${`${this.uid}-dkeys`}
            ?data-lit=${lit === p.id}
            ?data-dim=${!!lit && lit !== p.id}
            @focus=${() => (this.diagramFocus = p.id)}
            @click=${() => this.narrow(p.id)}
          >
            <span class="ui-tmod__kind">${KIND[p.kind]}</span>
            <span class="ui-tmod__label">${p.label}</span>
            <span class="tc-sr-only">${boundaryName(p.boundary) ? `, in ${boundaryName(p.boundary)}` : ""}${this.srThreats(p.id)}</span>
            ${this.badges(p.id)}
          </button>`,
        )}
        ${repeat(
          this.lines,
          (l) => l.flow.id,
          (l) => {
            const data = l.flow.data ?? [];
            const other = data.filter((d) => d !== "personal" && d !== "secret");
            return html`<button
              type="button"
              class="ui-tmod__flow"
              data-id=${l.flow.id}
              style=${`left: ${l.mx}px; top: ${l.my}px`}
              tabindex=${focus === l.flow.id ? 0 : -1}
              aria-pressed=${this.target === l.flow.id ? "true" : "false"}
              aria-describedby=${`${this.uid}-dkeys`}
              ?data-lit=${lit === l.flow.id}
              ?data-dim=${!!lit && lit !== l.flow.id}
              @focus=${() => (this.diagramFocus = l.flow.id)}
              @click=${() => this.narrow(l.flow.id)}
            >
              <span class="ui-tmod__flow-label">${l.flow.label || "Flow"}</span>
              ${l.cross ? html`<span class="ui-tmod__mark" data-mark="cross"><span aria-hidden="true">⇥</span><span class="tc-sr-only">, crosses a trust boundary</span></span>` : nothing}
              ${data.includes("personal") ? html`<span class="ui-tmod__mark" data-mark="personal">Personal</span>` : nothing}
              ${data.includes("secret") ? html`<span class="ui-tmod__mark" data-mark="secret">Secret</span>` : nothing}
              <span class="tc-sr-only">, from ${this.nameOf(l.flow.from)} to ${this.nameOf(l.flow.to)}${other.length ? `, carries ${other.join(", ")}` : ""}${this.srThreats(l.flow.id)}</span>
              ${this.badges(l.flow.id)}
            </button>`;
          },
        )}
      </div>
    </div>
    <ul class="ui-tmod__legend" aria-label="Legend">
      <li><span class="ui-tmod__swatch" data-swatch="zone" aria-hidden="true"></span>Trust boundary</li>
      <li><span class="ui-tmod__mark" data-mark="cross" aria-hidden="true">⇥</span>Crosses a boundary</li>
      <li><span class="ui-tmod__mark" data-mark="personal">Personal</span>Personal data</li>
      <li><span class="ui-tmod__mark" data-mark="secret">Secret</span>Secrets</li>
    </ul>`;
  }

  private renderList() {
    const counts = Object.fromEntries(FILTERS.map((f) => [f, f === "all" ? this.threats.length : this.threats.filter((t) => t.status === f).length]));
    const listed = this.listed;
    const focus = listed.some((t) => t.id === this.listFocus) ? this.listFocus : (listed.find((t) => t.id === this.selected)?.id ?? listed[0]?.id);
    return html`<section class="ui-tmod__pane" aria-labelledby=${`${this.uid}-list`}>
      <h4 class="ui-tmod__pane-title" id=${`${this.uid}-list`}>Threats</h4>
      <div class="ui-tmod__filters" role="group" aria-label="Filter by status">
        ${FILTERS.map(
          (f) => html`<button type="button" class="ui-tmod__filter" data-filter=${f} aria-pressed=${this.statusFilter === f ? "true" : "false"} @click=${() => this.setFilter(f)}>
            ${f === "all" ? "All" : STATUS[f]} <span class="ui-tmod__count">${counts[f]}</span>
          </button>`,
        )}
      </div>
      ${this.target
        ? html`<p class="ui-tmod__scope">
            On <strong>${this.nameOf(this.target)}</strong>
            <button type="button" class="tc-btn-sm" @click=${() => this.narrow(null)}>Show all</button>
          </p>`
        : nothing}
      <ol class="ui-tmod__list" @keydown=${this.onListKey}>
        ${listed.length
          ? repeat(
              listed,
              (t) => t.id,
              (t) => html`<li class="ui-tmod__item" data-status=${t.status} data-severity=${t.severity}>
                <button
                  type="button"
                  class="ui-tmod__threat"
                  data-id=${t.id}
                  tabindex=${focus === t.id ? 0 : -1}
                  aria-pressed=${this.selected === t.id ? "true" : "false"}
                  aria-describedby=${`${this.uid}-lkeys`}
                  @focus=${() => (this.listFocus = t.id)}
                  @click=${() => this.pickThreat(t)}
                >
                  <span class="ui-tmod__num" data-status=${t.status}>${this.number(t)}</span>
                  <span class="ui-tmod__threat-title">${t.title}</span>
                  <span class="ui-tmod__meta">
                    <span class="ui-tmod__cat"><abbr title=${CATEGORY[t.category]}>${t.category}</abbr> ${CATEGORY[t.category]}</span>
                    <span class="ui-tmod__sev" data-severity=${t.severity}>${SEVERITY[t.severity]}</span>
                    <span class="ui-tmod__status" data-status=${t.status}>${STATUS[t.status]}</span>
                    <span class="ui-tmod__target">on ${this.nameOf(t.target)}</span>
                  </span>
                </button>
                ${this.selected === t.id && t.mitigation
                  ? html`<p class="ui-tmod__mitigation"><strong>${t.status === "accepted" ? "Why accepted" : "Mitigation"}:</strong> ${t.mitigation}</p>`
                  : nothing}
              </li>`,
            )
          : html`<li class="ui-tmod__empty">No threats match.</li>`}
      </ol>
    </section>`;
  }

  override render() {
    const open = this.threats.filter((t) => t.status === "open").length;
    const mitigated = this.threats.filter((t) => t.status === "mitigated").length;
    const aside = this.threats.length ? html`<span class="ui-tmod__tally">${open} open · ${mitigated} mitigated</span>` : nothing;
    return html`${cardHead({ icon: headIcon, title: this.heading, subtitle: this.description || undefined, id: `${this.uid}-title`, aside })}
      <div class="ui-tmod__body">${this.renderList()}<div class="ui-tmod__diagram">${this.renderDiagram()}</div></div>
      <span class="tc-sr-only" role="status">${this.announce}</span>
      <span class="tc-sr-only" id=${`${this.uid}-dkeys`}>Arrow keys move between elements and flows; Enter lists their threats.</span>
      <span class="tc-sr-only" id=${`${this.uid}-lkeys`}>Up and down arrows move between threats; Enter highlights the threat's target.</span>`;
  }

  static override css = threatModelCss;
}

if (!customElements.get("tc-threat-model")) customElements.define("tc-threat-model", TcThreatModel);

declare global {
  interface HTMLElementTagNameMap {
    "tc-threat-model": TcThreatModel;
  }
}
