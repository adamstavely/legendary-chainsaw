/*
 * <tc-model-routing> in real browsers: the route, health and residency, reordering by keyboard and pointer, removal,
 * the route test round trip, controlled use, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/model-routing";
import type { ModelRoutingValue, RouteTarget, RouteTargetHealth, RouteTraffic, RouteViewChange, TcModelRouting } from "../../src/elements/model-routing";
import { ModelRouting } from "../../src/elements/react/model-routing";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const TARGETS: RouteTarget[] = [
  { id: "long", label: "Atlas Long", detail: "1M context", region: "EU" },
  { id: "main", label: "Atlas 2", region: "EU" },
  { id: "mini", label: "Swift Mini", region: "EU" },
  { id: "us", label: "Atlas 2 (US)", region: "US" },
];
const VALUE: ModelRoutingValue = {
  rules: [
    { id: "r1", name: "Long inputs", conditions: ["Input is over 100k tokens"], target: "long" },
    { id: "r2", name: "Quick lookups", conditions: ["Task is classification", "Input is under 2k tokens"], target: "mini" },
    { id: "r3", conditions: [], target: "main" },
  ],
  fallbacks: ["main", "us"],
};
const HEALTH: Record<string, RouteTargetHealth> = {
  long: { status: "down", breaker: "open", note: "Opened 3 min ago" },
  main: { status: "healthy", breaker: "closed", note: "p95 2.1s" },
  us: { status: "degraded", breaker: "half-open" },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- event details differ per test
const on = (el: Element, name: string, fn: (e: CustomEvent<Record<string, any>>) => void) => el.addEventListener(name, fn as EventListener);
const mount = (look: "standard" | "clean" = "standard", value = VALUE) =>
  fixture<TcModelRouting>(html`<tc-model-routing look=${look} .targets=${TARGETS} .value=${value} .health=${HEALTH} .residency=${["EU"]}></tc-model-routing>`);
const rules = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-mrt__rule")];
const handle = (el: Element, list: "rules" | "fallbacks", i: number) => el.querySelector<HTMLButtonElement>(`[data-list="${list}"] > [data-at="${i}"] .ui-mrt__handle`)!;
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

describe("tc-model-routing", () => {
  test("the host is a group named by the heading; both looks; the header counts and health pill", async () => {
    const el = await mount();
    expect(el.dataset.ui).toBe("mrt");
    expect(el.getAttribute("role")).toBe("group");
    expect(document.getElementById(el.getAttribute("aria-labelledby")!)!.textContent).toBe("Model routing");
    // Standard: the header on the tray, above the card
    expect(el.querySelector(":scope > .tc-head + .ui-mrt__card")).toBeTruthy();
    expect(el.querySelector(".tc-head__sub")!.textContent!.replace(/\s+/g, " ").trim()).toBe("3 rules · 2 fallbacks · Stays in EU");
    expect(el.querySelector(".ui-mrt__pill")!.textContent).toBe("1 target unavailable");
    el.look = "clean";
    el.health = { long: { status: "healthy" }, main: { status: "healthy" } };
    await settle();
    expect(el.querySelector(".ui-mrt__card")).toBeNull();
    expect(el.querySelector(".ui-mrt__pill")!.textContent).toBe("All targets healthy");
  });

  test("the route: rules in order with conditions then target; the fallback chain", async () => {
    const el = await mount();
    const rows = rules(el);
    expect(rows.map((r) => r.querySelector(".ui-mrt__rule-name")!.textContent)).toEqual(["Long inputs", "Quick lookups", "Rule 3"]);
    expect(rows[1].querySelector(".ui-mrt__conds")!.textContent!.replace(/\s+/g, " ").trim()).toBe("If Task is classification and Input is under 2k tokens");
    expect(rows[2].querySelector(".ui-mrt__conds")!.textContent!.replace(/\s+/g, " ").trim()).toBe("If any request");
    expect(rows[0].querySelector(".ui-mrt__to")!.textContent).toContain(", send to");
    expect(rows[0].querySelector(".ui-mrt__target-name")!.textContent).toBe("Atlas Long");
    expect(el.querySelector(".ui-mrt__rules")!.tagName).toBe("OL");
    expect([...el.querySelectorAll('[data-list="fallbacks"] .ui-mrt__target-name')].map((n) => n.textContent)).toEqual(["Atlas 2", "Atlas 2 (US)"]);
  });

  test("health, breaker state and residency as the app reports them", async () => {
    const el = await mount();
    const long = rules(el)[0].querySelector(".ui-mrt__target")!;
    expect(long.getAttribute("data-tone")).toBe("danger");
    expect(long.querySelector(".ui-mrt__status")!.textContent).toBe("Down");
    expect(long.querySelector(".ui-mrt__breaker")!.textContent).toBe("Breaker open");
    expect(long.querySelector(".ui-mrt__note")!.textContent).toBe("Opened 3 min ago");
    const us = el.querySelector('[data-list="fallbacks"] [data-at="1"] .ui-mrt__target')!;
    expect(us.getAttribute("data-tone")).toBe("warning");
    expect(us.querySelector(".ui-mrt__breaker")!.textContent).toBe("Breaker half-open");
    expect(us.querySelector(".ui-mrt__region")!.hasAttribute("data-outside")).toBe(true);
    expect(us.querySelector(".ui-mrt__outside")!.textContent).toBe("Outside EU");
    // A closed breaker isn't called out; no health means a neutral dot and the target's own detail
    const main = el.querySelector('[data-list="fallbacks"] [data-at="0"] .ui-mrt__target')!;
    expect(main.querySelector(".ui-mrt__breaker")).toBeNull();
    const mini = rules(el)[1].querySelector(".ui-mrt__target")!;
    expect(mini.getAttribute("data-tone")).toBe("neutral");
  });

  test("keyboard reorder: ↑/↓ on a handle, Home/End; focus stays on the moved handle; a status message says where", async () => {
    const el = await mount();
    const seen: ModelRoutingValue[] = [];
    on(el, "tc-value-change", (e) => seen.push(e.detail.value as ModelRoutingValue));
    const h = handle(el, "rules", 0);
    expect(h.getAttribute("aria-label")).toBe("Move Long inputs, position 1 of 3");
    h.focus();
    key(h, "ArrowDown");
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r2", "r1", "r3"]);
    expect(document.activeElement).toBe(handle(el, "rules", 1));
    expect(el.querySelector(":scope > .ui-mrt__sr[role=status]")!.textContent).toBe("Long inputs moved to position 2 of 3");
    key(handle(el, "rules", 1), "End");
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r2", "r3", "r1"]);
    key(handle(el, "rules", 2), "Home");
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r1", "r2", "r3"]);
    // ↑ at the top does nothing
    key(handle(el, "rules", 0), "ArrowUp");
    await settle();
    expect(seen).toHaveLength(3);
    // The chain also moves with ← / →
    const f = handle(el, "fallbacks", 1);
    f.focus();
    key(f, "ArrowLeft");
    await settle();
    expect(el.value.fallbacks).toEqual(["us", "main"]);
    expect(document.activeElement).toBe(handle(el, "fallbacks", 0));
  });

  test("pointer reorder: drag a handle past another row", async () => {
    const el = await mount();
    const h = handle(el, "rules", 0);
    const last = rules(el)[2].getBoundingClientRect();
    const start = h.getBoundingClientRect();
    const opts = { bubbles: true, pointerId: 7, button: 0, isPrimary: true };
    h.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: start.x + 4, clientY: start.y + 4 }));
    h.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: start.x + 4, clientY: last.bottom - 2 }));
    await settle();
    expect(rules(el)[0].dataset.drop).toBe("dragging");
    expect(rules(el)[2].dataset.drop).toBe("after");
    h.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: start.x + 4, clientY: last.bottom - 2 }));
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r2", "r3", "r1"]);
  });

  test("remove a rule or a fallback; add a fallback; focus doesn't fall to the page", async () => {
    const el = await mount();
    const btn = rules(el)[1].querySelector<HTMLButtonElement>(".ui-mrt__remove")!;
    expect(btn.getAttribute("aria-label")).toBe("Remove Quick lookups");
    btn.focus();
    btn.click();
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r1", "r3"]);
    expect(el.contains(document.activeElement)).toBe(true);
    el.querySelector<HTMLButtonElement>('[data-list="fallbacks"] [data-at="1"] .ui-mrt__remove')!.click();
    await settle();
    expect(el.value.fallbacks).toEqual(["main"]);
    const select = el.querySelector<HTMLSelectElement>(".ui-mrt__select")!;
    expect([...select.options].map((o) => o.value)).toEqual(["", "long", "mini", "us"]);
    select.value = "mini";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(el.value.fallbacks).toEqual(["main", "mini"]);
    expect(select.value).toBe("");
    // No chain: a warning; readonly hides the controls
    el.value = { rules: [], fallbacks: [] };
    await settle();
    expect(el.querySelector(".ui-mrt__empty")!.textContent).toContain("No rules");
    expect(el.querySelector(".ui-mrt__warn")!.textContent).toContain("No fallback");
    el.value = VALUE;
    el.readonly = true;
    await settle();
    expect(el.querySelector(".ui-mrt__handle, .ui-mrt__remove, .ui-mrt__select")).toBeNull();
  });

  test("controlled: preventDefault keeps the value", async () => {
    const el = await mount();
    on(el, "tc-value-change", (e) => e.preventDefault());
    key(handle(el, "rules", 0), "ArrowDown");
    rules(el)[2].querySelector<HTMLButtonElement>(".ui-mrt__remove")!.click();
    await settle();
    expect(el.value).toEqual(VALUE);
    expect(rules(el)).toHaveLength(3);
  });

  test("test a route: asks the app, shows pending, then the app's explanation with the matched rule and skipped target", async () => {
    const el = await mount();
    const asked: string[] = [];
    on(el, "tc-route-test", (e) => asked.push(e.detail.input as string));
    const input = el.querySelector<HTMLInputElement>(".ui-mrt__test-input")!;
    expect(document.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("Test a route");
    const submit = el.querySelector<HTMLButtonElement>(".ui-mrt__test button[type=submit]")!;
    expect(submit.disabled).toBe(true);
    input.value = "  140k-token contract  ";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    submit.click();
    await settle();
    expect(asked).toEqual(["140k-token contract"]);
    const result = el.querySelector(".ui-mrt__result")!;
    expect(result.getAttribute("role")).toBe("status");
    expect(result.textContent).toContain("Asking where “140k-token contract” would go…");
    expect(submit.textContent).toContain("Testing…");
    el.testResult = { input: "140k-token contract", rule: "r1", target: "main", reasons: ["Input is 140k tokens.", "Atlas Long's breaker is open – skipped."], skipped: ["long"] };
    await settle();
    expect(result.querySelector(".ui-mrt__verdict")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Long inputs matched, so it goes to Atlas 2.");
    expect([...result.querySelectorAll(".ui-mrt__reasons li")].map((l) => l.textContent)).toEqual(["Input is 140k tokens.", "Atlas Long's breaker is open – skipped."]);
    expect(rules(el)[0].hasAttribute("data-matched")).toBe(true);
    expect(rules(el)[0].querySelector(".ui-mrt__hit")!.textContent).toBe("Matched");
    expect(rules(el)[0].querySelector(".ui-mrt__target")!.hasAttribute("data-skipped")).toBe(true);
    expect(el.querySelector('[data-list="fallbacks"] [data-at="0"] .ui-mrt__target')!.hasAttribute("data-chosen")).toBe(true);
    // The path lights up: the matched rule, the rules below it bypassed on the way to the fallback chain
    expect(rules(el).map((r) => r.dataset.path)).toEqual(["hit", "after", "after"]);
    expect(rules(el).map((r) => r.querySelector(".ui-mrt__tag")?.textContent ?? "")).toEqual(["", "Not checked", "Not checked"]);
    const rails = [...el.querySelectorAll<HTMLElement>(".ui-mrt__rail")];
    expect(rails.map((x) => [x.hasAttribute("data-in"), x.hasAttribute("data-out")])).toEqual([
      [false, true],
      [true, true],
      [true, true],
      [true, true],
      [true, false],
    ]);
    expect(el.path!.fallbacks).toEqual(["hit", "after"]);
    expect(el.querySelector(".ui-mrt__otherwise .ui-mrt__hit")!.textContent).toBe("Fell back");
    expect(el.querySelector(".ui-mrt__req")!.textContent).toBe("Testing “140k-token contract”");
    // A rule that matched and could take it: the chain isn't needed
    el.testResult = { input: "ticket", rule: "r2", target: "mini", reasons: [] };
    await settle();
    expect(rules(el).map((r) => r.dataset.path)).toEqual(["passed", "hit", "after"]);
    expect(rules(el)[0].querySelector(".ui-mrt__tag")!.textContent).toBe("No match");
    expect(el.querySelector(".ui-mrt__otherwise .ui-mrt__tag")!.textContent).toBe("Not needed");
    // No rule and nowhere to go
    el.testResult = { input: "x", rule: null, target: null, reasons: [] };
    await settle();
    expect(result.querySelector(".ui-mrt__answer")!.getAttribute("data-state")).toBe("none");
    expect(result.textContent!.replace(/\s+/g, " ")).toContain("No rule matched – the fallback chain was used, and no target could take it.");
    expect(el.querySelector(".ui-mrt__otherwise")!.getAttribute("data-path")).toBe("hit");
    expect(el.path!.fallbacks).toEqual(["skipped", "skipped"]);
    // Prevented: nothing pending
    on(el, "tc-route-test", (e) => e.preventDefault());
    el.test("again");
    await settle();
    expect(result.textContent).not.toContain("Asking");
  });

  test("React wrapper: onChange, onTest, controlled value, and no pending test without onTest", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onChange = vi.fn();
    const onTest = vi.fn();
    let rerender: () => void = () => {};
    function App() {
      const [, set] = React.useState(0);
      rerender = () => set((n) => n + 1);
      return React.createElement(ModelRouting, { title: "Routing", targets: TARGETS, defaultValue: VALUE, onChange, onTest });
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcModelRouting>("tc-model-routing")!;
    expect(el.heading).toBe("Routing");
    await act(async () => key(handle(el, "rules", 0), "ArrowDown"));
    await settle();
    expect(onChange.mock.calls[0][0].rules.map((r: { id: string }) => r.id)).toEqual(["r2", "r1", "r3"]);
    await act(async () => rerender());
    await settle();
    expect(el.value.rules.map((r) => r.id)).toEqual(["r2", "r1", "r3"]);
    await act(async () => el.test("short ticket"));
    expect(onTest).toHaveBeenCalledWith("short ticket", el.value);
    await act(async () => root.render(React.createElement(ModelRouting, { targets: TARGETS, value: VALUE, onChange })));
    await settle();
    const ctl = host.querySelector<TcModelRouting>("tc-model-routing")!;
    await act(async () => key(handle(ctl, "rules", 0), "ArrowDown"));
    await settle();
    expect(ctl.value).toEqual(VALUE);
    await act(async () => ctl.test("no listener"));
    await settle();
    expect(ctl.querySelector(".ui-mrt__result")!.textContent).not.toContain("Asking");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: no violations in either look (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme}>
        <tc-model-routing .targets=${TARGETS} .value=${VALUE} .health=${HEALTH} .residency=${["EU"]} .testResult=${{ input: "a", rule: "r1", target: "main", reasons: ["Because."], skipped: ["long"] }}></tc-model-routing>
        <tc-model-routing look="clean" heading="Clean" .targets=${TARGETS} .value=${VALUE} .health=${HEALTH}></tc-model-routing>
        <tc-model-routing look="clean" heading="Empty" .targets=${TARGETS} .testResult=${{ input: "b", rule: null, target: null, reasons: [] }}></tc-model-routing>
      </div>`);
      await settle();
      for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) a.finish();
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });

  /* ---------- Agents, people, escalation and traffic ---------- */

  const MIXED: RouteTarget[] = [
    ...TARGETS,
    { id: "clause", label: "Clause agent", kind: "agent", region: "EU" },
    { id: "team", label: "Contracts team", kind: "person" },
  ];
  const ESCALATING: ModelRoutingValue = {
    rules: [...VALUE.rules.slice(0, 2), { id: "r4", name: "Clause questions", conditions: ["Question names a clause"], target: "clause" }],
    fallbacks: ["main"],
    escalation: { below: 0.7, target: "team", note: "Reviewed within 4 working hours" },
  };
  const TRAFFIC: Record<string, RouteTraffic> = {
    main: { requests: 300, cost: 12, quality: 0.9 },
    mini: { requests: 600, cost: 3, quality: 0.8 },
    clause: { requests: 100, cost: 15, quality: 0.95 },
  };
  const mountMixed = (look: "standard" | "clean" = "standard", extra: Partial<TcModelRouting> = {}) =>
    fixture<TcModelRouting>(html`<tc-model-routing look=${look} .targets=${MIXED} .value=${ESCALATING} .traffic=${extra.traffic ?? TRAFFIC} view=${extra.view ?? "volume"}></tc-model-routing>`);
  const shares = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-mrt__share")].map((r) => [r.dataset.id, r.querySelector(".ui-mrt__share-figure")!.textContent]);

  test("targets can be agents or people: drawn with their own mark and named in words", async () => {
    const el = await mountMixed();
    const clause = rules(el)[2].querySelector<HTMLElement>(".ui-mrt__target")!;
    expect(clause.dataset.kind).toBe("agent");
    expect(clause.querySelector(".ui-mrt__kind-icon")).toBeTruthy();
    expect(clause.querySelector(".ui-mrt__kind")!.textContent).toBe("Agent");
    const model = rules(el)[0].querySelector<HTMLElement>(".ui-mrt__target")!;
    expect(model.dataset.kind).toBe("model");
    expect(model.querySelector(".ui-mrt__kind")).toBeNull();
    // Add a fallback names the kind of agents and people
    expect([...el.querySelectorAll(".ui-mrt__select option")].map((o) => o.textContent)).toContain("Contracts team · Person");
  });

  test("escalation: its own path with the threshold in words; an escalated test lights it", async () => {
    const el = await mountMixed();
    const esc = el.querySelector<HTMLElement>(".ui-mrt__escalation")!;
    expect(esc.getAttribute("role")).toBe("group");
    expect(document.getElementById(esc.getAttribute("aria-labelledby")!)!.textContent).toBe("If unsure, escalate");
    expect(esc.querySelector(".ui-mrt__cond")!.textContent).toBe("Confidence is under 70%");
    expect(esc.querySelector(".ui-mrt__target")!.getAttribute("data-kind")).toBe("person");
    expect(esc.querySelector(".ui-mrt__esc-note")!.textContent).toBe("Reviewed within 4 working hours");
    expect(esc.dataset.path).toBe("");
    el.testResult = { input: "Is this an order form?", rule: null, target: "team", escalated: true, reasons: ["The classifier is 52% sure."] };
    await settle();
    expect(esc.dataset.path).toBe("hit");
    expect(esc.querySelector(".ui-mrt__hit")!.textContent).toBe("Escalated");
    expect(el.path!.fallbacks).toEqual(["after"]);
    expect(el.querySelector(".ui-mrt__otherwise")!.getAttribute("data-path")).toBe("after");
    expect(el.querySelector(".ui-mrt__verdict")!.textContent!.replace(/\s+/g, " ")).toBe("No rule matched, but confidence was under 70%, so it escalates to Contracts team.");
    el.testResult = { input: "short", rule: "r2", target: "mini", reasons: [] };
    await settle();
    expect(esc.dataset.path).toBe("after");
    // Reordering keeps the escalation in the value
    let sent: ModelRoutingValue | undefined;
    on(el, "tc-value-change", (e) => (sent = e.detail.value as ModelRoutingValue));
    key(handle(el, "rules", 0), "ArrowDown");
    await settle();
    expect(sent!.escalation).toEqual(ESCALATING.escalation);
  });

  test("traffic: one row per target, most first, by volume, cost or quality", async () => {
    const el = await mountMixed();
    const section = el.querySelector<HTMLElement>(".ui-mrt__traffic")!;
    expect(document.getElementById(section.getAttribute("aria-labelledby")!)!.textContent).toBe("Recent traffic");
    // Volume: shares worked out from requests
    expect(shares(el)).toEqual([
      ["mini", "60% · 600 requests"],
      ["main", "30% · 300 requests"],
      ["clause", "10% · 100 requests"],
    ]);
    expect(el.querySelector(".ui-mrt__shares")!.getAttribute("aria-label")).toBe("Recent traffic, by volume");
    expect([...el.querySelectorAll<HTMLElement>(".ui-mrt__seg")].map((x) => x.style.flexGrow)).toEqual(["0.6", "0.3", "0.1"]);
    expect(el.querySelector(".ui-mrt__share .ui-mrt__share-name")!.textContent).toBe("Swift Mini");
    expect(el.querySelector('.ui-mrt__share[data-id="clause"] .ui-mrt__kind')!.textContent).toBe("Agent");
    // A target keeps its colour whatever the order
    const colour = (id: string) => el.querySelector<HTMLElement>(`.ui-mrt__share[data-id="${id}"] .ui-mrt__swatch`)!.style.background;
    const mini = colour("mini");
    el.view = "cost";
    await settle();
    expect(shares(el)).toEqual([
      ["clause", "$15.00 · 50% of spend"],
      ["main", "$12.00 · 40% of spend"],
      ["mini", "$3.00 · 10% of spend"],
    ]);
    expect(colour("mini")).toBe(mini);
    el.view = "quality";
    await settle();
    expect(shares(el)).toEqual([
      ["clause", "95% quality"],
      ["main", "90% quality"],
      ["mini", "80% quality"],
    ]);
    // Quality doesn't add up: no stacked split, each bar against 100%
    expect(el.querySelector(".ui-mrt__split")).toBeNull();
    expect(el.querySelector<HTMLElement>('.ui-mrt__share[data-id="mini"] .ui-mrt__share-bar > span')!.style.width).toBe("80%");
  });

  test("the view switch: a radio group with one tab stop; cancelable tc-view-change; views without data are left out", async () => {
    const el = await mountMixed();
    const seen: RouteViewChange[] = [];
    on(el, "tc-view-change", (e) => seen.push(e.detail as RouteViewChange));
    const group = el.querySelector(".ui-mrt__views")!;
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(group.getAttribute("aria-label")).toBe("Show traffic by");
    const radios = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-mrt__view")];
    expect(radios().map((r) => [r.textContent, r.getAttribute("aria-checked"), r.tabIndex])).toEqual([
      ["Volume", "true", 0],
      ["Cost", "false", -1],
      ["Quality", "false", -1],
    ]);
    radios()[0].focus();
    key(radios()[0], "ArrowRight");
    await settle();
    expect(seen).toEqual([{ view: "cost" }]);
    expect(el.view).toBe("cost");
    expect(el.getAttribute("view")).toBe("cost");
    expect(document.activeElement!.textContent).toBe("Cost");
    key(document.activeElement!, "End");
    await settle();
    expect(el.view).toBe("quality");
    key(document.activeElement!, "ArrowRight");
    await settle();
    expect(el.view).toBe("volume");
    // Prevented: reported, not applied
    on(el, "tc-view-change", (e) => e.preventDefault());
    radios()[1].click();
    await settle();
    expect(seen.at(-1)).toEqual({ view: "cost" });
    expect(el.view).toBe("volume");
    // Only volume data: no switch; a view with no data falls back to one that has it
    el.traffic = { main: { share: 0.7 }, mini: { share: 0.3 } };
    el.view = "cost";
    await settle();
    expect(el.querySelector(".ui-mrt__views")).toBeNull();
    // The numbers roll to the new split
    await expect.poll(() => shares(el), { timeout: 3000 }).toEqual([
      ["main", "70%"],
      ["mini", "30%"],
    ]);
    // No traffic: no section
    el.traffic = {};
    await settle();
    expect(el.querySelector(".ui-mrt__traffic")).toBeNull();
  });

  test("traffic numbers roll to new values when the page raises them", async () => {
    const el = await mountMixed();
    el.traffic = { ...TRAFFIC, mini: { ...TRAFFIC.mini, requests: 900 } };
    await settle();
    await expect.poll(() => el.querySelector('.ui-mrt__share[data-id="mini"] .ui-mrt__share-figure')!.textContent, { timeout: 3000 }).toBe("69% · 900 requests");
  });

  test("React wrapper: view uncontrolled with onViewChange; controlled view is reported, not applied", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onViewChange = vi.fn();
    await act(async () => root.render(React.createElement(ModelRouting, { targets: MIXED, defaultValue: ESCALATING, traffic: TRAFFIC, defaultView: "cost", onViewChange })));
    await settle();
    const el = host.querySelector<TcModelRouting>("tc-model-routing")!;
    expect(el.view).toBe("cost");
    await act(async () => el.querySelectorAll<HTMLButtonElement>(".ui-mrt__view")[2].click());
    await settle();
    expect(onViewChange).toHaveBeenCalledWith("quality");
    expect(el.view).toBe("quality");
    await act(async () => root.render(React.createElement(ModelRouting, { targets: MIXED, defaultValue: ESCALATING, traffic: TRAFFIC, view: "volume", onViewChange })));
    await settle();
    await act(async () => el.querySelectorAll<HTMLButtonElement>(".ui-mrt__view")[1].click());
    await settle();
    expect(onViewChange).toHaveBeenLastCalledWith("cost");
    expect(el.view).toBe("volume");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: agents, escalation and traffic in both looks (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme}>
        <tc-model-routing heading="Mixed" .targets=${MIXED} .value=${ESCALATING} .traffic=${TRAFFIC} .testResult=${{ input: "a", rule: null, target: "team", escalated: true, reasons: [] }}></tc-model-routing>
        <tc-model-routing look="clean" heading="Mixed clean" view="cost" .targets=${MIXED} .value=${ESCALATING} .traffic=${TRAFFIC}></tc-model-routing>
        <tc-model-routing look="clean" heading="Quality" view="quality" .targets=${MIXED} .value=${ESCALATING} .traffic=${TRAFFIC} .testResult=${{ input: "b", rule: "r1", target: "long", reasons: [] }}></tc-model-routing>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });

  test("theme and motion: no .dark colours; reduced motion turns animation off", () => {
    const css = (customElements.get("tc-model-routing") as unknown as { css: string }).css;
    expect(css).not.toMatch(/\.dark|data-(?:tc-)?theme/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\[data-ui="mrt"\] \*/);
  });
});
