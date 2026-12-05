import * as React from "react";
import { type BurnItem, type BurnOpen, type BurnSort, type BurnSortChange } from "../budget-burn";
import { h, useControlled } from "./internal";
import { RawBudgetBurn } from "./raw/budget-burn";

export type { BurnItem, BurnPace, BurnSort } from "../budget-burn";

type RawProps = React.ComponentProps<typeof RawBudgetBurn>;
type Owned = "heading" | "sort" | "onTcSortChange" | "onTcOpen" | "children";
export type BudgetBurnProps = Omit<RawProps, Owned> & {
  /** The heading, and the list's name */
  title?: string;
  /** The sort – controlled when given */
  sort?: BurnSort;
  /** The sort on mount when `sort` isn't controlled */
  defaultSort?: BurnSort;
  /** The sort was changed */
  onSortChange?: (sort: BurnSort) => void;
  /** A row was opened */
  onOpen?: (id: string, item: BurnItem) => void;
};

export function BudgetBurn({ title, sort, defaultSort = "budget", onSortChange, onOpen, ...props }: BudgetBurnProps) {
  const s = useControlled<BurnSort>(sort, defaultSort, onSortChange);
  return h(RawBudgetBurn, {
    ...props,
    heading: title ?? "Budget burn",
    sort: s.value,
    onTcSortChange: (e: CustomEvent<BurnSortChange>) => s.handler(e.detail.sort, e),
    onTcOpen: (e: CustomEvent<BurnOpen>) => onOpen?.(e.detail.id, e.detail.item),
  });
}
