/*
 * <tc-skeleton> and <tc-shimmer-text> in real browsers – the React components' contract and regression checks, ported;
 * and <tc-shimmer-fade>: the delay, the least time shown, the cross-fade, reduced motion, aria-busy and its wrapper.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/shimmer-loader";
import { TcShimmerText, TcSkeleton, type TcShimmerFade } from "../../src/elements/shimmer-loader";
import { ShimmerFade } from "../../src/elements/react/shimmer-loader";
import { cleanup, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const until = async (check: () => boolean, ms = 2000) => {
  const end = performance.now() + ms;
  while (!check() && performance.now() < end) await new Promise((r) => setTimeout(r, 16));
};

describe("tc-skeleton", () => {
  test("the host is the root; classes and DOM attributes stay on it", async () => {
    const el = await fixture<TcSkeleton>(html`<tc-skeleton class="mine" data-consumer="yes" width="120"></tc-skeleton>`);
    expect(el.dataset.ui).toBe("shm");
    expect(el.classList.contains("mine")).toBe(true);
    expect(el.getAttribute("data-consumer")).toBe("yes");
    expect(el.style.width).toBe("120px");
    expect(getComputedStyle(el).height).toBe("12px");
  });

  test("sizes: numbers are px, strings any length; circle uses width for both sides", async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div style="width: 400px">
      <tc-skeleton width="45%" .height=${10} radius="8"></tc-skeleton>
      <tc-skeleton circle .width=${40}></tc-skeleton>
    </div>`);
    const [a, b] = wrap.querySelectorAll<TcSkeleton>("tc-skeleton");
    expect(a.style.width).toBe("45%");
    expect(a.style.height).toBe("10px");
    expect(a.style.borderRadius).toBe("8px");
    expect(b.getBoundingClientRect().width).toBe(40);
    expect(b.getBoundingClientRect().height).toBe(40);
    expect(b.style.borderRadius).toBe("50%");
    b.circle = false;
    b.width = undefined;
    await settle();
    expect(b.style.width).toBe("");
    expect(b.style.borderRadius).toBe("");
  });

  test("hidden from assistive tech unless the caller says otherwise", async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div><tc-skeleton></tc-skeleton><tc-skeleton aria-hidden="false" aria-label="Loading avatar"></tc-skeleton></div>`);
    const [a, b] = wrap.querySelectorAll("tc-skeleton");
    expect(a.getAttribute("aria-hidden")).toBe("true");
    expect(b.getAttribute("aria-hidden")).toBe("false");
  });

  test("the sweeps move on transform, never background-position, and rest after a few passes (2.2.2)", () => {
    const css = TcSkeleton.css;
    expect(css).not.toMatch(/background-position/);
    expect(css).not.toMatch(/infinite;/);
    expect(css).toMatch(/--tc-shimmer-loader-passes: 3;/);
    expect(css).toMatch(/@keyframes ui-shm-sweep \{\s*from \{ transform: translateX\(-100%\); \}/);
  });

  test("off screen a shimmer gets data-off (its sweep holds); back on screen it runs again", async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div style="height: 100px; overflow: auto">
      <tc-skeleton></tc-skeleton><tc-shimmer-text text="Thinking…"></tc-shimmer-text><div style="height: 2000px"></div>
    </div>`);
    const block = wrap.querySelector("tc-skeleton")!;
    const text = wrap.querySelector("tc-shimmer-text")!;
    wrap.scrollTop = 1500;
    await until(() => block.hasAttribute("data-off") && text.hasAttribute("data-off"));
    expect(block.hasAttribute("data-off") && text.hasAttribute("data-off")).toBe(true);
    expect(getComputedStyle(block, "::after").animationPlayState).toBe("paused");
    wrap.scrollTop = 0;
    await until(() => !block.hasAttribute("data-off"));
    expect(block.hasAttribute("data-off")).toBe(false);
  });

  test("removed from the page, it stops being watched", async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div style="height: 100px; overflow: auto"><tc-skeleton></tc-skeleton><div style="height: 2000px"></div></div>`);
    const block = wrap.querySelector("tc-skeleton")!;
    block.remove();
    wrap.scrollTop = 1500;
    await new Promise((r) => setTimeout(r, 150));
    expect(block.hasAttribute("data-off")).toBe(false);
  });
});

describe("tc-shimmer-text", () => {
  test("the host is the root; the duration is a variable on it", async () => {
    const el = await fixture<TcShimmerText>(html`<tc-shimmer-text class="mine" role="status" duration="3" text="Thinking…"></tc-shimmer-text>`);
    expect(el.dataset.ui).toBe("shm-text");
    expect(el.classList.contains("mine")).toBe(true);
    expect(el.getAttribute("role")).toBe("status");
    expect(el.style.getPropertyValue("--tc-shimmer-loader-text-dur")).toBe("3s");
  });

  test("reads once: the brighter copy in the band is hidden from assistive tech", async () => {
    const el = await fixture<TcShimmerText>(html`<tc-shimmer-text role="status" text="Thinking…"></tc-shimmer-text>`);
    const band = el.querySelector(".ui-shm-text__clip")!;
    expect(band.getAttribute("aria-hidden")).toBe("true");
    expect(band.textContent).toBe("Thinking…");
    expect(el.textContent).toBe("Thinking…Thinking…");
    // The label's own colour is real text colour (contrast), not a transparent fill
    expect(TcShimmerText.css).toMatch(/\[data-ui="shm-text"\] \{[^}]*color: var\(--tc-text-muted/);
    expect(TcShimmerText.css).not.toMatch(/text-fill-color: transparent/);
  });

  test("rich content is cloned for the label and the band", async () => {
    const b = document.createElement("b");
    b.textContent = "Working";
    const el = await fixture<TcShimmerText>(html`<tc-shimmer-text .content=${b}></tc-shimmer-text>`);
    expect(el.querySelectorAll("b").length).toBe(2);
    expect(b.isConnected).toBe(false);
  });

  test("axe: no violations", async () => {
    const wrap = await fixture(html`<div>
      <tc-skeleton></tc-skeleton>
      <tc-skeleton aria-hidden="false" role="img" aria-label="Loading avatar" circle width="40"></tc-skeleton>
      <tc-shimmer-text role="status" text="Thinking…"></tc-shimmer-text>
    </div>`);
    const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});

describe("tc-shimmer-fade", () => {
  const make = (o: { loading?: boolean; delay?: number; min?: number; placeholder?: boolean } = {}) =>
    fixture<TcShimmerFade>(
      html`<tc-shimmer-fade ?loading=${o.loading} .delay=${o.delay ?? 60} .minDuration=${o.min ?? 150} lines="2">${o.placeholder ? html`<p slot="placeholder">Fetching…</p>` : ""}<p class="real">Sequencer run 318 queued</p></tc-shimmer-fade>`,
    );
  const real = (el: Element) => el.querySelector<HTMLElement>(".real")!;
  const shown = (e: Element) => getComputedStyle(e).display !== "none";

  test("not loading: just the content; no lines, not busy", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("shm-fade");
    expect(shown(real(el))).toBe(true);
    expect(shown(el.querySelector(".ui-shm-fade__lines")!)).toBe(false);
    expect(el.querySelector(".ui-shm-fade__lines")!.getAttribute("aria-hidden")).toBe("true");
    expect(el.querySelectorAll(".ui-shm-fade__lines tc-skeleton")).toHaveLength(2);
    expect(el.hasAttribute("aria-busy")).toBe(false);
  });

  test("a load faster than the delay never shows the lines", async () => {
    const el = await make({ delay: 300 });
    el.loading = true;
    await settle();
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.phase).toBe("waiting");
    expect(shown(real(el))).toBe(true);
    el.loading = false;
    await settle();
    expect(el.phase).toBe("content");
    expect(el.hasAttribute("aria-busy")).toBe(false);
    await new Promise((r) => setTimeout(r, 350));
    expect(el.phase).toBe("content");
  });

  test("a slow load: lines after the delay in the content's place, kept min-duration, then a cross-fade to the content", async () => {
    const el = await make({ delay: 40, min: 250 });
    el.loading = true;
    await settle();
    await expect.poll(() => el.phase).toBe("shimmer");
    expect(shown(real(el))).toBe(false);
    expect(shown(el.querySelector(".ui-shm-fade__lines")!)).toBe(true);
    const at = performance.now();
    el.loading = false;
    await settle();
    // Still the lines: they stay for min-duration
    expect(el.phase).toBe("shimmer");
    expect(el.getAttribute("aria-busy")).toBe("true");
    await expect.poll(() => el.phase, { timeout: 2000 }).not.toBe("shimmer");
    expect(performance.now() - at).toBeGreaterThanOrEqual(200);
    // Fading: the content back, the lines over it fading out
    if (el.phase === "fading") {
      expect(shown(real(el))).toBe(true);
      expect(getComputedStyle(el.querySelector(".ui-shm-fade__lines")!).position).toBe("absolute");
    }
    await expect.poll(() => el.phase, { timeout: 2000 }).toBe("content");
    expect(el.hasAttribute("aria-busy")).toBe(false);
    expect(shown(real(el))).toBe(true);
    expect(shown(el.querySelector(".ui-shm-fade__lines")!)).toBe(false);
  });

  test("loading again while it fades goes back to waiting", async () => {
    const el = await make({ delay: 20, min: 20 });
    el.loading = true;
    await expect.poll(() => el.phase).toBe("shimmer");
    el.loading = false;
    await expect.poll(() => el.phase).toBe("fading");
    el.loading = true;
    await settle();
    expect(el.phase).toBe("waiting");
    await expect.poll(() => el.phase).toBe("shimmer");
  });

  test("reduced motion swaps without the fade", async () => {
    const mm = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((q: string) => (q.includes("reduce") ? ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList) : mm.call(window, q)));
    const el = await make({ delay: 20, min: 20 });
    el.loading = true;
    await expect.poll(() => el.phase).toBe("shimmer");
    const seen: string[] = [];
    const mo = new MutationObserver(() => seen.push(el.dataset.phase!));
    mo.observe(el, { attributes: true, attributeFilter: ["data-phase"] });
    el.loading = false;
    await expect.poll(() => el.phase).toBe("content");
    mo.disconnect();
    expect(seen).not.toContain("fading");
  });

  test("a child with slot=placeholder stands in instead of the lines", async () => {
    const el = await make({ loading: true, delay: 20, placeholder: true });
    expect(el.querySelector(".ui-shm-fade__lines")).toBeNull();
    const ph = el.querySelector<HTMLElement>('[slot="placeholder"]')!;
    expect(shown(ph)).toBe(false);
    await expect.poll(() => el.phase).toBe("shimmer");
    expect(shown(ph)).toBe(true);
    expect(shown(real(el))).toBe(false);
  });

  test("React wrapper: loading, timing and a placeholder reach the element", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const render = (loading: boolean) =>
      act(async () => root.render(React.createElement(ShimmerFade, { loading, delay: 20, minDuration: 30, lines: 4, placeholder: React.createElement("span", null, "Fetching…") }, React.createElement("p", { className: "real" }, "Entries"))));
    await render(false);
    const el = host.querySelector<TcShimmerFade>("tc-shimmer-fade")!;
    expect(el.delay).toBe(20);
    expect(el.minDuration).toBe(30);
    expect(el.lines).toBe(4);
    expect(el.querySelector('[slot="placeholder"]')!.getAttribute("aria-hidden")).toBe("true");
    await render(true);
    await expect.poll(() => el.phase).toBe("shimmer");
    await render(false);
    await expect.poll(() => el.phase).toBe("content");
    expect(real(el).textContent).toBe("Entries");
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: light and dark, showing the lines", async () => {
    for (const theme of ["light", "dark"]) {
      const wrap = await fixture<HTMLElement>(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base); color: var(--tc-text-primary)">
        <tc-shimmer-fade loading .delay=${10} lines="3"><p>Sequencer run 318 queued</p></tc-shimmer-fade>
        <tc-shimmer-fade><p>Spectrometer calibrated</p></tc-shimmer-fade>
      </div>`);
      const el = wrap.querySelector<TcShimmerFade>("tc-shimmer-fade")!;
      await expect.poll(() => el.phase).toBe("shimmer");
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      wrap.remove();
    }
  });
});
