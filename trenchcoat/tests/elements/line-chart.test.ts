/*
 * <tc-line-chart> in real browsers: the shared chart behaviour (chart-kit), dates on x, the emphasised series and the
 * quiet rest, categorical inks, end labels, reference lines, dots, the pointer reading the nearest x, thinning long
 * series, the draw-in, the React wrapper and axe. Filled (`fill="area"`): stacked by default for several series,
 * percent and overlapping stacks, categorical inks, one series' accent, the tooltip's shares. As a streamgraph
 * (`stack="stream"`): layers round a centre with the largest emphasised and the rest in shades, offset and reorder.
 */
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/line-chart";
import type { TcLineChart } from "../../src/elements/line-chart";
import { LineChart } from "../../src/elements/react/line-chart";
import { chartBasics, drawn, key, plot } from "./chart-kit";
import { cleanup, fixture, settle } from "./helpers";

afterEach(cleanup);

const MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"];
const QUEUE = MONTHS.flatMap((x, k) => [
  { x, y: [42, 48, 61, 55, 70][k], series: "GPU" },
  { x, y: [12, 14, 13, 16, 18][k], series: "CPU" },
]);
const make = (o: { bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcLineChart>(
    html`<div style="width: 640px"><tc-line-chart ?bare=${o.bare} ?still=${o.still} heading="Median queue time" unit=" min" .series=${"series"} .data=${o.data ?? QUEUE}></tc-line-chart></div>`,
  ).then((w) => w.querySelector("tc-line-chart")!);
const lines = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".tc-xy__line")];

describe("tc-line-chart", () => {
  chartBasics({ tag: "tc-line-chart", ui: "lnc", kind: "Line chart", make: make as never, marks: 5, firstRead: /^Jan.*: GPU 42 min, CPU 12 min/ });

  test("the first series takes the accent and is drawn on top; the rest stay quiet; names at their ends", async () => {
    const el = await drawn(await make({ still: true }));
    // Drawn quiet first, emphasised last
    expect(lines(el).map((l) => l.style.stroke)).toEqual(["var(--tc-plot-line-rest)", "var(--tc-plot-accent)"]);
    expect(lines(el)[1].hasAttribute("data-hi")).toBe(true);
    expect([...el.querySelectorAll(".tc-chart__value")].map((t) => t.textContent)).toEqual(["GPU", "CPU"]);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toMatch(/^2 series \(GPU, CPU\), from Jan.* to May.*, 5 points$/);
  });

  test("highlight and categorical inks; dots when few points; reference lines", async () => {
    const el = await drawn(await make({ still: true }));
    el.highlight = "CPU";
    await settle();
    expect(lines(el)[1].style.stroke).toBe("var(--tc-plot-accent)");
    el.colorMode = "categorical";
    el.referenceLines = [{ y: 45, label: "Target 45 min" }];
    await settle();
    expect(lines(el).map((l) => l.style.stroke).sort()).toEqual(["var(--tc-plot-ink-1)", "var(--tc-plot-ink-2)"]);
    expect(el.querySelectorAll(".tc-xy__dot")).toHaveLength(10);
    expect(el.querySelectorAll(".tc-xy__ref")).toHaveLength(1);
    expect([...el.querySelectorAll(".tc-chart__tick")].some((t) => t.textContent === "Target 45 min")).toBe(true);
    el.dots = false;
    await settle();
    expect(el.querySelectorAll(".tc-xy__dot")).toHaveLength(0);
  });

  test("the pointer reads the nearest x across every series", async () => {
    const el = await drawn(await make({ still: true }));
    const svg = el.querySelector(".tc-chart__svg")!.getBoundingClientRect();
    plot(el).dispatchEvent(new PointerEvent("pointermove", { clientX: svg.right - 60, clientY: svg.top + 40, bubbles: true, pointerType: "mouse" }));
    await settle();
    expect([...el.querySelectorAll(".tc-chart__tip-value")].map((t) => t.textContent)).toEqual(["70 min", "18 min"]);
    expect(el.querySelectorAll(".tc-xy__point")).toHaveLength(2);
  });

  test("a long series is thinned to about two points per pixel", async () => {
    const data = Array.from({ length: 5000 }, (_, i) => ({ x: i, y: Math.sin(i / 50) * 10 + (i % 7) }));
    const el = await drawn(await make({ still: true, data }));
    el.series = undefined;
    el.maxPoints = 200;
    await settle();
    const d = lines(el)[0].getAttribute("d")!;
    expect((d.match(/[LC]/g) ?? []).length).toBeLessThanOrEqual(200);
    // The keyboard still reaches every x
    key(plot(el), "End");
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toContain("5000 of 5000");
  });

  const shiftKey = (el: Element, k: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, shiftKey: true, bubbles: true, cancelable: true }));

  test("brush select: Shift+arrows pick a range, Enter settles it with its change, high and low; Escape clears", async () => {
    const el = await drawn(await make({ still: true }));
    el.brush = "select";
    await settle();
    const ranges: unknown[] = [];
    el.addEventListener("tc-brush", (e) => ranges.push((e as CustomEvent).detail.range));
    const p = plot(el);
    key(p, "Home");
    shiftKey(p, "ArrowRight");
    shiftKey(p, "ArrowRight");
    await settle();
    expect(el.querySelector(".tc-brush__band")).not.toBeNull();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/to Mar.*: \+45\.2%, high 61 min, low 42 min\. Press Enter to select\./);
    key(p, "Enter");
    await settle();
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toMatchObject({ from: 0, to: 2 });
    expect((ranges[0] as { toLabel: string }).toLabel).toMatch(/^Mar/);
    expect([...el.querySelectorAll(".tc-brush__tag-text")].map((t) => t.textContent)).toEqual(["High 61 min", "Low 42 min"]);
    key(p, "Escape");
    await settle();
    expect(el.querySelector(".tc-brush__band")).toBeNull();
    expect(ranges.at(-1)).toBeNull();
  });

  test("brush zoom: dragging narrows the chart to the range; Show all and Escape undo it", async () => {
    const el = await drawn(await make({ still: true }));
    el.brush = "zoom";
    await settle();
    const svg = el.querySelector(".tc-chart__svg")!.getBoundingClientRect();
    const p = plot(el);
    const at = (type: string, fx: number) =>
      p.dispatchEvent(new PointerEvent(type, { clientX: svg.left + svg.width * fx, clientY: svg.top + svg.height / 2, bubbles: true, pointerType: "mouse", button: 0, pointerId: 1 }));
    at("pointerdown", 0.15);
    at("pointermove", 0.4);
    at("pointermove", 0.6);
    at("pointerup", 0.6);
    await settle();
    // The marks the keyboard reaches follow the zoom; the table, like the CSV, keeps every x
    const rows = () => (el as unknown as { model: { events: unknown[] } }).model.events.length;
    expect(rows()).toBeLessThan(5);
    expect(rows()).toBeGreaterThan(1);
    expect(el.querySelectorAll(".tc-sr-only tbody tr")).toHaveLength(5);
    el.querySelector<HTMLButtonElement>(".tc-chart__reset")!.click();
    await settle();
    expect(rows()).toBe(5);
    expect(el.querySelector(".tc-chart__reset")).toBeNull();
    // From the keyboard: pick, Enter zooms, Escape shows everything again
    key(p, "Home");
    shiftKey(p, "ArrowRight");
    key(p, "Enter");
    await settle();
    expect(rows()).toBe(2);
    key(p, "Escape");
    await settle();
    expect(rows()).toBe(5);
  });

  test("lower and upper shade a band round each series, inside the y range, and read with its values", async () => {
    const data = QUEUE.map((r) => ({ ...r, lo: r.y * 0.8, hi: r.y * 1.25 }));
    const el = await drawn(await make({ still: true, data }));
    expect(el.querySelector(".tc-xy__band")).toBeNull();
    el.lower = "lo";
    el.upper = "hi";
    await settle();
    const bands = [...el.querySelectorAll<SVGPathElement>(".tc-xy__band")];
    expect(bands).toHaveLength(2);
    expect(bands.filter((b) => b.hasAttribute("data-hi"))).toHaveLength(1);
    // Each in its series' ink, drawn under its line
    expect(bands.map((b) => b.style.fill).sort()).toEqual(["var(--tc-plot-accent)", "var(--tc-plot-line-rest)"]);
    expect(bands[0].nextElementSibling?.classList.contains("tc-xy__line")).toBe(true);
    // The axis grows to hold the band (GPU's top is 70 × 1.25): no edge goes above the plot's top
    const ys = bands.flatMap((b) => b.getAttribute("d")!.match(/-?\d+(\.\d+)?/g)!.map(Number).filter((_, i) => i % 2 === 1));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(9);
    // The table and CSV give each band's edges columns of their own
    const table = el.querySelector(".tc-sr-only table")!;
    const cells = (r: Element) => [...r.children].map((c) => c.textContent!.trim());
    expect(cells(table.querySelector("thead tr")!).slice(0, 4)).toEqual(["x", "GPU", "GPU low", "GPU high"]);
    expect(cells(table.querySelector("tbody tr")!).slice(1, 4)).toEqual(["42 min", "33.6 min", "52.5 min"]);
    expect(el.toCsv().split("\r\n")[0]).toMatch(/^x,GPU,GPU low,GPU high,/);
  });

  test("a wide table's band belongs to the emphasised series; stacked areas have none", async () => {
    const wide = MONTHS.map((x, k) => ({ x, gpu: [42, 48, 61, 55, 70][k], cpu: [12, 14, 13, 16, 18][k], lo: 30, hi: 80 }));
    const el = await drawn(await make({ still: true, data: wide }));
    el.series = undefined;
    el.y = ["gpu", "cpu"];
    el.lower = "lo";
    el.upper = "hi";
    await settle();
    const bands = [...el.querySelectorAll(".tc-xy__band")];
    expect(bands).toHaveLength(1);
    expect(bands[0].hasAttribute("data-hi")).toBe(true);
  });

  test("React wrapper: props reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(LineChart, { title: "Queue", data: QUEUE, series: "series", still: true, curve: "linear" })));
    const el = await drawn(host.querySelector<TcLineChart>("tc-line-chart")!);
    expect(el.heading).toBe("Queue");
    expect(el.curve).toBe("linear");
    expect(lines(el)).toHaveLength(2);
    await act(async () => root.unmount());
    host.remove();
  });
});

const ROWS = [
  { month: "2026-01", hot: 100, warm: 300, archive: 600 },
  { month: "2026-02", hot: 120, warm: 330, archive: 650 },
  { month: "2026-03", hot: 150, warm: 350, archive: 700 },
];
const makeArea = (o: { bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcLineChart>(
    html`<div style="width: 640px"><tc-line-chart fill="area" ?bare=${o.bare} ?still=${o.still} heading="Storage by tier" unit=" TB" .x=${"month"} .y=${["hot", "warm", "archive"]} .data=${o.data ?? ROWS}></tc-line-chart></div>`,
  ).then((w) => w.querySelector("tc-line-chart")!);
const areas = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".tc-xy__area")];

describe("tc-line-chart fill=area", () => {
  chartBasics({ tag: "tc-line-chart", ui: "lnc", kind: "Area chart", make: makeArea as never, marks: 3, firstRead: /^Jan.*: hot 100 TB, warm 300 TB, archive 600 TB/ });

  test("several series stack by default, each in its own ink, named at their ends", async () => {
    const el = await drawn(await makeArea({ still: true }));
    expect(lines(el)).toHaveLength(0);
    expect(areas(el)).toHaveLength(3);
    expect(areas(el).every((a) => a.hasAttribute("data-stacked"))).toBe(true);
    expect(areas(el).map((a) => a.style.fill).sort()).toEqual(["var(--tc-plot-ink-1)", "var(--tc-plot-ink-2)", "var(--tc-plot-ink-3)"]);
    expect([...el.querySelectorAll(".tc-chart__value")].map((t) => t.textContent)).toEqual(["hot", "warm", "archive"]);
  });

  test("percent stacking: the tooltip gives each layer's share; none overlaps", async () => {
    const el = await drawn(await makeArea({ still: true }));
    el.stack = "percent";
    await settle();
    key(plot(el), "ArrowRight");
    await settle();
    expect([...el.querySelectorAll(".tc-chart__tip-value")].map((t) => t.textContent)).toEqual(["60% · 600 TB", "30% · 300 TB", "10% · 100 TB"]);
    el.stack = "none";
    await settle();
    expect(areas(el)).toHaveLength(3);
    expect(areas(el).some((a) => a.hasAttribute("data-stacked"))).toBe(false);
  });

  test("one series takes the accent; fill=under is a glow under the line", async () => {
    const el = await drawn(await makeArea({ still: true }));
    el.y = ["hot"];
    await settle();
    expect(areas(el).map((a) => a.style.fill)).toEqual(["var(--tc-plot-accent)"]);
    el.fill = "under";
    await settle();
    expect(areas(el)).toHaveLength(0);
    expect(lines(el)).toHaveLength(1);
    expect(el.querySelector("linearGradient")).not.toBeNull();
  });

  test("React wrapper: fill and stack reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(LineChart, { title: "Storage", data: ROWS, x: "month", y: ["hot", "warm"], fill: "area", stack: "percent", still: true })));
    const el = await drawn(host.querySelector<TcLineChart>("tc-line-chart")!);
    expect(el.stack).toBe("percent");
    expect(areas(el)).toHaveLength(2);
    await act(async () => root.unmount());
    host.remove();
  });
});

const LABS = ["Genomics", "Imaging", "Climate"];
const HOURS = [
  [120, 150, 170, 140, 110, 90],
  [60, 70, 90, 120, 130, 100],
  [40, 35, 30, 45, 60, 80],
];
const WEEKS = ["W1", "W2", "W3", "W4", "W5", "W6"];
const GPU = WEEKS.flatMap((x, k) => LABS.map((series, s) => ({ x, series, y: HOURS[s][k] })));
const makeStream = (o: { bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcLineChart>(
    html`<div style="width: 600px"><tc-line-chart stack="stream" ?bare=${o.bare} ?still=${o.still} heading="GPU hours" .series=${"series"} .data=${o.data ?? GPU}></tc-line-chart></div>`,
  ).then((w) => w.querySelector("tc-line-chart")!);
const names = (el: Element) => [...el.querySelectorAll(".tc-chart__value")].map((t) => t.textContent);

describe("tc-line-chart stack=stream", () => {
  chartBasics({ tag: "tc-line-chart", ui: "lnc", kind: "Streamgraph", make: makeStream as never, marks: 6, firstRead: /^W1: Genomics 120, Imaging 60, Climate 40/ });

  test("layers stack round a centre: the largest total in the accent, the rest in shades; names beside their ends; no y axis", async () => {
    const el = await drawn(await makeStream({ still: true }));
    const ls = areas(el);
    expect(ls).toHaveLength(3);
    const hi = ls.filter((l) => l.hasAttribute("data-hi"));
    expect(hi).toHaveLength(1);
    expect(hi[0].style.fill).toBe("var(--tc-plot-accent)");
    const rest = ls.filter((l) => !l.hasAttribute("data-hi"));
    expect(rest.every((l) => l.style.fill === "var(--tc-plot-rest)")).toBe(true);
    expect(new Set(rest.map((l) => l.style.fillOpacity)).size).toBe(2);
    expect(names(el).sort()).toEqual([...LABS].sort());
    expect(el.querySelector(".tc-chart__value[data-strong]")!.textContent).toBe("Genomics");
    expect(el.querySelectorAll(".tc-chart__grid")).toHaveLength(0);
    // Stacked without gaps round a centre: no layer sits on the floor
    const boxes = ls.map((l) => l.getBBox());
    const svgH = el.querySelector(".tc-chart__svg")!.getBoundingClientRect().height;
    expect(Math.max(...boxes.map((b) => b.y + b.height))).toBeLessThan(svgH - 20);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe("3 series (Genomics, Imaging, Climate), from W1 to W6, 6 points");
  });

  test("the pointer reads the nearest x; the tooltip lists every series, largest first", async () => {
    const el = await drawn(await makeStream({ still: true }));
    const r = el.querySelector(".tc-chart__svg")!.getBoundingClientRect();
    plot(el).dispatchEvent(new PointerEvent("pointermove", { clientX: r.left + r.width * 0.33, clientY: r.top + r.height / 2, bubbles: true, pointerType: "mouse" }));
    await settle();
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("W3");
    expect([...el.querySelectorAll(".tc-chart__tip-label")].map((l) => l.textContent!.trim())).toEqual(["Genomics", "Imaging", "Climate"]);
    expect(el.querySelector(".tc-xy__cursor")).not.toBeNull();
  });

  test("highlight, unit, offset and reorder", async () => {
    const el = await drawn(await makeStream({ still: true }));
    el.highlight = "Climate";
    el.unit = " h";
    el.reorder = false;
    await settle();
    // The emphasised layer is drawn last
    expect(areas(el)[2].style.fill).toBe("var(--tc-plot-accent)");
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/W1: Genomics 120 h, Imaging 60 h, Climate 40 h, 1 of 6/);
    const before = areas(el)[0].getAttribute("d");
    el.offset = "silhouette";
    await settle();
    expect(areas(el)[0].getAttribute("d")).not.toBe(before);
    el.setAttribute("reorder", "true");
    el.setAttribute("reorder", "false");
    el.endLabels = false;
    await settle();
    expect(el.reorder).toBe(false);
    expect(names(el)).toEqual([]);
  });

  test("the entrance swells out of the centre line, then a data change glides; a new series joins", async () => {
    const el = await drawn(await makeStream());
    const h = () => Math.max(...areas(el).map((l) => l.getBBox().height));
    await expect.poll(h, { timeout: 4000 }).toBeGreaterThan(60);
    el.data = [...GPU, ...WEEKS.map((x, k) => ({ x, series: "Materials", y: 30 + k * 10 }))];
    await settle();
    await expect.poll(() => areas(el).length, { timeout: 4000 }).toBe(4);
    expect(names(el)).toContain("Materials");
  });
});
