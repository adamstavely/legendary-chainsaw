import type { ReactiveController, ReactiveControllerHost } from "lit";

type Host = ReactiveControllerHost & HTMLElement;

/**
 * Sets data-offscreen on the host while it's scrolled out of view and `active()` is true, so its CSS can pause
 * animations (`[data-offscreen] … { animation-play-state: paused }`). No re-render.
 */
export class OffScreenController implements ReactiveController {
  private io?: IntersectionObserver;

  constructor(
    private host: Host,
    private active: () => boolean = () => true,
  ) {
    host.addController(this);
  }

  hostUpdated() {
    const on = this.active();
    if (on && !this.io && typeof IntersectionObserver === "function") {
      this.io = new IntersectionObserver((entries) => this.host.toggleAttribute("data-offscreen", !entries[entries.length - 1].isIntersecting));
      this.io.observe(this.host);
    } else if (!on && this.io) this.hostDisconnected();
  }

  hostDisconnected() {
    this.io?.disconnect();
    this.io = undefined;
    this.host.removeAttribute("data-offscreen");
  }
}

/**
 * Moves ARIA attributes from the host to the control inside it. The host is a generic element, where aria-label and
 * friends aren't allowed; the inner control is what assistive technology reaches. Attributes set later (a framework
 * re-rendering) are moved too.
 */
const ariaControllers = new WeakMap<HTMLElement, AriaForwardController>();

/** The host no longer holds moved attributes, so native removal alone cannot clear the inner control. */
export function clearForwardedAria(host: HTMLElement, name: string) {
  ariaControllers.get(host)?.clear(name.toLowerCase());
}

export class AriaForwardController implements ReactiveController {
  static readonly ATTRS = ["aria-label", "aria-labelledby", "aria-describedby", "aria-description", "aria-controls", "aria-expanded", "aria-haspopup", "aria-pressed", "aria-current", "aria-keyshortcuts"];
  private mo?: MutationObserver;
  private forwarded = new Set<string>();

  constructor(
    private host: Host,
    private target: () => HTMLElement | null,
  ) {
    host.addController(this);
    ariaControllers.set(host, this);
  }

  clear(name: string) {
    if (!this.forwarded.delete(name)) return;
    this.target()?.removeAttribute(name);
  }

  private move = () => {
    const to = this.target();
    if (!to) return;
    for (const name of AriaForwardController.ATTRS) {
      const value = this.host.getAttribute(name);
      if (value === null) continue;
      to.setAttribute(name, value);
      this.forwarded.add(name);
      // Bypass the public removal hook: this is a move, not a caller clearing the attribute.
      HTMLElement.prototype.removeAttribute.call(this.host, name);
    }
  };

  hostConnected() {
    this.mo = new MutationObserver(this.move);
    this.mo.observe(this.host, { attributes: true, attributeFilter: AriaForwardController.ATTRS });
  }

  hostUpdated() {
    this.move();
  }

  hostDisconnected() {
    this.mo?.disconnect();
  }
}

/**
 * Long lists render only the rows near the viewport (decision L11, the port of data-table's useRowWindow): above
 * `from` rows, `start`–`end` covers the rows on screen plus `overscan` on each side, moving in steps of `overscan` so
 * scrolling re-renders rarely. The page or any scroller may move the list, so it follows every scroll (read once a
 * frame). Rows outside the window become one spacer above and one below, `rowHeight` tall each.
 */
export class RowWindowController implements ReactiveController {
  start = 0;
  end = 0;
  rowHeight: number;
  private frame = 0;
  private win = { start: 0, end: 0 };
  /** A row `reveal` brought in: kept in the window until it has scrolled into view, so a measure that runs before the
   *  scroll lands can't take it away again (and the focus with it). Held for a second at most */
  private keep: number | null = null;
  private keepUntil = 0;

  constructor(
    private host: Host,
    private options: {
      count: () => number;
      /** The element the rows are in; its top edge and the first measured row give the geometry */
      body: () => HTMLElement | null;
      rowSelector: string;
      from: number;
      overscan: number;
      rowHeight: number;
    },
  ) {
    this.rowHeight = options.rowHeight;
    this.win = { start: 0, end: 3 * options.overscan };
    host.addController(this);
  }

  get virtual() {
    return this.options.count() > this.options.from;
  }

  /** The rows to render this update */
  compute() {
    const count = this.options.count();
    if (!this.virtual) {
      this.start = 0;
      this.end = count;
    } else {
      this.start = Math.min(this.win.start, Math.max(0, count - 1));
      this.end = Math.min(count, Math.max(this.win.end, this.start + 1));
    }
    return { start: this.start, end: this.end };
  }

  private place(first: number, last: number) {
    const { overscan } = this.options;
    const count = this.options.count();
    const start = Math.max(0, Math.floor(first / overscan) * overscan - overscan);
    const end = Math.min(count, Math.ceil(last / overscan) * overscan + overscan);
    if (start === this.win.start && end === this.win.end) return;
    this.win = { start, end };
    this.host.requestUpdate();
  }

  /** Centre the window on a row that is out of it, e.g. one the keyboard jumped to */
  reveal(r: number) {
    this.keep = r;
    this.keepUntil = performance.now() + 1000;
    this.place(r - this.options.overscan, r + this.options.overscan);
  }

  private measure = () => {
    this.frame = 0;
    if (!this.virtual) return;
    const body = this.options.body();
    if (!body) return;
    const row = body.querySelector<HTMLElement>(this.options.rowSelector);
    const top = body.getBoundingClientRect().top;
    const h = row?.offsetHeight || this.rowHeight;
    this.rowHeight = h;
    const first = Math.max(0, Math.floor(-top / h));
    const last = Math.max(0, Math.ceil((window.innerHeight - top) / h));
    const keep = this.keep;
    if (keep !== null && keep < this.options.count() && (keep < first || keep > last) && performance.now() < this.keepUntil) {
      // The revealed row hasn't scrolled into view yet: hold the window around it
      this.place(keep - this.options.overscan, keep + this.options.overscan);
      return;
    }
    this.keep = null;
    this.place(first, last);
  };
  private schedule = () => {
    if (!this.frame) this.frame = requestAnimationFrame(this.measure);
  };

  hostConnected() {
    window.addEventListener("scroll", this.schedule, { capture: true, passive: true });
    window.addEventListener("resize", this.schedule);
  }
  hostUpdated() {
    if (this.virtual) this.schedule();
  }
  hostDisconnected() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.keep = null;
    window.removeEventListener("scroll", this.schedule, { capture: true });
    window.removeEventListener("resize", this.schedule);
  }
}

/** Connected, not inside something inert or hidden, not disabled */
const focusable = (el: Element | null | undefined): boolean =>
  !!el && el.isConnected && el instanceof HTMLElement && !el.closest("[inert],[hidden]") && !(el as HTMLButtonElement).disabled;

/**
 * Focus never drops to <body> when the focused control inside the element goes away (WCAG 2.4.3) – the port of
 * useFocusRescue: it moves to a control with the same `data-focus-key`, else `fallback(key)`, else the host.
 */
export class FocusRescueController implements ReactiveController {
  private last: HTMLElement | null = null;
  private mo?: MutationObserver;
  private onFocusIn = (e: FocusEvent) => {
    this.last = e.target instanceof HTMLElement ? e.target : null;
  };

  constructor(
    private host: Host,
    private fallback: (key: string | null) => Element | null | undefined = () => null,
  ) {
    host.addController(this);
  }

  private check = () => {
    const prev = this.last;
    const el = this.host;
    if (!prev || !el.isConnected) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || active === prev;
    if (!lost || focusable(prev)) return;
    const key = prev.getAttribute("data-focus-key");
    const same = key ? [...el.querySelectorAll(`[data-focus-key="${CSS.escape(key)}"]`)].find((c) => c !== prev && focusable(c)) : null;
    const target = [same, this.fallback(key)].find(focusable) as HTMLElement | undefined;
    this.last = null;
    if (target) target.focus({ preventScroll: true });
    else {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    }
  };

  hostConnected() {
    this.mo = new MutationObserver(this.check);
    this.mo.observe(this.host, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "inert", "hidden"] });
    this.host.addEventListener("focusin", this.onFocusIn);
  }
  hostDisconnected() {
    this.mo?.disconnect();
    this.host.removeEventListener("focusin", this.onFocusIn);
  }
}

/** Moves focus to the first usable target, but only if focus is inside `from` now (call it before removing `from`) */
export function rescueFocus(from: Element | null | undefined, targets: Array<Element | null | undefined>) {
  const active = document.activeElement;
  if (!from || !active || !from.contains(active)) return false;
  const el = targets.find((t) => t !== active && focusable(t)) as HTMLElement | undefined;
  el?.focus({ preventScroll: true });
  return !!el;
}

/** An outer box that follows an inner box's height, with a transition after the first frame (useSmoothHeight) */
export class SmoothHeightController implements ReactiveController {
  private ro?: ResizeObserver;
  private frame = 0;
  constructor(
    host: Host,
    private outer: () => HTMLElement | null,
    private inner: () => HTMLElement | null,
  ) {
    host.addController(this);
  }
  hostUpdated() {
    if (this.ro) return;
    const o = this.outer();
    const i = this.inner();
    if (!o || !i || typeof ResizeObserver !== "function") return;
    const sync = () => (o.style.height = `${i.offsetHeight}px`);
    sync();
    this.ro = new ResizeObserver(sync);
    this.ro.observe(i);
    this.frame = requestAnimationFrame(() => o.setAttribute("data-smooth", ""));
  }
  hostDisconnected() {
    this.ro?.disconnect();
    this.ro = undefined;
    cancelAnimationFrame(this.frame);
  }
}

/* ---------- Hotkeys (port of useHotkey) ---------- */

type Combo = { key: string; mod: boolean; ctrl: boolean; meta: boolean; shift: boolean; alt: boolean };
/** "mod+k", "ctrl+shift+p", "F8" – mod is ⌘ on Apple devices and Ctrl elsewhere */
const parseCombo = (combo: string): Combo => {
  const parts = combo.toLowerCase().split("+").map((p) => p.trim());
  const key = parts.pop() || "+";
  const has = (m: string) => parts.includes(m);
  return { key, mod: has("mod"), ctrl: has("ctrl") || has("control"), meta: has("meta") || has("cmd"), shift: has("shift"), alt: has("alt") || has("option") };
};
const comboMatches = (e: KeyboardEvent, c: Combo) => {
  // The key, or the physical key – Option on a Mac turns "o" into "ø", but the code is still KeyO
  const code = e.code.toLowerCase();
  if (e.key.toLowerCase() !== c.key && code !== c.key && code !== `key${c.key}` && code !== `digit${c.key}`) return false;
  if (c.mod ? !(e.metaKey || e.ctrlKey) : (c.ctrl && !e.ctrlKey) || (c.meta && !e.metaKey)) return false;
  if (!c.mod && !c.ctrl && !c.meta && (e.ctrlKey || e.metaKey)) return false;
  return (!c.shift || e.shiftKey) && (!c.alt || e.altKey);
};
type HotkeyHandler = () => boolean | void;
/** `watchers` hear when the handlers change, so an element can tell whether it still holds the combination. Optional:
 *  an entry made by an older published file has none until a newer one adds the set */
type HotkeyEntry = { handlers: HotkeyHandler[]; listener: (e: KeyboardEvent) => void; watchers?: Set<() => void> };
// The same registry the React useHotkey uses (Symbol.for), so React and Lit components on one page share listeners
const hotkeys = ((globalThis as { [k: symbol]: Map<string, HotkeyEntry> })[Symbol.for("trenchcoat.hotkeys")] ??= new Map<string, HotkeyEntry>());

/**
 * Runs `run` when `combo()` is pressed anywhere on the page, while the host is connected. One window listener per
 * combination however many elements use it; the newest wins, and a handler returning false passes to the next.
 * `false` registers nothing. `owns` says whether this one gets the combination now (no other element took it later);
 * the host re-renders when that changes, so it can show its key hint only while the key works for it.
 */
export class HotkeyController implements ReactiveController {
  private name: string | null = null;
  private handler: HotkeyHandler = () => this.run();
  private watcher = () => this.host.requestUpdate();

  /** True while this controller's combination is bound and it is the newest handler for it */
  get owns() {
    const handlers = this.name ? hotkeys.get(this.name)?.handlers : undefined;
    return !!handlers && handlers[handlers.length - 1] === this.handler;
  }

  /** Tell every other element on this combination that its handlers changed */
  private notify(entry: HotkeyEntry) {
    for (const watch of entry.watchers ?? []) if (watch !== this.watcher) watch();
  }

  constructor(
    private host: Host,
    private combo: () => string | false | null | undefined,
    private run: HotkeyHandler,
  ) {
    host.addController(this);
  }

  private bind() {
    const combo = this.combo();
    const name = combo ? combo.toLowerCase().replace(/\s+/g, "") : null;
    if (name === this.name) return;
    this.unbind();
    if (!name) return;
    let entry = hotkeys.get(name);
    if (!entry) {
      const parsed = parseCombo(name);
      const handlers: HotkeyHandler[] = [];
      const listener = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.isComposing || !comboMatches(e, parsed)) return;
        for (let i = handlers.length - 1; i >= 0; i--) {
          if (handlers[i]() !== false) {
            e.preventDefault();
            return;
          }
        }
      };
      window.addEventListener("keydown", listener);
      hotkeys.set(name, (entry = { handlers, listener }));
    }
    entry.handlers.push(this.handler);
    (entry.watchers ??= new Set()).add(this.watcher);
    this.name = name;
    this.notify(entry);
  }

  private unbind() {
    if (!this.name) return;
    const entry = hotkeys.get(this.name);
    if (entry) {
      entry.handlers.splice(entry.handlers.indexOf(this.handler), 1);
      entry.watchers?.delete(this.watcher);
      if (!entry.handlers.length) {
        window.removeEventListener("keydown", entry.listener);
        hotkeys.delete(this.name);
      } else this.notify(entry);
    }
    this.name = null;
  }

  hostConnected() {
    this.bind();
  }
  hostUpdated() {
    // An update can still run after the host left the page; binding then would leak the window listener
    if (this.host.isConnected) this.bind();
  }
  hostDisconnected() {
    this.unbind();
  }
}

/* ---------- On screen (port of useOnScreen) ---------- */

/** `onScreen` is true while the host intersects the viewport and its tab is visible; the host updates on a change */
export class OnScreenController implements ReactiveController {
  onScreen = true;
  private inView = true;
  private io?: IntersectionObserver;
  private update = () => {
    const next = this.inView && document.visibilityState !== "hidden";
    if (next === this.onScreen) return;
    this.onScreen = next;
    this.host.requestUpdate();
  };

  constructor(private host: Host) {
    host.addController(this);
  }

  hostConnected() {
    if (typeof IntersectionObserver === "function") {
      this.io = new IntersectionObserver((entries) => {
        this.inView = entries[entries.length - 1].isIntersecting;
        this.update();
      });
      this.io.observe(this.host);
    }
    document.addEventListener("visibilitychange", this.update);
  }
  hostDisconnected() {
    this.io?.disconnect();
    document.removeEventListener("visibilitychange", this.update);
  }
}

/* ---------- Rolling numbers (port of useRolling) ---------- */

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** `shown` rolls a set of named numbers from where they are to `target()`'s values over `duration` ms */
export class RollingController implements ReactiveController {
  shown: Record<string, number>;
  private signature: string;
  private frame = 0;

  constructor(
    private host: Host,
    private target: () => Record<string, number>,
    private duration: number,
  ) {
    this.shown = { ...target() };
    this.signature = JSON.stringify(this.shown);
    host.addController(this);
  }

  hostUpdate() {
    const to = this.target();
    const signature = JSON.stringify(to);
    if (signature === this.signature) return;
    this.signature = signature;
    cancelAnimationFrame(this.frame);
    const from = { ...this.shown };
    if (reduced() || Object.keys(to).every((k) => from[k] === to[k])) {
      this.shown = { ...to };
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / this.duration);
      const e = easeOutQuart(t);
      const next: Record<string, number> = {};
      for (const k in to) next[k] = (from[k] ?? to[k]) + (to[k] - (from[k] ?? to[k])) * e;
      this.shown = next;
      this.host.requestUpdate();
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  hostDisconnected() {
    cancelAnimationFrame(this.frame);
  }
}

/* ---------- Toolbar (WAI-ARIA toolbar: one tab stop, arrows move) ---------- */

export type ToolbarOptions = {
  /** The toolbar's buttons, in order. Natively disabled ones are skipped; aria-disabled ones stay reachable (the
   *  WAI-ARIA toolbar keeps disabled items focusable so people can find them) */
  items: () => HTMLElement[];
  /** "horizontal" (← →, the default), "vertical" (↑ ↓) or "both" */
  orientation?: "horizontal" | "vertical" | "both";
  /** Wrap from the last item to the first and back (default true) */
  wrap?: boolean;
};

/**
 * Roving tabindex for a toolbar: Tab reaches it once, on the item last used; ← → (or ↑ ↓) Home End move. Call
 * `onKeyDown` and `onFocusIn` from the toolbar's own listeners; the controller sets every item's tabindex after each
 * update, so the host's template doesn't bind it.
 *   new ToolbarController(this, { items: () => [...this.querySelectorAll(".ui-x__tool")] })
 */
export class ToolbarController implements ReactiveController {
  /** The item Tab lands on */
  index = 0;

  constructor(
    host: Host,
    private options: ToolbarOptions,
  ) {
    host.addController(this);
  }

  private enabled() {
    return this.options.items().filter((el) => !(el as HTMLButtonElement).disabled);
  }

  hostUpdated() {
    const items = this.options.items();
    const enabled = this.enabled();
    if (!enabled.length) return;
    const current = items[this.index];
    const target = current && enabled.includes(current) ? current : enabled[0];
    this.index = items.indexOf(target);
    for (const el of items) el.tabIndex = el === target ? 0 : -1;
  }

  onKeyDown = (e: KeyboardEvent) => {
    const enabled = this.enabled();
    const at = enabled.indexOf(e.target as HTMLElement);
    if (at < 0) return;
    const o = this.options.orientation ?? "horizontal";
    const wrap = this.options.wrap !== false;
    const isNext = (o !== "vertical" && e.key === "ArrowRight") || (o !== "horizontal" && e.key === "ArrowDown");
    const isPrev = (o !== "vertical" && e.key === "ArrowLeft") || (o !== "horizontal" && e.key === "ArrowUp");
    const last = enabled.length - 1;
    const to =
      isNext ? (at === last ? (wrap ? 0 : last) : at + 1)
      : isPrev ? (at === 0 ? (wrap ? last : 0) : at - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (to < 0) return;
    e.preventDefault();
    this.focus(enabled[to]);
  };

  onFocusIn = (e: FocusEvent) => {
    const items = this.options.items();
    const at = items.indexOf(e.target as HTMLElement);
    if (at >= 0 && at !== this.index) this.focus(items[at], false);
  };

  private focus(el: HTMLElement, move = true) {
    const items = this.options.items();
    this.index = items.indexOf(el);
    for (const item of items) item.tabIndex = item === el ? 0 : -1;
    if (move) el.focus();
  }
}

/** Where a request the app sends stands: "pending" while it's sent, "requested" once it is, "failed" if it couldn't be */
export type RequestState = "pending" | "requested" | "failed";

/**
 * The "Request … → Requesting… / Requested / Couldn't request + Retry" pattern. `run()` reports each state to the
 * host; the app's sender gets an AbortSignal that aborts when the host leaves the page, and a request that was
 * aborted reports nothing more. With no sender, a request counts as sent at once.
 *
 *   private readonly requests = new RequestController(this);
 *   void this.requests.run(resolver && ((signal) => resolver(item, signal)), (state) => { … });
 *
 * `key` (optional) ties runs together: a new run with the same key aborts the one before it.
 */
export class RequestController implements ReactiveController {
  private readonly running = new Map<AbortController, string | undefined>();

  constructor(host: ReactiveControllerHost) {
    host.addController(this);
  }

  hostDisconnected() {
    for (const abort of this.running.keys()) abort.abort();
    this.running.clear();
  }

  async run(send: ((signal: AbortSignal) => Promise<unknown>) | undefined, report: (state: RequestState) => void, key?: string): Promise<void> {
    if (!send) {
      report("requested");
      return;
    }
    if (key !== undefined)
      for (const [abort, k] of this.running)
        if (k === key) {
          abort.abort();
          this.running.delete(abort);
        }
    const abort = new AbortController();
    this.running.set(abort, key);
    report("pending");
    try {
      await send(abort.signal);
      if (!abort.signal.aborted) report("requested");
    } catch {
      if (!abort.signal.aborted) report("failed");
    } finally {
      this.running.delete(abort);
    }
  }
}
