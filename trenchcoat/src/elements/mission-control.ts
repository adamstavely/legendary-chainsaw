import { html } from "lit";
import { property } from "lit/decorators.js";
import type { AgentTreeResolution, TreeAgent } from "./agent-tree";
import type { LaneAgent, LaneTask, LaneTaskHandler } from "./agent-lanes";
import { dollars } from "./internal/format";
import { TcMissionBase, missionCss, type MissionFilter } from "./internal/mission";
import "./agent-tree";
import "./agent-lanes";

/** How much time the lanes view shows when `span` isn't set, in ms */
const SPAN = 30 * 60_000;

/*
 * <tc-mission-control> – the home of an agent product: every agent at a glance. On top, "Since you looked" – a small
 * chart of the period stacked by done, failed and needs you, with the totals in words; in the middle, the agents; on
 * the side, what needs you, in the library's Decision Inbox. One filter at the top – All, Running, Waiting, Failed –
 * applies to all three. Narrow, it stacks with what needs you first. A page section, not a card: the middle and the
 * inbox carry the look.
 *
 * The middle has two views:
 * - `view="tree"` (default) – who runs under whom, in the library's Agent Tree, from `root`. The filter keeps the
 *   agents with that status (and the agents above them, so the way down stays).
 * - `view="lanes"` – every agent on its own lane of a live timeline, in the library's Agent Lanes, from `agents` and
 *   `tasks`. An agent's status is read from its tasks: running while any task runs, else waiting while any waits,
 *   else failed when its latest task failed, else done. The filter keeps the lanes of the agents with that status.
 * Either way the events and decisions keep the ones whose `agentId` the filter kept.
 *
 *   <tc-mission-control .root=${orchestrator} .events=${since} .decisions=${waiting} .since=${lastVisit}></tc-mission-control>
 *   <tc-mission-control view="lanes" .agents=${agents} .tasks=${tasks} .events=${since}></tc-mission-control>
 *
 * The middle's and the inbox's own events (tree: tc-select, tc-resolve, tc-collapsed-change; lanes: tc-expanded-change,
 * tc-paused-change, tc-open; inbox: tc-answers-change, tc-decide) bubble from here unchanged.
 */

export type { MissionDecision, MissionEvent, MissionFilter, MissionFilterChange, MissionLabels, RecapKind } from "./internal/mission";
export type { TreeAgent } from "./agent-tree";
export { defaultMissionLabels } from "./internal/mission";
/** An agent of the tree – the Agent Tree's TreeAgent, with element avatars and tool marks */
export type MissionAgent = TreeAgent;
/** A lane – Agent Lanes' LaneAgent, with an element avatar */
export type MissionLaneAgent = LaneAgent;
/** A task on a lane – Agent Lanes' LaneTask, with element tool marks */
export type MissionLaneTask = LaneTask;
/** What the middle of Mission Control shows: the Agent Tree or the Agent Lanes */
export type MissionView = "tree" | "lanes";

/** The agents of `root` with the filter's status, and every agent above one of them */
export function filterAgentTree(root: TreeAgent, filter: MissionFilter): TreeAgent {
  if (filter === "all") return root;
  const walk = (a: TreeAgent): TreeAgent | null => {
    const children = (a.children ?? []).map(walk).filter((c): c is TreeAgent => c !== null);
    return a.status === filter || children.length ? { ...a, children } : null;
  };
  return walk(root) ?? { ...root, children: [] };
}

const at = (t: number | Date | undefined) => (t instanceof Date ? t.getTime() : (t ?? 0));

/** Each lane agent's status from its tasks: running, waiting, failed (its latest task) or done */
export function laneAgentStatuses(agents: LaneAgent[], tasks: LaneTask[]) {
  const map = new Map<string, string>();
  for (const a of agents) {
    const own = tasks.filter((t) => t.agentId === a.id);
    if (!own.length) continue;
    const latest = own.reduce((x, y) => (at(y.end ?? y.start) >= at(x.end ?? x.start) ? y : x));
    map.set(
      a.id,
      own.some((t) => t.status === "running") ? "running" : own.some((t) => t.status === "waiting") ? "waiting" : latest.status === "failed" ? "failed" : "done",
    );
  }
  return map;
}

/**
 * The home of an agent product – what happened since you looked, the agents (as a tree or on lanes of a timeline),
 * and what needs you, under one status filter.
 * @tag tc-mission-control
 * @fires tc-filter-change - The status filter changed ({ filter }: MissionFilterChange); cancelable – prevented, `filter` stays as it was
 * @fires tc-select - An agent was picked in the tree, bubbled from tc-agent-tree (detail: { agent: TreeAgent })
 * @fires tc-open - Lanes view: Open was pressed in a task's details (with `openable`), bubbled from tc-agent-lanes ({ task }: LanesOpen)
 */
export class TcMissionControl extends TcMissionBase {
  static override ui = "mctl";
  static override css = missionCss("mctl");

  /** The middle: "tree" – the Agent Tree from `root` (default) – or "lanes" – the Agent Lanes from `agents` and `tasks` */
  @property() accessor view: MissionView = "tree";
  /** Tree view: the orchestrator, with its sub-agents as `children` – the Agent Tree's `root` */
  @property({ attribute: false }) accessor root: TreeAgent = { id: "", name: "", task: "", status: "queued" };
  /** Tree view: agent cards are buttons that fire tc-select */
  @property({ type: Boolean }) accessor selectable = false;
  /** Tree view: answers from the tree's "needs you" and "failed" windows; it may return a promise – the Agent Tree's `resolver` */
  @property({ attribute: false }) accessor resolver: ((agent: TreeAgent, action: AgentTreeResolution) => void | Promise<unknown>) | undefined = undefined;
  /** Tree view: formats every cost – dollars by default, e.g. "$0.42" */
  @property({ attribute: false }) accessor formatCost: (amount: number) => string = dollars;
  /** Lanes view: one lane per agent – Agent Lanes' `agents` */
  @property({ attribute: false }) accessor agents: LaneAgent[] = [];
  /** Lanes view: the agents' tasks – Agent Lanes' `tasks` */
  @property({ attribute: false }) accessor tasks: LaneTask[] = [];
  /** Lanes view: how much time the timeline shows, in ms – 30 minutes by default, also when set to undefined */
  @property({ type: Number }) accessor span: number | undefined = SPAN;
  /** Lanes view: how fast the timeline's clock runs against real time, for demos – Agent Lanes' `rate` */
  @property({ type: Number }) accessor rate: number | undefined = undefined;
  /** Lanes view: Approve on a waiting task; it may return a promise */
  @property({ attribute: false }) accessor onApprove: LaneTaskHandler | undefined = undefined;
  /** Lanes view: Reject on a waiting task; it may return a promise */
  @property({ attribute: false }) accessor onReject: LaneTaskHandler | undefined = undefined;
  /** Lanes view: a task's details show Open, which fires tc-open */
  @property({ type: Boolean }) accessor openable = false;

  constructor() {
    super();
    this.heading = "Mission control";
  }

  protected agentStatuses() {
    if (this.view === "lanes") return laneAgentStatuses(this.agents ?? [], this.tasks ?? []);
    const map = new Map<string, string>();
    const walk = (a: TreeAgent) => {
      if (a.id) map.set(a.id, a.status);
      (a.children ?? []).forEach(walk);
    };
    if (this.root) walk(this.root);
    return map;
  }

  protected renderAgents(filter: MissionFilter) {
    if (this.view === "lanes") return this.renderLanes(filter);
    const root = this.root ?? { id: "", name: "", task: "", status: "queued" };
    return html`<tc-agent-tree
      look=${this.resolvedLook}
      heading=${this.l.agents}
      .root=${filterAgentTree(root, filter)}
      .now=${this.now}
      ?selectable=${this.selectable}
      .resolver=${this.resolver}
      .formatCost=${this.formatCost}
    ></tc-agent-tree>`;
  }

  private renderLanes(filter: MissionFilter) {
    const statuses = this.agentStatuses();
    const agents = (this.agents ?? []).filter((a) => this.keeps(a.id, filter, statuses));
    const ids = new Set(agents.map((a) => a.id));
    const tasks = (this.tasks ?? []).filter((t) => ids.has(t.agentId));
    return html`<tc-agent-lanes
      look=${this.resolvedLook}
      heading=${this.l.agents}
      .agents=${agents}
      .tasks=${tasks}
      .span=${this.span ?? SPAN}
      .now=${this.now}
      .rate=${this.rate}
      .onApprove=${this.onApprove}
      .onReject=${this.onReject}
      ?openable=${this.openable}
    ></tc-agent-lanes>`;
  }
}

if (!customElements.get("tc-mission-control")) customElements.define("tc-mission-control", TcMissionControl);

declare global {
  interface HTMLElementTagNameMap {
    "tc-mission-control": TcMissionControl;
  }
}
