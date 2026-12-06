import { html, nothing, svg, type TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { FanoutFinding, FanoutSeverity, FanoutTask } from "../fan-out-grid";
import { duration as took } from "./format";

/*
 * Fan-out Grid's report: what it says about a job beyond the grid, kept here so the element stays inside its size budget.
 *   · the outcome – once the job has ended with tasks that didn't finish: "34 of 40 finished · 6 didn't", then the
 *     failed and skipped tasks grouped by reason, biggest group first, each failed one with its own Retry
 *   · the findings – what the workers found while they ran, newest first, with severity in words and a mark; one tab stop
 *     (↑ ↓ Home End move, Enter or Space opens, Escape closes)
 *   · placing the details window over its cell
 * The markup and its CSS are the element's own ("fog"); the element owns the state and passes it in.
 */

export const SEVERITIES: FanoutSeverity[] = ["critical", "high", "medium", "low", "info"];
const SEVERITY: Record<FanoutSeverity, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low", info: "Info" };

/* The severity's shape, so colour is never the only cue – info, circle, alert-triangle, octagon-alert: Lucide (ISC, lucide.dev) */
const MARKS: Record<FanoutSeverity, TemplateResult<2>> = {
  info: svg`<circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4M12 8h.01"></path>`,
  low: svg`<circle cx="12" cy="12" r="9"></circle>`,
  medium: svg`<path d="M12 3 21 12 12 21 3 12Z"></path>`,
  high: svg`<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"></path><path d="M12 9v4M12 17h.01"></path>`,
  critical: svg`<path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9Z"></path><path d="M12 8v4M12 16h.01"></path>`,
};
const mark = (s: FanoutSeverity) => html`<svg class="ui-fog__mark" viewBox="0 0 24 24" aria-hidden="true">${MARKS[s]}</svg>`;
/* chevron-right: Lucide (ISC, lucide.dev) */
const chevron = html`<svg class="ui-fog__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg>`;

/* ---------- The details window over its cell ---------- */

/** Puts the window above its cell – below it when there's no room above – inside the panel; returns how to do it again */
export function placeTip(panel: HTMLElement, tip: HTMLElement, cell: HTMLElement) {
  const place = () => {
    const p = panel.getBoundingClientRect();
    const scale = panel.offsetWidth ? p.width / panel.offsetWidth : 1;
    const c = cell.getBoundingClientRect();
    const cx = (c.left + c.width / 2 - p.left) / scale;
    const top = (c.top - p.top) / scale;
    const bottom = (c.bottom - p.top) / scale;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const below = top - h - 10 < 4;
    const x = Math.max(8, Math.min(cx - w / 2, panel.offsetWidth - w - 8));
    tip.style.left = `${x}px`;
    tip.style.top = `${below ? bottom + 10 : top - h - 10}px`;
    tip.style.setProperty("--x", `${cx - x}px`);
    tip.dataset.side = below ? "below" : "above";
  };
  place();
  return place;
}

/* ---------- The outcome: what didn't finish, grouped by reason ---------- */

/** The tasks that didn't finish, grouped by `reason` (else `error`), biggest group first */
export function reasonGroups(tasks: FanoutTask[]) {
  const map = new Map<string, FanoutTask[]>();
  for (const t of tasks) {
    if (t.status !== "failed" && t.status !== "skipped") continue;
    const key = t.reason ?? t.error ?? "";
    map.set(key, [...(map.get(key) ?? []), t]);
  }
  return [...map].map(([key, items]) => ({ key, items })).sort((a, b) => b.items.length - a.items.length);
}

export type OutcomeOptions = {
  uid: string;
  tasks: FanoutTask[];
  done: number;
  /** The groups whose items are hidden */
  collapsed: string[];
  toggle: (key: string) => void;
  /** Ids whose retry is running */
  busy: string[];
  /** Unset: no Retry on each failed task */
  retry?: (ids: string[]) => void;
};

/** "34 of 40 finished · 6 didn't", then a disclosure per reason with its tasks */
export function outcome(o: OutcomeOptions) {
  const groups = reasonGroups(o.tasks);
  if (!groups.length) return nothing;
  const didnt = groups.reduce((n, g) => n + g.items.length, 0);
  const head = `${o.uid}-out`;
  return html`<section class="ui-fog__outcome" aria-labelledby=${head}>
    <h4 class="ui-fog__headline" id=${head}>${o.done} of ${o.tasks.length} finished · ${didnt} didn't</h4>
    <ul class="ui-fog__groups">
      ${groups.map((g, gi) => {
        const open = !o.collapsed.includes(g.key);
        const panel = `${o.uid}-g${gi}`;
        return html`<li class="ui-fog__group">
          <button type="button" class="ui-fog__group-toggle" aria-expanded=${open ? "true" : "false"} aria-controls=${open ? panel : nothing} @click=${() => o.toggle(g.key)}>
            ${chevron}<span class="ui-fog__reason">${g.key || "No reason given"} (${g.items.length})</span>
          </button>
          ${open
            ? html`<ul class="ui-fog__items" id=${panel}>
                ${g.items.map((t) => {
                  const busy = o.busy.includes(t.id);
                  const detail = t.reason && t.error && t.error !== t.reason ? t.error : undefined;
                  return html`<li class="ui-fog__item" data-status=${t.status}>
                    <span class="ui-fog__swatch" data-status=${t.status} aria-hidden="true"></span>
                    <span class="ui-fog__what">
                      <span class="ui-fog__item-label">${t.label}</span>
                      <span class="ui-fog__item-status">${busy ? "Retrying…" : t.status === "failed" ? "Failed" : "Skipped"}${detail ? ` · ${detail}` : nothing}</span>
                    </span>
                    ${o.retry && t.status === "failed"
                      ? html`<button type="button" class="tc-btn-sm ui-fog__item-retry" ?disabled=${busy} @click=${() => o.retry!([t.id])}>Retry<span class="ui-fog__sr"> ${t.label}</span></button>`
                      : nothing}
                  </li>`;
                })}
              </ul>`
            : nothing}
        </li>`;
      })}
    </ul>
  </section>`;
}

/* ---------- The findings ---------- */

/** Newest first; those without `at` keep their order after them */
export const newestFirst = (findings: FanoutFinding[]) => [...findings].sort((a, b) => (b.at ?? -Infinity) - (a.at ?? -Infinity));

/** What to announce when findings arrive: one by its title, several as a count */
export function newFindings(fresh: FanoutFinding[]) {
  if (fresh.length === 1) return `New finding: ${fresh[0]!.title}, ${SEVERITY[fresh[0]!.severity]}`;
  return fresh.length > 1 ? `${fresh.length} new findings` : "";
}

export type FeedOptions = {
  uid: string;
  /** Every finding, for the totals */
  all: FanoutFinding[];
  /** The ones the feed shows, in order */
  shown: FanoutFinding[];
  tasks: FanoutTask[];
  /** The open finding's id */
  open: string | null;
  /** The row that holds the tab stop */
  active: string | null;
  /** The clock on the findings' `at`, for "12s ago" */
  now: number | null;
  /** The kept task the feed is scoped to, with a way to let it go */
  scope?: { label: string; clear: () => void };
  toggle: (f: FanoutFinding) => void;
  onKey: (e: KeyboardEvent) => void;
};

/** The totals by severity, the scope, and the feed of findings that open in place */
export function findingsFeed(o: FeedOptions) {
  if (!o.all.length) return nothing;
  const head = `${o.uid}-found`;
  const totals = SEVERITIES.map((s) => ({ s, n: o.all.filter((f) => f.severity === s).length })).filter((t) => t.n > 0);
  const tabStop = o.active ?? o.open ?? o.shown[0]?.id ?? null;
  return html`<section class="ui-fog__findings" aria-labelledby=${head}>
    <div class="ui-fog__findings-head">
      <h4 class="ui-fog__headline" id=${head}>Findings${o.scope ? html`<span class="ui-fog__scope"> · ${o.scope.label}</span>` : nothing}</h4>
      ${o.scope ? html`<button type="button" class="ui-fog__show-all" @click=${o.scope.clear}>Show all</button>` : nothing}
      <ul class="ui-fog__totals" aria-label="Found so far">
        ${totals.map(({ s, n }) => html`<li class="ui-fog__total" data-severity=${s}>${mark(s)}${n} ${SEVERITY[s].toLowerCase()}</li>`)}
      </ul>
    </div>
    ${o.shown.length
      ? html`<ul class="ui-fog__feed" @keydown=${o.onKey}>
          ${repeat(
            o.shown,
            (f) => f.id,
            (f) => {
              const open = o.open === f.id;
              const panel = `${o.uid}-f-${f.id}`;
              const task = f.task === undefined ? undefined : o.tasks.find((t) => t.id === f.task);
              const meta = [task ? [task.label, task.worker].filter(Boolean).join(", ") : undefined, f.location, f.at !== undefined && o.now !== null ? `${took(Math.max(0, o.now - f.at))} ago` : undefined].filter(Boolean);
              return html`<li class="ui-fog__row">
                <button type="button" class="ui-fog__finding" data-finding=${f.id} tabindex=${tabStop === f.id ? 0 : -1} aria-expanded=${open ? "true" : "false"} aria-controls=${open ? panel : nothing} @click=${() => o.toggle(f)}>
                  <span class="ui-fog__severity" data-severity=${f.severity}>${mark(f.severity)}${SEVERITY[f.severity]}</span>
                  <span class="ui-fog__finding-title">${f.title}</span>
                  ${meta.length ? html`<span class="ui-fog__finding-meta">${meta.join(" · ")}</span>` : nothing}
                </button>
                ${open ? html`<div class="ui-fog__finding-detail" id=${panel}>${f.detail ?? f.title}</div>` : nothing}
              </li>`;
            },
          )}
        </ul>`
      : html`<p class="ui-fog__empty">Nothing found${o.scope ? ` for ${o.scope.label}` : ""} yet.</p>`}
  </section>`;
}

/** The feed's keys: the id to move to, "close" for Escape, or null */
export function feedKey(e: KeyboardEvent, ids: string[], at: number): string | "close" | null {
  const to = { ArrowDown: Math.min(ids.length - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: ids.length - 1 }[e.key];
  if (e.key === "Escape") return "close";
  return to === undefined ? null : (ids[to] ?? null);
}

export const reportCss = /* css */ `
[data-ui="fog"] :where(.ui-fog__outcome, .ui-fog__findings) :where(h4, p, ul) { margin: 0; padding: 0; list-style: none; }
.ui-fog__outcome, .ui-fog__findings { display: grid; gap: var(--tc-space-1); min-width: 0; font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-secondary); }
:where([data-look="standard"], [data-look="standard"] *) :is(.ui-fog__outcome, .ui-fog__findings) { margin-top: var(--tc-space-4); padding-top: var(--tc-space-3); box-shadow: inset 0 var(--tc-hairline) var(--tc-border-subtle); }
.ui-fog__headline { font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; }
.ui-fog__groups, .ui-fog__feed { display: grid; gap: var(--tc-space-0-5); }
.ui-fog__group-toggle, .ui-fog__finding { display: flex; align-items: center; gap: var(--tc-space-2); width: 100%; min-height: var(--tc-control-h-sm); padding: var(--tc-space-1) var(--tc-space-2); border-radius: var(--tc-control-radius-sm); color: var(--tc-text-primary); }
:is(.ui-fog__group-toggle, .ui-fog__finding):hover { background: var(--tc-fill-hover); }
.ui-fog__finding[aria-expanded="true"] { background: var(--tc-fill-selected); }
.ui-fog__finding:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-fog__chevron, .ui-fog__mark { flex: none; width: var(--tc-space-3); height: var(--tc-space-3); fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ui-fog__chevron { color: var(--tc-text-secondary); transition: transform var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-fog__group-toggle[aria-expanded="true"] .ui-fog__chevron { transform: rotate(90deg); }
.ui-fog__reason, .ui-fog__item-label, .ui-fog__finding-title { min-width: 0; overflow-wrap: anywhere; }
.ui-fog__items { display: grid; gap: var(--tc-space-0-5); padding-left: var(--tc-space-6); }
.ui-fog__item { display: flex; align-items: center; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); }
.ui-fog__item .ui-fog__swatch { flex: none; width: var(--tc-space-2); height: var(--tc-space-2); }
.ui-fog__what { display: grid; flex: 1; min-width: 0; }
.ui-fog__item-label { color: var(--tc-text-primary); }
.ui-fog__item-status { font-size: var(--tc-font-size-xs); overflow-wrap: anywhere; }
.ui-fog__findings-head { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-1) var(--tc-space-3); }
.ui-fog__scope { font-weight: var(--tc-font-weight-regular); color: var(--tc-text-secondary); }
.ui-fog__show-all { min-height: var(--tc-control-h-sm); color: var(--tc-accent-text); }
.ui-fog__show-all:hover { text-decoration: underline; }
.ui-fog__totals { display: flex; flex-wrap: wrap; gap: var(--tc-space-1) var(--tc-space-3); margin-left: auto; font-size: var(--tc-font-size-xs); font-variant-numeric: tabular-nums; }
.ui-fog__total, .ui-fog__severity { display: inline-flex; align-items: center; gap: var(--tc-space-1); font-weight: var(--tc-font-weight-medium); }
.ui-fog__finding { flex-wrap: wrap; align-items: baseline; gap: var(--tc-space-0-5) var(--tc-space-2); }
.ui-fog__severity { flex: none; font-size: var(--tc-font-size-xs); color: var(--tc-text-secondary); }
.ui-fog__severity .ui-fog__mark { align-self: center; }
.ui-fog__finding-title { flex: 1 1 14em; }
.ui-fog__finding-meta { flex-basis: 100%; color: var(--tc-text-secondary); font-size: var(--tc-font-size-xs); overflow-wrap: anywhere; }
.ui-fog__finding-detail, .ui-fog__empty { padding: var(--tc-space-1) var(--tc-space-2) var(--tc-space-2); font-size: var(--tc-font-size-xs); overflow-wrap: anywhere; }
:is(.ui-fog__total, .ui-fog__severity)[data-severity="medium"] { color: var(--tc-status-warning-fg); }
:is(.ui-fog__total, .ui-fog__severity):is([data-severity="high"], [data-severity="critical"]) { color: var(--tc-status-danger-fg); }
/* Skipped – left out on purpose: a faint cell with a dash, on cells and swatches */
[data-ui="fog"] [data-status="skipped"] { --tc-fan-out-grid-status-bg: var(--tc-fill-default); --tc-fan-out-grid-status-fill: var(--tc-fill-subtle); --tc-fan-out-grid-status-edge: var(--tc-chart-neutral); --tc-fan-out-grid-status-ink: var(--tc-text-secondary); }
:is(.ui-fog__cell, .ui-fog__swatch)[data-status="skipped"]::after { content: ""; position: absolute; inset: 45% 22%; background: var(--tc-fan-out-grid-status-edge); pointer-events: none; }
@media (forced-colors: active) {
  .ui-fog__mark, .ui-fog__chevron { stroke: CanvasText; }
  .ui-fog__finding[aria-expanded="true"] { outline: var(--tc-hairline) solid Highlight; }
}
`;

/* The details window over a cell: can be hovered, closes with Escape */
export const tipCss = /* css */ `
/* ----- The window over a cell: can be hovered, closes with Escape ----- */
.ui-fog__tip { position: absolute; top: 0; left: 0; z-index: 5; display: grid; gap: var(--tc-space-1); width: max-content; border-radius: var(--tc-menu-radius); background: var(--tc-menu-bg); box-shadow: var(--tc-menu-shadow); transform-origin: var(--x, 50%) bottom; animation: ui-fog-tip var(--tc-duration-fast) var(--tc-ease-move) both; }
:where([data-look="standard"], [data-look="standard"] *).ui-fog__tip { max-width: min(290px, calc(100% - 16px)); padding: var(--tc-space-2-5) var(--tc-space-3-5) var(--tc-space-3); }
:where([data-look="clean"], [data-look="clean"] *).ui-fog__tip { max-width: min(280px, calc(100% - 16px)); padding: var(--tc-space-2) var(--tc-space-3) var(--tc-space-2-5); }
.ui-fog__tip[data-side="below"] { transform-origin: var(--x, 50%) top; }
.ui-fog__tip-head { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.ui-fog__tip-label { min-width: 0; overflow: hidden; font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); white-space: nowrap; text-overflow: ellipsis; }
.ui-fog__pill { flex: none; height: var(--tc-pill-h); margin-left: auto; padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fan-out-grid-status-bg); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); line-height: var(--tc-pill-h); color: var(--tc-fan-out-grid-status-ink); }
.ui-fog__tip-meta { color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
:where([data-look="standard"], [data-look="standard"] *).ui-fog__tip-meta { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
:where([data-look="clean"], [data-look="clean"] *).ui-fog__tip-meta { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-tight); }
:where([data-look="standard"], [data-look="standard"] *) :is(.ui-fog__tip-result, .ui-fog__tip-error) { font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); }
:where([data-look="clean"], [data-look="clean"] *) :is(.ui-fog__tip-result, .ui-fog__tip-error) { font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
:where([data-look="standard"], [data-look="standard"] *).ui-fog__tip-result { color: var(--tc-text-muted); }
:where([data-look="clean"], [data-look="clean"] *).ui-fog__tip-result { color: var(--tc-text-secondary); }
.ui-fog__tip-error { color: var(--tc-status-danger-fg); }
`;

/* Fan-out Grid's keyframes, and none with reduced motion */
export const motionCss = /* css */ `
@keyframes ui-fog-cell-in { from { opacity: 0; transform: scale(0.6); } }
@keyframes ui-fog-pop { 0% { transform: scale(0.7); } 55% { transform: scale(1.18); } 100% { transform: scale(1); } }
@keyframes ui-fog-cell-sweep { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes ui-fog-breathe { from { opacity: 0.55; } to { opacity: 1; } }
@keyframes ui-fog-tip { from { opacity: 0; transform: translateY(3px) scale(0.97); } }
@keyframes ui-fog-in { from { opacity: 0; transform: translateY(2px); } }
@media (prefers-reduced-motion: reduce) {
  [data-ui="fog"] *, [data-ui="fog"] *::before, [data-ui="fog"] *::after { animation: none !important; transition: none !important; }
}
`;
