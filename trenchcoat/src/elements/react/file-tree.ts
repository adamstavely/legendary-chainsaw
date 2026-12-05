import * as React from "react";
import { type FileTreeExpandedChange, type FileTreeNode, type FileTreeQueryChange, type FileTreeSelectedChange } from "../file-tree";
import { h, useControlled } from "./internal";
import { RawFileTree } from "./raw/file-tree";

export type { FileTreeAction, FileTreeActionItem, FileTreeExpandedChange, FileTreeLabels, FileTreeLoad, FileTreeNode, FileTreeOpen, FileTreeQueryChange, FileTreeSearch, FileTreeSelectedChange, FileTreeStatus } from "../file-tree";
export { defaultFileTreeLabels, fileTreeFromPaths } from "../file-tree";

type RawProps = React.ComponentProps<typeof RawFileTree>;
type Owned = "heading" | "selected" | "expanded" | "query" | "onTcSelectedChange" | "onTcExpandedChange" | "onTcQueryChange" | "children";
export type FileTreeProps = Omit<RawProps, Owned> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The chosen file's path – controlled when given */
  selected?: string | null;
  /** The chosen file at first, when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** Another file was chosen */
  onSelectedChange?: (selected: string | null, node?: FileTreeNode) => void;
  /** The open folders' paths – controlled when given */
  expanded?: string[];
  /** The folders open at first, when `expanded` isn't controlled */
  defaultExpanded?: string[];
  /** A folder opened or closed */
  onExpandedChange?: (expanded: string[]) => void;
  /** The filter's text – controlled when given */
  query?: string;
  /** The filter's text at first, when `query` isn't controlled */
  defaultQuery?: string;
  /** The filter's text changed */
  onQueryChange?: (query: string) => void;
};

export function FileTree({ title = "Files", selected, defaultSelected = null, onSelectedChange, expanded, defaultExpanded = [], onExpandedChange, query, defaultQuery = "", onQueryChange, ...props }: FileTreeProps) {
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange);
  const e = useControlled<string[]>(expanded, defaultExpanded, onExpandedChange);
  const q = useControlled<string>(query, defaultQuery, onQueryChange);
  return h(RawFileTree, {
    ...props,
    heading: title,
    selected: s.value,
    expanded: e.value,
    query: q.value,
    onTcSelectedChange: (ev: CustomEvent<FileTreeSelectedChange>) => s.handler(ev.detail.selected, ev),
    onTcExpandedChange: (ev: CustomEvent<FileTreeExpandedChange>) => e.handler(ev.detail.expanded, ev),
    onTcQueryChange: (ev: CustomEvent<FileTreeQueryChange>) => q.handler(ev.detail.query, ev),
  });
}
