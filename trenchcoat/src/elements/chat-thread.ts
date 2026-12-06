import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import "./chat-message";
import type { ChatAttachment, ChatMessageLabels, ChatMessageStatus, ChatSender } from "./chat-message";
import "./unread-divider";
import { TcElement } from "./internal/base";
import { ChatClock, chatDay, dayStart, defaultChatTimeLabels, type ChatTimeLabels } from "./internal/chat-clock";

/*
 * <tc-chat-thread> – the scrolling conversation: the box the messages sit in, which keeps up with them.
 *   · messages come as `messages` data, drawn as <tc-chat-message> with a date line between days and consecutive
 *     messages from one author grouped – or as the element's own children (any elements), for a page that draws its own
 *   · while the reader is at the bottom it stays there as messages arrive and stream in; once they scroll up it stays
 *     where they are, and a "Jump to latest · 3 new" pill floats at the bottom until they're back
 *   · `unread-from` (a message id) puts a <tc-unread-divider> before that message, which brings itself into view
 *   · with `has-earlier`, "Load earlier messages" at the top fires tc-load-earlier (cancelable; not prevented, it shows
 *     Loading… until messages arrive above). What was on screen stays put when they do
 *   · empty, it says so
 * The thread is a `log`: a screen reader hears new messages politely. It takes focus, and PageUp, PageDown, Home and
 * End scroll it. Standard: messages on a gray tray. Clean: a white card.
 *
 *   <tc-chat-thread style="height: 420px" .messages=${[…]}></tc-chat-thread>
 */

/** One message as data */
export type ChatThreadMessage = {
  id: string;
  /** Who sent it; "assistant" when left out */
  sender?: ChatSender;
  author?: string;
  avatar?: string;
  text?: string;
  /** When it was sent, in epoch ms */
  time?: number;
  status?: ChatMessageStatus;
  attachments?: ChatAttachment[];
  streaming?: boolean;
  align?: "start" | "end";
};
/** tc-load-earlier: the id of the earliest message shown, when there is one */
export type ChatThreadLoadEarlier = { before: string | undefined };
export type ChatThreadLabels = ChatTimeLabels & {
  /** The thread's name for screen readers */
  log: string;
  /** The pill */
  jump: string;
  /** After the pill's words when messages arrived: "{count} new" */
  newCount: string;
  /** The button at the top */
  loadEarlier: string;
  /** While earlier messages load */
  loadingEarlier: string;
  /** When they couldn't be loaded */
  earlierFailed: string;
  /** Beside earlierFailed */
  tryAgain: string;
  /** No messages */
  empty: string;
};
export const defaultChatThreadLabels: ChatThreadLabels = {
  ...defaultChatTimeLabels,
  log: "Conversation",
  jump: "Jump to latest",
  newCount: "{count} new",
  loadEarlier: "Load earlier messages",
  loadingEarlier: "Loading earlier messages…",
  earlierFailed: "Couldn't load earlier messages.",
  tryAgain: "Try again",
  empty: "No messages yet",
};

/** How close to the bottom counts as at the bottom, in px */
const NEAR = 24;
/** Messages from one author closer than this are grouped */
const GROUP_MS = 5 * 60_000;

const isItem = (n: Node): n is HTMLElement => n instanceof HTMLElement && !n.hasAttribute("data-cthd-part");

/**
 * A scrolling chat conversation that stays at the latest message while the reader is there, with a Jump to latest
 * pill, an unread line, Load earlier and date lines.
 * @tag tc-chat-thread
 * @fires tc-load-earlier - Load earlier messages was pressed ({ before }: ChatThreadLoadEarlier); cancelable – prevented, the element doesn't show Loading… itself
 */
export class TcChatThread extends TcElement {
  static override ui = "cthd";

  /** The messages, oldest first, drawn as chat messages; leave it empty to show the element's children instead */
  @property({ attribute: false }) accessor messages: ChatThreadMessage[] = [];
  /** The id of the first unread message: an unread line goes before it */
  @property({ attribute: "unread-from" }) accessor unreadFrom: string | undefined = undefined;
  /** There are earlier messages to load: shows Load earlier messages at the top */
  @property({ type: Boolean, attribute: "has-earlier" }) accessor hasEarlier = false;
  /** Earlier messages are loading */
  @property({ type: Boolean, attribute: "loading-earlier", reflect: true }) accessor loadingEarlier = false;
  /** Loading earlier messages failed: says so, with Try again */
  @property({ type: Boolean, attribute: "earlier-failed" }) accessor earlierFailed = false;
  /** The current time in epoch ms; leave it out and the thread keeps its own clock */
  @property({ type: Number }) accessor now: number | undefined = undefined;
  /** Formats times and dates */
  @property() accessor locale: string | undefined = undefined;
  /** The thread's name for screen readers; "Conversation" by default */
  @property() accessor label: string | undefined = undefined;
  /** Rename the thread's words */
  @property({ attribute: false }) accessor labels: Partial<ChatThreadLabels> = {};
  /** Rename the messages' words */
  @property({ attribute: false }) accessor messageLabels: Partial<ChatMessageLabels> = {};

  /** @internal Following the latest message */
  @state() accessor stuck = true;
  /** @internal Messages that arrived while the reader was scrolled up */
  @state() accessor newCount = 0;
  /** @internal The thread is taller than its box */
  @state() accessor overflows = false;
  /** @internal The page put its own elements in the thread */
  @state() accessor hasChildren = false;

  private readonly clock = new ChatClock(this, () => this.messages.length > 0 && this.now === undefined && this.isConnected);
  private mo: MutationObserver | null = null;
  private ro: ResizeObserver | null = null;
  private anchor: { el: HTMLElement; offset: number } | null = null;
  private lastItem: Element | null = null;
  private ready = false;
  /** Loading… was set by the element itself, so it also clears it */
  private autoLoading = false;

  private get words(): ChatThreadLabels {
    return { ...defaultChatThreadLabels, ...this.labels };
  }
  /** At the latest message, following new ones */
  get atLatest() {
    return this.stuck;
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("tabindex")) this.tabIndex = 0;
    this.addEventListener("scroll", this.onScroll, { passive: true });
    this.addEventListener("keydown", this.onKey);
    this.mo = new MutationObserver((records) => this.onMutations(records));
    this.mo.observe(this, { childList: true, subtree: true, characterData: true });
    this.ro = new ResizeObserver(() => this.follow());
    this.watchItems();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("scroll", this.onScroll);
    this.removeEventListener("keydown", this.onKey);
    this.mo?.disconnect();
    this.ro?.disconnect();
    this.mo = this.ro = null;
    this.ready = false;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (changed.has("messages") && this.autoLoading && this.loadingEarlier) {
      const before = changed.get("messages") as ChatThreadMessage[] | undefined;
      if (before && before[0]?.id !== this.messages[0]?.id) {
        this.loadingEarlier = false;
        this.autoLoading = false;
      }
    }
    if (changed.has("loadingEarlier") && !this.loadingEarlier) this.autoLoading = false;
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    if (!this.hasAttribute("role") || this.hasAttribute("data-cthd-role")) {
      this.setAttribute("role", "log");
      this.setAttribute("data-cthd-role", "");
      this.setAttribute("aria-live", "polite");
    }
    this.setAttribute("aria-label", this.label ?? this.words.log);
    this.setAttribute("aria-busy", this.loadingEarlier ? "true" : "false");
  }

  protected override firstUpdated(changed: PropertyValues<this>) {
    super.firstUpdated(changed);
    // An unread line brings itself into view; without one the thread opens at the latest message
    this.stuck = !this.unreadFrom && !this.querySelector("tc-unread-divider");
    this.lastItem = this.lastItemNow();
    this.hasChildren = this.childItems().length > 0;
    void this.updateComplete.then(() => {
      if (this.stuck) this.scrollTop = this.scrollHeight;
      this.measure();
      this.ready = true;
    });
  }

  /** The page's own elements in the thread (not the ones it draws from `messages`) */
  private childItems() {
    return [...this.children].filter((c) => isItem(c) && !c.hasAttribute("data-cthd-msg"));
  }
  private items() {
    return [...this.children].filter(isItem);
  }
  private lastItemNow() {
    const all = this.items().filter((c) => c.localName !== "tc-unread-divider");
    return all[all.length - 1] ?? null;
  }

  private watchItems() {
    if (!this.ro) return;
    this.ro.disconnect();
    for (const c of this.children) this.ro.observe(c);
  }

  private onMutations(records: MutationRecord[]) {
    let added = 0;
    let earlier = false;
    let structure = false;
    for (const r of records) {
      if (r.target !== this || r.type !== "childList") continue;
      structure = true;
      for (const n of r.addedNodes) {
        if (!isItem(n) || n.localName === "tc-unread-divider") continue;
        // Before the last message there was: earlier history, not news
        if (this.lastItem?.isConnected && n.compareDocumentPosition(this.lastItem) & Node.DOCUMENT_POSITION_FOLLOWING) earlier = true;
        else added++;
      }
    }
    if (structure) {
      this.watchItems();
      this.lastItem = this.lastItemNow();
      this.hasChildren = this.childItems().length > 0;
      if (earlier && this.autoLoading && this.loadingEarlier) {
        this.loadingEarlier = false;
        this.autoLoading = false;
      }
      if (this.ready && added && !this.stuck) this.newCount += added;
    }
    this.follow();
  }

  /** Content changed: keep following the latest message, or keep what the reader was looking at where it was */
  private follow() {
    if (!this.ready) return;
    if (this.stuck) {
      if (this.scrollHeight - this.scrollTop - this.clientHeight > 0.5) this.scrollTop = this.scrollHeight;
    } else if (this.anchor?.el.isConnected) {
      const top = this.anchor.el.offsetTop - this.anchor.offset;
      if (Math.abs(this.scrollTop - top) > 0.5) this.scrollTop = top;
    }
    this.measure();
  }

  private measure() {
    this.overflows = this.scrollHeight > this.clientHeight + NEAR;
  }

  private onScroll = () => {
    if (!this.ready) return;
    const near = this.scrollHeight - this.scrollTop - this.clientHeight <= NEAR;
    this.stuck = near;
    if (near) this.newCount = 0;
    this.measure();
    // What the reader is looking at: the first item still showing at the top
    const top = this.scrollTop;
    const el = this.items().find((c) => c.offsetTop + c.offsetHeight > top);
    this.anchor = el ? { el, offset: el.offsetTop - top } : null;
  };

  private onKey = (e: KeyboardEvent) => {
    if (e.target !== this || e.altKey || e.ctrlKey || e.metaKey) return;
    const page = Math.max(this.clientHeight * 0.9, NEAR);
    if (e.key === "PageDown") this.scrollTop += page;
    else if (e.key === "PageUp") this.scrollTop -= page;
    else if (e.key === "Home") this.scrollTop = 0;
    else if (e.key === "End") this.scrollToLatest(false);
    else return;
    e.preventDefault();
  };

  /** Scrolls to the latest message and follows new ones again; `focus` (default) puts focus on the thread */
  scrollToLatest(focus = true) {
    // At once, not smoothly: a smooth scroll would race the messages still streaming in
    this.scrollTop = this.scrollHeight;
    this.stuck = true;
    this.newCount = 0;
    if (focus) this.focus({ preventScroll: true });
  }

  /** Asks for earlier messages: fires tc-load-earlier and, unless prevented, shows Loading… */
  loadEarlier() {
    if (this.loadingEarlier) return;
    if (!this.emit<ChatThreadLoadEarlier>("tc-load-earlier", { before: this.messages[0]?.id }, { cancelable: true })) return;
    this.earlierFailed = false;
    this.loadingEarlier = true;
    this.autoLoading = true;
  }

  private renderTop() {
    if (!this.hasEarlier && !this.earlierFailed) return nothing;
    const w = this.words;
    if (this.earlierFailed && !this.loadingEarlier)
      return html`<div class="ui-cthd__top" data-cthd-part>
        <span class="ui-cthd__error">${w.earlierFailed}</span>
        <button type="button" class="ui-cthd__more" @click=${() => this.loadEarlier()}>${w.tryAgain}</button>
      </div>`;
    return html`<div class="ui-cthd__top" data-cthd-part>
      <button type="button" class="ui-cthd__more" aria-disabled=${this.loadingEarlier ? "true" : "false"} @click=${() => this.loadEarlier()}>
        ${this.loadingEarlier ? html`<span class="ui-cthd__spin" aria-hidden="true"></span>${w.loadingEarlier}` : w.loadEarlier}
      </button>
    </div>`;
  }

  private renderMessages() {
    const list = this.messages;
    if (!list.length) return nothing;
    const now = this.now ?? this.clock.value;
    const w = this.words;
    const unreadAt = this.unreadFrom ? list.findIndex((m) => m.id === this.unreadFrom) : -1;
    return repeat(
      list,
      (m) => m.id,
      (m, i) => {
        const prev = list[i - 1];
        const newDay = m.time !== undefined && (!prev || prev.time === undefined || dayStart(prev.time) !== dayStart(m.time));
        const unread = i === unreadAt;
        const grouped =
          !!prev &&
          !newDay &&
          !unread &&
          (prev.sender ?? "assistant") === (m.sender ?? "assistant") &&
          (prev.author ?? "") === (m.author ?? "") &&
          prev.align === m.align &&
          (m.sender ?? "assistant") !== "system" &&
          (m.time === undefined || prev.time === undefined || m.time - prev.time < GROUP_MS);
        return html`${newDay ? html`<div class="ui-cthd__day" data-cthd-part><span>${chatDay(m.time!, now || m.time!, this.locale, w)}</span></div>` : nothing}${unread
            ? html`<tc-unread-divider data-cthd-part count=${list.length - i}></tc-unread-divider>`
            : nothing}<tc-chat-message
            data-cthd-msg
            message-id=${m.id}
            sender=${m.sender ?? "assistant"}
            author=${m.author ?? ""}
            .avatar=${m.avatar}
            .text=${m.text}
            .time=${m.time}
            .now=${now || undefined}
            .status=${m.status}
            .attachments=${m.attachments ?? []}
            .align=${m.align}
            ?streaming=${!!m.streaming}
            ?grouped=${grouped}
            .locale=${this.locale}
            .labels=${this.messageLabels}
          ></tc-chat-message>`;
      },
    );
  }

  protected override render() {
    const w = this.words;
    const empty = !this.messages.length && !this.hasChildren && !this.hasEarlier;
    const pill = !this.stuck && this.overflows;
    return html`${this.renderTop()}${this.renderMessages()}
      ${empty ? html`<div class="ui-cthd__empty" data-cthd-part>${w.empty}</div>` : nothing}
      <div class="ui-cthd__dock" data-cthd-part aria-live="off">
        ${pill
          ? html`<button type="button" class="ui-cthd__jump" @click=${() => this.scrollToLatest()}>
              <svg class="ui-cthd__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"></path><path d="m19 12-7 7-7-7"></path></svg
              >${w.jump}${this.newCount > 0 ? html`<span class="ui-cthd__count"> · ${w.newCount.replace("{count}", String(this.newCount))}</span>` : nothing}
            </button>`
          : nothing}
      </div>`;
  }

  static override css = /* css */ `
[data-ui="cthd"] {
  --tc-cthd-max-h: 32rem;
  --tc-cthd-pad: var(--tc-space-4);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: var(--tc-space-1);
  max-height: var(--tc-cthd-max-h);
  min-height: var(--tc-space-16);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  container-type: inline-size;
  padding: var(--tc-cthd-pad);
  outline: none;
  color: var(--tc-text-primary);
  font-family: var(--tc-font-sans);
}
:where([data-look="standard"], [data-look="standard"] *)[data-ui="cthd"] { --tc-cthd-pad: var(--tc-space-3) var(--tc-space-4); border-radius: var(--tc-tray-radius); background: var(--tc-surface-tray); }
:where([data-look="standard"], [data-look="standard"] *)[data-ui="cthd"] > [data-ui="cmsg"] { --tc-cmsg-bubble-bg: var(--tc-surface-on-tray); }
:where([data-look="clean"], [data-look="clean"] *)[data-ui="cthd"] { border-radius: var(--tc-card-radius); background: var(--tc-surface-raised); box-shadow: var(--tc-card-shadow); }
[data-ui="cthd"]:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
[data-ui="cthd"] > * { flex: none; }
[data-ui="cthd"] > .ui-cthd__dock { order: 1; }

.ui-cthd__top { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--tc-space-2); padding-bottom: var(--tc-space-2); color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); }
.ui-cthd__error { color: var(--tc-status-danger-fg); }
.ui-cthd__more { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-control-px-sm); border: 0; border-radius: var(--tc-control-radius-sm); background: var(--tc-action-secondary-bg); box-shadow: var(--tc-action-secondary-shadow); color: var(--tc-action-secondary-fg); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); cursor: pointer; }
.ui-cthd__more:hover { box-shadow: var(--tc-action-secondary-shadow-hover); }
.ui-cthd__more[aria-disabled="true"] { cursor: progress; color: var(--tc-text-secondary); }
.ui-cthd__more:focus-visible, .ui-cthd__jump:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-cthd__spin { width: var(--tc-space-3); height: var(--tc-space-3); border: var(--tc-focus-ring-width) solid var(--tc-fill-strong); border-top-color: var(--tc-text-secondary); border-radius: var(--tc-radius-full); animation: ui-cthd-spin var(--tc-duration-shimmer) linear infinite; }
@keyframes ui-cthd-spin { to { transform: rotate(1turn); } }

.ui-cthd__day { display: flex; align-items: center; gap: var(--tc-space-3); margin: var(--tc-space-3) 0 var(--tc-space-1); color: var(--tc-text-muted); font-size: var(--tc-font-size-xs); font-weight: var(--tc-font-weight-medium); line-height: var(--tc-line-height-tight); }
.ui-cthd__day::before, .ui-cthd__day::after { content: ""; flex: 1 1 0; border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-cthd__empty { margin: auto; padding: var(--tc-space-6) 0; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); text-align: center; }

/* The pill: a dock with no height that sticks to the bottom edge; the pill floats just above it */
.ui-cthd__dock { position: sticky; bottom: 0; z-index: 1; height: 0; margin-top: calc(-1 * var(--tc-space-1)); }
.ui-cthd__jump { position: absolute; bottom: var(--tc-space-1); left: 50%; translate: -50% 0; display: inline-flex; align-items: center; gap: var(--tc-space-1-5); height: var(--tc-control-h-sm); margin: 0; padding: 0 var(--tc-control-px-md); border: 0; border-radius: var(--tc-radius-full); background: var(--tc-surface-inverse); box-shadow: var(--tc-shadow-overlay); color: var(--tc-text-on-inverse); font: inherit; font-size: var(--tc-font-size-sm); font-weight: var(--tc-font-weight-medium); white-space: nowrap; cursor: pointer; animation: ui-cthd-rise var(--tc-duration-base) var(--tc-ease-move); }
.ui-cthd__jump:hover { background: var(--tc-surface-inverse-hover); }
.ui-cthd__jump:active { background: var(--tc-surface-inverse-active); }
.ui-cthd__count { color: inherit; }
.ui-cthd__icon { flex: none; width: var(--tc-space-4); height: var(--tc-space-4); fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@keyframes ui-cthd-rise { from { opacity: 0; translate: -50% var(--tc-space-2); } }

@media (prefers-reduced-motion: reduce) { .ui-cthd__jump, .ui-cthd__spin { animation: none; } }
@media (forced-colors: active) { .ui-cthd__jump { border: 1px solid ButtonText; } }
`;
}

if (!customElements.get("tc-chat-thread")) customElements.define("tc-chat-thread", TcChatThread);
declare global {
  interface HTMLElementTagNameMap {
    "tc-chat-thread": TcChatThread;
  }
}
