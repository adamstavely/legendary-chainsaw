import * as React from "react";
import { type DecisionRule, type DecisionTableRulesChange, type DecisionTableTestCaseChange } from "../decision-table";
import { type DecisionCase } from "../internal/decision-kit";
import { h, useControlled } from "./internal";
import { RawDecisionTable } from "./raw/decision-table";

export type { DecisionHitPolicy, DecisionRule, DecisionTableLabels, DecisionTableRulesChange, DecisionTableTestCaseChange, DecisionTableWarning } from "../decision-table";
export type { DecisionCase, DecisionCondition, DecisionField, DecisionOp, DecisionTone, DecisionValue } from "../internal/decision-kit";
export { analyseDecisionTable, defaultDecisionTableLabels } from "../decision-table";

type RawProps = React.ComponentProps<typeof RawDecisionTable>;
type Owned = "heading" | "rules" | "testCase" | "onTcRulesChange" | "onTcTestCaseChange" | "children";
export type DecisionTableProps = Omit<RawProps, Owned> & {
  /** The heading; "" leaves the header out */
  title?: string;
  /** The rules, in order – controlled when given */
  rules?: DecisionRule[];
  /** The rules at first, when `rules` isn't controlled */
  defaultRules?: DecisionRule[];
  /** A rule was moved, with `editable` */
  onRulesChange?: (rules: DecisionRule[]) => void;
  /** The case being tested – controlled when given */
  testCase?: DecisionCase | null;
  /** The case at first, when `testCase` isn't controlled */
  defaultTestCase?: DecisionCase | null;
  /** A test value was changed or cleared */
  onTestCaseChange?: (testCase: DecisionCase | null) => void;
};

/** A policy as rules: condition columns, an outcome, a hit policy and hit counts; test a case and see what matches and why. */
export function DecisionTable({ title = "Decision table", rules, defaultRules = [], onRulesChange, testCase, defaultTestCase = null, onTestCaseChange, ...props }: DecisionTableProps) {
  const r = useControlled<DecisionRule[]>(rules, defaultRules, onRulesChange);
  const t = useControlled<DecisionCase | null>(testCase, defaultTestCase, onTestCaseChange);
  return h(RawDecisionTable, {
    ...props,
    heading: title,
    rules: r.value,
    testCase: t.value,
    onTcRulesChange: (ev: CustomEvent<DecisionTableRulesChange>) => r.handler(ev.detail.rules, ev),
    onTcTestCaseChange: (ev: CustomEvent<DecisionTableTestCaseChange>) => t.handler(ev.detail.testCase, ev),
  });
}
