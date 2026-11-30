import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcDiffViewer, type DiffViewerExpandedChange, type DiffViewerStepChange } from "../diff-viewer";
import { h, useControlled } from "./internal";

export type { DiffFile, DiffFileStatus, DiffStep, DiffViewerExpandedChange, DiffViewerLabels, DiffViewerStepChange } from "../diff-viewer";
export { defaultDiffViewerLabels, diffFileCounts, diffFileStatus } from "../diff-viewer";

const RawDiffViewer = createComponent({
  tagName: "tc-diff-viewer",
  elementClass: TcDiffViewer,
  react: React,
  events: {
    onTcExpandedChange: "tc-expanded-change" as EventName<CustomEvent<DiffViewerExpandedChange>>,
    onTcStepChange: "tc-step-change" as EventName<CustomEvent<DiffViewerStepChange>>,
  },
});
type RawProps = React.ComponentProps<typeof RawDiffViewer>;
export type DiffViewerProps = Omit<RawProps, "heading" | "expanded" | "step" | "onTcExpandedChange" | "onTcStepChange" | "children"> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The paths of the open files – controlled when given */
  expanded?: string[];
  /** The paths open at first, when `expanded` isn't controlled; unset opens the first `autoExpand` */
  defaultExpanded?: string[];
  /** A file was opened or closed */
  onExpandedChange?: (expanded: string[]) => void;
  /** With `steps`, the edit shown (its place in `steps`) – controlled when given */
  step?: number;
  /** With `steps`, the edit shown at first, when `step` isn't controlled (default 0) */
  defaultStep?: number;
  /** With `steps`, another edit was shown – by the buttons, the slider, the arrows or Play */
  onStepChange?: (step: number, id: string) => void;
};

export function DiffViewer({ title = "Changes", expanded, defaultExpanded, onExpandedChange, step, defaultStep = 0, onStepChange, ...props }: DiffViewerProps) {
  const v = useControlled<string[] | undefined>(expanded, defaultExpanded, onExpandedChange as ((next: string[] | undefined) => void) | undefined);
  const s = useControlled<number>(step, defaultStep, undefined);
  return h(RawDiffViewer, {
    ...props,
    heading: title,
    expanded: v.value,
    step: s.value,
    onTcExpandedChange: (e: CustomEvent<DiffViewerExpandedChange>) => v.handler(e.detail.expanded, e),
    onTcStepChange: (e: CustomEvent<DiffViewerStepChange>) => {
      onStepChange?.(e.detail.step, e.detail.id);
      s.handler(e.detail.step, e);
    },
  });
}
