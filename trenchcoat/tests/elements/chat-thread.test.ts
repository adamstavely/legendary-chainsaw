/*
 * tc-chat-thread: the log and its name in both looks, messages drawn with date lines and grouping, opening at the
 * latest message, following new ones while at the bottom, staying put and offering Jump to latest with a count while
 * scrolled up, Load earlier (cancelable, Loading…, keeping the reader's place, the error and Try again), the unread
 * line, the page's own children, the empty state, the keys, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { TcChatThread, type ChatThreadMessage } from "../../src/elements/chat-thread";
import type { TcChatMessage } from "../../src/elements/chat-message";
import { ChatThread } from "../../src/elements/react/chat-thread";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const NOW = new Date(2026, 2, 12, 15, 40).getTime();
const DAY = 86_400_000;

/** n messages, alternating people and the assistant, a minute apart and ending at NOW; long enough to scroll */
const make = (n: number, prefix = "m", end = NOW): ChatThreadMessage[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}${i + 1}`,
    sender: i % 2 ? "assistant" : "user",
    author: i % 2 ? "Facilities Desk" : "Dana Ortiz",
    time: end - (n - 1 - i) * 10 * 60_000,
    text: `${prefix} message ${i + 1}: the confocal microscope in room B214 is booked on Thursday morning from nine to twelve.`,
  }));

async function thread(messages: ChatThreadMessage[], extra: Partial<TcChatThread> = {}) {
  const el = await fixture<TcChatThread>(html`<tc-chat-thread
    style="height: 300px; width: 420px"
    .now=${NOW}
    locale="en-US"
    .messages=${messages}
    .unreadFrom=${extra.unreadFrom}
    ?has-earlier=${extra.hasEarlier ?? false}
  ></tc-chat-thread>`);
  await settle(el);
  return el;
}
const atBottom = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 24;
const pill = (el: Element) => el.querySelector<HTMLButtonElement>(".ui-cthd__jump");
/** Scrolls like a reader: sets the position and lets the scroll event land */
async function scrollTo(el: HTMLElement, top: number) {
  el.scrollTop = top;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await settle(el);
}

describe("tc-chat-thread", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a focusable log named Conversation`, async () => {
      const el = await fixture<TcChatThread>(html`<tc-chat-thread look=${look} .messages=${make(2)} .now=${NOW}></tc-chat-thread>`);
      expect(el.dataset.ui).toBe("cthd");
      expect(el.dataset.look).toBe(look);
      expect(el.getAttribute("role")).toBe("log");
      expect(el.getAttribute("aria-live")).toBe("polite");
      expect(el.getAttribute("aria-label")).toBe("Conversation");
      expect(el.tabIndex).toBe(0);
      el.label = "Facilities Desk chat";
      await settle();
      expect(el.getAttribute("aria-label")).toBe("Facilities Desk chat");
    });
  }

  test("draws the messages with a date line between days and groups an author's consecutive messages", async () => {
    const msgs: ChatThreadMessage[] = [
      { id: "a", sender: "user", author: "Dana Ortiz", time: NOW - DAY, text: "Yesterday's question" },
      { id: "b", sender: "assistant", author: "Desk", time: NOW - DAY + 60_000, text: "Yesterday's answer" },
      { id: "c", sender: "assistant", author: "Desk", time: NOW - DAY + 120_000, text: "And one more" },
      { id: "d", sender: "user", author: "Dana Ortiz", time: NOW - 60_000, text: "Today's" },
    ];
    const el = await thread(msgs);
    expect([...el.querySelectorAll(".ui-cthd__day")].map((d) => d.textContent!.trim())).toEqual(["Yesterday", "Today"]);
    const rendered = [...el.querySelectorAll<TcChatMessage>("tc-chat-message")];
    expect(rendered.map((m) => m.messageId)).toEqual(["a", "b", "c", "d"]);
    expect(rendered.map((m) => m.grouped)).toEqual([false, false, true, false]);
    expect(rendered[3].sender).toBe("user");
  });

  test("opens at the latest message and follows new ones while there", async () => {
    const el = await thread(make(12));
    expect(el.scrollHeight).toBeGreaterThan(el.clientHeight);
    await expect.poll(() => atBottom(el)).toBe(true);
    expect(el.atLatest).toBe(true);
    el.messages = [...el.messages, ...make(2, "n", NOW + 60_000)];
    await settle(el);
    await expect.poll(() => atBottom(el)).toBe(true);
    // A reply that grows while streaming stays in view too
    const last = el.messages[el.messages.length - 1];
    el.messages = el.messages.map((m) => (m === last ? { ...m, text: `${m.text} ${"More words arriving as the reply streams. ".repeat(8)}`, streaming: true } : m));
    await settle(el);
    await expect.poll(() => atBottom(el)).toBe(true);
    expect(pill(el)).toBeNull();
  });

  test("scrolled up: stays put as messages arrive, counts them on the pill, and Jump goes back to the latest", async () => {
    const el = await thread(make(12));
    await expect.poll(() => atBottom(el)).toBe(true);
    await scrollTo(el, 0);
    await expect.poll(() => pill(el)).not.toBeNull();
    expect(pill(el)!.textContent).toContain("Jump to latest");
    expect(pill(el)!.textContent).not.toContain("new");
    const first = el.querySelector<HTMLElement>("tc-chat-message")!;
    const before = first.getBoundingClientRect().top;
    el.messages = [...el.messages, ...make(2, "n", NOW + 60_000)];
    await settle(el);
    await expect.poll(() => pill(el)?.textContent ?? "").toContain("2 new");
    expect(el.scrollTop).toBe(0);
    expect(first.getBoundingClientRect().top).toBeCloseTo(before, 0);
    pill(el)!.click();
    await settle(el);
    await expect.poll(() => atBottom(el)).toBe(true);
    expect(document.activeElement).toBe(el);
    await expect.poll(() => pill(el)).toBeNull();
  });

  test("Load earlier: tc-load-earlier with the first id; not prevented it shows Loading… and keeps the reader's place when they arrive", async () => {
    const el = await thread(make(8), { hasEarlier: true });
    const seen = vi.fn();
    el.addEventListener("tc-load-earlier", (e) => seen((e as CustomEvent).detail));
    await scrollTo(el, 0);
    const reading = el.querySelector<HTMLElement>("tc-chat-message")!;
    const before = reading.getBoundingClientRect().top;
    el.querySelector<HTMLButtonElement>(".ui-cthd__more")!.click();
    await settle(el);
    expect(seen).toHaveBeenCalledWith({ before: "m1" });
    expect(el.loadingEarlier).toBe(true);
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.querySelector(".ui-cthd__more")!.textContent).toContain("Loading earlier messages…");
    el.messages = [...make(4, "e", NOW - 2 * 3_600_000), ...el.messages];
    await settle(el);
    await expect.poll(() => el.loadingEarlier).toBe(false);
    await expect.poll(() => Math.round(reading.getBoundingClientRect().top - before)).toBe(0);
    expect(el.scrollTop).toBeGreaterThan(0);
  });

  test("Load earlier prevented: no Loading…; earlier-failed says so with Try again", async () => {
    const el = await thread(make(3), { hasEarlier: true });
    el.addEventListener("tc-load-earlier", (e) => e.preventDefault());
    el.querySelector<HTMLButtonElement>(".ui-cthd__more")!.click();
    await settle(el);
    expect(el.loadingEarlier).toBe(false);
    el.earlierFailed = true;
    await settle(el);
    expect(el.querySelector(".ui-cthd__error")!.textContent).toContain("Couldn't load earlier messages");
    expect(el.querySelector(".ui-cthd__more")!.textContent).toContain("Try again");
  });

  test("unread-from puts an unread line with the count before that message", async () => {
    const el = await thread(make(10), { unreadFrom: "m8" });
    const line = el.querySelector("tc-unread-divider")!;
    expect(line).not.toBeNull();
    expect(line.nextElementSibling!.getAttribute("message-id")).toBe("m8");
    expect((line as HTMLElement & { count?: number }).count).toBe(3);
  });

  test("the page's own children: no empty state, and an appended child is followed", async () => {
    const el = await fixture<TcChatThread>(html`<tc-chat-thread style="height: 200px">
      ${Array.from({ length: 10 }, (_, i) => html`<p style="height: 50px; margin: 0">Line ${i + 1}</p>`)}
    </tc-chat-thread>`);
    await settle(el);
    expect(el.querySelector(".ui-cthd__empty")).toBeNull();
    await expect.poll(() => atBottom(el)).toBe(true);
    const p = document.createElement("p");
    p.style.cssText = "height: 50px; margin: 0";
    p.textContent = "New line";
    el.append(p);
    await expect.poll(() => atBottom(el)).toBe(true);
  });

  test("empty, it says so", async () => {
    const el = await fixture<TcChatThread>(html`<tc-chat-thread .labels=${{ empty: "Ask the desk anything" }}></tc-chat-thread>`);
    expect(el.querySelector(".ui-cthd__empty")!.textContent).toBe("Ask the desk anything");
  });

  test("keys: Home to the top, End back to the latest", async () => {
    const el = await thread(make(12));
    el.focus();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }));
    await expect.poll(() => el.scrollTop).toBe(0);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true, cancelable: true }));
    await expect.poll(() => el.scrollTop).toBeGreaterThan(0);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
    await expect.poll(() => atBottom(el)).toBe(true);
  });

  test("React: a promise from onLoadEarlier shows Loading…, and a rejection shows Try again", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    let reject: (e: Error) => void = () => {};
    const onLoadEarlier = vi.fn(() => new Promise<void>((_, no) => (reject = no)));
    await act(async () => root.render(React.createElement(ChatThread, { messages: make(3), now: NOW, hasEarlier: true, onLoadEarlier, style: { height: 240 } })));
    await settle();
    const el = host.querySelector<TcChatThread>("tc-chat-thread")!;
    await act(async () => el.querySelector<HTMLButtonElement>(".ui-cthd__more")!.click());
    expect(onLoadEarlier).toHaveBeenCalledWith("m1", expect.anything());
    await expect.poll(() => el.loadingEarlier).toBe(true);
    await act(async () => reject(new Error("offline")));
    await expect.poll(() => el.loadingEarlier).toBe(false);
    await expect.poll(() => el.querySelector(".ui-cthd__error")?.textContent ?? "").toContain("Couldn't load");
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: no violations, in both looks and both themes, with the pill showing", async () => {
    for (const theme of ["light", "dark"]) {
      for (const look of ["standard", "clean"]) {
        const wrap = await fixture<HTMLElement>(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
          <tc-chat-thread look=${look} style="height: 280px; width: 400px" has-earlier .now=${NOW} .messages=${[...make(10), { id: "f", sender: "user", text: "Failed one", status: "failed" }]}></tc-chat-thread>
        </div>`);
        const el = wrap.querySelector<TcChatThread>("tc-chat-thread")!;
        await settle(wrap);
        await scrollTo(el, 0);
        await expect.poll(() => pill(el)).not.toBeNull();
        await finish(wrap);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => `${theme}/${look}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
        cleanup();
      }
    }
  });
});
