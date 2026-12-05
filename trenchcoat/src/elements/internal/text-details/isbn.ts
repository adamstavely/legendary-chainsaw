import { html, nothing, svg } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { safeMediaUrl } from "../safe-media";
import { copyButton, glyph, pending, type CardCtx, type CardOut } from "./shared";

/*
 * tc-text-details' isbn kind – ISBN-10 and ISBN-13 numbers found and validated (with or without hyphens or spaces,
 * after "ISBN", "ISBN-10" or "ISBN-13" or on their own; numbers whose check digit is wrong – phone numbers, order ids –
 * stay plain text), and the book card: cover, title, authors, publisher, year and pages, and the ISBN in both forms
 * with Copy (979 numbers have no ISBN-10).
 */

/** What parseIsbn() finds: the ISBN in both forms (no ISBN-10 for 979 numbers). Invalid input gives `isbn13: ""` */
export type IsbnParts = { isbn10?: string; isbn13: string; valid: boolean };
/** A valid ISBN found in text: where it is (UTF-16 offsets, `end` exclusive), as written, and in both forms */
export type IsbnMatch = { start: number; end: number; text: string; isbn13: string; isbn10?: string };
/** A book's details, as the app supplies them */
export type IsbnBook = {
  title: string;
  /** A subtitle, shown after the title */
  subtitle?: string;
  authors?: string[];
  publisher?: string;
  /** The publication year */
  year?: number | string;
  /** Number of pages */
  pages?: number;
  /** The cover image's URL (a data: URL works) */
  cover?: string;
};

/* ---------- ISBN maths ---------- */

const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";
const isWord = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}_]/u.test(c);

/** The ISBN-10 check character for nine digits: weights 10 to 2, mod 11; 10 is written X */
function check10(d9: string) {
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += (10 - i) * Number(d9[i]);
  const c = (11 - (sum % 11)) % 11;
  return c === 10 ? "X" : String(c);
}
/** The ISBN-13 (EAN-13) check digit for twelve digits: weights 1 and 3, mod 10 */
function check13(d12: string) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 ? 3 : 1);
  return String((10 - (sum % 10)) % 10);
}
const valid10 = (c: string) => /^\d{9}[\dX]$/.test(c) && check10(c) === c[9];
// Only the book prefixes (978, 979): other EAN-13s with a valid check digit aren't ISBNs
const valid13 = (c: string) => /^97[89]\d{10}$/.test(c) && check13(c) === c[12];

/**
 * Reads an ISBN-10 or ISBN-13, written with or without hyphens or spaces and optionally after "ISBN", "ISBN-10" or
 * "ISBN-13", and gives it in both forms. A 979 ISBN-13 has no ISBN-10. Invalid input gives `{ isbn13: "", valid: false }`.
 */
export function parseIsbn(input: string): IsbnParts {
  const c = String(input ?? "")
    .trim()
    .replace(/^ISBN(?:-1[03])?\s*:?\s*/i, "")
    .replace(/[\s­‐‑-]/g, "")
    .toUpperCase();
  if (c.length === 10 && valid10(c)) {
    const d12 = `978${c.slice(0, 9)}`;
    return { isbn10: c, isbn13: d12 + check13(d12), valid: true };
  }
  if (c.length === 13 && valid13(c)) {
    if (!c.startsWith("978")) return { isbn13: c, valid: true };
    const d9 = c.slice(3, 12);
    return { isbn10: d9 + check10(d9), isbn13: c, valid: true };
  }
  return { isbn13: "", valid: false };
}

/** Whether `input` is a valid ISBN-10 or ISBN-13 (check digit included) */
export function isValidIsbn(input: string) {
  return parseIsbn(input).valid;
}

/** May a number start at `i`? Not inside a word or a longer number ("A12…", "4-0306…", "1.0306…") – but right after "ISBN" is fine */
function startsHere(text: string, i: number) {
  const prev = text[i - 1];
  if (prev === undefined) return true;
  if (isWord(prev)) return /ISBN:?$/i.test(text.slice(Math.max(0, i - 5), i));
  if (prev === "-" || prev === "." || prev === "," || prev === "/") return !isWord(text[i - 2]);
  return true;
}

/** The longest valid ISBN that starts at `i`, ending where a group of digits ends */
function matchAt(text: string, i: number): IsbnMatch | null {
  type Group = { start: number; end: number };
  const groups: Group[] = [];
  const seps: string[] = [];
  const ends: { end: number; groups: number; digits: string }[] = [];
  let digits = "";
  let j = i;
  for (;;) {
    const start = j;
    while (isDigit(text[j]) && digits.length < 14) digits += text[j++];
    // X is only ever an ISBN-10's tenth character
    let closed = false;
    if ((text[j] === "X" || text[j] === "x") && digits.length === 9) {
      digits += "X";
      j++;
      closed = true;
    }
    groups.push({ start, end: j });
    if (digits.length === 10 || digits.length === 13) ends.push({ end: j, groups: groups.length, digits });
    const sep = text[j];
    const next = text[j + 1];
    if (closed || digits.length >= 13 || (sep !== "-" && sep !== " ") || !(isDigit(next) || ((next === "X" || next === "x") && digits.length === 9))) break;
    seps.push(sep);
    j++;
  }
  for (const e of ends.reverse()) {
    const after = text[e.end];
    // The number must end here: not run into a word, or on into more digits after a hyphen or a point
    if (isWord(after) || ((after === "-" || after === ".") && isDigit(text[e.end + 1]))) continue;
    const used = seps.slice(0, e.groups - 1);
    const g = groups.slice(0, e.groups);
    const same = used.every((s) => s === used[0]);
    const len = (k: number) => g[k].end - g[k].start;
    const last = len(g.length - 1);
    // Compact, or hyphenated as published: ISBN-10 in four groups, ISBN-13 in five (or 978 / 979 then the rest)
    const shaped =
      used.length === 0 ||
      (same && e.digits.length === 10 && used.length === 3 && last === 1) ||
      (same && e.digits.length === 13 && used.length === 4 && len(0) === 3 && last === 1) ||
      (e.digits.length === 13 && used.length === 1 && len(0) === 3);
    if (!shaped) continue;
    const ok = e.digits.length === 10 ? valid10(e.digits) : valid13(e.digits);
    if (!ok) continue;
    const parts = parseIsbn(e.digits);
    const m: IsbnMatch = { start: i, end: e.end, text: text.slice(i, e.end), isbn13: parts.isbn13 };
    if (parts.isbn10) m.isbn10 = parts.isbn10;
    return m;
  }
  return null;
}

/**
 * Every valid ISBN in `text`, in order: compact or hyphenated (or spaced) as published, with or without an "ISBN"
 * label (the range covers the number only). Numbers that fail the check digit, 13-digit numbers without the 978 / 979
 * prefix, and numbers inside longer runs of digits aren't returned.
 */
export function findIsbns(text: string): IsbnMatch[] {
  const out: IsbnMatch[] = [];
  const s = String(text ?? "");
  let i = 0;
  while (i < s.length) {
    if (isDigit(s[i]) && startsHere(s, i)) {
      const m = matchAt(s, i);
      if (m) {
        out.push(m);
        i = m.end;
        continue;
      }
      // Skip the rest of this run of digits: a number can't start inside it
      while (isDigit(s[i + 1])) i++;
    }
    i++;
  }
  return out;
}

/* ---------- The card ---------- */

/* Lucide, ISC – lucide.dev */
const bookIcon = svg`<path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path>`;

/** A book worth showing: one with a title */
export const isIsbnBook = (b: unknown): b is IsbnBook => !!b && typeof b === "object" && typeof (b as IsbnBook).title === "string" && (b as IsbnBook).title.trim() !== "";

/** What the status line says once the book is in */
export const isbnSaid = (b: IsbnBook) => `${b.title}${b.authors?.length ? `, by ${b.authors.join(", ")}` : ""}`;

/** The book card: cover, title, authors, publisher, year, pages, and both forms of the number with Copy */
export function isbnCard(m: IsbnMatch, c: CardCtx): CardOut {
  const { p } = c;
  const book = c.info as IsbnBook | null;
  const titleId = `${c.uid}-title`;
  const cover =
    c.entry.status === "loading"
      ? html`<div class=${`ui-${p}__cover`} data-loading aria-hidden="true"></div>`
      : html`<div class=${`ui-${p}__cover`} ?data-empty=${!book?.cover}>
          ${book?.cover ? html`<img class=${`ui-${p}__img`} src=${ifDefined(safeMediaUrl(book.cover))} alt="" loading="lazy" decoding="async" @error=${(e: Event) => ((e.target as HTMLElement).hidden = true)} />` : nothing}${glyph(p, bookIcon, "cover-icon")}
        </div>`;
  const meta = book ? [book.publisher, book.year !== undefined && book.year !== "" ? String(book.year) : "", typeof book.pages === "number" && book.pages > 0 ? `${book.pages.toLocaleString()} pages` : ""].filter(Boolean) : [];
  const info =
    pending(c, "Looking up this ISBN…", ["title", "short", "text"]) ??
    html`<p class=${`ui-${p}__title`} id=${titleId}>${book!.title}${book!.subtitle ? html`<span class=${`ui-${p}__subtitle`}>: ${book!.subtitle}</span>` : nothing}</p>
      ${book!.authors?.length ? html`<p class=${`ui-${p}__where`}>${book!.authors.join(", ")}</p>` : nothing}
      ${meta.length ? html`<p class=${`ui-${p}__meta`}>${meta.map((x, k) => html`${k ? html`<span aria-hidden="true"> · </span><span class="tc-sr-only">, </span>` : nothing}${x}`)}</p>` : nothing}`;
  const form = (f: "isbn13" | "isbn10", name: string, value: string) =>
    html`<div class=${`ui-${p}__form`} data-form=${f}>
      <dt>${name}</dt>
      <dd>${value ? html`<code class=${`ui-${p}__num`}>${value}</code>${copyButton(c, value, f, name)}` : html`<span class=${`ui-${p}__meta`}>None – a 979 ISBN has no ISBN-10</span>`}</dd>
    </div>`;
  const body = html`<div class=${`ui-${p}__book`}>${cover}<div class=${`ui-${p}__info`}>${info}</div></div>
    <dl class=${`ui-${p}__forms`}>${form("isbn13", "ISBN-13", m.isbn13)} ${form("isbn10", "ISBN-10", m.isbn10 ?? "")}</dl>`;
  return book ? { body, labelledby: titleId } : { body, label: `Book details for ISBN ${m.isbn13}` };
}

/** The book card's own parts (the forms and info come from the coordinate card's CSS) */
export const isbnCss = (p: string) => /* css */ `
.ui-${p}__book { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: var(--tc-space-3); align-items: start; }
.ui-${p}__cover { position: relative; display: grid; place-items: center; width: 64px; aspect-ratio: 2 / 3; overflow: hidden; border-radius: var(--tc-radius-xs); background: var(--tc-fill-subtle); color: var(--tc-icon-muted); }
:where([data-look="standard"], [data-look="standard"] *) .ui-${p}__cover:not([data-loading]) { box-shadow: var(--tc-shadow-raised); }
:where([data-look="clean"], [data-look="clean"] *) .ui-${p}__cover { box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-${p}__cover[data-loading] { background: var(--tc-fill-default); animation: ui-${p}-pulse var(--tc-duration-shimmer) var(--tc-ease-standard) infinite; }
/* No book to show: a smaller placeholder */
.ui-${p}__pop:is([data-status="empty"], [data-status="error"]) .ui-${p}__book { grid-template-columns: 40px minmax(0, 1fr); }
.ui-${p}__pop:is([data-status="empty"], [data-status="error"]) .ui-${p}__cover { width: 40px; }
.ui-${p}__pop:is([data-status="empty"], [data-status="error"]) .ui-${p}__cover-icon { width: 18px; height: 18px; }
.ui-${p}__cover-icon { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.5; }
.ui-${p}__subtitle { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-secondary); }
.ui-${p}__book .ui-${p}__title { font-size: var(--tc-font-size-lg); line-height: var(--tc-line-height-snug); }
.ui-${p}__pop[data-family="isbn"] .ui-${p}__num { font-size: var(--tc-font-size-md); }
@media (forced-colors: active) {
  .ui-${p}__cover { border: 1px solid CanvasText; }
}
`;
