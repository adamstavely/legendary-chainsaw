import * as React from "react";
import {
  type ReleaseCompareEvent,
  type ReleaseFindingOpenEvent,
  type ReleasePromoteEvent,
  type ReleaseRollbackEvent,
} from "../configuration-release-control";
import { h } from "./internal";
import { RawConfigurationReleaseControl } from "./raw/configuration-release-control";

export type {
  ReleaseApproval,
  ReleaseChange,
  ReleaseCompareEvent,
  ReleaseEvidence,
  ReleaseFinding,
  ReleaseFindingOpenEvent,
  ReleasePromoteEvent,
  ReleaseRollback,
  ReleaseRollbackEvent,
  ReleaseStage,
  ReleaseSuite,
  ReleaseSuiteStatus,
  ReleaseVersion,
  ReleaseWaiver,
} from "../configuration-release-control";

type RawProps = React.ComponentProps<typeof RawConfigurationReleaseControl>;
type Owned = "heading" | "onTcPromote" | "onTcRollback" | "onTcCompare" | "onTcFindingOpen" | "children";
export type ConfigurationReleaseControlProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** Promote was confirmed: start the move. Call `event.preventDefault()` if it can't start, so the stage isn't marked "Requested" */
  onPromote?: (request: ReleasePromoteEvent, event: CustomEvent<ReleasePromoteEvent>) => void;
  /** Roll back was confirmed: start it. Call `event.preventDefault()` if it can't start, so the stage isn't marked "Requested" */
  onRollback?: (request: ReleaseRollbackEvent, event: CustomEvent<ReleaseRollbackEvent>) => void;
  /** Compare was pressed: open the full diff between the two versions */
  onCompare?: (versions: ReleaseCompareEvent) => void;
  /** A linked finding was pressed: open it */
  onOpenFinding?: (finding: ReleaseFindingOpenEvent["finding"]) => void;
};

export function ConfigurationReleaseControl({ title, onPromote, onRollback, onCompare, onOpenFinding, ...props }: ConfigurationReleaseControlProps) {
  return h(RawConfigurationReleaseControl, {
    ...props,
    heading: title ?? "Configuration release",
    onTcPromote: (e: CustomEvent<ReleasePromoteEvent>) => onPromote?.(e.detail, e),
    onTcRollback: (e: CustomEvent<ReleaseRollbackEvent>) => onRollback?.(e.detail, e),
    onTcCompare: (e: CustomEvent<ReleaseCompareEvent>) => onCompare?.(e.detail),
    onTcFindingOpen: (e: CustomEvent<ReleaseFindingOpenEvent>) => onOpenFinding?.(e.detail.finding),
  });
}
