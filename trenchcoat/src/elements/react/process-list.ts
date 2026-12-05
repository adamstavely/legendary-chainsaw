import * as React from "react";
import { type ProcessItem, type ProcessSelectedChange } from "../process-list";
import { h, useControlled } from "./internal";
import { RawProcessList } from "./raw/process-list";

export type { ProcessEvent, ProcessItem, ProcessListAction, ProcessListActionEvent, ProcessListLabels, ProcessOpen, ProcessSelectedChange, ProcessStatus } from "../process-list";
export { defaultProcessListLabels, formatUptime } from "../process-list";

type RawProps = React.ComponentProps<typeof RawProcessList>;
export type ProcessListProps = Omit<RawProps, "heading" | "selected" | "onTcSelectedChange" | "children"> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The selected row's id – controlled when given */
  selected?: string | null;
  /** The selected row at first, when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A row was pressed */
  onSelectedChange?: (selected: string | null, process: ProcessItem | null) => void;
};

export function ProcessList({ title = "Processes", selected, defaultSelected = null, onSelectedChange, ...props }: ProcessListProps) {
  const last = React.useRef<ProcessItem | null>(null);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? (next) => onSelectedChange(next, last.current) : undefined);
  return h(RawProcessList, {
    ...props,
    heading: title,
    selected: s.value,
    onTcSelectedChange: (e: CustomEvent<ProcessSelectedChange>) => {
      last.current = e.detail.process;
      s.handler(e.detail.selected, e);
    },
  });
}
