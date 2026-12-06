import { useState } from "react";
import type * as UI from "../../../src/elements/react";
import type { DecisionField, DecisionHitPolicy, DecisionRule } from "../../../src/elements/react";
import { caption, textButton } from "../demo-kit";

/* A research institute's grant-payment approvals, as rules. */

const INPUTS: DecisionField[] = [
  { id: "amount", label: "Amount", type: "number", currency: "USD" },
  { id: "category", label: "Category", type: "enum", options: ["Equipment", "Consumables", "Travel", "Services"] },
  { id: "budgeted", label: "In budget", type: "boolean" },
];

const RULES: DecisionRule[] = [
  { id: "r1", when: { budgeted: { op: "=", value: false } }, outcome: { label: "Deny", tone: "deny" }, hits: 65 },
  { id: "r2", when: { amount: { op: "<=", value: 500 }, budgeted: { op: "=", value: true } }, outcome: { label: "Approve", tone: "approve" }, hits: 412 },
  { id: "r3", when: { amount: { op: "between", value: [500, 5000] }, category: { op: "in", value: ["Consumables", "Travel"] }, budgeted: { op: "=", value: true } }, outcome: { label: "PI sign-off", tone: "escalate" }, hits: 131 },
  { id: "r4", when: { amount: { op: ">", value: 500 }, category: { op: "=", value: "Equipment" }, budgeted: { op: "=", value: true } }, outcome: { label: "Finance review", tone: "escalate" }, hits: 46 },
  { id: "r5", when: { amount: { op: ">", value: 1000 }, category: { op: "=", value: "Travel" } }, outcome: { label: "Finance review", tone: "escalate" }, hits: 0, note: "Added after the audit" },
];

export default function Demo({ ui }: { ui: typeof UI }) {
  const { DecisionTable } = ui;
  const [policy, setPolicy] = useState<DecisionHitPolicy>("first");
  return (
    <div style={{ width: "100%", maxWidth: 820, display: "grid", gap: 8 }}>
      <DecisionTable description="Grant payments · rules v7" inputs={INPUTS} defaultRules={RULES} hitPolicy={policy} defaultTestCase={{ amount: 820, category: "Consumables", budgeted: true }} editable />
      <div style={{ ...caption, textAlign: "center" }}>
        Hit policy:{" "}
        {(["first", "unique", "collect"] as const).map((p, i) => (
          <span key={p}>
            {i ? " · " : ""}
            <button type="button" style={{ ...textButton, fontWeight: p === policy ? 600 : undefined }} aria-pressed={p === policy} onClick={() => setPolicy(p)}>
              {p}
            </button>
          </span>
        ))}
        . Drag a rule's handle, or Alt+↑ / Alt+↓ on it, to reorder.
      </div>
    </div>
  );
}
