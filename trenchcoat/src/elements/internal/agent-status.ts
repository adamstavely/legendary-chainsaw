import { html, svg, type SVGTemplateResult } from "lit";

/*
 * An agent session's status – running, waiting (needs you), idle, done or failed – as a mark and a word. Colour is
 * never the only cue: each status has its own mark, and the word goes in the row's accessible name or its tooltip.
 * Waiting is the one that needs the person, so it takes the accent; running spins (still, with reduced motion).
 * Each element passes its own class prefix ("chh", …), so the markup and the CSS stay its own:
 *
 *   ${agentStatusMark("chh", chat.status, word)}            → <span class="ui-chh__status" data-status="running">…</span>
 *   static css = `… ${agentStatusCss("chh")}`
 */

export type AgentStatus = "running" | "waiting" | "idle" | "done" | "failed";

/** The order statuses are grouped in: what needs the person first, what's finished last */
export const AGENT_STATUS_ORDER: readonly AgentStatus[] = ["waiting", "running", "failed", "idle", "done"];

/** The words used when the page gives none */
export const defaultAgentStatusLabels: Record<AgentStatus, string> = {
  running: "Running",
  waiting: "Needs you",
  idle: "Idle",
  done: "Done",
  failed: "Failed",
};

/* Marks: Lucide (ISC, lucide.dev) – loader, circle-alert, circle, circle-check, circle-x */
const MARKS: Record<AgentStatus, SVGTemplateResult> = {
  running: svg`<path d="M21 12a9 9 0 1 1-6.219-8.56"></path>`,
  waiting: svg`<circle cx="12" cy="12" r="10"></circle><line x1="12" x2="12" y1="8" y2="12"></line><line x1="12" x2="12.01" y1="16" y2="16"></line>`,
  idle: svg`<circle cx="12" cy="12" r="10"></circle>`,
  done: svg`<circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path>`,
  failed: svg`<circle cx="12" cy="12" r="10"></circle><path d="m15 9-6 6"></path><path d="m9 9 6 6"></path>`,
};

/** Is it one of the statuses (data from a page may carry anything) */
export const isAgentStatus = (s: unknown): s is AgentStatus => typeof s === "string" && s in MARKS;

/** The status's mark, hidden from assistive technology – say `word` in the row's name. `word` is its tooltip */
export const agentStatusMark = (p: string, status: AgentStatus, word: string, size = 14) =>
  html`<span class=${`ui-${p}__status`} data-status=${status} title=${word} aria-hidden="true"><svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MARKS[status]}</svg></span>`;

/** The mark's colours, the spin, and the reduced-motion and forced-colours fallbacks, for prefix `p` */
export const agentStatusCss = (p: string) => /* css */ `
.ui-${p}__status { display: grid; flex: none; place-items: center; color: var(--tc-icon-muted); }
.ui-${p}__status[data-status="waiting"] { color: var(--tc-accent-text); }
.ui-${p}__status[data-status="running"] { color: var(--tc-status-info-fg); }
.ui-${p}__status[data-status="running"] svg { animation: ui-${p}-status-spin var(--tc-duration-reveal-slow) linear infinite; }
.ui-${p}__status[data-status="done"] { color: var(--tc-status-success-fg); }
.ui-${p}__status[data-status="failed"] { color: var(--tc-status-danger-fg); }
@keyframes ui-${p}-status-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ui-${p}__status[data-status="running"] svg { animation: none; } }
@media (forced-colors: active) { .ui-${p}__status { color: CanvasText; } }
`;
