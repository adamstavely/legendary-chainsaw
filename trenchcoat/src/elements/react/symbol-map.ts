import * as React from "react";
import type { SymbolMapPointSelect } from "../symbol-map";
import type { ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
import type { ChartEvent } from "../internal/chart/types";
import { h, useChartPeriod, useControlled, type ChartPeriodProps } from "./internal";
import { RawSymbolMap } from "./raw/symbol-map";

export type { SymbolMapPointSelect } from "../symbol-map";
export type { GeoFeature, GeoFeatureCollection, GeoInput, ProjectionName } from "../internal/geo";
export type { SymbolShape } from "../internal/map-kit";
export type { ChartLabels, ChartMarkClick, ChartMarkHover, ChartView, ChartViewChange } from "../internal/chart/element";
export type { ChartEvent } from "../internal/chart/types";

type RawProps = React.ComponentProps<typeof RawSymbolMap>;
type Owned = "heading" | "view" | "selected" | "onTcViewChange" | "currentPeriod" | "onTcPeriodChange" | "onTcMarkHover" | "onTcMarkClick" | "onTcPointSelect" | "children";
export type SymbolMapProps = Omit<RawProps, Owned> & ChartPeriodProps & {
  /** The heading, and the map's name */
  title?: string;
  /** The selected symbol's key (its name) – controlled when given (null for none) */
  selected?: string | null;
  /** The symbol selected on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A symbol was selected or its card closed: its key (null when cleared), with its row */
  onPointSelect?: (selected: string | null, detail: SymbolMapPointSelect) => void;
  /** The map or the table – controlled when given */
  view?: ChartView;
  /** The view on mount when `view` isn't controlled */
  defaultView?: ChartView;
  /** View table or View as chart was picked in the ⋮ menu */
  onViewChange?: (view: ChartView) => void;
  /** The pointer or keyboard moved to a symbol (null: off them) */
  onMarkHover?: (event: ChartEvent | null) => void;
  /** A symbol was clicked, or picked with Enter or Space */
  onMarkClick?: (event: ChartEvent) => void;
};

export function SymbolMap({ title, selected, defaultSelected = null, onPointSelect, view, defaultView = "chart", onViewChange, period, defaultPeriod, onPeriodChange, onMarkHover, onMarkClick, ...props }: SymbolMapProps) {
  const last = React.useRef<SymbolMapPointSelect>({ selected: null, point: null });
  const report = React.useCallback((next: string | null) => onPointSelect?.(next, last.current), [onPointSelect]);
  const s = useControlled<string | null>(selected, defaultSelected, onPointSelect ? report : undefined);
  const v = useControlled<ChartView>(view, defaultView, onViewChange);
  const p = useChartPeriod({ period, defaultPeriod, onPeriodChange });
  return h(RawSymbolMap, {
    ...props,
    heading: title ?? "",
    selected: s.value,
    view: v.value,
    onTcPointSelect: (e: CustomEvent<SymbolMapPointSelect>) => {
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
