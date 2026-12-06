---
pattern: table
status: new
related: policy-simulator, gate-config, data-table
---

## Overview

A policy as rules. There's a column for each input, an outcome column, a hit policy and how often each rule fired. Fill in
a test case and the rules that match it light up, with each condition marked as met or not and a line that says why. The
table also reads its own rules. It warns about rules that overlap when only one may match, rules that can never fire, and
cases that no rule covers, with an example case.

## When to use

- Approval, routing or pricing policies that combine several inputs.
- Reviewing an agent's rules before they ship, with a case to try them on.
- Showing which rules do the work, with `hits` from your logs.

## When not to use

- Trying a policy change against past cases – use `policy-simulator`.
- Plain data in rows – use `data-table`.

## Anatomy

1. **Table** `.ui-dtab__table` – a row per rule, in order
2. **Condition** `.ui-dtab__cond` – one input's test, or "any", marked met or not for the test case
3. **Outcome** `.ui-dtab__out` – the rule's outcome as a tag
4. **Hits** `.ui-dtab__hits` – how often the rule fired, with a bar
5. **Handle** `.ui-dtab__grip` – moves a rule, with `editable`
6. **Warnings** `.ui-dtab__warnings` – overlaps, dead rules and gaps
7. **Test** `.ui-dtab__test` – the test case's fields and the result

## Looks

One look, Clean: a single raised card with the header as its first row. The rule that wins is filled and has an accent
bar, and its met conditions have a check mark, so colour is never the only cue.

## Keyboard

The test fields are ordinary form fields. With `editable`, the rules' handles are one tab stop.

| Key | What it does |
|---|---|
| ↑ / ↓ on a handle | Move between rules |
| Home / End on a handle | Go to the first or last rule |
| Alt+↑ / Alt+↓ on a handle | Move the rule up or down |

## Screen readers

It's a `table` with a caption, column headers and a row header for each rule number. When a case is tested, each
condition is read with "met", "not met" or "no value", and a flagged rule has the word "Warnings" in its row header.
`role="status"` reads out the result when the case changes and the new position when a rule moves.

## Content

- `inputs` defines each column: its words, its `type` (number, text, enum or boolean), its `options` and a `currency` or
  `unit`.
- A rule's `when` maps input ids to conditions such as `{ op: ">", value: 500 }`, `{ op: "in", value: ["Travel"] }` or
  `{ op: "between", value: [500, 5000] }`. Leave an input out to match anything.
- With hit policy `first`, the first match wins and later matches are shown as shadowed. With `unique`, more than one
  match is a warning. With `collect`, every match counts.
- The warnings come from trying every boundary and option the rules mention. A table with more than 5,000 combinations
  is not checked.

## Do

- Put the most specific rules first when the hit policy is `first`.
- Close every gap with a rule, even if its outcome is "Escalate".

## Don't

- Don't use free-text inputs for things with a fixed set of values. Give `options` instead, so gaps can be found.
- Don't hide the warnings. A rule that can never fire is usually a mistake in its order.

## Example

```html
<tc-decision-table id="rules" hit-policy="first"></tc-decision-table>

<script type="module">
  import "@adamstavely/trenchcoat/decision-table";
  import "@adamstavely/trenchcoat/tokens.css";

  const table = document.querySelector("#rules");
  table.inputs = [{ id: "amount", label: "Amount", type: "number", currency: "USD" }];
  table.rules = [
    { id: "small", when: { amount: { op: "<=", value: 500 } }, outcome: { label: "Approve", tone: "approve" } },
    { id: "large", when: { amount: { op: ">", value: 500 } }, outcome: { label: "PI sign-off", tone: "escalate" } },
  ];
  table.testCase = { amount: 820 };
</script>
```

```tsx
import { DecisionTable, type DecisionRule } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const rules: DecisionRule[] = [
  { id: "small", when: { amount: { op: "<=", value: 500 } }, outcome: { label: "Approve", tone: "approve" } },
  { id: "large", when: { amount: { op: ">", value: 500 } }, outcome: { label: "PI sign-off", tone: "escalate" } },
];

export function PaymentRules({ save }: { save: (rules: DecisionRule[]) => void }) {
  return <DecisionTable inputs={[{ id: "amount", label: "Amount", type: "number", currency: "USD" }]} defaultRules={rules} editable onRulesChange={save} />;
}
```
