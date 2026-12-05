import { html, nothing, svg } from "lit";

/*
 * What <tc-context-window> draws outside its own module, to keep it under its size budget
 * (audit/shared-internals-adr.md): the number formats, its icons, and the line under the parts that adds up the last
 * compaction – what was kept, folded into a summary or dropped – with that line's CSS. Element-specific: the classes are
 * the element's own ("ui-cw__…").
 */

/** 18.4K, 1.2M, 900 */
export const tokens = (n: number) => {
  const v = Math.max(0, n);
  if (v >= 999_950) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
  return `${Math.round(v)}`;
};
/** For numbers that stand still: 200K instead of 200.0K */
export const plain = (n: number) => tokens(n).replace(/\.0(?=[KM]$)/, "");

/* ---------- Icons: Standard draws 12px icons with 1.4px strokes, Clean 16px ones with 1.1px strokes ---------- */

const stroked = (clean: boolean, d: string, width?: number) =>
  svg`<path d=${d} stroke="currentColor" stroke-width=${width ?? (clean ? 1.1 : 1.4)} stroke-linecap="round" stroke-linejoin="round"></path>`;
/** The chevron's turn, beside the icon that draws it (dead-css credits a class to the module that renders it) */
export const chevronCss = /* css */ `
.ui-cw__chevron { transition: transform var(--tc-duration-slow) var(--tc-ease-move); }
.ui-cw__open[data-open] .ui-cw__chevron { transform: rotate(180deg); }
`;

export const chevronIcon = (clean: boolean) =>
  clean
    ? html`<svg class="ui-cw__chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">${stroked(clean, "m5 6.75 3 3 3-3")}</svg>`
    : html`<svg class="ui-cw__chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroked(clean, "m3 4.5 3 3 3-3")}</svg>`;
export const closeIcon = (clean: boolean) =>
  clean
    ? html`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">${stroked(clean, "m5 5 6 6m0-6-6 6")}</svg>`
    : html`<svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">${stroked(clean, "m2.5 2.5 5 5m0-5-5 5")}</svg>`;
export const doneIcon = (clean: boolean) =>
  html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroked(clean, "m2.6 6.3 2.2 2.2 4.6-5", clean ? 1.3 : 1.6)}</svg>`;
export const compactIcon = (clean: boolean) =>
  html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroked(clean, "M6 1.5v3m0 0L4.6 3.1M6 4.5l1.4-1.4M6 10.5v-3m0 0L4.6 8.9M6 7.5l1.4 1.4M2 6h8")}</svg>`;
export const arrowIcon = (clean: boolean) =>
  clean
    ? html`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">${stroked(clean, "M3.5 8h9M9 4.5 12.5 8 9 11.5")}</svg>`
    : html`<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">${stroked(clean, "M2.5 6h7M6.5 3l3 3-3 3")}</svg>`;

/* ---------- The last compaction ---------- */

/** What one compaction did – the element's `ContextCompactionSummary` */
export type CompactionLine = {
  before: number;
  kept?: { tokens: number }[];
  summarized?: { tokens: number }[];
  summary?: number;
  dropped?: { tokens: number }[];
};

const sum = (list: { tokens: number }[] = []) => list.reduce((t, it) => t + Math.max(0, it.tokens), 0);

/** In words, for the line's name and the status region: "Last compaction: 186K to 54K tokens, 7 kept, …" */
export const compactionWords = (c: CompactionLine, after: number) => {
  const parts = [`Last compaction: ${plain(c.before)} to ${plain(after)} tokens`];
  if (c.kept?.length) parts.push(`${c.kept.length} kept (${plain(sum(c.kept))})`);
  if (c.summarized?.length) parts.push(`${c.summarized.length} summarized (${plain(sum(c.summarized))}${c.summary !== undefined ? ` into ${plain(c.summary)}` : ""})`);
  if (c.dropped?.length) parts.push(`${c.dropped.length} dropped (${plain(sum(c.dropped))})`);
  return parts.join(", ");
};

/** "186K → 54K · 7 kept 112K · 3 summarized 66K into 8.6K · 1 dropped 15.6K" – a fate with nothing in it is left out */
export const compactionLine = (c: CompactionLine | null | undefined, after: number) => {
  if (!c) return nothing;
  const fate = (name: "kept" | "summarized" | "dropped", list: { tokens: number }[] | undefined, tail = "") =>
    list?.length ? html`<span class="ui-cw__fate" data-fate=${name}><span class="ui-cw__fate-mark"></span>${list.length} ${name} · ${plain(sum(list))}${tail}</span>` : nothing;
  return html`<p class="ui-cw__fates" role="note" aria-label=${compactionWords(c, after)}>
    <span class="ui-cw__fates-total" aria-hidden="true"><b>${plain(c.before)} → ${plain(after)}</b></span>
    <span class="ui-cw__fates-list" aria-hidden="true">${fate("kept", c.kept)}${fate("summarized", c.summarized, c.summary !== undefined ? ` into ${plain(c.summary)}` : "")}${fate("dropped", c.dropped)}</span>
  </p>`;
};

export const compactionCss = /* css */ `
.ui-cw__fates { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-3); margin: var(--tc-space-2) 0 0; padding: var(--tc-space-2) 0 var(--tc-space-1); border-top: var(--tc-hairline) solid var(--tc-divider); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; animation: ui-cw-swap-in var(--tc-duration-slow) var(--tc-ease-standard) both; }
.ui-cw__fates-list { display: contents; }
.ui-cw__fate { display: inline-flex; align-items: center; gap: var(--tc-space-1); white-space: nowrap; }
.ui-cw__fate-mark { flex: none; width: 6px; height: 6px; border-radius: var(--tc-radius-full); background: var(--tc-text-muted); }
.ui-cw__fate[data-fate="kept"] .ui-cw__fate-mark { background: var(--tc-status-success-fg); }
.ui-cw__fate[data-fate="summarized"] .ui-cw__fate-mark { background: var(--tc-accent); }
.ui-cw__fate[data-fate="dropped"] .ui-cw__fate-mark { background: var(--tc-fill-default); box-shadow: inset 0 0 0 1px var(--tc-border-default); }
`;
