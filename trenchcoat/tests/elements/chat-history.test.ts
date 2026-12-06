/*
 * <tc-chat-history> in real browsers: date groups relative to `now`, search, the tree keyboard pattern, rename,
 * pin, move and delete with Undo, controlled use, windowing with 10,000 chats, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/chat-history";
import { TcChatHistory, type ChatContextChange, type ChatContextItem, type ChatConversation, type ChatConversationsChange, type ChatDeleteDetail, type ChatFolder, type ChatTagFilterChange, type ChatTagsChange, type ChatValueChange } from "../../src/elements/chat-history";
import { ChatHistory } from "../../src/elements/react/chat-history";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const NOW = new Date(2026, 9, 24, 12, 0).getTime();
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m, d, h).getTime();
const FOLDERS: ChatFolder[] = [
  { id: "launch", label: "Q4 launch" },
  { id: "empty", label: "Empty folder" },
];
const CHATS: ChatConversation[] = [
  { id: "t1", title: "Fix flaky checkout test", updatedAt: NOW - 3_600_000 },
  { id: "t2", title: "Rewrite onboarding email", updatedAt: new Date(NOW - 7_200_000) },
  { id: "y1", title: "Summarize the Acme call", updatedAt: at(2026, 9, 23) },
  { id: "w1", title: "Plan the offsite", updatedAt: at(2026, 9, 20) },
  { id: "m1", title: "Postmortem: login outage", updatedAt: at(2026, 9, 1) },
  { id: "a1", title: "Board update outline", updatedAt: new Date(at(2026, 7, 15)).toISOString() },
  { id: "o1", title: "Holiday support rota", updatedAt: at(2025, 11, 1) },
  { id: "p1", title: "Release note for v2.4", updatedAt: at(2026, 5, 1), pinned: true },
  { id: "f1", title: "Launch checklist review", updatedAt: NOW - 1000, folder: "launch" },
  { id: "f2", title: "Pricing page copy", updatedAt: at(2026, 8, 1), folder: "launch" },
  { id: "x1", title: "Lost folder", updatedAt: NOW - 500, folder: "gone" },
];

const heads = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-chh__head-row")].map((h) => `${h.querySelector(".ui-chh__group-label")!.textContent} ${h.querySelector(".ui-chh__group-count")!.textContent}`);
const titles = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-chh__item")].map((r) => r.getAttribute("aria-label"));
const row = (el: Element, key: string) => el.querySelector<HTMLElement>(`.ui-chh__row[data-key="${key}"]`)!;
const key = (target: Element, k: string, opts: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opts }));
const focused = () => (document.activeElement as HTMLElement | null)?.dataset.key;
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const mount = () => fixture<TcChatHistory>(html`<tc-chat-history .conversations=${CHATS} .folders=${FOLDERS} .now=${NOW} value="t1"></tc-chat-history>`);

describe("tc-chat-history", () => {
  test("the host is the root; Standard puts the card in the tray, Clean is one card; the list is a named tree", async () => {
    const el = await fixture<TcChatHistory>(html`<tc-chat-history look="standard" .conversations=${CHATS} .folders=${FOLDERS} .now=${NOW} value="t1"></tc-chat-history>`);
    expect(el.dataset.ui).toBe("chh");
    expect(el.dataset.look).toBe("standard");
    expect(el.querySelector(".ui-chh__card .ui-chh__rows")).toBeTruthy();
    expect(el.querySelector(":scope > .ui-chh__foot")).toBeTruthy();
    const tree = el.querySelector('[role="tree"]')!;
    expect(document.getElementById(tree.getAttribute("aria-labelledby")!)!.textContent).toBe("Chats");
    expect(el.querySelector(".ui-chh__count")!.textContent).toBe("11");
    el.look = "clean";
    el.heading = "History";
    await settle();
    expect(el.querySelector(".ui-chh__card")).toBeNull();
    expect(el.querySelector('.ui-chh__glyph[viewBox="0 0 16 16"]')).toBeTruthy();
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("History");
  });

  test("groups: Pinned, the folders, then Today / Yesterday / Previous 7 days / Previous 30 days / months, relative to `now`", async () => {
    const el = await mount();
    expect(heads(el)).toEqual([
      "Pinned 1",
      "Q4 launch 2",
      "Empty folder 0",
      "Today 3",
      "Yesterday 1",
      "Previous 7 days 1",
      "Previous 30 days 1",
      "August 1",
      "December 2025 1",
    ]);
    // Newest first inside a group; a chat in a folder that doesn't exist goes by its date
    expect(titles(el).slice(0, 6)).toEqual(["Release note for v2.4", "Launch checklist review", "Pricing page copy", "Lost folder", "Fix flaky checkout test", "Rewrite onboarding email"]);
    const h = row(el, "g:today");
    expect([h.getAttribute("aria-level"), h.getAttribute("aria-posinset"), h.getAttribute("aria-setsize"), h.getAttribute("aria-expanded")]).toEqual(["1", "4", "9", "true"]);
    const r = row(el, "c:t2");
    expect([r.getAttribute("role"), r.getAttribute("aria-level"), r.getAttribute("aria-posinset"), r.getAttribute("aria-setsize"), r.getAttribute("aria-selected")]).toEqual(["treeitem", "2", "3", "3", "false"]);
    expect(row(el, "c:t1").getAttribute("aria-selected")).toBe("true");
    // A day later, Today's chats are Yesterday's
    el.now = new Date(NOW + 86_400_000);
    await settle();
    expect(heads(el).slice(3, 5)).toEqual(["Yesterday 3", "Previous 7 days 2"]);
  });

  test("`now` defaults to when the element was connected", async () => {
    const el = await fixture<TcChatHistory>(html`<tc-chat-history .conversations=${[{ id: "a", title: "Just now", updatedAt: Date.now() - 1000 }]}></tc-chat-history>`);
    expect(heads(el)).toEqual(["Today 1"]);
    expect(Math.abs(el.nowMs - Date.now())).toBeLessThan(5000);
  });

  test("search filters by title, marks the match, keeps the groups and says how many match", async () => {
    const el = await mount();
    const input = el.querySelector<HTMLInputElement>(".ui-chh__input")!;
    input.value = "re";
    input.dispatchEvent(new Event("input"));
    await settle();
    expect(titles(el)).toEqual(["Release note for v2.4", "Launch checklist review", "Rewrite onboarding email"]);
    expect([...el.querySelectorAll(".ui-chh__mark")].map((m) => m.textContent)).toContain("Re");
    expect(heads(el)[0]).toBe("Pinned 1");
    expect(status(el)).toBe("3 chats match");
    // ↓ goes into the list
    key(input, "ArrowDown");
    await settle();
    expect(focused()).toBe("c:p1");
    input.focus();
    input.value = "zzz";
    input.dispatchEvent(new Event("input"));
    await settle();
    expect(el.querySelector(".ui-chh__empty")!.textContent).toBe("No chats match “zzz”");
    expect(status(el)).toBe("No chats match");
    key(input, "Escape");
    await settle();
    expect(el.querySelector(".ui-chh__empty")).toBeNull();
    expect(titles(el)).toHaveLength(11);
  });

  test("the tree keyboard pattern: roving tab stop, arrows, Home/End, fold and unfold, Enter opens, type-ahead", async () => {
    const el = await mount();
    const values: (string | null)[] = [];
    el.addEventListener("tc-value-change", (e) => values.push((e as CustomEvent<ChatValueChange>).detail.value));
    // One tab stop: the open chat
    expect([...el.querySelectorAll('.ui-chh__row[tabindex="0"]')].map((r) => (r as HTMLElement).dataset.key)).toEqual(["c:t1"]);
    row(el, "c:t1").focus();
    key(row(el, "c:t1"), "ArrowDown");
    expect(focused()).toBe("c:t2");
    key(document.activeElement!, "ArrowLeft");
    expect(focused()).toBe("g:today");
    key(document.activeElement!, "ArrowLeft");
    await settle();
    expect(row(el, "g:today").getAttribute("aria-expanded")).toBe("false");
    expect(row(el, "c:t1")).toBeNull();
    key(document.activeElement!, "ArrowRight");
    await settle();
    expect(row(el, "g:today").getAttribute("aria-expanded")).toBe("true");
    key(document.activeElement!, "ArrowRight");
    expect(focused()).toBe("c:x1");
    key(document.activeElement!, "Enter");
    await settle();
    expect(values).toEqual(["x1"]);
    expect(el.value).toBe("x1");
    expect(row(el, "c:x1").getAttribute("aria-selected")).toBe("true");
    key(document.activeElement!, "Home");
    expect(focused()).toBe("g:pinned");
    key(document.activeElement!, "End");
    expect(focused()).toBe("c:o1");
    // Space folds a group
    row(el, "g:folder:launch").focus();
    key(document.activeElement!, " ");
    await settle();
    expect(row(el, "g:folder:launch").getAttribute("aria-expanded")).toBe("false");
    // Type-ahead
    key(document.activeElement!, "p");
    expect(focused()).toBe("g:week");
    key(document.activeElement!, "o");
    expect(focused()).toBe("c:m1");
  });

  test("controlled value: preventDefault keeps the open chat", async () => {
    const el = await mount();
    el.addEventListener("tc-value-change", (e) => e.preventDefault());
    row(el, "c:y1").click();
    await settle();
    expect(el.value).toBe("t1");
  });

  test("F2 renames in place: Enter saves, Esc cancels, focus goes back to the row", async () => {
    const el = await mount();
    const renames: unknown[] = [];
    el.addEventListener("tc-rename", (e) => renames.push((e as CustomEvent).detail));
    row(el, "c:t2").focus();
    key(row(el, "c:t2"), "F2");
    await settle();
    const input = el.querySelector<HTMLInputElement>(".ui-chh__rename")!;
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Rewrite onboarding email");
    input.value = "Onboarding email v2";
    input.dispatchEvent(new Event("input"));
    key(input, "Enter");
    await settle();
    expect(renames).toEqual([{ id: "t2", title: "Onboarding email v2" }]);
    expect(el.conversations.find((c) => c.id === "t2")!.title).toBe("Onboarding email v2");
    expect(focused()).toBe("c:t2");
    expect(status(el)).toBe("Renamed to “Onboarding email v2”");
    key(row(el, "c:t2"), "F2");
    await settle();
    const again = el.querySelector<HTMLInputElement>(".ui-chh__rename")!;
    again.value = "Nope";
    again.dispatchEvent(new Event("input"));
    key(again, "Escape");
    await settle();
    expect(el.conversations.find((c) => c.id === "t2")!.title).toBe("Onboarding email v2");
    expect(focused()).toBe("c:t2");
  });

  test("Delete removes the chat with Undo; focus takes the next row; Undo puts it back where it was", async () => {
    const el = await mount();
    const events: string[] = [];
    el.addEventListener("tc-delete", (e) => events.push(`delete ${(e as CustomEvent<ChatDeleteDetail>).detail.id}`));
    el.addEventListener("tc-restore", (e) => events.push(`restore ${(e as CustomEvent<ChatDeleteDetail>).detail.id}`));
    row(el, "c:t1").focus();
    key(row(el, "c:t1"), "Delete");
    await settle();
    expect(events).toEqual(["delete t1"]);
    expect(row(el, "c:t1")).toBeNull();
    expect(focused()).toBe("c:t2");
    expect(el.querySelector(".ui-chh__deleted")!.textContent).toBe("Deleted “Fix flaky checkout test”");
    expect(status(el)).toBe("Deleted “Fix flaky checkout test”. Undo is below the list");
    const undo = el.querySelector<HTMLButtonElement>(".ui-chh__undo")!;
    undo.focus();
    undo.click();
    await settle();
    expect(events).toEqual(["delete t1", "restore t1"]);
    expect(el.conversations.map((c) => c.id)).toEqual(CHATS.map((c) => c.id));
    expect(focused()).toBe("c:t1");
    expect(el.querySelector(".ui-chh__undo")).toBeNull();
    expect(el.querySelector(".ui-chh__hints")).toBeTruthy();
  });

  test("Undo goes after undoFor – but waits while the pointer is on it; no timer outlives the element", async () => {
    const el = await fixture<TcChatHistory>(html`<tc-chat-history undo-for="80" .conversations=${CHATS} .now=${NOW}></tc-chat-history>`);
    row(el, "c:y1").focus();
    key(row(el, "c:y1"), "Backspace");
    // The update that shows Undo starts its 80 ms timer: hover straight after it, not after a settle – a frame on a
    // loaded CI runner can take longer than that, and the timer would win before the pointer arrived
    await el.updateComplete;
    const foot = el.querySelector<HTMLElement>(".ui-chh__foot")!;
    expect(el.querySelector(".ui-chh__undo")).toBeTruthy();
    foot.dispatchEvent(new PointerEvent("pointerenter"));
    await settle();
    await new Promise((r) => setTimeout(r, 150));
    expect(el.querySelector(".ui-chh__undo")).toBeTruthy();
    foot.dispatchEvent(new PointerEvent("pointerleave"));
    await settle();
    await expect.poll(() => el.querySelector(".ui-chh__undo"), { timeout: 3000 }).toBeNull();
    await settle();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    row(el, "c:w1").focus();
    key(row(el, "c:w1"), "Delete");
    await el.updateComplete;
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
  });

  test("the actions menu: Shift+F10 opens it, arrows move, Esc closes back to the row; pin, move and delete from it", async () => {
    const el = await mount();
    const changes: ChatConversation[][] = [];
    el.addEventListener("tc-conversations-change", (e) => changes.push((e as CustomEvent<ChatConversationsChange>).detail.conversations));
    row(el, "c:t2").focus();
    key(row(el, "c:t2"), "F10", { shiftKey: true });
    await settle();
    const menu = el.querySelector<HTMLElement>('[role="menu"]')!;
    expect(menu.getAttribute("aria-label")).toBe("Actions for “Rewrite onboarding email”");
    const items = () => [...el.querySelectorAll<HTMLElement>(".ui-chh__menu-item")];
    expect(items().map((i) => i.textContent!.replace(/\s+/g, "").trim())).toEqual(["RenameF2", "Pin", "Q4launch", "Emptyfolder", "Nofolder✓", "Delete⌫"]);
    expect(document.activeElement).toBe(items()[0]);
    key(menu, "ArrowDown");
    expect(document.activeElement).toBe(items()[1]);
    key(menu, "ArrowUp");
    key(menu, "ArrowUp");
    expect(document.activeElement).toBe(items().at(-1));
    key(menu, "Escape");
    await settle();
    expect(el.querySelector('[role="menu"]')).toBeNull();
    expect(focused()).toBe("c:t2");
    // Pin
    key(row(el, "c:t2"), "ContextMenu");
    await settle();
    items()[1].click();
    await settle();
    expect(changes.at(-1)!.find((c) => c.id === "t2")!.pinned).toBe(true);
    expect(row(el, "c:t2").getAttribute("aria-posinset")).toBe("1");
    expect(focused()).toBe("c:t2");
    // Move into a folder (leaves Pinned)
    key(row(el, "c:t2"), "ContextMenu");
    await settle();
    items().find((i) => i.textContent!.includes("Empty folder"))!.click();
    await settle();
    expect(changes.at(-1)!.find((c) => c.id === "t2")).toMatchObject({ folder: "empty", pinned: false });
    expect(heads(el)).toContain("Empty folder 1");
    expect(focused()).toBe("c:t2");
    // Delete
    key(row(el, "c:t2"), "ContextMenu");
    await settle();
    items().at(-1)!.click();
    await settle();
    expect(row(el, "c:t2")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  test("the row's pointer actions: pin and the menu; right-click opens the menu, a click outside closes it", async () => {
    const el = await mount();
    const pins: unknown[] = [];
    el.addEventListener("tc-pin", (e) => pins.push((e as CustomEvent).detail));
    const acts = row(el, "c:y1").querySelector(".ui-chh__acts")!;
    expect(acts.getAttribute("aria-hidden")).toBe("true");
    expect([...acts.querySelectorAll("button")].every((b) => b.tabIndex === -1)).toBe(true);
    acts.querySelector<HTMLButtonElement>('[title="Pin"]')!.click();
    await settle();
    expect(pins).toEqual([{ id: "y1", pinned: true }]);
    row(el, "c:w1").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    await settle();
    expect(el.querySelector('[role="menu"]')).toBeTruthy();
    expect(row(el, "c:w1").hasAttribute("data-menu")).toBe(true);
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await settle();
    expect(el.querySelector('[role="menu"]')).toBeNull();
  });

  test("controlled conversations: a prevented change leaves the list as it is", async () => {
    const el = await mount();
    el.addEventListener("tc-conversations-change", (e) => e.preventDefault());
    row(el, "c:t1").focus();
    key(row(el, "c:t1"), "Delete");
    await settle();
    expect(el.conversations).toBe(CHATS);
    expect(row(el, "c:t1")).toBeTruthy();
  });

  test("New chat fires tc-new-chat; hints=false hides the hints", async () => {
    const el = await fixture<TcChatHistory>(html`<tc-chat-history hints="false" .conversations=${CHATS} .now=${NOW}></tc-chat-history>`);
    let fired = 0;
    el.addEventListener("tc-new-chat", () => fired++);
    el.querySelector<HTMLButtonElement>('[aria-label="New chat"]')!.click();
    expect(fired).toBe(1);
    expect(el.querySelector(".ui-chh__foot")).toBeNull();
  });

  test("windowed: 10,000 chats render only the rows near the viewport; End, scrolling and focus keep working", async () => {
    const N = 10_000;
    const many = Array.from({ length: N }, (_, i) => ({ id: `m${i}`, title: `Chat ${i}`, updatedAt: NOW - i * 3_600_000 }));
    const t0 = performance.now();
    const el = await fixture<TcChatHistory>(html`<tc-chat-history max-height="400" .conversations=${many} .now=${NOW}></tc-chat-history>`);
    expect(performance.now() - t0).toBeLessThan(2000);
    const rendered = () => el.querySelectorAll(".ui-chh__row").length;
    expect(rendered()).toBeLessThan(120);
    const first = el.querySelector<HTMLElement>(".ui-chh__row")!;
    const h = first.offsetHeight;
    const list = el.querySelector<HTMLElement>(".ui-chh__list")!;
    // Spacers keep the full height
    expect(Math.abs(list.scrollHeight - el.visibleRows.length * first.offsetHeight)).toBeLessThan(first.offsetHeight * 3);
    // End jumps to the last chat, which renders and takes focus
    first.focus();
    key(first, "End");
    await settle();
    await settle();
    expect(focused()).toBe(`c:m${N - 1}`);
    expect(rendered()).toBeLessThan(160);
    const last = el.visibleRows.at(-1)!;
    expect(row(el, last.key).getAttribute("aria-setsize")).toBe(String(el.visibleRows.filter((r) => r.kind === "chat" && r.group === last.group).length));
    // Scrolling the list renders the rows it brings into view
    list.scrollTop = 4000 * h;
    // Scroll events and the following animation frame can be delayed while the browser suite is busy.
    await expect.poll(() => {
      const keys = [...el.querySelectorAll<HTMLElement>(".ui-chh__row")].map((r) => el.visibleRows.findIndex((v) => v.key === r.dataset.key));
      return keys.some((i) => Math.abs(i - 4000) < 30);
    }, { timeout: 3000 }).toBe(true);
    // The focused row stays rendered while it's out of the window, placed where it would be; the scroll position holds
    const kept = row(el, `c:m${N - 1}`);
    expect(kept.hasAttribute("data-float")).toBe(true);
    expect(kept.offsetTop).toBe((el.visibleRows.length - 1) * h);
    expect(list.scrollTop).toBe(4000 * h);
    expect(document.activeElement).toBe(kept);
  });

  test("reduced motion turns animation off", () => {
    expect(TcChatHistory.css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\[data-ui="chh"\] \*[^}]*animation: none !important; transition: none !important;/);
  });

  test("React wrapper: uncontrolled list and value survive a parent re-render; callbacks fire", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const log: string[] = [];
    let rerender!: () => void;
    function App() {
      const [, setN] = React.useState(0);
      rerender = () => setN((n) => n + 1);
      return React.createElement(ChatHistory, {
        defaultConversations: CHATS,
        folders: FOLDERS,
        now: NOW,
        defaultValue: "t1",
        title: "Your chats",
        onChange: (v) => log.push(`open ${v}`),
        onDelete: (id) => log.push(`delete ${id}`),
        onConversationsChange: (list) => log.push(`list ${list.length}`),
      });
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Your chats");
    await act(async () => row(el, "c:y1").click());
    await act(async () => {
      row(el, "c:w1").focus();
      key(row(el, "c:w1"), "Delete");
    });
    await settle();
    expect(log).toEqual(["open y1", "list 10", "delete w1"]);
    await act(async () => rerender());
    await settle();
    expect(el.value).toBe("y1");
    expect(el.conversations).toHaveLength(10);
    await act(async () => root.unmount());
  });

  test("React wrapper: a controlled value stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const picked: (string | null)[] = [];
    await act(async () => root.render(React.createElement(ChatHistory, { conversations: CHATS, now: NOW, value: "t1", onChange: (v) => picked.push(v) })));
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    await act(async () => row(el, "c:y1").click());
    await settle();
    expect(picked).toEqual(["y1"]);
    expect(el.value).toBe("t1");
    await act(async () => root.unmount());
  });

  const SUMMARY = [
    { id: "s1", kind: "Finding", text: "Acme renews only with SSO" },
    { id: "s2", kind: "Next step", text: "Send the SSO timeline" },
  ];
  const WITH_SUMMARY = CHATS.map((c) => (c.id === "y1" ? { ...c, summary: SUMMARY } : c.id === "w1" ? { ...c, summary: [{ id: "o1", text: "Book the venue" }] } : c));
  const ctxMenu = async (el: TcChatHistory, id: string) => {
    row(el, `c:${id}`).focus();
    key(row(el, `c:${id}`), "ContextMenu");
    await settle();
    return [...el.querySelectorAll<HTMLElement>(".ui-chh__menu-item")];
  };

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: Load as context – from the menu of a chat with a summary; exactly what's active shows, with Remove`, async () => {
      const el = await fixture<TcChatHistory>(html`<tc-chat-history look=${look} .conversations=${WITH_SUMMARY} .now=${NOW} value="t1"></tc-chat-history>`);
      expect(el.querySelector(".ui-chh__ctx")).toBeNull();
      // No summary, no item
      expect((await ctxMenu(el, "t2")).map((i) => i.textContent!.trim())).not.toContain("Load as context");
      key(el.querySelector('[role="menu"]')!, "Escape");
      await settle();
      const changes: ChatContextChange[] = [];
      el.addEventListener("tc-context-change", (e) => changes.push((e as CustomEvent<ChatContextChange>).detail));
      (await ctxMenu(el, "y1")).find((i) => i.textContent!.trim() === "Load as context")!.click();
      await settle();
      expect(changes[0]).toMatchObject({ action: "load", chat: "y1", items: [{ id: "s1", chat: "y1" }, { id: "s2", chat: "y1" }] });
      expect(el.context.map((c) => `${c.chat}/${c.id}`)).toEqual(["y1/s1", "y1/s2"]);
      expect(status(el)).toBe("Loaded 2 items from “Summarize the Acme call” as context");
      const section = el.querySelector<HTMLElement>(".ui-chh__ctx")!;
      expect(document.getElementById(section.getAttribute("aria-labelledby")!)!.textContent).toBe("In context2");
      expect(section.querySelector(".ui-chh__ctx-name")!.textContent).toBe("Summarize the Acme call");
      expect([...section.querySelectorAll(".ui-chh__ctx-item")].map((i) => i.querySelector(".ui-chh__ctx-text")!.textContent)).toEqual(["FindingAcme renews only with SSO", "Next stepSend the SSO timeline"]);
      // The row says so, and its menu now offers Remove
      expect(row(el, "c:y1").getAttribute("aria-label")).toBe("Summarize the Acme call, loaded as context");
      expect(row(el, "c:y1").querySelector(".ui-chh__ctx-mark")).toBeTruthy();
      expect((await ctxMenu(el, "y1")).map((i) => i.textContent!.trim())).toContain("Remove from context");
      key(el.querySelector('[role="menu"]')!, "Escape");
      await settle();
      // A second chat adds to it
      (await ctxMenu(el, "w1")).find((i) => i.textContent!.trim() === "Load as context")!.click();
      await settle();
      expect(el.context.map((c) => c.id)).toEqual(["s1", "s2", "o1"]);
      expect(el.querySelectorAll(".ui-chh__ctx-src")).toHaveLength(2);
      // Remove one item: focus moves to the next Remove
      const removes = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-chh__ctx-remove")];
      expect(removes().map((b) => b.getAttribute("aria-label"))).toEqual([
        "Remove “Summarize the Acme call” from context",
        "Remove “Acme renews only with SSO” from context",
        "Remove “Send the SSO timeline” from context",
        "Remove “Plan the offsite” from context",
        "Remove “Book the venue” from context",
      ]);
      removes()[1].focus();
      removes()[1].click();
      await settle();
      expect(changes.at(-1)).toMatchObject({ action: "remove", chat: "y1", items: [{ id: "s1" }] });
      expect(el.context.map((c) => c.id)).toEqual(["s2", "o1"]);
      expect(status(el)).toBe("Removed “Acme renews only with SSO” from context");
      expect(document.activeElement).toBe(removes()[1]);
      // Remove a whole chat's items
      removes()[2].click();
      await settle();
      expect(el.context.map((c) => c.id)).toEqual(["s2"]);
      expect(status(el)).toBe("Removed “Plan the offsite” from context");
      // The last one: focus goes back to the list
      removes()[1].focus();
      removes()[1].click();
      await settle();
      expect(el.querySelector(".ui-chh__ctx")).toBeNull();
      expect(document.activeElement?.classList.contains("ui-chh__row")).toBe(true);
    });
  }

  test("Load as context is cancelable: controlled, nothing changes until the app passes `context` back", async () => {
    const el = await fixture<TcChatHistory>(html`<tc-chat-history .conversations=${WITH_SUMMARY} .now=${NOW}></tc-chat-history>`);
    el.addEventListener("tc-context-change", (e) => e.preventDefault());
    (await ctxMenu(el, "y1")).find((i) => i.textContent!.trim() === "Load as context")!.click();
    await settle();
    expect(el.context).toEqual([]);
    expect(el.querySelector(".ui-chh__ctx")).toBeNull();
    // A context the app sets shows as is, titled from `from` when the chat is gone
    el.context = [{ id: "x", text: "Kept from a deleted chat", chat: "gone", from: "Old plan" }];
    await settle();
    expect(el.querySelector(".ui-chh__ctx-name")!.textContent).toBe("Old plan");
  });

  test("React wrapper: uncontrolled context survives a re-render; onContextChange gets the list and the change", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: [ChatContextItem[], string][] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(ChatHistory, {
        defaultConversations: WITH_SUMMARY,
        now: NOW,
        defaultContext: [{ ...SUMMARY[0], chat: "y1" }],
        onContextChange: (c, change) => void seen.push([c, change.action]),
        "data-n": n,
      } as React.ComponentProps<typeof ChatHistory>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    expect(el.querySelectorAll(".ui-chh__ctx-item")).toHaveLength(1);
    el.querySelectorAll<HTMLButtonElement>(".ui-chh__ctx-remove")[1].click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(seen).toEqual([[[], "remove"]]);
    expect(el.querySelector(".ui-chh__ctx")).toBeNull();
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"])
    test(`axe: no violations in either look (${theme}), with search marks, the menu and Undo showing`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: ${theme === "dark" ? "#0e0e10" : "#fff"}; padding: 8px">
        <tc-chat-history .conversations=${WITH_SUMMARY} .folders=${FOLDERS} .now=${NOW} value="t1" .context=${SUMMARY.map((x) => ({ ...x, chat: "y1" }))}></tc-chat-history>
        <tc-chat-history look="clean" heading="Clean chats" .context=${SUMMARY.map((x) => ({ ...x, chat: "y1" }))} .conversations=${WITH_SUMMARY} .folders=${FOLDERS} .now=${NOW} value="t2"></tc-chat-history>
      </div>`);
      const [a, b] = [...wrap.querySelectorAll<TcChatHistory>("tc-chat-history")];
      row(a, "c:t2").focus();
      key(row(a, "c:t2"), "Delete");
      const input = b.querySelector<HTMLInputElement>(".ui-chh__input")!;
      input.value = "re";
      input.dispatchEvent(new Event("input"));
      await settle();
      row(b, "c:t2").focus();
      key(row(b, "c:t2"), "ContextMenu");
      await settle();
      await Promise.all(document.getAnimations().map((x) => (x.finish(), x.finished)));
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});

describe("tc-chat-history: content search and tags", () => {
  const TAGGED: ChatConversation[] = [
    { id: "a", title: "Acme renewal", updatedAt: NOW - 1000, tags: ["Customers", "Q4"], messages: ["Renewal depends on SSO"] },
    { id: "b", title: "Kafka lag", updatedAt: NOW - 2000, tags: ["Engineering"], messages: ["The consumer group rebalanced after the deploy", "SSO is unrelated"] },
    { id: "c", title: "Offsite plan", updatedAt: NOW - 3000, messages: ["Lisbon in May, the venue confirmed the dates and asked about SSO badges for the guests"] },
    { id: "d", title: "SSO rollout", updatedAt: NOW - 4000, tags: ["Engineering", "Q4", "Security"] },
  ];
  const mountTagged = (extra = html``) =>
    fixture<TcChatHistory>(html`<tc-chat-history .conversations=${TAGGED} .now=${NOW} .tags=${["Q4"]}>${extra}</tc-chat-history>`);
  const search = async (el: TcChatHistory, q: string) => {
    const input = el.querySelector<HTMLInputElement>(".ui-chh__input")!;
    input.value = q;
    input.dispatchEvent(new Event("input"));
    await settle();
  };
  /** A row's accessible name: its aria-label, else its text without the hidden parts */
  const name = (r: Element) => {
    const label = r.getAttribute("aria-label");
    if (label) return label;
    const copy = r.cloneNode(true) as Element;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove());
    return copy.textContent!.replace(/\s+/g, " ").trim();
  };
  const names = (el: Element) => [...el.querySelectorAll(".ui-chh__item")].map(name);
  const chips = (el: Element) => [...el.querySelectorAll<HTMLElement>('.ui-chh__tagbar [role="radio"]')];

  test("a title match stays in its group; chats matched by a message follow under Messages, with the match marked", async () => {
    const el = await mountTagged();
    await search(el, "sso");
    expect(heads(el)).toEqual(["Today 1", "Messages 3"]);
    expect(names(el)[0]).toBe("SSO rollout, tagged Engineering, Q4, Security");
    expect(row(el, "c:d").hasAttribute("aria-label")).toBe(false);
    const hit = row(el, "c:a");
    expect(hit.dataset.hit).toBe("");
    expect(name(hit)).toBe("Acme renewal, message: Renewal depends on SSO, tagged Customers, Q4");
    expect(hit.querySelector(".ui-chh__hit-text mark")!.textContent).toBe("SSO");
    expect(hit.querySelector(".ui-chh__hit-from")!.textContent).toBe("Acme renewal");
    // A long message starts a few words before the match, with an ellipsis
    expect(row(el, "c:c").querySelector(".ui-chh__hit-text")!.textContent!.startsWith("…")).toBe(true);
    expect(status(el)).toBe("4 chats match");
    // Enter on a message match opens its chat
    const values: (string | null)[] = [];
    el.addEventListener("tc-value-change", (e) => values.push((e as CustomEvent<ChatValueChange>).detail.value));
    hit.focus();
    key(hit, "Enter");
    expect(values).toEqual(["a"]);
  });

  test("tc-search is cancelable: prevented, the page's messageHits are shown instead of searching `messages`", async () => {
    const el = await mountTagged();
    const queries: string[] = [];
    el.addEventListener("tc-search", (e) => {
      queries.push((e as CustomEvent<{ query: string }>).detail.query);
      e.preventDefault();
    });
    await search(el, "venue");
    expect(queries).toEqual(["venue"]);
    expect(el.querySelector(".ui-chh__hit")).toBeNull();
    el.messageHits = [{ chat: "b", text: "We picked the venue last week" }];
    await settle();
    expect(heads(el)).toEqual(["Messages 1"]);
    expect(row(el, "c:b").querySelector(".ui-chh__hit-text mark")!.textContent).toBe("venue");
    expect(status(el)).toBe("1 chat match");
  });

  test("tags show as pills (two, then +N); the tag filter narrows the list, moves with the arrows and is cancelable", async () => {
    const el = await mountTagged();
    const pills = [...row(el, "c:d").querySelectorAll(".ui-chh__tag")].map((t) => t.textContent);
    expect(pills).toEqual(["Engineering", "Q4", "+1"]);
    // `tags` first, then the rest by name
    expect(chips(el).map((c) => c.textContent)).toEqual(["All", "Q4", "Customers", "Engineering", "Security"]);
    expect(el.querySelector('.ui-chh__tagbar')!.getAttribute("aria-label")).toBe("Filter by tag");
    expect(chips(el).filter((c) => c.tabIndex === 0)).toHaveLength(1);
    const picked: (string | null)[] = [];
    el.addEventListener("tc-tag-filter-change", (e) => picked.push((e as CustomEvent<ChatTagFilterChange>).detail.tagFilter));
    chips(el)[0].focus();
    key(chips(el)[0], "ArrowRight");
    await settle();
    expect(el.tagFilter).toBe("Q4");
    expect(picked).toEqual(["Q4"]);
    expect(document.activeElement).toBe(chips(el)[1]);
    expect(names(el).map((t) => t.split(",")[0])).toEqual(["Acme renewal", "SSO rollout"]);
    expect(heads(el)).toEqual(["Today 2"]);
    expect(status(el)).toBe("2 chats match");
    // Search and tag together
    await search(el, "acme");
    expect(names(el).map((t) => t.split(",")[0])).toEqual(["Acme renewal"]);
    await search(el, "");
    // Controlled: prevented, the filter stays
    el.addEventListener("tc-tag-filter-change", (e) => e.preventDefault(), { once: true });
    chips(el)[4].click();
    await settle();
    expect(el.tagFilter).toBe("Q4");
    el.tagFilter = "Security";
    await settle();
    expect(names(el).map((t) => t.split(",")[0])).toEqual(["SSO rollout"]);
    el.tagFilter = "Nothing";
    await settle();
    expect(el.querySelector(".ui-chh__empty")!.textContent).toBe("No chats tagged “Nothing”");
  });

  test("no tags anywhere: no tag filter", async () => {
    const el = await mount();
    expect(el.querySelector(".ui-chh__tagbar")).toBeNull();
  });

  test("the menu ticks tags on and off and adds new ones; tc-tags-change is cancelable", async () => {
    const el = await mountTagged();
    const changes: ChatTagsChange[] = [];
    el.addEventListener("tc-tags-change", (e) => changes.push((e as CustomEvent<ChatTagsChange>).detail));
    row(el, "c:c").focus();
    key(row(el, "c:c"), "ContextMenu");
    await settle();
    const group = el.querySelector('.ui-chh__menu [role="group"][aria-label="Tags"]')!;
    const boxes = [...group.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')];
    expect(boxes.map((b) => [b.textContent!.trim(), b.getAttribute("aria-checked")])).toEqual([
      ["Q4", "false"],
      ["Customers", "false"],
      ["Engineering", "false"],
      ["Security", "false"],
    ]);
    boxes[0].click();
    await settle();
    expect(changes).toEqual([{ id: "c", tags: ["Q4"] }]);
    expect(el.conversations.find((c) => c.id === "c")!.tags).toEqual(["Q4"]);
    expect(status(el)).toBe("Tagged “Offsite plan” Q4");
    expect(focused()).toBe("c:c");
    // Add tag…: a field in the row; Enter adds it, focus back on the row
    key(row(el, "c:c"), "ContextMenu");
    await settle();
    const add = [...el.querySelectorAll<HTMLElement>(".ui-chh__menu-item")].find((b) => b.textContent!.includes("Add tag"))!;
    add.click();
    await settle();
    const field = el.querySelector<HTMLInputElement>(".ui-chh__rename")!;
    expect(field.getAttribute("aria-label")).toBe("Add tag");
    expect(document.activeElement).toBe(field);
    field.value = "Travel";
    field.dispatchEvent(new Event("input"));
    key(field, "Enter");
    await settle();
    expect(el.conversations.find((c) => c.id === "c")!.tags).toEqual(["Q4", "Travel"]);
    expect(focused()).toBe("c:c");
    // Untick, prevented: the tags stay
    el.addEventListener("tc-tags-change", (e) => e.preventDefault(), { once: true });
    key(row(el, "c:c"), "ContextMenu");
    await settle();
    const q4 = [...el.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')].find((b) => b.textContent!.includes("Q4"))!;
    expect(q4.getAttribute("aria-checked")).toBe("true");
    q4.click();
    await settle();
    expect(el.conversations.find((c) => c.id === "c")!.tags).toEqual(["Q4", "Travel"]);
    // Escape in the field cancels
    key(row(el, "c:c"), "ContextMenu");
    await settle();
    [...el.querySelectorAll<HTMLElement>(".ui-chh__menu-item")].find((b) => b.textContent!.includes("Add tag"))!.click();
    await settle();
    const again = el.querySelector<HTMLInputElement>(".ui-chh__rename")!;
    again.value = "Nope";
    again.dispatchEvent(new Event("input"));
    key(again, "Escape");
    await settle();
    expect(el.conversations.find((c) => c.id === "c")!.tags).toEqual(["Q4", "Travel"]);
  });

  test("React wrapper: an uncontrolled tag filter survives a re-render; onTagsChange and searchMessages are called", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const filters: (string | null)[] = [];
    const searched: string[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(ChatHistory, {
        defaultConversations: TAGGED,
        now: NOW,
        onTagFilterChange: (t) => void filters.push(t),
        searchMessages: (q) => void searched.push(q),
        messageHits: searched.length ? [{ chat: "d", text: "nothing here" }] : undefined,
        "data-n": n,
      } as React.ComponentProps<typeof ChatHistory>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    chips(el)[2].click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(filters).toEqual(["Engineering"]);
    expect(el.tagFilter).toBe("Engineering");
    await search(el, "deploy");
    expect(searched).toEqual(["deploy"]);
    // The page searches: `messages` aren't searched by the element
    expect(el.querySelector(".ui-chh__hit")).toBeNull();
    await act(async () => root.unmount());
  });

  test("React wrapper: a controlled tag filter stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    let set: (t: string | null) => void = () => {};
    const asked: (string | null)[] = [];
    function App() {
      const [tag, setTag] = React.useState<string | null>("Q4");
      set = setTag;
      return React.createElement(ChatHistory, { defaultConversations: TAGGED, now: NOW, tagFilter: tag, onTagFilterChange: (t) => void asked.push(t) } as React.ComponentProps<typeof ChatHistory>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    chips(el)[0].click();
    await settle();
    expect(asked).toEqual([null]);
    expect(el.tagFilter).toBe("Q4");
    await act(async () => set(null));
    await settle();
    expect(el.tagFilter).toBeNull();
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"])
    test(`axe: no violations in either look (${theme}) with tags, the tag filter, message matches and the tag menu`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: ${theme === "dark" ? "#0e0e10" : "#fff"}; padding: 8px">
        <tc-chat-history .conversations=${TAGGED} .now=${NOW} value="a"></tc-chat-history>
        <tc-chat-history look="clean" heading="Clean chats" .conversations=${TAGGED} .now=${NOW} value="b" tag-filter="Q4"></tc-chat-history>
      </div>`);
      const [a, b] = [...wrap.querySelectorAll<TcChatHistory>("tc-chat-history")];
      await search(a, "sso");
      row(b, "c:d").focus();
      key(row(b, "c:d"), "ContextMenu");
      await settle();
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});

/* Agent sessions – what Session List did: status, unread, branch and detail, grouping by project or status, Archive */
describe("tc-chat-history – agent sessions", () => {
  const M = 60_000;
  const SESSIONS: ChatConversation[] = [
    { id: "a", title: "Booking calendar", status: "waiting", project: "sample-tracker", branch: "feature/booking-calendar", updatedAt: NOW - 2 * M, unread: true },
    { id: "b", title: "Fix CSV export", status: "running", project: "sample-tracker", branch: "fix/sample-export", updatedAt: NOW - 1 * M, detail: "Running tests" },
    { id: "c", title: "Weekly report", status: "done", project: "facility-reports", updatedAt: NOW - 26 * 60 * M, pinned: true },
    { id: "d", title: "Chart upgrade", status: "failed", project: "facility-reports", updatedAt: NOW - 50 * 60 * M },
    { id: "e", title: "Explain scheduling", status: "idle", updatedAt: new Date(NOW - 3 * 24 * 60 * M).toISOString(), detail: "Answered" },
  ];
  const labels = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-chh__head-row")].map((h) => h.querySelector(".ui-chh__group-label")!.textContent);
  const ids = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-chh__item")].map((r) => r.dataset.key!.slice(2));
  const make = (look: "standard" | "clean" = "standard", by = "project") =>
    fixture<TcChatHistory>(html`<tc-chat-history look=${look} group-by=${by} archivable .conversations=${SESSIONS} .now=${NOW}></tc-chat-history>`);

  for (const look of ["standard", "clean"] as const)
    test(`${look}: group-by="project" – Pinned, then projects A–Z, then Other; newest first`, async () => {
      const el = await make(look);
      expect(el.groupBy).toBe("project");
      expect(labels(el)).toEqual(["Pinned", "facility-reports", "sample-tracker", "Other"]);
      expect(ids(el)).toEqual(["c", "d", "b", "a", "e"]);
      expect(el.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1);
    });

  test('group-by="status" and "folder"; "date" is the default', async () => {
    const el = await make("standard", "status");
    expect(labels(el)).toEqual(["Pinned", "Needs you", "Running", "Failed", "Idle"]);
    el.groupBy = "folder";
    el.folders = [{ id: "f", label: "Lab" }];
    el.conversations = SESSIONS.map((s) => (s.id === "d" ? { ...s, folder: "f" } : s));
    await settle();
    expect(labels(el)).toEqual(["Pinned", "Lab", "No folder"]);
    const plain = await fixture<TcChatHistory>(html`<tc-chat-history .conversations=${SESSIONS} .now=${NOW}></tc-chat-history>`);
    expect(plain.groupBy).toBe("date");
    expect(labels(plain)[1]).toBe("Today");
  });

  test("each row: a status mark, an unread dot, and the branch, detail and time on a second line – all said in words", async () => {
    const el = await make();
    expect(el.hasAttribute("data-rich")).toBe(true);
    const a = row(el, "c:a");
    expect(a.querySelector(".ui-chh__status")!.getAttribute("data-status")).toBe("waiting");
    expect(a.querySelector(".ui-chh__status")!.getAttribute("aria-hidden")).toBe("true");
    expect(a.querySelector(".ui-chh__unread")).not.toBeNull();
    expect(a.getAttribute("aria-label")).toBe("Booking calendar, feature/booking-calendar, 2m ago, Needs you, unread");
    expect(row(el, "c:b").querySelector(".ui-chh__branch")!.textContent).toBe("fix/sample-export");
    expect(row(el, "c:b").querySelector(".ui-chh__detail")!.textContent).toBe("Running tests · 1m ago");
    expect(row(el, "c:e").querySelector(".ui-chh__detail")!.textContent).toBe("Answered · 3d ago");
    // Every row as tall, so windowing can still place them
    const h = row(el, "c:a").offsetHeight;
    expect([...el.querySelectorAll<HTMLElement>(".ui-chh__row")].every((r) => r.offsetHeight === h)).toBe(true);
    el.conversations = SESSIONS.map(({ branch: _b, detail: _d, ...s }) => s);
    await settle();
    expect(el.hasAttribute("data-rich")).toBe(false);
    expect(row(el, "c:a").querySelector(".ui-chh__meta")).toBeNull();
    expect(row(el, "c:a").getAttribute("aria-label")).toBe("Booking calendar, Needs you, unread");
  });

  test("search also matches a session's project, branch and detail", async () => {
    const el = await make();
    const input = el.querySelector<HTMLInputElement>(".ui-chh__input")!;
    for (const [q, want] of [["sample-export", ["b"]], ["facility", ["c", "d"]], ["running tests", ["b"]]] as const) {
      input.value = q;
      input.dispatchEvent(new Event("input"));
      await settle();
      expect(ids(el)).toEqual(want);
    }
  });

  test("Archive: in the menu and on hover only with `archivable`; cancelable tc-archive, then the chat leaves and focus moves on", async () => {
    const el = await make();
    const seen: string[] = [];
    el.addEventListener("tc-archive", (e) => seen.push((e as CustomEvent<ChatDeleteDetail>).detail.conversation.title));
    expect(row(el, "c:d").querySelector('.ui-chh__acts [title="Archive"]')).not.toBeNull();
    row(el, "c:d").focus();
    key(row(el, "c:d"), "ContextMenu");
    await settle();
    const items = () => [...el.querySelectorAll<HTMLElement>(".ui-chh__menu-item")];
    expect(items().map((i) => i.textContent!.replace(/\s+/g, "").trim())).toEqual(["RenameF2", "Pin", "Archive", "Delete⌫"]);
    items()[2].click();
    await settle();
    expect(seen).toEqual(["Chart upgrade"]);
    expect(row(el, "c:d")).toBeNull();
    expect(status(el)).toBe("Archived “Chart upgrade”");
    expect(focused()).toBe("c:b");
    // Prevented: the chat stays
    el.addEventListener("tc-archive", (e) => e.preventDefault(), { once: true });
    row(el, "c:b").querySelector<HTMLButtonElement>('[title="Archive"]')!.click();
    await settle();
    expect(row(el, "c:b")).not.toBeNull();
    el.archivable = false;
    await settle();
    expect(row(el, "c:b").querySelector('[title="Archive"]')).toBeNull();
  });

  test("times follow the locale, and a date from another year says the year", async () => {
    const el = await fixture<TcChatHistory>(
      html`<tc-chat-history locale="de" group-by="status" .now=${NOW} .conversations=${[
        { id: "x", title: "X", status: "idle", updatedAt: NOW - 1000, detail: "d" },
        { id: "y", title: "Y", status: "idle", updatedAt: NOW - 400 * 24 * 60 * M, detail: "d" },
      ]}></tc-chat-history>`,
    );
    expect(row(el, "c:x").querySelector(".ui-chh__detail")!.textContent).toContain(new Intl.RelativeTimeFormat("de", { numeric: "auto", style: "narrow" }).format(0, "second"));
    expect(row(el, "c:y").querySelector(".ui-chh__detail")!.textContent).toContain(String(new Date(NOW - 400 * 24 * 60 * M).getFullYear()));
  });

  test("React: onArchive gets the chat, and returning false keeps it", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const seen: string[] = [];
    await act(async () =>
      root.render(React.createElement(ChatHistory, { defaultConversations: SESSIONS, now: NOW, groupBy: "status", archivable: true, onArchive: (id) => (seen.push(id), id === "a" ? false : undefined) })),
    );
    await settle();
    const el = host.querySelector<TcChatHistory>("tc-chat-history")!;
    await act(async () => row(el, "c:a").querySelector<HTMLButtonElement>('[title="Archive"]')!.click());
    await act(async () => row(el, "c:b").querySelector<HTMLButtonElement>('[title="Archive"]')!.click());
    await settle();
    expect(seen).toEqual(["a", "b"]);
    expect(row(el, "c:a")).not.toBeNull();
    expect(row(el, "c:b")).toBeNull();
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"])
    test(`axe (${theme}): sessions with status, unread and second lines, in both looks`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: ${theme === "dark" ? "#0e0e10" : "#fff"}; padding: 8px">
        <tc-chat-history group-by="project" archivable .conversations=${SESSIONS} .now=${NOW} value="b"></tc-chat-history>
        <tc-chat-history look="clean" group-by="status" heading="Sessions" archivable .conversations=${SESSIONS} .now=${NOW} value="a"></tc-chat-history>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});
