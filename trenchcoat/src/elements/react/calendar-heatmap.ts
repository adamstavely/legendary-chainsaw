import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcCalendarHeatmap, type CalendarCategoriesChange } from "../calendar-heatmap";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useControlled } from "./internal";

export type { CalendarCategoriesChange, CalendarColorBy, CalendarDay } from "../calendar-heatmap";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";

const RawCalendarHeatmap = createComponent({
  tagName: "tc-calendar-heatmap",
  elementClass: TcCalendarHeatmap,
  react: React,
  events: {
    onTcViewChange: "tc-view-change" as EventName<CustomEvent<ChartViewChange>>,
    onTcMarkHover: "tc-mark-hover" as EventName<CustomEvent<ChartMarkHover>>,
    onTcMarkClick: "tc-mark-click" as EventName<CustomEvent<ChartMarkClick>>,
    onTcCategoriesChange: "tc-categories-change" as EventName<CustomEvent<CalendarCategoriesChange>>,
  },
});
type RawProps = React.ComponentProps<typeof RawCalendarHeatmap>;
type Owned = "heading" | "view" | "categories" | "onTcViewChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcCategoriesChange" | "children";
export type CalendarHeatmapProps = Omit<RawProps, Owned> & {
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
};

export function CalendarHeatmap({ title, view, defaultView = "chart", onViewChange, onMarkHover, onMarkClick, categories, defaultCategories, onCategoriesChange, ...props }: CalendarHeatmapProps) {
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const c = useControlled<string[] | undefined>(categories, defaultCategories, onCategoriesChange as ((next: string[] | undefined) => void) | undefined);
  return h(RawCalendarHeatmap, {
    ...props,
    heading: title ?? "",
    view: v.value,
    categories: c.value,
    onTcCategoriesChange: (e: CustomEvent<CalendarCategoriesChange>) => c.handler(e.detail.categories, e),
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
  });
}
