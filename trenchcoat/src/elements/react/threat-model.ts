import type * as React from "react";
import { h, useControlled } from "./internal";
import { RawThreatModel } from "./raw/threat-model";
import type { ThreatSelectedChangeDetail, ThreatStatusFilter, ThreatStatusFilterChangeDetail } from "../threat-model";

export type { ThreatElementKind, ThreatElement, ThreatBoundary, ThreatFlow, ThreatCategory, ThreatSeverity, ThreatStatus, ThreatStatusFilter, Threat, ThreatSelectedChangeDetail, ThreatStatusFilterChangeDetail } from "../threat-model";

type Wrapped = "heading" | "selected" | "statusFilter" | "onTcSelectedChange" | "onTcStatusFilterChange";

export type ThreatModelProps = Omit<React.ComponentProps<typeof RawThreatModel>, Wrapped> & {
  /** The card's title (default "Threat model") */
  title?: string;
  /** The picked threat's id, controlled – pair with onSelectedChange */
  selected?: string | null;
  /** The threat picked at first, uncontrolled */
  defaultSelected?: string | null;
  /** A threat was picked or cleared */
  onSelectedChange?: (selected: string | null) => void;
  /** Which threats show, by status, controlled */
  statusFilter?: ThreatStatusFilter;
  /** The status filter at first, uncontrolled (default "all") */
  defaultStatusFilter?: ThreatStatusFilter;
  /** The status filter changed */
  onStatusFilterChange?: (statusFilter: ThreatStatusFilter) => void;
};

/** A data-flow diagram of an AI feature: elements inside trust boundaries, the flows between them and the STRIDE threats on them */
export function ThreatModel({ title, selected, defaultSelected = null, onSelectedChange, statusFilter, defaultStatusFilter = "all", onStatusFilterChange, ...props }: ThreatModelProps) {
  const pick = useControlled<string | null>(selected, defaultSelected, onSelectedChange);
  const filter = useControlled<ThreatStatusFilter>(statusFilter, defaultStatusFilter, onStatusFilterChange);
  return h(RawThreatModel, {
    ...props,
    heading: title ?? "Threat model",
    selected: pick.value,
    statusFilter: filter.value,
    onTcSelectedChange: (e: CustomEvent<ThreatSelectedChangeDetail>) => pick.handler(e.detail.selected, e),
    onTcStatusFilterChange: (e: CustomEvent<ThreatStatusFilterChangeDetail>) => filter.handler(e.detail.statusFilter, e),
  });
}
