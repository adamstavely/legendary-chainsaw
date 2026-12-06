import * as React from "react";
import { type CandlestickBrushChange } from "../candlestick-chart";
import type { XRange } from "../internal/chart/brush";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawCandlestickChart } from "./raw/candlestick-chart";

export type { CandlestickBrushChange, CandlestickLabels } from "../candlestick-chart";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";
export type { ChartAnnotation, ChartTrend, EventAnnotation, ForecastAnnotation, PeriodAnnotation } from "../internal/chart/annotations";

type RawProps = React.ComponentProps<typeof RawCandlestickChart>;
type Owned = "heading" | "view" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcBrush" | "children";
export type CandlestickChartProps = Omit<RawProps, Owned> & ChartPeriodProps & {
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
  /** A range of candles was picked (with `brush`), or cleared (null) */
  onBrush?: (range: XRange | null) => void;
};

export function CandlestickChart({ title, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, onBrush, ...props }: CandlestickChartProps) {
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  return h(RawCandlestickChart, {
    ...props,
    heading: title ?? "",
    view: v.value,
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    currentPeriod: p.currentPeriod,
    onTcPeriodChange: p.onTcPeriodChange,
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
    onTcBrush: onBrush ? (e: CustomEvent<CandlestickBrushChange>) => onBrush(e.detail.range) : undefined,
  });
}
