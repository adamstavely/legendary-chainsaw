import * as React from "react";
import { type SparklinePointFocus } from "../sparkline";
import { h } from "./internal";
import { RawSparkline } from "./raw/sparkline";

export type { SparklinePointFocus, SparklineTone, SparklineType } from "../sparkline";

type RawProps = React.ComponentProps<typeof RawSparkline>;
type Owned = "onTcPointFocus" | "children";
export type SparklineProps = Omit<RawProps, Owned> & {
  /** A point was stepped to or pointed at, in interactive mode */
  onPointFocus?: (index: number, value: number | null, label?: string) => void;
};

export function Sparkline({ onPointFocus, ...props }: SparklineProps) {
  return h(RawSparkline, {
    ...props,
    onTcPointFocus: (e: CustomEvent<SparklinePointFocus>) => onPointFocus?.(e.detail.index, e.detail.value, e.detail.label),
  });
}
