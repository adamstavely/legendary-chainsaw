/*
 * <tc-cohort-chart> in real browsers: the card, the triangular grid and its shades, the size-weighted average row, the
 * strongest and weakest cohorts, the grid keyboard and what it announces, the pointer, the table view and CSV as a
 * grid, metric="count", sizes from the first period, empty data, the React wrapper, and axe in light and dark.
 */
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import axe from "axe-core";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/cohort-chart";
import type { TcCohortChart } from "../../src/elements/cohort-chart";
import { CohortChart } from "../../src/elements/react/cohort-chart";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// Three recruitment months: January (100 people) keeps half by month 1 and 40 by month 2; February (200) keeps 120 by
// month 1; March has only its first month. The average: 400 of 400, 170 of 300, 40 of 100
const DATA = [
  { cohort: "2026-01", period: 0, value: 100, size: 100 },
  { cohort: "2026-01", period: 1, value: 50, size: 100 },
  { cohort: "2026-01", period: 2, value: 40, size: 100 },
  { cohort: "2026-02", period: 0, value: 200, size: 200 },
  { cohort: "2026-02", period: 1, value: 120, size: 200 },
  { cohort: "2026-03", period: 0, value: 100, size: 100 },
];
const make = (o: { theme?: "light" | "dark"; bare?: boolean; still?: boolean; data?: Record<string, unknown>[]; metric?: "share" | "count" } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style="width: 640px"><tc-cohort-chart look="clean" ?bare=${o.bare} ?still=${o.still ?? true} heading="Participant retention" metric=${o.metric ?? "share"} .data=${o.data ?? DATA}></tc-cohort-chart></div>`,
  ).then((w) => w.querySelector<TcCohortChart>("tc-cohort-chart")!);
const cells = (el: Element) => [...el.querySelectorAll<SVGRectElement>(".ui-coh__cell")];
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const ctrl = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, ctrlKey: true, metaKey: true, bubbles: true, cancelable: true }));

describe("tc-cohort-chart", () => {
  test("Clean: one card, a plot named by the heading and described in words, one tab stop and the ⋮ menu", async () => {
    const el = await drawn(await make());
    expect(el.dataset.ui).toBe("coh");
    expect(el.dataset.look).toBe("clean");
    expect(el.hasAttribute("data-chart")).toBe(true);
    const p = plot(el);
    expect(p.getAttribute("role")).toBe("group");
    expect(document.getElementById(p.getAttribute("aria-labelledby")!)!.textContent).toBe("Participant retention");
    expect(document.getElementById(p.getAttribute("aria-describedby")!)!.textContent).toBe(
      "3 cohorts over 3 months; on average 40% still active by month 2; strongest Feb 2026 (+3.3 pts), weakest Jan 2026 (−3.3 pts)",
    );
    expect([...el.querySelectorAll("button, [tabindex]")].map((b) => (b.tagName === "BUTTON" ? b.getAttribute("aria-label") : b.className))).toEqual(["Chart options", "tc-chart__plot"]);
  });

  test("a triangle of cells shaded by share, the value written in; the average row on top; future cells left empty", async () => {
    const el = await drawn(await make());
    const c = cells(el);
    // 3 average + 3 + 2 + 1: no cell for a period a cohort hasn't reached
    expect(c).toHaveLength(9);
    const rows = [...el.querySelectorAll(".ui-coh__row")];
    expect(rows.map((r) => r.querySelectorAll(".ui-coh__cell").length)).toEqual([3, 3, 2, 1]);
    expect(rows[0].hasAttribute("data-avg")).toBe(true);
    // The shade follows the share: 100% the full ink, 50% about half
    expect(c[0].getAttribute("style")).toBe("fill: color-mix(in srgb, var(--tc-coh-ink) 100%, var(--tc-plot-bg))");
    expect(c[4].getAttribute("style")).toBe("fill: color-mix(in srgb, var(--tc-coh-ink) 56%, var(--tc-plot-bg))");
    expect([...rows[0].querySelectorAll(".ui-coh__value")].map((t) => t.textContent)).toEqual(["100%", "57%", "40%"]);
    expect([...rows[1].querySelectorAll(".ui-coh__value")].map((t) => t.textContent)).toEqual(["100%", "50%", "40%"]);
    // Dark cells are written in the on-accent ink
    expect(rows[0].querySelector(".ui-coh__value")!.hasAttribute("data-dark")).toBe(true);
    expect(rows[1].querySelectorAll(".ui-coh__value")[1].hasAttribute("data-dark")).toBe(false);
    // Names and sizes down the side, the periods along the top
    const ticks = [...el.querySelectorAll(".tc-chart__tick")].map((t) => t.textContent);
    expect(ticks.slice(0, 5)).toEqual(["Cohort", "Size", "0", "1", "2"]);
    expect(ticks).toEqual(expect.arrayContaining(["Average", "400", "Jan 2026", "Feb 2026", "Mar 2026"]));
  });

  test("the strongest and weakest cohorts against the average are marked ▲ ▼, and the legend says so; extremes=false drops them", async () => {
    const el = await drawn(await make());
    const marks = [...el.querySelectorAll(".ui-coh__mark")].map((m) => [m.textContent, m.getAttribute("data-mark")]);
    expect(marks).toEqual([
      ["▼", "worst"],
      ["▲", "best"],
    ]);
    expect(el.querySelector(".ui-coh__legend")!.getAttribute("aria-label")).toBe("Shading from 0% to 100% still active; ▲ marks the strongest cohort against the average and ▼ the weakest");
    el.extremes = false;
    await settle();
    expect(el.querySelector(".ui-coh__mark")).toBeNull();
    expect(el.querySelector(".ui-coh__legend")!.getAttribute("aria-label")).toBe("Shading from 0% to 100% still active");
  });

  test("the keyboard moves through the grid by row and column, reading each cell in full", async () => {
    const el = await drawn(await make());
    const p = plot(el);
    const clicks: string[] = [];
    el.addEventListener("tc-mark-click", (e) => clicks.push((e as CustomEvent).detail.event.label));
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Average · month 0 · 100% (400 of 400)");
    expect(el.querySelector(".ui-coh__ring")).not.toBeNull();
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toBe("Cohort Jan 2026 · month 0 · 100% (100 of 100) · weakest cohort");
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Cohort Jan 2026 · month 1 · 50% (50 of 100) · weakest cohort");
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toBe("Cohort Feb 2026 · month 1 · 60% (120 of 200) · strongest cohort");
    // March hasn't reached month 1: the nearest period it has
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toBe("Cohort Mar 2026 · month 0 · 100% (100 of 100)");
    // At the bottom edge it stays
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toMatch(/^Cohort Mar 2026 · month 0/);
    key(p, "ArrowUp");
    key(p, "ArrowUp");
    key(p, "End");
    await settle();
    expect(status(el)).toMatch(/^Cohort Jan 2026 · month 2 · 40%/);
    key(p, "Home");
    await settle();
    expect(status(el)).toMatch(/^Cohort Jan 2026 · month 0/);
    ctrl(p, "End");
    await settle();
    expect(status(el)).toMatch(/^Cohort Mar 2026 · month 0/);
    ctrl(p, "Home");
    await settle();
    expect(status(el)).toMatch(/^Average · month 0/);
    key(p, "Enter");
    expect(clicks).toEqual(["Average · month 0"]);
    key(p, "Escape");
    await settle();
    expect(el.querySelector(".ui-coh__ring")).toBeNull();
    expect(key(p, "Escape")).toBe(true);
  });

  test("the pointer reads the cell under it in the tooltip, against the average", async () => {
    const el = await drawn(await make());
    const r = cells(el)[7].getBoundingClientRect();
    plot(el).dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("Cohort Feb 2026 · month 1");
    expect([...el.querySelectorAll(".tc-chart__tip-value")].map((v) => v.textContent)).toEqual(["60% (120 of 200)", "+3.3 pts"]);
    plot(el).dispatchEvent(new PointerEvent("pointerleave", { bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(el.querySelector(".tc-chart__tip")).toBeNull();
  });

  test("View table shows the grid as a table – cohorts by period, empty future cells – and CSV is the same grid", async () => {
    const el = await drawn(await make());
    // A screen reader always has the grid; the shared one-cell-per-row table is hidden
    const sr = el.querySelector(".tc-sr-only.tc-chart__grid-table table")!;
    expect(sr.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(getComputedStyle(el.querySelector(".tc-chart__body > .tc-sr-only:has(> table)")!).display).toBe("none");
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    expect(el.querySelector(".tc-chart__svg")).toBeNull();
    const t = el.querySelector<HTMLTableElement>(".tc-chart__scroll.tc-chart__grid-table table")!;
    expect([...t.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Cohort", "Size", "Month 0", "Month 1", "Month 2"]);
    const rows = [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((c) => c.textContent!.trim()));
    expect(rows).toEqual([
      ["Average", "400", "100%", "57%", "40%"],
      ["Jan 2026 (weakest, −3.3 pts)", "100", "100%", "50%", "40%"],
      ["Feb 2026 (strongest, +3.3 pts)", "200", "100%", "60%", "–"],
      ["Mar 2026", "100", "100%", "–", "–"],
    ]);
    expect(t.querySelector("tbody tr")!.hasAttribute("data-strong")).toBe(true);
    expect(getComputedStyle(el.querySelector(".tc-chart__card > .tc-chart__scroll")!).display).toBe("none");
    expect(el.toCsv().trim().split(/\r?\n/)).toEqual([
      "Cohort,Size,Month 0,Month 1,Month 2",
      "Average,400,1,0.5667,0.4",
      '"Jan 2026 (weakest, −3.3 pts)",100,1,0.5,0.4',
      '"Feb 2026 (strongest, +3.3 pts)",200,1,0.6,',
      "Mar 2026,100,1,,",
    ]);
  });

  test('metric="count": shaded and written by the number still active; the average row is the mean per cohort', async () => {
    const el = await drawn(await make({ metric: "count" }));
    const rows = [...el.querySelectorAll(".ui-coh__row")];
    expect([...rows[2].querySelectorAll(".ui-coh__value")].map((t) => t.textContent)).toEqual(["200", "120"]);
    expect([...rows[0].querySelectorAll(".ui-coh__value")].map((t) => t.textContent)).toEqual(["133.3", "85", "40"]);
    expect(el.querySelector(".ui-coh__legend")!.getAttribute("aria-label")).toMatch(/^Shading from 0 to 200 active/);
    key(plot(el), "ArrowRight");
    await settle();
    expect(status(el)).toBe("Average · month 0 · 133.3 of 133.3 (100%)");
  });

  test("without a size field a cohort's size is its first period; the cohort and period fields can be renamed", async () => {
    const data = [
      { start: "Spring", age: 0, n: 80 },
      { start: "Spring", age: 1, n: 20 },
      { start: "Autumn", age: 0, n: 40 },
    ];
    const el = await drawn(await make({ data }));
    el.cohort = "start";
    el.age = "age";
    el.value = "n";
    el.periodLabel = "week";
    await settle();
    key(plot(el), "ArrowRight");
    key(plot(el), "ArrowDown");
    key(plot(el), "ArrowRight");
    await settle();
    expect(status(el)).toBe("Cohort Spring · week 1 · 25% (20 of 80)");
  });

  test("empty data: a sentence, no tab stop on the plot, no menu; bare: no card, the plot named directly", async () => {
    const empty = await make({ data: [] });
    await settle();
    expect(empty.querySelector(".tc-chart__empty")!.textContent).toBe("No data to show.");
    expect(plot(empty).hasAttribute("tabindex")).toBe(false);
    expect(empty.querySelector(".tc-chart__more, .tc-chart__grid-table")).toBeNull();
    const bare = await drawn(await make({ bare: true }));
    expect(bare.querySelector(".tc-head")).toBeNull();
    expect(plot(bare).getAttribute("aria-label")).toBe("Participant retention");
  });

  test("the entrance fades the rows in from the top once on screen", async () => {
    const el = await drawn(await make({ still: false }));
    await expect.poll(() => el.querySelectorAll(".ui-coh__row").length).toBe(4);
    await expect.poll(() => el.querySelector("[data-enter], [data-wait]") === null, { timeout: 5000 }).toBe(true);
    expect([...el.querySelectorAll(".ui-coh__row")].every((r) => getComputedStyle(r).opacity === "1")).toBe(true);
  });

  test("React wrapper: props reach the element; view is controllable; mark events", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const views: string[] = [];
    const clicks: string[] = [];
    await act(async () => root.render(React.createElement(CohortChart, { title: "Retention", data: DATA, still: true, look: "clean", view: "table", onViewChange: (v) => views.push(v) })));
    const el = host.querySelector<TcCohortChart>("tc-cohort-chart")!;
    await drawn(el).catch(() => undefined);
    expect(el.heading).toBe("Retention");
    expect(el.view).toBe("table");
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    // Controlled: the change is reported and the element keeps the table
    expect(views).toEqual(["chart"]);
    expect(el.view).toBe("table");
    await act(async () => root.render(React.createElement(CohortChart, { title: "Retention", data: DATA, still: true, look: "clean", metric: "count", onMarkClick: (e) => clicks.push(e.label) })));
    await drawn(el);
    expect(el.metric).toBe("count");
    expect(el.view).toBe("chart");
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    expect(clicks).toEqual(["Average · month 0"]);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: Clean, ${theme}, with a cell active and in table view`, async () => {
      const el = await drawn(await make({ theme }));
      const wrap = el.parentElement!;
      key(plot(el), "ArrowRight");
      await finish(wrap);
      let r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      el.view = "table";
      await settle();
      r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
    });
});
