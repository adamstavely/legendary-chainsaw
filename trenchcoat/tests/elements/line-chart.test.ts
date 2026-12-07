/*
 * <tc-line-chart> in real browsers: the shared chart behaviour (chart-kit), dates on x, the emphasised series and the
 * quiet rest, categorical inks, end labels, reference lines, dots, the pointer reading the nearest x, thinning long
 * series, the draw-in, the React wrapper and axe. Filled (`fill="area"`): stacked by default for several series,
 * percent and overlapping stacks, categorical inks, one series' accent, the tooltip's shares. As a streamgraph
 * (`stack="stream"`): layers round a centre with the largest emphasised and the rest in shades, offset and reorder.
 * Annotations (Clean, light and dark): periods, events and their staggered flags, a forecast, weekends, a trend, a
 * baseline split, and how they're read. Live: the badge, the window, push(), the glide, pausing on hover and focus, the
 * throttled status region and sync.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/line-chart";
import type { TcLineChart } from "../../src/elements/line-chart";
import { LineChart } from "../../src/elements/react/line-chart";
import { chartBasics, chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, parkPointer, settle } from "./helpers";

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

// Fourteen days from Monday 2 March 2026: two weekends
const DAILY = Array.from({ length: 14 }, (_, i) => ({ x: `2026-03-${String(i + 2).padStart(2, "0")}`, y: [40, 44, 47, 43, 52, 58, 61, 57, 63, 66, 62, 70, 74, 71][i] }));
const makeNotes = (o: { fill?: string; scheme?: string; props?: Partial<TcLineChart> } = {}) =>
  fixture<TcLineChart>(
    html`<div style=${`width: 640px; color-scheme: ${o.scheme ?? "light"}`}><tc-line-chart still fill=${o.fill ?? "none"} heading="Sign-ups" .data=${DAILY}></tc-line-chart></div>`,
  ).then(async (w) => {
    const el = w.querySelector<TcLineChart>("tc-line-chart")!;
    Object.assign(el, o.props ?? {});
    return drawn(el);
  });
const NOTES = [
  { kind: "period", from: "2026-03-04", to: "2026-03-06", label: "Promo" },
  { kind: "event", at: "2026-03-09", label: "Launch" },
  { kind: "event", at: "2026-03-10", label: "Outage" },
  { kind: "forecast", from: "2026-03-12" },
] as TcLineChart["annotations"];
const srList = (el: Element) => [...el.querySelectorAll('ul[aria-label="Annotations"] li')].map((li) => li.textContent);
const described = (el: Element) => document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent!;

describe("tc-line-chart annotations", () => {
  test("a period is shaded, events are lines with flags that step down when they'd collide, a forecast dashes what follows", async () => {
    const el = await makeNotes({ props: { annotations: NOTES } });
    expect(el.querySelectorAll(".tc-chart__ann-period")).toHaveLength(1);
    expect(el.querySelectorAll(".tc-chart__ann-line:not([data-forecast])")).toHaveLength(2);
    expect(el.querySelectorAll(".tc-chart__ann-line[data-forecast]")).toHaveLength(1);
    const flags = [...el.querySelectorAll(".tc-chart__ann-flag")];
    expect(flags.map((f) => f.textContent!.trim())).toEqual(["Promo", "Launch", "Outage", "Forecast"]);
    // Launch and Outage are a day apart – too close for one row
    const ys = flags.map((f) => Number(f.querySelector("rect")!.getAttribute("y")));
    expect(ys[2]).toBeGreaterThan(ys[1]);
    // The line is drawn again after the forecast starts, paler and dashed, each copy clipped to its side
    const ahead = el.querySelector<SVGGElement>(".tc-xy__ahead")!;
    expect(ahead.querySelector(".tc-xy__line")).not.toBeNull();
    expect(getComputedStyle(ahead).opacity).toBe("0.5");
    expect(getComputedStyle(ahead.querySelector(".tc-xy__line")!).strokeDasharray).toMatch(/^5(px)?,? 4(px)?$/);
  });

  test("annotations are read with their points, listed after the chart and counted in the summary", async () => {
    const el = await makeNotes({ props: { annotations: NOTES, referenceLines: [{ y: 60, label: "Goal" }] } });
    expect(srList(el)).toEqual([expect.stringMatching(/^Promo: 3\/4 – 3\/6$/), expect.stringMatching(/^Launch: 3\/9$/), expect.stringMatching(/^Outage: 3\/10$/), expect.stringMatching(/^Forecast: 3\/12 – 3\/15$/), "Goal: 60"]);
    expect(described(el)).toMatch(/, 5 annotations$/);
    key(plot(el), "ArrowRight");
    key(plot(el), "ArrowRight");
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/3\/4.*47 · Promo.*3 of 14/);
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    const rows = [...el.querySelectorAll(".tc-chart__table tbody tr")].map((r) => [...r.children].map((c) => c.textContent!.trim()).join(" "));
    // The notes in a Note column of their own, so the value cell stays a number – in the CSV too
    expect([...el.querySelectorAll(".tc-chart__table thead th")].map((c) => c.textContent!.trim()).at(-1)).toBe("Note");
    expect(rows[7]).toBe("3/9 57 Launch");
    expect(rows[13]).toBe("3/15 71 Forecast");
    expect(el.toCsv().split("\r\n")[0].split(",").at(-1)).toBe("Note");
  });

  test("shade-weekends shades Saturday and Sunday on a daily axis; a trend line and its legend", async () => {
    const el = await makeNotes({ props: { shadeWeekends: true, trend: true } });
    expect(el.querySelectorAll(".tc-chart__ann-weekend")).toHaveLength(2);
    expect(el.querySelector(".tc-chart__trend")).not.toBeNull();
    expect([...el.querySelectorAll(".tc-chart__key")].map((k) => k.textContent!.trim())).toContain("Trend");
    expect(srList(el)).toEqual(["Weekends shaded", expect.stringMatching(/^Trend: 41\.2 – 74\.2$/)]);
    // A trend is fitted by least squares: rising data, a rising line (smaller y further right)
    const t = el.querySelector(".tc-chart__trend")!;
    expect(Number(t.getAttribute("y2"))).toBeLessThan(Number(t.getAttribute("y1")));
    el.trend = false;
    el.shadeWeekends = false;
    await settle();
    expect(el.querySelector(".tc-chart__trend, .tc-chart__ann-weekend")).toBeNull();
  });

  test("baseline-split colours the line above and below a value, and the legend says which is which", async () => {
    const el = await makeNotes({ props: { baselineSplit: 55 } });
    const ls = lines(el);
    expect(ls.map((l) => l.style.stroke)).toEqual(["var(--tc-status-success-solid)", "var(--tc-status-danger-solid)"]);
    expect(ls.map((l) => l.parentElement!.parentElement!.getAttribute("clip-path"))).toEqual([expect.stringMatching(/-up\)$/), expect.stringMatching(/-down\)$/)]);
    expect([...el.querySelectorAll(".tc-chart__key")].map((k) => k.textContent!.trim())).toEqual(["Above 55", "Below 55"]);
    expect(srList(el)).toEqual(["Above 55, below 55: coloured apart"]);
  });

  test("on an area: the split and the forecast apply to the fill too", async () => {
    const el = await makeNotes({ fill: "area", props: { baselineSplit: 55, annotations: [{ kind: "forecast", from: "2026-03-12", label: "Projected" }] } });
    expect(el.querySelectorAll(".tc-xy__ahead .tc-xy__area")).toHaveLength(2);
    expect([...el.querySelectorAll(".tc-xy__area")].map((a) => (a as SVGElement).style.fill)).toContain("var(--tc-status-danger-solid)");
    expect(srList(el)).toEqual([expect.stringMatching(/^Projected: 3\/12/), "Above 55, below 55: coloured apart"]);
  });

  test("React wrapper: annotations, trend, split and live reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(LineChart, { title: "Sign-ups", data: DAILY, still: true, annotations: NOTES, trend: true, baselineSplit: 55, shadeWeekends: true, live: true, window: 7 * 86_400_000, announceEvery: 5 })));
    const el = await drawn(host.querySelector<TcLineChart>("tc-line-chart")!);
    expect([el.annotations, el.trend, el.baselineSplit, el.shadeWeekends, el.live, el.window, el.announceEvery]).toEqual([NOTES, true, 55, true, true, 7 * 86_400_000, 5]);
    expect(el.querySelector(".tc-chart__live")).not.toBeNull();
    await act(async () => root.unmount());
    host.remove();
  });

  for (const scheme of ["light", "dark"])
    test(`axe: clean, ${scheme}, annotated and live`, async () => {
      const el = await makeNotes({ scheme, props: { annotations: NOTES, trend: true, shadeWeekends: true, baselineSplit: 55, live: true } });
      key(plot(el), "ArrowRight");
      await finish(el.parentElement!);
      const r = await axe.run(el.parentElement!);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
    });
});

const T0 = Date.UTC(2026, 2, 2, 9, 0, 0);
const tick = (i: number) => ({ x: T0 + i * 1000, y: 50 + ((i * 7) % 11) });
const makeLive = (o: { still?: boolean; props?: Partial<TcLineChart>; sync?: string } = {}) =>
  fixture<HTMLElement>(
    html`<div style="width: 640px"><tc-line-chart live ?still=${o.still} sync=${o.sync ?? ""} heading="Requests" x-type="date" .window=${10_000} .data=${Array.from({ length: 12 }, (_, i) => tick(i))}></tc-line-chart></div>`,
  ).then(async (w) => {
    const el = w.querySelector<TcLineChart>("tc-line-chart")!;
    Object.assign(el, o.props ?? {});
    return drawn(el);
  });
const badge = (el: Element) => el.querySelector(".tc-chart__live")!.textContent!.trim();
const firstX = (el: Element) => Number(/^M\s*([-\d.]+)/.exec(lines(el)[0].getAttribute("d")!)![1]);

describe("tc-line-chart live", () => {
  afterEach(parkPointer);

  test("a Live badge; the window keeps the last 10 s; push() adds a point", async () => {
    const el = await makeLive({ still: true });
    expect(badge(el)).toBe("Live");
    expect(described(el)).toMatch(/, 12 points, live$/);
    el.push(tick(12));
    await settle();
    expect(el.data).toHaveLength(13);
    expect(described(el)).toMatch(/, 12 points, live$/);
  });

  test("new points glide in: the line moves left over time, not at once", async () => {
    const el = await makeLive({ props: { duration: 600 } });
    await expect.poll(() => el.querySelector(".tc-xy__line")?.getAttribute("d")).toBeTruthy();
    await new Promise((r) => setTimeout(r, 700));
    const before = firstX(el);
    el.push(tick(12));
    await settle();
    const mid = firstX(el);
    // Still on its way: past where it was, not yet where it's going
    await expect.poll(() => firstX(el), { timeout: 2000 }).toBeLessThan(mid - 1);
    expect(mid).toBeLessThanOrEqual(before + 0.5);
  });

  test("still (as with reduced motion): a push jumps straight to the new drawing", async () => {
    const el = await makeLive({ still: true });
    const d0 = lines(el)[0].getAttribute("d");
    el.push(tick(12));
    await settle();
    const d1 = lines(el)[0].getAttribute("d");
    expect(d1).not.toBe(d0);
    await new Promise((r) => setTimeout(r, 100));
    expect(lines(el)[0].getAttribute("d")).toBe(d1);
  });

  test("the pointer on the plot pauses it – 'Paused', the drawing held – and it resumes with what arrived", async () => {
    const el = await makeLive({ still: true });
    await userEvent.hover(plot(el));
    await expect.poll(() => badge(el)).toBe("Paused");
    const held = lines(el)[0].getAttribute("d");
    el.push(tick(12));
    await settle();
    expect(lines(el)[0].getAttribute("d")).toBe(held);
    await parkPointer();
    await expect.poll(() => badge(el)).toBe("Live");
    await expect.poll(() => lines(el)[0].getAttribute("d")).not.toBe(held);
  });

  test("keyboard focus pauses it too; arrows read the held points", async () => {
    const el = await makeLive({ still: true });
    plot(el).focus();
    await expect.poll(() => badge(el)).toBe("Paused");
    key(plot(el), "End");
    await settle();
    el.push(tick(12));
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/12 of 12/);
    plot(el).blur();
    await expect.poll(() => badge(el)).toBe("Live");
  });

  test("the status region reads the newest point at most once per announce-every seconds", async () => {
    const el = await makeLive({ still: true, props: { announceEvery: 0.4 } });
    const status = () => el.querySelector('[role="status"]')!.textContent!.trim();
    expect(status()).toBe("");
    el.push({ x: T0 + 12_000, y: 91 });
    await settle();
    expect(status()).toMatch(/: 91$/);
    el.push({ x: T0 + 13_000, y: 92 });
    el.push({ x: T0 + 14_000, y: 93 });
    await settle();
    expect(status()).toMatch(/: 91$/);
    // The latest held reading is said once the gap is over
    await expect.poll(status, { timeout: 2000 }).toMatch(/: 93$/);
  });

  test("with sync, the other chart follows by time and keeps its point as the window slides", async () => {
    const wrap = await fixture<HTMLElement>(html`<div style="width: 640px"></div>`);
    const a = await makeLive({ still: true, sync: "ops" });
    const b = await makeLive({ still: true, sync: "ops" });
    wrap.append(a.parentElement!, b.parentElement!);
    plot(a).focus();
    key(plot(a), "End");
    key(plot(a), "ArrowLeft");
    await settle();
    expect(b.active).toBe(10);
    b.push(tick(12));
    await settle();
    // The same moment, one place further left
    expect(b.active).toBe(9);
  });
});
