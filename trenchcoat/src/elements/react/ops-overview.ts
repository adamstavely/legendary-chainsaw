import * as React from "react";
import { type OpsAction, type OpsTile } from "../ops-overview";
import { h } from "./internal";
import { RawOpsOverview } from "./raw/ops-overview";

export type { OpsAction, OpsHealth, OpsTile, OpsTone } from "../ops-overview";
export { defaultOpsHealthLabels } from "../ops-overview";

type RawProps = React.ComponentProps<typeof RawOpsOverview>;
type Owned = "heading" | "onTcAction" | "children";
export type OpsOverviewProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** An actionable tile was pressed */
  onAction?: (id: string, tile: OpsTile) => void;
};

export function OpsOverview({ title, onAction, ...props }: OpsOverviewProps) {
  return h(RawOpsOverview, {
    ...props,
    heading: title ?? "Overview",
    onTcAction: (e: CustomEvent<OpsAction>) => onAction?.(e.detail.id, e.detail.tile),
  });
}
