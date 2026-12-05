import * as React from "react";
import { type PartialResultsCollapsedChange } from "../partial-results";
import { h, useControlled } from "./internal";
import { RawPartialResults } from "./raw/partial-results";

export type { PartialResultItem, PartialResultStatus, PartialResultsCollapsedChange, PartialResultsContinue, PartialResultsExport, PartialResultsLabels, PartialResultsRetry, PartialResultsVariant } from "../partial-results";
export { defaultPartialResultsLabels } from "../partial-results";

type RawProps = React.ComponentProps<typeof RawPartialResults>;
type Owned = "heading" | "collapsed" | "onTcCollapsedChange" | "children";
export type PartialResultsProps = Omit<RawProps, Owned> & {
  /** The heading; by default "Partial results" */
  title?: string;
  /** The reasons whose groups are closed – controlled when given */
  collapsed?: string[];
  /** The closed groups on mount when `collapsed` isn't controlled */
  defaultCollapsed?: string[];
  /** A group was opened or closed */
  onCollapsedChange?: (collapsed: string[]) => void;
};

const NONE: string[] = [];

export function PartialResults({ title, collapsed, defaultCollapsed = NONE, onCollapsedChange, ...props }: PartialResultsProps) {
  const s = useControlled<string[]>(collapsed, defaultCollapsed, onCollapsedChange);
  return h(RawPartialResults, {
    ...props,
    heading: title ?? "Partial results",
    collapsed: s.value,
    onTcCollapsedChange: (e: CustomEvent<PartialResultsCollapsedChange>) => s.handler(e.detail.collapsed, e),
  });
}
