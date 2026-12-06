import * as React from "react";
import { type CommitExpandedChange, type CommitSelectedChange } from "../commit-history";
import { h, useControlled } from "./internal";
import { RawCommitHistory } from "./raw/commit-history";

export type { CommitItem, CommitChecks, CommitHistoryLabels, CommitSelectedChange, CommitExpandedChange, CommitCompare, CommitOpen, CommitCopy, CommitLoadMore } from "../commit-history";
export { defaultCommitHistoryLabels } from "../commit-history";

type RawProps = React.ComponentProps<typeof RawCommitHistory>;
type Owned = "heading" | "selected" | "expanded" | "onTcSelectedChange" | "onTcExpandedChange" | "children";
export type CommitHistoryProps = Omit<RawProps, Owned> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The hashes picked for comparing – controlled when given */
  selected?: string[];
  /** At first, when `selected` isn't controlled */
  defaultSelected?: string[];
  /** A commit was picked or unpicked */
  onSelectedChange?: (selected: string[]) => void;
  /** The open merges' hashes – controlled when given */
  expanded?: string[];
  /** At first, when `expanded` isn't controlled */
  defaultExpanded?: string[];
  /** A merge opened or closed */
  onExpandedChange?: (expanded: string[]) => void;
};

const NONE: string[] = [];

/** The commits on a branch, newest first and grouped by day, with checks, refs, copyable hashes, merges that fold, picking two to compare, and Load more. */
export function CommitHistory({ title = "Commits", selected, defaultSelected = NONE, onSelectedChange, expanded, defaultExpanded = NONE, onExpandedChange, ...props }: CommitHistoryProps) {
  const s = useControlled<string[]>(selected, defaultSelected, onSelectedChange);
  const x = useControlled<string[]>(expanded, defaultExpanded, onExpandedChange);
  return h(RawCommitHistory, {
    ...props,
    heading: title,
    selected: s.value,
    expanded: x.value,
    onTcSelectedChange: (e: CustomEvent<CommitSelectedChange>) => s.handler(e.detail.selected, e),
    onTcExpandedChange: (e: CustomEvent<CommitExpandedChange>) => x.handler(e.detail.expanded, e),
  });
}
