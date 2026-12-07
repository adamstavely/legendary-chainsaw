/*
 * The chart base's overall total, its table view's Total row and bold headings, and the two downloads: CSV from the
 * table view, SVG from the chart view. Checked on a few charts that cover the cases – amounts that add up (bar),
 * values that don't (line), a hierarchy (sunburst), flows (sankey), several series (line with two).
 */
import { html } from "lit";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/bar-chart";
import "../../src/elements/line-chart";
import "../../src/elements/sunburst-chart";
import "../../src/elements/sankey-chart";
import "../../src/elements/combo-chart";
import "../../src/elements/bubble-chart";
import "../../src/elements/pie-chart";
import "../../src/elements/bump-chart";
import "../../src/elements/candlestick-chart";
import "../../src/elements/box-plot";
import "../../src/elements/dumbbell-chart";
import "../../src/elements/bullet-chart";
import "../../src/elements/pareto-chart";
import "../../src/elements/parallel-chart";
import "../../src/elements/slope-chart";
import "../../src/elements/waterfall-chart";
import "../../src/elements/funnel-chart";
import type { TcBarChart } from "../../src/elements/bar-chart";
import type { TcLineChart } from "../../src/elements/line-chart";
import type { TcSunburstChart } from "../../src/elements/sunburst-chart";
import type { TcSankeyChart } from "../../src/elements/sankey-chart";
import type { ChartExport } from "../../src/elements/internal/chart/element";
import { toCsv } from "../../src/elements/internal/csv";
import { chartMenu, drawn } from "./chart-kit";
import { cleanup, fixture, settle } from "./helpers";

afterEach(cleanup);

const LABS = [
  { x: "Genomics", y: 182 },
  { x: "Imaging", y: 96 },
  { x: "=SUM(A1)", y: 24 },
];
const bar = () =>
  fixture<HTMLElement>(html`<div style="width: 600px"><tc-bar-chart heading="Samples processed" .data=${LABS} still></tc-bar-chart></div>`)
    .then((w) => w.querySelector<TcBarChart>("tc-bar-chart")!)
    .then(drawn);
const totalAbove = (el: Element) => el.querySelector(".tc-chart__total")?.textContent?.replace(/\s+/g, " ").trim() ?? null;
const showTable = async (el: HTMLElement) => {
  await chartMenu(el, ".tc-chart__toggle");
  await settle();
  return el.querySelector<HTMLTableElement>(".tc-chart__scroll table")!;
};

describe("chart totals", () => {
  test(`a bar chart shows its total above the plot and as a bold Total row under thicker rules`, async () => {
    const el = await bar();
    await settle();
    expect(totalAbove(el)).toBe("Total 302");
    const label = el.querySelector(".tc-chart__total-label")!;
    expect(Number(getComputedStyle(label).fontWeight)).toBeGreaterThanOrEqual(600);
    const table = await showTable(el);
    const foot = [...table.querySelectorAll("tfoot th, tfoot td")];
    expect(foot.map((c) => c.textContent!.trim())).toEqual(["Total", "302"]);
    for (const c of [...foot, ...table.querySelectorAll("thead th")]) expect(Number(getComputedStyle(c).fontWeight)).toBeGreaterThanOrEqual(600);
    const px = (c: Element, side: "Top" | "Bottom") => parseFloat(getComputedStyle(c)[`border${side}Width`]);
    expect(px(table.querySelector("thead th")!, "Bottom")).toBeGreaterThan(px(table.querySelector("tbody td")!, "Bottom"));
    expect(px(foot[1], "Top")).toBeGreaterThan(px(table.querySelector("tbody td")!, "Bottom"));
  });

  test("overall-total: off hides it, on shows it on a chart that doesn't add up; auto leaves percentages alone", async () => {
    const el = await bar();
    el.overallTotal = "off";
    await settle();
    expect(totalAbove(el)).toBeNull();
    el.overallTotal = "auto";
    el.unit = "%";
    await settle();
    expect(totalAbove(el)).toBeNull();
    const line = await fixture<TcLineChart>(html`<div style="width: 600px"><tc-line-chart .data=${LABS} still></tc-line-chart></div>`).then((w) => w.querySelector<TcLineChart>("tc-line-chart")!).then(drawn);
    expect(totalAbove(line)).toBeNull();
    line.overallTotal = "on";
    await settle();
    expect(totalAbove(line)).toBe("Total 302");
  });

  test("a sunburst counts its inner ring once; a sankey counts what leaves its sources", async () => {
    const tree = [
      { group: "Lab", label: "Genomics", value: 30 },
      { group: "Lab", label: "Imaging", value: 20 },
      { group: "Field", label: "Survey", value: 50 },
    ];
    const sun = await fixture<HTMLElement>(html`<div style="width: 600px"><tc-sunburst-chart .data=${tree} still></tc-sunburst-chart></div>`)
      .then((w) => w.querySelector<TcSunburstChart>("tc-sunburst-chart")!)
      .then(drawn);
    expect(totalAbove(sun)).toBe("Total 100");
    const flows = [
      { source: "Intake", target: "Review", value: 60 },
      { source: "Intake", target: "Rejected", value: 40 },
      { source: "Review", target: "Approved", value: 45 },
    ];
    const san = await fixture<HTMLElement>(html`<div style="width: 600px"><tc-sankey-chart .data=${flows} still></tc-sankey-chart></div>`)
      .then((w) => w.querySelector<TcSankeyChart>("tc-sankey-chart")!)
      .then(drawn);
    expect(totalAbove(san)).toBe("Total 100");
  });
});

describe("chart downloads", () => {
  test("CSV: raw numbers, every row, the total last; text that looks like a formula is defused", () => {
    expect(toCsv([["a", 1.5], ["=1+1", -2], ['say "hi", ok', null]])).toBe('a,1.5\r\n\'=1+1,-2\r\n"say ""hi"", ok",\r\n');
  });

  test("Download as CSV, from the menu in either view, fires a cancelable tc-export with the table's numbers", async () => {
    const el = await bar();
    const got: ChartExport[] = [];
    el.addEventListener("tc-export", (e) => {
      got.push((e as CustomEvent<ChartExport>).detail);
      e.preventDefault();
    });
    await chartMenu(el, '[data-format="csv"]');
    expect(got).toHaveLength(1);
    expect(got[0].format).toBe("csv");
    expect(got[0].filename).toBe("samples-processed.csv");
    expect(got[0].content).toBe("Category,Value\r\nGenomics,182\r\nImaging,96\r\n'=SUM(A1),24\r\nTotal,302\r\n");
    await showTable(el);
    await chartMenu(el, '[data-format="csv"]');
    expect(got[1].content).toBe(got[0].content);
  });

  test("a line chart's CSV has a column per series", async () => {
    const rows = [
      { x: "Mon", series: "A", y: 1 },
      { x: "Mon", series: "B", y: 2 },
      { x: "Tue", series: "A", y: 3 },
      { x: "Tue", series: "B", y: 4 },
    ];
    const el = await fixture<HTMLElement>(html`<div style="width: 600px"><tc-line-chart .data=${rows} .series=${"series"} still></tc-line-chart></div>`)
      .then((w) => w.querySelector<TcLineChart>("tc-line-chart")!)
      .then(drawn);
    expect(el.toCsv().split("\r\n").slice(0, 3)).toEqual([expect.stringMatching(/,A,B$/), "Mon,1,2", "Tue,3,4"]);
  });

  test(`Download as SVG – the file stands alone: heading, total, marks, styles inlined, no hit areas`, async () => {
    const el = await bar();
    el.altText = "Genomics processed the most samples.";
    await settle();
    const got: ChartExport[] = [];
    el.addEventListener("tc-export", (e) => {
      got.push((e as CustomEvent<ChartExport>).detail);
      e.preventDefault();
    });
    await chartMenu(el, '[data-format="svg"]');
    expect(got[0].format).toBe("svg");
    expect(got[0].filename).toBe("samples-processed.svg");
    const doc = new DOMParser().parseFromString(got[0].content as string, "image/svg+xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    const svg = doc.documentElement;
    expect(svg.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
    const text = [...svg.querySelectorAll("text")].map((t) => t.textContent).join(" ");
    expect(text).toContain("Samples processed");
    expect(text).toContain("302");
    expect(text).toContain("Genomics");
    // No classes or CSS variables left: everything it needs is on the elements
    expect(svg.querySelector("[class]")).toBeNull();
    expect(got[0].content).not.toContain("var(--");
    // The bars are there with real colours
    const filled = [...svg.querySelectorAll("path, rect")].map((n) => n.getAttribute("fill")).filter((f) => f && f !== "none");
    expect(filled.some((f) => /^rgb/.test(f!))).toBe(true);
    expect(svg.querySelector("desc")!.textContent).toBe("Genomics processed the most samples.");
    // From the table view too: the same drawing, drawn off screen
    await showTable(el);
    await chartMenu(el, '[data-format="svg"]');
    const again = new DOMParser().parseFromString(got[1].content as string, "image/svg+xml").documentElement;
    expect(again.querySelectorAll("path, rect").length).toBe(svg.querySelectorAll("path, rect").length);
    expect(el.querySelectorAll(".tc-chart__plot").length).toBe(0);
  });

  test(`⋮ stays in the header's top-right corner, level with the title, when the legend wraps under it`, async () => {
    const rows = ["NovaSeq", "MiSeq", "PacBio"].flatMap((series, k) => ["Mon", "Tue"].map((x, i) => ({ x, series, y: 3 + k + i })));
    for (const width of [720, 340]) {
      const el = await fixture<HTMLElement>(html`<div style=${`width: ${width}px`}><tc-bar-chart heading="Sequencing runs" description="By day and instrument" .data=${rows} .series=${"series"} still></tc-bar-chart></div>`)
        .then((w) => w.querySelector<TcBarChart>("tc-bar-chart")!)
        .then(drawn);
      const r = (q: string) => el.querySelector(q)!.getBoundingClientRect();
      const more = r(".tc-chart__more");
      const title = r(".tc-head__title");
      expect(Math.abs((more.top + more.bottom) / 2 - (title.top + title.bottom) / 2)).toBeLessThan(1.5);
      expect(r(".tc-head").right - more.right).toBeLessThan(20);
      // Nothing runs under it
      for (const k of el.querySelectorAll(".tc-chart__key")) expect(k.getBoundingClientRect().right).toBeLessThanOrEqual(more.left);
      expect(title.right).toBeLessThanOrEqual(more.left);
      if (width === 340) expect(r(".tc-chart__key").top).toBeGreaterThan(title.bottom);
      cleanup();
    }
  });

  test("alt-text: read with the chart, before the summary made from the data", async () => {
    const el = await bar();
    const read = () => document.getElementById(el.querySelector(".tc-chart__plot")!.getAttribute("aria-describedby")!)!.textContent!;
    expect(read()).toMatch(/^Genomics 182/);
    el.setAttribute("alt-text", "Genomics processed nearly twice as many samples as Imaging.");
    await settle();
    expect(read()).toMatch(/^Genomics processed nearly twice as many samples as Imaging\. Genomics 182/);
  });
});

describe("the table view matches the CSV", () => {
  /** The table view's text, a row per line: headings first, the Total row last */
  const grid = (t: HTMLTableElement) => [...t.querySelectorAll("tr")].map((r) => [...r.querySelectorAll("th, td")].map((c) => c.textContent!.trim()));
  /** The CSV's cells, a row per line */
  const csv = (el: HTMLElement) =>
    (el as unknown as { toCsv(): string })
      .toCsv()
      .trim()
      .split("\r\n")
      .map((l) => l.split(","));
  const chart = <T extends HTMLElement>(tag: string, tpl: ReturnType<typeof html>) =>
    fixture<HTMLElement>(html`<div style="width: 640px">${tpl}</div>`)
      .then((w) => w.querySelector<T>(tag)!)
      .then(drawn);
  /** Same headings and row headings; every cell under the same column */
  const sameShape = (table: string[][], file: string[][]) => {
    expect(table.map((r) => r.length)).toEqual(file.map((r) => r.length));
    expect(table[0]).toEqual(file[0]);
    expect(table.map((r) => r[0])).toEqual(file.map((r) => r[0]));
  };
  const PARTITIONS = ["2026-01", "2026-02", "2026-03"].flatMap((x, k) => [
    { x, series: "GPU", y: [42, 48, 61][k] },
    { x, series: "CPU", y: [12, 14, 13][k] },
    { x, series: "High memory", y: [25, 22, 28][k] },
  ]);

  test("a line chart with three series: a row per month, a column per series – x | GPU | CPU | High memory", async () => {
    const el = await chart<TcLineChart>("tc-line-chart", html`<tc-line-chart heading="Median queue time" unit=" min" .data=${PARTITIONS} .series=${"series"} still></tc-line-chart>`);
    const t = grid(await showTable(el));
    expect(t).toEqual([
      ["x", "GPU", "CPU", "High memory"],
      ["Jan", "42 min", "12 min", "25 min"],
      ["Feb", "48 min", "14 min", "22 min"],
      ["Mar", "61 min", "13 min", "28 min"],
    ]);
    sameShape(t, csv(el));
    // The screen reader's table, always there under the chart, has the same columns
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    const hidden = el.querySelector<HTMLTableElement>(".tc-chart__plot ~ .tc-sr-only table")!;
    expect(grid(hidden)).toEqual(t);
    expect([...hidden.querySelectorAll("thead th")].every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect([...hidden.querySelectorAll("tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
    expect(hidden.querySelector("caption")!.textContent).toBe("Median queue time");
  });

  test("a bar chart with two series: a row per category, a column per series, each series' total", async () => {
    const rows = [
      { x: "Genomics", series: "2025", y: 120 },
      { x: "Genomics", series: "2026", y: 182 },
      { x: "Imaging", series: "2025", y: 80 },
      { x: "Imaging", series: "2026", y: 96 },
    ];
    const el = await chart<TcBarChart>("tc-bar-chart", html`<tc-bar-chart heading="Samples" .data=${rows} .series=${"series"} still></tc-bar-chart>`);
    const t = grid(await showTable(el));
    expect(t).toEqual([
      ["Category", "2025", "2026"],
      ["Genomics", "120", "182"],
      ["Imaging", "80", "96"],
      ["Total", "200", "278"],
    ]);
    expect(csv(el)).toEqual(t);
  });

  test("a single-series bar chart stays label | value", async () => {
    const el = await bar();
    expect(grid(await showTable(el))[0]).toEqual(["Category", "Value"]);
  });

  test("a combo chart: a column per field, each in its own axis' format", async () => {
    const rows = [
      { q: "Q1", spend: 1200, margin: 0.4 },
      { q: "Q2", spend: 1500, margin: 0.35 },
    ];
    const el = await chart<HTMLElement>(
      "tc-combo-chart",
      html`<tc-combo-chart heading="Spend and margin" .data=${rows} .x=${"q"} .bars=${["spend"]} .lines=${["margin"]} .seriesLabels=${{ spend: "Spend", margin: "Margin" }} still></tc-combo-chart>`,
    );
    const t = grid(await showTable(el));
    expect(t[0]).toEqual(["Category", "Spend", "Margin"]);
    expect(t.slice(1, 3).map((r) => r[0])).toEqual(["Q1", "Q2"]);
    sameShape(t, csv(el));
    expect(csv(el)[1]).toEqual(["Q1", "1200", "0.4"]);
  });

  test("a scatter: point | group | x | y", async () => {
    const pts = [
      { label: "Run 1", x: 1, y: 3, lab: "A" },
      { label: "Run 2", x: 2, y: 5, lab: "B" },
    ];
    const el = await chart<HTMLElement>("tc-bubble-chart", html`<tc-bubble-chart heading="Runs" .data=${pts} .group=${"lab"} x-label="Hours" y-label="Score" still></tc-bubble-chart>`);
    const t = grid(await showTable(el));
    expect(t[0]).toEqual(["Point", "Group", "Hours", "Score"]);
    expect(t[1]).toEqual(["Run 1", "A", "1", "3"]);
    expect(csv(el).slice(0, 3)).toEqual([["Point", "Group", "Hours", "Score"], ["Run 1", "A", "1", "3"], ["Run 2", "B", "2", "5"]]);
  });

  test("a pie: item | value | share", async () => {
    const el = await chart<HTMLElement>("tc-pie-chart", html`<tc-pie-chart heading="Jobs" .data=${[{ label: "Pending", value: 4 }, { label: "Running", value: 6 }]} still></tc-pie-chart>`);
    const t = grid(await showTable(el));
    expect(t[0]).toEqual(["Item", "Value", "Share"]);
    expect(t[1]).toEqual(["Pending", "4", "40%"]);
    expect(csv(el)[1]).toEqual(["Pending", "4", "40"]);
    sameShape(t, csv(el));
  });

  test("a bump chart: a row per step, a column per item, its rank", async () => {
    const rows = ["2025", "2026"].flatMap((x, k) => [
      { x, series: "Genomics", rank: [1, 2][k] },
      { x, series: "Imaging", rank: [2, 1][k] },
    ]);
    const el = await chart<HTMLElement>("tc-bump-chart", html`<tc-bump-chart heading="Ranking" .data=${rows} still></tc-bump-chart>`);
    const t = grid(await showTable(el));
    expect(t).toEqual([
      ["Step", "Genomics", "Imaging"],
      ["2025", "#1", "#2"],
      ["2026", "#2", "#1"],
    ]);
    expect(csv(el)).toEqual([
      ["Step", "Genomics", "Imaging"],
      ["2025", "1", "2"],
      ["2026", "2", "1"],
    ]);
  });
  test("a candlestick chart: a row per period – open, high, low, close, the change and volume each in a column", async () => {
    const days = [
      { date: "2026-10-01", open: -80, high: -79.5, low: -80.6, close: -79.8, volume: 12 },
      { date: "2026-10-02", open: -79.8, high: -79.1, low: -80.1, close: -79.4, volume: 9 },
    ];
    const el = await chart<HTMLElement>("tc-candlestick-chart", html`<tc-candlestick-chart heading="Freezer B" .data=${days} .volume=${"volume"} still></tc-candlestick-chart>`);
    const t = grid(await showTable(el));
    expect(t[0]).toEqual(["Period", "Open", "High", "Low", "Close", "Change", "Volume"]);
    expect(t[1]).toEqual(["Oct 1, 2026", "-80", "-79.5", "-80.6", "-79.8", "–", "12"]);
    expect(t[2][5]).toBe("+0.5%");
    const file = csv(el);
    expect(file[0]).toEqual(["Period", "Open", "High", "Low", "Close", "Change", "Volume"]);
    // The change raw, as a percentage (the date's comma splits this naive reading, so count from the end)
    expect(Number(file[2].at(-2))).toBeCloseTo(0.5013, 3);
  });

  test("a box plot: a row per group – sample size, whiskers, quartiles, median and outliers", async () => {
    const vals = [1, 2, 3, 4, 5, 6, 7, 8, 9, 40].map((value) => ({ group: "A", value }));
    const el = await chart<HTMLElement>("tc-box-plot", html`<tc-box-plot heading="Turnaround" .data=${vals} still></tc-box-plot>`);
    const t = grid(await showTable(el));
    expect(t[0]).toEqual(["Group", "Sample size", "Min (whisker)", "Q1", "Median", "Q3", "Max (whisker)", "Outliers"]);
    expect(t[1][1]).toBe("10");
    expect(t[1][7]).toBe("1");
    sameShape(t, csv(el));
    // The CSV's numbers raw – the table rounds them as the chart writes them
    expect(csv(el)[1]).toEqual(["A", "10", "1", "3.25", "5.5", "7.75", "9", "1"]);
  });

  test("two values per item each get a column: dumbbell start, end and the difference; bullet value, target and share of it", async () => {
    const dumb = await chart<HTMLElement>("tc-dumbbell-chart", html`<tc-dumbbell-chart heading="Scores" start-label="Spring" end-label="Autumn" .data=${[{ label: "Neuro", start: 69, end: 84 }]} still></tc-dumbbell-chart>`);
    const d = grid(await showTable(dumb));
    expect(d.slice(0, 2)).toEqual([["Item", "Spring", "Autumn", "Difference"], ["Neuro", "69", "84", "+15"]]);
    expect(csv(dumb)[1]).toEqual(["Neuro", "69", "84", "15"]);
    sameShape(d, csv(dumb));
    const bullet = await chart<HTMLElement>("tc-bullet-chart", html`<tc-bullet-chart heading="Audits" .data=${[{ label: "Biosafety", value: 72, target: 80 }]} still></tc-bullet-chart>`);
    const b = grid(await showTable(bullet));
    expect(b.slice(0, 2)).toEqual([["Measure", "Value", "Target", "Of target"], ["Biosafety", "72", "80", "90%"]]);
    expect(csv(bullet)[1]).toEqual(["Biosafety", "72", "80", "90"]);
  });

  test("a pareto chart: value, share and cumulative share; a parallel chart: a column per dimension", async () => {
    const pareto = await chart<HTMLElement>("tc-pareto-chart", html`<tc-pareto-chart heading="Faults" .data=${[{ label: "Labels", value: 6 }, { label: "Seals", value: 4 }]} still></tc-pareto-chart>`);
    const p = grid(await showTable(pareto));
    expect(p.slice(0, 3)).toEqual([["Category", "Value", "Share", "Cumulative"], ["Labels", "6", "60%", "60%"], ["Seals", "4", "40%", "100%"]]);
    sameShape(p, csv(pareto));
    const rows = [{ name: "Cryo-EM", uptime: 97, queue: 6 }, { name: "NMR", uptime: 91, queue: 2 }];
    const par = await chart<HTMLElement>("tc-parallel-chart", html`<tc-parallel-chart heading="Instruments" .data=${rows} .dimensions=${["uptime", "queue"]} .label=${"name"} still></tc-parallel-chart>`);
    const q = grid(await showTable(par));
    expect(q[0].slice(1)).toHaveLength(2);
    expect(q[1]).toEqual(["Cryo-EM", "97", "6"]);
    expect(csv(par)[1]).toEqual(["Cryo-EM", "97", "6"]);
  });
  test("derived columns: a slope's change, a waterfall's running total, a funnel's drop-off", async () => {
    const slope = await chart<HTMLElement>("tc-slope-chart", html`<tc-slope-chart heading="Uptake" .data=${[{ label: "Imaging", x: "2024", value: 27 }, { label: "Imaging", x: "2025", value: 22 }]} still></tc-slope-chart>`);
    const sl = grid(await showTable(slope));
    expect(sl.slice(0, 2)).toEqual([["Item", "2024", "2025", "Change"], ["Imaging", "27", "22", "−5"]]);
    expect(csv(slope)[1]).toEqual(["Imaging", "27", "22", "-5"]);
    const fall = await chart<HTMLElement>("tc-waterfall-chart", html`<tc-waterfall-chart heading="Budget" .data=${[{ label: "Awarded", value: 480 }, { label: "Staff", value: -190 }]} still></tc-waterfall-chart>`);
    const wf = grid(await showTable(fall));
    expect(wf[0]).toEqual(["Step", "Value", "Cumulative"]);
    expect(csv(fall)[2]).toEqual(["Staff", "-190", "290"]);
    const funnel = await chart<HTMLElement>("tc-funnel-chart", html`<tc-funnel-chart heading="Ideas" .data=${[{ label: "Logged", value: 200 }, { label: "Drafted", value: 150 }]} still></tc-funnel-chart>`);
    const fn = grid(await showTable(funnel));
    expect(fn[0].at(-1)).toBe("Drop-off");
    expect(fn[2].at(-1)).toBe("50");
    sameShape(fn, csv(funnel));
  });
});
