/*
 * <tc-anomaly-card>'s data shapes, its default words and the helpers that find the anomaly – kept here so the element
 * module stays inside its size budget. The element re-exports all of it.
 */

export type AnomalyPoint = {
  /** When, epoch ms */
  at: number;
  /** The value measured */
  value: number;
  /** What was expected; drawn as a dashed line */
  expected?: number;
  /** The low end of the normal range; with `high`, drawn as a band */
  low?: number;
  /** The high end of the normal range */
  high?: number;
};
export type AnomalyConfidence = "high" | "medium" | "low";
export type AnomalyCause = {
  id: string;
  /** What it is – "Invoice matcher", "Prompt v13 → v14" */
  name: string;
  /** What kind of thing, in words – "Agent", "Prompt" */
  kind?: string;
  /** Its share of the deviation, 0 to 1 */
  share?: number;
  /** How sure the link is – said in words */
  confidence?: AnomalyConfidence;
  /** When it went live, epoch ms */
  at?: number;
  /** One line on why */
  note?: string;
};
export type AnomalyEvidence = {
  id: string;
  /** A run or request, or a quote from a failing chat */
  label: string;
  /** One line under it */
  detail?: string;
  /** Its value, formatted like the series – what the run cost */
  value?: number;
  /** When, epoch ms */
  at?: number;
  /** The label is a quote */
  quote?: boolean;
};
export type AnomalySegment = { id: string; label: string; share: number };
export type AnomalyAction = {
  id: string;
  /** The button – "Roll back to v13", "Set a limit" */
  label: string;
  /** Ask first: the question, what it does (a line each) and the confirm button's words */
  confirm?: { title?: string; items?: string[]; go?: string };
  /** The status the card moves to when it's done – "rolled-back" */
  status?: string;
  /** The folded card's line once done – "Live chats are back on v13." */
  done?: string;
  /** "danger" draws the confirm button red */
  tone?: "danger";
};
/** "open", "expected" (Mark as expected), or an action's own status */
export type AnomalyStatus = string;

/** Details of the events */
export type AnomalyStatusChange = { status: AnomalyStatus };
export type AnomalyActionEvent = { id: string; action: AnomalyAction; target: AnomalyCause | null };
export type AnomalyTarget = { target: AnomalyCause | null };
export type AnomalyEvidenceOpen = { id: string; evidence: AnomalyEvidence };

export type AnomalyLabels = {
  over: string;
  under: string;
  above: string;
  below: string;
  /** The chart's name, and the start of its summary – "Daily spend" */
  chart: string;
  expected: string;
  table: string;
  likely: string;
  causes: string;
  /** After a cause's share – "of the extra cost" */
  share: string;
  evidence: string;
  segments: string;
  /** After a segment's share – "of failing chats" */
  segmentShare: string;
  investigate: string;
  dismiss: string;
  /** The folded card's line after Mark as expected */
  dismissed: string;
  undo: string;
  cancel: string;
  reopened: string;
  empty: string;
};
export const defaultAnomalyLabels: AnomalyLabels = {
  over: "over expected",
  under: "under expected",
  above: "above",
  below: "below",
  chart: "Values",
  expected: "Expected",
  table: "Show as table",
  likely: "Likely cause",
  causes: "What drove it",
  share: "of the change",
  evidence: "Evidence",
  segments: "Where it clusters",
  segmentShare: "of cases",
  investigate: "Investigate",
  dismiss: "Mark as expected",
  dismissed: "Marked as expected – it won't alert again.",
  undo: "Undo",
  cancel: "Cancel",
  reopened: "Back to open",
  empty: "Nothing to show yet.",
};
export const defaultAnomalyStatusLabels: Record<string, string> = { open: "Open", expected: "Expected" };
export const defaultAnomalyConfidenceLabels: Record<AnomalyConfidence, string> = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" };

/** The point's expected value: `expected`, or the middle of its range */
export const anomalyExpected = (p: AnomalyPoint) => p.expected ?? (p.low !== undefined && p.high !== undefined ? (p.low + p.high) / 2 : undefined);

/** The anomaly: the point at `at`, or the one furthest from what was expected */
export function anomalyPoint(series: AnomalyPoint[], at?: number) {
  if (!series.length) return undefined;
  const hit = at === undefined ? undefined : series.find((p) => p.at === at);
  const off = (p: AnomalyPoint) => Math.abs(p.value - (anomalyExpected(p) ?? p.value));
  return hit ?? series.reduce((best, p) => (off(p) > off(best) ? p : best));
}
