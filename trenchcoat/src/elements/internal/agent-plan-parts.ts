import { html, svg } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import type { AgentPlanStepStatus } from "../agent-plan";

/*
 * Agent Plan's small pure parts – list and format helpers, the status words and the icons – kept here so the element
 * stays inside its size budget. The classes are the element's own (`ui-pl__…`).
 */

const P = "pl";

export const move = <T>(list: T[], from: number, to: number) => {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** The current translateY of an element, including one mid-transition */
export const translateOf = (el: HTMLElement) => {
  const t = getComputedStyle(el).transform;
  if (!t || t === "none") return 0;
  try {
    return new DOMMatrixReadOnly(t).m42;
  } catch {
    return 0;
  }
};
export const reducedMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** 0.8s, 12s, 1m 05s */
export const fmt = (ms: number) => {
  const s = Math.max(0, ms) / 1000;
  if (s < 10) return `${s.toFixed(1)}s`;
  if (s < 60) return `${Math.round(s)}s`;
  const r = Math.round(s);
  return `${Math.floor(r / 60)}m ${String(r % 60).padStart(2, "0")}s`;
};
/** 14s, 1m 05s – for totals */
export const fmtWhole = (ms: number) => {
  const r = Math.max(1, Math.round(ms / 1000));
  return r < 60 ? `${r}s` : `${Math.floor(r / 60)}m ${String(r % 60).padStart(2, "0")}s`;
};

export const STATUS_TEXT: Record<AgentPlanStepStatus, string> = {
  pending: "Pending",
  active: "In progress",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
};

/* ---------- Icons ---------- */

/** Eight rays that fade one after another – the spinner turns without rotating */
export const spinner = html`<svg class=${`ui-${P}__spinner`} viewBox="0 0 16 16">${Array.from(
  { length: 8 },
  (_, i) => svg`<line x1="8" y1="1.75" x2="8" y2="4.75" transform=${`rotate(${i * 45} 8 8)`} style=${`animation-delay: ${(i - 8) * 100}ms`}></line>`,
)}</svg>`;
// The header icon: a checklist
export const planIcon = svg`<path d="m3 7 2 2 4-4"></path><path d="m3 17 2 2 4-4"></path><path d="M13 6h8M13 12h8M13 18h8"></path>`;
export const clockIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<circle cx="8" cy="8" r="6"></circle><path d="M8 5v3.2l2 1.3"></path>`}</svg>`;
export const gripIcon = html`<svg viewBox="0 0 16 16">${svg`<circle cx="6" cy="4" r="1.1"></circle><circle cx="10" cy="4" r="1.1"></circle><circle cx="6" cy="8" r="1.1"></circle><circle cx="10" cy="8" r="1.1"></circle><circle cx="6" cy="12" r="1.1"></circle><circle cx="10" cy="12" r="1.1"></circle>`}</svg>`;
export const doneMark = html`<svg viewBox="0 0 16 16" class=${`ui-${P}__mark`}>${svg`<path d="M4.2 8.4 6.8 11l5-5.6" pathLength="1" class=${`ui-${P}__draw`}></path>`}</svg>`;
export const failedMark = html`<svg viewBox="0 0 16 16" class=${`ui-${P}__mark`}>${svg`<path d="M8 4.2v4.4M8 11.6h.01"></path>`}</svg>`;
export const skippedMark = html`<svg viewBox="0 0 16 16" class=${`ui-${P}__mark`}>${svg`<path d="M5 8h6"></path>`}</svg>`;
export const retryIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M13 8a5 5 0 1 1-1.6-3.7"></path><path d="M13 3v2.6h-2.6"></path>`}</svg>`;
export const upIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M8 12V4M4.5 7.5 8 4l3.5 3.5"></path>`}</svg>`;
export const downIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M8 4v8M4.5 8.5 8 12l3.5-3.5"></path>`}</svg>`;
export const removeIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"></path>`}</svg>`;
export const addIcon = html`<svg viewBox="0 0 16 16">${svg`<path d="M8 4.5v7M4.5 8h7"></path>`}</svg>`;
export const runIcon = html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M5.5 3.8v8.4L12 8z"></path>`}</svg>`;
/** The run's status mark in the footer: a drawn check when done, else an alert; Clean puts it in a round badge */
export const footMark = (done: boolean, clean: boolean) =>
  done
    ? html`<svg viewBox="0 0 16 16" class=${ifDefined(clean ? `ui-${P}__badge` : undefined)}>${svg`<circle cx="8" cy="8" r=${clean ? 7 : 6.5}></circle><path d=${clean ? "M5.2 8.2 7.1 10l3.7-4" : "M5.4 8.2 7.2 10l3.4-3.8"} pathLength="1" class=${`ui-${P}__draw`}></path>`}</svg>`
    : html`<svg viewBox="0 0 16 16" class=${ifDefined(clean ? `ui-${P}__badge` : undefined)}>${svg`<circle cx="8" cy="8" r=${clean ? 7 : 6.5}></circle><path d=${clean ? "M8 4.8v3.8M8 11.2h.01" : "M8 4.9v3.6M8 11h.01"}></path>`}</svg>`;
