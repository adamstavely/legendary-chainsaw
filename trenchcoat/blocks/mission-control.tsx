"use client";

import type { ComponentPropsWithoutRef, Ref } from "react";
import {
  MissionControl as TcMissionControl,
  type Look,
  type MissionAgent,
  type MissionDecision,
  type MissionEvent,
  type MissionFilter,
  type MissionLabels,
  type MissionLaneAgent,
  type MissionLaneTask,
  type MissionView,
} from "@adamstavely/trenchcoat/react";

/*
 * Mission Control – the home of an agent product: every agent at a glance. On top, what happened since you looked as
 * a small chart and a line in words; in the middle, who runs under whom in the library's Agent Tree (`view="tree"`,
 * from `root`) or every agent on its own lane of a live timeline in the library's Agent Lanes (`view="lanes"`, from
 * `agents` and `tasks`); on the side, what needs you in the library's Decision Inbox. One status filter – All,
 * Running, Waiting, Failed – applies to all three. Narrow, it stacks with what needs you first.
 * The block is the <tc-mission-control> element through `@adamstavely/trenchcoat/react` – the same component Angular, Vue and
 * plain HTML get. The look follows the nearest <LookProvider>, or the `look` prop.
 */

export type { MissionAgent, MissionDecision, MissionEvent, MissionFilter, MissionLabels, MissionLaneAgent, MissionLaneTask, MissionView } from "@adamstavely/trenchcoat/react";

type OwnProps = {
  /** The middle: "tree" – the Agent Tree from `root` (default) – or "lanes" – the Agent Lanes from `agents` and `tasks` */
  view?: MissionView;
  /** Tree view: the orchestrator, with its sub-agents as `children` */
  root?: MissionAgent;
  /** Lanes view: one lane per agent */
  agents?: MissionLaneAgent[];
  /** Lanes view: the agents' tasks */
  tasks?: MissionLaneTask[];
  /** Lanes view: how much time the timeline shows, in ms – 30 minutes by default */
  span?: number;
  /** What happened since you looked; `agentId` ties an event to an agent */
  events?: MissionEvent[];
  /** The decisions waiting on you; `agentId` ties one to the agent that asks */
  decisions?: MissionDecision[];
  /** Since when, epoch ms */
  since?: number;
  /** The end of the period, epoch ms */
  now?: number;
  /** Which agents show (controlled) */
  filter?: MissionFilter;
  /** The filter at first when uncontrolled – "all" by default */
  defaultFilter?: MissionFilter;
  /** Called with the new filter */
  onFilterChange?: (filter: MissionFilter) => void;
  /** Tree view: a click on an agent card */
  onSelectAgent?: (agent: MissionAgent) => void;
  /** Lanes view: approve or reject a waiting task; each may return a promise */
  onApprove?: (task: MissionLaneTask) => void | Promise<unknown>;
  onReject?: (task: MissionLaneTask) => void | Promise<unknown>;
  /** Lanes view: "Open" in a task's details – shown when given */
  onOpenTask?: (task: MissionLaneTask) => void;
  /** A decision on the side was answered; it may return a promise */
  onDecide?: (decision: MissionDecision, answer: "primary" | "secondary") => void | Promise<unknown>;
  /** The heading – "Mission control" by default */
  title?: string;
  /** Rename any of the words */
  labels?: Partial<MissionLabels>;
  /** "standard" or "clean"; unset follows the nearest LookProvider */
  look?: Look;
  className?: string;
  /** The root element – the <tc-mission-control> element */
  ref?: Ref<HTMLDivElement>;
};

export type MissionControlProps = Omit<ComponentPropsWithoutRef<"div">, keyof OwnProps> & OwnProps;

export function MissionControl({ view = "tree", root, agents = [], tasks = [], span = 30 * 60_000, events = [], decisions = [], since, now, filter, defaultFilter, onFilterChange, onSelectAgent, onApprove, onReject, onOpenTask, onDecide, title, labels, look, className, ref, ...rest }: MissionControlProps) {
  return (
    <TcMissionControl
      // The block's DOM props land on the element, its root
      {...(rest as object)}
      ref={ref as Ref<never>}
      className={["ui-mctl", className].filter(Boolean).join(" ")}
      look={look}
      view={view}
      {...(root ? { root } : {})}
      agents={agents}
      tasks={tasks}
      span={span}
      events={events}
      decisions={decisions}
      since={since}
      now={now}
      filter={filter}
      defaultFilter={defaultFilter}
      onFilterChange={onFilterChange}
      onSelectAgent={onSelectAgent}
      onApprove={onApprove}
      onReject={onReject}
      onOpenTask={onOpenTask}
      onDecide={onDecide}
      title={title}
      labels={labels ?? {}}
    />
  );
}
