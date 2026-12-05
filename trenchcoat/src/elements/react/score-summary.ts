import * as React from "react";
import { type ScoreSummaryScoreSelect } from "../score-summary";
import { h, useControlled } from "./internal";
import { RawScoreSummary } from "./raw/score-summary";

export { defaultScoreSummaryLabels, percentsTo100, scoreCounts, summarizeScores } from "../score-summary";
export type { ScoreBand, ScoreBandKey, ScoreSummaryLabels, ScoreSummaryResult, ScoreTrendPoint } from "../score-summary";

type RawProps = React.ComponentProps<typeof RawScoreSummary>;
type Owned = "heading" | "selected" | "onTcScoreSelect" | "children";

export type ScoreSummaryProps = Omit<RawProps, Owned> & {
  /** The heading – defaults to "Net Promoter Score" or "Customer satisfaction" */
  title?: string;
  /** The picked score – controlled when given (null for none) */
  selected?: number | null;
  /** The score picked on mount when `selected` isn't controlled */
  defaultSelected?: number | null;
  /** A score's bar was picked or cleared */
  onScoreSelect?: (score: number | null) => void;
};

export function ScoreSummary({ title = "", selected, defaultSelected = null, onScoreSelect, ...props }: ScoreSummaryProps) {
  const s = useControlled<number | null>(selected, defaultSelected, onScoreSelect);
  return h(RawScoreSummary, {
    ...props,
    heading: title,
    selected: s.value,
    onTcScoreSelect: (e: CustomEvent<ScoreSummaryScoreSelect>) => s.handler(e.detail.score, e),
  });
}
