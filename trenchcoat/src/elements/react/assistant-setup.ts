import * as React from "react";
import type { SetupAnswers, SetupAnswersChange, SetupRecommend, SetupStepChange } from "../assistant-setup";
import { h, useControlled } from "./internal";
import { RawAssistantSetup } from "./raw/assistant-setup";

export type { AssistantSetupLabels, SetupAnswers, SetupChoice, SetupCompleter, SetupItem, SetupRecommendation, SetupRecommender, SetupResult } from "../assistant-setup";
export { defaultAssistantSetupLabels } from "../assistant-setup";

type RawProps = React.ComponentProps<typeof RawAssistantSetup>;
type Owned = "heading" | "step" | "answers" | "onTcStepChange" | "onTcAnswersChange" | "onTcRecommend" | "onTcSkip" | "children";
export type AssistantSetupProps = Omit<RawProps, Owned> & {
  /** The heading */
  title?: string;
  /** The open step – controlled when given */
  step?: number;
  /** The step on mount when `step` isn't controlled */
  defaultStep?: number;
  /** Another step opened */
  onStepChange?: (step: number) => void;
  /** The answers – controlled when given */
  answers?: SetupAnswers;
  /** The answers on mount when `answers` isn't controlled */
  defaultAnswers?: SetupAnswers;
  /** A goal, its words or a role was picked */
  onAnswersChange?: (answers: SetupAnswers) => void;
  /** The review opened with new answers; return true to make it wait for the `recommendation` you'll pass (else use `recommend`) */
  onRecommendRequest?: (answers: SetupAnswers) => boolean | void;
  /** "Skip for now" was pressed */
  onSkip?: () => void;
};

const NO_ANSWERS: SetupAnswers = {};

/** First-run setup for an assistant: a goal, a role, then a review of the persona, templates and tools it sets up. */
export function AssistantSetup({ title, step, defaultStep = 0, onStepChange, answers, defaultAnswers = NO_ANSWERS, onAnswersChange, onRecommendRequest, onSkip, ...props }: AssistantSetupProps) {
  const s = useControlled<number>(step, defaultStep, onStepChange);
  const a = useControlled<SetupAnswers>(answers, defaultAnswers, onAnswersChange);
  return h(RawAssistantSetup, {
    ...props,
    heading: title ?? "Set up your assistant",
    step: s.value,
    answers: a.value,
    onTcStepChange: (e: CustomEvent<SetupStepChange>) => s.handler(e.detail.step, e),
    onTcAnswersChange: (e: CustomEvent<SetupAnswersChange>) => a.handler(e.detail.answers, e),
    onTcRecommend: (e: CustomEvent<SetupRecommend>) => {
      if (onRecommendRequest?.(e.detail.answers) === true) e.preventDefault();
    },
    onTcSkip: () => onSkip?.(),
  });
}
