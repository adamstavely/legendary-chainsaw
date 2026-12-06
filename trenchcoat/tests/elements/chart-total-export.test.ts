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
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a bar chart shows its total above the plot and as a bold Total row under thicker rules`, async () => {
      const el = await bar();
      el.look = look;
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
  }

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

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: Download as SVG – the file stands alone: heading, total, marks, styles inlined, no hit areas`, async () => {
      const el = await bar();
      el.look = look;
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
  }

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: ⋮ stays in the header's top-right corner, level with the title, when the legend wraps under it`, async () => {
      const rows = ["NovaSeq", "MiSeq", "PacBio"].flatMap((series, k) => ["Mon", "Tue"].map((x, i) => ({ x, series, y: 3 + k + i })));
      for (const width of [720, 340]) {
        const el = await fixture<HTMLElement>(html`<div style=${`width: ${width}px`}><tc-bar-chart look=${look} heading="Sequencing runs" description="By day and instrument" .data=${rows} .series=${"series"} still></tc-bar-chart></div>`)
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
  }

  test("alt-text: read with the chart, before the summary made from the data", async () => {
    const el = await bar();
    const read = () => document.getElementById(el.querySelector(".tc-chart__plot")!.getAttribute("aria-describedby")!)!.textContent!;
    expect(read()).toMatch(/^Genomics 182/);
    el.setAttribute("alt-text", "Genomics processed nearly twice as many samples as Imaging.");
    await settle();
    expect(read()).toMatch(/^Genomics processed nearly twice as many samples as Imaging\. Genomics 182/);
  });
});
