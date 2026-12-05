import * as React from "react";
import { type DiffTableDecisions, type DiffTableDecisionsChange } from "../diff-table";
import { h, useControlled } from "./internal";
import { RawDiffTable } from "./raw/diff-table";

export type {
  DiffTableColumn,
  DiffTableDecisions,
  DiffTableDecisionsChange,
  DiffTableEdit,
  DiffTableEditChange,
  DiffTableLabels,
  DiffTableRow,
  DiffTableVerdict,
} from "../diff-table";
export { defaultDiffTableLabels } from "../diff-table";

const NO_DECISIONS: DiffTableDecisions = {};

type RawProps = React.ComponentProps<typeof RawDiffTable>;
export type DiffTableProps = Omit<RawProps, "heading" | "decisions" | "onTcDecisionsChange" | "children"> & {
  /** The heading; an empty one draws no header */
  title?: string;
  /** The verdicts so far – controlled when given */
  decisions?: DiffTableDecisions;
  /** The verdicts to start with when uncontrolled */
  defaultDecisions?: DiffTableDecisions;
  /** Every decision, row, all or undo, with all verdicts so far */
  onDecisionsChange?: (decisions: DiffTableDecisions) => void;
};

export function DiffTable({ title, decisions, defaultDecisions = NO_DECISIONS, onDecisionsChange, ...props }: DiffTableProps) {
  const d = useControlled(decisions, defaultDecisions, onDecisionsChange);
  return h(RawDiffTable, {
    ...props,
    heading: title ?? "Proposed changes",
    decisions: d.value,
    onTcDecisionsChange: (e: CustomEvent<DiffTableDecisionsChange>) => d.handler(e.detail.decisions, e),
  });
}
