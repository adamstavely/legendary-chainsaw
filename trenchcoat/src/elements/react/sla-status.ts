import * as React from "react";
import { type SlaPeriodChange } from "../sla-status";
import { h, useControlled } from "./internal";
import { RawSlaStatus } from "./raw/sla-status";

export type { SlaOutcome, SlaPeriodChange, SlaRow, SlaSplit } from "../sla-status";
export { defaultSlaLabels } from "../sla-status";

type RawProps = React.ComponentProps<typeof RawSlaStatus>;
type Owned = "heading" | "period" | "onTcPeriodChange" | "children";
export type SlaStatusProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** The period shown – controlled when given */
  period?: string;
  /** The period on mount when `period` isn't controlled */
  defaultPeriod?: string;
  /** A period was picked */
  onPeriodChange?: (period: string) => void;
};

export function SlaStatus({ title, period, defaultPeriod = "30d", onPeriodChange, ...props }: SlaStatusProps) {
  const p = useControlled<string>(period, defaultPeriod, onPeriodChange);
  return h(RawSlaStatus, {
    ...props,
    heading: title ?? "SLA performance",
    period: p.value,
    onTcPeriodChange: (e: CustomEvent<SlaPeriodChange>) => p.handler(e.detail.period, e),
  });
}
