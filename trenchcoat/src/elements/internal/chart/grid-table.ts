/*
 * A chart's numbers as a grid – rows by columns – for the cohort and horizon charts, whose marks are a matrix (cohorts by
 * period, times by series): the shared table lists one mark per row, which reads poorly for a grid and stops at 60. The
 * chart renders this after its card – the visible table in table view, the screen-reader table otherwise – and hides
 * the shared one with gridTableCss. Download as CSV gets the same rows from gridCsv.
 */
import { html, nothing } from "lit";
import type { CsvCell } from "../csv";

export type GridRow = {
  /** The row's heading */
  head: string;
  /** Each column's text; "" for a cell with nothing in it (written as a dash) */
  cells: string[];
  /** Each column's raw value, for CSV; null for none */
  raw: CsvCell[];
  /** A row set apart – an average – in bold */
  strong?: boolean;
};
export type Grid = {
  /** The table's name */
  caption: string;
  /** The heading over the row headings */
  corner: string;
  /** The columns' headings */
  columns: string[];
  rows: GridRow[];
};

/** The grid as a table; at most `max` rows, then how many more */
export function gridTable(g: Grid, visible: boolean, max = 400) {
  const shown = g.rows.length > max ? g.rows.slice(0, max) : g.rows;
  return html`<div class=${visible ? "tc-chart__scroll tc-chart__grid-table" : "tc-sr-only tc-chart__grid-table"}>
    <table class="tc-chart__table">
      <caption class="tc-sr-only">${g.caption}</caption>
      <thead><tr><th scope="col">${g.corner}</th>${g.columns.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
      <tbody>
        ${shown.map(
          (r) => html`<tr ?data-strong=${!!r.strong}>
            <th scope="row">${r.head}</th>
            ${r.cells.map((c) => html`<td ?data-none=${!c}>${c || "–"}</td>`)}
          </tr>`,
        )}
        ${g.rows.length > max ? html`<tr><td colspan=${g.columns.length + 1}>and ${g.rows.length - max} more</td></tr>` : nothing}
      </tbody>
    </table>
  </div>`;
}

/** The grid as CSV rows: the headings, then every row's raw values */
export function gridCsv(g: Grid): CsvCell[][] {
  return [[g.corner, ...g.columns], ...g.rows.map((r) => [r.head, ...r.raw])];
}

/** On the element with this `data-ui`: hides the shared one-mark-per-row tables, and sets the average row apart */
export const gridTableCss = (p: string) => /* css */ `
[data-ui="${p}"] .tc-chart__card > .tc-chart__scroll, [data-ui="${p}"] .tc-chart__body > .tc-sr-only:has(> .tc-chart__table) { display: none; }
[data-ui="${p}"] .tc-chart__grid-table tbody tr[data-strong] > * { font-weight: var(--tc-font-weight-semibold); color: var(--tc-text-primary); }
`;
