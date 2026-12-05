import * as React from "react";
import { type RunComparePick, type RunCompareView, type RunCompareViewChange } from "../run-compare";
import { h, useControlled } from "./internal";
import { RawRunCompare } from "./raw/run-compare";

export { alignRunSteps } from "../run-compare";
export type { RunComparePick, RunCompareRun, RunCompareStep, RunCompareStepRow, RunCompareStepStatus, RunCompareView } from "../run-compare";

type RawRunCompareProps = React.ComponentProps<typeof RawRunCompare>;

export type RunCompareProps = Omit<RawRunCompareProps, "heading" | "view" | "canPick" | "onTcViewChange" | "onTcPick"> & {
  /** The heading – e.g. the task both runs did */
  title?: string;
  /** The open tab. Controlled when defined; otherwise the component keeps it, starting from `defaultView` */
  view?: RunCompareView;
  /** The tab open at first when `view` isn't controlled */
  defaultView?: RunCompareView;
  /** Called with the tab the user picked, controlled or not */
  onViewChange?: (view: RunCompareView) => void;
  /** Shows "Use this" on each finished run */
  onPick?: (pick: RunComparePick) => void;
};

export function RunCompare({ title = "Compare runs", view, defaultView = "output", onViewChange, onPick, ...props }: RunCompareProps) {
  const v = useControlled<RunCompareView>(view, defaultView, onViewChange);
  return h(RawRunCompare, {
    ...props,
    heading: title,
    view: v.value,
    canPick: !!onPick,
    onTcViewChange: (e: CustomEvent<RunCompareViewChange>) => v.handler(e.detail.view, e),
    onTcPick: (e: CustomEvent<RunComparePick>) => onPick?.(e.detail),
  });
}
