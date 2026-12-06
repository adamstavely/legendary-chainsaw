import type { AnswerSegment } from "../ai-answer";

/*
 * tc-ai-answer's text: the answer (plain text, or `segments`) parsed into paragraphs, list items, words and citation
 * chips, each word knowing the sentence it belongs to – and the helpers that show it word by word.
 */

export type Token = { i: number; seg: number; kind: "word"; text: string; bold?: boolean } | { i: number; seg: number; kind: "cite"; ids: number[]; space?: boolean };
export type Block = { kind: "p"; tokens: Token[] } | { kind: "ul"; items: Token[][] };
/** A sentence (or a `segments` entry): its words and the sources it cites, by index */
export type Seg = { text: string; cites: Set<number> };
type Source = { id?: string; title: string; href?: string };

/** Ends a sentence where the text gives no other sign: what `segments` turn into */
const SEG = "\u2063";
/** A source's key: its id, else its number */
export const keyOf = (s: { id?: string }, i: number) => s.id ?? String(i + 1);

/* ---------- Parsing: paragraphs, lists, **bold**, [1] citations and the sentences they belong to ---------- */

export function parse(text: string, sourceCount: number) {
  let i = 0;
  const segs: Seg[] = [];
  let cut = true;
  const open = () => {
    segs.push({ text: "", cites: new Set() });
    cut = false;
  };
  const line = (s: string) => {
    const tokens: Token[] = [];
    cut = true;
    for (const part of s.split(/(\*\*[^*]+\*\*|\[\d+(?:\s*,\s*\d+)*\]|\u2063)/)) {
      if (!part) continue;
      if (part === SEG) {
        cut = true;
        continue;
      }
      const cite = part.match(/^\[([\d,\s]+)\]$/);
      if (cite) {
        const ids = cite[1]
          .split(",")
          .map((n) => Number(n) - 1)
          .filter((n) => n >= 0 && n < sourceCount);
        if (!ids.length) continue;
        // A citation belongs to the sentence before it
        if (!tokens.length) open();
        const seg = segs.length - 1;
        for (const id of ids) segs[seg].cites.add(id);
        const last = tokens[tokens.length - 1];
        // [1][3] right after each other become one chip
        if (last?.kind === "cite") last.ids = [...new Set([...last.ids, ...ids])];
        else tokens.push({ i: i++, seg, kind: "cite", ids });
        cut = true;
        continue;
      }
      const bold = part.startsWith("**");
      for (const word of (bold ? part.slice(2, -2) : part).match(/\S+\s*|\s+/g) ?? []) {
        // Spaces before a word stick to the word in front, so only words count as steps
        const last = tokens[tokens.length - 1];
        if (!word.trim()) {
          if (last?.kind === "word") last.text += word;
          else if (last) last.space = true;
          continue;
        }
        // A new sentence starts after a citation or a full stop – punctuation right after a chip stays with it
        if (cut && !(last?.kind === "cite" && /^[^\p{L}\p{N}]+\s*$/u.test(word))) open();
        const seg = segs.length - 1;
        segs[seg].text += word;
        tokens.push({ i: i++, seg, kind: "word", text: word, bold });
        if (/[.!?…]["'”’)\]]*\s*$/.test(word)) cut = true;
      }
    }
    return tokens;
  };
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").filter((l) => l.replace(SEG, "").trim());
    if (!lines.length) continue;
    if (lines.every((l) => /^\s*[-*]\s/.test(l))) blocks.push({ kind: "ul", items: lines.map((l) => line(l.replace(/^\s*[-*]\s/, ""))) });
    else blocks.push({ kind: "p", tokens: line(lines.join(" ")) });
  }
  return { blocks, total: i, segs };
}

/** `segments` as answer text: each one's chips after it, then a sentence end */
export function segmentsText(segments: AnswerSegment[], sources: Source[]) {
  const number = new Map(sources.map((s, i) => [keyOf(s, i), i + 1]));
  let out = "";
  segments.forEach((seg, k) => {
    if (seg.paragraph && k) out = `${out.trimEnd()}\n\n`;
    const nums = (seg.cite ?? []).map((id) => number.get(id)).filter((n) => n !== undefined);
    const [, lead, body, trail] = seg.text.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? ["", "", seg.text, ""];
    out += `${lead}${body}${nums.length ? ` [${nums.join(",")}]` : ""}${SEG}${trail}`;
  });
  return out;
}

/** The answer as plain text with a numbered source list, for the clipboard */
export function plain(text: string, sources: Source[]) {
  const body = text
    .replaceAll(SEG, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s*\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, ids: string) => ` [${ids.replace(/\s/g, "")}]`)
    .trim();
  if (!sources.length) return body;
  return `${body}\n\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}${s.href ? ` – ${s.href}` : ""}`).join("\n")}`;
}


/** Where each paragraph and list item starts, in order */
export function blockStarts(blocks: Block[]) {
  const starts: number[] = [];
  for (const b of blocks) {
    if (b.kind === "p") {
      if (b.tokens[0]) starts.push(b.tokens[0].i);
    } else for (const item of b.items) if (item[0]) starts.push(item[0].i);
  }
  return starts.sort((a, b) => a - b);
}
/** One past the start of the last paragraph or item that has begun once `shown` words are out (0: none yet) */
export function edgeOf(starts: number[], shown: number) {
  let edge = 0;
  for (const s of starts) {
    if (s >= shown) break;
    edge = s + 1;
  }
  return edge;
}
/** Shows the first `shown` words (data-on) and puts the caret after the last of them (data-caret) */
export function paintWords(box: HTMLElement | null, shown: number) {
  box?.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => {
    const i = Number(el.dataset.i);
    if (i < shown !== el.hasAttribute("data-on")) el.toggleAttribute("data-on", i < shown);
    if ((i === shown - 1) !== el.hasAttribute("data-caret")) el.toggleAttribute("data-caret", i === shown - 1);
  });
}
export const firstIndex = (b: Block) => (b.kind === "p" ? b.tokens[0]?.i : b.items[0]?.[0]?.i) ?? Infinity;
