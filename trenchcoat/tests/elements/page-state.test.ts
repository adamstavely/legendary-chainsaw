/*
 * <tc-page-state> in real browsers: every status's words and name, decorative with none, each scene and its colour,
 * the seven scenes moved in from their own elements keeping their shape, a caption of the page's own, pausing off
 * screen, finite motion, dark colours, a call to action, the React wrapper and axe in both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import { pageStateWords, TcPageState, type PageStateKind } from "../../src/elements/page-state";
import { PageState } from "../../src/elements/react/page-state";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const STATUSES = Object.keys(pageStateWords) as PageStateKind[];
const make = (status: PageStateKind, extra = "") =>
  fixture<TcPageState>(html`<tc-page-state status=${status} style=${extra}></tc-page-state>`);
const attr = (el: Element, sel: string, name: string) => el.querySelector(sel)?.getAttribute(name);

describe("tc-page-state", () => {
  test("every status says what happened in visible words and in its name, or is decorative without words", async () => {
    expect(STATUSES).toHaveLength(14);
    for (const status of STATUSES) {
      const el = await make(status);
      expect(el.dataset.ui).toBe("pgs");
      expect(el.getAttribute("status")).toBe(status);
      expect(getComputedStyle(el).aspectRatio).toBe("3 / 2");
      const words = pageStateWords[status];
      if (words) {
        expect(el.querySelector(".ui-pgs-caption")!.textContent).toBe(words);
        expect(el.getAttribute("role")).toBe("img");
        expect(el.getAttribute("aria-label")).toBe(words);
      } else {
        expect(el.querySelector(".ui-pgs-caption")).toBeNull();
        expect(el.getAttribute("aria-hidden")).toBe("true");
      }
      cleanup();
    }
    expect(pageStateWords).toMatchObject({ offline: "You're offline", "not-found": "Page not found", "region-unavailable": "Not available in your region", "nothing-found": "" });
  });

  test("label and caption name it; caption \"\" and no label make it decorative", async () => {
    const el = await make("nothing-found");
    el.label = "No cases match";
    await settle();
    expect(el.getAttribute("aria-label")).toBe("No cases match");
    el.label = "";
    el.status = "offline";
    el.caption = "Reconnecting…";
    await settle();
    expect(el.querySelector(".ui-pgs-caption")!.textContent).toBe("Reconnecting…");
    expect(el.getAttribute("aria-label")).toBe("Reconnecting…");
    el.caption = "";
    await settle();
    expect(el.querySelector(".ui-pgs-caption")).toBeNull();
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.getAttribute("aria-hidden")).toBe("true");
    el.caption = undefined;
    await settle();
    expect(el.getAttribute("aria-label")).toBe("You're offline");
  });

  test("the seven moved scenes keep their shape", async () => {
    const nf = await make("nothing-found");
    expect(nf.querySelectorAll(".ui-pgs-row")).toHaveLength(3);
    expect(attr(nf, ".ui-pgs-lens", "r")).toBe("32");
    const off = await make("offline");
    expect(attr(off, ".ui-pgs-cloud", "d")).toBe("M80 132h52a20 20 0 0 0 2-40 28 28 0 0 0-54-4 22 22 0 0 0 0 44Z");
    expect(attr(off, ".ui-pgs-link", "d")).toBe("M142 112h17M175 112h13");
    const sw = await make("something-wrong");
    expect(attr(sw, ".ui-pgs-warn", "d")).toBe("m160 60 26 46H134Z");
    expect(sw.querySelectorAll(".ui-pgs-left .ui-pgs-tile, .ui-pgs-right .ui-pgs-tile")).toHaveLength(2);
    const le = await make("link-expired");
    expect(le.querySelectorAll(".ui-pgs-chain")).toHaveLength(2);
    expect(attr(le, ".ui-pgs-hand", "d")).toBe("M206 60V47");
    const na = await make("no-access");
    expect(attr(na, ".ui-pgs-body", "width")).toBe("56");
    expect(na.querySelectorAll(".ui-pgs-key")).toHaveLength(2);
    const lr = await make("limit-reached");
    expect(attr(lr, ".ui-pgs-arc", "d")).toBe("M122 128a38 38 0 0 1 76 0");
    expect(attr(lr, ".ui-pgs-needle", "d")).toBe("M160 128 192 125");
    const fu = await make("first-use");
    expect(fu.querySelectorAll(".ui-pgs-slot")).toHaveLength(5);
    expect(attr(fu, ".ui-pgs-plus", "d")).toBe("M160 52v20M150 62h20");
    // Their colours came with them
    expect(getComputedStyle(off.querySelector(".ui-pgs-cloud")!).fill).toBe("rgb(220, 232, 251)");
    expect(getComputedStyle(sw.querySelector(".ui-pgs-warn")!).fill).toBe("rgb(251, 231, 207)");
    expect(getComputedStyle(fu.querySelector(".ui-pgs-spot-tile")!).fill).toBe("rgb(37, 99, 235)");
  });

  test("every status draws a scene, and the palettes differ – slate, blue, amber, purple", async () => {
    const marks = new Map<PageStateKind, string>();
    for (const status of STATUSES) {
      const el = await make(status);
      expect(el.querySelector(".ui-pgs-art")!.children.length).toBeGreaterThan(0);
      marks.set(status, getComputedStyle(el).getPropertyValue("--tc-page-state-mark").trim());
      cleanup();
    }
    const groups = new Set([marks.get("not-found"), marks.get("coming-soon"), marks.get("maintenance"), marks.get("access-requested")]);
    expect(groups.size).toBe(4);
    expect(marks.get("offline")).toBe(marks.get("coming-soon"));
    expect(marks.get("region-unavailable")).toBe(marks.get("not-found"));
    expect(marks.get("ai-unavailable")).toBe(marks.get("access-requested"));
  });

  test("ai-unavailable: the assistant's mark with a pause badge, its sparkle dimming once, and its words", async () => {
    const el = await make("ai-unavailable");
    expect(el.getAttribute("aria-label")).toBe("AI is unavailable");
    expect(el.querySelector(".ui-pgs-sparkle")).not.toBeNull();
    const dim = getComputedStyle(el.querySelector(".ui-pgs-sparkle")!);
    expect(dim.animationName).toBe("ui-pgs-dim");
    expect(dim.animationIterationCount).toBe("1");
    // The pause badge: two bars
    expect(el.querySelector(".ui-pgs-settle path.ui-pgs-ink")!.getAttribute("d")).toBe("M200 126v16M212 126v16");
  });

  test("off screen the motion holds, and runs on when it's back", async () => {
    const el = await make("offline", "position: absolute; top: 5000px; width: 200px");
    await expect.poll(() => el.hasAttribute("data-paused")).toBe(true);
    expect(getComputedStyle(el.querySelector(".ui-pgs-link")!).animationPlayState).toBe("paused");
    el.style.top = "0";
    await expect.poll(() => el.hasAttribute("data-paused")).toBe(false);
  });

  test("the motion is finite, and dark follows color-scheme", async () => {
    expect(TcPageState.css).not.toMatch(/\binfinite\b/);
    const wrap = await fixture(html`<div data-tc-theme="dark"><tc-page-state status="maintenance"></tc-page-state></div>`);
    expect(getComputedStyle(wrap.querySelector(".ui-pgs-tile")!).fill).toBe("rgb(42, 42, 46)");
  });

  test("React wrapper: props reach the host, and the ref gets it", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const ref = React.createRef<TcPageState>();
    await act(async () => root.render(React.createElement(PageState, { className: "mine", status: "coming-soon", ref })));
    await settle();
    const el = host.querySelector<TcPageState>("tc-page-state")!;
    expect(el.classList.contains("mine")).toBe(true);
    expect(el.getAttribute("aria-label")).toBe("Coming soon");
    expect(ref.current).toBe(el);
    await act(async () => root.unmount());
    host.remove();
  });

  test("a call to action: primary and secondary buttons under the drawing, which becomes the image", async () => {
    const el = await make("something-wrong");
    el.action = { label: "Retry" };
    el.secondaryAction = { label: "Status page", href: "#status" };
    await settle();
    expect(el.hasAttribute("data-actions")).toBe(true);
    // The host is no longer an image (its buttons would vanish for screen readers); the frame is
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.hasAttribute("aria-hidden")).toBe(false);
    const frame = el.querySelector(".ui-pgs-frame")!;
    // something-wrong has no words of its own: the frame is decorative, the buttons are still reachable
    expect(frame.getAttribute("aria-hidden")).toBe("true");
    el.label = "The case list couldn't load";
    await settle();
    expect(frame.getAttribute("role")).toBe("img");
    expect(frame.getAttribute("aria-label")).toBe("The case list couldn't load");
    const primary = el.querySelector<HTMLButtonElement>('button[data-action="primary"]')!;
    const secondary = el.querySelector<HTMLAnchorElement>('a[data-action="secondary"]')!;
    expect(primary.textContent).toBe("Retry");
    expect(primary.dataset.variant).toBe("primary");
    expect(secondary.getAttribute("href")).toBe("#status");
    expect(secondary.dataset.variant).toBe("secondary");
    // The drawing keeps its 3 : 2 frame; the host grows to hold the buttons
    const box = frame.getBoundingClientRect();
    expect(Math.abs(box.width / box.height - 1.5)).toBeLessThan(0.02);
    expect(el.getBoundingClientRect().height).toBeGreaterThan(box.height + primary.getBoundingClientRect().height - 1);
    expect(primary.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.bottom);
  });

  test("tc-action says which was pressed; preventing it keeps a link from being followed", async () => {
    const el = await make("session-expired");
    el.action = { label: "Sign in again", href: "#signin" };
    el.secondaryAction = { label: "Go home" };
    await settle();
    const seen: unknown[] = [];
    el.addEventListener("tc-action", (e) => {
      const { detail } = e as CustomEvent<{ id: string }>;
      seen.push(detail);
      if (detail.id === "primary") e.preventDefault();
    });
    const before = location.hash;
    el.querySelector<HTMLAnchorElement>('[data-action="primary"]')!.click();
    expect(location.hash).toBe(before);
    el.querySelector<HTMLButtonElement>('[data-action="secondary"]')!.click();
    expect(seen).toEqual([
      { id: "primary", action: { label: "Sign in again", href: "#signin" } },
      { id: "secondary", action: { label: "Go home" } },
    ]);
    // Keyboard: the buttons are ordinary tab stops in order
    el.querySelector<HTMLElement>('[data-action="primary"]')!.focus();
    expect(document.activeElement?.textContent).toBe("Sign in again");
  });

  test("the page's own slot=\"actions\" children sit in the actions row, whenever they arrive", async () => {
    const el = await make("offline");
    expect(el.hasAttribute("data-actions")).toBe(false);
    const mine = document.createElement("button");
    mine.slot = "actions";
    mine.textContent = "Work offline";
    el.append(mine);
    await expect.poll(() => el.hasAttribute("data-actions")).toBe(true);
    expect(el.querySelector(".ui-pgs-frame")!.getAttribute("aria-label")).toBe("You're offline");
    // Laid out after the drawing
    expect(mine.getBoundingClientRect().top).toBeGreaterThanOrEqual(el.querySelector(".ui-pgs-frame")!.getBoundingClientRect().bottom);
    mine.remove();
    await expect.poll(() => el.hasAttribute("data-actions")).toBe(false);
    expect(el.getAttribute("role")).toBe("img");
    expect(getComputedStyle(el).aspectRatio).toBe("3 / 2");
  });

  test("React: action and onTcAction", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const ids: string[] = [];
    await act(async () =>
      root.render(React.createElement(PageState, { status: "first-use", action: { label: "Open a case" }, onTcAction: (e) => ids.push(e.detail.id) })),
    );
    await settle();
    host.querySelector<HTMLButtonElement>('[data-action="primary"]')!.click();
    expect(ids).toEqual(["primary"]);
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: with a call to action, in both themes", async () => {
    for (const scheme of ["light", "dark"])
      for (const status of ["something-wrong", "offline"] as PageStateKind[]) {
        const wrap = await fixture(html`<div data-tc-theme=${scheme} style=${`background: Canvas; color-scheme: ${scheme}`}><tc-page-state status=${status} .action=${{ label: "Retry" }} .secondaryAction=${{ label: "Status page", href: "#s" }}></tc-page-state></div>`);
        await finish(wrap);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => v.id)).toEqual([]);
      }
  });

  test("axe: no violations in every status, in both themes", async () => {
    for (const scheme of ["light", "dark"])
      for (const status of STATUSES) {
        const wrap = await fixture(html`<div style=${`background: Canvas; color-scheme: ${scheme}`}><tc-page-state status=${status}></tc-page-state></div>`);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => v.id)).toEqual([]);
      }
  });
});
