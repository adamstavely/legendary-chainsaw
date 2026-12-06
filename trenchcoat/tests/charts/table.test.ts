// @vitest-environment node
/*
 * The charts' shared table – what the table view shows and Download as CSV saves: a column per series where a chart
 * has several, label | value with one, label | series | value where marks don't make a grid, and the CSV with the
 * same rows and columns.
 */
import { describe, expect, test } from "vitest";
import { longTable, pivotEvents, pointTable, tableCsvRows, wideTable } from "../../src/elements/internal/chart/table";

const fv = (v: number) => `${v} min`;
const MONTHS = ["2026-01", "2026-02", "2026-03"];

describe("wideTable", () => {
  test("several series: a row per x, a column per series, each written as the chart writes it", () => {
    const t = wideTable({ header: "x", labels: MONTHS, series: ["GPU", "CPU", "High memory"], values: [[42, 48, 61], [12, 14, 13], [25, NaN, 28]], text: fv });
    expect(t.columns).toEqual(["x", "GPU", "CPU", "High memory"]);
    expect(t.rows.map((r) => [r.head, ...r.cells.map((c) => c.text)])).toEqual([
      ["2026-01", "42 min", "12 min", "25 min"],
      ["2026-02", "48 min", "14 min", "–"],
      ["2026-03", "61 min", "13 min", "28 min"],
    ]);
    expect(t.rows[1].cells[2]).toEqual({ raw: null, text: "–", none: true });
    expect(t.total).toBeNull();
    expect(t.count).toBe(3);
    expect(tableCsvRows(t, "Total")).toEqual([
      ["x", "GPU", "CPU", "High memory"],
      ["2026-01", 42, 12, 25],
      ["2026-02", 48, 14, null],
      ["2026-03", 61, 13, 28],
    ]);
  });

  test("a total sums each series; a limit builds the first rows but counts them all", () => {
    const t = wideTable({ header: "x", labels: MONTHS, series: ["A", "B"], values: [[1, 2, 3], [10, NaN, 30]], text: String, total: true, limit: 2 });
    expect(t.rows).toHaveLength(2);
    expect(t.count).toBe(3);
    expect(t.total?.map((c) => c.raw)).toEqual([6, 40]);
  });

  test("each series can write its values its own way (a combo's second axis)", () => {
    const t = wideTable({ header: "Category", labels: ["Q1"], series: ["Spend", "Margin"], values: [[1200], [0.4]], text: (v, s) => (s === 0 ? `$${v}` : `${v * 100}%`) });
    expect(t.rows[0].cells.map((c) => c.text)).toEqual(["$1200", "40%"]);
  });
});

describe("longTable", () => {
  test("one series: label | value, the mark's own text, the total last", () => {
    const t = longTable(
      [
        { label: "Pending", value: 4, formatted: "4 jobs" },
        { label: "Running", value: null },
      ],
      { header: "Category", seriesHeader: "Series", valueHeader: "Value", text: String, total: { raw: 4, text: "4 jobs" } },
    );
    expect(t.columns).toEqual(["Category", "Value"]);
    expect(t.textColumns).toEqual([0]);
    expect(t.rows.map((r) => [r.head, ...r.cells.map((c) => c.text)])).toEqual([
      ["Pending", "4 jobs"],
      ["Running", "–"],
    ]);
    expect(tableCsvRows(t, "Total")).toEqual([["Category", "Value"], ["Pending", 4], ["Running", null], ["Total", 4]]);
  });

  test("marks with a series that don't make a grid (several points per group): label | series | value", () => {
    const t = longTable(
      [
        { label: "Run 1", series: "Lab A", value: 3 },
        { label: "Run 2", series: "Lab A", value: 5 },
      ],
      { header: "Point", seriesHeader: "Group", valueHeader: "Value", text: String },
    );
    expect(t.columns).toEqual(["Point", "Group", "Value"]);
    expect(t.textColumns).toEqual([0, 1]);
    expect(tableCsvRows(t, "Total")[1]).toEqual(["Run 1", "Lab A", 3]);
  });
});

describe("pivotEvents", () => {
  const bars = [
    { label: "Genomics", series: "2025", value: 120 },
    { label: "Genomics", series: "2026", value: 182 },
    { label: "Imaging", series: "2025", value: 80 },
    { label: "Imaging", series: "2026", value: 96 },
    { label: "Physics", series: "2026", value: 12 },
  ];

  test("a mark per label and series becomes a row per label and a column per series, gaps left empty", () => {
    const t = pivotEvents(bars, { header: "Category", text: String, total: true })!;
    expect(tableCsvRows(t, "Total")).toEqual([
      ["Category", "2025", "2026"],
      ["Genomics", 120, 182],
      ["Imaging", 80, 96],
      ["Physics", null, 12],
      ["Total", 200, 290],
    ]);
  });

  test("no grid – a single series, a mark without one, or two marks in one cell – leaves it to the long table", () => {
    expect(pivotEvents(bars.filter((b) => b.series === "2026"), { header: "Category", text: String })).toBeNull();
    expect(pivotEvents([...bars, { label: "Other", value: 1 }], { header: "Category", text: String })).toBeNull();
    expect(pivotEvents([...bars, { label: "Imaging", series: "2025", value: 1 }], { header: "Category", text: String })).toBeNull();
  });
});

describe("pointTable", () => {
  const dots = [
    { n: "Run 1", g: "A", x: 1, y: 3, s: 10 },
    { n: "Run 2", g: "B", x: 2, y: 5, s: 20 },
    { n: "Run 3", g: "B", x: 4, y: NaN, s: 5 },
  ];
  const read = (d: (typeof dots)[number]) => ({ name: d.n, group: d.g, x: d.x, y: d.y, size: d.s });
  const words = { header: "Point", xHeader: "Hours", yHeader: "Score", x: String, y: (v: number) => `${v} pts`, size: String };

  test("a scatter: point | x | y, plus group where there are groups", () => {
    expect(tableCsvRows(pointTable(dots, read, words), "Total")).toEqual([["Point", "Hours", "Score"], ["Run 1", 1, 3], ["Run 2", 2, 5], ["Run 3", 4, null]]);
    const grouped = pointTable(dots, read, { ...words, groupHeader: "Group" });
    expect(grouped.columns).toEqual(["Point", "Group", "Hours", "Score"]);
    expect(grouped.textColumns).toEqual([0, 1]);
    expect(grouped.rows[1].cells.map((c) => c.text)).toEqual(["B", "2", "5 pts"]);
  });

  test("a bubble chart adds size, totals it, and builds only the rows asked for", () => {
    const read1: string[] = [];
    const t = pointTable(dots, (d) => (read1.push(d.n), read(d)), { ...words, sizeHeader: "Size", total: { raw: 35, text: "35" }, limit: 2 });
    expect(t.columns).toEqual(["Point", "Hours", "Score", "Size"]);
    expect(t.rows).toHaveLength(2);
    expect(t.count).toBe(3);
    expect(read1).toEqual(["Run 1", "Run 2"]);
    expect(tableCsvRows(t, "Total").at(-1)).toEqual(["Total", "", "", 35]);
  });
});

