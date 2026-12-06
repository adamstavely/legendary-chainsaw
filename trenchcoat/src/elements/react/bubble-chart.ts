import * as React from "react";
import { type BubbleGroupsChange } from "../bubble-chart";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawBubbleChart } from "./raw/bubble-chart";

export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";
export type { BubbleGroupsChange, BubbleStat, BubbleTrend } from "../bubble-chart";

type RawProps = React.ComponentProps<typeof RawBubbleChart>;
type Owned = "heading" | "view" | "groups" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcGroupsChange" | "children";
export type BubbleChartProps = Omit<RawProps, Owned> & ChartPeriodProps & {
  /** The heading, and the chart's name */
  title?: string;
  /** The chart or the table – controlled when given */
  view?: ChartView;
  /** The view on mount when `view` isn't controlled */
  defaultView?: ChartView;
  /** View table or View as chart was picked in the ⋮ menu */
  onViewChange?: (view: ChartView) => void;
  /** The pointer or keyboard moved to a mark (null: off them) */
  onMarkHover?: (event: ChartEvent | null) => void;
  /** A mark was clicked, or picked with Enter or Space */
  onMarkClick?: (event: ChartEvent) => void;
  /** The groups shown – controlled when given; by default all of them */
  groups?: string[];
  /** The groups shown on mount when `groups` isn't controlled; by default all of them */
  defaultGroups?: string[];
  /** A legend button hid or showed a group */
  onGroupsChange?: (groups: string[]) => void;
};

export function BubbleChart({ title, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, groups, defaultGroups, onGroupsChange, ...props }: BubbleChartProps) {
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  const g = useControlled<string[] | undefined>(groups, defaultGroups, onGroupsChange ? (next) => onGroupsChange(next ?? []) : undefined);
  return h(RawBubbleChart, {
    ...props,
    heading: title ?? "",
    view: v.value,
    groups: g.value,
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    currentPeriod: p.currentPeriod,
    onTcPeriodChange: p.onTcPeriodChange,
    onTcGroupsChange: (e: CustomEvent<BubbleGroupsChange>) => g.handler(e.detail.groups, e),
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
  });
}
