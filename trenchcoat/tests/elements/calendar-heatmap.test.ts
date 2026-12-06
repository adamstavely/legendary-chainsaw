/*
 * <tc-calendar-heatmap> in real browsers: the shared chart behaviour (chart-kit), the grid of weeks and its shades,
 * the busiest day outlined and the legend, ← → by the week, the pointer, a year per row and the week start, the
 * canvas above the threshold, the entrance, data changes, colour by category with its filtering legend, and the React
 * wrapper.
 */
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import axe from "axe-core";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/calendar-heatmap";
import type { CalendarSelectedChange, TcCalendarHeatmap } from "../../src/elements/calendar-heatmap";
import { CalendarHeatmap } from "../../src/elements/react/calendar-heatmap";
import { chartBasics, chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// Two weeks of samples logged, from Monday 1 June 2026; the 11th is the busiest
const VALUES = [3, 5, 0, 8, 12, 2, 0, 6, 9, 4, 15, 7, 1, 0];
const DAYS = VALUES.map((value, i) => ({ date: `2026-06-${String(i + 1).padStart(2, "0")}`, value }));
const make = (o: { look?: "clean"; bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcCalendarHeatmap>(
    html`<div style="width: 600px"><tc-calendar-heatmap look=${o.look ?? "clean"} ?bare=${o.bare} ?still=${o.still} heading="Samples logged" .data=${o.data ?? DAYS}></tc-calendar-heatmap></div>`,
  ).then((w) => w.querySelector("tc-calendar-heatmap")!);
const cells = (el: Element) => [...el.querySelectorAll<SVGRectElement>(".ui-clh__day")];
const fillOf = (r: Element) => r.getAttribute("style")!.replace(/^fill: /, "");
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const mix = (pct: number) => `color-mix(in srgb, var(--tc-clh-ink) ${pct}%, var(--tc-plot-bg))`;

// Three days of instrument time: the spectrometer leads on the 1st, the microscope on the 2nd; the 3rd is all sequencer
const SPLIT = [
  { date: "2026-06-01", value: 9, tool: "Spectrometer" },
  { date: "2026-06-01", value: 5, tool: "Microscope" },
  { date: "2026-06-02", value: 2, tool: "Spectrometer" },
  { date: "2026-06-02", value: 8, tool: "Microscope" },
  { date: "2026-06-03", value: 4, tool: "Sequencer" },
];
const makeSplit = async (look: "clean" = "clean") => {
  const w = await fixture<HTMLElement>(
    html`<div style="width: 600px"><tc-calendar-heatmap look=${look} still heading="Instrument time" color-by="category" .category=${"tool"} .data=${SPLIT}></tc-calendar-heatmap></div>`,
  );
  return drawn(w.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!);
};
const toggles = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-clh__cat")];

describe("tc-calendar-heatmap", () => {
  chartBasics({ tag: "tc-calendar-heatmap", ui: "clh", kind: "Calendar heatmap", make: make as never, marks: 14, firstRead: /^Mon, June 1: 3/ });

  test("a day per cell in columns of weeks, shaded by value; empty days quiet; the busiest outlined; a legend", async () => {
    const el = await drawn(await make({ still: true }));
    const c = cells(el);
    expect(c).toHaveLength(14);
    // Weeks start on Sunday: Monday 1 June is in the first column, Sunday 7 June starts the second, 14 June the third
    const xs = [...new Set(c.map((r) => Number(r.getAttribute("x"))))];
    expect(xs).toHaveLength(3);
    expect(Number(c[6].getAttribute("x"))).toBe(xs[1]);
    expect(Number(c[0].getAttribute("y"))).toBeGreaterThan(Number(c[6].getAttribute("y")));
    // 3 of a top of 15 is a fifth of the way up from the lightest shade; the top is the full accent
    expect(fillOf(c[0])).toBe(mix(34));
    expect(fillOf(c[10])).toBe(mix(100));
    expect(fillOf(c[2])).toBe("var(--tc-clh-empty)");
    expect(c.filter((r) => r.hasAttribute("data-hi")).map((r) => c.indexOf(r))).toEqual([10]);
    expect(el.querySelector(".ui-clh__legend")!.getAttribute("aria-label")).toBe("Shading from 0 to 15 or more");
    expect(el.querySelectorAll(".ui-clh__ramp .tc-chart__swatch")).toHaveLength(6);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe("14 days, max 15");
    // Month over the first week, and every other weekday down the side
    const ticks = [...el.querySelectorAll(".tc-chart__tick")].map((t) => t.textContent);
    expect(ticks).toEqual(["Jun", "Mon", "Wed", "Fri"]);
  });

  test("← and → move a week, ↑ and ↓ a day; highlight picks the outlined day", async () => {
    const el = await drawn(await make({ still: true }));
    const p = plot(el);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 1: 3, 1 of 14/);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 8: 6, 8 of 14/);
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toMatch(/^Tue, June 9: 9/);
    key(p, "ArrowLeft");
    await settle();
    expect(status(el)).toMatch(/^Tue, June 2: 5/);
    el.highlight = "2026-06-05";
    await settle();
    expect(cells(el).findIndex((r) => r.hasAttribute("data-hi"))).toBe(4);
  });

  test("the pointer picks the day under it and a click reports it", async () => {
    const el = await drawn(await make({ still: true }));
    const clicks: string[] = [];
    el.addEventListener("tc-mark-click", (e) => clicks.push((e as CustomEvent).detail.event.label));
    const r = cells(el)[10].getBoundingClientRect();
    const at = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, pointerType: "mouse" };
    plot(el).dispatchEvent(new PointerEvent("pointermove", at));
    await settle();
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("Thu, June 11");
    expect(el.querySelector(".tc-chart__tip-value")!.textContent).toBe("15");
    expect(el.querySelector(".ui-clh__ring")).not.toBeNull();
    cells(el)[10].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clicks).toEqual(["Thu, June 11"]);
  });

  test("several years: a row each, January to December, named; Monday starts the week; values add up per day", async () => {
    const data = [
      { date: "2025-03-04", value: 2 },
      { date: "2025-03-04", value: 3 },
      { date: "2026-07-01", value: 4 },
    ];
    const el = await drawn(await make({ still: true, data }));
    el.weekStart = 1;
    await settle();
    expect(cells(el)).toHaveLength(365 + 365);
    const strong = [...el.querySelectorAll(".tc-chart__tick[data-strong]")].map((t) => t.textContent);
    expect(strong).toEqual(["2025", "2026"]);
    const ticks = [...el.querySelectorAll(".tc-chart__tick:not([data-strong])")].map((t) => t.textContent);
    expect(ticks).toContain("Tue");
    expect(ticks).not.toContain("Mon");
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe("730 days, max 5");
    // The screen-reader table stops at 60 rows and says how many more
    expect(el.querySelector(".tc-sr-only tbody tr:last-child")!.textContent).toContain("and 670 more");
  });

  test("above canvas-threshold the days are painted on a canvas; the ring stays in the SVG; data changes repaint", async () => {
    const el = await drawn(await make({ still: true }));
    el.canvasThreshold = 10;
    await settle();
    expect(cells(el)).toHaveLength(0);
    const cv = el.querySelector<HTMLCanvasElement>(".tc-chart__canvas")!;
    expect(cv.getAttribute("aria-hidden")).toBe("true");
    const k = cv.width / plot(el).getBoundingClientRect().width;
    const geo = (el as unknown as { geo: { x0: number; topH: number; step: number; cell: number } }).geo;
    // 11 June: the second week's Thursday; 1 June: the first week's Monday
    const at = (week: number, wd: number) => cv.getContext("2d")!.getImageData(Math.round((geo.x0 + week * geo.step + geo.cell / 2) * k), Math.round((geo.topH + wd * geo.step + geo.cell / 2) * k), 1, 1).data;
    const top = at(1, 4);
    // The busiest day is painted in the full accent (Clean's accent is itself slightly translucent)
    const probe = el.appendChild(document.createElement("span"));
    probe.style.color = "var(--tc-clh-ink)";
    const swatch = document.createElement("canvas").getContext("2d")!;
    swatch.fillStyle = getComputedStyle(probe).color;
    probe.remove();
    swatch.fillRect(0, 0, 1, 1);
    expect(top[3]).toBeGreaterThan(0);
    expect([...top]).toEqual([...swatch.getImageData(0, 0, 1, 1).data]);
    expect([...at(0, 1)]).not.toEqual([...top]);
    // Nothing painted in the weekday gutter
    expect(cv.getContext("2d")!.getImageData(1, Math.round(geo.topH * k), 1, 1).data[3]).toBe(0);
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector(".ui-clh__ring")).not.toBeNull();
    // 1 June becomes the busiest: it takes the full accent, and 11 June lightens
    el.data = DAYS.map((d) => ({ ...d, value: d.date === "2026-06-01" ? 30 : d.value }));
    await settle();
    expect([...at(0, 1)]).toEqual([...top]);
    expect([...at(1, 4)]).not.toEqual([...top]);
  });

  test("the entrance fades the weeks in once on screen; a data change re-shades the days", async () => {
    const el = await drawn(await make());
    const weeks = () => [...el.querySelectorAll(".ui-clh__week")];
    await expect.poll(() => weeks().length).toBe(3);
    await expect.poll(() => el.querySelector("[data-enter], [data-wait]") === null, { timeout: 5000 }).toBe(true);
    expect(weeks().every((w) => getComputedStyle(w).opacity === "1")).toBe(true);
    el.data = DAYS.map((d) => ({ ...d, value: d.date === "2026-06-03" ? 20 : d.value }));
    await settle();
    expect(fillOf(cells(el)[2])).toBe(mix(100));
    expect(cells(el).findIndex((r) => r.hasAttribute("data-hi"))).toBe(2);
  });

  test("color-by category: each day in its biggest category's ink, shaded by its total; toggles in the legend", async () => {
    const el = await makeSplit();
    const c = cells(el);
    expect(fillOf(c[0])).toBe("color-mix(in srgb, var(--tc-plot-ink-1) 100%, var(--tc-plot-bg))");
    expect(fillOf(c[1])).toMatch(/^color-mix\(in srgb, var\(--tc-plot-ink-2\) \d+%/);
    expect(fillOf(c[2])).toMatch(/^color-mix\(in srgb, var\(--tc-plot-ink-3\) \d+%/);
    expect(el.querySelector(".ui-clh__legend")).toBeNull();
    expect(el.querySelector(".ui-clh__cats")!.getAttribute("aria-label")).toBe("Categories");
    expect(toggles(el).map((b) => [b.textContent!.trim(), b.getAttribute("aria-pressed")])).toEqual([
      ["Spectrometer", "true"],
      ["Microscope", "true"],
      ["Sequencer", "true"],
    ]);
    // The keyboard and the tooltip read the breakdown, biggest first
    key(plot(el), "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 1: 14 \(Spectrometer 9, Microscope 5\)/);
    expect([...el.querySelectorAll(".tc-chart__tip-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim())).toEqual(["Value 14", "Spectrometer 9", "Microscope 5"]);
  });

  test("a toggle filters a category out of every day; cancelable; the last one can't be turned off", async () => {
    const el = await makeSplit();
    const seen: string[][] = [];
    el.addEventListener("tc-categories-change", (e) => seen.push((e as CustomEvent).detail.categories));
    toggles(el)[0].click();
    await settle();
    expect(seen).toEqual([["Microscope", "Sequencer"]]);
    expect(el.categories).toEqual(["Microscope", "Sequencer"]);
    expect(toggles(el)[0].getAttribute("aria-pressed")).toBe("false");
    // 1 June is now only the microscope's 5, in its ink; 2 June only the microscope's 8
    expect(fillOf(cells(el)[0])).toMatch(/var\(--tc-plot-ink-2\)/);
    key(plot(el), "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 1: 5 \(Microscope 5\)/);
    // Prevented: nothing changes
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-categories-change", stop);
    toggles(el)[1].click();
    await settle();
    expect(el.categories).toEqual(["Microscope", "Sequencer"]);
    el.removeEventListener("tc-categories-change", stop);
    // Down to one: it stays on
    toggles(el)[1].click();
    await settle();
    expect(el.categories).toEqual(["Sequencer"]);
    seen.length = 0;
    toggles(el)[2].click();
    await settle();
    expect(seen).toEqual([]);
    expect(toggles(el)[2].getAttribute("aria-pressed")).toBe("true");
  });

  test(`axe with category toggles: clean, light and dark, one off`, async () => {
      for (const scheme of ["light", "dark"]) {
        const el = await makeSplit("clean");
        const wrap = el.parentElement!;
        wrap.style.colorScheme = scheme;
        toggles(el)[2].click();
        key(plot(el), "ArrowRight");
        await finish(wrap);
        const r = await axe.run(wrap);
        expect(r.violations.flatMap((v) => v.nodes.map((n) => `${scheme} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
        wrap.remove();
      }
    });

  test("React wrapper: categories are controllable", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const changes: string[][] = [];
    const props = { title: "Instrument time", data: SPLIT, still: true, colorBy: "category" as const, category: "tool", onCategoriesChange: (c: string[]) => changes.push(c) };
    await act(async () => root.render(React.createElement(CalendarHeatmap, { ...props, categories: ["Spectrometer", "Microscope"] })));
    const el = await drawn(host.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!);
    expect(toggles(el).map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "true", "false"]);
    toggles(el)[2].click();
    await settle();
    expect(changes).toEqual([["Spectrometer", "Microscope", "Sequencer"]]);
    expect(el.categories).toEqual(["Spectrometer", "Microscope"]);
    // Uncontrolled, the element keeps its own change
    await act(async () => root.render(React.createElement(CalendarHeatmap, { ...props, key: "own", defaultCategories: ["Sequencer"] })));
    const own = await drawn(host.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!);
    expect(own.categories).toEqual(["Sequencer"]);
    toggles(own)[0].click();
    await settle();
    expect(own.categories).toEqual(["Spectrometer", "Sequencer"]);
    await act(async () => root.unmount());
    host.remove();
  });

  test("React wrapper: props reach the element; view is controllable; mark events", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const clicks: string[] = [];
    await act(async () => root.render(React.createElement(CalendarHeatmap, { title: "Samples", data: DAYS, still: true, view: "table", onMarkClick: (e) => clicks.push(e.label) })));
    await settle();
    const el = host.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!;
    expect(el.heading).toBe("Samples");
    expect(el.view).toBe("table");
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    await act(async () => root.render(React.createElement(CalendarHeatmap, { title: "Samples", data: DAYS, still: true, weekStart: 1, onMarkClick: (e) => clicks.push(e.label) })));
    await drawn(el);
    expect(el.weekStart).toBe(1);
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    expect(clicks).toEqual(["Mon, June 1"]);
    await act(async () => root.unmount());
    host.remove();
  });

  /* ---------- From tc-activity-calendar: stepped shades, no-data days, selection, the full grid keys ---------- */

  test("levels: a few stepped shades instead of a ramp; a day whose row has no value is outlined, and the legend says so", async () => {
    const data = [...DAYS.slice(0, 13), { date: "2026-06-14", value: null }];
    const el = await drawn(await make({ still: true, data }));
    el.levels = 3;
    await settle();
    const c = cells(el);
    // Two steps of a top of 15: 3 is the first, 8 and 15 the second; 0 stays empty
    expect(fillOf(c[0])).toBe(mix(18));
    expect(fillOf(c[3])).toBe(mix(100));
    expect(fillOf(c[10])).toBe(mix(100));
    expect(fillOf(c[2])).toBe("var(--tc-clh-empty)");
    expect(fillOf(c[13])).toBe("none");
    expect(c[13].hasAttribute("data-none")).toBe(true);
    expect(el.querySelectorAll(".ui-clh__ramp .tc-chart__swatch")).toHaveLength(3);
    expect(el.querySelector(".ui-clh__none")).not.toBeNull();
    expect(el.querySelector(".ui-clh__legend")!.getAttribute("aria-label")).toBe("Shading from 0 to 15 or more; an outlined day has no data");
  });

  test("Enter or a click selects a day (again clears it); Escape clears it; tc-selected-change, cancelable; a ring marks it", async () => {
    const el = await drawn(await make({ still: true }));
    const p = plot(el);
    const picks: CalendarSelectedChange[] = [];
    el.addEventListener("tc-selected-change", (e) => picks.push((e as CustomEvent<CalendarSelectedChange>).detail));
    key(p, "ArrowRight");
    key(p, "Enter");
    await settle();
    expect(el.selected).toBe("2026-06-01");
    expect(el.getAttribute("selected")).toBe("2026-06-01");
    expect(picks).toEqual([{ selected: "2026-06-01", value: 3 }]);
    expect(status(el)).toBe("Selected Mon, June 1: 3");
    expect(el.querySelector(".ui-clh__sel")).not.toBeNull();
    key(p, "Enter");
    await settle();
    expect(el.selected).toBeNull();
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-selected-change", stop);
    key(p, "ArrowRight");
    key(p, "Enter");
    await settle();
    expect(el.selected).toBeNull();
    el.removeEventListener("tc-selected-change", stop);
    key(p, "Enter");
    await settle();
    expect(el.selected).toBe("2026-06-08");
    key(p, "Escape");
    await settle();
    expect(el.selected).toBeNull();
    expect(el.querySelector(".ui-clh__sel")).toBeNull();
    expect(picks.at(-1)).toEqual({ selected: null, value: undefined });
  });

  test("the grid keys: Page Up / Down four weeks, Home / End along the weekday's row, ⌘/Ctrl+Home / End to the ends", async () => {
    // Eight weeks, Monday 1 June to Saturday 25 July 2026
    const data = Array.from({ length: 55 }, (_, i) => ({ date: new Date(2026, 5, 1 + i, 12).toISOString().slice(0, 10), value: (i % 7) + 1 }));
    const el = await drawn(await make({ still: true, data }));
    const p = plot(el);
    const press = async (k: string, mod = false) => {
      p.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, metaKey: mod, ctrlKey: mod }));
      await settle();
      return status(el);
    };
    expect(await press("ArrowRight")).toMatch(/^Mon, June 1:/);
    expect(await press("PageDown")).toMatch(/^Mon, June 29:/);
    expect(await press("PageUp")).toMatch(/^Mon, June 1:/);
    expect(await press("ArrowDown")).toMatch(/^Tue, June 2:/);
    expect(await press("End")).toMatch(/^Tue, July 21:/);
    expect(await press("Home")).toMatch(/^Tue, June 2:/);
    expect(await press("End", true)).toMatch(/^Sat, July 25:.*55 of 55/);
    expect(await press("PageDown")).toMatch(/^Sat, July 25:/);
    expect(await press("Home", true)).toMatch(/^Mon, June 1:.*1 of 55/);
  });

  /* ---------- From tc-active-days: layout="month" with a goal ---------- */

  const makeMonth = (look: "clean" = "clean") =>
    fixture<HTMLElement>(html`<div style="width: 600px"><tc-calendar-heatmap look=${look} still layout="month" goal="8" heading="Samples logged" .data=${DAYS}></tc-calendar-heatmap></div>`).then((w) =>
      drawn(w.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!),
    );

  test('layout="month" with a goal: a ring per day filled to its share, a check when met, the rest of the month to come; the month\'s figures', async () => {
    const el = await makeMonth();
    const goals = [...el.querySelectorAll(".ui-clh__goal")];
    expect(goals).toHaveLength(14);
    expect(cells(el)).toHaveLength(0);
    // 8, 12, 9 and 15 met the goal of 8
    expect(goals.filter((g) => g.hasAttribute("data-met")).map((g) => goals.indexOf(g))).toEqual([3, 4, 8, 10]);
    expect(el.querySelectorAll(".ui-clh__check")).toHaveLength(4);
    expect(goals[0].querySelector(".ui-clh__arc")!.getAttribute("stroke-dasharray")).toBe("37.50 100");
    expect(goals[2].querySelector(".ui-clh__arc")).toBeNull();
    expect(goals[0].querySelector(".ui-clh__num")!.textContent).toBe("1");
    // 15 to 30 June are still to come: their dates, no ring
    expect(el.querySelectorAll(".ui-clh__num[data-upcoming]")).toHaveLength(16);
    expect([...el.querySelectorAll(".tc-chart__tick[data-strong]")].map((t) => t.textContent)).toEqual(["June 2026"]);
    const stats = [...el.querySelectorAll(".ui-clh__stats > div")].map((d) => d.textContent!.replace(/\s+/g, " ").trim());
    expect(stats).toEqual(["June 2026 4 days at goal", "Best streak 2 days", "Busiest Thursday"]);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe("14 days, max 15, 4 at goal");
  });

  test('layout="month": ← → a day, ↑ ↓ a week, Page Up / Down a month; each day read with its share of the goal; the pointer finds the day', async () => {
    const el = await makeMonth();
    const p = plot(el);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 1: 3, 38% of the goal, 1 of 14/);
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toMatch(/^Mon, June 8: 6, 75% of the goal/);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Tue, June 9:/);
    key(p, "PageDown");
    await settle();
    expect(status(el)).toMatch(/^Sun, June 14:/);
    key(p, "End");
    await settle();
    expect(status(el)).toMatch(/^Sun, June 14:/);
    key(p, "ArrowLeft");
    key(p, "Home");
    await settle();
    expect(status(el)).toMatch(/^Sun, June 7:/);
    const r = el.querySelectorAll(".ui-clh__goal")[10].querySelector(".ui-clh__track")!.getBoundingClientRect();
    p.dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("Thu, June 11");
    expect([...el.querySelectorAll(".tc-chart__tip-value")].map((v) => v.textContent)).toEqual(["15", "188%"]);
  });

  test(`axe, month layout with a goal and a selection: clean, light and dark`, async () => {
      for (const scheme of ["light", "dark"]) {
        const el = await makeMonth("clean");
        const wrap = el.parentElement!;
        wrap.style.colorScheme = scheme;
        el.selected = "2026-06-05";
        key(plot(el), "ArrowRight");
        await finish(wrap);
        const r = await axe.run(wrap);
        expect(r.violations.flatMap((v) => v.nodes.map((n) => `${scheme} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
        wrap.remove();
      }
    });

  test("React wrapper: an uncontrolled selection survives re-renders; a controlled one waits for the parent", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const changes: [string | null, number | null | undefined][] = [];
    const props = { title: "Samples", data: DAYS, still: true, onSelectedChange: (d: string | null, v?: number | null) => changes.push([d, v]) };
    await act(async () => root.render(React.createElement(CalendarHeatmap, { ...props, defaultSelected: "2026-06-03" })));
    const el = await drawn(host.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!);
    expect(el.selected).toBe("2026-06-03");
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    await settle();
    expect(changes).toEqual([["2026-06-01", 3]]);
    await act(async () => root.render(React.createElement(CalendarHeatmap, { ...props, defaultSelected: "2026-06-03" })));
    expect(el.selected).toBe("2026-06-01");
    await act(async () => root.render(React.createElement(CalendarHeatmap, { ...props, key: "c", selected: "2026-06-05" })));
    const ctl = await drawn(host.querySelector<TcCalendarHeatmap>("tc-calendar-heatmap")!);
    key(plot(ctl), "ArrowRight");
    key(plot(ctl), "Enter");
    await settle();
    expect(ctl.selected).toBe("2026-06-05");
    expect(changes.at(-1)).toEqual(["2026-06-01", 3]);
    await act(async () => root.unmount());
    host.remove();
  });
});
