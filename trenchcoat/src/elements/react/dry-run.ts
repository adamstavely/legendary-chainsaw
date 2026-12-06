import * as React from "react";
import type { DryRunExpandedChange, DryRunStatus, DryRunStatusChange } from "../dry-run";
import { h, useControlled } from "./internal";
import { RawDryRun } from "./raw/dry-run";

export type { DryRunEffect, DryRunField, DryRunKind, DryRunLabels, DryRunRunDetail, DryRunRunner, DryRunStatus } from "../dry-run";
export { defaultDryRunLabels } from "../dry-run";

type RawProps = React.ComponentProps<typeof RawDryRun>;
type Owned = "heading" | "status" | "expanded" | "onTcStatusChange" | "onTcExpandedChange" | "onTcResimulate" | "onTcEdit" | "onTcCancel" | "children";
export type DryRunProps = Omit<RawProps, Owned> & {
  /** The action, as the heading */
  title?: string;
  /** Where the dry run stands – controlled when given */
  status?: DryRunStatus;
  /** The status on mount when `status` isn't controlled */
  defaultStatus?: DryRunStatus;
  /** The status changed – "ran" after a run, "simulating" on Re-run simulation */
  onStatusChange?: (status: DryRunStatus) => void;
  /** The ids of the open effects – controlled when given */
  expanded?: string[];
  /** The open effects on mount when `expanded` isn't controlled */
  defaultExpanded?: string[];
  /** An effect opened or closed */
  onExpandedChange?: (expanded: string[]) => void;
  /** Re-run simulation was pressed; return false to keep the status as it is */
  onResimulate?: () => boolean | void;
  /** Edit was pressed */
  onEdit?: () => void;
  /** Cancel was pressed */
  onDismiss?: () => void;
};

const NONE: string[] = [];

/** A dry run: an action's simulated effects grouped by kind, with warnings, totals and Run for real. */
export function DryRun({ title, status, defaultStatus = "ready", onStatusChange, expanded, defaultExpanded = NONE, onExpandedChange, onResimulate, onEdit, onDismiss, ...props }: DryRunProps) {
  const s = useControlled<DryRunStatus>(status, defaultStatus, onStatusChange);
  const x = useControlled<string[]>(expanded, defaultExpanded, onExpandedChange);
  return h(RawDryRun, {
    ...props,
    heading: title ?? "Dry run",
    status: s.value,
    expanded: x.value,
    onTcStatusChange: (e: CustomEvent<DryRunStatusChange>) => s.handler(e.detail.status, e),
    onTcExpandedChange: (e: CustomEvent<DryRunExpandedChange>) => x.handler(e.detail.expanded, e),
    onTcResimulate: (e: CustomEvent<null>) => {
      if (onResimulate?.() === false) e.preventDefault();
    },
    onTcEdit: () => onEdit?.(),
    onTcCancel: () => onDismiss?.(),
  });
}
