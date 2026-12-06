import { html, svg } from "lit";

/*
 * tc-answer-arena's parts: the answer text (paragraphs, "- " lists, **bold**) and the ranking that opens under the vote
 * with `rank` – every answer in order, best first, reordered with Alt + ↑ ↓ or the move buttons. The element owns the
 * vote; these draw it.
 */

/* ---------- Text: paragraphs, "- " lists and **bold** ---------- */

type ArenaBlock = { kind: "p"; text: string; open: boolean } | { kind: "ul"; items: string[]; open: boolean };
export function blocks(text: string): ArenaBlock[] {
  const out: ArenaBlock[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    // Runs of "- " lines become a list; the other lines of the chunk a paragraph
    for (const line of chunk.split("\n").filter((l) => l.trim())) {
      const item = line.match(/^\s*[-*]\s(.*)$/);
      const last = out[out.length - 1];
      if (item) {
        if (last?.kind === "ul" && last.open) last.items.push(item[1]);
        else out.push({ kind: "ul", items: [item[1]], open: true });
      } else if (last?.kind === "p" && last.open) last.text += ` ${line.trim()}`;
      else out.push({ kind: "p", text: line.trim(), open: true });
    }
    const last = out[out.length - 1];
    if (last) last.open = false;
  }
  return out;
}
export const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/).map((part) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? html`<strong>${part.slice(2, -2)}</strong>` : part));

/* ---------- The ranking ---------- */

/** "1st", "2nd", "3rd", "4th" … */
export const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/** What a key does in the ranking: move focus to an index, or move the focused answer by one (Alt + ↑ ↓) */
export function rankKey(e: KeyboardEvent, at: number, count: number): { focus: number } | { move: -1 | 1 } | null {
  const up = e.key === "ArrowUp" || e.key === "ArrowLeft";
  const down = e.key === "ArrowDown" || e.key === "ArrowRight";
  if (e.altKey && (up || down)) return { move: up ? -1 : 1 };
  if (up) return { focus: Math.max(0, at - 1) };
  if (down) return { focus: Math.min(count - 1, at + 1) };
  if (e.key === "Home") return { focus: 0 };
  if (e.key === "End") return { focus: count - 1 };
  return null;
}

export type RankRow = { side: string; letter: string; name: string };
export type RankListOptions = {
  uid: string;
  rows: RankRow[];
  /** The row Tab lands on */
  focus: number;
  onFocus: (i: number) => void;
  onMove: (i: number, by: -1 | 1) => void;
  onKey: (e: KeyboardEvent, i: number) => void;
};

/* arrow-up, arrow-down: Lucide (ISC, lucide.dev) */
const arrow = (up: boolean) =>
  html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${up ? svg`<path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path>` : svg`<path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path>`}</svg>`;

/** "Your ranking": an ordered list, best first – each answer a button (one Tab stop), with move-up and move-down beside it */
export function rankList(o: RankListOptions) {
  const n = o.rows.length;
  return html`<div class="ui-arena__rank">
    <p class="ui-arena__why" id=${`${o.uid}-rank`}>Your ranking</p>
    <ol class="ui-arena__rank-list" aria-labelledby=${`${o.uid}-rank`}>
      ${o.rows.map(
        (r, i) => html`<li class="ui-arena__rank-item" data-side=${r.side}>
          <span class="ui-arena__rank-n" aria-hidden="true">${i + 1}</span>
          <button
            type="button"
            class="ui-arena__rank-name"
            data-index=${i}
            tabindex=${i === o.focus ? 0 : -1}
            aria-describedby=${`${o.uid}-rank-keys`}
            @focus=${() => o.onFocus(i)}
            @keydown=${(e: KeyboardEvent) => o.onKey(e, i)}
          >
            <span class="ui-arena__rank-letter">${r.letter}</span>${r.name}<span class="ui-arena__sr">, ${ordinal(i + 1)} of ${n}</span>
          </button>
          <span class="ui-arena__rank-moves">
            <button type="button" class="ui-arena__rank-move" tabindex="-1" aria-label=${`Move ${r.letter} up`} aria-disabled=${i === 0 ? "true" : "false"} @click=${() => i > 0 && o.onMove(i, -1)}>${arrow(true)}</button>
            <button type="button" class="ui-arena__rank-move" tabindex="-1" aria-label=${`Move ${r.letter} down`} aria-disabled=${i === n - 1 ? "true" : "false"} @click=${() => i < n - 1 && o.onMove(i, 1)}>${arrow(false)}</button>
          </span>
        </li>`,
      )}
    </ol>
    <span class="ui-arena__sr" id=${`${o.uid}-rank-keys`}>Alt plus the up or down arrow moves this answer</span>
  </div>`;
}

/** The pager's tabs, the reasons and the ranking: tc-answer-arena's styles beside its own sheet – adopted once per document beside the element's own sheet */
export const arenaPartsCss = /* css */ `
/* ----- The pager's tabs ----- */
.ui-arena__tabs { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); }
:where([data-look="standard"], [data-look="standard"] *).ui-arena__tabs { padding: 0 var(--tc-space-1) var(--tc-tray-inset); }
:where([data-look="clean"], [data-look="clean"] *).ui-arena__tabs { padding: var(--tc-space-2) var(--tc-space-4); border-top: var(--tc-hairline) solid var(--tc-divider); border-bottom: var(--tc-hairline) solid var(--tc-divider); }
.ui-arena__tab {
  display: inline-flex;
  align-items: center;
  gap: var(--tc-space-1-5);
  min-width: var(--tc-control-h-md);
  max-width: 100%;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  justify-content: center;
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-arena__tab:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-arena__tab[aria-selected="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1px var(--tc-border-selected); color: var(--tc-accent-text); }
.ui-arena__tab-name { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: var(--tc-font-weight-regular); }

/* Reasons fold out under the vote */
.ui-arena__reasons { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows var(--tc-duration-slow) var(--tc-ease-move), opacity var(--tc-duration-base) var(--tc-ease-standard); }
.ui-arena__reasons[data-open="true"] { grid-template-rows: 1fr; opacity: 1; }
.ui-arena__reasons > div { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1-5); min-height: 0; overflow: hidden; }
:where([data-look="standard"], [data-look="standard"] *).ui-arena__reasons > div { padding: var(--tc-space-1) var(--tc-space-2) 0; }
:where([data-look="standard"], [data-look="standard"] *).ui-arena__reasons[data-open="true"] > div { padding-bottom: var(--tc-space-2-5); }
:where([data-look="clean"], [data-look="clean"] *).ui-arena__reasons > div { padding: var(--tc-space-1) var(--tc-space-4) 0; }
:where([data-look="clean"], [data-look="clean"] *).ui-arena__reasons[data-open="true"] > div { padding-bottom: var(--tc-space-3); }
.ui-arena__why { margin-right: var(--tc-space-1); }
.ui-arena__reason {
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  transition: color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), background-color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-arena__reason:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-arena__reason[aria-pressed="true"] { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1px var(--tc-border-selected); color: var(--tc-accent-text); }

@media (hover: none) and (pointer: coarse) {
  .ui-arena__tab { height: var(--tc-control-h-md); }
  .ui-arena__reason { height: var(--tc-control-h-md); }
}
.ui-arena__rank { display: grid; gap: var(--tc-space-1-5); animation: ui-arena-in var(--tc-duration-moderate) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-arena__rank { padding: var(--tc-space-1) var(--tc-space-2) var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-arena__rank { padding: var(--tc-space-1) var(--tc-space-4) var(--tc-space-3); }
.ui-arena__rank-list { display: grid; gap: var(--tc-space-1); margin: 0; padding: 0; list-style: none; }
.ui-arena__rank-item { display: flex; align-items: center; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); }
.ui-arena__rank-n { flex: none; width: var(--tc-space-4); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); font-variant-numeric: tabular-nums; text-align: right; color: var(--tc-text-muted); }
.ui-arena__rank-item:first-child .ui-arena__rank-n { color: var(--tc-accent-text); font-weight: var(--tc-font-weight-strong); }
.ui-arena__rank-name {
  display: inline-flex;
  flex: 1;
  align-items: center;
  gap: var(--tc-space-2);
  min-width: 0;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  background: var(--tc-action-secondary-bg);
  box-shadow: var(--tc-action-secondary-shadow);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  color: var(--tc-action-secondary-fg);
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-arena__rank-item:first-child .ui-arena__rank-name { background: var(--tc-fill-selected); box-shadow: inset 0 0 0 1px var(--tc-border-selected); color: var(--tc-accent-text); }
.ui-arena__rank-letter { flex: none; font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-arena__rank-item:first-child .ui-arena__rank-letter { color: inherit; }
.ui-arena__rank-moves { display: inline-flex; flex: none; gap: var(--tc-space-0-5); }
.ui-arena__rank-move { display: grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-text-secondary); }
.ui-arena__rank-move:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-arena__rank-move[aria-disabled="true"] { color: var(--tc-text-disabled); background: none; cursor: default; }
@media (forced-colors: active) { .ui-arena__rank-item:first-child .ui-arena__rank-name { border: 1px solid Highlight; } }
@media (prefers-reduced-motion: reduce) { .ui-arena__rank { animation: none; } }
`;
