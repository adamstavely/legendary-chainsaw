/*
 * The Markdown <tc-markdown> renders, parsed into blocks and inline runs – no DOM, no HTML strings: the element turns
 * the tree into Lit templates, so text is always escaped and raw HTML shows as the characters it is.
 *
 * Blocks: ATX headings, paragraphs, fenced code (``` or ~~~), blockquotes, ordered / unordered / task lists (nested by
 * indent), GFM tables with alignment, horizontal rules. Inline: `code`, **strong** / __strong__, *em* / _em_,
 * ~~strike~~, [links](url "title"), ![images](src), <https://autolinks>, backslash escapes and hard breaks.
 *
 * Streaming: content grows a few characters a frame. `MarkdownStream` keeps every block but the last – once a new
 * block has started, the one before it can't change – and parses again only from where the last block began. A
 * marker that isn't closed yet (`**bol`, an open code span) stays plain text until its closer arrives, and a fence
 * that isn't closed yet is an open code block.
 */

export type MarkdownAlign = "left" | "center" | "right" | null;
export type MarkdownInline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "br" }
  | { t: "strong" | "em" | "del"; c: MarkdownInline[] }
  | { t: "link"; href: string; title?: string; c: MarkdownInline[] }
  | { t: "img"; src: string; alt: string; title?: string };
export type MarkdownListItem = { task: null | boolean; blocks: MarkdownBlock[] };
export type MarkdownBlock =
  | { t: "p"; c: MarkdownInline[] }
  | { t: "h"; level: number; c: MarkdownInline[] }
  | { t: "code"; lang: string; v: string; open: boolean }
  | { t: "quote"; blocks: MarkdownBlock[] }
  | { t: "list"; ordered: boolean; start: number; tight: boolean; items: MarkdownListItem[] }
  | { t: "table"; align: MarkdownAlign[]; head: MarkdownInline[][]; rows: MarkdownInline[][][] }
  | { t: "hr" };
/** A top-level block and the slice of the source it came from (its start offset, its text) */
export type MarkdownSourceBlock = { block: MarkdownBlock; start: number; src: string };

/* ---------- Blocks ---------- */

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^( *)([-*+]|\d{1,9}[.)])([ \t]+|$)/;
const TABLE_SEP = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;

const isBlank = (l: string) => !l.trim();
const indentOf = (l: string) => /^ */.exec(l.replace(/\t/g, "    "))![0].length;

/** Splits a table row into cells, honouring \| and pipes inside code spans */
function cells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const out: string[] = [];
  let cur = "";
  let tick = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "`") {
      tick = !tick;
      cur += ch;
    } else if (ch === "|" && !tick) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** True when this line starts some block other than a paragraph – it ends a paragraph */
function interrupts(line: string, next: string | undefined) {
  return FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line) || ITEM.test(line) || (line.includes("|") && next !== undefined && TABLE_SEP.test(next) && next.includes("-"));
}

/** Parses lines into blocks; `offsets[i]` is where line i starts in the source (for MarkdownStream) */
function blocksOf(lines: string[]): { block: MarkdownBlock; first: number }[] {
  const out: { block: MarkdownBlock; first: number }[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) {
      i++;
      continue;
    }
    const first = i;
    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1];
      const body: string[] = [];
      const pad = indentOf(line);
      i++;
      let open = true;
      while (i < lines.length) {
        const l = lines[i];
        if (new RegExp(`^ {0,3}${mark[0] === "`" ? "`" : "~"}{${mark.length},}\\s*$`).test(l)) {
          open = false;
          i++;
          break;
        }
        body.push(l.replace(new RegExp(`^ {0,${pad}}`), ""));
        i++;
      }
      out.push({ block: { t: "code", lang: fence[2] ?? "", v: body.join("\n"), open }, first });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      out.push({ block: { t: "h", level: heading[1].length, c: inline(heading[2] ?? "") }, first });
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push({ block: { t: "hr" }, first });
      i++;
      continue;
    }
    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && !isBlank(lines[i])) {
        // A line without ">" that doesn't start another block is a lazy continuation of the quote's paragraph
        if (!QUOTE.test(lines[i]) && interrupts(lines[i], lines[i + 1])) break;
        inner.push(lines[i].replace(QUOTE, ""));
        i++;
      }
      out.push({ block: { t: "quote", blocks: blocksOf(inner).map((b) => b.block) }, first });
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const [list, next] = listAt(lines, i);
      out.push({ block: list, first });
      i = next;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      const head = cells(line);
      const align = cells(lines[i + 1]).map((c): MarkdownAlign => (c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : null));
      i += 2;
      const rows: MarkdownInline[][][] = [];
      while (i < lines.length && !isBlank(lines[i]) && lines[i].includes("|")) {
        const r = cells(lines[i]);
        rows.push(head.map((_, k) => inline(r[k] ?? "")));
        i++;
      }
      out.push({ block: { t: "table", align: head.map((_, k) => align[k] ?? null), head: head.map((c) => inline(c)), rows }, first });
      continue;
    }
    // A paragraph: until a blank line or the start of another block
    const para: string[] = [line];
    i++;
    while (i < lines.length && !isBlank(lines[i]) && !interrupts(lines[i], lines[i + 1])) para.push(lines[i++]);
    out.push({ block: { t: "p", c: inline(para.map((l) => l.replace(/^ +/, "")).join("\n")) }, first });
  }
  return out;
}

/** A list starting at line `from`: items at its indent, each item's lines (dedented) parsed as blocks */
function listAt(lines: string[], from: number): [MarkdownBlock, number] {
  const m0 = ITEM.exec(lines[from])!;
  const base = m0[1].length;
  const ordered = /\d/.test(m0[2]);
  const kind = ordered ? m0[2].slice(-1) : m0[2];
  const items: { lines: string[]; pad: number }[] = [];
  let i = from;
  let tight = true;
  let blankBefore = false;
  while (i < lines.length) {
    const l = lines[i];
    if (isBlank(l)) {
      blankBefore = true;
      i++;
      continue;
    }
    const m = ITEM.exec(l);
    const ind = indentOf(l);
    if (m && m[1].length === base && (ordered ? /\d/.test(m[2]) && m[2].slice(-1) === kind : m[2] === kind)) {
      if (blankBefore && items.length) tight = false;
      blankBefore = false;
      const pad = m[0].length > m[1].length + m[2].length ? m[0].length : m[1].length + m[2].length + 1;
      items.push({ lines: [l.slice(Math.min(pad, l.length))], pad });
      i++;
      continue;
    }
    const cur = items[items.length - 1];
    if (ind >= Math.min(cur.pad, base + 2)) {
      // An indented line: part of the current item (a nested list, a second paragraph, code)
      if (blankBefore) {
        cur.lines.push("");
        if (!ITEM.test(l)) tight = false;
      }
      blankBefore = false;
      cur.lines.push(l.replace(new RegExp(`^ {0,${cur.pad}}`), ""));
      i++;
      continue;
    }
    // Lazy continuation of the item's paragraph
    if (!blankBefore && !interrupts(l, lines[i + 1]) && ind <= base) {
      cur.lines.push(l.trim());
      i++;
      continue;
    }
    break;
  }
  // Trailing blank lines belong to what comes next
  while (i > from && isBlank(lines[i - 1] ?? "x")) i--;
  const start = ordered ? Number(m0[2].slice(0, -1)) : 1;
  return [
    {
      t: "list",
      ordered,
      start,
      tight,
      items: items.map(({ lines: ls }) => {
        const task = /^\[([ xX])\][ \t]+/.exec(ls[0]);
        if (task) ls[0] = ls[0].slice(task[0].length);
        return { task: task ? task[1] !== " " : null, blocks: blocksOf(ls).map((b) => b.block) };
      }),
    },
    i,
  ];
}

/* ---------- Inline ---------- */

const ESCAPABLE = /[\\`*_{}[\]()#+\-.!|~<>"']/;

/** Finds the closing `]` of a link label from `i` (just after `[`), skipping nested brackets and code spans */
function labelEnd(s: string, i: number) {
  let depth = 0;
  for (; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\") i++;
    else if (ch === "`") {
      const close = s.indexOf("`", i + 1);
      if (close < 0) return -1;
      i = close;
    } else if (ch === "[") depth++;
    else if (ch === "]") {
      if (!depth) return i;
      depth--;
    }
  }
  return -1;
}

/** `(url "title")` from `i` (at the `(`): [end index past `)`, url, title] or null when it isn't closed */
function destination(s: string, i: number): [number, string, string | undefined] | null {
  const m = /^\(\s*(<[^>\n]*>|[^\s()]*(?:\([^\s()]*\)[^\s()]*)*)(?:\s+("[^"]*"|'[^']*'))?\s*\)/.exec(s.slice(i));
  if (!m) return null;
  const url = m[1].startsWith("<") ? m[1].slice(1, -1) : m[1];
  return [i + m[0].length, url, m[2]?.slice(1, -1)];
}

/** The index of the closing run of `mark` (an exact run) for an opener ending at `from`, or -1 */
function closer(s: string, from: number, mark: string) {
  for (let i = from; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "`") {
      const run = /^`+/.exec(s.slice(i))![0];
      const close = s.indexOf(run, i + run.length);
      if (close >= 0) i = close + run.length - 1;
      continue;
    }
    if (ch === mark[0]) {
      let run = 1;
      while (s[i + run] === ch) run++;
      // Only a run of exactly the opener's length closes it; a longer or shorter run is skipped whole
      if (run === mark.length) {
        const before = s[i - 1] ?? " ";
        const after = s[i + run] ?? " ";
        // A closer follows text (not space); "_" doesn't close inside a word
        if (!/\s/.test(before) && (ch !== "_" || !/[\p{L}\p{N}]/u.test(after))) return i;
      }
      i += run - 1;
    }
  }
  return -1;
}

/** Inline Markdown into runs. Anything not closed stays text */
export function inline(src: string): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  let text = "";
  const push = (node: MarkdownInline) => {
    if (text) out.push({ t: "text", v: text });
    text = "";
    out.push(node);
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const rest = src.slice(i);
    if (ch === "\\" && i + 1 < src.length) {
      if (src[i + 1] === "\n") {
        push({ t: "br" });
        i++;
        continue;
      }
      if (ESCAPABLE.test(src[i + 1])) {
        text += src[++i];
        continue;
      }
    }
    if (ch === "\n") {
      // Two spaces before a newline: a hard break
      if (/ {2,}$/.test(text)) {
        text = text.replace(/ +$/, "");
        push({ t: "br" });
      } else text = `${text.replace(/ +$/, "")}\n`;
      while (src[i + 1] === " ") i++;
      continue;
    }
    if (ch === "`") {
      const run = /^`+/.exec(rest)![0];
      const close = src.indexOf(run, i + run.length);
      // Exactly the same run closes it; a longer run of backticks doesn't
      let at = close;
      while (at >= 0 && (src[at + run.length] === "`" || src[at - 1] === "`")) at = src.indexOf(run, at + run.length + 1);
      if (at < 0) {
        text += run;
        i += run.length - 1;
        continue;
      }
      let v = src.slice(i + run.length, at).replace(/\n/g, " ");
      if (/^ .*[^ ].* $/.test(v)) v = v.slice(1, -1);
      push({ t: "code", v });
      i = at + run.length - 1;
      continue;
    }
    if (ch === "!" && src[i + 1] === "[") {
      const end = labelEnd(src, i + 2);
      const dest = end >= 0 && src[end + 1] === "(" ? destination(src, end + 1) : null;
      if (dest) {
        push({ t: "img", src: dest[1], alt: plainText(inline(src.slice(i + 2, end))), title: dest[2] });
        i = dest[0] - 1;
        continue;
      }
    }
    if (ch === "[") {
      const end = labelEnd(src, i + 1);
      const dest = end >= 0 && src[end + 1] === "(" ? destination(src, end + 1) : null;
      if (dest) {
        push({ t: "link", href: dest[1], title: dest[2], c: inline(src.slice(i + 1, end)) });
        i = dest[0] - 1;
        continue;
      }
    }
    if (ch === "<") {
      const auto = /^<((?:https?|mailto):[^\s<>]+)>/i.exec(rest);
      if (auto) {
        push({ t: "link", href: auto[1], c: [{ t: "text", v: auto[1].replace(/^mailto:/i, "") }] });
        i += auto[0].length - 1;
        continue;
      }
    }
    if (ch === "~" && src[i + 1] === "~" && src[i + 2] !== "~" && !/\s/.test(src[i + 2] ?? " ")) {
      const close = closer(src, i + 2, "~~");
      if (close > i + 2) {
        push({ t: "del", c: inline(src.slice(i + 2, close)) });
        i = close + 1;
        continue;
      }
    }
    if (ch === "*" || ch === "_") {
      // An opener is followed by text, and "_" doesn't open inside a word (snake_case stays as written)
      const run = /^[*_]+/.exec(rest)![0];
      const prev = src[i - 1] ?? " ";
      const inWord = ch === "_" && /[\p{L}\p{N}]/u.test(prev);
      if (!inWord && !/\s/.test(src[i + run.length] ?? " ")) {
        if (run.length === 3) {
          const close = closer(src, i + 3, run);
          if (close > i + 3) {
            push({ t: "em", c: [{ t: "strong", c: inline(src.slice(i + 3, close)) }] });
            i = close + 2;
            continue;
          }
        }
        if (run.length === 2) {
          const mark = ch + ch;
          const close = closer(src, i + 2, mark);
          if (close > i + 2) {
            push({ t: "strong", c: inline(src.slice(i + 2, close)) });
            i = close + 1;
            continue;
          }
        }
        const close = run.length === 1 ? closer(src, i + 1, ch) : -1;
        if (close > i + 1) {
          push({ t: "em", c: inline(src.slice(i + 1, close)) });
          i = close;
          continue;
        }
      }
      // Not a delimiter here: the whole run is text, so "**" never splits into two single markers
      text += run;
      i += run.length - 1;
      continue;
    }
    text += ch;
  }
  if (text) out.push({ t: "text", v: text });
  return out;
}

/** The runs as plain text: image alts, link labels */
export function plainText(runs: MarkdownInline[]): string {
  return runs
    .map((r) => (r.t === "text" || r.t === "code" ? r.v : r.t === "br" ? "\n" : r.t === "img" ? r.alt : plainText(r.c)))
    .join("");
}

/* ---------- The whole document, and streaming ---------- */

function lineStarts(src: string) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === "\n") starts.push(i + 1);
  return starts;
}

/** Parses the whole document into top-level blocks, each with the slice of source it came from */
export function parseMarkdown(src: string, base = 0): MarkdownSourceBlock[] {
  const text = src.replace(/\r\n?/g, "\n");
  const lines = text.split("\n");
  const starts = lineStarts(text);
  const found = blocksOf(lines);
  return found.map((b, k) => {
    const start = starts[b.first];
    const end = k + 1 < found.length ? starts[found[k + 1].first] : text.length;
    return { block: b.block, start: base + start, src: text.slice(start, end) };
  });
}

/**
 * Parses content that grows: when the new content extends the last one, every block but the last is kept as it was
 * (same objects, so the element's guard skips them) and only the text from the last block's start is parsed again.
 */
export class MarkdownStream {
  private src = "";
  private blocks: MarkdownSourceBlock[] = [];
  /** How many characters were parsed on the last update – for tests: an append parses only the tail */
  parsed = 0;

  update(src: string): MarkdownSourceBlock[] {
    if (src === this.src) return this.blocks;
    const last = this.blocks[this.blocks.length - 1];
    if (last && src.startsWith(this.src)) {
      // Everything before the last block is settled: a new block can't change the ones before it
      const keep = this.blocks.slice(0, -1);
      const tail = src.slice(last.start);
      this.blocks = [...keep, ...parseMarkdown(tail, last.start)];
      this.parsed = tail.length;
    } else {
      this.blocks = parseMarkdown(src);
      this.parsed = src.length;
    }
    this.src = src;
    return this.blocks;
  }
}
