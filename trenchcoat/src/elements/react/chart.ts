import * as React from "react";
import { type ChartSpecCheck } from "../chart";
import { RawChart } from "./raw/chart";

export type { ChartSpecCheck } from "../chart";
export type { ChartSpec, SpecData, SpecIssue } from "../internal/chart/spec";

type RawProps = React.ComponentProps<typeof RawChart>;
export type ChartProps = Omit<RawProps, "onTcSpecCheck" | "children"> & {
  /** The spec was checked: valid, with its errors and warnings */
  onSpecCheck?: (check: ChartSpecCheck) => void;
};

export function Chart({ onSpecCheck, ...props }: ChartProps) {
  return React.createElement(RawChart, { ...props, onTcSpecCheck: onSpecCheck ? (e: CustomEvent<ChartSpecCheck>) => onSpecCheck(e.detail) : undefined });
}
