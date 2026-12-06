import * as React from "react";
import { type CalendarCategoriesChange, type CalendarSelectedChange } from "../calendar-heatmap";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawCalendarHeatmap } from "./raw/calendar-heatmap";

export type { CalendarCategoriesChange, CalendarColorBy, CalendarDay, CalendarLayout, CalendarSelectedChange } from "../calendar-heatmap";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";

type RawProps = React.ComponentProps<typeof RawCalendarHeatmap>;
type Owned = "heading" | "view" | "categories" | "selected" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcCategoriesChange" | "onTcSelectedChange" | "children";
export type CalendarHeatmapProps = Omit<RawProps, Owned> & ChartPeriodProps & {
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
  /** With colorBy="category": the categories shown – controlled when given */
  categories?: string[];
  /** The categories shown on mount when `categories` isn't controlled; all of them when left out */
  defaultCategories?: string[];
  /** A category was toggled in the legend */
  onCategoriesChange?: (categories: string[]) => void;
  /** The selected day, "YYYY-MM-DD" – controlled when given (null for none) */
  selected?: string | null;
  /** The day selected on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A day was selected or cleared; `value` is its total (null when it has no data) */
  onSelectedChange?: (selected: string | null, value?: number | null) => void;
};

export function CalendarHeatmap({ title, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, categories, defaultCategories, onCategoriesChange, selected, defaultSelected = null, onSelectedChange, ...props }: CalendarHeatmapProps) {
  const value = React.useRef<number | null | undefined>(undefined);
  const report = React.useCallback((next: string | null) => onSelectedChange?.(next, value.current), [onSelectedChange]);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? report : undefined);
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  const c = useControlled<string[] | undefined>(categories, defaultCategories, onCategoriesChange as ((next: string[] | undefined) => void) | undefined);
  return h(RawCalendarHeatmap, {
    ...props,
    heading: title ?? "",
    view: v.value,
    categories: c.value,
    selected: s.value,
    onTcSelectedChange: (e: CustomEvent<CalendarSelectedChange>) => {
      value.current = e.detail.value;
      s.handler(e.detail.selected, e);
    },
    onTcCategoriesChange: (e: CustomEvent<CalendarCategoriesChange>) => c.handler(e.detail.categories, e),
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    currentPeriod: p.currentPeriod,
    onTcPeriodChange: p.onTcPeriodChange,
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
  });
}
