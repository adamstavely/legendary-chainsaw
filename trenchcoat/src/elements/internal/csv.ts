/*
 * Exports for the charts' Download buttons: CSV from the table view's rows, and saving text as a file.
 *   · numbers stay raw (no grouping, units or rounding) so a spreadsheet reads them as numbers;
 *   · a text cell is quoted when it holds a comma, quote or line break;
 *   · a text cell starting with =, +, -, @, tab or carriage return gets a leading ' so a spreadsheet doesn't run it as
 *     a formula (CSV injection) – numbers are never changed.
 */

export type CsvCell = string | number | null | undefined;

const cell = (v: CsvCell) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Rows of cells as CSV text, lines ended with CRLF (RFC 4180) */
export function toCsv(rows: readonly (readonly CsvCell[])[]): string {
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** A file name from a heading: ("Samples processed", "csv") → "samples-processed.csv" */
export function exportFileName(name: string, ext: string, fallback = "chart") {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${slug || fallback}.${ext}`;
}

/** Saves text as a file through a temporary link. CSV gets a byte-order mark first, so Excel reads it as UTF-8 */
export function saveText(doc: Document, text: string, filename: string, type: "text/csv" | "image/svg+xml") {
  const parts = type === "text/csv" ? ["﻿", text] : [text];
  const url = URL.createObjectURL(new Blob(parts, { type: `${type};charset=utf-8` }));
  const a = doc.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
