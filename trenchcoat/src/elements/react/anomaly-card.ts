import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import {
  TcAnomalyCard,
  type AnomalyAction,
  type AnomalyActionEvent,
  type AnomalyCause,
  type AnomalyEvidence,
  type AnomalyEvidenceOpen,
  type AnomalyStatus,
  type AnomalyStatusChange,
  type AnomalyTarget,
} from "../anomaly-card";
import { h, useControlled } from "./internal";

export type {
  AnomalyAction,
  AnomalyActionEvent,
  AnomalyCause,
  AnomalyConfidence,
  AnomalyEvidence,
  AnomalyEvidenceOpen,
  AnomalyLabels,
  AnomalyPoint,
  AnomalySegment,
  AnomalyStatus,
  AnomalyStatusChange,
  AnomalyTarget,
} from "../anomaly-card";

const RawAnomalyCard = createComponent({
  tagName: "tc-anomaly-card",
  elementClass: TcAnomalyCard,
  react: React,
  events: {
    onTcStatusChange: "tc-status-change" as EventName<CustomEvent<AnomalyStatusChange>>,
    onTcAction: "tc-action" as EventName<CustomEvent<AnomalyActionEvent>>,
    onTcInvestigate: "tc-investigate" as EventName<CustomEvent<AnomalyTarget>>,
    onTcEvidenceOpen: "tc-evidence-open" as EventName<CustomEvent<AnomalyEvidenceOpen>>,
  },
});
type RawProps = React.ComponentProps<typeof RawAnomalyCard>;
type Owned = "heading" | "status" | "onTcStatusChange" | "onTcAction" | "onTcInvestigate" | "onTcEvidenceOpen" | "children";
export type AnomalyCardProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** "open", "expected" or an action's status – controlled when given */
  status?: AnomalyStatus;
  /** The status on mount, when `status` isn't controlled */
  defaultStatus?: AnomalyStatus;
  /** Marked as expected, moved by an action, or back to open */
  onStatusChange?: (status: AnomalyStatus) => void;
  /** An action was pressed, or confirmed when it asks first, with the likely cause; return false to keep the card as it is */
  onAction?: (id: string, action: AnomalyAction, target: AnomalyCause | null) => boolean | void;
  /** Investigate was pressed, for the likely cause */
  onInvestigate?: (target: AnomalyCause | null) => void;
  /** An evidence row was opened */
  onEvidenceOpen?: (id: string, evidence: AnomalyEvidence) => void;
};

export function AnomalyCard({ title, status, defaultStatus = "open", onStatusChange, onAction, onInvestigate, onEvidenceOpen, ...props }: AnomalyCardProps) {
  const s = useControlled<AnomalyStatus>(status, defaultStatus, onStatusChange);
  return h(RawAnomalyCard, {
    ...props,
    heading: title ?? "Anomaly",
    status: s.value,
    onTcStatusChange: (e: CustomEvent<AnomalyStatusChange>) => s.handler(e.detail.status, e),
    onTcAction: onAction
      ? (e: CustomEvent<AnomalyActionEvent>) => {
          if (onAction(e.detail.id, e.detail.action, e.detail.target) === false) e.preventDefault();
        }
      : undefined,
    onTcInvestigate: onInvestigate ? (e: CustomEvent<AnomalyTarget>) => onInvestigate(e.detail.target) : undefined,
    onTcEvidenceOpen: onEvidenceOpen ? (e: CustomEvent<AnomalyEvidenceOpen>) => onEvidenceOpen(e.detail.id, e.detail.evidence) : undefined,
  });
}
