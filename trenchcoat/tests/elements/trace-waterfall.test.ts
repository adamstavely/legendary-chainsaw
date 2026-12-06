/*
 * <tc-trace-waterfall> in real browsers – the React component's contract and regression checks, ported. The clock
 * tests fake Date and the timers (animation frames stay real, so fixtures settle).
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/trace-waterfall";
import type { TcTraceWaterfall, TraceOpenChange, TraceSortChange, TraceSpan, TraceViewChange } from "../../src/elements/trace-waterfall";
import { TraceWaterfall, type TraceSpan as ReactSpan } from "../../src/elements/react/trace-waterfall";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

const fakeClock = () => vi.useFakeTimers({ now: 1_000_000, toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
const updates = async (el: TcTraceWaterfall) => {
  for (let i = 0; i < 3; i++) await el.updateComplete;
};
const advance = async (el: TcTraceWaterfall, ms: number) => {
  vi.advanceTimersByTime(ms);
  await updates(el);
};

const running: TraceSpan = { id: "run", name: "Run", kind: "agent", status: "running", start: 0, children: [{ id: "llm", name: "Plan", kind: "llm", status: "running", start: 0 }] };
const done: TraceSpan = {
  id: "run",
  name: "Run",
  kind: "agent",
  status: "done",
  start: 0,
  end: 3000,
  children: [
    { id: "a", name: "Plan", kind: "llm", status: "done", start: 0, end: 1000, detail: "opus" },
    { id: "b", name: "search", kind: "tool", status: "failed", start: 1000, end: 2000 },
    { id: "c", name: "Write", kind: "llm", status: "done", start: 2000, end: 3000 },
  ],
};
const many = (n: number, isRunning = false): TraceSpan => ({
  id: "run",
  name: "Run",
  kind: "agent",
  status: isRunning ? "running" : "done",
  start: 0,
  end: isRunning ? undefined : 9000,
  children: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `span ${i}`, kind: "tool" as const, status: isRunning ? ("running" as const) : ("done" as const), start: i, end: isRunning ? undefined : i + 500 })),
});

// The "now" position lives on the time layer, so a tick doesn't restyle every row
const at = (el: Element) => el.querySelector<HTMLElement>(".ui-tw__layer")!.style.getPropertyValue("--tc-trace-waterfall-at");
const rows = (el: Element) => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

describe("tc-trace-waterfall", () => {
  test("the host is the root; the tree is named by the heading", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000" heading="Agent trace"></tc-trace-waterfall>`);
    expect(el.dataset.ui).toBe("tw");
    expect(el.dataset.look).toBe("clean");
    expect(el.querySelector('[role="tree"]')!.getAttribute("aria-label")).toBe("Agent trace");
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Agent trace");
    expect(el.querySelector(".ui-tw__pill")!.textContent).toBe("Done");
    expect(el.hasAttribute("data-live")).toBe(false);
  });

  test("the own clock reads the real time after the first update and runs while spans run", async () => {
    fakeClock();
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} started-at=${1_000_000 - 4000}></tc-trace-waterfall>`);
    expect(at(el)).toBe("4000");
    await advance(el, 1000);
    expect(at(el)).toBe("5000");
  });

  test("the own clock moves running bars and durations, pauses when hidden, and rescales the axis", async () => {
    fakeClock();
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} started-at=${1_000_000 - 2000}></tc-trace-waterfall>`);
    const llm = () => rows(el)[1];
    const bar = () => llm().querySelector<HTMLElement>("[data-bar]")!;
    await advance(el, 100);
    await advance(el, 1500);
    expect(bar().style.getPropertyValue("--d")).toBe("3600");
    expect(llm().querySelector(".ui-tw__tag")!.textContent).toBe("3.6s");
    expect(llm().getAttribute("aria-label")).toBeNull();
    expect(llm().textContent!.replace(/\s+/g, "")).toContain("Plan,LLMcall,Running,3.6s");
    expect(el.querySelector(".ui-tw__stat .ui-tw__amount")!.textContent).toBe("3.6s");

    // A hidden tab stops the clock; it catches up when the tab shows again
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    await updates(el);
    expect(el.hasAttribute("data-offscreen")).toBe(true);
    await advance(el, 1000);
    expect(bar().style.getPropertyValue("--d")).toBe("3600");
    visibility.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    await updates(el);
    expect(bar().style.getPropertyValue("--d")).toBe("4600");

    // Past the axis, the range rescales
    const ticks = () => [...el.querySelectorAll(".ui-tw__tick:not([data-leaving])")].map((t) => t.textContent);
    const before = ticks();
    await advance(el, 5000);
    await advance(el, 100);
    expect(at(el)).toBe("9700");
    expect(ticks()).not.toEqual(before);
  });

  test("now is epoch ms read against startedAt; elapsed is ms into the run; now alone keeps its old meaning", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} started-at="500000" now="503000"></tc-trace-waterfall>`);
    expect(at(el)).toBe("3000");
    el.startedAt = undefined;
    el.now = undefined;
    el.elapsed = 2500;
    await settle();
    expect(at(el)).toBe("2500");
    el.elapsed = undefined;
    el.now = 1200;
    await settle();
    expect(at(el)).toBe("1200");
  });

  test("controlled collapsed: a fold is reported, not applied; uncontrolled it applies", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} elapsed="1000"></tc-trace-waterfall>`);
    const seen: string[][] = [];
    const block = (e: Event) => {
      seen.push((e as CustomEvent<{ collapsed: string[] }>).detail.collapsed);
      e.preventDefault();
    };
    el.addEventListener("tc-collapsed-change", block);
    const run = rows(el)[0];
    key(run, "ArrowLeft");
    await settle();
    expect(seen).toEqual([["run"]]);
    expect(run.getAttribute("aria-expanded")).toBe("true");
    el.removeEventListener("tc-collapsed-change", block);
    key(run, "ArrowLeft");
    await settle();
    expect(run.getAttribute("aria-expanded")).toBe("false");
    expect(el.collapsed).toEqual(["run"]);
    // A folded parent shows how many rows it hides, and its children as marks on its bar
    expect(run.querySelector(".ui-tw__more")!.textContent).toBe("+1 folded");
    expect(run.querySelectorAll(".ui-tw__mark")).toHaveLength(1);
  });

  test("opening reports the span with the id", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} elapsed="1000"></tc-trace-waterfall>`);
    let got: TraceOpenChange | undefined;
    el.addEventListener("tc-open-change", (e) => (got = ((e as CustomEvent).detail as TraceOpenChange)));
    key(rows(el)[1], "Enter");
    await settle();
    expect(got!.openId).toBe("llm");
    expect(got!.span!.id).toBe("llm");
    expect(el.querySelector('[role="dialog"]')).toBeTruthy();
  });

  test("rows are named by their visible content plus kind and status, with their place among siblings", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    const r = rows(el);
    for (const x of r) expect(x.hasAttribute("aria-label")).toBe(false);
    expect(r[1].textContent).toContain("Plan");
    expect(r[1].textContent).toContain("opus");
    expect(r[1].textContent).toContain("LLM call, Done");
    expect(r[2].textContent).toContain("Tool call, Failed");
    expect(r[2].getAttribute("aria-posinset")).toBe("2");
    expect(r[2].getAttribute("aria-setsize")).toBe("3");
    expect(r[2].getAttribute("data-kind")).toBe("tool");
    // The slowest finished call is marked (all three take 1s: the first wins)
    expect(r[1].querySelector(".ui-tw__tag .ui-tw__slow")).toBeTruthy();
  });

  test("Enter moves focus into the details; Escape brings it back to the row", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    const row = rows(el)[1];
    row.focus();
    key(row, "Enter");
    await settle();
    const dialog = el.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(document.activeElement).toBe(dialog);
    expect(dialog.getAttribute("aria-label")).toBe("Plan details");
    expect(row.getAttribute("aria-selected")).toBe("true");
    key(dialog, "Escape");
    await settle();
    expect(document.activeElement).toBe(row);
  });

  test("a click opens the details without taking focus from the row; a click outside closes them", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    const row = rows(el)[1];
    row.focus();
    row.click();
    await settle();
    expect(el.querySelector('[role="dialog"]')).toBeTruthy();
    expect(document.activeElement).toBe(row);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await settle();
    expect(el.openId).toBeNull();
  });

  test("moving to another row closes the details, so they never cover the focused row", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000" open-id="a"></tc-trace-waterfall>`);
    const seen: (string | null)[] = [];
    el.addEventListener("tc-open-change", (e) => seen.push(((e as CustomEvent).detail as TraceOpenChange).openId));
    const r = rows(el);
    r[1].focus();
    key(r[1], "ArrowDown");
    await settle();
    expect(seen).toEqual([null]);
    expect(document.activeElement).toBe(r[2]);
  });

  test("the close button returns focus to the row; the page closing the details doesn't drop focus to body", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000" open-id="b"></tc-trace-waterfall>`);
    const block = (e: Event) => e.preventDefault();
    el.addEventListener("tc-open-change", block);
    const close = el.querySelector<HTMLButtonElement>('[aria-label="Close details"]')!;
    close.focus();
    close.click();
    await settle();
    expect(document.activeElement).toBe(rows(el)[2]);
    el.querySelector<HTMLButtonElement>('[aria-label="Close details"]')!.focus();
    el.openId = null;
    await settle();
    await expect.poll(() => document.activeElement?.getAttribute("role"), { timeout: 3000 }).toBe("treeitem");
  });

  test("folding the parent of the focused row hands focus to the parent", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    const r = rows(el);
    r[2].focus();
    key(r[2], "ArrowLeft"); // to the parent
    await settle();
    expect(document.activeElement).toBe(r[0]);
    key(r[0], "ArrowLeft"); // fold
    await settle();
    expect(r[0].getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(r[0]);
    expect(r[1].getAttribute("aria-hidden")).toBe("true");
    key(r[0], "ArrowRight"); // unfold
    await settle();
    expect(r[0].getAttribute("aria-expanded")).toBe("true");
  });

  test("one row is in the tab order; Home and End move", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    expect(rows(el).map((r) => r.tabIndex)).toEqual([0, -1, -1, -1]);
    rows(el)[0].focus();
    key(rows(el)[0], "End");
    await settle();
    expect(document.activeElement).toBe(rows(el)[3]);
    expect(rows(el).map((r) => r.tabIndex)).toEqual([-1, -1, -1, 0]);
    key(rows(el)[3], "Home");
    await settle();
    expect(document.activeElement).toBe(rows(el)[0]);
  });

  test("a long trace renders a window of rows; the keyboard still reaches every row", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${many(500)} elapsed="9000"></tc-trace-waterfall>`);
    const tree = el.querySelector('[role="tree"]')!;
    expect(tree.hasAttribute("data-virtual")).toBe(true);
    expect(rows(el).length).toBeLessThan(100);
    rows(el)[0].focus();
    key(rows(el)[0], "End");
    await settle();
    await settle();
    const last = document.activeElement as HTMLElement;
    expect(last.getAttribute("role")).toBe("treeitem");
    expect(last.textContent).toContain("span 499");
    expect(last.getAttribute("aria-posinset")).toBe("500");
    expect(last.getAttribute("tabindex")).toBe("0");
    key(last, "Home");
    await settle();
    expect((document.activeElement as HTMLElement).textContent).toContain("Run");
  });

  test("short traces render every row", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${many(50)} elapsed="9000"></tc-trace-waterfall>`);
    expect(rows(el)).toHaveLength(51);
    expect(el.querySelector('[role="tree"]')!.hasAttribute("data-virtual")).toBe(false);
  });

  test("the sheen runs on at most 20 running bars and the host pauses its animations off-screen", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${many(40, true)} elapsed="1000"></tc-trace-waterfall>`);
    expect(el.querySelectorAll("[data-bar][data-shine]").length).toBe(20);
    expect(el.hasAttribute("data-offscreen")).toBe(false);
    expect(el.hasAttribute("data-live")).toBe(true);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(el.hasAttribute("data-offscreen")).toBe(true);
  });

  test("the clock position is not set on the host (a tick would restyle every row)", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${running} elapsed="1200"></tc-trace-waterfall>`);
    expect(el.style.getPropertyValue("--tc-trace-waterfall-at")).toBe("");
    expect(at(el)).toBe("1200");
    expect(el.style.getPropertyValue("--tc-trace-waterfall-range")).toBe("10000");
  });

  test("costs and tokens add up in the numbers on top; a span's icon element is cloned", async () => {
    const logo = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    logo.setAttribute("data-mine", "");
    const root: TraceSpan = { ...done, children: [{ ...done.children![0], cost: 0.05, tokensIn: 1200, tokensOut: 300, icon: logo }, done.children![1]] };
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${root} elapsed="3000"></tc-trace-waterfall>`);
    const stats = Object.fromEntries([...el.querySelectorAll(".ui-tw__stat")].map((s) => [s.querySelector("dt")!.textContent, s.querySelector("dd")!.textContent]));
    expect(stats).toEqual({ Duration: "3.0s", Cost: "$0.05", Tokens: "1.5k", "LLM calls": "1", "Tool calls": "1", Errors: "1" });
    expect(rows(el)[1].querySelector('.ui-tw__icon[data-logo] svg[data-mine]')).toBeTruthy();
    expect(logo.isConnected).toBe(false);
  });

  test("axe: no violations in either look", async () => {
    const wrap = await fixture(html`<div>
      <tc-trace-waterfall .root=${done} elapsed="3000" open-id="b"></tc-trace-waterfall>
      <tc-trace-waterfall look="clean" heading="Clean trace" .root=${running} elapsed="1500"></tc-trace-waterfall>
    </div>`);
    // An animation cancelled by a re-render rejects `finished` (WebKit); that one is done too
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
    const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  /* ---------- The critical path and the cost list ---------- */

  // plan → slow (s1 → s2) → write is the chain the run waited on; fast ran alongside slow for free
  const branchy: TraceSpan = {
    id: "run",
    name: "Review run",
    kind: "agent",
    status: "done",
    start: 0,
    end: 10000,
    children: [
      { id: "plan", name: "Plan the review", kind: "llm", status: "done", start: 0, end: 1000, cost: 0.05 },
      { id: "fast", name: "list_files", kind: "tool", status: "done", start: 1000, end: 3000 },
      {
        id: "slow",
        name: "Reader",
        kind: "subagent",
        status: "done",
        start: 1000,
        end: 7000,
        children: [
          { id: "s1", name: "fetch_doc", kind: "tool", status: "done", start: 1100, end: 4000 },
          { id: "s2", name: "Summarize", kind: "llm", status: "done", start: 4100, end: 6900, cost: 0.2 },
        ],
      },
      { id: "write", name: "Write the findings", kind: "llm", status: "done", start: 7000, end: 10000, cost: 0.25 },
    ],
  };
  const critical = (el: Element) => Object.fromEntries(rows(el).map((r) => [r.dataset.id, r.dataset.critical]));

  test("critical-path: worked out from the timings, the rest dimmed, the path in words", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${branchy} elapsed="10000"></tc-trace-waterfall>`);
    expect(el.querySelector(".ui-tw__critical")).toBeNull();
    expect(rows(el)[0].dataset.critical).toBeUndefined();
    el.criticalPath = true;
    await settle();
    expect(el.hasAttribute("critical-path")).toBe(true);
    expect(critical(el)).toEqual({ run: "on", plan: "on", fast: "off", slow: "on", s1: "on", s2: "on", write: "on" });
    expect(el.querySelector(".ui-tw__critical")!.textContent).toBe("Critical path: 4 spans, 9.7s of 10s");
    expect(el.criticalSummary).toBe("Critical path: 4 spans, 9.7s of 10s");
    // Dimmed with token colours, not opacity; the path's bars get the accent edge
    const fast = el.querySelector<HTMLElement>('.ui-tw__row[data-id="fast"] .ui-tw__bar')!;
    const write = el.querySelector<HTMLElement>('.ui-tw__row[data-id="write"] .ui-tw__bar')!;
    await finish(el);
    expect(getComputedStyle(fast).opacity).toBe("1");
    expect(getComputedStyle(fast).backgroundColor).not.toBe(getComputedStyle(el.querySelector<HTMLElement>('.ui-tw__row[data-id="plan"] .ui-tw__bar')!).backgroundColor);
    expect(getComputedStyle(write).boxShadow).not.toBe("none");
    // Screen readers hear it on each span of the path
    expect(el.querySelector('.ui-tw__row[data-id="write"] .ui-tw__sr')!.textContent).toContain("on the critical path");
    expect(el.querySelector('.ui-tw__row[data-id="fast"] .ui-tw__sr')!.textContent).not.toContain("critical");
  });

  test("critical-path on a live run: running spans count as ending last, and only the count is said until it ends", async () => {
    const live: TraceSpan = {
      id: "run",
      name: "Run",
      kind: "agent",
      status: "running",
      start: 0,
      children: [
        { id: "plan", name: "Plan", kind: "llm", status: "done", start: 0, end: 1000 },
        { id: "fast", name: "Lookup", kind: "tool", status: "done", start: 1100, end: 2000 },
        { id: "slow", name: "Reader", kind: "subagent", status: "running", start: 1100 },
      ],
    };
    // The own clock (startedAt, no now) never re-runs the update each frame – the path must not depend on it
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall critical-path .root=${live} .startedAt=${Date.now()}></tc-trace-waterfall>`);
    expect(critical(el)).toEqual({ run: "on", plan: "on", fast: "off", slow: "on" });
    expect(el.criticalSummary).toBe("Critical path so far: 2 spans");
    el.root = { ...live, status: "done", end: 5000, children: live.children!.map((c) => (c.id === "slow" ? { ...c, status: "done" as const, end: 5000 } : c)) };
    await settle();
    expect(el.criticalSummary).toBe("Critical path: 2 spans, 4.9s of 5.0s");
  });

  test("criticalSpans: the app's own path overrides the worked-out one", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall critical-path .criticalSpans=${["run", "fast"]} .root=${branchy} elapsed="10000"></tc-trace-waterfall>`);
    expect(critical(el)).toEqual({ run: "on", plan: "off", fast: "on", slow: "off", s1: "off", s2: "off", write: "off" });
    expect(el.querySelector(".ui-tw__critical")!.textContent).toBe("Critical path: 1 span, 2.0s of 10s");
  });

  test("Order by Cost lists the calls most expensive first, with bars and shares; the keyboard moves between orders", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall .root=${branchy} elapsed="10000"></tc-trace-waterfall>`);
    const seen: TraceSortChange[] = [];
    el.addEventListener("tc-sort-change", (e) => seen.push((e as unknown as CustomEvent<TraceSortChange>).detail));
    const radios = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-tw__sort")];
    expect(el.querySelector('.ui-tw__sorts[role="radiogroup"]')!.getAttribute("aria-label")).toBe("Order by");
    expect(radios().map((r) => [r.textContent, r.getAttribute("aria-checked"), r.tabIndex])).toEqual([
      ["Timeline", "true", 0],
      ["Cost", "false", -1],
    ]);
    expect(el.querySelector(".ui-tw__costs")).toBeNull();
    radios()[1].click();
    await settle();
    expect(seen).toEqual([{ sort: "cost" }]);
    expect(el.sort).toBe("cost");
    expect(el.getAttribute("sort")).toBe("cost");
    expect(el.querySelector<HTMLElement>(".ui-tw__body")!.hidden).toBe(true);
    const list = el.querySelector(".ui-tw__costs")!;
    expect(list.tagName).toBe("OL");
    expect(list.getAttribute("aria-label")).toBe("Calls by cost, most expensive first");
    const items = [...list.querySelectorAll<HTMLElement>(".ui-tw__cost")];
    expect(items.map((i) => i.querySelector(".ui-tw__title")!.textContent)).toEqual(["Write the findings", "Summarize", "Plan the review"]);
    expect(items.map((i) => i.querySelector(".ui-tw__cost-amount")!.textContent!.replace(/\s+/g, " "))).toEqual(["$0.25 · 50% of the run's cost", "$0.20 · 40% of the run's cost", "$0.05 · 10% of the run's cost"]);
    expect(items.map((i) => i.querySelector<HTMLElement>(".ui-tw__cost-bar > span")!.style.width)).toEqual(["100%", "80%", "20%"]);
    // Arrows move the choice and the focus; prevented, the order stays
    const checked = el.querySelector<HTMLButtonElement>('.ui-tw__sort[aria-checked="true"]')!;
    checked.focus();
    key(checked, "ArrowLeft");
    await settle();
    expect(el.sort).toBe("time");
    expect(document.activeElement!.textContent).toBe("Timeline");
    expect(el.querySelector(".ui-tw__costs")).toBeNull();
    el.addEventListener("tc-sort-change", (e) => e.preventDefault());
    key(document.activeElement!, "End");
    await settle();
    expect(seen.at(-1)).toEqual({ sort: "cost" });
    expect(el.sort).toBe("time");
  });

  test("without costs there is no Order by, and sort=cost shows the timeline", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall sort="cost" .root=${done} elapsed="3000"></tc-trace-waterfall>`);
    expect(el.querySelector(".ui-tw__sorts")).toBeNull();
    expect(el.querySelector(".ui-tw__costs")).toBeNull();
    expect(el.querySelector<HTMLElement>(".ui-tw__body")!.hidden).toBe(false);
  });

  test("React wrapper: defaultSort and onSortChange uncontrolled; controlled sort is reported, not applied", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onSortChange = vi.fn();
    await act(async () => root.render(React.createElement(TraceWaterfall, { root: branchy as ReactSpan, elapsed: 10000, defaultSort: "cost", onSortChange, criticalPath: true })));
    await settle();
    const el = host.querySelector<TcTraceWaterfall>("tc-trace-waterfall")!;
    expect(el.sort).toBe("cost");
    expect(el.criticalPath).toBe(true);
    await act(async () => el.querySelectorAll<HTMLButtonElement>(".ui-tw__sort")[0].click());
    await settle();
    expect(onSortChange).toHaveBeenCalledWith("time");
    expect(el.sort).toBe("time");
    await act(async () => root.render(React.createElement(TraceWaterfall, { root: branchy as ReactSpan, elapsed: 10000, sort: "time", onSortChange })));
    await settle();
    await act(async () => el.querySelectorAll<HTMLButtonElement>(".ui-tw__sort")[1].click());
    await settle();
    expect(onSortChange).toHaveBeenLastCalledWith("cost");
    expect(el.sort).toBe("time");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: the critical path and the cost list in both looks (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme}>
        <tc-trace-waterfall critical-path .root=${branchy} elapsed="10000" heading="Critical"></tc-trace-waterfall>
        <tc-trace-waterfall look="clean" critical-path .root=${branchy} elapsed="10000" heading="Critical clean"></tc-trace-waterfall>
        <tc-trace-waterfall sort="cost" critical-path .root=${branchy} elapsed="10000" heading="Costs"></tc-trace-waterfall>
        <tc-trace-waterfall look="clean" sort="cost" .root=${branchy} elapsed="10000" heading="Costs clean"></tc-trace-waterfall>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  /* ---------- The flame graph (Clean) ---------- */

  // A run with a sub-agent: two "Draft" calls in it to merge, a tool between them, and a last tool call
  const nested: TraceSpan = {
    id: "run",
    name: "Run",
    kind: "agent",
    status: "done",
    start: 0,
    end: 4000,
    children: [
      {
        id: "sub",
        name: "Writer",
        kind: "subagent",
        status: "done",
        start: 0,
        end: 3000,
        children: [
          { id: "d1", name: "Draft", kind: "llm", status: "done", start: 0, end: 1000, cost: 0.3, tokensIn: 300, tokensOut: 100 },
          { id: "t1", name: "lookup", kind: "tool", status: "failed", start: 1000, end: 2000 },
          { id: "d2", name: "Draft", kind: "llm", status: "done", start: 2000, end: 3000, cost: 0.1, tokensIn: 100, tokensOut: 100 },
        ],
      },
      { id: "w", name: "save", kind: "tool", status: "done", start: 3000, end: 4000 },
    ],
  };
  const text = (n: Element | null | undefined) => (n?.textContent ?? "").replace(/\s+/g, " ").trim();
  const flame = (attrs: { aggregate?: boolean; metric?: string; critical?: boolean } = {}) =>
    fixture<TcTraceWaterfall>(
      html`<tc-trace-waterfall look="clean" view="flame" heading="Trace" .root=${nested} ?aggregate=${!!attrs.aggregate} metric=${attrs.metric ?? "time"} ?critical-path=${!!attrs.critical}></tc-trace-waterfall>`,
    );
  const box = (el: Element, id: string) => el.querySelector<HTMLElement>(`.ui-tw__flame-node[data-id="${CSS.escape(id)}"]`)!;
  const pct = (el: HTMLElement, prop: "left" | "width") => Math.round(parseFloat(el.style[prop]) * 100) / 100;

  test("flame: spans stacked by depth, as wide as their time, read as a tree with total and self", async () => {
    const el = await flame();
    expect(el.querySelector<HTMLElement>(".ui-tw__body")!.hidden).toBe(true);
    const tree = el.querySelector('.ui-tw__flame-graph[role="tree"]')!;
    expect(tree.getAttribute("aria-label")).toBe("Trace: time by span");
    expect([...tree.querySelectorAll('[role="treeitem"]')].map((n) => (n as HTMLElement).dataset.id)).toEqual(["run", "sub", "d1", "t1", "d2", "w"]);
    expect(pct(box(el, "run"), "width")).toBe(100);
    expect(pct(box(el, "sub"), "width")).toBe(75);
    expect(pct(box(el, "w"), "left")).toBe(75);
    expect(pct(box(el, "t1"), "left")).toBe(25);
    expect(box(el, "t1").getAttribute("aria-level")).toBe("3");
    expect(box(el, "t1").getAttribute("aria-posinset")).toBe("2");
    expect(box(el, "t1").getAttribute("aria-setsize")).toBe("3");
    expect(box(el, "t1").dataset.status).toBe("failed");
    expect(box(el, "sub").getAttribute("aria-label")).toBe("Writer, Sub-agent, 3.0s total, 0ms self, 75% of the run");
    expect(box(el, "run").getAttribute("aria-label")).toBe("Run, Agent run, 4.0s total, 0ms self, 100% of the run");
    // One tab stop, on the top box
    expect([...tree.querySelectorAll<HTMLElement>("[tabindex]")].filter((n) => n.tabIndex === 0).map((n) => n.dataset.id)).toEqual(["run"]);
    // Hover says a box's total and self
    box(el, "d1").dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    await settle();
    expect([...el.querySelector(".ui-tw__flame-info")!.children].map(text)).toEqual(["Draft", "LLM call", "Total 1.0s", "Self 1.0s"]);
  });

  test("flame: the header's switch flips the view – a radio group, tc-view-change cancelable", async () => {
    const el = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall look="clean" views="waterfall flame" .root=${nested}></tc-trace-waterfall>`);
    const seen: TraceViewChange[] = [];
    el.addEventListener("tc-view-change", (e) => seen.push((e as CustomEvent<TraceViewChange>).detail));
    const group = el.querySelector('.tc-head [role="radiogroup"][aria-label="View"]')!;
    const radios = [...group.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    expect(radios.map(text)).toEqual(["Waterfall", "Flame graph"]);
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    radios[1].click();
    await settle();
    expect(el.view).toBe("flame");
    expect(el.getAttribute("view")).toBe("flame");
    expect(el.querySelector(".ui-tw__flame-graph")).not.toBeNull();
    key(radios[1], "ArrowLeft");
    await settle();
    expect(el.view).toBe("waterfall");
    expect(document.activeElement).toBe(radios[0]);
    el.addEventListener("tc-view-change", (e) => e.preventDefault(), { once: true });
    radios[1].click();
    await settle();
    expect(el.view).toBe("waterfall");
    expect(seen.map((d) => d.view)).toEqual(["flame", "waterfall", "flame"]);
    // Without both views there's no switch
    const one = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall look="clean" .root=${nested}></tc-trace-waterfall>`);
    expect(one.querySelector(".ui-tw__views")).toBeNull();
  });

  test("flame: arrows move to parent, child and sibling; Enter zooms in, Escape and the breadcrumb zoom out", async () => {
    const el = await flame();
    const focused = () => (document.activeElement as HTMLElement | null)?.dataset.id;
    box(el, "run").focus();
    key(box(el, "run"), "ArrowDown");
    await settle();
    expect(focused()).toBe("sub");
    key(box(el, "sub"), "ArrowRight");
    await settle();
    expect(focused()).toBe("w");
    key(box(el, "w"), "ArrowLeft");
    await settle();
    key(box(el, "sub"), "ArrowDown");
    await settle();
    key(box(el, "d1"), "ArrowRight");
    await settle();
    expect(focused()).toBe("t1");
    key(box(el, "t1"), "ArrowUp");
    await settle();
    expect(focused()).toBe("sub");
    // Enter: the sub-agent fills the width, its siblings go, the breadcrumb leads back
    key(box(el, "sub"), "Enter");
    await settle();
    expect(pct(box(el, "sub"), "width")).toBe(100);
    expect(pct(box(el, "d2"), "left")).toBeCloseTo(66.67, 1);
    expect(box(el, "w")).toBeNull();
    expect(box(el, "sub").getAttribute("aria-level")).toBe("1");
    expect([...el.querySelectorAll(".ui-tw__crumbs li")].map(text)).toEqual(["Run", "Writer"]);
    expect(el.querySelector(".ui-tw__crumbs [aria-current]")!.textContent).toBe("Writer");
    expect(text(el.querySelector('.ui-tw__flame [role="status"]'))).toBe("Zoomed into Writer");
    expect(box(el, "d1").getAttribute("aria-label")).toContain("33% of Writer");
    // ↑ stops at the top of the zoom; Escape zooms out with focus on the box zoomed out of
    key(box(el, "sub"), "ArrowUp");
    await settle();
    expect(focused()).toBe("sub");
    key(box(el, "sub"), "Escape");
    await settle();
    expect(pct(box(el, "sub"), "width")).toBe(75);
    expect(focused()).toBe("sub");
    expect(el.querySelectorAll(".ui-tw__crumbs li")).toHaveLength(1);
    // Click zooms in; the breadcrumb zooms out
    box(el, "d1").click();
    await settle();
    expect(pct(box(el, "d1"), "width")).toBe(100);
    expect([...el.querySelectorAll(".ui-tw__crumbs li")].map(text)).toEqual(["Run", "Writer", "Draft"]);
    el.querySelector<HTMLButtonElement>(".ui-tw__crumb")!.click();
    await settle();
    expect(pct(box(el, "run"), "width")).toBe(100);
    expect(focused()).toBe("d1");
  });

  test("flame: aggregate merges siblings of one name; metric sizes by cost or tokens; the critical path keeps its edge", async () => {
    const el = await flame({ aggregate: true });
    const merged = el.querySelector<HTMLElement>('.ui-tw__flame-node[data-id="run/subagent:Writer/llm:Draft"]')!;
    expect(merged).not.toBeNull();
    expect(pct(merged, "width")).toBe(50);
    expect(merged.getAttribute("aria-label")).toBe("Draft, LLM call, 2 spans, 2.0s total, 2.0s self, 50% of the run");
    expect(el.querySelectorAll(".ui-tw__flame-node")).toHaveLength(5);
    const cost = await flame({ metric: "cost" });
    expect(cost.querySelector(".ui-tw__flame-graph")!.getAttribute("aria-label")).toBe("Trace: cost by span");
    expect(pct(box(cost, "d1"), "width")).toBe(75);
    expect(pct(box(cost, "w"), "width")).toBe(0);
    expect(box(cost, "d1").getAttribute("aria-label")).toContain("$0.30 total");
    const tok = await flame({ metric: "tokens" });
    expect(pct(box(tok, "d1"), "width")).toBe(66.67);
    expect(box(tok, "d1").getAttribute("aria-label")).toContain("400 total");
    const crit = await flame({ critical: true });
    expect(box(crit, "w").dataset.critical).toBe("on");
    expect(box(crit, "d2").dataset.critical).toBe("on");
    expect(box(crit, "d1").dataset.critical).toBe("on");
    expect(box(crit, "w").getAttribute("aria-label")).toContain("on the critical path");
    // A metric nothing has recorded says so
    const none = await fixture<TcTraceWaterfall>(html`<tc-trace-waterfall look="clean" view="flame" metric="cost" .root=${done}></tc-trace-waterfall>`);
    expect(text(none.querySelector(".ui-tw__flame-empty"))).toBe("No costs recorded for this run.");
  });

  test("flame React wrapper: controlled view stays until the parent changes it; defaultView starts on the flame graph", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const picked: string[] = [];
    await act(async () =>
      root.render(
        React.createElement(React.Fragment, null, [
          React.createElement(TraceWaterfall, { key: "a", root: nested as ReactSpan, look: "clean", views: ["waterfall", "flame"], view: "waterfall", onViewChange: (v: string) => void picked.push(v) } as React.ComponentProps<typeof TraceWaterfall>),
          React.createElement(TraceWaterfall, { key: "b", root: nested as ReactSpan, look: "clean", views: ["waterfall", "flame"], defaultView: "flame" } as React.ComponentProps<typeof TraceWaterfall>),
        ]),
      ),
    );
    await settle();
    const [a, b] = [...host.querySelectorAll("tc-trace-waterfall")];
    expect(b.view).toBe("flame");
    a.querySelectorAll<HTMLButtonElement>(".ui-tw__view")[1].click();
    await settle();
    expect(picked).toEqual(["flame"]);
    expect(a.view).toBe("waterfall");
    b.querySelectorAll<HTMLButtonElement>(".ui-tw__view")[0].click();
    await settle();
    expect(b.view).toBe("waterfall");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe: the flame graph in Clean, zoomed and not (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-trace-waterfall look="clean" view="flame" views="waterfall flame" critical-path .root=${nested} heading="Flame"></tc-trace-waterfall>
        <tc-trace-waterfall look="clean" view="flame" aggregate metric="cost" .root=${nested} heading="Flame by cost"></tc-trace-waterfall>
      </div>`);
      await finish(wrap);
      const second = wrap.querySelectorAll<TcTraceWaterfall>("tc-trace-waterfall")[1];
      second.querySelector<HTMLElement>('.ui-tw__flame-node[aria-level="2"]')!.click();
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
