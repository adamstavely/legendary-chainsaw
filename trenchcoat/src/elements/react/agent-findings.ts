import * as React from "react";
import { type AgentFinding, type AgentFindingsSelectedChange } from "../agent-findings";
import { h, useControlled } from "./internal";
import { RawAgentFindings } from "./raw/agent-findings";

export type { AgentFinding, AgentFindingSeverity, AgentFindingsAgent, AgentFindingsAgentFilterChange, AgentFindingsLabels, AgentFindingsLayout, AgentFindingsSelectedChange, AgentFindingsSeverityFilter, AgentFindingsSeverityFilterChange, AgentFindingsStatus } from "../agent-findings";
export { defaultAgentFindingsLabels } from "../agent-findings";

type RawProps = React.ComponentProps<typeof RawAgentFindings>;
type Owned = "heading" | "selected" | "onTcSelectedChange" | "children";
export type AgentFindingsProps = Omit<RawProps, Owned> & {
  /** The heading; by default "Agent findings" */
  title?: string;
  /** The open finding's id – controlled when given */
  selected?: string | null;
  /** The open finding on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A finding was opened or closed */
  onSelectedChange?: (selected: string | null, finding: AgentFinding | null) => void;
};

export function AgentFindings({ title, selected, defaultSelected = null, onSelectedChange, ...props }: AgentFindingsProps) {
  const s = useControlled<string | null>(selected, defaultSelected, undefined);
  return h(RawAgentFindings, {
    ...props,
    heading: title ?? "Agent findings",
    selected: s.value,
    onTcSelectedChange: (e: CustomEvent<AgentFindingsSelectedChange>) => {
      s.handler(e.detail.selected, e);
      onSelectedChange?.(e.detail.selected, e.detail.finding);
    },
  });
}
