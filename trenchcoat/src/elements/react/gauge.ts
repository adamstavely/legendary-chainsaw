import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcGauge, type GaugePartChange, type GaugeValueChange } from "../gauge";
import type { GaugePart } from "../internal/gauge-parts";
import { h, useControlled } from "./internal";

export type { GaugeBand, GaugeMetric, GaugePart, GaugePartChange, GaugeTone, GaugeValueChange, GaugeVariant } from "../gauge";

const RawGauge = createComponent({
  tagName: "tc-gauge",
  elementClass: TcGauge,
  react: React,
  events: {
    onTcValueChange: "tc-value-change" as EventName<CustomEvent<GaugeValueChange>>,
    onTcSelectedChange: "tc-selected-change" as EventName<CustomEvent<GaugePartChange>>,
  },
});
type RawProps = React.ComponentProps<typeof RawGauge>;
type Owned = "value" | "selected" | "onTcValueChange" | "onTcSelectedChange";
export type GaugeProps = Omit<RawProps, Owned> & {
  /** The value – controlled when given */
  value?: number;
  /** The value on mount when `value` isn't controlled */
  defaultValue?: number;
  /** The value was moved, when editable */
  onValueChange?: (value: number) => void;
  /** With variant="segments": the selected part's id – controlled when given (null for none) */
  selected?: string | null;
  /** The part selected on mount when `selected` isn't controlled */
  defaultSelected?: string | null;
  /** A part was selected or cleared; `item` is the part */
  onSelectedChange?: (selected: string | null, item?: GaugePart) => void;
  /** Content at the foot of the card, under the dial: a split bar, more rows */
  children?: React.ReactNode;
};

export function Gauge({ value, defaultValue = 0, onValueChange, selected, defaultSelected = null, onSelectedChange, ...props }: GaugeProps) {
  const s = useControlled<number>(value, defaultValue, onValueChange, { ownEvents: true });
  const item = React.useRef<GaugePart | undefined>(undefined);
  const report = React.useCallback((next: string | null) => onSelectedChange?.(next, item.current), [onSelectedChange]);
  const p = useControlled<string | null>(selected, defaultSelected, onSelectedChange ? report : undefined, { ownEvents: true });
  return h(RawGauge, {
    ...props,
    value: s.value,
    selected: p.value,
    onTcValueChange: (e: CustomEvent<GaugeValueChange>) => s.handler(e.detail.value, e),
    onTcSelectedChange: (e: CustomEvent<GaugePartChange>) => {
      item.current = e.detail.item;
      p.handler(e.detail.selected, e);
    },
  });
}
