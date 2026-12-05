import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcMissionControl, type MissionFilter, type MissionFilterChange } from "../mission-control";
import type { TreeAgent } from "../agent-tree";
import type { LanesOpen, LaneTask } from "../agent-lanes";
import { h, useControlled } from "./internal";

export type {
  MissionAgent,
  MissionDecision,
  MissionEvent,
  MissionFilter,
  MissionFilterChange,
  MissionLabels,
  MissionLaneAgent,
  MissionLaneTask,
  MissionView,
} from "../mission-control";
export { defaultMissionLabels, filterAgentTree, laneAgentStatuses } from "../mission-control";

const RawMissionControl = createComponent({
  tagName: "tc-mission-control",
  elementClass: TcMissionControl,
  react: React,
  events: {
    onTcFilterChange: "tc-filter-change" as EventName<CustomEvent<MissionFilterChange>>,
    onTcSelect: "tc-select" as EventName<CustomEvent<{ agent: TreeAgent }>>,
    onTcOpen: "tc-open" as EventName<CustomEvent<LanesOpen>>,
  },
});
type RawProps = React.ComponentProps<typeof RawMissionControl>;
type Owned = "heading" | "filter" | "resolver" | "decide" | "selectable" | "openable" | "onTcFilterChange" | "onTcSelect" | "onTcOpen" | "onSelect" | "children";
export type MissionControlProps = Omit<RawProps, Owned> & {
  /** The heading (default "Mission control") */
  title?: string;
  /** Which agents show: "all", "running", "waiting" or "failed". Controlled when defined */
  filter?: MissionFilter;
  /** The filter at first when uncontrolled – "all" by default */
  defaultFilter?: MissionFilter;
  /** Called with the new filter */
  onFilterChange?: (filter: MissionFilter) => void;
  /** Tree view: a click on an agent card – the cards are buttons when given */
  onSelectAgent?: (agent: TreeAgent) => void;
  /** Tree view: an answer from the tree's "needs you" or "failed" window; it may return a promise */
  onResolve?: TcMissionControl["resolver"];
  /** Lanes view: "Open" in a task's details – shown when given */
  onOpenTask?: (task: LaneTask) => void;
  /** A decision on the side was answered; it may return a promise */
  onDecide?: TcMissionControl["decide"];
};

export function MissionControl({ title, filter, defaultFilter = "all", onFilterChange, onSelectAgent, onResolve, onOpenTask, onDecide, ...props }: MissionControlProps) {
  const f = useControlled(filter, defaultFilter, onFilterChange);
  return h(RawMissionControl, {
    ...props,
    heading: title ?? "Mission control",
    filter: f.value,
    selectable: !!onSelectAgent,
    openable: !!onOpenTask,
    resolver: onResolve,
    decide: onDecide,
    onTcFilterChange: (e: CustomEvent<MissionFilterChange>) => f.handler(e.detail.filter, e),
    onTcSelect: (e: CustomEvent<{ agent: TreeAgent }>) => onSelectAgent?.(e.detail.agent),
    onTcOpen: (e: CustomEvent<LanesOpen>) => onOpenTask?.(e.detail.task),
  });
}
