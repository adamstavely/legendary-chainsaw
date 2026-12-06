import { html, nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { keyed } from "lit/directives/keyed.js";
import { styleMap } from "lit/directives/style-map.js";
import type { TreeAgent, TreeAgentStatus } from "../agent-tree";
import { meterBar, meterTone } from "./meter";

/*
 * tc-agent-tree's parts: the status glyphs, the connector maths shared by measuring and painting, and the three
 * things a card can carry on top of its status – how full its context is, the handoff it just received (a light runs
 * along the connectors from the agent that handed off), and the "Steer" window (pause, resume, approve, retry, or a
 * message). The element owns the state; these draw it.
 */

/** How full an agent's context window is, in tokens */
export type TreeAgentContext = { used: number; limit: number };
/** A piece of work passed from one agent to another: who to whom, when (epoch ms – a new `at` replays the light), and what */
export type AgentTreeHandoff = { from: string; to: string; at: number; summary?: string };
/** What the Steer window asks of an agent */
export type AgentTreeSteerAction = "pause" | "resume" | "approve" | "retry" | "message";
/** tc-steer: the agent, what to do, and the message typed with it (may be empty) */
export type AgentTreeSteer = { agentId: string; agent: TreeAgent; action: AgentTreeSteerAction; message: string };

export const took = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Position of an element inside the tree, from offsets – so transforms and zoom don't throw it off */
export const place = (el: HTMLElement, box: HTMLElement) => {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== box) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

/* Status glyphs check, triangle-alert and clock, chevron-down: Lucide (ISC, lucide.dev); the loader is a plain arc */
export const STATUS_ICONS: Record<TreeAgentStatus, TemplateResult> = {
  running: html`<svg class="ui-agt__spin" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">${svg`<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-opacity="0.25" stroke-width="2.5"></circle><path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"></path>`}</svg>`,
  done: html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="M20 6 9 17l-5-5"></path>`}</svg>`,
  failed: html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4" stroke-width="2.2"></path><path d="M12 17h.01" stroke-width="2.6"></path>`}</svg>`,
  waiting: html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path>`}</svg>`,
  stopped: html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">${svg`<rect x="6" y="6" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2.2"></rect>`}</svg>`,
  queued: html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">${svg`<circle cx="12" cy="12" r="3.5" fill="currentColor"></circle>`}</svg>`,
};
/* chevron-down: Lucide (ISC, lucide.dev) */
export const chevron = html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="m6 9 6 6 6-6"></path>`}</svg>`;

export type Link = { id: string; d: string; dot: [number, number]; muted: boolean; leaving?: number; enter: number };
export type Dot = { at: [number, number]; muted: boolean; leaving?: number };

/** One dot per parent, faded out with the last of its connectors */
export const dotsOf = (links: Link[]) => {
  const dots = new Map<string, Dot>();
  for (const l of links) {
    const key = l.dot.join(",");
    const d = dots.get(key);
    const leaving = l.leaving;
    if (!d) dots.set(key, { at: l.dot, muted: l.muted, leaving });
    else dots.set(key, { at: d.at, muted: d.muted && l.muted, leaving: d.leaving === undefined || leaving === undefined ? undefined : Math.max(d.leaving, leaving) });
  }
  return dots;
};

/** What only a render can change: which connectors and dots there are and how they look – not where they run */
export const structure = (links: Link[]) =>
  JSON.stringify([links.map((l) => [l.id, l.muted, l.leaving ?? null, l.enter]), [...dotsOf(links).values()].map((d) => [d.muted, d.leaving ?? null])]);

/** Moves the drawn connectors and dots to where they run now – same ones, in the same order */
export const paintLinks = (paths: Element | null, dots: Element | null, links: Link[]) => {
  paths?.querySelectorAll("path").forEach((el, i) => links[i] && el.getAttribute("d") !== links[i].d && el.setAttribute("d", links[i].d));
  const at = [...dotsOf(links).values()].map((d) => d.at);
  dots?.querySelectorAll("circle").forEach((el, i) => {
    if (!at[i]) return;
    el.setAttribute("cx", String(at[i][0]));
    el.setAttribute("cy", String(at[i][1]));
  });
};

/* ---------- Context: a thin meter under the task ---------- */

/** "warning" from 80 % of the limit, "danger" from 95 % */
export const contextTone = (c: TreeAgentContext) => meterTone(c.limit > 0 ? c.used / c.limit : 0, 0.8, 0.95);
const CONTEXT_WORD = { normal: "", warning: "filling up", danger: "nearly full" } as const;
/* triangle-alert: Lucide (ISC, lucide.dev) */
const alertMark = html`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path>`}</svg>`;

/** The meter and its words – "62% context", "84% context · filling up", "97% context · nearly full" */
export function contextMeter(a: TreeAgent) {
  const c = a.context;
  if (!c || !(c.limit > 0)) return nothing;
  const tone = contextTone(c);
  const pct = Math.round(Math.max(0, Math.min(1, c.used / c.limit)) * 100);
  const word = CONTEXT_WORD[tone];
  return html`<div class="ui-agt__ctx" data-tone=${tone}>
    ${meterBar({
      cls: "ui-agt__ctx-bar",
      label: `Context of ${a.name}`,
      max: c.limit,
      now: Math.max(0, Math.min(c.used, c.limit)),
      valueText: `${pct}% of the context used${word ? `, ${word}` : ""}`,
      tone,
      content: html`<span class="ui-agt__ctx-fill" style=${styleMap({ inlineSize: `${pct}%` })}></span>`,
    })}
    <span class="ui-agt__ctx-text" aria-hidden="true">${tone === "normal" ? nothing : alertMark}${pct}% context${word ? ` · ${word}` : ""}</span>
  </div>`;
}

/* ---------- Handoff: the note on the receiving card, and the light along the connectors ---------- */

/* corner-down-right: Lucide (ISC, lucide.dev) */
const handoffMark = html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<path d="m15 10 5 5-5 5"></path><path d="M4 4v7a4 4 0 0 0 4 4h12"></path>`}</svg>`;

/** "Handed off from Researcher · 14 sources, ranked" – keyed by `at`, so a new handoff to the same card rises in again */
export const handoffNote = (h: AgentTreeHandoff, fromName: string) =>
  keyed(h.at, html`<p class="ui-agt__handoff">${handoffMark}<span>Handed off from <strong>${fromName}</strong>${h.summary ? ` · ${h.summary}` : ""}</span></p>`);

/** The connectors the light runs along, in order: up from `from` to the nearest shared parent, then down to `to` */
export function beamRoute(links: Link[], root: TreeAgent, from: string, to: string): { d: string; reverse: boolean }[] {
  const parent = new Map<string, string>();
  const visit = (a: TreeAgent) => a.children?.forEach((c) => (parent.set(c.id, a.id), visit(c)));
  visit(root);
  const chain = (id: string) => {
    const out = [id];
    for (let p = parent.get(id); p !== undefined; p = parent.get(p)) out.push(p);
    return out;
  };
  const up = chain(from);
  const down = chain(to);
  const meet = up.find((id) => down.includes(id));
  if (meet === undefined || from === to) return [];
  const link = (p: string, c: string) => links.find((l) => l.id === `${p}>${c}`)?.d;
  const out: { d: string; reverse: boolean }[] = [];
  for (let i = 0; up[i] !== meet; i++) {
    const d = link(up[i + 1], up[i]);
    if (!d) return [];
    out.push({ d, reverse: true });
  }
  const tail = down.slice(0, down.indexOf(meet) + 1).reverse();
  for (let i = 0; i + 1 < tail.length; i++) {
    const d = link(tail[i], tail[i + 1]);
    if (!d) return [];
    out.push({ d, reverse: false });
  }
  return out;
}

/** The light: one dash per connector, each starting as the one before arrives */
export const beams = (route: { d: string; reverse: boolean }[], w: number, h: number, at: number) =>
  keyed(
    at,
    html`<svg class="ui-agt__beams" width=${w} height=${h} aria-hidden="true">${route.map(
      (r, i) => svg`<path class="ui-agt__beam" d=${r.d} pathLength="1" data-reverse=${ifDefined(r.reverse ? "" : undefined)} style=${`animation-delay: calc(var(--tc-duration-slower) * ${i})`}></path>`,
    )}</svg>`,
  );

/* ---------- Steer: a small window by the card's Steer button ---------- */

/** Which actions the window offers for each status (a message can always be sent) */
export const STEER_ACTIONS: Record<TreeAgentStatus, AgentTreeSteerAction[]> = {
  running: ["pause"],
  waiting: ["approve", "pause"],
  queued: [],
  stopped: ["resume"],
  failed: ["retry"],
  done: [],
};
export const STEER_LABELS: Record<AgentTreeSteerAction, string> = { pause: "Pause", resume: "Resume", approve: "Approve", retry: "Retry", message: "Send" };
/** Agents that can still be steered */
export const steerable = (a: TreeAgent) => a.status !== "done";

/* navigation (a compass needle): Lucide (ISC, lucide.dev) */
const steerMark = html`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>`}</svg>`;

/** The card's Steer button – its name says whose window it opens */
export const steerButton = (a: TreeAgent, open: boolean, onClick: (e: Event) => void) =>
  html`<button type="button" class="ui-agt__steer-btn" data-for=${a.id} data-focus-key=${`steer:${a.id}`} aria-haspopup="dialog" aria-expanded=${open ? "true" : "false"} @click=${onClick}>${steerMark}Steer<span class="ui-agt__sr"> ${a.name}</span></button>`;

export type SteerWindowOptions = {
  agent: TreeAgent;
  uid: string;
  message: string;
  onInput: (text: string) => void;
  onAct: (action: AgentTreeSteerAction) => void;
};

/** The window: the agent, its status actions, a message field and Send (⌘/Ctrl + Enter) */
export function steerWindow(o: SteerWindowOptions) {
  const a = o.agent;
  const actions = STEER_ACTIONS[a.status];
  const empty = !o.message.trim();
  const title = `${o.uid}-steer-title`;
  const field = `${o.uid}-steer-field`;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.isComposing && o.message.trim()) {
      e.preventDefault();
      o.onAct("message");
    }
  };
  return html`<div class="tc-pop ui-agt__steer" role="dialog" aria-labelledby=${title}>
    <p class="ui-agt__steer-title" id=${title}>Steer ${a.name}</p>
    <label class="ui-agt__steer-label" for=${field}>Message</label>
    <textarea
      class="ui-agt__steer-field"
      id=${field}
      rows="2"
      placeholder="e.g. Keep it under 300 words"
      .value=${o.message}
      @input=${(e: Event) => o.onInput((e.target as HTMLTextAreaElement).value)}
      @keydown=${onKey}
    ></textarea>
    <div class="ui-agt__steer-actions">
      ${actions.map((x) => html`<button type="button" class="ui-agt__btn" data-action=${x} @click=${() => o.onAct(x)}>${STEER_LABELS[x]}</button>`)}
      <button type="button" class="ui-agt__btn ui-agt__btn--primary" data-action="message" aria-disabled=${empty ? "true" : "false"} @click=${() => !empty && o.onAct("message")}>Send</button>
    </div>
  </div>`;
}

/** What the parts add to tc-agent-tree's styles – adopted once per document beside the element's own sheet */
export const agentTreePartsCss = /* css */ `
/* ----- Context: a thin meter and its words ----- */
.ui-agt__ctx { display: flex; align-items: center; gap: var(--tc-space-2); min-width: 0; }
.ui-agt__ctx-bar { position: relative; flex: 1; min-width: var(--tc-space-8); height: var(--tc-meter-h); overflow: hidden; border-radius: var(--tc-meter-radius); background: var(--tc-meter-track); }
.ui-agt__ctx-fill { display: block; height: 100%; border-radius: inherit; background: var(--tc-meter-fill); transition: inline-size var(--tc-duration-slow) var(--tc-ease-move); }
.ui-agt__ctx[data-tone="warning"] .ui-agt__ctx-fill { background: var(--tc-status-warning-fg); }
.ui-agt__ctx[data-tone="danger"] .ui-agt__ctx-fill { background: var(--tc-status-danger-fg); }
.ui-agt__ctx-text { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-agt__ctx[data-tone="warning"] .ui-agt__ctx-text { color: var(--tc-status-warning-fg); }
.ui-agt__ctx[data-tone="danger"] .ui-agt__ctx-text { color: var(--tc-status-danger-fg); font-weight: var(--tc-font-weight-medium); }
/* ----- Handoff: the note on the card that received it, a ring, and the light along the connectors ----- */
.ui-agt__handoff { display: flex; align-items: flex-start; gap: var(--tc-space-1); min-width: 0; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-accent-text); animation: ui-agt-note var(--tc-duration-moderate) var(--tc-ease-move) both; animation-delay: var(--tc-duration-slower); }
.ui-agt__handoff strong { font-weight: var(--tc-font-weight-strong); }
:where([data-look="standard"], [data-look="standard"] *).ui-agt__node[data-handoff] .ui-agt__card { box-shadow: var(--tc-card-shadow), 0 0 0 1.5px var(--tc-border-selected); }
:where([data-look="clean"], [data-look="clean"] *).ui-agt__node[data-handoff] { box-shadow: var(--tc-card-shadow), 0 0 0 1px var(--tc-border-selected); }
.ui-agt__beams { position: absolute; top: 0; left: 0; z-index: 2; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.ui-agt__beam { fill: none; stroke: var(--tc-accent); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 0.14 2; stroke-dashoffset: 0.14; animation: ui-agt-beam var(--tc-duration-slower) var(--tc-ease-standard) both; }
.ui-agt__beam[data-reverse] { stroke-dashoffset: -1; animation-name: ui-agt-beam-back; }
@keyframes ui-agt-beam { from { stroke-dashoffset: 0.14; } to { stroke-dashoffset: -1; } }
@keyframes ui-agt-beam-back { from { stroke-dashoffset: -1; } to { stroke-dashoffset: 0.14; } }
@keyframes ui-agt-note { from { opacity: 0; transform: translateY(-2px); } }
/* ----- Steer: the card's button and its window ----- */
.ui-agt__steer-btn { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-space-6); padding: 0 var(--tc-space-1-5); border-radius: var(--tc-radius-badge); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); color: var(--tc-text-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-agt__steer-btn:hover, .ui-agt__steer-btn[aria-expanded="true"] { background: var(--tc-fill-default); color: var(--tc-text-primary); }
.ui-agt__steer { display: grid; gap: var(--tc-space-1-5); width: min(300px, calc(100vw - var(--tc-space-6))); padding: var(--tc-space-3); font-size: var(--tc-font-size-md); line-height: var(--tc-line-height-normal); text-align: left; }
.ui-agt__steer-title { margin: 0; font-weight: var(--tc-font-weight-strong); color: var(--tc-text-primary); }
.ui-agt__steer-label { font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-agt__steer-field { box-sizing: border-box; width: 100%; min-height: calc(var(--tc-field-h) * 1.6); margin: 0; padding: var(--tc-space-2) var(--tc-field-px); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow); font: inherit; font-size: var(--tc-field-font-size); color: var(--tc-text-primary); resize: vertical; }
.ui-agt__steer-field::placeholder { color: var(--tc-text-placeholder); }
.ui-agt__steer-field:hover { box-shadow: var(--tc-field-shadow-hover); }
.ui-agt__steer-field:focus { outline: none; box-shadow: var(--tc-field-shadow-focus); }
.ui-agt__steer-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--tc-space-1-5); margin-top: var(--tc-space-1); }
.ui-agt__steer .ui-agt__btn[aria-disabled="true"] { background: var(--tc-fill-default); box-shadow: none; color: var(--tc-text-disabled); cursor: default; }
@media (forced-colors: active) { .ui-agt__ctx-fill, .ui-agt__beam { background: CanvasText; stroke: Highlight; } }
@media (prefers-reduced-motion: reduce) { .ui-agt__handoff, .ui-agt__ctx-fill { animation: none; transition: none; } .ui-agt__beams { display: none; } }
`;
