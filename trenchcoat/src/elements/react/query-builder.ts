import * as React from "react";
import { emptyQuery, type QueryGroup, type QuerySubmit, type QueryValueChange } from "../query-builder";
import { h, useControlled } from "./internal";
import { RawQueryBuilder } from "./raw/query-builder";

export type { QueryCondition, QueryField, QueryFieldOption, QueryFieldType, QueryGroup, QueryNode, QueryOperator } from "../query-builder";
export { defaultQueryOperatorLabels, emptyQuery, queryOperators } from "../query-builder";

type RawProps = React.ComponentProps<typeof RawQueryBuilder>;
type Owned = "heading" | "value" | "defaultValue" | "onTcValueChange" | "onTcSubmit" | "children";
export type QueryBuilderProps = Omit<RawProps, Owned> & {
  /** The heading, and the builder's name */
  title?: string;
  /** The query tree – controlled when given */
  value?: QueryGroup;
  /** The query on mount when `value` isn't controlled */
  defaultValue?: QueryGroup;
  /** The query changed */
  onValueChange?: (value: QueryGroup) => void;
  /** Run was pressed, with the query string */
  onRun?: (value: QueryGroup, query: string) => void;
};

const EMPTY = emptyQuery();

export function QueryBuilder({ title, value, defaultValue = EMPTY, onValueChange, onRun, ...props }: QueryBuilderProps) {
  const v = useControlled<QueryGroup>(value, defaultValue, onValueChange);
  return h(RawQueryBuilder, {
    ...props,
    heading: title ?? "Query builder",
    value: v.value,
    onTcValueChange: (e: CustomEvent<QueryValueChange>) => v.handler(e.detail.value, e),
    onTcSubmit: (e: CustomEvent<QuerySubmit>) => onRun?.(e.detail.value, e.detail.query),
  });
}
