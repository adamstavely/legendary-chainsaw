import * as React from "react";
import type { ChoroplethRegionSelect } from "../choropleth-map";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawChoroplethMap } from "./raw/choropleth-map";

export type { ChoroplethRegionSelect } from "../choropleth-map";
export type { GeoFeature, GeoFeatureCollection, GeoInput, ProjectionName } from "../internal/geo";
export type { StepMethod, StepScale } from "../internal/map-kit";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";

type RawProps = React.ComponentProps<typeof RawChoroplethMap>;
type Owned = "heading" | "view" | "selected" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcRegionSelect" | "children";
export type ChoroplethMapProps = Omit<RawProps, Owned> & ChartPeriodProps & {
  /** The heading, and the map's name */
  title?: string;
  /** The selected region's id – controlled when given (null for none) */
  selected?: string | null;
  /** The region selected on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A region was selected or cleared: its id (null when cleared), with its name and value */
  onRegionSelect?: (selected: string | null, detail: ChoroplethRegionSelect) => void;
  /** The map or the table – controlled when given */
  view?: ChartView;
  /** The view on mount when `view` isn't controlled */
  defaultView?: ChartView;
  /** View table or View as chart was picked in the ⋮ menu */
  onViewChange?: (view: ChartView) => void;
  /** The pointer or keyboard moved to a region (null: off them) */
  onMarkHover?: (event: ChartEvent | null) => void;
  /** A region was clicked, or picked with Enter or Space */
  onMarkClick?: (event: ChartEvent) => void;
};

export function ChoroplethMap({ title, selected, defaultSelected = null, onRegionSelect, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, ...props }: ChoroplethMapProps) {
  const last = React.useRef<ChoroplethRegionSelect>({ selected: null, region: null, value: null });
  const report = React.useCallback((next: string | null) => onRegionSelect?.(next, last.current), [onRegionSelect]);
  const s = useControlled<string | null>(selected, defaultSelected, onRegionSelect ? report : undefined);
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  return h(RawChoroplethMap, {
    ...props,
    heading: title ?? "",
    selected: s.value,
    view: v.value,
    onTcRegionSelect: (e: CustomEvent<ChoroplethRegionSelect>) => {
      last.current = e.detail;
      s.handler(e.detail.selected, e);
    },
    onTcViewChange: (e: CustomEvent<ChartViewChange>) => v.handler(e.detail.view, e),
    currentPeriod: p.currentPeriod,
    onTcPeriodChange: p.onTcPeriodChange,
    onTcMarkHover: onMarkHover ? (e: CustomEvent<ChartMarkHover>) => onMarkHover(e.detail.event) : undefined,
    onTcMarkClick: onMarkClick ? (e: CustomEvent<ChartMarkClick>) => onMarkClick(e.detail.event) : undefined,
  });
}
