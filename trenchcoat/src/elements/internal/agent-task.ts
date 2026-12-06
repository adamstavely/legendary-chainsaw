import { html, svg, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from "lit";

/*
 * What Background Tasks keeps outside its module: its icons and time format, and the agent side of a task list (once
 * Running Now) – the "needs-you" and "paused" statuses, the agent's name, a `started` time counted on an own clock,
 * and the Review / Stop / Pause / Resume actions with their attention-tone CSS. The element passes its class prefix
 * ("bgt"), so the markup and the CSS stay exactly its own.
 */

/** The agent statuses: waiting on the person, or held */
export type AgentTaskStatus = "needs-you" | "paused";
/** The agent actions, fired as tc-task-action */
export type AgentTaskAction = "review" | "stop" | "pause" | "resume";
/** The fields a task gains for agent work */
export type AgentTaskFields = {
  /** The agent doing it – shown first on the status line; with it, a running task offers Stop instead of Cancel */
  agent?: string;
  /** When it started, epoch ms: without `elapsed`, the elapsed time counts from here on `now` or the own clock */
  started?: number;
  /** When it finished, epoch ms – stops its clock */
  ended?: number;
};
type Task = AgentTaskFields & { id: string; label: string; status: string; elapsed?: number };

/** A time as the app reported it: 45s · 2m 05s · 1h 05m */
export function taskTime(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`;
}

/** The time spent: `elapsed` as given, else from `started` to `ended` or now (undefined while now is unknown) */
export const spent = (t: Task, now: number | undefined) =>
  t.elapsed ?? (t.started != null && (t.ended != null || now) ? (t.ended ?? now!) - t.started : undefined);

/** Still going: watched by the bell, counted as active */
export const going = (s: string) => s === "running" || s === "queued" || s === "needs-you" || s === "paused";

/* Icons: Lucide (ISC, lucide.dev), 24×24 strokes */
export const TASK_ICONS = {
  export: svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/>`,
  import: svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 12v6"/><path d="m15 15-3 3-3-3"/>`,
  upload: svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>`,
  download: svg`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>`,
  agent: svg`<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>`,
  index: svg`<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>`,
  sync: svg`<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>`,
  task: svg`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  /** Stacked layers – work underneath what you're doing */
  layers: svg`<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>`,
  check: svg`<path d="M20 6 9 17l-5-5"/>`,
  bell: svg`<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>`,
  bellOn: svg`<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/><path d="M22 8c0-2.3-.8-4.3-2-6"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/>`,
  alert: svg`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
  pause: svg`<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>`,
} satisfies Record<string, TemplateResult>;

/**
 * The own clock for `started` times: while `want()` holds (the list is showing, `now` isn't given and a started task
 * is still going) it reads the time once and ticks a second at a time. It syncs before each render, never during it.
 */
export class TaskClock implements ReactiveController {
  value = 0;
  private timer = 0;
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly want: () => boolean,
  ) {
    host.addController(this);
  }
  hostUpdate() {
    const want = this.want();
    if (want && !this.timer) {
      this.value = Date.now();
      this.timer = window.setInterval(() => {
        this.value += 1000;
        this.host.requestUpdate();
      }, 1000);
    } else if (!want && this.timer) this.hostDisconnected();
  }
  hostDisconnected() {
    clearInterval(this.timer);
    this.timer = 0;
  }
}

/**
 * A task's agent actions: Review when it needs the person, Pause (with `pausable`) while running, Resume when paused,
 * and Stop for an agent's running or paused task (which then shows no Cancel).
 */
export function agentActs(p: string, t: Task, tab: number, pausable: boolean, act: (a: AgentTaskAction) => void): TemplateResult[] {
  const btn = (a: AgentTaskAction, text: string, kind: string) =>
    html`<button type="button" class=${`ui-${p}__act ui-${p}__act--${kind}`} data-act=${a} data-focus-key=${t.id} tabindex=${tab} aria-label=${`${text} ${t.label}`} @click=${() => act(a)}>${text}</button>`;
  const out: TemplateResult[] = [];
  if (t.status === "needs-you") out.push(btn("review", "Review", "secondary"));
  if (t.status === "running" && pausable)
    out.push(
      html`<button type="button" class=${`ui-${p}__pause`} data-act="pause" data-focus-key=${t.id} tabindex=${tab} @click=${() => act("pause")}>
        <svg class=${`ui-${p}__svg`} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TASK_ICONS.pause}</svg><span class=${`ui-${p}__sr`}>Pause ${t.label}</span>
      </button>`,
    );
  if (t.status === "paused") out.push(btn("resume", "Resume", "secondary"));
  if (t.agent && (t.status === "running" || t.status === "paused")) out.push(btn("stop", "Stop", "ghost"));
  return out;
}

/** A task row's actions: Button's sm ghost and secondary recipes, the bell and its channel list */
export const taskActCss = (p: string) => /* css */ `
.ui-${p}__act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--tc-control-h-sm);
  padding: 0 var(--tc-control-px-sm);
  border-radius: var(--tc-control-radius-sm);
  font-size: var(--tc-control-font-size);
  font-weight: var(--tc-control-font-weight);
  line-height: var(--tc-line-height-none);
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), box-shadow var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard);
}
.ui-${p}__act--ghost { color: var(--tc-action-ghost-fg); }
.ui-${p}__act--ghost:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__act--secondary { background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); }
.ui-${p}__act--secondary:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-${p}__bell { display: inline-grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); }
.ui-${p}__bell:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__bell[data-on] { background: var(--tc-accent-subtle); color: var(--tc-accent-text); }
.ui-${p}__bell > .ui-${p}__svg { width: 16px; height: 16px; stroke-width: 2; }
.ui-${p}__channels { grid-column: 2 / -1; display: flex; flex-wrap: wrap; gap: var(--tc-space-0-5) var(--tc-space-3); min-width: 0; margin: var(--tc-space-1-5) 0 0; padding: var(--tc-space-2) var(--tc-space-2-5); border: 0; border-radius: var(--tc-radius-md); background: var(--tc-surface-well); }
.ui-${p}__channels-title { float: left; width: 100%; padding: 0; font-size: var(--tc-font-size-sm); color: var(--tc-text-secondary); }
.ui-${p}__channel { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); min-height: var(--tc-control-h-sm); font-size: var(--tc-font-size-sm); color: var(--tc-text-primary); cursor: pointer; }
.ui-${p}__channel > input { margin: 0; accent-color: var(--tc-accent-solid); }
.ui-${p}__channel > input:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
`;

/** The attention tone for needs-you and paused tasks, and the Pause button */
export const agentTaskCss = (p: string) => /* css */ `
.ui-${p}__trigger[data-state="attention"] .ui-${p}__arc { stroke: var(--tc-status-warning-solid); }
.ui-${p}__trigger[data-state="attention"] .ui-${p}__badge { background: var(--tc-status-warning-bg); color: var(--tc-status-warning-fg); box-shadow: 0 0 0 2px var(--tc-surface-raised), inset 0 0 0 var(--tc-hairline) var(--tc-status-warning-border); }
.ui-${p}__section:is([data-status="needs-you"], [data-status="paused"]) .ui-${p}__label { color: var(--tc-status-warning-fg); }
[data-ui="${p}"] .ui-${p}__row:is([data-status="needs-you"], [data-status="paused"]) .ui-${p}__icon { background: var(--tc-status-warning-bg); box-shadow: none; color: var(--tc-status-warning-fg); }
.ui-${p}__row[data-status="needs-you"] .ui-${p}__meta { color: var(--tc-status-warning-fg); }
.ui-${p}__pause { display: inline-grid; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); }
.ui-${p}__pause:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__pause > .ui-${p}__svg { width: 16px; height: 16px; stroke-width: 2; }
@media (forced-colors: active) {
  .ui-${p}__trigger[data-state="attention"] .ui-${p}__arc { stroke: Mark; }
  .ui-${p}__row:is([data-status="needs-you"], [data-status="paused"]) .ui-${p}__icon { outline: 1px solid CanvasText; }
}
`;
