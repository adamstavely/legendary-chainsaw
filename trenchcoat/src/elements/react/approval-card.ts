import * as React from "react";
import {
  type ApprovalArgs,
  type ApprovalDeny,
  type ApprovalDetailsChange,
  type ApprovalEvidence,
  type ApprovalEvidenceSelect,
  type ApprovalGrantExpire,
  type ApprovalRequest,
  type ApprovalRequestsChange,
  type ApprovalRevoke,
  type ApprovalRunCancel,
  type ApprovalScopeAdjust,
  type ApprovalScope,
  type ApprovalScopeChange,
  type ApprovalStatus,
  type ApprovalStatusChange,
  type DenyReason,
} from "../approval-card";
import { h, isNode, useStaged } from "./internal";
import { RawApprovalCard } from "./raw/approval-card";

export type {
  ApprovalAgent,
  ApprovalArgs,
  ApprovalArgSchema,
  ApprovalBlastGroup,
  ApprovalBlastRadius,
  ApprovalExtrasLabels,
  ApprovalPayment,
  ApprovalPaymentItem,
  ApprovalReversibility,
  ApprovalRunCancel,
  ApprovalScopeAdjust,
  ApprovalArgsSchema,
  ApprovalConsequences,
  ApprovalDecision,
  ApprovalDiff,
  ApprovalDiffLine,
  ApprovalEvidence,
  ApprovalRequest,
  ApprovalRequestsChange,
  ApprovalRisk,
  ApprovalScope,
  ApprovalStackLabels,
  ApprovalStatus,
  DenyReason,
} from "../approval-card";
export { defaultApprovalExtrasLabels, defaultApprovalStackLabels } from "../approval-card";
/** React nodes in place of elements */
export type ApprovalDetail = {
  label: string;
  value: React.ReactNode;
  /** With `editableDetails`: false keeps this row read-only. Only text values can be edited */
  editable?: boolean;
};

type RawApprovalCardProps = React.ComponentProps<typeof RawApprovalCard>;
type Nodes = "heading" | "description" | "icon" | "details" | "preview" | "label" | "status" | "editable" | "scope" | "requests";
type Events = "onTcStatusChange" | "onTcDeny" | "onTcEdit" | "onTcExpire" | "onTcDetailsChange" | "onTcEvidenceSelect" | "onTcScopeChange" | "onTcRevoke" | "onTcGrantExpire" | "onTcRequestsChange" | "onTcScopeAdjust" | "onTcExecute" | "onTcCancel";
export type ApprovalCardProps = Omit<RawApprovalCardProps, Nodes | Events | "children"> & {
  /** The action, e.g. "Send campaign email" – with `requests`, the stack's heading ("Approvals" when empty) */
  title: string;
  /** One line of context below the title */
  description?: React.ReactNode;
  /** Icon in the header tile – defaults to a small shield */
  icon?: React.ReactNode;
  /** Key-value rows in the preview, e.g. To, Subject, Scheduled */
  details?: ApprovalDetail[];
  /** Anything to show above the details, e.g. a recipient list – children work too */
  preview?: React.ReactNode;
  /** The preview, when `preview` isn't given */
  children?: React.ReactNode;
  /** Small label on the gray tray above the card */
  label?: React.ReactNode;
  /** The status. Controlled when defined – the card then only asks for changes through `onStatusChange` */
  status?: ApprovalStatus;
  /** Starting status when `status` isn't controlled */
  defaultStatus?: ApprovalStatus;
  /**
   * Called with the new status whenever the card is approved, denied, sent back with a note or expires (controlled or
   * not). With `editableArgs`, an approve also passes the arguments as approved and whether the person changed them;
   * with `scopes`, the scope and when a timed approval ends; "changes-requested" passes the note
   */
  onStatusChange?: (status: ApprovalStatus, change?: { args?: ApprovalArgs; edited?: boolean; note?: string; scope?: ApprovalScope; until?: number }) => void;
  /** With `scopes`: the "How long" choice. Controlled when defined – changes come through `onScopeChange` */
  scope?: ApprovalScope;
  /** The starting choice when `scope` isn't controlled */
  defaultScope?: ApprovalScope;
  /** Called when a "How long" choice is picked */
  onScopeChange?: (scope: ApprovalScope) => void;
  /** Called when Revoke takes a timed or always approval back (the status goes back to "pending") */
  onRevoke?: (scope: ApprovalScope) => void;
  /** Called once when a timed approval runs out */
  onGrantExpire?: (until: number) => void;
  /** One agent run's requests: given, the card is their stack. Controlled when defined – decisions come back through `onRequestsChange` */
  requests?: ApprovalRequest[];
  /** The requests at first, when `requests` isn't controlled */
  defaultRequests?: ApprovalRequest[];
  /** Called with every request after the top one was decided, and the decision itself */
  onRequestsChange?: (requests: ApprovalRequest[], change: Omit<ApprovalRequestsChange, "requests">) => void;
  /** Called when the card is denied, by the user or by the countdown (`reason: "timeout"`) */
  onDeny?: (decision: { reason: DenyReason }) => void;
  /** Shows an "Edit" button */
  onEdit?: () => void;
  /** Called when the countdown runs out (onDeny is called too) */
  onExpire?: () => void;
  /**
   * With `editableDetails`, called with the rows after an argument is edited. Given, the rows are controlled – pass
   * them back as `details`; without it the card keeps the edits itself
   */
  onDetailsChange?: (details: ApprovalDetail[], change: { index: number; label: string; value: string }) => void;
  /** Called when an evidence chip without `href` is pressed */
  onEvidenceSelect?: (evidence: ApprovalEvidence, index: number) => void;
  /**
   * With `blastRadius`: called when "Adjust scope" is pressed. Return true to handle it yourself; otherwise, with
   * `allowChanges`, the card opens "Ask for changes" to say how
   */
  onScopeAdjust?: (change: ApprovalScopeAdjust) => boolean | void;
  /** With `executeIn`: called once when the delay after Approve runs out – run the action now */
  onExecute?: () => void;
  /** With `executeIn`: called when Cancel is pressed before it runs (the status goes back to "pending") */
  onRunCancel?: (change: ApprovalRunCancel) => void;
};

/**
 * Like useControlled, but an uncontrolled value is tracked here as well: the wrapper sets every prop on each render, so
 * passing the starting value again would undo the decision whenever the parent re-renders
 */
function useValue<T>(value: T | undefined, defaultValue: T, onChange: ((next: T) => void) | undefined) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const handler = (next: T, event: Event) => {
    if (controlled) event.preventDefault();
    else setInner(next);
    onChange?.(next);
  };
  return { value: controlled ? value : inner, handler };
}

/** Text stays text; other React nodes are staged under `key` */
const textOf = (n: React.ReactNode) => (typeof n === "string" || typeof n === "number" ? String(n) : undefined);

export function ApprovalCard({
  title,
  description,
  icon,
  details,
  preview,
  children,
  label,
  status,
  defaultStatus = "pending",
  onStatusChange,
  onDeny,
  onEdit,
  onExpire,
  onDetailsChange,
  onEvidenceSelect,
  onScopeAdjust,
  onExecute,
  onRunCancel,
  scope,
  defaultScope = "once",
  onScopeChange,
  onRevoke,
  onGrantExpire,
  requests,
  defaultRequests,
  onRequestsChange,
  ...props
}: ApprovalCardProps) {
  // Edits kept here when the rows aren't controlled, so a parent re-render doesn't undo them
  const [edits, setEdits] = React.useState<Record<number, string>>({});
  const rows = React.useMemo(() => (onDetailsChange ? details : details?.map((d, i) => (i in edits ? { ...d, value: edits[i] } : d))), [details, edits, onDetailsChange]);
  const body = preview ?? children;
  const staged: [string, React.ReactNode][] = [];
  const stage = (key: string, n: React.ReactNode) => {
    if (n == null || n === false || textOf(n) !== undefined) return;
    // One element as it is; anything else in a box that doesn't affect layout
    staged.push([key, React.isValidElement(n) && n.type !== React.Fragment ? n : h("span", { style: { display: "contents" } }, n)]);
  };
  stage("description", description);
  if (isNode(icon)) stage("icon", icon);
  stage("preview", body);
  stage("label", label);
  rows?.forEach((d, i) => stage(`detail-${i}`, d.value));
  const { stage: box, els } = useStaged(staged);
  const pick = (key: string, n: React.ReactNode) => textOf(n) ?? (n == null || n === false ? undefined : els[key]);
  const s = useValue(status, defaultStatus, undefined);
  const sc = useValue(scope, defaultScope, onScopeChange);
  const rq = useValue(requests, defaultRequests, undefined);
  return h(React.Fragment, null, box, h(RawApprovalCard, {
    ...props,
    heading: title,
    description: pick("description", description),
    icon: isNode(icon) ? els.icon : (icon as Element | undefined),
    preview: pick("preview", body),
    label: pick("label", label),
    details: rows?.map((d, i) => ({ label: d.label, value: pick(`detail-${i}`, d.value) ?? "", ...(d.editable === undefined ? {} : { editable: d.editable }) })),
    status: s.value,
    scope: sc.value,
    requests: rq.value,
    editable: !!onEdit,
    onTcStatusChange: (e: CustomEvent<ApprovalStatusChange>) => {
      s.handler(e.detail.status, e);
      const { status: next, ...change } = e.detail;
      if (Object.keys(change).length) onStatusChange?.(next, change);
      else onStatusChange?.(next);
    },
    onTcScopeChange: (e: CustomEvent<ApprovalScopeChange>) => sc.handler(e.detail.scope, e),
    onTcRevoke: (e: CustomEvent<ApprovalRevoke>) => onRevoke?.(e.detail.scope),
    onTcGrantExpire: (e: CustomEvent<ApprovalGrantExpire>) => onGrantExpire?.(e.detail.until),
    onTcRequestsChange: (e: CustomEvent<ApprovalRequestsChange>) => {
      rq.handler(e.detail.requests, e);
      const { requests: _all, ...change } = e.detail;
      onRequestsChange?.(e.detail.requests, change);
    },
    onTcDeny: (e: CustomEvent<ApprovalDeny>) => onDeny?.(e.detail),
    onTcEdit: () => onEdit?.(),
    onTcExpire: () => onExpire?.(),
    onTcDetailsChange: (e: CustomEvent<ApprovalDetailsChange>) => {
      const { index, label, value } = e.detail;
      if (onDetailsChange) {
        e.preventDefault();
        onDetailsChange((details ?? []).map((d, i) => (i === index ? { ...d, value } : d)), { index, label, value });
      } else setEdits((x) => ({ ...x, [index]: value }));
    },
    onTcEvidenceSelect: (e: CustomEvent<ApprovalEvidenceSelect>) => onEvidenceSelect?.(e.detail.evidence, e.detail.index),
    onTcScopeAdjust: (e: CustomEvent<ApprovalScopeAdjust>) => {
      if (onScopeAdjust?.(e.detail) === true) e.preventDefault();
    },
    onTcExecute: () => onExecute?.(),
    onTcCancel: (e: CustomEvent<ApprovalRunCancel>) => onRunCancel?.(e.detail),
  }));
}
