/*
 * tc-chat-message: the article and its name in both looks, the side per sender and `align`, the header's author and
 * time words, grouped messages, text and children, attachments (only safe links), the status line with Retry and its
 * cancelable event, streaming, the shared clock, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { TcChatMessage } from "../../src/elements/chat-message";
import { chatTime } from "../../src/elements/internal/chat-clock";
import { ChatBubble } from "../../src/elements/react/chat-message";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const NOW = new Date(2026, 2, 12, 15, 40).getTime();
const q = <T extends Element = HTMLElement>(el: Element, sel: string) => el.querySelector<T>(sel);

describe("tc-chat-message", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: an article named by its author and time`, async () => {
      const el = await fixture<TcChatMessage>(html`<tc-chat-message look=${look} sender="user" author="Dana Ortiz" .time=${NOW - 5 * 60_000} .now=${NOW} locale="en-US" text="Hello"></tc-chat-message>`);
      expect(el.dataset.ui).toBe("cmsg");
      expect(el.dataset.look).toBe(look);
      expect(el.getAttribute("role")).toBe("article");
      const name = document.getElementById(el.getAttribute("aria-labelledby")!)!.textContent!;
      expect(name).toContain("Dana Ortiz");
      expect(name).toContain("2026");
      expect(q(el, ".ui-cmsg__author")!.textContent).toBe("Dana Ortiz");
      expect(q(el, ".ui-cmsg__time")!.textContent).toBe(chatTime(NOW - 5 * 60_000, NOW, "en-US"));
      expect(q(el, ".ui-cmsg__time")!.getAttribute("datetime")).toBe(new Date(NOW - 5 * 60_000).toISOString());
    });
  }

  test("the side follows the sender, and align moves it", async () => {
    const wrap = await fixture<HTMLElement>(html`<div>
      <tc-chat-message sender="user" text="a"></tc-chat-message>
      <tc-chat-message sender="assistant" text="b"></tc-chat-message>
      <tc-chat-message sender="system" text="c"></tc-chat-message>
      <tc-chat-message sender="tool" text="d"></tc-chat-message>
      <tc-chat-message sender="user" align="start" text="e"></tc-chat-message>
    </div>`);
    const sides = [...wrap.querySelectorAll<TcChatMessage>("tc-chat-message")].map((m) => m.dataset.side);
    expect(sides).toEqual(["end", "start", "center", "start", "start"]);
    // People at the end have no avatar; the assistant and tool get the agent shape
    const msgs = wrap.querySelectorAll("tc-chat-message");
    expect(q(msgs[0], ".ui-cmsg__avatar")).toBeNull();
    expect(q(msgs[1], ".ui-cmsg__avatar")!.hasAttribute("data-agent")).toBe(true);
    expect(q(msgs[4], ".ui-cmsg__avatar")!.hasAttribute("data-agent")).toBe(false);
    expect(getComputedStyle(msgs[0]).alignItems).toBe("flex-end");
  });

  test("time words: just now, minutes, today, yesterday; renamed labels; no author uses the sender's name", async () => {
    const day = new Date(NOW);
    const yesterday = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 9, 5).getTime();
    const el = await fixture<TcChatMessage>(html`<tc-chat-message .time=${NOW - 10_000} .now=${NOW} locale="en-US" text="x"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__time")!.textContent).toBe("Just now");
    expect(q(el, ".ui-cmsg__author")!.textContent).toBe("Assistant");
    el.time = yesterday;
    el.labels = { yesterday: "Gestern", assistant: "Helper" };
    await settle();
    expect(q(el, ".ui-cmsg__time")!.textContent).toMatch(/^Gestern /);
    expect(q(el, ".ui-cmsg__author")!.textContent).toBe("Helper");
  });

  test("grouped hides the header and avatar but keeps the name", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message grouped author="Facilities Desk" .time=${NOW} .now=${NOW} text="More"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__head")!.hidden).toBe(true);
    expect(q(el, ".ui-cmsg__avatar")).toBeNull();
    expect(document.getElementById(el.getAttribute("aria-labelledby")!)!.textContent).toContain("Facilities Desk");
  });

  test("text keeps line breaks; children are the body when there's no text; actions go last", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message text=${"one\ntwo"}></tc-chat-message>`);
    expect(getComputedStyle(q(el, ".ui-cmsg__bubble")!).whiteSpace).toBe("pre-wrap");
    const rich = await fixture<TcChatMessage>(html`<tc-chat-message sender="user"><p class="body">Rich <b>reply</b></p><div slot="actions" class="acts">actions</div></tc-chat-message>`);
    expect(q(rich, ".ui-cmsg__bubble")).toBeNull();
    const body = q(rich, ".body")!;
    const acts = q(rich, ".acts")!;
    expect(getComputedStyle(body).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(acts.getBoundingClientRect().top).toBeGreaterThanOrEqual(body.getBoundingClientRect().bottom);
  });

  test("attachments: chips with size and type, linked only when the URL is safe", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message
      locale="en-US"
      .attachments=${[
        { name: "sheet.pdf", size: 248_000, type: "PDF", href: "https://example.org/sheet.pdf" },
        { name: "evil.html", href: "javascript:alert(1)" },
        { name: "notes.txt", size: 820 },
      ]}
    ></tc-chat-message>`);
    const list = q(el, ".ui-cmsg__files")!;
    expect(list.getAttribute("aria-label")).toBe("Attachments");
    const items = list.querySelectorAll(".ui-cmsg__file");
    expect(items[0].tagName).toBe("A");
    expect(items[0].textContent).toContain("248 kB");
    expect(items[0].textContent).toContain("PDF");
    expect(items[1].tagName).toBe("SPAN");
    expect(items[2].textContent).toContain("820 byte");
  });

  test("status: sending, sent, failed with Retry – tc-retry is cancelable; not prevented it shows Sending… until status changes", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message sender="user" message-id="m9" status="sending" text="Hi"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__status")!.textContent).toContain("Sending…");
    expect(q(el, ".ui-cmsg__status")!.getAttribute("role")).toBe("status");
    el.status = "sent";
    await settle();
    expect(q(el, ".ui-cmsg__status")!.textContent).toContain("Sent");
    el.status = "failed";
    await settle();
    expect(q(el, ".ui-cmsg__status--failed")!.textContent).toContain("Not sent");
    const seen = vi.fn();
    const stop = (e: Event) => {
      seen((e as CustomEvent).detail);
      e.preventDefault();
    };
    el.addEventListener("tc-retry", stop);
    q<HTMLButtonElement>(el, ".ui-cmsg__retry")!.click();
    await settle();
    expect(seen).toHaveBeenCalledWith({ messageId: "m9" });
    expect(q(el, ".ui-cmsg__retry")).not.toBeNull();
    el.removeEventListener("tc-retry", stop);
    q<HTMLButtonElement>(el, ".ui-cmsg__retry")!.click();
    await settle();
    expect(q(el, ".ui-cmsg__retry")).toBeNull();
    expect(q(el, ".ui-cmsg__status")!.textContent).toContain("Sending…");
    el.status = "sent";
    await settle();
    expect(q(el, ".ui-cmsg__status")!.textContent).toContain("Sent");
  });

  test("streaming: a caret and aria-busy; children get a caret of their own", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message streaming text="Typing"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__bubble .ui-cmsg__caret")).not.toBeNull();
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(document.getElementById(el.getAttribute("aria-labelledby")!)!.textContent).toContain("still writing");
    el.streaming = false;
    await settle();
    expect(el.hasAttribute("aria-busy")).toBe(false);
    expect(q(el, ".ui-cmsg__caret")).toBeNull();
    const rich = await fixture<TcChatMessage>(html`<tc-chat-message streaming><p>Partial</p></tc-chat-message>`);
    expect(q(rich, ".ui-cmsg__caret--alone")).not.toBeNull();
  });

  test("without now it keeps its own clock", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message .time=${Date.now() - 1000} text="x"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__time")!.textContent).toBe("Just now");
  });

  test("an unsafe avatar URL falls back to initials", async () => {
    const el = await fixture<TcChatMessage>(html`<tc-chat-message author="Facilities Desk" avatar="javascript:alert(1)"></tc-chat-message>`);
    expect(q(el, ".ui-cmsg__img")).toBeNull();
    expect(q(el, ".ui-cmsg__avatar")!.textContent!.trim()).toBe("FD");
  });

  test("React: props reach the element and onRetry fires with the id", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onRetry = vi.fn();
    await act(async () => root.render(React.createElement(ChatBubble, { sender: "user", author: "Dana Ortiz", messageId: "m2", text: "Hi", status: "failed", onRetry })));
    await settle();
    const el = host.querySelector<TcChatMessage>("tc-chat-message")!;
    expect(el.author).toBe("Dana Ortiz");
    q<HTMLButtonElement>(el, ".ui-cmsg__retry")!.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry.mock.calls[0][0]).toBe("m2");
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: no violations, in both looks and both themes", async () => {
    for (const theme of ["light", "dark"]) {
      for (const look of ["standard", "clean"]) {
        const wrap = await fixture<HTMLElement>(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base); color: var(--tc-text-primary)">
          <tc-chat-message look=${look} sender="user" author="Dana Ortiz" .time=${NOW - 60_000} .now=${NOW} text="Can I book the confocal?" status="sent"></tc-chat-message>
          <tc-chat-message look=${look} author="Facilities Desk" .time=${NOW} .now=${NOW} text="Yes – Thursday 09:00–12:00." .attachments=${[{ name: "booking.ics", size: 2048, href: "https://example.org/b.ics" }]}></tc-chat-message>
          <tc-chat-message look=${look} sender="system" .time=${NOW} .now=${NOW} text="Priya Shah joined"></tc-chat-message>
          <tc-chat-message look=${look} sender="tool" text="booking.create → ok"></tc-chat-message>
          <tc-chat-message look=${look} sender="user" text="Not sent one" status="failed"></tc-chat-message>
        </div>`);
        await finish(wrap);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => `${theme}/${look}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
        cleanup();
      }
    }
  });
});
