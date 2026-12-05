import * as React from "react";
import { h } from "./internal";
import { RawCheckStatus } from "./raw/check-status";

export type { CheckCounts, CheckItem, CheckOpen, CheckRetry, CheckState, CheckStatusLabels } from "../check-status";
export { countChecks, defaultCheckStatusLabels, overallCheckState } from "../check-status";

type RawProps = React.ComponentProps<typeof RawCheckStatus>;
export type CheckStatusProps = Omit<RawProps, "heading" | "children"> & {
  /** The heading */
  title?: string;
};

export function CheckStatus({ title, ...props }: CheckStatusProps) {
  return h(RawCheckStatus, { ...props, heading: title ?? "Checks" });
}
