import * as React from "react";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import type { TileGridMapSelect } from "../tile-grid-map";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawTileGridMap } from "./raw/tile-grid-map";

export type { TileGridCell, TileGridLayoutName, TileGridMapLabels, TileGridMapSelect, TileGridShape } from "../tile-grid-map";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";

type RawProps = React.ComponentProps<typeof RawTileGridMap>;
type Owned = "heading" | "selected" | "view" | "onTcRegionSelect" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "children";
export type TileGridMapProps = Omit<RawProps, Owned> & ChartPeriodProps & {
  /** The heading, and the map's name */
  title?: string;
  /** The selected region's id – controlled when given (null for none) */
  selected?: string | null;
  /** The region selected on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A region was selected or cleared; `detail` has its full name and value */
  onSelectedChange?: (selected: string | null, detail: TileGridMapSelect) => void;
  /** The chart or the table – controlled when given */
  view?: ChartView;
  /** The view on mount when `view` isn't controlled */
  defaultView?: ChartView;
  /** View table or View as chart was picked in the ⋮ menu */
  onViewChange?: (view: ChartView) => void;
  /** The pointer or keyboard moved to a tile (null: off them) */
  onMarkHover?: (event: ChartEvent | null) => void;
  /** A tile was clicked, or picked with Enter or Space */
  onMarkClick?: (event: ChartEvent) => void;
};

export function TileGridMap({ title, selected, defaultSelected = null, onSelectedChange, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, ...props }: TileGridMapProps) {
  const detail = React.useRef<TileGridMapSelect>({ selected: null, label: null, value: null });
  const report = React.useCallback((next: string | null) => onSelectedChange?.(next, detail.current), [onSelectedChange]);
  const s = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? report : undefined);
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  return h(RawTileGridMap, {
    ...props,
    heading: title ?? "",
    selected: s.value,
    view: v.value,
    onTcRegionSelect: (e: CustomEvent<TileGridMapSelect>) => {
      detail.current = e.detail;
      s.handler(e.detail.selected, e);
    },
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    currentPeriod: p.currentPeriod,
    onTcPeriodChange: p.onTcPeriodChange,
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
  });
}
