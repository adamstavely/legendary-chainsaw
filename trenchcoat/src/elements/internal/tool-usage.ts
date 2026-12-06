import { html, svg } from "lit";
import { formatDate } from "./util";

/*
 * Pieces of <tc-tool-permissions> kept out of its module for the 30 KB budget (audit/shared-internals-adr.md): its
 * marks, and how much an agent has used a tool scope – a "Last call" and "Not used yet" per scope,
 * read beside the permission so a right nobody uses can be taken away. The CSS is keyed on the element's own prefix.
 */

/** How much an agent used one tool scope */
export type ToolUse = { calls: number; /** The latest call, epoch ms */ last?: number };

/** Lucide (ISC, lucide.dev) at a size */
export const lucide = (size: number, body: ReturnType<typeof svg>) =>
  html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
/* Allow, ask and deny – check, circle-help and ban */
export const levelIcon = {
  allow: () => lucide(14, svg`<path d="M20 6 9 17l-5-5"></path>`),
  ask: () => lucide(14, svg`<circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01"></path>`),
  deny: () => lucide(14, svg`<circle cx="12" cy="12" r="10"></circle><path d="m4.9 4.9 14.2 14.2"></path>`),
};
/* After Lucide: shield-check – the header's icon */
export const shieldIcon = svg`<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path>`;

/** A use in words: `short` under the cell ("6× · Nov 3", "Unused"), `long` for screen readers and the tooltip
 *  ("6 calls, last Nov 3, 2026", "never used") */
export function toolUseWords(use: ToolUse | undefined, locale: string | undefined) {
  const n = use && Number.isFinite(use.calls) ? Math.max(0, Math.round(use.calls)) : 0;
  if (!n) return { short: "Unused", long: "never used", unused: true };
  const day = formatDate(use!.last, locale, { month: "short", day: "numeric" }, "");
  const date = formatDate(use!.last, locale, { dateStyle: "medium" }, "");
  return { short: day ? `${n}× · ${day}` : `${n}×`, long: `${n} ${n === 1 ? "call" : "calls"}${date ? `, last ${date}` : ""}`, unused: false };
}

/** The quiet line under a cell; hidden from screen readers – the cell's own text carries `long` */
export const toolUseLine = (ui: string, words: ReturnType<typeof toolUseWords>) =>
  html`<span class=${`ui-${ui}__use`} ?data-unused=${words.unused} title=${words.long} aria-hidden="true">${words.short}</span>`;

export const toolUseCss = (ui: string) => /* css */ `
.ui-${ui}__use { display: block; margin-top: var(--tc-space-0-5); font-size: var(--tc-font-size-2xs); line-height: var(--tc-line-height-tight); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-${ui}__use[data-unused] { font-style: italic; }
`;
