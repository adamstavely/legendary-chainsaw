/*
 * <tc-bar-chart> in real browsers: the shared chart behaviour (chart-kit), one series' emphasis and values, the
 * highlight, several series grouped, stacked and to 100% with their legend, lying-down bars, sort, the entrance,
 * data changes, the React wrapper and axe. Lollipops (`mark="lollipop"`): stems and dots, the order and emphasis,
 * upright and lying down. Reference lines: a goal line, with the bars at or over it emphasised by a predicate.
 * Annotations (Clean, light and dark): periods, events, a forecast's paler hatched bars, weekends, a trend, and how
 * they're listed and read.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/bar-chart";
import type { TcBarChart } from "../../src/elements/bar-chart";
import { BarChart } from "../../src/elements/react/bar-chart";
import { chartBasics, chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const LABS = [
  { x: "Genomics", y: 182 },
  { x: "Imaging", y: 96 },
  { x: "Proteomics", y: 124 },
  { x: "Neuro", y: 141 },
];
const RUNS = [
  { day: "Mon", instrument: "NovaSeq", runs: 14 },
  { day: "Mon", instrument: "MiSeq", runs: 6 },
  { day: "Tue", instrument: "NovaSeq", runs: 10 },
  { day: "Tue", instrument: "MiSeq", runs: 10 },
];
const make = (o: { look?: "standard" | "clean"; bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcBarChart>(
    html`<div style="width: 600px"><tc-bar-chart look=${o.look ?? "standard"} ?bare=${o.bare} ?still=${o.still} heading="Samples processed" .data=${o.data ?? LABS}></tc-bar-chart></div>`,
  ).then((w) => w.querySelector("tc-bar-chart")!);
const bars = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-brc__bar")];
const values = (el: Element) => [...el.querySelectorAll(".tc-chart__value")].map((t) => t.textContent);

describe("tc-bar-chart", () => {
  chartBasics({ tag: "tc-bar-chart", ui: "brc", kind: "Bar chart", make: make as never, marks: 4, firstRead: /^Genomics: 182/ });

  test("one series: the highest bar takes the accent, the rest the quiet ink; values at their ends", async () => {
    const el = await drawn(await make({ still: true }));
    expect(bars(el).map((b) => b.style.fill)).toEqual(["var(--tc-plot-accent)", "var(--tc-plot-rest)", "var(--tc-plot-rest)", "var(--tc-plot-rest)"]);
    expect(values(el)).toEqual(["182", "96", "124", "141"]);
    expect(el.querySelector('.tc-chart__value[data-strong]')!.textContent).toBe("182");
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe("Genomics 182, Imaging 96, Proteomics 124, Neuro 141");
  });

  test("highlight picks another; unit and format write the values", async () => {
    const el = await drawn(await make({ still: true }));
    el.highlight = "Imaging";
    el.unit = " samples";
    el.format = "compact";
    await settle();
    expect(bars(el)[1].style.fill).toBe("var(--tc-plot-accent)");
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector(".tc-chart__tip-value")!.textContent).toBe("182 samples");
  });

  test("several series: grouped, stacked and to 100%, each in its ink, named in the legend", async () => {
    const el = await drawn(await make({ still: true, data: RUNS }));
    el.x = "day";
    el.y = "runs";
    el.series = "instrument";
    await settle();
    expect(bars(el).map((b) => b.style.fill)).toEqual(["var(--tc-plot-ink-1)", "var(--tc-plot-ink-2)", "var(--tc-plot-ink-1)", "var(--tc-plot-ink-2)"]);
    expect([...el.querySelectorAll(".tc-chart__key")].map((k) => k.textContent!.trim())).toEqual(["NovaSeq", "MiSeq"]);
    el.layout = "stacked";
    await settle();
    expect(bars(el).every((b) => b.hasAttribute("data-stacked"))).toBe(true);
    el.layout = "percent";
    await settle();
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/Mon NovaSeq: 14 \(70%\)/);
  });

  test("horizontal bars and sort", async () => {
    const el = await drawn(await make({ still: true }));
    el.orientation = "horizontal";
    el.sort = true;
    await settle();
    // Lying down, sorted from the largest: the first bar is the widest and at the top
    const boxes = bars(el).map((b) => b.getBBox());
    expect(boxes[0].width).toBeGreaterThan(boxes[1].width);
    expect(boxes[0].y).toBeLessThan(boxes[1].y);
    expect([...el.querySelectorAll(".tc-sr-only tbody th")].map((t) => t.textContent)).toEqual(["Genomics", "Neuro", "Proteomics", "Imaging"]);
  });

  test("yDomain fixes the value axis, so charts side by side share a scale", async () => {
    const el = await drawn(await make({ still: true }));
    const ticks = () => [...el.querySelectorAll('.tc-chart__tick[text-anchor="end"]')].map((t) => Number(t.textContent));
    expect(Math.max(...ticks())).toBeLessThan(400);
    const tall = bars(el)[0].getBoundingClientRect().height;
    el.yDomain = [0, 400];
    await settle();
    expect(Math.max(...ticks())).toBe(400);
    expect(bars(el)[0].getBoundingClientRect().height).toBeLessThan(tall * 0.6);
  });

  test("the entrance: bars grow from the baseline once on screen, then a data change glides", async () => {
    const el = await drawn(await make());
    const h = () => bars(el)[0].getBBox().height;
    await expect.poll(h, { timeout: 4000 }).toBeGreaterThan(100);
    // Genomics falls below the rest, which keep the axis where it was
    el.data = LABS.map((d, i) => ({ ...d, y: i === 0 ? 40 : d.y }));
    await settle();
    await expect.poll(h, { timeout: 4000 }).toBeLessThan(80);
  });

  test("replay() plays the entrance again from the baseline", async () => {
    const el = await drawn(await make());
    const h = () => bars(el)[0].getBBox().height;
    await expect.poll(h, { timeout: 4000 }).toBeGreaterThan(100);
    el.replay();
    await settle();
    expect(h()).toBeLessThan(100);
    await expect.poll(h, { timeout: 4000 }).toBeGreaterThan(100);
  });

  test("React wrapper: props reach the element; view is controllable; mark events", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const clicks: string[] = [];
    await act(async () => root.render(React.createElement(BarChart, { title: "Labs", data: LABS, still: true, view: "table", onMarkClick: (e) => clicks.push(e.label) })));
    await settle();
    const el = host.querySelector<TcBarChart>("tc-bar-chart")!;
    expect(el.heading).toBe("Labs");
    expect(el.view).toBe("table");
    // Controlled: the Table button asks, the parent keeps "table"
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    await act(async () => root.render(React.createElement(BarChart, { title: "Labs", data: LABS, still: true, onMarkClick: (e) => clicks.push(e.label) })));
    await drawn(el);
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    expect(clicks).toEqual(["Genomics"]);
    await act(async () => root.unmount());
    host.remove();
  });
});

const POPS = [
  { label: "Imaging", value: 236 },
  { label: "Genomics", value: 412 },
  { label: "Climate", value: 291 },
  { label: "Neuro", value: 377 },
];
const makePop = (o: { look?: "standard" | "clean"; bare?: boolean; still?: boolean; data?: Record<string, unknown>[] } = {}) =>
  fixture<TcBarChart>(
    html`<div style="width: 600px"><tc-bar-chart mark="lollipop" orientation="horizontal" sort look=${o.look ?? "standard"} ?bare=${o.bare} ?still=${o.still} heading="GPU hours" .x=${"label"} .y=${"value"} .data=${o.data ?? POPS}></tc-bar-chart></div>`,
  ).then((w) => w.querySelector("tc-bar-chart")!);
const dots = (el: Element) => [...el.querySelectorAll<SVGCircleElement>(".ui-brc__dot")];
const stems = (el: Element) => [...el.querySelectorAll<SVGLineElement>(".ui-brc__stem")];

describe("tc-bar-chart mark=lollipop", () => {
  chartBasics({ tag: "tc-bar-chart", ui: "brc", kind: "Lollipop chart", make: makePop as never, marks: 4, firstRead: /^Genomics: 412/ });

  test("stems and dots instead of bars, from the largest; the largest takes the accent; values past the dots", async () => {
    const el = await drawn(await makePop({ still: true }));
    expect(bars(el)).toHaveLength(0);
    expect(values(el)).toEqual(["412", "377", "291", "236"]);
    expect(stems(el).map((s) => s.style.stroke)).toEqual(["var(--tc-plot-accent)", "var(--tc-plot-rest)", "var(--tc-plot-rest)", "var(--tc-plot-rest)"]);
    expect(dots(el)[0].style.fill).toBe("var(--tc-plot-accent)");
    expect(dots(el)[1].style.fill).toBe("var(--tc-plot-line-rest)");
    // Lying down: the dots step down the plot, each stem shorter than the one above
    const xs = dots(el).map((d) => Number(d.getAttribute("cx")));
    const ys = dots(el).map((d) => Number(d.getAttribute("cy")));
    expect(xs).toEqual([...xs].sort((a, b) => b - a));
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    // Lollipops stand side by side whatever the layout
    el.layout = "stacked";
    await settle();
    expect(dots(el)).toHaveLength(4);
  });

  test("upright: stems stand from the baseline; keyboard focus rings the dot; highlight and unit", async () => {
    const el = await drawn(await makePop({ still: true }));
    el.orientation = "vertical";
    el.sort = false;
    el.highlight = "Climate";
    el.unit = " h";
    await settle();
    const s = stems(el);
    expect(s.every((l) => l.getAttribute("x1") === l.getAttribute("x2"))).toBe(true);
    expect(s[2].style.stroke).toBe("var(--tc-plot-accent)");
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector("circle.tc-chart__focus")).not.toBeNull();
    expect(el.querySelector(".tc-chart__tip-value")!.textContent).toBe("236 h");
  });

  test("the entrance grows the stems once on screen", async () => {
    const el = await drawn(await makePop());
    const len = () => Math.abs(Number(stems(el)[0].getAttribute("x2")) - Number(stems(el)[0].getAttribute("x1")));
    await expect.poll(len, { timeout: 4000 }).toBeGreaterThan(300);
  });
});

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x, k) => ({ x, y: [450, 500, 350, 400, 0, 120, 60][k] }));

describe("tc-bar-chart reference lines", () => {
  test("a goal line at its value, labelled; a predicate emphasises the bars at or over it", async () => {
    const wrap = await fixture<HTMLElement>(
      html`<div style="width: 520px"><tc-bar-chart still heading="Documents reviewed" .data=${WEEK} .referenceLines=${[{ y: 400, label: "Goal 400" }]} .highlight=${(r: Record<string, unknown>) => Number(r.y) >= 400}></tc-bar-chart></div>`,
    );
    const el = await drawn(wrap.querySelector<TcBarChart>("tc-bar-chart")!);
    const line = el.querySelector<SVGLineElement>(".ui-brc__ref")!;
    expect(line).not.toBeNull();
    expect([...el.querySelectorAll(".tc-chart__tick")].some((t) => t.textContent === "Goal 400")).toBe(true);
    expect(bars(el).map((b) => b.style.fill === "var(--tc-plot-accent)")).toEqual([true, true, false, true, false, false, false]);
    // Thursday's 400 reaches the line
    const thu = bars(el)[3].getBBox();
    expect(Math.abs(thu.y - Number(line.getAttribute("y1")))).toBeLessThan(1);
    // A goal above every value still fits in the drawing
    el.referenceLines = [{ y: 900, label: "Stretch" }];
    await settle();
    const y = Number(el.querySelector(".ui-brc__ref")!.getAttribute("y1"));
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThan(bars(el)[1].getBBox().y);
    // Lying down, the line stands across the value axis
    el.orientation = "horizontal";
    await settle();
    const v = el.querySelector(".ui-brc__ref")!;
    expect(v.getAttribute("x1")).toBe(v.getAttribute("x2"));
  });

  test("React wrapper: mark and referenceLines reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(BarChart, { title: "Labs", data: LABS, still: true, mark: "lollipop", referenceLines: [{ y: 150, label: "Target" }] })));
    const el = await drawn(host.querySelector<TcBarChart>("tc-bar-chart")!);
    expect(el.mark).toBe("lollipop");
    expect(dots(el)).toHaveLength(4);
    expect(el.querySelectorAll(".ui-brc__ref")).toHaveLength(1);
    await act(async () => root.unmount());
    host.remove();
  });
});

// A week of daily sign-ups from Monday 2 March 2026, the last three days forecast
const SIGNUPS = ["2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08"].map((x, i) => ({ x, y: [30, 34, 31, 38, 41, 22, 19][i] }));
const makeBarNotes = (scheme = "light", props: Partial<TcBarChart> = {}) =>
  fixture<HTMLElement>(html`<div style=${`width: 600px; color-scheme: ${scheme}`}><tc-bar-chart look="clean" still heading="Sign-ups" .data=${SIGNUPS}></tc-bar-chart></div>`).then(async (w) => {
    const el = w.querySelector<TcBarChart>("tc-bar-chart")!;
    Object.assign(el, props);
    return drawn(el);
  });
const BAR_NOTES = [
  { kind: "period", from: "2026-03-03", to: "2026-03-04", label: "Promo" },
  { kind: "event", at: "2026-03-05", label: "Launch" },
  { kind: "forecast", from: "2026-03-06" },
] as TcBarChart["annotations"];
const barList = (el: Element) => [...el.querySelectorAll('ul[aria-label="Annotations"] li')].map((li) => li.textContent);

describe("tc-bar-chart annotations", () => {
  test("a period shades its bars' bands, an event has a line and a flag, bars from the forecast on are paler and hatched", async () => {
    const el = await makeBarNotes("light", { annotations: BAR_NOTES });
    const period = el.querySelector(".tc-chart__ann-period")!;
    const b = bars(el);
    // The period covers the 2nd and 3rd bars
    const [px, pw] = [Number(period.getAttribute("x")), Number(period.getAttribute("width"))];
    const box = (i: number) => (b[i] as SVGGraphicsElement).getBBox();
    expect(px).toBeLessThanOrEqual(box(1).x);
    expect(px + pw).toBeGreaterThanOrEqual(box(2).x + box(2).width);
    expect(px + pw).toBeLessThan(box(3).x);
    expect(el.querySelectorAll(".tc-chart__ann-line:not([data-forecast])")).toHaveLength(1);
    expect(b.map((x) => x.hasAttribute("data-ahead"))).toEqual([false, false, false, false, true, true, true]);
    expect(getComputedStyle(b[5]).fillOpacity).toBe("0.45");
    // Not by colour alone: each forecast bar is hatched
    expect(el.querySelectorAll('path[fill^="url(#tc-chart-hatch-"]')).toHaveLength(3);
    expect(el.querySelector("pattern.tc-chart__hatch")).not.toBeNull();
  });

  test("annotations, reference lines and the trend are listed, counted in the summary and read with each bar", async () => {
    const el = await makeBarNotes("light", { annotations: BAR_NOTES, referenceLines: [{ y: 35, label: "Goal" }], trend: "linear" });
    expect(barList(el)).toEqual(["Promo: 2026-03-03 – 2026-03-04", "Launch: 2026-03-05", "Forecast: 2026-03-06 – 2026-03-08", "Goal: 35", expect.stringMatching(/^Trend: \d+(\.\d+)? – \d+(\.\d+)?$/)]);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toMatch(/; 5 annotations$/);
    expect([...el.querySelectorAll(".tc-chart__key")].map((k) => k.textContent!.trim())).toEqual(["Trend"]);
    // Falling data, a falling trend (larger y further right)
    const t = el.querySelector(".tc-chart__trend")!;
    expect(Number(t.getAttribute("y2"))).toBeGreaterThan(Number(t.getAttribute("y1")));
    key(plot(el), "ArrowRight");
    key(plot(el), "ArrowRight");
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toMatch(/^2026-03-03: 34 · Promo/);
  });

  test("shade-weekends shades the bars on Saturday and Sunday; lying-down bars take no annotations", async () => {
    const el = await makeBarNotes("light", { shadeWeekends: true, annotations: BAR_NOTES });
    expect(el.querySelectorAll(".tc-chart__ann-weekend")).toHaveLength(2);
    el.orientation = "horizontal";
    await settle();
    expect(el.querySelector(".tc-chart__ann-weekend, .tc-chart__ann-period, [data-ahead]")).toBeNull();
    expect(barList(el)).toEqual([]);
  });

  test("React wrapper: annotations, trend and shade-weekends reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(BarChart, { title: "Sign-ups", data: SIGNUPS, still: true, annotations: BAR_NOTES, trend: "linear", shadeWeekends: true })));
    const el = await drawn(host.querySelector<TcBarChart>("tc-bar-chart")!);
    expect(el.querySelectorAll("[data-ahead]")).toHaveLength(3);
    expect(el.querySelector(".tc-chart__trend")).not.toBeNull();
    expect(el.querySelectorAll(".tc-chart__ann-weekend")).toHaveLength(2);
    await act(async () => root.unmount());
    host.remove();
  });

  for (const scheme of ["light", "dark"])
    test(`axe: clean, ${scheme}, annotated`, async () => {
      const el = await makeBarNotes(scheme, { annotations: BAR_NOTES, trend: true, shadeWeekends: true, referenceLines: [{ y: 35, label: "Goal" }] });
      key(plot(el), "ArrowRight");
      await finish(el.parentElement!);
      const r = await axe.run(el.parentElement!);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
    });
});
