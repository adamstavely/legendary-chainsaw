import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcAgentHandoff, type AgentHandoffItemSelectedChange, type AgentHandoffLink, type AgentHandoffLogExpandedChange, type AgentHandoffQueueItem, type AgentHandoffSelectedChange } from "../agent-handoff";
import { h, useControlled } from "./internal";

export type { AgentHandoffItemSelectedChange, AgentHandoffLabels, AgentHandoffLink, AgentHandoffLogEntry, AgentHandoffLogExpandedChange, AgentHandoffQueue, AgentHandoffQueueItem, AgentHandoffSelectedChange, AgentHandoffStatus, AgentHandoffStep, AgentHandoffView } from "../agent-handoff";
export { agentHandoffId, defaultAgentHandoffLabels } from "../agent-handoff";

const RawAgentHandoff = createComponent({
  tagName: "tc-agent-handoff",
  elementClass: TcAgentHandoff,
  react: React,
  events: {
    onTcSelectedChange: "tc-selected-change" as EventName<CustomEvent<AgentHandoffSelectedChange>>,
    onTcItemSelectedChange: "tc-item-selected-change" as EventName<CustomEvent<AgentHandoffItemSelectedChange>>,
    onTcLogExpandedChange: "tc-log-expanded-change" as EventName<CustomEvent<AgentHandoffLogExpandedChange>>,
  },
});
type RawProps = React.ComponentProps<typeof RawAgentHandoff>;
type Owned = "heading" | "selected" | "itemSelected" | "logExpanded" | "onTcSelectedChange" | "onTcItemSelectedChange" | "onTcLogExpandedChange" | "children";
export type AgentHandoffProps = Omit<RawProps, Owned> & {
  /** The heading; by default "Agent handoffs" */
  title?: string;
  /** The open handoff's id – controlled when given */
  selected?: string | null;
  /** The open handoff on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A handoff was opened or closed */
  onSelectedChange?: (selected: string | null, handoff: AgentHandoffLink | null) => void;
  /** The picked queue item's id – controlled when given */
  itemSelected?: string | null;
  /** The picked queue item on mount when `itemSelected` isn't controlled */
  defaultItemSelected?: string | null;
  /** A queue's item was picked or cleared */
  onItemSelectedChange?: (itemSelected: string | null, item: AgentHandoffQueueItem | null) => void;
  /** Whether the run log is open – controlled when given */
  logExpanded?: boolean;
  /** Whether the run log starts open when `logExpanded` isn't controlled */
  defaultLogExpanded?: boolean;
  /** The run log was opened or closed */
  onLogExpandedChange?: (logExpanded: boolean) => void;
};

export function AgentHandoff({ title, selected, defaultSelected = null, onSelectedChange, itemSelected, defaultItemSelected = null, onItemSelectedChange, logExpanded, defaultLogExpanded = false, onLogExpandedChange, ...props }: AgentHandoffProps) {
  const s = useControlled<string | null>(selected, defaultSelected, undefined);
  const i = useControlled<string | null>(itemSelected, defaultItemSelected, undefined);
  const l = useControlled<boolean>(logExpanded, defaultLogExpanded, onLogExpandedChange);
  return h(RawAgentHandoff, {
    ...props,
    heading: title ?? "Agent handoffs",
    selected: s.value,
    itemSelected: i.value,
    logExpanded: l.value,
    onTcLogExpandedChange: (e: CustomEvent<AgentHandoffLogExpandedChange>) => l.handler(e.detail.logExpanded, e),
    onTcItemSelectedChange: (e: CustomEvent<AgentHandoffItemSelectedChange>) => {
      i.handler(e.detail.itemSelected, e);
      onItemSelectedChange?.(e.detail.itemSelected, e.detail.item);
    },
    onTcSelectedChange: (e: CustomEvent<AgentHandoffSelectedChange>) => {
      s.handler(e.detail.selected, e);
      onSelectedChange?.(e.detail.selected, e.detail.handoff);
    },
  });
}
