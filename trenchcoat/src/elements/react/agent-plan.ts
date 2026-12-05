import { createComponent, type EventName } from "@lit/react";
import * as React from "react";
import { TcAgentPlan, type AgentPlanCollapsedChange, type AgentPlanDecision, type AgentPlanDecisionDetail, type AgentPlanStep as PlanStep } from "../agent-plan";
import { h, useControlled } from "./internal";

// The React module calls these PlanStep and PlanStepStatus; PlanStep is taken in this barrel by Plan vs Actual's
// wrapper, so they go by the element's names here
export type { AgentPlanCollapsedChange, AgentPlanDecision, AgentPlanDecisionDetail, AgentPlanStep, AgentPlanStepStatus, AgentPlanSubstep } from "../agent-plan";

const RawAgentPlan = createComponent({
  tagName: "tc-agent-plan",
  elementClass: TcAgentPlan,
  react: React,
  events: {
    onTcStepsChange: "tc-steps-change" as EventName<CustomEvent<{ steps: PlanStep[] }>>,
    onTcCancel: "tc-cancel" as EventName<CustomEvent<null>>,
    onTcDecision: "tc-decision" as EventName<CustomEvent<AgentPlanDecisionDetail>>,
    onTcCollapsedChange: "tc-collapsed-change" as EventName<CustomEvent<AgentPlanCollapsedChange>>,
  },
});
type RawAgentPlanProps = React.ComponentProps<typeof RawAgentPlan>;
type Wrapped =
  | "steps"
  | "heading"
  | "estimate"
  | "cancellable"
  | "retryable"
  | "rerunnable"
  | "runner"
  | "retrier"
  | "collapsed"
  | "onChange"
  | "onTcStepsChange"
  | "onTcCancel"
  | "onTcDecision"
  | "onTcCollapsedChange";
export type AgentPlanProps = Omit<RawAgentPlanProps, Wrapped> & {
  /** The steps. Controlled when defined – pair with onChange; otherwise the component keeps them, starting from
   *  `defaultSteps`. Edits are reported to onChange either way */
  steps?: PlanStep[];
  /** Initial steps when uncontrolled */
  defaultSteps?: PlanStep[];
  /** Every edit during review: rename, remove, reorder, add */
  onChange?: (steps: PlanStep[]) => void;
  /** "Run plan" pressed – gets the steps in their final order. May return a promise: the button waits while it
   *  runs, and if it rejects the plan stays in review and says so */
  onRun?: (steps: PlanStep[]) => void | Promise<unknown>;
  /** Shows a "Cancel" button next to "Run plan" */
  onCancel?: () => void;
  /** Shows "Retry from here" on failed steps. May return a promise: the button waits, and says so if it rejects */
  onRetry?: (stepId: string) => void | Promise<unknown>;
  /** The goal of the plan, shown as the heading */
  title?: string;
  /** Estimated run time shown in review, e.g. "~2 min" */
  estimate?: string;
  /** Approve or Decline on a step that waits for a person – gets the steps as they'd be after it. With controlled
   *  `steps`, apply them yourself */
  onDecision?: (decision: AgentPlanDecision, step: PlanStep, steps: PlanStep[]) => void;
  /** The compact trail folded to its header – controlled when given */
  collapsed?: boolean;
  /** Folded on mount when `collapsed` isn't controlled */
  defaultCollapsed?: boolean;
  /** Hide steps or Show steps was pressed */
  onCollapsedChange?: (collapsed: boolean) => void;
};

const NONE: PlanStep[] = [];

export function AgentPlan({ steps, defaultSteps = NONE, onChange, onRun, onCancel, onRetry, title, estimate, onDecision, collapsed, defaultCollapsed = false, onCollapsedChange, ...props }: AgentPlanProps) {
  // Uncontrolled: the element keeps the steps; the wrapper passes back the last ones it reported
  const last = React.useRef(defaultSteps);
  const fold = useControlled<boolean>(collapsed, defaultCollapsed, onCollapsedChange);
  return h(RawAgentPlan, {
    ...props,
    steps: steps ?? last.current,
    heading: title ?? "",
    estimate: estimate ?? "",
    cancellable: !!onCancel,
    retryable: !!onRetry,
    rerunnable: !!onRun,
    runner: onRun,
    retrier: onRetry,
    onTcStepsChange: (e: CustomEvent<{ steps: PlanStep[] }>) => {
      if (steps !== undefined) e.preventDefault();
      else last.current = e.detail.steps;
      onChange?.(e.detail.steps);
    },
    onTcCancel: onCancel ? () => onCancel() : undefined,
    onTcDecision: (e: CustomEvent<AgentPlanDecisionDetail>) => {
      if (steps !== undefined) e.preventDefault();
      else last.current = e.detail.steps;
      onDecision?.(e.detail.decision, e.detail.step, e.detail.steps);
    },
    collapsed: fold.value,
    onTcCollapsedChange: (e: CustomEvent<AgentPlanCollapsedChange>) => fold.handler(e.detail.collapsed, e),
  });
}
