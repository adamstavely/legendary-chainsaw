import * as React from "react";
import { type RootCauseFailure, type RootCauseHypothesis, type RootCauseSelectedChange } from "../root-cause-tree";
import { h, useControlled } from "./internal";
import { RawRootCauseTree } from "./raw/root-cause-tree";

export type { RootCauseFailure, RootCauseGate, RootCauseHypothesis, RootCauseStatus } from "../root-cause-tree";
export { defaultRootCauseLabels } from "../root-cause-tree";

type RawProps = React.ComponentProps<typeof RawRootCauseTree>;
type Owned = "heading" | "selected" | "onTcSelectedChange" | "children";
export type RootCauseTreeProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** The node whose evidence is open – controlled when given (null for none) */
  selected?: string | null;
  /** The node open on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A node was opened or closed, with the hypothesis (or the failure) it belongs to */
  onSelectedChange?: (selected: string | null, node: RootCauseHypothesis | RootCauseFailure | null) => void;
};

export function RootCauseTree({ title, selected, defaultSelected = null, onSelectedChange, ...props }: RootCauseTreeProps) {
  const node = React.useRef<RootCauseHypothesis | RootCauseFailure | null>(null);
  const report = React.useCallback((next: string | null) => onSelectedChange?.(next, node.current), [onSelectedChange]);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? report : undefined);
  return h(RawRootCauseTree, {
    ...props,
    heading: title ?? "Root cause",
    selected: s.value,
    onTcSelectedChange: (e: CustomEvent<RootCauseSelectedChange>) => {
      node.current = e.detail.node;
      s.handler(e.detail.selected, e);
    },
  });
}
