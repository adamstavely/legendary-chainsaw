/*
 * The numbers behind a chart as one table – what the table view shows and Download as CSV saves, so the two always
 * have the same rows and columns. Pure: no DOM.
 *   · wide: one row per x (or category), one column per series – line, area, bar and combo charts with several series;
 *   · long: one row per mark – its label, its series when the marks have one (scatter groups, a treemap's parent),
 *     and its value – every other chart, and any chart with a single series (label | value).
 * Each cell carries its raw value, for the CSV, and its text as the chart writes it, for the table view.
 */
import type { CsvCell } from "../csv";
import type { ChartEventColumn } from "./types";

export type ChartTableCell = {
  /** The value as it goes into the CSV: a number stays raw (no grouping, units or rounding) */
  raw: CsvCell;
  /** The value as the table view shows it */
  text: string;
  /** No value here: the table view shows a dash, quietly */
  none?: boolean;
};

export type ChartTable = {
  /** Column headings: the row headings' column first, then one per cell */
  columns: string[];
  /** Columns (counted from 0, the row headings' column) that hold words rather than numbers, aligned like the row headings */
  textColumns: number[];
  /** Each row: its heading (the x value, category or label) and its cells – the first `limit` when one was given */
  rows: { head: string; cells: ChartTableCell[] }[];
  /** How many rows there are in all, `rows` or not */
  count: number;
  /** The Total row's cells, under the same columns; null when no total shows */
  total: ChartTableCell[] | null;
};

const DASH = "–";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const cellOf = (v: number | null | undefined, text: (v: number) => string): ChartTableCell =>
  isNum(v) ? { raw: v, text: text(v) } : { raw: null, text: DASH, none: true };

/** A mark as the long table reads it */
export type TableEvent = { label: string; series?: string; value: number | null; formatted?: string; columns?: readonly ChartEventColumn[] };

/**
 * One row per x, one column per series: `values[s][k]` is series s at row k (NaN or null where it has none).
 * With `total`, the Total row holds each series' sum.
 */
export function wideTable(opts: {
  header: string;
  labels: readonly string[];
  series: readonly string[];
  values: readonly (readonly (number | null)[])[];
  /** How series s writes a value */
  text: (v: number, s: number) => string;
  total?: boolean;
  /** Build only this many rows (the table view shows the first few); the CSV takes them all */
  limit?: number;
}): ChartTable {
  const { header, labels, series, values, text } = opts;
  const rows = labels.slice(0, opts.limit ?? labels.length).map((head, k) => ({ head, cells: series.map((_, s) => cellOf(values[s]?.[k], (v) => text(v, s))) }));
  const total = opts.total
    ? series.map((_, s) => {
        const vs = (values[s] ?? []).filter(isNum);
        return cellOf(vs.length ? vs.reduce((a, b) => a + b, 0) : null, (v) => text(v, s));
      })
    : null;
  return { columns: [header, ...series], textColumns: [0], rows, count: labels.length, total };
}

/**
 * One row per mark: label, series (when any mark has one) and value. The value's text is the mark's own
 * `formatted` where it has one, else `text`. `total` is the Total row's value, raw and as shown.
 */
export function longTable(
  events: readonly TableEvent[],
  opts: { header: string; seriesHeader: string; valueHeader: string; text: (v: number) => string; total?: { raw: number | null; text: string } | null; limit?: number },
): ChartTable {
  const series = events.some((e) => e.series);
  const shape = events.find((e) => e.columns?.length)?.columns;
  if (shape) return columnsTable(events, shape, series, opts);
  const rows = events.slice(0, opts.limit ?? events.length).map((e) => ({
    head: e.label,
    cells: [
      ...(series ? [{ raw: e.series ?? "", text: e.series ?? "" }] : []),
      isNum(e.value) ? { raw: e.value, text: e.formatted ?? opts.text(e.value) } : { raw: null, text: e.formatted ?? DASH, none: true },
    ],
  }));
  const total = opts.total ? [...(series ? [{ raw: "", text: "" }] : []), { raw: opts.total.raw, text: opts.total.text }] : null;
  return { columns: [opts.header, ...(series ? [opts.seriesHeader] : []), opts.valueHeader], textColumns: series ? [0, 1] : [0], rows, count: events.length, total };
}

/** The long table with each item's `columns` – a column per value it carries, named after the first item's */
function columnsTable(
  events: readonly TableEvent[],
  shape: readonly ChartEventColumn[],
  series: boolean,
  opts: { header: string; seriesHeader: string; text: (v: number) => string; total?: { raw: number | null; text: string } | null; limit?: number },
): ChartTable {
  const names = shape.map((c) => c.name);
  const words = shape.map((c) => typeof c.value === "string");
  const cell = (c: ChartEventColumn | undefined): ChartTableCell =>
    c === undefined || c.value === null ? { raw: null, text: c?.text ?? DASH, none: true } : typeof c.value === "string" ? { raw: c.value, text: c.text ?? c.value } : isNum(c.value) ? { raw: c.value, text: c.text ?? opts.text(c.value) } : { raw: null, text: DASH, none: true };
  const rows = events.slice(0, opts.limit ?? events.length).map((e) => ({
    head: e.label,
    cells: [...(series ? [{ raw: e.series ?? "", text: e.series ?? "" }] : []), ...names.map((n) => cell(e.columns?.find((c) => c.name === n)))],
  }));
  let at = shape.findIndex((c) => c.total);
  if (at < 0) at = words.indexOf(false);
  const blank = { raw: "", text: "" };
  const total = opts.total && at >= 0 ? [...(series ? [blank] : []), ...names.map((_, i) => (i === at ? { raw: opts.total!.raw, text: opts.total!.text } : blank))] : null;
  const off = series ? 2 : 1;
  const textColumns = [0, ...(series ? [1] : []), ...words.flatMap((w, i) => (w ? [i + off] : []))];
  return { columns: [opts.header, ...(series ? [opts.seriesHeader] : []), ...names], textColumns, rows, count: events.length, total };
}

/**
 * The wide table from marks that each sit at a label in a series (a grouped or stacked bar, a marimekko column's
 * part) – labels and series in the order they first appear. Null when the marks don't make a grid: fewer than two
 * series, or a label with two marks in one series.
 */
export function pivotEvents(events: readonly TableEvent[], opts: { header: string; text: (v: number) => string; total?: boolean; limit?: number }): ChartTable | null {
  const labels = new Map<string, number>();
  const series = new Map<string, number>();
  const cells: { k: number; s: number; v: number | null }[] = [];
  const seen = new Set<string>();
  for (const e of events) {
    if (e.series === undefined) return null;
    const key = `${e.label}\u0000${e.series}`;
    if (seen.has(key)) return null;
    seen.add(key);
    if (!labels.has(e.label)) labels.set(e.label, labels.size);
    if (!series.has(e.series)) series.set(e.series, series.size);
    cells.push({ k: labels.get(e.label)!, s: series.get(e.series)!, v: e.value });
  }
  if (series.size < 2) return null;
  const values = [...series.keys()].map(() => new Array<number | null>(labels.size).fill(null));
  for (const c of cells) values[c.s][c.k] = c.v;
  return wideTable({ header: opts.header, labels: [...labels.keys()], series: [...series.keys()], values, text: (v) => opts.text(v), total: opts.total, limit: opts.limit });
}

/** A point of a scatter or bubble chart as its table reads it */
export type TablePoint = { name: string; group?: string; x: number; y: number; size?: number };

/**
 * A row per item of a scatter or bubble chart, read through `point`: its name, its group where `groupHeader` is
 * given, x, y, and its size where `sizeHeader` is. `total` goes under the last column – the sizes, or y. Only the
 * rows built (`limit`) are read, so a chart of thousands of points stays cheap to render.
 */
export function pointTable<D>(
  items: readonly D[],
  point: (d: D) => TablePoint,
  opts: { header: string; groupHeader?: string; xHeader: string; yHeader: string; sizeHeader?: string; x: (v: number) => string; y: (v: number) => string; size: (v: number) => string; total?: { raw: number | null; text: string } | null; limit?: number },
): ChartTable {
  const groups = opts.groupHeader !== undefined;
  const sized = opts.sizeHeader !== undefined;
  const blank = { raw: "", text: "" };
  const rows = items.slice(0, opts.limit ?? items.length).map((d) => {
    const p = point(d);
    return { head: p.name, cells: [...(groups ? [{ raw: p.group ?? "", text: p.group ?? "" }] : []), cellOf(p.x, opts.x), cellOf(p.y, opts.y), ...(sized ? [cellOf(p.size, opts.size)] : [])] };
  });
  const columns = [opts.header, ...(groups ? [opts.groupHeader!] : []), opts.xHeader, opts.yHeader, ...(sized ? [opts.sizeHeader!] : [])];
  const total = opts.total ? [...columns.slice(2).map(() => blank), { raw: opts.total.raw, text: opts.total.text }] : null;
  return { columns, textColumns: groups ? [0, 1] : [0], rows, count: items.length, total };
}

/**
 * A Note column after the others – each row's annotations, by its heading – when any row has one. The Total row's
 * note is empty. Changes `table` in place
 */
export function addNotes(table: ChartTable, notes: ReadonlyMap<string, readonly string[]>, name = "Note"): ChartTable {
  const of = (head: string) => notes.get(head)?.join(", ") ?? "";
  if (![...notes.values()].some((n) => n.length)) return table;
  table.columns = [...table.columns, name];
  table.textColumns = [...table.textColumns, table.columns.length - 1];
  for (const r of table.rows) r.cells = [...r.cells, { raw: of(r.head), text: of(r.head) }];
  if (table.total) table.total = [...table.total, { raw: "", text: "" }];
  return table;
}

/** The table as CSV rows: headings, every row, the Total row last (named `totalLabel`), values raw */
export function tableCsvRows(table: ChartTable, totalLabel: string): CsvCell[][] {
  const rows: CsvCell[][] = [table.columns, ...table.rows.map((r) => [r.head, ...r.cells.map((c) => c.raw)])];
  if (table.total) rows.push([totalLabel, ...table.total.map((c) => c.raw)]);
  return rows;
}
