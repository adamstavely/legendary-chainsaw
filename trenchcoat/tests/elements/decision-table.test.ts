/*
 * <tc-decision-table> in real browsers: describing rules, testing a case under each hit policy, the warnings (overlap,
 * unreachable, gap), reordering by keyboard and by drag, the React wrapper and axe in both themes (Clean is its only look).
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/decision-table";
import { analyseDecisionTable, type DecisionHitPolicy, type DecisionRule, type TcDecisionTable } from "../../src/elements/decision-table";
import type { DecisionCase, DecisionField } from "../../src/elements/internal/decision-kit";
import { DecisionTable } from "../../src/elements/react/decision-table";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const INPUTS: DecisionField[] = [
  { id: "amount", label: "Amount", type: "number", currency: "USD" },
  { id: "category", label: "Category", type: "enum", options: ["Equipment", "Travel"] },
];
const RULES: DecisionRule[] = [
  { id: "small", when: { amount: { op: "<=", value: 500 } }, outcome: { label: "Approve", tone: "approve" }, hits: 300 },
  { id: "kit", when: { amount: { op: ">", value: 500 }, category: { op: "=", value: "Equipment" } }, outcome: { label: "Finance review", tone: "escalate" }, hits: 100 },
  { id: "trip", when: { amount: { op: "between", value: [500, 2000] }, category: { op: "in", value: ["Travel"] } }, outcome: { label: "PI sign-off", tone: "escalate" }, hits: 50 },
];
const make = (opts: { rules?: DecisionRule[]; policy?: DecisionHitPolicy; testCase?: DecisionCase | null; editable?: boolean } = {}) =>
  fixture<TcDecisionTable>(html`<tc-decision-table .inputs=${INPUTS} .rules=${opts.rules ?? RULES} hit-policy=${opts.policy ?? "first"} .testCase=${opts.testCase ?? null} ?editable=${opts.editable ?? false}></tc-decision-table>`);
const rows = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-dtab__row")];
const states = (el: Element) => rows(el).map((r) => r.dataset.state);
const text = (n: Element | null) => n?.textContent?.replace(/\s+/g, " ").trim();
const warnings = (el: Element) => [...el.querySelectorAll(".ui-dtab__warning")].map(text);

describe("tc-decision-table", () => {
  test("analyseDecisionTable finds gaps, overlaps and dead rules", () => {
    const plain = analyseDecisionTable(INPUTS, RULES, "first");
    expect(plain).toHaveLength(1);
    expect(plain[0]).toMatchObject({ kind: "gap", rules: [], example: { category: "Travel" } });
    expect(plain[0].example!.amount as number).toBeGreaterThan(2000);
    const dead: DecisionRule[] = [...RULES, { id: "late", when: { amount: { op: "<", value: 100 } }, outcome: { label: "Approve" } }];
    expect(analyseDecisionTable(INPUTS, dead, "first").map((w) => w.kind + w.rules.join())).toContain("unreachablelate");
    const overlap = analyseDecisionTable(INPUTS, dead, "unique").filter((w) => w.kind === "overlap");
    // $500 of travel is both "up to $500" and "between $500 and $2,000"
    expect(overlap.map((w) => w.rules)).toEqual(expect.arrayContaining([["small", "late"], ["small", "trip"]]));
    expect(overlap).toHaveLength(2);
    expect(analyseDecisionTable(INPUTS, dead, "collect").map((w) => w.kind)).toEqual(["gap"]);
  });

  test("Clean card: a table of rules, conditions in words, hits with bars", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("dtab");
    expect(el.dataset.look).toBe("clean");
    expect([...el.querySelectorAll("thead th")].map(text)).toEqual(["Rule#", "Amount", "Category", "Outcome", "Hits"]);
    const cells = rows(el)[2].querySelectorAll(".ui-dtab__cond");
    expect(text(cells[0])).toBe("between $500 and $2,000");
    expect(text(cells[1])).toBe("is Travel");
    expect(text(rows(el)[0].querySelectorAll(".ui-dtab__cond")[1])).toBe("any");
    expect(text(rows(el)[1].querySelector(".ui-dtab__tag"))).toBe("Finance review");
    expect(text(rows(el)[0].querySelector(".ui-dtab__hits"))).toBe("300");
    expect(text(el.querySelector(".ui-dtab__policy"))).toBe("First match");
    expect(warnings(el)[0]).toMatch(/^No rule covers: Amount = \$[\d,.]+, Category = Travel$/);
  });

  test("first: the first match wins, later ones are shadowed, cells say met or not", async () => {
    const rules = [...RULES, { id: "any", when: {}, outcome: { label: "Escalate", tone: "escalate" as const } }];
    const el = await make({ rules, testCase: { amount: 820, category: "Travel" } });
    expect(states(el)).toEqual(["miss", "miss", "win", "shadowed"]);
    const cells = rows(el)[1].querySelectorAll(".ui-dtab__cond");
    expect(cells[0].getAttribute("data-cell")).toBe("met");
    expect(cells[1].getAttribute("data-cell")).toBe("miss");
    expect(text(cells[1])).toContain(", not met");
    expect(text(rows(el)[3].querySelector(".ui-dtab__note"))).toContain("earlier rule wins");
    expect(text(el.querySelector(".ui-dtab__result"))).toBe("PI sign-offRule 3 · Amount $820 between $500 and $2,000, Category Travel is Travel");
  });

  test("unique warns when two match; collect lists them all; no match says so", async () => {
    const rules = [...RULES, { id: "any", when: {}, outcome: { label: "Escalate", tone: "escalate" as const } }];
    const el = await make({ rules, policy: "unique", testCase: { amount: 820, category: "Travel" } });
    expect(text(el.querySelector('.ui-dtab__result[data-kind="warn"]'))).toContain("Rule 3, Rule 4");
    expect(warnings(el).some((w) => w!.includes("overlap"))).toBe(true);
    el.hitPolicy = "collect";
    await settle(el.parentElement!);
    expect(states(el)).toEqual(["miss", "miss", "win", "win"]);
    expect(el.querySelectorAll(".ui-dtab__results > li")).toHaveLength(2);
    el.rules = RULES;
    el.testCase = { amount: 9000, category: "Travel" };
    await settle(el.parentElement!);
    expect(text(el.querySelector(".ui-dtab__result"))).toBe("No rule matches this case");
  });

  test("a missing value leaves cells unknown; the test fields set testCase; cancelable; Clear", async () => {
    const el = await make();
    const seen: (DecisionCase | null)[] = [];
    el.addEventListener("tc-test-case-change", (e) => seen.push((e as CustomEvent).detail.testCase));
    const amount = el.querySelector<HTMLInputElement>('.ui-dtab__input[data-field="amount"]')!;
    const category = el.querySelector<HTMLElement>('tc-select[data-field="category"]')!;
    amount.value = "120";
    amount.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(el.parentElement!);
    expect(el.testCase).toEqual({ amount: 120 });
    expect(states(el)).toEqual(["win", "miss", "miss"]);
    expect(rows(el)[1].querySelectorAll(".ui-dtab__cond")[1].getAttribute("data-cell")).toBe("unknown");
    await expect.poll(() => el.querySelector('[role="status"]')!.textContent).toContain("Rule 1 → Approve");
    el.addEventListener("tc-test-case-change", (e) => e.preventDefault(), { once: true });
    category.dispatchEvent(new CustomEvent("tc-value-change", { detail: { value: "Travel" }, bubbles: true, cancelable: true }));
    await settle(el.parentElement!);
    expect(el.testCase).toEqual({ amount: 120 });
    el.querySelector<HTMLButtonElement>(".ui-dtab__test .tc-btn-sm")!.click();
    await settle(el.parentElement!);
    expect(el.testCase).toBeNull();
    expect(seen.at(-1)).toBeNull();
  });

  test("editable: handles are one tab stop; Alt+arrows move a rule; cancelable", async () => {
    const el = await make({ editable: true });
    const grips = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-dtab__grip")];
    expect(grips().filter((g) => g.tabIndex === 0)).toHaveLength(1);
    grips()[0].focus();
    const key = async (k: string, altKey = false) => {
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, altKey, bubbles: true, cancelable: true }));
      await settle(el.parentElement!);
    };
    await key("ArrowDown");
    expect(document.activeElement).toBe(grips()[1]);
    let change: { id: string; from: number; to: number } | undefined;
    el.addEventListener("tc-rules-change", (e) => (change = (e as CustomEvent).detail));
    await key("ArrowDown", true);
    expect(el.rules.map((r) => r.id)).toEqual(["small", "trip", "kit"]);
    expect(change).toMatchObject({ id: "kit", from: 1, to: 2 });
    expect((document.activeElement as HTMLElement).dataset.id).toBe("kit");
    await expect.poll(() => el.querySelector('[role="status"]')!.textContent).toBe("Rule 2 moved to position 3");
    el.addEventListener("tc-rules-change", (e) => e.preventDefault(), { once: true });
    await key("ArrowUp", true);
    expect(el.rules.map((r) => r.id)).toEqual(["small", "trip", "kit"]);
    await key("Home");
    expect((document.activeElement as HTMLElement).dataset.id).toBe("small");
  });

  test("editable: dragging a handle moves the rule", async () => {
    const el = await make({ editable: true });
    const grip = el.querySelector<HTMLButtonElement>('.ui-dtab__grip[data-id="small"]')!;
    const last = rows(el)[2].getBoundingClientRect();
    const at = (type: string, y: number) => grip.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientY: y, clientX: 10 }));
    grip.setPointerCapture = () => {};
    at("pointerdown", grip.getBoundingClientRect().top + 2);
    await settle(el.parentElement!);
    at("pointermove", last.top + last.height / 2);
    await settle(el.parentElement!);
    expect(rows(el)[2].hasAttribute("data-drop")).toBe(true);
    at("pointerup", last.top + last.height / 2);
    await settle(el.parentElement!);
    expect(el.rules.map((r) => r.id)).toEqual(["kit", "trip", "small"]);
  });

  test("React: rules and testCase, uncontrolled and controlled", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(DecisionTable, { inputs: INPUTS, defaultRules: RULES, editable: true })));
    const el = host.querySelector("tc-decision-table") as TcDecisionTable;
    el.querySelector<HTMLButtonElement>(".ui-dtab__grip")!.focus();
    const alt = (k: string) => act(async () => void (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, altKey: true, bubbles: true, cancelable: true })));
    await alt("ArrowDown");
    await act(async () => root.render(React.createElement(DecisionTable, { inputs: INPUTS, defaultRules: RULES, editable: true, title: "Payments" })));
    expect(el.rules.map((r) => r.id)).toEqual(["kit", "small", "trip"]);
    let seen: DecisionCase | null = null;
    await act(async () => root.render(React.createElement(DecisionTable, { inputs: INPUTS, rules: RULES, testCase: { amount: 10 }, onTestCaseChange: (t) => (seen = t) })));
    expect(el.rules.map((r) => r.id)).toEqual(["small", "kit", "trip"]);
    const amount = el.querySelector<HTMLInputElement>(".ui-dtab__input")!;
    amount.value = "900";
    await act(async () => void amount.dispatchEvent(new Event("change", { bubbles: true })));
    await settle(host);
    expect(seen).toEqual({ amount: 900 });
    expect(el.testCase).toEqual({ amount: 10 });
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: clean ${theme}`, async () => {
      const rules = [...RULES, { id: "late", when: { amount: { op: "<" as const, value: 100 } }, outcome: { label: "Deny", tone: "deny" as const }, note: "Old rule" }];
      const wrap = await fixture<HTMLElement>(html`<div data-tc-theme=${theme}><tc-decision-table .inputs=${INPUTS} .rules=${rules} .testCase=${{ amount: 820, category: "Travel" }} editable></tc-decision-table></div>`);
      await finish(wrap);
      expect(getComputedStyle(wrap.firstElementChild!).backgroundColor === "rgb(255, 255, 255)").toBe(theme === "light");
      const r = await axe.run(wrap);
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});
