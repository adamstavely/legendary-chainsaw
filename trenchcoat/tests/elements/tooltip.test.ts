/*
 * <tc-tooltip> in real browsers: hover waits its open delay and leaving cancels it, the close delay, focus and touch
 * opening at once, Escape, the shared warm-up of a group (instant while one is open or just closed, one at a time,
 * cooling down after skipDelay), groups kept apart, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/tooltip";
import type { TcTooltip } from "../../src/elements/tooltip";
import { Tooltip } from "../../src/elements/react/tooltip";
import { cleanup, finish, fixture, settle } from "./helpers";

let group = 0;
const tip = (el: Element) => el.querySelector<HTMLElement>('[role="tooltip"]')!;
const shown = (el: Element) => !tip(el).hidden;
const zone = (el: Element) => el.querySelector<HTMLElement>(".tc-settings")!;
const enter = async (el: Element, pointerType = "mouse") => {
  zone(el).dispatchEvent(new PointerEvent("pointerenter", { pointerType }));
  await settle();
};
const leave = async (el: Element) => {
  zone(el).dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  await settle();
};
const advance = async (ms: number) => {
  vi.advanceTimersByTime(ms);
  await settle();
};

describe("tc-tooltip", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    group++;
  });
  afterEach(() => {
    cleanup();
    if (vi.isFakeTimers()) vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  test("hover waits for the open delay, and leaving closes it at once", async () => {
    const el = await fixture<TcTooltip>(html`<tc-tooltip text="About temperature" open-delay="400" group=${`g${group}`}></tc-tooltip>`);
    expect(el.openDelay).toBe(400);
    await enter(el);
    expect(shown(el)).toBe(false);
    await advance(399);
    expect(shown(el)).toBe(false);
    await advance(1);
    expect(shown(el)).toBe(true);
    expect(el.isOpen).toBe(true);
    await leave(el);
    expect(shown(el)).toBe(false);
  });

  test("a pointer passing over doesn't open it", async () => {
    const el = await fixture<TcTooltip>(html`<tc-tooltip text="Help" group=${`g${group}`}></tc-tooltip>`);
    expect(el.openDelay).toBe(500);
    await enter(el);
    await advance(200);
    await leave(el);
    await advance(1000);
    expect(shown(el)).toBe(false);
  });

  test("close delay keeps the text a moment after the pointer leaves", async () => {
    const el = await fixture<TcTooltip>(html`<tc-tooltip text="Help" open-delay="0" close-delay="150" group=${`g${group}`}></tc-tooltip>`);
    await enter(el);
    expect(shown(el)).toBe(true);
    await leave(el);
    expect(shown(el)).toBe(true);
    // Coming back before it closes keeps it open
    await enter(el);
    await advance(200);
    expect(shown(el)).toBe(true);
    await leave(el);
    await advance(150);
    expect(shown(el)).toBe(false);
  });

  test("focus and touch open at once; Escape closes at once, close delay or not", async () => {
    const el = await fixture<TcTooltip>(html`<tc-tooltip text="Help" open-delay="800" close-delay="400" group=${`g${group}`}></tc-tooltip>`);
    el.querySelector("button")!.focus();
    await settle();
    expect(shown(el)).toBe(true);
    el.querySelector("button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(shown(el)).toBe(false);
    el.querySelector("button")!.blur();
    await settle();
    await enter(el, "touch");
    expect(shown(el)).toBe(true);
  });

  test("a group warms up: the next opens at once and replaces the open one, then cools after skipDelay", async () => {
    const g = `g${group}`;
    const wrap = await fixture(html`<div>
      <tc-tooltip text="One" open-delay="500" skip-delay="300" group=${g}></tc-tooltip>
      <tc-tooltip text="Two" open-delay="500" skip-delay="300" group=${g}></tc-tooltip>
    </div>`);
    const [a, b] = wrap.querySelectorAll("tc-tooltip");
    await enter(a);
    await advance(500);
    expect(shown(a)).toBe(true);
    // Straight across: no delay, and only one shows
    await enter(b);
    expect(shown(b)).toBe(true);
    expect(shown(a)).toBe(false);
    // Just closed: still warm
    await leave(b);
    await advance(200);
    await enter(a);
    expect(shown(a)).toBe(true);
    // Cooled down: the delay again
    await leave(a);
    await advance(301);
    await enter(b);
    expect(shown(b)).toBe(false);
    await advance(500);
    expect(shown(b)).toBe(true);
  });

  test("groups are apart: another group's open tooltip doesn't warm this one or close it", async () => {
    const wrap = await fixture(html`<div>
      <tc-tooltip text="One" open-delay="300" group=${`a${group}`}></tc-tooltip>
      <tc-tooltip text="Two" open-delay="300" group=${`b${group}`}></tc-tooltip>
    </div>`);
    const [a, b] = wrap.querySelectorAll("tc-tooltip");
    await enter(a);
    await advance(300);
    await enter(b);
    expect(shown(b)).toBe(false);
    expect(shown(a)).toBe(true);
    await advance(300);
    expect(shown(b)).toBe(true);
  });

  test("React: the delays pass through", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(Tooltip, { text: "Help", openDelay: 120, closeDelay: 40, skipDelay: 90, group: `r${group}` })));
    await settle();
    const el = host.querySelector<TcTooltip>("tc-tooltip")!;
    expect([el.openDelay, el.closeDelay, el.skipDelay, el.group]).toEqual([120, 40, 90, `r${group}`]);
    await act(async () => root.unmount());
    host.remove();
  });

  for (const look of ["standard", "clean"])
    for (const theme of ["light", "dark"])
      test(`axe: open, ${look}, ${theme}`, async () => {
        // axe schedules its own work with setTimeout
        vi.useRealTimers();
        const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: var(--tc-surface-base); padding: 64px 8px 8px">
          <tc-tooltip look=${look} label="About sampling" text="Temperature changes sampling variability." group=${`x${group}`}></tc-tooltip>
        </div>`);
        const el = wrap.querySelector("tc-tooltip")!;
        el.querySelector("button")!.focus();
        await settle();
        expect(shown(el)).toBe(true);
        await finish(wrap);
        const { violations } = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
        expect(violations.map((v) => v.id)).toEqual([]);
      });
});
