/*
 * tc-unread-divider: the separator and its name in both looks, the count and renamed words, bringing itself into view
 * on arrival, the pill at the right edge while it's out of view, Jump and Mark as read with their events, tc-seen once,
 * the arrival announcement, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { TcUnreadDivider } from "../../src/elements/unread-divider";
import { UnreadDivider } from "../../src/elements/react/unread-divider";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const msgs = (n: number, from = 0) => Array.from({ length: n }, (_, i) => html`<p style="height: 60px; margin: 0">Message ${from + i + 1}</p>`);

const inView = (el: Element, box: Element) => {
  const r = el.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  return r.top >= b.top && r.bottom <= b.bottom;
};

/** A 240px thread: `before` read messages, the divider, then `after` unread ones */
async function thread(before: number, after: number, attrs: Partial<TcUnreadDivider> = {}) {
  const box = await fixture<HTMLElement>(html`<div class="thread" style="height: 240px; overflow-y: auto; padding: 0 8px">
    ${msgs(before)}<tc-unread-divider .count=${attrs.count} ?no-scroll=${attrs.noScroll ?? false} ?no-mark-read=${attrs.noMarkRead ?? false} variant=${attrs.variant ?? "wavy"}></tc-unread-divider>${msgs(after, before)}
  </div>`);
  const el = box.querySelector<TcUnreadDivider>("tc-unread-divider")!;
  await settle();
  // Arrival scrolls the line into view: let it land, so a test's own scroll isn't undone by it afterwards
  if (!attrs.noScroll) await expect.poll(() => inView(el.querySelector(".ui-unr__rule")!, box), { timeout: 3000 }).toBe(true);
  return { box, el };
}
const rule = (el: Element) => el.querySelector<HTMLElement>(".ui-unr__rule")!;
const pill = () => document.querySelector<HTMLElement>(".ui-unr__pill");

describe("tc-unread-divider", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a separator named "New messages below", the word on the line, waves either side`, async () => {
      const el = await fixture<TcUnreadDivider>(html`<tc-unread-divider look=${look}></tc-unread-divider>`);
      await settle();
      expect(el.dataset.ui).toBe("unr");
      expect(el.dataset.look).toBe(look);
      const r = rule(el);
      expect(r.getAttribute("role")).toBe("separator");
      const name = document.getElementById(r.getAttribute("aria-labelledby")!)!.textContent!.replace(/\s+/g, " ").trim();
      expect(name).toBe("New messages below");
      const word = el.querySelector(".ui-unr__word")!;
      expect([...word.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join("").trim()).toBe("New");
      expect(el.querySelectorAll(".ui-unr__wave")).toHaveLength(2);
      // The two waves don't share a pattern id
      const ids = [...el.querySelectorAll("pattern")].map((p) => p.id);
      expect(new Set(ids).size).toBe(2);
      // Not a tab stop: focus only lands here from Jump
      expect(el.tabIndex).toBe(-1);
    });
  }

  test("variant: wavy and zigzag draw a pattern; line, dashed and dotted a rule in that style", async () => {
    const el = await fixture<TcUnreadDivider>(html`<tc-unread-divider></tc-unread-divider>`);
    const path = () => el.querySelector("pattern path")?.getAttribute("d") ?? null;
    await settle();
    const wave = path();
    el.variant = "zigzag";
    await settle();
    expect(path()).not.toBeNull();
    expect(path()).not.toBe(wave);
    expect(path()).toMatch(/^M[\d .L]+$/);
    for (const [variant, style] of [["line", "solid"], ["dashed", "dashed"], ["dotted", "dotted"]] as const) {
      el.variant = variant;
      await settle();
      expect(el.querySelector(".ui-unr__wave")).toBeNull();
      const lines = [...el.querySelectorAll<HTMLElement>(".ui-unr__line")];
      expect(lines).toHaveLength(2);
      expect(getComputedStyle(lines[0]).borderTopStyle).toBe(style);
      expect(parseFloat(getComputedStyle(lines[0]).borderTopWidth)).toBeGreaterThan(0);
    }
  });

  test("count: on the line and in the name; variant=line draws a rule; labels rename the words", async () => {
    const el = await fixture<TcUnreadDivider>(html`<tc-unread-divider count="4" variant="line"></tc-unread-divider>`);
    await settle();
    expect(el.querySelector(".ui-unr__word")!.textContent!.replace(/\s+/g, " ").trim()).toBe("4 new messages below");
    expect(el.querySelectorAll(".ui-unr__line")).toHaveLength(2);
    expect(el.querySelector(".ui-unr__wave")).toBeNull();
    el.labels = { newCount: "{count} nouveaux", below: "messages ci-dessous" };
    await settle();
    expect(el.querySelector(".ui-unr__word")!.textContent!.replace(/\s+/g, " ").trim()).toBe("4 nouveaux messages ci-dessous");
  });

  test("arrival: brings itself into view in its thread with a little above it, and says once what's new", async () => {
    const { box, el } = await thread(12, 4, { count: 4 });
    expect(box.scrollTop).toBeGreaterThan(0);
    expect(inView(rule(el), box)).toBe(true);
    // Some of what came before still shows above the line
    expect(rule(el).getBoundingClientRect().top - box.getBoundingClientRect().top).toBeGreaterThan(20);
    await expect.poll(() => el.querySelector('[role="status"]')!.textContent, { timeout: 3000 }).toBe("4 new messages since you were last here");
  });

  test("no-scroll leaves the thread where it is – and the pill offers the way down", async () => {
    const { box, el } = await thread(12, 4, { noScroll: true });
    expect(box.scrollTop).toBe(0);
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    expect(pill()!.querySelector(".ui-unr__jump")!.textContent!.trim()).toBe("New messages");
    // At the thread's bottom edge, inside it
    const p = pill()!.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    expect(p.bottom).toBeLessThanOrEqual(b.bottom);
    expect(p.top).toBeGreaterThan(b.top + b.height / 2);
    expect(el.querySelector('[role="status"]')).not.toBeNull();
  });

  test("scrolled past it: the pill at the top edge; Jump fires tc-jump, brings the line back and puts focus on it", async () => {
    const { box, el } = await thread(4, 14, { count: 14 });
    // tc-seen fired on arrival; from here on it doesn't fire again
    const seen = vi.fn();
    el.addEventListener("tc-seen", seen);
    box.scrollTop = box.scrollHeight;
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    const p = pill()!;
    expect(p.getAttribute("role")).toBe("toolbar");
    expect(p.getAttribute("aria-label")).toBe("Unread messages");
    expect(p.getBoundingClientRect().top).toBeLessThan(box.getBoundingClientRect().top + box.clientHeight / 2);
    expect(p.querySelector(".ui-unr__jump")!.textContent!.trim()).toBe("14 new messages");
    const jumps: string[] = [];
    el.addEventListener("tc-jump", (e) => jumps.push((e as CustomEvent).detail.place));
    p.querySelector<HTMLButtonElement>(".ui-unr__jump")!.click();
    expect(jumps).toEqual(["above"]);
    expect(inView(rule(el), box)).toBe(true);
    expect(document.activeElement).toBe(el);
    await expect.poll(() => pill(), { timeout: 3000 }).toBeNull();
    expect(seen).not.toHaveBeenCalled();
  });

  test("a prevented tc-jump leaves the scroll alone", async () => {
    const { box, el } = await thread(4, 14);
    box.scrollTop = box.scrollHeight;
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    el.addEventListener("tc-jump", (e) => e.preventDefault());
    const at = box.scrollTop;
    pill()!.querySelector<HTMLButtonElement>(".ui-unr__jump")!.click();
    expect(box.scrollTop).toBe(at);
  });

  test("Mark as read: tc-mark-read, cancelable; not prevented, the line and the pill go", async () => {
    const { box, el } = await thread(4, 14);
    box.scrollTop = box.scrollHeight;
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-mark-read", stop);
    pill()!.querySelector<HTMLButtonElement>(".ui-unr__mark")!.click();
    await settle();
    expect(el.read).toBe(false);
    el.removeEventListener("tc-mark-read", stop);
    pill()!.querySelector<HTMLButtonElement>(".ui-unr__mark")!.click();
    await settle();
    expect(el.read).toBe(true);
    expect(el.hasAttribute("read")).toBe(true);
    expect(getComputedStyle(el).display).toBe("none");
    expect(pill()).toBeNull();
  });

  test("no-mark-read leaves only Jump on the pill; Escape puts the pill away until the line is seen again", async () => {
    const { box } = await thread(4, 14, { noMarkRead: true });
    box.scrollTop = box.scrollHeight;
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    expect(pill()!.querySelector(".ui-unr__mark")).toBeNull();
    const jump = pill()!.querySelector<HTMLButtonElement>(".ui-unr__jump")!;
    jump.focus();
    jump.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await expect.poll(() => pill() === null || !pill()!.matches(":popover-open, [data-placed]"), { timeout: 3000 }).toBe(true);
  });

  test("React: props reach the element and callbacks fire", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.cssText = "height: 200px; overflow-y: auto";
    const root = createRoot(host);
    const onMarkRead = vi.fn();
    const onSeen = vi.fn();
    const items = Array.from({ length: 12 }, (_, i) => React.createElement("p", { key: i, style: { height: 60, margin: 0 } }, `Message ${i + 1}`));
    await act(async () => root.render(React.createElement(React.Fragment, null, items.slice(0, 2), React.createElement(UnreadDivider, { key: "d", count: 10, onMarkRead, onSeen }), items.slice(2))));
    await settle();
    const el = host.querySelector<TcUnreadDivider>("tc-unread-divider")!;
    expect(el.count).toBe(10);
    await expect.poll(() => onSeen.mock.calls.length, { timeout: 3000 }).toBe(1);
    host.scrollTop = host.scrollHeight;
    await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
    pill()!.querySelector<HTMLButtonElement>(".ui-unr__mark")!.click();
    expect(onMarkRead).toHaveBeenCalledTimes(1);
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: no violations, in both looks and both themes, with the pill showing", async () => {
    for (const scheme of ["light", "dark"]) {
      for (const look of ["standard", "clean"]) {
        const wrap = await fixture<HTMLElement>(html`<div style=${`background: Canvas; color: CanvasText; color-scheme: ${scheme}`}>
          <div class="thread" style="height: 240px; overflow-y: auto; padding: 0 8px">
            ${msgs(3)}<tc-unread-divider look=${look} count="12"></tc-unread-divider>${msgs(12, 3)}
          </div>
        </div>`);
        const box = wrap.querySelector<HTMLElement>(".thread")!;
        await settle();
        box.scrollTop = box.scrollHeight;
        await expect.poll(() => pill(), { timeout: 3000 }).not.toBeNull();
        await finish(wrap);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => `${scheme}/${look}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
        cleanup();
      }
    }
  });
});
