import { html, nothing, svg, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { queuedNotes } from "./queued-notes";

/*
 * Chat Composer's message queue (opt-in with `queue`): while the reply is still coming (`busy`), Send puts the message
 * in a "Queued (2)" stack above the composer instead of sending it. Each queued message can be edited in place,
 * moved up or down (the buttons, or Alt ↑ ↓), removed, or sent now – which interrupts the reply. When `busy` turns
 * false the first one is sent on its own, unless `autoSendQueued` is off. Every change to the stack is a cancelable
 * tc-queued-change; sending goes through the composer's normal tc-send / onSend.
 *
 * The chips are the shared queued-notes list (Agent Steering's), with the composer's prefix. Also holds the end of
 * the composer's own CSS (the Tools chips and the temporary chat), moved here to keep the element in its size budget.
 */

/** A message waiting in the queue */
export type ChatQueuedMessage = { id: string; text: string };
/** What changed in the queue: one added, edited, removed, moved, or taken off to be sent */
export type ChatQueuedChangeKind = "add" | "edit" | "remove" | "move" | "send";
/** tc-queued-change: the queue now, what changed, and the message it changed */
export type ChatQueuedChange = { queued: ChatQueuedMessage[]; change: ChatQueuedChangeKind; message: ChatQueuedMessage };

/** What the queue needs from the composer */
export type ComposerQueueHost = {
  queued: () => ChatQueuedMessage[];
  /** Fires tc-queued-change (cancelable); true when the composer may keep the new queue */
  change: (detail: ChatQueuedChange) => boolean;
  setQueued: (next: ChatQueuedMessage[]) => void;
  /** Sends a message through tc-send / onSend; `interrupt` when it cuts the reply short */
  deliver: (text: string, interrupt: boolean) => void;
  say: (text: string) => void;
  update: () => void;
  /** The composer's element, to find the chips' buttons */
  root: () => HTMLElement;
};

let ids = 0;

// Lucide icons (ISC): pencil, arrow-up, arrow-down, x, corner-down-left
const glyph = (d: TemplateResult) => html`<svg class="ui-chat-composer__q-glyph" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  edit: svg`<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"></path>`,
  up: svg`<path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path>`,
  down: svg`<path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path>`,
  x: svg`<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>`,
  now: svg`<path d="m9 10-5 5 5 5"></path><path d="M20 4v7a4 4 0 0 1-4 4H4"></path>`,
};

export class ComposerQueue {
  /** The message being edited, and what's typed */
  editing: string | null = null;
  draft = "";
  constructor(private host: ComposerQueueHost) {}

  private commit(next: ChatQueuedMessage[], change: ChatQueuedChangeKind, message: ChatQueuedMessage) {
    if (this.host.change({ queued: next, change, message })) this.host.setQueued(next);
  }

  add(text: string) {
    const message = { id: `queued-${++ids}`, text };
    const queued = this.host.queued();
    this.commit([...queued, message], "add", message);
    this.host.say(`Queued: ${text}. It's sent when the reply finishes.`);
  }

  private remove(m: ChatQueuedMessage) {
    this.commit(
      this.host.queued().filter((q) => q.id !== m.id),
      "remove",
      m,
    );
    this.host.say(`Removed from the queue: ${m.text}`);
  }

  private move(m: ChatQueuedMessage, by: -1 | 1) {
    const list = [...this.host.queued()];
    const i = list.findIndex((q) => q.id === m.id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this.commit(list, "move", m);
    this.host.say(`Moved to ${j + 1} of ${list.length}`);
    const key = `${by < 0 ? "up" : "down"}:${m.id}`;
    // Focus stays on the button that was pressed, or the other one when it reached the end
    void Promise.resolve().then(() => {
      const root = this.host.root();
      const at = root.querySelector<HTMLButtonElement>(`[data-q="${key}"]:not([disabled])`) ?? root.querySelector<HTMLButtonElement>(`[data-q="${by < 0 ? "down" : "up"}:${m.id}"]`);
      at?.focus();
    });
  }

  /** Takes a message off the queue and sends it */
  send(m: ChatQueuedMessage, interrupt: boolean) {
    this.commit(
      this.host.queued().filter((q) => q.id !== m.id),
      "send",
      m,
    );
    this.host.deliver(m.text, interrupt);
  }

  /** The reply finished: the first queued message goes */
  next() {
    const first = this.host.queued()[0];
    if (first) this.send(first, false);
  }

  private startEdit(m: ChatQueuedMessage) {
    this.editing = m.id;
    this.draft = m.text;
    this.host.update();
    void Promise.resolve().then(() => this.host.root().querySelector<HTMLInputElement>(".ui-chat-composer__q-input")?.focus());
  }

  private endEdit(save: boolean) {
    const id = this.editing;
    if (!id) return;
    this.editing = null;
    const m = this.host.queued().find((q) => q.id === id);
    const text = this.draft.trim();
    if (save && m && text && text !== m.text) {
      const edited = { ...m, text };
      this.commit(
        this.host.queued().map((q) => (q.id === id ? edited : q)),
        "edit",
        edited,
      );
    } else this.host.update();
    void Promise.resolve().then(() => this.host.root().querySelector<HTMLButtonElement>(`[data-q="edit:${id}"]`)?.focus());
  }

  private onEditKey = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.endEdit(e.key === "Enter");
    }
  };

  private onChipKey(e: KeyboardEvent, m: ChatQueuedMessage) {
    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown") || e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    this.move(m, e.key === "ArrowUp" ? -1 : 1);
  }

  render(interruptLabel: string): TemplateResult | typeof nothing {
    const queued = this.host.queued();
    if (!queued.length) return nothing;
    const n = queued.length;
    const btn = (kind: string, m: ChatQueuedMessage, label: string, icon: TemplateResult, run: () => void, disabled = false) =>
      html`<button type="button" class="ui-chat-composer__q-btn" data-q=${`${kind}:${m.id}`} aria-label=${label} title=${label} ?disabled=${disabled} @click=${run}>${icon}</button>`;
    return html`<div class="ui-chat-composer__queue">
      <div class="ui-chat-composer__q-head" aria-hidden="true">Queued <span class="ui-chat-composer__q-count">${n}</span></div>
      ${queuedNotes({
        ui: "chat-composer-q",
        listClass: "ui-chat-composer__q-list",
        label: `Queued messages, ${n}`,
        notes: queued,
        key: (m) => m.id,
        numbered: true,
        text: (m) => m.text,
        track: (m) => (m.id === this.editing ? "editing" : "queued"),
        actions: (m, i) => {
          if (m.id === this.editing)
            return html`<input
              class="ui-chat-composer__q-input"
              aria-label=${`Edit queued message ${i + 1}`}
              .value=${live(this.draft)}
              @input=${(e: Event) => (this.draft = (e.target as HTMLInputElement).value)}
              @keydown=${this.onEditKey}
              @blur=${() => this.editing === m.id && this.endEdit(true)}
            />`;
          return html`<span class="ui-chat-composer__q-acts" @keydown=${(e: KeyboardEvent) => this.onChipKey(e, m)}
            >${btn("up", m, `Move up: “${m.text}”`, glyph(ICONS.up), () => this.move(m, -1), i === 0)}${btn("down", m, `Move down: “${m.text}”`, glyph(ICONS.down), () => this.move(m, 1), i === n - 1)}${btn(
              "edit",
              m,
              `Edit: “${m.text}”`,
              glyph(ICONS.edit),
              () => this.startEdit(m),
            )}<button type="button" class="ui-chat-composer__q-now" data-q=${`now:${m.id}`} aria-label=${`${interruptLabel}: “${m.text}”`} @click=${() => this.send(m, true)}>
              ${glyph(ICONS.now)}<span aria-hidden="true">${interruptLabel}</span>
            </button></span
          >`;
        },
        remove: {
          label: (m) => `Remove “${m.text}”`,
          icon: glyph(ICONS.x),
          fallback: () => [this.host.root().querySelector("textarea")],
          onRemove: (m) => this.remove(m),
        },
      })}
    </div>`;
  }
}

/** The queue's styles, and the end of the composer's own (Tools chips, temporary chat) */
export const composerQueueCss = /* css */ `
/* ---------- Queue: messages sent while the reply is still coming ---------- */
.ui-chat-composer__queue { display: grid; gap: var(--tc-space-1-5); margin: 0 0 var(--tc-space-2); font-family: var(--tc-font-sans); }
.ui-chat-composer__q-head { display: flex; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-caption-font-size); font-weight: var(--tc-caption-font-weight); line-height: var(--tc-caption-line-height); letter-spacing: var(--tc-caption-tracking); text-transform: var(--tc-caption-transform); color: var(--tc-caption-color); }
.ui-chat-composer__q-count { display: inline-grid; place-items: center; min-width: var(--tc-pill-h); height: var(--tc-pill-h); padding: 0 var(--tc-pill-px); border-radius: var(--tc-pill-radius); background: var(--tc-fill-default); font-size: var(--tc-pill-font-size); font-weight: var(--tc-pill-font-weight); color: var(--tc-text-secondary); letter-spacing: normal; text-transform: none; }
.ui-chat-composer__q-list { display: grid; gap: var(--tc-space-1); margin: 0; padding: 0; list-style: none; }
.ui-chat-composer-q__chip-x, .ui-chat-composer__q-btn, .ui-chat-composer__q-now { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
li.ui-chat-composer-q__chip { display: flex; align-items: center; gap: var(--tc-space-1); min-height: var(--tc-control-h-md); padding: var(--tc-space-0-5) var(--tc-space-0-5) var(--tc-space-0-5) var(--tc-space-2); border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); color: var(--tc-text-primary); }
.ui-chat-composer-q__chip-n { display: inline-grid; flex: none; place-items: center; width: var(--tc-pill-h); height: var(--tc-pill-h); border-radius: var(--tc-radius-full); background: var(--tc-fill-default); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); font-variant-numeric: tabular-nums; color: var(--tc-text-muted); }
.ui-chat-composer-q__chip-text { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
li.ui-chat-composer-q__chip[data-track="editing"] .ui-chat-composer-q__chip-text { display: none; }
.ui-chat-composer__q-acts { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-0-5); }
.ui-chat-composer__q-btn, .ui-chat-composer-q__chip-x { display: grid; flex: none; place-items: center; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-chat-composer__q-btn:hover:not([disabled]), .ui-chat-composer-q__chip-x:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-chat-composer__q-btn[disabled] { color: var(--tc-text-disabled); cursor: default; }
.ui-chat-composer__q-now { display: inline-flex; flex: none; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); padding: 0 var(--tc-control-px-sm); border-radius: var(--tc-control-radius-sm); font-size: var(--tc-control-font-size); font-weight: var(--tc-control-font-weight); color: var(--tc-action-ghost-fg); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-chat-composer__q-now:hover { background: var(--tc-accent-subtle); color: var(--tc-accent-text); }
.ui-chat-composer__q-glyph { display: block; flex: none; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ui-chat-composer__q-input { flex: 1; min-width: 0; height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-space-2); border: 0; border-radius: var(--tc-field-radius); background: var(--tc-field-bg); box-shadow: var(--tc-field-shadow-focus); font: inherit; color: var(--tc-text-primary); outline: none; }
:is(.ui-chat-composer__q-btn, .ui-chat-composer__q-now, .ui-chat-composer-q__chip-x):focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
@container (max-width: 400px) {
  .ui-chat-composer__q-now > span { display: none; }
}
@media (forced-colors: active) {
  li.ui-chat-composer-q__chip { outline: var(--tc-hairline) solid CanvasText; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-chat-composer__q-btn, .ui-chat-composer__q-now, .ui-chat-composer-q__chip-x { transition: none; }
}
/* ---------- Tools: the menu's switches and the chosen tools' chips ---------- */
.ui-chat-composer__chip { min-width: 0; max-width: 100%; border-radius: var(--tc-radius-full); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-chat-composer__chip .ui-chat-composer__tool-icon { width: 14px; height: 14px; }
.ui-chat-composer__chip-icon { display: inline-flex; flex: none; }
.ui-chat-composer__chip-icon > * { width: 16px; height: 16px; }
.ui-chat-composer__chip-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-chat-composer__chip { background: var(--tc-accent-subtle); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-status-info-border); }
:where([data-look="standard"], [data-look="standard"] *).ui-chat-composer__chip .ui-chat-composer__chip-icon { color: var(--tc-accent-text); }
:where([data-look="clean"], [data-look="clean"] *).ui-chat-composer__chip { background: var(--tc-surface-control); box-shadow: var(--tc-shadow-raised); }
:where([data-look="clean"], [data-look="clean"] *).ui-chat-composer__chip .ui-chat-composer__chip-icon { color: var(--tc-accent); }
.ui-chat-composer__tool-item { height: auto; min-height: var(--tc-menu-item-h); padding-block: var(--tc-space-1-5); }
.ui-chat-composer__pop[data-panel="tools"] { min-width: 240px; max-width: min(320px, calc(100vw - var(--tc-space-4))); }
.ui-chat-composer__tool-item-icon { display: inline-flex; flex: none; color: var(--tc-icon-muted); }
.ui-chat-composer__tool-item-icon > * { width: 16px; height: 16px; }
.ui-chat-composer__tool-item-text { display: grid; flex: 1 1 auto; min-width: 0; }
.ui-chat-composer__tool-item-name { color: var(--tc-text-primary); }
.ui-chat-composer__tool-item-desc { font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-normal); color: var(--tc-text-muted); }
.ui-chat-composer__tool-item-check { display: inline-flex; flex: none; color: var(--tc-accent); visibility: hidden; }
.ui-chat-composer__tool-item[aria-checked="true"] .ui-chat-composer__tool-item-check { visibility: visible; }

/* ---------- Temporary chat: the toggle with its tooltip, the line above the composer and the dashed edge ---------- */
.ui-chat-composer__temp-btn { position: relative; margin-left: auto; }
.ui-chat-composer__page ~ .ui-chat-composer__temp-btn { margin-left: 0; }
.ui-chat-composer__extras .ui-chat-composer__temp-btn { width: var(--tc-control-h-sm); padding: 0; justify-content: center; }
.ui-chat-composer__temp-btn[aria-pressed="true"] { background: var(--tc-fill-selected); color: var(--tc-text-primary); }
.ui-chat-composer__temp-btn[aria-pressed="true"] .ui-chat-composer__tool-icon { color: var(--tc-text-primary); }
.ui-chat-composer__tip { position: absolute; right: 0; bottom: calc(100% + var(--tc-space-1)); z-index: var(--tc-z-dropdown); width: max-content; max-width: min(280px, 80vw); padding: var(--tc-tooltip-py) var(--tc-tooltip-px); border-radius: var(--tc-tooltip-radius); background: var(--tc-tooltip-bg); color: var(--tc-tooltip-fg); font-family: var(--tc-font-sans); font-size: var(--tc-tooltip-font-size); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); white-space: normal; text-align: left; pointer-events: none; visibility: hidden; opacity: 0; transform: translateY(2px); transition: opacity var(--tc-duration-fast) var(--tc-ease-standard), transform var(--tc-duration-base) var(--tc-ease-move), visibility 0s linear var(--tc-duration-base); }
.ui-chat-composer__temp-btn:focus-visible:not([data-hush]) .ui-chat-composer__tip { visibility: visible; opacity: 1; transform: none; transition-delay: 0ms; }
@media (hover: hover) {
  .ui-chat-composer__temp-btn:hover:not([data-hush]) .ui-chat-composer__tip { visibility: visible; opacity: 1; transform: none; transition-delay: var(--tc-duration-slower); }
}
.ui-chat-composer__temp { display: flex; align-items: center; gap: var(--tc-space-1-5); margin: 0 0 var(--tc-space-2); font-family: var(--tc-font-sans); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); color: var(--tc-text-secondary); }
.ui-chat-composer__temp .ui-chat-composer__tool-icon { color: var(--tc-icon-muted); }
.ui-chat-composer__temp-name { font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); }
:where([data-look="standard"], [data-look="standard"] *).ui-chat-composer__body[data-temporary] .ui-chat-composer__card { border-style: dashed; border-width: max(1px, var(--tc-hairline)); border-color: var(--tc-border-control-hover); }
:where([data-look="clean"], [data-look="clean"] *).ui-chat-composer__body[data-temporary] { outline: max(1px, var(--tc-hairline)) dashed var(--tc-border-control-hover); outline-offset: -1px; }
@media (prefers-reduced-motion: reduce) { .ui-chat-composer__tip { transition: none; } }
`;
