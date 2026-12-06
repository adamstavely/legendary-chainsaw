import { html, nothing, svg, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { TcElement } from "./internal/base";
import { cardHead } from "./internal/card-head";
import { FocusRescueController } from "./internal/controllers";
import { arc, arrowHead, bow, closeIcon, diagramCss, edgeSvg, loopAbove, nearestBox, onBox, rankFrom, viewSwitch, type Box, type Point } from "./internal/diagram";
import { layoutColumns } from "./internal/layered-graph";
import { stateMachineCss } from "./internal/state-machine-css";
import { adoptStyles } from "./internal/styles";

/*
 * <tc-state-machine> – the states a thing can be in and the events that move it between them: a paper from Draft to
 * Accepted, an order from Placed to Delivered. States are boxes laid out in columns from the initial state; each
 * transition is an arrow labelled with its event (and its guard in brackets), a self-loop when it stays put.
 *   · the current state is ringed and tagged "Current"; the path so far shows under the drawing, each state's visit
 *     count in its box, and each arrow taken carries "×n"
 *   · the events that leave the current state are buttons under the drawing: firing one sends a cancelable
 *     tc-transition; unless prevented, `current` moves and the step joins `history`
 *   · states nothing reaches from the initial state are dashed and say "Unreachable"
 *   · the states are buttons with one tab stop: arrows move to the nearest state that way, Home / End to the first and
 *     last, Enter or Space opens a state's transitions (with Fire buttons on the current one), Escape closes them
 *   · the Table view lists every transition – the drawing's text alternative
 *
 *   <tc-state-machine .states=${[{ id: "draft", label: "Draft", kind: "initial" }, …]} .transitions=${[{ from: "draft", to: "submitted", event: "Submit" }, …]} current="draft"></tc-state-machine>
 */

/** workflow: Lucide (ISC, lucide.dev) */
const machineIcon = svg`<rect width="8" height="8" x="3" y="3" rx="2"></rect><path d="M7 11v4a2 2 0 0 0 2 2h4"></path><rect width="8" height="8" x="13" y="13" rx="2"></rect>`;

export type StateKind = "initial" | "normal" | "final" | "error";
export type StateMachineState = {
  id: string;
  label: string;
  /** initial: where things start (the layout's first column); final: a way out; error: a failure end. Default normal */
  kind?: StateKind;
  /** One line shown when the state is opened */
  description?: string;
};
export type StateMachineTransition = {
  from: string;
  to: string;
  /** The event's name, e.g. "Submit" */
  event: string;
  /** The condition, shown in brackets after the event */
  guard?: string;
  /** Why it can't fire now – its button is disabled and says so */
  blocked?: string;
};
/** Details of the events */
/** `current` is the state it moves to (the same as `to`), for pages that keep `current` themselves */
export type StateMachineTransitionEvent = { event: string; from: string; to: string; current: string; transition: StateMachineTransition };
export type StateMachineSelectedChange = { selected: string | null; state?: StateMachineState };
export type StateMachineViewChange = { view: "diagram" | "table" };

const W = 148;
const H = 54;
const KIND_WORD: Record<StateKind, string> = { initial: "Start", normal: "", final: "End", error: "Error" };

type Edge = { t: StateMachineTransition; i: number; path: string; head: string; at: Point; taken: number };

let uidCount = 0;

/**
 * A state machine – states laid out from the initial one, transitions as labelled arrows (self-loops too), the current
 * state ringed, the path so far with visit counts, buttons that fire the events leaving the current state, unreachable
 * states flagged, and a table of every transition as its text alternative.
 * @tag tc-state-machine
 * @fires tc-transition - An event fired from the current state ({ event, from, to, current, transition }: StateMachineTransitionEvent); cancelable – prevented, `current` and `history` stay as they were
 * @fires tc-selected-change - A state's transitions opened or closed ({ selected, state }: StateMachineSelectedChange); cancelable – prevented, `selected` stays as it was
 * @fires tc-view-change - Diagram or Table chosen ({ view }: StateMachineViewChange); cancelable – prevented, `view` stays as it was
 */
export class TcStateMachine extends TcElement {
  static override ui = "stm";

  /** The heading, and the drawing's name */
  @property() accessor heading = "State machine";
  /** The line under the heading; by default how many states and transitions, and where it stands */
  @property() accessor description: string | undefined = undefined;
  /** The states; the first "initial" one is where the layout starts */
  @property({ attribute: false }) accessor states: StateMachineState[] = [];
  /** The transitions between them; `from` equal to `to` draws a self-loop */
  @property({ attribute: false }) accessor transitions: StateMachineTransition[] = [];
  /** The state it's in; by default the initial state. Changed by firing an event unless a tc-transition listener calls preventDefault() */
  @property() accessor current: string | null = null;
  /** The states it has been in, oldest first – the path shown and the visit counts. Grows as events fire */
  @property({ attribute: false }) accessor history: string[] = [];
  /** The state whose transitions are open. Changed by the user unless a tc-selected-change listener calls preventDefault() */
  @property({ attribute: false }) accessor selected: string | null = null;
  /** "diagram" (the default) or "table" – the transitions as rows */
  @property({ reflect: true }) accessor view: "diagram" | "table" = "diagram";
  /** Hides the buttons that fire events – a read-only picture of the machine */
  @property({ type: Boolean, attribute: "read-only" }) accessor readOnly = false;

  @state() private accessor active = 0;
  @state() private accessor announce = "";

  private uid = `tc-stm-${++uidCount}`;
  private geo = { boxes: new Map<string, Box>(), edges: [] as Edge[], width: 0, height: 0, reached: new Set<string>() };

  constructor() {
    super();
    new FocusRescueController(this, () => this.querySelector<HTMLElement>('.ui-stm__state[tabindex="0"]') ?? this.querySelector<HTMLElement>(".tc-dg__switch-btn"));
  }

  override connectedCallback() {
    super.connectedCallback();
    adoptStyles("tc-diagram", diagramCss, this.ownerDocument);
  }

  /* ---------- The model ---------- */

  private get here() {
    if (this.current !== null && this.states.some((s) => s.id === this.current)) return this.current;
    return (this.states.find((s) => s.kind === "initial") ?? this.states[0])?.id ?? null;
  }
  private get trail() {
    const h = this.history.filter((id) => this.states.some((s) => s.id === id));
    return h.length ? h : this.here ? [this.here] : [];
  }
  private label(id: string) {
    return this.states.find((s) => s.id === id)?.label ?? id;
  }
  private visits(id: string) {
    return this.trail.filter((s) => s === id).length;
  }
  /** Times each pair of states followed one another in the path */
  private takenCounts() {
    const counts = new Map<string, number>();
    const t = this.trail;
    for (let i = 1; i < t.length; i++) counts.set(`${t[i - 1]}\u0000${t[i]}`, (counts.get(`${t[i - 1]}\u0000${t[i]}`) ?? 0) + 1);
    return counts;
  }
  private eventText(t: StateMachineTransition) {
    return t.guard ? `${t.event} [${t.guard}]` : t.event;
  }
  private kindOf(s: StateMachineState): StateKind {
    return s.kind ?? "normal";
  }
  private out(id: string) {
    return this.transitions.filter((t) => t.from === id);
  }

  /* ---------- Layout ---------- */

  private layout() {
    const ids = this.states.map((s) => s.id);
    const known = this.transitions.filter((t) => ids.includes(t.from) && ids.includes(t.to));
    const starts = this.states.filter((s) => s.kind === "initial").map((s) => s.id);
    const { column, reached } = rankFrom(ids, known, starts);
    const placed = layoutColumns(
      ids.map((id) => ({ id, column: column.get(id)! })),
      known.filter((t) => t.from !== t.to),
      { nodeWidth: W, nodeHeight: H, columnGap: 104, rowGap: 56, padding: 52 },
    );
    const boxes = new Map<string, Box>(placed.nodes.map((n) => [n.id, n]));
    const pairs = new Map<string, StateMachineTransition[]>();
    const loops = new Map<string, number>();
    for (const t of known) {
      if (t.from === t.to) continue;
      const k = [t.from, t.to].sort().join("\u0000");
      pairs.set(k, [...(pairs.get(k) ?? []), t]);
    }
    const counts = this.takenCounts();
    const edges: Edge[] = [];
    this.transitions.forEach((t, i) => {
      if (!boxes.has(t.from) || !boxes.has(t.to)) return;
      const taken = counts.get(`${t.from}\u0000${t.to}`) ?? 0;
      const a = boxes.get(t.from)!;
      if (t.from === t.to) {
        const n = loops.get(t.from) ?? 0;
        loops.set(t.from, n + 1);
        const l = loopAbove(a, 30 + n * 18);
        edges.push({ t, i, path: l.path, head: arrowHead({ x: a.x + a.width / 2 + 14, y: a.y }, l.tail), at: l.mid, taken });
        return;
      }
      const b = boxes.get(t.to)!;
      const group = pairs.get([t.from, t.to].sort().join("\u0000"))!;
      const ca = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
      const cb = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      let bend: number;
      if (group.length > 1) {
        // Each edge of a pair on its own side: offsets measured in the pair's sorted direction
        const j = group.indexOf(t);
        const sign = t.from === [t.from, t.to].sort()[0] ? 1 : -1;
        bend = sign * (j - (group.length - 1) / 2) * 44;
      } else {
        const back = column.get(t.to)! <= column.get(t.from)!;
        const skips = Math.abs(ca.y - cb.y) < 1 && Math.abs(column.get(t.to)! - column.get(t.from)!) > 1;
        bend = back || skips ? 44 : 0;
      }
      const c = bow(ca, cb, bend);
      const from = onBox(a, c);
      const to = onBox(b, c);
      const curve = arc(from, c, to);
      edges.push({ t, i, path: curve.path, head: arrowHead(to, curve.tail), at: curve.mid, taken });
    });
    this.geo = { boxes, edges, width: placed.width, height: placed.height, reached };
  }

  /* ---------- Actions ---------- */

  private fire(t: StateMachineTransition) {
    const from = this.here;
    if (this.readOnly || t.from !== from) return;
    if (t.blocked) {
      this.announce = `${t.event} can't fire: ${t.blocked}`;
      return;
    }
    if (!this.emit<StateMachineTransitionEvent>("tc-transition", { event: t.event, from, to: t.to, current: t.to, transition: t }, { cancelable: true })) return;
    const path = this.trail;
    this.history = [...path, t.to];
    this.current = t.to;
    this.announce = `${t.event}: ${this.label(from)} to ${this.label(t.to)}. Now ${this.label(t.to)}`;
  }

  private setSelected(next: string | null) {
    if (next === this.selected) return;
    const st = next === null ? undefined : this.states.find((s) => s.id === next);
    if (!this.emit<StateMachineSelectedChange>("tc-selected-change", { selected: next, state: st }, { cancelable: true })) return;
    this.selected = next;
    this.announce = st ? `${st.label}: ${this.out(st.id).length} outgoing transitions shown` : "Transitions closed";
  }

  private setView(view: "diagram" | "table") {
    if (view === this.view) return;
    if (!this.emit<StateMachineViewChange>("tc-view-change", { view }, { cancelable: true })) return;
    this.view = view;
  }

  /* ---------- Keyboard ---------- */

  private focusState(i: number) {
    if (!this.states.length) return;
    this.active = Math.max(0, Math.min(this.states.length - 1, i));
    void this.updateComplete.then(() => {
      const el = this.querySelector<HTMLElement>(`.ui-stm__state[data-index="${this.active}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
  }

  private onKey = (e: KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(".ui-stm__state");
    if (!el || e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
    const i = Number(el.dataset.index);
    const to = e.key.startsWith("Arrow") ? nearestBox(this.states.map((st) => this.geo.boxes.get(st.id)), i, e.key) : e.key === "Home" ? 0 : e.key === "End" ? this.states.length - 1 : null;
    if (to !== null) {
      e.preventDefault();
      this.focusState(to);
    } else if (e.key === "Escape" && this.selected !== null) {
      e.preventDefault();
      this.setSelected(null);
    }
  };

  /* ---------- Updates ---------- */

  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (changed.has("states") || changed.has("transitions") || changed.has("history") || changed.has("current")) this.layout();
    if (this.active >= this.states.length) this.active = Math.max(0, this.states.length - 1);
    if (changed.has("states") && !changed.get("states")?.length) this.active = Math.max(0, this.states.findIndex((s) => s.id === this.here));
    if (this.selected !== null && !this.states.some((s) => s.id === this.selected)) this.selected = null;
  }

  /* ---------- Rendering ---------- */

  private renderMark(kind: StateKind) {
    if (kind === "normal") return nothing;
    return html`<svg class="ui-stm__mark" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      ${kind === "initial"
        ? svg`<circle cx="7" cy="7" r="4.5" fill="currentColor"></circle>`
        : kind === "final"
          ? svg`<circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"></circle><circle cx="7" cy="7" r="2.6" fill="currentColor"></circle>`
          : svg`<path d="M3.5 3.5l7 7M10.5 3.5l-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>`}
    </svg>`;
  }

  private renderState(s: StateMachineState, i: number) {
    const b = this.geo.boxes.get(s.id);
    if (!b) return nothing;
    const kind = this.kindOf(s);
    const here = s.id === this.here;
    const open = this.selected === s.id;
    const unreachable = !this.geo.reached.has(s.id);
    const visits = this.visits(s.id);
    const meta = [KIND_WORD[kind], unreachable ? "Unreachable" : "", visits ? `${visits} ${visits === 1 ? "visit" : "visits"}` : ""].filter(Boolean);
    return html`<li class="ui-stm__item" style=${`left: ${b.x}px; top: ${b.y}px; width: ${b.width}px; height: ${b.height}px`}>
      <button
        type="button"
        class="ui-stm__state"
        data-index=${i}
        data-kind=${kind}
        ?data-current=${here}
        ?data-open=${open}
        ?data-unreachable=${unreachable}
        tabindex=${i === this.active ? 0 : -1}
        aria-current=${ifDefined(here ? "true" : undefined)}
        aria-expanded=${open ? "true" : "false"}
        aria-controls=${ifDefined(open ? `${this.uid}-detail` : undefined)}
        @focus=${() => {
          if (this.active !== i) this.active = i;
        }}
        @click=${() => {
          this.active = i;
          this.setSelected(open ? null : s.id);
        }}
      >
        ${here ? html`<span class="ui-stm__now">Current<span class="tc-dg__sr">,</span></span>` : nothing}
        <span class="ui-stm__name">${this.renderMark(kind)}<span class="ui-stm__label">${s.label}</span></span>
        ${meta.length ? html`<span class="ui-stm__meta"><span class="tc-dg__sr">, </span>${meta.join(" · ")}</span>` : nothing}
        <span class="tc-dg__sr">, ${this.out(s.id).length} outgoing</span>
      </button>
    </li>`;
  }

  private renderDiagram() {
    const here = this.here;
    const { width, height } = this.geo;
    return html`<div class="tc-dg__stage ui-stm__stage">
      <div class="tc-dg__canvas" style=${`width: ${width}px; height: ${height}px`}>
        <svg class="tc-dg__svg" width=${width} height=${height} viewBox=${`0 0 ${width} ${height}`} aria-hidden="true">
          ${this.geo.edges.map((e) =>
            edgeSvg({
              path: e.path,
              head: e.head,
              at: e.at,
              label: `${this.eventText(e.t)}${e.taken ? ` ×${e.taken}` : ""}`,
              cls: [e.taken ? "ui-stm__edge--taken" : "", !this.readOnly && e.t.from === here ? "ui-stm__edge--next" : ""].join(" "),
            }),
          )}
        </svg>
        <ul class="ui-stm__states" aria-labelledby=${`${this.uid}-title`} @keydown=${this.onKey}>
          ${repeat(this.states, (s) => s.id, (s, i) => this.renderState(s, i))}
        </ul>
      </div>
    </div>`;
  }

  private renderTable() {
    const counts = this.takenCounts();
    const here = this.here;
    return html`<div class="tc-dg__table-wrap ui-stm__table">
      <table class="tc-dg__table">
        <caption class="tc-dg__sr">Transitions of ${this.heading}</caption>
        <thead><tr><th scope="col">From</th><th scope="col">Event</th><th scope="col">Guard</th><th scope="col">To</th><th scope="col">Taken</th></tr></thead>
        <tbody>
          ${this.transitions.map(
            (t) => html`<tr ?data-next=${t.from === here}>
              <td>${this.label(t.from)}${t.from === here ? html` <span class="ui-stm__tag">Current</span>` : nothing}</td>
              <td>${t.event}</td>
              <td>${t.guard ?? "–"}</td>
              <td>${this.label(t.to)}</td>
              <td class="ui-stm__num">${counts.get(`${t.from}\u0000${t.to}`) ?? 0}</td>
            </tr>`,
          )}
        </tbody>
      </table>
      ${this.states.some((s) => !this.geo.reached.has(s.id))
        ? html`<p class="ui-stm__note">Unreachable: ${this.states.filter((s) => !this.geo.reached.has(s.id)).map((s) => s.label).join(", ")}</p>`
        : nothing}
    </div>`;
  }

  private renderFire(t: StateMachineTransition) {
    return html`<button type="button" class="tc-dg__btn ui-stm__fire" aria-disabled=${t.blocked ? "true" : "false"} @click=${() => this.fire(t)}>
      <span>${t.event}</span><span class="ui-stm__arrow" aria-hidden="true">→</span><span class="tc-dg__sr"> to </span><span>${this.label(t.to)}</span>
      ${t.blocked ? html`<span class="tc-dg__sr">, can't fire: ${t.blocked}</span>` : nothing}
    </button>`;
  }

  private renderNext() {
    const here = this.here;
    if (this.readOnly || !here) return nothing;
    const outs = this.out(here);
    const st = this.states.find((s) => s.id === here)!;
    return html`<div class="ui-stm__next" role="group" aria-label=${`Events from ${st.label}`}>
      <span class="ui-stm__next-label">From <strong>${st.label}</strong></span>
      ${outs.length
        ? outs.map((t) => this.renderFire(t))
        : html`<span class="ui-stm__none">${this.kindOf(st) === "final" || this.kindOf(st) === "error" ? "An end state – nothing leaves it" : "No events leave this state"}</span>`}
    </div>`;
  }

  private renderTrail() {
    const t = this.trail;
    if (t.length < 2) return nothing;
    const shown = t.slice(-8);
    return html`<div class="ui-stm__trail-row">
      <span class="ui-stm__next-label">Path</span>
      <ol class="ui-stm__trail" aria-label="Path so far">
        ${t.length > shown.length ? html`<li class="ui-stm__more">${t.length - shown.length} earlier</li>` : nothing}
        ${shown.map((id, i) => html`<li class="ui-stm__crumb" ?data-last=${i === shown.length - 1}>${this.label(id)}</li>`)}
      </ol>
    </div>`;
  }

  private renderDetail() {
    const i = this.states.findIndex((s) => s.id === this.selected);
    if (i < 0) return nothing;
    const s = this.states[i];
    const here = s.id === this.here;
    const counts = this.takenCounts();
    const outs = this.out(s.id);
    const ins = this.transitions.filter((t) => t.to === s.id && t.from !== s.id);
    const row = (t: StateMachineTransition, other: string) =>
      html`<li class="ui-stm__row">
        <span class="ui-stm__row-text"><strong>${this.eventText(t)}</strong> ${other}${counts.get(`${t.from}\u0000${t.to}`) ? html` <span class="ui-stm__count">taken ${counts.get(`${t.from}\u0000${t.to}`)}×</span>` : nothing}</span>
        ${t.blocked ? html`<span class="ui-stm__blocked">${t.blocked}</span>` : nothing}
      </li>`;
    return html`<section class="tc-dg__detail ui-stm__detail" id=${`${this.uid}-detail`} aria-labelledby=${`${this.uid}-detail-title`}>
      <div class="tc-dg__detail-head">
        <h4 class="tc-dg__detail-title" id=${`${this.uid}-detail-title`}>${s.label}${here ? html` <span class="ui-stm__tag">Current</span>` : nothing}</h4>
        <button
          type="button"
          class="tc-dg__close"
          aria-label="Close transitions"
          @click=${() => {
            this.setSelected(null);
            this.focusState(i);
          }}
        >${closeIcon()}</button>
      </div>
      ${s.description ? html`<p class="ui-stm__desc">${s.description}</p>` : nothing}
      ${!this.geo.reached.has(s.id) ? html`<p class="ui-stm__warn">Unreachable – no path leads here from the initial state.</p>` : nothing}
      <div class="ui-stm__cols">
        <div>
          <h5 class="ui-stm__sub">Leaves by</h5>
          ${outs.length ? html`<ul class="ui-stm__rows">${outs.map((t) => row(t, t.to === s.id ? "↻ stays" : `→ ${this.label(t.to)}`))}</ul>` : html`<p class="ui-stm__none">Nothing – an end state</p>`}
          ${here && !this.readOnly && outs.length ? html`<div class="ui-stm__fires">${outs.map((t) => this.renderFire(t))}</div>` : nothing}
        </div>
        <div>
          <h5 class="ui-stm__sub">Arrives by</h5>
          ${ins.length ? html`<ul class="ui-stm__rows">${ins.map((t) => row(t, `from ${this.label(t.from)}`))}</ul>` : html`<p class="ui-stm__none">${this.kindOf(s) === "initial" ? "Starts here" : "Nothing"}</p>`}
        </div>
      </div>
    </section>`;
  }

  protected override render() {
    const id = this.uid;
    const empty = !this.states.length;
    const here = this.here;
    const line =
      this.description ??
      (empty ? undefined : `${this.states.length} states · ${this.transitions.length} transitions${here ? ` · now ${this.label(here)}` : ""}`);
    return html`
      <span class="tc-dg__sr" role="status">${this.announce}</span>
      ${cardHead({
        icon: machineIcon,
        title: this.heading,
        subtitle: line,
        id: `${id}-title`,
        aside: empty ? nothing : viewSwitch({ label: "Show as", view: this.view, views: [["diagram", "Diagram"], ["table", "Table"]], pick: (v) => this.setView(v) }),
      })}
      ${empty
        ? html`<p class="ui-stm__empty">No states yet.</p>`
        : html`${this.view === "table" ? this.renderTable() : this.renderDiagram()} ${this.renderTrail()} ${this.renderNext()} ${this.renderDetail()}`}
    `;
  }

  static override css = stateMachineCss;
}

if (!customElements.get("tc-state-machine")) customElements.define("tc-state-machine", TcStateMachine);

declare global {
  interface HTMLElementTagNameMap {
    "tc-state-machine": TcStateMachine;
  }
}
