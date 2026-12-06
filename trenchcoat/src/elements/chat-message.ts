import { html, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { TcElement } from "./internal/base";
import { ChatClock, chatTime, chatTimeFull, defaultChatTimeLabels, fileSize, type ChatTimeLabels } from "./internal/chat-clock";
import { safeUrl } from "./internal/safe-url";
import { initials } from "./internal/util";

/*
 * <tc-chat-message> – one message in a conversation: who sent it, when, and what it says.
 *   · `sender` is user, assistant, system or tool. People's messages sit at the end of the line in a filled bubble;
 *     the assistant's sit at the start as plain text beside its avatar; a system note is a quiet centred line; a tool's
 *     output is a mono well. `align` moves a message to the other side – a second person in a group chat
 *   · the header has the author and the time: "Just now", "5 min. ago", "14:05", "Yesterday 14:05" … from its own
 *     clock (one shared by every message), or from `now`. `grouped` hides header and avatar for a message that follows
 *     one from the same author
 *   · the body is `text` (line breaks kept), or the element's children – one bubble per child element, so a page can
 *     pass rendered Markdown. Children with slot="actions" go under it: meant for <tc-message-actions>
 *   · `attachments` show as file chips, a link when there's a safe `href`
 *   · `status`: "sending" (a quiet "Sending…"), "sent" (a check), "failed" – "Not sent" with Retry, which fires
 *     tc-retry (cancelable; not prevented, it shows Sending… until the page sets `status` again)
 *   · `streaming` adds a blinking caret at the end of the text and marks the message busy for screen readers
 * Each message is an `article` named by its author and time. Both looks draw the same message; Standard's bubble is
 * rounder and its author bolder.
 *
 *   <tc-chat-message sender="user" author="Dana Ortiz" text="Can I book the confocal for Thursday?"></tc-chat-message>
 */

/** Who sent a message */
export type ChatSender = "user" | "assistant" | "system" | "tool";
/** Where a message is in getting sent */
export type ChatMessageStatus = "sending" | "sent" | "failed";
/** A file sent with a message */
export type ChatAttachment = {
  /** The file name */
  name: string;
  /** Its size in bytes */
  size?: number;
  /** A short type shown after the size: "PDF", "CSV" */
  type?: string;
  /** Where it opens; only http(s), mailto, relative and blob URLs are linked */
  href?: string;
};
/** tc-retry: the message to send again */
export type ChatMessageRetry = { messageId: string };
export type ChatMessageLabels = ChatTimeLabels & {
  /** The name for each sender when there's no `author` */
  user: string;
  assistant: string;
  system: string;
  tool: string;
  /** status "sending" */
  sending: string;
  /** status "sent" */
  sent: string;
  /** status "failed" */
  failed: string;
  /** The button on a failed message */
  retry: string;
  /** The attachments list's name */
  attachments: string;
  /** Said while the message is still arriving */
  writing: string;
};
export const defaultChatMessageLabels: ChatMessageLabels = {
  ...defaultChatTimeLabels,
  user: "You",
  assistant: "Assistant",
  system: "System",
  tool: "Tool",
  sending: "Sending…",
  sent: "Sent",
  failed: "Not sent",
  retry: "Retry",
  attachments: "Attachments",
  writing: "still writing",
};

/* Icons after Lucide (ISC): check, clock, circle-alert, file, paperclip */
const ICONS = {
  check: svg`<path d="M20 6 9 17l-5-5"/>`,
  clock: svg`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  alert: svg`<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>`,
  file: svg`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>`,
  retry: svg`<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>`,
};
const icon = (d: TemplateResult) => html`<svg class="ui-cmsg__icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

let instances = 0;

/**
 * One chat message: author, time, the text or rendered content, file chips, a sending status with Retry, and a slot
 * for message actions.
 * @tag tc-chat-message
 * @fires tc-retry - Retry was pressed on a failed message ({ messageId }: ChatMessageRetry); cancelable – prevented, it stays "Not sent"
 */
export class TcChatMessage extends TcElement {
  static override ui = "cmsg";

  /** Who sent it: "user", "assistant" (default), "system" or "tool" */
  @property({ reflect: true }) accessor sender: ChatSender = "assistant";
  /** The author's name; leave it out and the sender's name is used ("You", "Assistant") */
  @property() accessor author = "";
  /** The author's picture (an image URL); leave it out for their initials */
  @property() accessor avatar: string | undefined = undefined;
  /** No avatar beside the message */
  @property({ type: Boolean, attribute: "hide-avatar" }) accessor hideAvatar = false;
  /** When it was sent, in epoch ms */
  @property({ type: Number }) accessor time: number | undefined = undefined;
  /** The current time in epoch ms; leave it out and the message keeps its own clock */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** The message's id, passed back with tc-retry */
  @property({ attribute: "message-id" }) accessor messageId = "";
  /** The message as plain text; line breaks are kept. Leave it out to show the element's children instead */
  @property() accessor text: string | undefined = undefined;
  /** Files sent with it */
  @property({ attribute: false }) accessor attachments: ChatAttachment[] = [];
  /** Where it is in getting sent: "sending", "sent" or "failed"; leave it out to show nothing */
  @property({ reflect: true }) accessor status: ChatMessageStatus | undefined = undefined;
  /** Follows a message from the same author: no header and no avatar */
  @property({ type: Boolean, reflect: true }) accessor grouped = false;
  /** Which side it sits on: "start" or "end"; leave it out for the sender's side (people at the end) */
  @property({ reflect: true }) accessor align: "start" | "end" | undefined = undefined;
  /** Still arriving: a caret at the end, and busy for screen readers */
  @property({ type: Boolean, reflect: true }) accessor streaming = false;
  /** Formats the time and file sizes */
  @property() accessor locale: string | undefined = undefined;
  /** Rename the words */
  @property({ attribute: false }) accessor labels: Partial<ChatMessageLabels> = {};

  /** @internal Retry was pressed and not prevented: shows Sending… until `status` changes */
  @state() accessor retrying = false;

  private readonly uid = `tc-cmsg-${++instances}`;
  private readonly clock = new ChatClock(this, () => this.time !== undefined && this.now === undefined && this.isConnected);

  private get words(): ChatMessageLabels {
    return { ...defaultChatMessageLabels, ...this.labels };
  }
  /** The side it sits on: "start", "end" or "center" (system notes) */
  get side(): "start" | "end" | "center" {
    if (this.sender === "system") return "center";
    return this.align ?? (this.sender === "user" ? "end" : "start");
  }
  private get shownStatus(): ChatMessageStatus | undefined {
    return this.retrying ? "sending" : this.status;
  }
  private get name() {
    return this.author || this.words[this.sender] || this.words.assistant;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("status") && changed.get("status") !== undefined) this.retrying = false;
    if (this.dataset.side !== this.side) this.dataset.side = this.side;
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    if (!this.hasAttribute("role") || this.hasAttribute("data-cmsg-role")) {
      this.setAttribute("role", "article");
      this.setAttribute("data-cmsg-role", "");
      this.setAttribute("aria-labelledby", `${this.uid}-who`);
    }
    if (this.streaming) this.setAttribute("aria-busy", "true");
    else this.removeAttribute("aria-busy");
  }

  /** Sends it again: fires tc-retry and, unless prevented, shows Sending… */
  retry() {
    if (!this.emit<ChatMessageRetry>("tc-retry", { messageId: this.messageId }, { cancelable: true })) return;
    this.retrying = true;
  }

  private renderAvatar() {
    if (this.grouped || this.hideAvatar || this.side !== "start") return nothing;
    const src = safeUrl(this.avatar);
    const agent = this.sender === "assistant" || this.sender === "tool";
    return html`<span class="ui-cmsg__avatar" data-cmsg-part ?data-agent=${agent} aria-hidden="true"
      >${src ? html`<img class="ui-cmsg__img" src=${src} alt="" />` : initials(this.name) || "?"}</span
    >`;
  }

  private renderTime(compact = false) {
    if (this.time === undefined || !Number.isFinite(this.time)) return nothing;
    const now = this.now ?? this.clock.value;
    const w = this.words;
    const words = chatTime(this.time, now || this.time, this.locale, w);
    return html`<time class=${compact ? "ui-cmsg__time ui-cmsg__time--compact" : "ui-cmsg__time"} datetime=${new Date(this.time).toISOString()} title=${chatTimeFull(this.time, this.locale)}>${words}</time>`;
  }

  private renderHead() {
    const name = this.name;
    // The article's name: who and when, also for a grouped message whose header doesn't show
    const who = html`<span class="ui-cmsg__sr" id=${`${this.uid}-who`}>${name}${this.time !== undefined ? html`, ${chatTimeFull(this.time, this.locale)}` : nothing}${this.streaming ? `, ${this.words.writing}` : nothing}</span>`;
    if (this.grouped || this.sender === "system") return html`<div class="ui-cmsg__head" data-cmsg-part hidden>${who}</div>`;
    return html`<div class="ui-cmsg__head" data-cmsg-part>
      ${who}<span class="ui-cmsg__author" aria-hidden="true">${name}</span><span aria-hidden="true">${this.renderTime()}</span>
    </div>`;
  }

  private renderFiles() {
    if (!this.attachments.length) return nothing;
    return html`<ul class="ui-cmsg__files" data-cmsg-part aria-label=${this.words.attachments}>
      ${this.attachments.map((a) => {
        const href = safeUrl(a.href);
        const meta = [a.size !== undefined ? fileSize(a.size, this.locale) : "", a.type ?? ""].filter(Boolean).join(" · ");
        const inner = html`${icon(ICONS.file)}<span class="ui-cmsg__file-name">${a.name}</span>${meta ? html`<span class="ui-cmsg__file-meta">${meta}</span>` : nothing}`;
        return html`<li class="ui-cmsg__file-item">${href
          ? html`<a class="ui-cmsg__file" href=${href} target="_blank" rel="noopener noreferrer">${inner}</a>`
          : html`<span class="ui-cmsg__file">${inner}</span>`}</li>`;
      })}
    </ul>`;
  }

  private renderStatus() {
    const s = this.shownStatus;
    const w = this.words;
    // A system note's time goes on its own line, since it has no header
    const sysTime = this.sender === "system" && !this.grouped ? this.renderTime(true) : nothing;
    if (!s) return sysTime === nothing ? nothing : html`<div class="ui-cmsg__foot" data-cmsg-part>${sysTime}</div>`;
    return html`<div class="ui-cmsg__foot" data-cmsg-part data-status=${s}>
      ${sysTime}
      ${s === "failed"
        ? html`<span class="ui-cmsg__status ui-cmsg__status--failed">${icon(ICONS.alert)}${w.failed}</span>
            <button type="button" class="ui-cmsg__retry" @click=${() => this.retry()}>${icon(ICONS.retry)}${w.retry}</button>`
        : html`<span class="ui-cmsg__status" role=${ifDefined(s === "sending" ? "status" : undefined)}>${icon(s === "sent" ? ICONS.check : ICONS.clock)}${s === "sent" ? w.sent : w.sending}</span>`}
    </div>`;
  }

  protected override render() {
    const hasText = this.text !== undefined && this.text !== "";
    return html`${this.renderAvatar()}${this.renderHead()}
      ${hasText
        ? html`<div class="ui-cmsg__bubble" data-cmsg-part>${this.text}${this.streaming ? html`<span class="ui-cmsg__caret" aria-hidden="true"></span>` : nothing}</div>`
        : this.streaming
          ? html`<span class="ui-cmsg__caret ui-cmsg__caret--alone" data-cmsg-part aria-hidden="true"></span>`
          : nothing}
      ${this.renderFiles()}${this.renderStatus()}`;
  }

  static override css = /* css */ `
[data-ui="cmsg"] {
  --tc-cmsg-avatar: var(--tc-avatar-md);
  --tc-cmsg-gutter: var(--tc-space-2-5);
  --tc-cmsg-max: 85%;
  --tc-cmsg-bubble-bg: var(--tc-fill-default);
  --tc-cmsg-bubble-radius: var(--tc-radius-xl);
  --tc-cmsg-blink: 1.1s;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--tc-space-1);
  min-width: 0;
  padding: var(--tc-space-2) 0 0;
  color: var(--tc-text-primary);
  font-family: var(--tc-font-sans);
  font-size: var(--tc-font-size-md);
  line-height: var(--tc-line-height-normal);
}
:where([data-look="clean"], [data-look="clean"] *)[data-ui="cmsg"] { --tc-cmsg-bubble-radius: var(--tc-radius-lg); }
[data-ui="cmsg"][grouped] { padding-top: var(--tc-space-0-5); }
[data-ui="cmsg"][data-side="start"]:not([sender="system"]) { padding-inline-start: calc(var(--tc-cmsg-avatar) + var(--tc-cmsg-gutter)); }
[data-ui="cmsg"][data-side="start"][hide-avatar] { padding-inline-start: 0; }
[data-ui="cmsg"][data-side="end"] { align-items: flex-end; }
[data-ui="cmsg"][data-side="center"] { align-items: center; text-align: center; }
[data-ui="cmsg"] > * { order: 0; max-width: var(--tc-cmsg-max); min-width: 0; }
[data-ui="cmsg"] > .ui-cmsg__head, [data-ui="cmsg"] > .ui-cmsg__foot { max-width: 100%; }
[data-ui="cmsg"] > .ui-cmsg__caret--alone { order: 1; }
[data-ui="cmsg"] > .ui-cmsg__files { order: 2; }
[data-ui="cmsg"] > .ui-cmsg__foot { order: 3; }
[data-ui="cmsg"] > [slot="actions"] { order: 4; max-width: 100%; }

.ui-cmsg__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ui-cmsg__avatar { position: absolute; inset-inline-start: 0; top: var(--tc-space-2); display: grid; place-items: center; width: var(--tc-cmsg-avatar); height: var(--tc-cmsg-avatar); overflow: hidden; border-radius: var(--tc-radius-full); background: var(--tc-fill-strong); color: var(--tc-text-secondary); font-size: var(--tc-avatar-font-size); font-weight: var(--tc-avatar-font-weight); line-height: var(--tc-line-height-none); }
.ui-cmsg__avatar[data-agent] { border-radius: var(--tc-avatar-radius-agent); background: var(--tc-surface-inverse); color: var(--tc-text-on-inverse); }
.ui-cmsg__img { width: 100%; height: 100%; object-fit: cover; }

.ui-cmsg__head { display: flex; align-items: baseline; gap: var(--tc-space-2); min-height: var(--tc-cmsg-avatar); padding-top: var(--tc-space-0-5); }
.ui-cmsg__author { color: var(--tc-text-strong); font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-strong); line-height: var(--tc-line-height-normal); }
.ui-cmsg__time { color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); white-space: nowrap; }

/* The body: a bubble for people, plain text for the assistant, a well for tools, a quiet line for the system */
[data-ui="cmsg"] > .ui-cmsg__bubble { overflow-wrap: anywhere; white-space: pre-wrap; }
[data-ui="cmsg"] > :not([data-cmsg-part], [slot]) { overflow-wrap: anywhere; }
[data-ui="cmsg"][data-side="end"] > .ui-cmsg__bubble,
[data-ui="cmsg"][data-side="end"] > :not([data-cmsg-part], [slot]),
[data-ui="cmsg"][sender="user"] > .ui-cmsg__bubble,
[data-ui="cmsg"][sender="user"] > :not([data-cmsg-part], [slot]) { padding: var(--tc-space-2) var(--tc-space-3); border-radius: var(--tc-cmsg-bubble-radius); background: var(--tc-cmsg-bubble-bg); text-align: start; }
[data-ui="cmsg"][sender="tool"] > .ui-cmsg__bubble { padding: var(--tc-space-2) var(--tc-space-3); border-radius: var(--tc-radius-md); background: var(--tc-surface-sunken); box-shadow: var(--tc-shadow-sunken); color: var(--tc-text-secondary); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-snug); }
[data-ui="cmsg"][sender="system"] > .ui-cmsg__bubble { color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
[data-ui="cmsg"][sender="assistant"]:not([data-side="end"]) > .ui-cmsg__bubble { padding-top: 0; }

.ui-cmsg__caret { display: inline-block; width: 0.5em; height: 1em; margin-inline-start: var(--tc-space-0-5); vertical-align: text-bottom; border-radius: var(--tc-radius-2xs); background: currentColor; animation: ui-cmsg-blink var(--tc-cmsg-blink) steps(2, jump-none) infinite; }
.ui-cmsg__caret--alone { display: block; color: var(--tc-text-secondary); }
@keyframes ui-cmsg-blink { from { opacity: 1; } to { opacity: 0; } }

.ui-cmsg__files { display: flex; flex-wrap: wrap; gap: var(--tc-space-1-5); margin: 0; padding: 0; list-style: none; }
[data-ui="cmsg"][data-side="end"] .ui-cmsg__files { justify-content: flex-end; }
.ui-cmsg__file { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); max-width: 100%; min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2-5); border-radius: var(--tc-radius-md); background: var(--tc-surface-control); box-shadow: var(--tc-shadow-control); color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); text-decoration: none; }
a.ui-cmsg__file:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
a.ui-cmsg__file:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-cmsg__file-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-cmsg__file-meta { flex: none; color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); }

.ui-cmsg__foot { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tc-space-2); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
.ui-cmsg__status { display: inline-flex; align-items: center; gap: var(--tc-space-1); }
.ui-cmsg__status--failed { color: var(--tc-status-danger-fg); font-weight: var(--tc-font-weight-medium); }
.ui-cmsg__retry { display: inline-flex; align-items: center; gap: var(--tc-space-1); height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-control-px-sm); border: 0; border-radius: var(--tc-control-radius-sm); background: none; color: var(--tc-action-ghost-fg); font: inherit; font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); cursor: pointer; }
.ui-cmsg__retry:hover { background: var(--tc-action-ghost-bg-hover); }
.ui-cmsg__retry:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-cmsg__icon { flex: none; width: var(--tc-space-3-5); height: var(--tc-space-3-5); fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.ui-cmsg__file .ui-cmsg__icon { color: var(--tc-icon-muted); }

@container (max-width: 420px) { [data-ui="cmsg"] { --tc-cmsg-max: 100%; } }
@media (prefers-reduced-motion: reduce) { .ui-cmsg__caret { animation: none; } }
@media (forced-colors: active) { .ui-cmsg__caret { background: CanvasText; } .ui-cmsg__bubble { border: 1px solid CanvasText; } }
`;
}

if (!customElements.get("tc-chat-message")) customElements.define("tc-chat-message", TcChatMessage);
declare global {
  interface HTMLElementTagNameMap {
    "tc-chat-message": TcChatMessage;
  }
}
