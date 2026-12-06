import * as React from "react";
import { type NlFilterItem, type NlFilterParse, type NlFilterParser, type NlFiltersChange } from "../nl-filter";
import { h, useControlled } from "./internal";
import { RawNlFilter } from "./raw/nl-filter";

export type { NlFilterItem, NlFilterField, NlFilterFieldType, NlFilterLabels, NlFilterOp, NlFilterParser, NlFiltersChange } from "../nl-filter";
export { defaultNlFilterLabels, nlFilterOps } from "../nl-filter";

type RawProps = React.ComponentProps<typeof RawNlFilter>;
type Owned = "submit" | "describe" | "heading" | "filters" | "parser" | "query" | "interpreted" | "onTcFiltersChange" | "onTcParse" | "children";
export type NlFilterProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** The filters – controlled when given: every change reports the next list through onFiltersChange */
  filters?: NlFilterItem[];
  /** The filters on mount when `filters` isn't controlled */
  defaultFilters?: NlFilterItem[];
  /** The filters changed – read from words, edited, added, removed or cleared */
  onFiltersChange?: (filters: NlFilterItem[], reason: NlFiltersChange["reason"]) => void;
  /** The words in the field. Left out (undefined), the element keeps what's typed */
  query?: string;
  /** The words the filters were read from. Left out (undefined), the element keeps the line a parse wrote */
  interpreted?: string;
  /** Reads the words into filters; Enter again (or unmounting) aborts `signal`. Reject to show the error */
  parse?: NlFilterParser;
  /** Enter was pressed on the words; return false to read them yourself and set `filters` */
  onParse?: (query: string) => boolean | void;
};

const NONE: NlFilterItem[] = [];

export function NlFilter({ title, query, interpreted, filters, defaultFilters = NONE, onFiltersChange, parse, onParse, ...props }: NlFilterProps) {
  const list = useControlled<NlFilterItem[]>(filters, defaultFilters, undefined);
  return h(RawNlFilter, {
    ...props,
    heading: title ?? "Filter",
    filters: list.value,
    parser: parse,
    // Set on every render by @lit/react, so only when given – an undefined would wipe what the element holds
    ...(query !== undefined ? { query } : {}),
    ...(interpreted !== undefined ? { interpreted } : {}),
    onTcFiltersChange: (e: CustomEvent<NlFiltersChange>) => {
      list.handler(e.detail.filters, e);
      onFiltersChange?.(e.detail.filters, e.detail.reason);
    },
    onTcParse: (e: CustomEvent<NlFilterParse>) => {
      if (onParse?.(e.detail.query) === false) e.preventDefault();
    },
  });
}
