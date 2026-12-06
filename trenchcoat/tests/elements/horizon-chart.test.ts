/*
 * <tc-horizon-chart> in real browsers: the card, a row per series folded into bands – above the baseline rising from the
 * foot, below it hanging from the top – the legend, the value column, the crosshair and keyboard across rows and times,
 * the pointer, sorting, the table view and CSV as a grid, baseline and max, the canvas above the threshold, sync, empty
 * data, the React wrapper, and axe in light and dark.
 */
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import axe from "axe-core";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/horizon-chart";
import type { TcHorizonChart } from "../../src/elements/horizon-chart";
import { HorizonChart } from "../../src/elements/react/horizon-chart";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// Three sensors over five hours from midnight on Monday 2 March 2026; the largest distance from 0 is 3, so with three
// bands each holds 1. Room C has no reading at 02:00
const SERIES: Record<string, (number | null)[]> = {
  "Freezer A": [0.5, 1.5, 3, -1, 0.2],
  "Fridge B": [-0.5, -2, 1, 0, -3],
  "Room C": [0, 0, null, 1, 2],
};
const DATA = Object.entries(SERIES).flatMap(([series, ys]) => ys.map((y, h) => ({ x: `2026-03-02T0${h}:00`, series, y })));
const make = (o: { theme?: "light" | "dark"; bare?: boolean; still?: boolean; data?: Record<string, unknown>[]; sync?: string } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style="width: 640px"><tc-horizon-chart look="clean" ?bare=${o.bare} ?still=${o.still ?? true} heading="Lab sensors" sync=${o.sync ?? ""} .data=${o.data ?? DATA}></tc-horizon-chart></div>`,
  ).then((w) => w.querySelector<TcHorizonChart>("tc-horizon-chart")!);
const bands = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-hzn__band")];
/** Spaces as plain spaces, and WebKit's "Mar 2 at 1:00 AM" written as the others do, "Mar 2, 1:00 AM" */
const norm = (s: string) => s.replace(/\s/g, " ").replace(/ at (\d)/g, ", $1");
const status = (el: Element) => norm(el.querySelector('[role="status"]')!.textContent!.trim());
const names = (el: Element) => [...el.querySelectorAll(".tc-chart__tick[x='0']")].map((t) => t.textContent);
const values = (el: Element) => [...el.querySelectorAll(".tc-chart__value")].map((t) => t.textContent);
const ctrl = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, ctrlKey: true, metaKey: true, bubbles: true, cancelable: true }));
const MON = /^Mon, Mar 2, 12:00 AM/;

describe("tc-horizon-chart", () => {
  test("Clean: one card, a plot named by the heading and described in words, one tab stop and the ⋮ menu", async () => {
    const el = await drawn(await make());
    expect(el.dataset.ui).toBe("hzn");
    expect(el.dataset.look).toBe("clean");
    expect(el.hasAttribute("data-chart")).toBe(true);
    const p = plot(el);
    expect(p.getAttribute("role")).toBe("group");
    expect(document.getElementById(p.getAttribute("aria-labelledby")!)!.textContent).toBe("Lab sensors");
    expect(norm(document.getElementById(p.getAttribute("aria-describedby")!)!.textContent!)).toBe(
      "3 series over 5 times, Mon, Mar 2, 12:00 AM to Mon, Mar 2, 4:00 AM; at the latest time 2 above 0 and 1 below; the largest distance from it 3",
    );
    expect([...el.querySelectorAll("button, [tabindex]")].map((b) => (b.tagName === "BUTTON" ? b.getAttribute("aria-label") : b.className))).toEqual(["Chart options", "tc-chart__plot"]);
  });

  test("a row per series, its values folded into bands: above rising from the foot, below hanging from the top", async () => {
    const el = await drawn(await make());
    expect(names(el)).toEqual(["Freezer A", "Fridge B", "Room C"]);
    const b = bands(el);
    // Freezer A: three above, one below; Fridge B: one above, three below; Room C: two above
    expect(b).toHaveLength(10);
    expect(b.filter((p) => p.hasAttribute("data-below"))).toHaveLength(4);
    const rows = [...el.querySelectorAll(".ui-hzn__row")];
    expect(rows.map((r) => r.querySelectorAll(".ui-hzn__band").length)).toEqual([4, 4, 2]);
    // Rows 24px tall with a 2px gap: Fridge B's above starts at its foot (50), its below at its top (26)
    const fridge = [...rows[1].querySelectorAll(".ui-hzn__band")];
    expect(fridge.find((p) => !p.hasAttribute("data-below"))!.getAttribute("d")).toMatch(/^M[\d.]+,50L/);
    expect(fridge.find((p) => p.hasAttribute("data-below"))!.getAttribute("d")).toMatch(/^M[\d.]+,26L/);
    // The furthest band takes the full ink, the nearest the lightest shade
    const shades = [...rows[0].querySelectorAll(".ui-hzn__band:not([data-below])")].map((p) => p.getAttribute("style"));
    expect(shades).toEqual([32, 66, 100].map((k) => `fill: color-mix(in srgb, var(--tc-hzn-above) ${k}%, var(--tc-plot-bg))`));
    // Room C's gap at 02:00 breaks its layer: it starts at 03:00, not across the gap from its zeros before
    const xs = (el as unknown as { geo: { xs: number[] } }).geo.xs;
    expect(rows[2].querySelector(".ui-hzn__band")!.getAttribute("d")!.startsWith(`M${xs[3]},`)).toBe(true);
    // The value column reads each series' latest value
    expect(values(el)).toEqual(["0.2", "-3", "2"]);
    expect(el.querySelector(".ui-hzn__legend")!.getAttribute("aria-label")).toBe(
      "Above 0: 3 bands rising from each row's foot, darker the further above; below 0: 3 bands hanging from each row's top, darker the further below; each band 1",
    );
    expect(el.querySelectorAll(".ui-hzn__legend .tc-chart__swatch")).toHaveLength(6);
  });

  test("the keyboard: ← → move in time with a crosshair through every row, ↑ ↓ between series, reading each", async () => {
    const el = await drawn(await make());
    const p = plot(el);
    const clicks: string[] = [];
    el.addEventListener("tc-mark-click", (e) => clicks.push((e as CustomEvent).detail.event.key));
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(MON);
    expect(status(el)).toMatch(/· Freezer A: 0\.5, 1 of 3 series$/);
    expect(el.querySelector(".ui-hzn__cross")).not.toBeNull();
    expect(el.querySelector(".tc-chart__tip")).not.toBeNull();
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toMatch(/· Fridge B: -0\.5, 2 of 3 series$/);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Mon, Mar 2, 1:00 AM · Fridge B: -2, 2 of 3 series$/);
    // Every series' value at the crosshair
    expect(values(el)).toEqual(["1.5", "-2", "0"]);
    ctrl(p, "End");
    await settle();
    expect(status(el)).toMatch(/· Room C: 0, 3 of 3 series$/);
    key(p, "PageDown");
    await settle();
    expect(status(el)).toMatch(/^Mon, Mar 2, 2:00 AM · Room C: –, 3 of 3 series$/);
    key(p, "End");
    await settle();
    expect(status(el)).toMatch(/4:00 AM · Room C: 2/);
    ctrl(p, "Home");
    await settle();
    expect(status(el)).toMatch(/· Freezer A: 0\.2, 1 of 3 series$/);
    key(p, "Enter");
    expect(clicks).toEqual([String(new Date(2026, 2, 2, 4).getTime())]);
    key(p, "Escape");
    await settle();
    expect(el.querySelector(".ui-hzn__cross")).toBeNull();
    expect(values(el)).toEqual(["0.2", "-3", "2"]);
    expect(key(p, "Escape")).toBe(true);
  });

  test("the pointer puts the crosshair at the nearest time and reads the row under it", async () => {
    const el = await drawn(await make());
    const svgBox = el.querySelector(".tc-chart__svg")!.getBoundingClientRect();
    const g = (el as unknown as { geo: { xs: number[]; step: number; rowH: number } }).geo;
    plot(el).dispatchEvent(new PointerEvent("pointermove", { clientX: svgBox.left + g.xs[3] + 2, clientY: svgBox.top + 2 * g.step + g.rowH / 2, bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(norm(el.querySelector(".tc-chart__tip-title")!.textContent!)).toMatch(/3:00 AM$/);
    expect(el.querySelector(".tc-chart__tip-label")!.textContent).toBe("Room C");
    expect(el.querySelector(".tc-chart__tip-value")!.textContent).toBe("1");
    expect(values(el)).toEqual(["-1", "0", "1"]);
  });

  test('sort="latest" and sort="peak" reorder the rows, highest first', async () => {
    const el = await drawn(await make());
    el.sort = "latest";
    await settle();
    expect(names(el)).toEqual(["Room C", "Freezer A", "Fridge B"]);
    el.sort = "peak";
    await settle();
    expect(names(el)).toEqual(["Freezer A", "Room C", "Fridge B"]);
  });

  test("View table shows times by series; CSV is the same grid", async () => {
    const el = await drawn(await make());
    expect(el.querySelectorAll(".tc-sr-only.tc-chart__grid-table tbody tr")).toHaveLength(5);
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    const t = el.querySelector<HTMLTableElement>(".tc-chart__scroll.tc-chart__grid-table table")!;
    expect([...t.querySelectorAll("thead th")].map((th) => th.textContent)).toEqual(["Time", "Freezer A", "Fridge B", "Room C"]);
    const rows = [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((c) => c.textContent!.trim()));
    expect(rows).toEqual([
      ["0.5", "-0.5", "0"],
      ["1.5", "-2", "0"],
      ["3", "1", "–"],
      ["-1", "0", "1"],
      ["0.2", "-3", "2"],
    ]);
    const csv = el.toCsv().trim().split(/\r?\n/);
    expect(csv[0]).toBe("Time,Freezer A,Fridge B,Room C");
    expect(csv[3]).toMatch(/2:00 AM",3,1,$/);
  });

  test("baseline folds round another value and max sets what fills the bands; bands sets how many", async () => {
    const el = await drawn(await make());
    el.baseline = 1;
    el.max = 6;
    el.bands = 2;
    await settle();
    expect(el.querySelector(".ui-hzn__legend")!.getAttribute("aria-label")).toMatch(/^Above 1: 2 bands .*; each band 3$/);
    // Every series dips below 1; only Fridge B's -3 (4 under) reaches the second band
    expect(bands(el).filter((p) => p.hasAttribute("data-below")).length).toBe(4);
  });

  test("above canvas-threshold the bands are painted on a canvas; the crosshair stays in the SVG", async () => {
    const el = await drawn(await make());
    el.canvasThreshold = 5;
    await settle();
    expect(bands(el)).toHaveLength(0);
    const cv = el.querySelector<HTMLCanvasElement>(".tc-chart__canvas")!;
    expect(cv.getAttribute("aria-hidden")).toBe("true");
    const k = cv.width / plot(el).getBoundingClientRect().width;
    const g = (el as unknown as { geo: { xs: number[]; rowH: number } }).geo;
    // Freezer A at 02:00 is 3, every band full: painted near its foot; the name column is empty
    expect(cv.getContext("2d")!.getImageData(Math.round(g.xs[2] * k), Math.round((g.rowH - 2) * k), 1, 1).data[3]).toBeGreaterThan(240);
    expect(cv.getContext("2d")!.getImageData(2, Math.round((g.rowH - 2) * k), 1, 1).data[3]).toBe(0);
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector(".ui-hzn__cross")).not.toBeNull();
  });

  test("sync: charts in the same group follow each other's crosshair", async () => {
    const a = await drawn(await make({ sync: "lab" }));
    const b = await drawn(await make({ sync: "lab" }));
    key(plot(a), "ArrowRight");
    key(plot(a), "ArrowRight");
    await settle();
    expect(b.querySelector(".ui-hzn__cross")).not.toBeNull();
    expect(values(b)).toEqual(["1.5", "-2", "0"]);
  });

  test("empty data: a sentence, no tab stop, no menu; bare: no card, the plot named directly", async () => {
    const empty = await make({ data: [] });
    await settle();
    expect(empty.querySelector(".tc-chart__empty")!.textContent).toBe("No data to show.");
    expect(plot(empty).hasAttribute("tabindex")).toBe(false);
    expect(empty.querySelector(".tc-chart__more, .tc-chart__grid-table")).toBeNull();
    const bare = await drawn(await make({ bare: true }));
    expect(bare.querySelector(".tc-head")).toBeNull();
    expect(plot(bare).getAttribute("aria-label")).toBe("Lab sensors");
  });

  test("the entrance fades the rows in from the top once on screen", async () => {
    const el = await drawn(await make({ still: false }));
    await expect.poll(() => el.querySelectorAll(".ui-hzn__row").length).toBe(3);
    await expect.poll(() => el.querySelector("[data-enter], [data-wait]") === null, { timeout: 5000 }).toBe(true);
    expect([...el.querySelectorAll(".ui-hzn__row")].every((r) => getComputedStyle(r).opacity === "1")).toBe(true);
  });

  test("React wrapper: props reach the element; view is controllable; mark events", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const views: string[] = [];
    const hovers: (string | null)[] = [];
    await act(async () => root.render(React.createElement(HorizonChart, { title: "Sensors", data: DATA, still: true, look: "clean", view: "table", onViewChange: (v) => views.push(v) })));
    const el = host.querySelector<TcHorizonChart>("tc-horizon-chart")!;
    await settle();
    expect(el.heading).toBe("Sensors");
    expect(el.view).toBe("table");
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(views).toEqual(["chart"]);
    expect(el.view).toBe("table");
    await act(async () => root.render(React.createElement(HorizonChart, { title: "Sensors", data: DATA, still: true, look: "clean", sort: "peak", bands: 2, onMarkHover: (e) => hovers.push(e?.key ?? null) })));
    await drawn(el);
    expect(el.sort).toBe("peak");
    expect(el.bands).toBe(2);
    key(plot(el), "ArrowRight");
    expect(hovers).toEqual([String(new Date(2026, 2, 2, 0).getTime())]);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: Clean, ${theme}, with the crosshair on and in table view`, async () => {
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
