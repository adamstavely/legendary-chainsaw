/*
 * <tc-ai-answer> in real browsers – the React component's contract and regression checks, ported.
 */
import { html, render as litRender } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/ai-answer";
import type { AnswerFeedback, AnswerInterruption, AnswerSegment, AnswerSource, AnswerUnavailable, TcAiAnswer } from "../../src/elements/ai-answer";
import { AIAnswer } from "../../src/elements/react/ai-answer";
import { cleanup, finish, fixture, settle } from "./helpers";

const FRAME = 16;
const clipboard = Object.getOwnPropertyDescriptor(Navigator.prototype, "clipboard");

beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] }));
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  delete (navigator as { clipboard?: unknown }).clipboard;
  if (clipboard) Object.defineProperty(Navigator.prototype, "clipboard", clipboard);
});

const ANSWER = "Checkout fails for EU cards because the payment intent skips the 3DS step when the currency is not USD, so the bank declines it. Moving the check into the confirm call fixes it for every region.";
const words = (s: string) => s.replace(/\s+/g, " ").trim();
const SOURCES: AnswerSource[] = [
  { title: "Remote work policy", name: "Notion", href: "https://example.com/a", snippet: "Up to 30 days." },
  { title: "Re: Lisbon", name: "Slack", href: "https://example.com/b" },
];

type Props = Partial<
  Pick<TcAiAnswer, "answer" | "sources" | "streaming" | "animated" | "feedback" | "onRegenerate" | "look" | "followUps" | "hideActions" | "interrupted" | "unavailable" | "now">
>;

/** Mounts without waiting on animation frames (they're faked here) */
async function mount(props: Props) {
  const host = document.createElement("div");
  document.body.append(host);
  litRender(html`<tc-ai-answer></tc-ai-answer>`, host);
  const el = host.firstElementChild as TcAiAnswer;
  Object.assign(el, { sources: [], ...props });
  await el.updateComplete;
  const text = () => words(Array.from(el.querySelectorAll(".ui-ans__answer [data-i][data-on]"), (w) => w.textContent).join(""));
  return { el, text };
}
/** Waits for the element and the actions bar inside it */
const updated = async (el: TcAiAnswer) => {
  await el.updateComplete;
  for (const bar of el.querySelectorAll("tc-message-actions")) await bar.updateComplete;
  for (let i = 0; i < 5; i++) await Promise.resolve();
};
const frames = async (el: TcAiAnswer, ms: number) => {
  for (let t = 0; t < ms; t += FRAME) {
    vi.advanceTimersByTime(FRAME);
    await updated(el);
  }
};
const byName = (el: Element, name: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!.trim()) === name);

for (const look of ["standard", "clean"] as const) {
  describe(`tc-ai-answer ${look}`, () => {
    test("the host is the root, with the look and the phase", async () => {
      const { el } = await mount({ look, answer: "Hi" });
      expect(el.dataset.ui).toBe("ans");
      expect(el.dataset.look).toBe(look);
      expect(el.dataset.phase).toBe("reading");
      await frames(el, 20);
      expect(el.dataset.phase).toBe("writing");
      await frames(el, 500);
      expect(el.dataset.phase).toBe("done");
    });

    test("typing renders only when a paragraph begins, not on every frame", async () => {
      const { el, text } = await mount({ look, answer: ANSWER });
      const renders = vi.spyOn(el as unknown as { render: () => unknown }, "render");
      await frames(el, 400);
      const partway = text();
      expect(partway.length).toBeGreaterThan(0);
      expect(partway.length).toBeLessThan(words(ANSWER).length);
      expect(words(ANSWER).startsWith(partway)).toBe(true);
      await frames(el, 800);
      expect(text()).toBe(words(ANSWER));
      expect(renders.mock.calls.length).toBeLessThanOrEqual(6);
    });

    test("an answer that starts out empty shows the text that comes later", async () => {
      const { el, text } = await mount({ look, answer: "" });
      await frames(el, 500);
      el.answer = "Hello brave new world";
      await frames(el, 1000);
      expect(text()).toBe("Hello brave new world");
      el.answer = "Hello brave new world, and more";
      el.streaming = true;
      await frames(el, 300);
      el.answer = "Hello brave new world, and more to come";
      el.streaming = false;
      await frames(el, 1000);
      expect(text()).toBe("Hello brave new world, and more to come");
    });

    const copy = async (writeText: (() => Promise<void>) | undefined) => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText ? { writeText } : undefined });
      const { el } = await mount({ look, answer: "Short answer" });
      const onCopy = vi.fn();
      el.addEventListener("tc-copy", (e) => onCopy((e as CustomEvent).detail.text));
      await frames(el, 1000);
      byName(el, "Copy message")!.click();
      await frames(el, 100);
      return { onCopy, copied: !!byName(el, "Copied") };
    };

    test("Copied only once the text is on the clipboard", async () => {
      const ok = await copy(() => Promise.resolve());
      expect(ok.copied).toBe(true);
      expect(ok.onCopy).toHaveBeenCalledWith(expect.stringContaining("Short answer"));
    });

    test("no Copied when the clipboard refuses", async () => {
      const refused = await copy(() => Promise.reject(new Error("NotAllowedError")));
      expect(refused.copied).toBe(false);
      expect(refused.onCopy).not.toHaveBeenCalled();
    });

    test("no Copied without a clipboard", async () => {
      const missing = await copy(undefined);
      expect(missing.copied).toBe(false);
      expect(missing.onCopy).not.toHaveBeenCalled();
    });

    test("controlled feedback: a restored verdict survives mount; preventDefault reports without applying", async () => {
      const { el } = await mount({ look, answer: "Short answer", feedback: { value: "up" } });
      const onChange = vi.fn();
      el.addEventListener("tc-feedback-change", (e) => {
        e.preventDefault();
        onChange((e as CustomEvent).detail.feedback);
      });
      await frames(el, 1000);
      expect(byName(el, "Good response")!.getAttribute("aria-pressed")).toBe("true");
      expect(onChange).not.toHaveBeenCalled();
      byName(el, "Bad response")!.click();
      await updated(el);
      expect(onChange).toHaveBeenCalledWith({ value: "down" });
      expect(byName(el, "Good response")!.getAttribute("aria-pressed")).toBe("true");
      // The verdict set from outside shows on the bar
      el.feedback = { value: "down", reason: "Too long" };
      await updated(el);
      expect(byName(el, "Bad response")!.getAttribute("aria-pressed")).toBe("true");
      expect(byName(el, "Good response")!.getAttribute("aria-pressed")).toBe("false");
    });

    test("uncontrolled feedback reports the reason once sent, and a regenerated answer clears it", async () => {
      const { el } = await mount({ look, answer: "Short answer", onRegenerate: () => {} });
      const changes: (AnswerFeedback | null)[] = [];
      const verdicts: unknown[] = [];
      el.addEventListener("tc-feedback-change", (e) => changes.push((e as CustomEvent).detail.feedback));
      el.addEventListener("tc-feedback", (e) => verdicts.push({ target: (e.target as Element).localName, ...(e as CustomEvent).detail }));
      await frames(el, 1000);
      byName(el, "Bad response")!.click();
      await updated(el);
      expect(changes.at(-1)).toEqual({ value: "down" });
      expect(verdicts).toEqual([]);
      byName(el, "Too long")!.click();
      await updated(el);
      byName(el, "Send")!.click();
      await updated(el);
      expect(changes.at(-1)).toEqual({ value: "down", reason: "Too long" });
      // The bar's own tc-feedback stays inside: the page hears the answer's, in its shape
      expect(verdicts).toEqual([{ target: "tc-ai-answer", value: "down", reason: "Too long" }]);
      byName(el, "Regenerate response")!.click();
      await frames(el, 100);
      expect(changes.at(-1)).toBeNull();
    });

    test("the finished row is tc-message-actions: copy, regenerate and the thumbs, with feedbackReasons", async () => {
      const { el } = await mount({ look, answer: "Short answer [1].", sources: SOURCES });
      el.feedbackReasons = ["Wrong", "Old"];
      await frames(el, 1000);
      const bar = el.querySelector("tc-message-actions")!;
      expect(bar.actions).toEqual(["copy", "regenerate", "feedback"]);
      expect(bar.reasons).toEqual(["Wrong", "Old"]);
      expect(bar.look).toBe(look);
      expect(bar.text).toBe("Short answer [1].\n\nSources:\n[1] Remote work policy – https://example.com/a\n[2] Re: Lisbon – https://example.com/b");
      expect(el.querySelectorAll(".ui-ma__btn")).toHaveLength(4);
    });

    test("a rejected onRegenerate is shown, and Regenerate can be tried again", async () => {
      const onRegenerate = vi.fn((): Promise<unknown> => Promise.reject(new Error("Model overloaded")));
      const { el } = await mount({ look, answer: "Short answer", onRegenerate });
      await frames(el, 1000);
      byName(el, "Regenerate response")!.click();
      await frames(el, 1000);
      expect(el.querySelector('[role="alert"]')!.textContent).toBe("Couldn't regenerate: Model overloaded");
      onRegenerate.mockImplementation(() => Promise.resolve());
      byName(el, "Regenerate response")!.click();
      await frames(el, 1000);
      expect(el.querySelector('[role="alert"]')!.textContent).toBe("");
      expect(onRegenerate).toHaveBeenCalledTimes(2);
    });

    test("the status region is there from mount and announces the result once done (4.1.3)", async () => {
      const { el } = await mount({ look, answer: "Short answer" });
      const region = el.querySelector('[role="status"]')!;
      expect(region.textContent).toBe("");
      await frames(el, 1000);
      expect(el.querySelector('[role="status"]')).toBe(region);
      expect(region.textContent).toMatch(/^Answered in /);
    });

    test("a citation chip is named by what it shows, then the titles (2.5.3)", async () => {
      const { el } = await mount({ look, sources: SOURCES, answer: "Yes, you can [1][2].", animated: false });
      await frames(el, 100);
      const chip = el.querySelector<HTMLButtonElement>(".ui-ans__cite")!;
      expect(chip.hasAttribute("aria-label")).toBe(false);
      expect(chip.textContent!.startsWith("Notion+1")).toBe(true);
      expect(chip.textContent).toContain("Remote work policy; Re: Lisbon");
    });

    test("hovering a chip previews its sources and lights their cards; Esc closes it without moving focus (1.4.13)", async () => {
      const { el } = await mount({ look, sources: SOURCES, answer: "Yes [1].", animated: false });
      await frames(el, 100);
      const chip = el.querySelector<HTMLButtonElement>(".ui-ans__cite")!;
      chip.dispatchEvent(new MouseEvent("mouseenter"));
      await el.updateComplete;
      const tip = el.querySelector('[role="tooltip"]')!;
      expect(tip.textContent).toContain("Up to 30 days.");
      expect(chip.getAttribute("aria-describedby")).toBe(tip.id);
      expect(el.querySelector(".ui-ans__source[data-lit]")!.textContent).toContain("Notion");
      byName(el, "Copy message")!.focus();
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await el.updateComplete;
      expect(el.querySelector('[role="tooltip"]')).toBeNull();
      expect(document.activeElement).toBe(byName(el, "Copy message"));
    });

    test("Stop gives way to the actions with focus on Copy, not <body> (2.4.3)", async () => {
      const { el } = await mount({ look, answer: ANSWER });
      const onStop = vi.fn();
      el.addEventListener("tc-stop", onStop);
      await frames(el, 100);
      const stop = byName(el, "Stop")!;
      stop.focus();
      stop.click();
      await updated(el);
      expect(onStop).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(byName(el, "Copy message"));
    });

    test("caught up while streaming, the writing loop stops instead of spinning every frame (perf)", async () => {
      const { el } = await mount({ look, answer: "Hello there", streaming: true });
      await frames(el, 1000);
      const raf = vi.spyOn(window, "requestAnimationFrame");
      await frames(el, 500);
      expect(raf.mock.calls.length).toBeLessThan(3);
      raf.mockRestore();
      el.answer = "Hello there, and more";
      el.streaming = false;
      await frames(el, 1000);
      expect(el.querySelector('[role="status"]')!.textContent).toMatch(/^Answered in /);
    });

    test("hide-actions: Stop while writing, then no built-in actions, reasons or status row – the result is still announced", async () => {
      const { el } = await mount({ look, answer: ANSWER, hideActions: true });
      await frames(el, 100);
      const stop = byName(el, "Stop")!;
      expect(stop).toBeTruthy();
      stop.focus();
      stop.click();
      await updated(el);
      expect(el.querySelector(".ui-ans__foot")).toBeNull();
      expect(el.querySelector("tc-message-actions")).toBeNull();
      expect(byName(el, "Copy message")).toBeUndefined();
      expect(byName(el, "Regenerate response")).toBeUndefined();
      // Focus doesn't drop to <body> when Stop goes
      expect(document.activeElement).not.toBe(document.body);
      expect(el.querySelector('[role="status"]')!.textContent).toBe("Stopped");
      el.hideActions = false;
      await updated(el);
      expect(byName(el, "Copy message")).toBeTruthy();
    });

    test("follow-ups show once done and fire tc-follow-up", async () => {
      const { el } = await mount({ look, answer: "Short", followUps: ["What next?"] });
      const onFollow = vi.fn();
      el.addEventListener("tc-follow-up", (e) => onFollow((e as CustomEvent).detail.question));
      expect(el.querySelector(".ui-ans__follow")).toBeNull();
      await frames(el, 1000);
      byName(el, "What next?")!.click();
      expect(onFollow).toHaveBeenCalledWith("What next?");
    });

    test("an icon element is cloned", async () => {
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("data-mine", "");
      const { el } = await mount({ look, sources: [{ ...SOURCES[0], icon }], answer: "Hi" });
      expect(el.querySelector(".ui-ans__favicon svg[data-mine]")).toBeTruthy();
      expect(icon.isConnected).toBe(false);
    });

    test("interrupted: everything so far shows at once, why in words, Continue writes on", async () => {
      const { el, text } = await mount({ look, sources: SOURCES, answer: ANSWER, interrupted: { reason: "network" } });
      expect(el.dataset.phase).toBe("stopped");
      expect(text()).toBe(words(ANSWER));
      const notice = el.querySelector<HTMLElement>(".ui-ans__notice")!;
      expect(notice.dataset.kind).toBe("interrupted");
      expect(notice.getAttribute("role")).toBe("group");
      expect(el.querySelector(".ui-ans__notice-text")!.textContent).toBe("The connection dropped before the answer finished.");
      expect(el.querySelector('[role="status"]')!.textContent).toBe("The connection dropped before the answer finished.");
      expect(el.querySelector(".ui-ans__status")!.textContent).toBe("Connection lost");
      const seen: unknown[] = [];
      el.addEventListener("tc-continue", (e) => seen.push((e as CustomEvent).detail));
      byName(el, "Continue")!.click();
      await el.updateComplete;
      expect(seen).toEqual([{ reason: "network" }]);
      expect(el.interrupted).toBeNull();
      expect(el.querySelector(".ui-ans__notice")).toBeNull();
      el.answer = `${ANSWER} And the rest.`;
      await frames(el, 1000);
      expect(el.dataset.phase).toBe("done");
      expect(text()).toBe(words(`${ANSWER} And the rest.`));
    });

    test("interrupted mid-stream: the words so far show; length and stopped have their own words; a prevented Continue keeps it", async () => {
      const { el, text } = await mount({ look, answer: ANSWER });
      await frames(el, 200);
      expect(el.dataset.phase).toBe("writing");
      el.interrupted = { reason: "length" };
      await el.updateComplete;
      expect(el.dataset.phase).toBe("stopped");
      expect(text()).toBe(words(ANSWER));
      expect(el.querySelector(".ui-ans__notice-text")!.textContent).toBe("The answer reached its length limit before it finished.");
      expect(el.querySelector(".ui-ans__status")!.textContent).toBe("Reached the length limit");
      el.addEventListener("tc-continue", (e) => e.preventDefault());
      byName(el, "Continue")!.click();
      await el.updateComplete;
      expect(el.interrupted).toEqual({ reason: "length" });
      el.interrupted = { reason: "stopped", message: "Paused by you." } satisfies AnswerInterruption;
      await el.updateComplete;
      expect(el.querySelector(".ui-ans__notice-text")!.textContent).toBe("Paused by you.");
      expect(el.querySelector(".ui-ans__status")!.textContent).toBe("Stopped before it finished");
    });

    test("interrupted: Retry fires tc-retry and starts over through onRegenerate", async () => {
      const regen = vi.fn();
      const { el } = await mount({ look, sources: SOURCES, answer: ANSWER, interrupted: { reason: "network" }, onRegenerate: regen });
      const seen: unknown[] = [];
      el.addEventListener("tc-retry", (e) => seen.push((e as CustomEvent).detail));
      byName(el, "Retry")!.click();
      await el.updateComplete;
      expect(seen).toEqual([{ model: undefined, from: "interrupted" }]);
      expect(regen).toHaveBeenCalledTimes(1);
      expect(el.interrupted).toBeNull();
      expect(el.dataset.phase).toBe("reading");
    });

    test("unavailable: no answer, who and when, a live countdown, Try now and the fallback", async () => {
      const at = Date.now();
      const { el } = await mount({ look, sources: SOURCES, answer: "", unavailable: { model: "Atlas", retryAt: at + 42_000, fallback: "Nova" } satisfies AnswerUnavailable });
      expect(el.dataset.phase).toBe("unavailable");
      expect(el.querySelector(".ui-ans__sources")).toBeNull();
      expect(el.querySelector(".ui-ans__foot")).toBeNull();
      expect(el.querySelector(".ui-ans__label-text")!.textContent).toBe("Waiting for Atlas");
      expect(el.querySelector(".ui-ans__notice-text span")!.textContent).toBe("Atlas is busy right now.");
      expect(el.querySelector('[role="status"]')!.textContent).toBe("Atlas is busy right now.");
      expect(el.querySelector(".ui-ans__notice-when")!.textContent).toBe("Trying again in 42 s.");
      vi.advanceTimersByTime(2000);
      await el.updateComplete;
      expect(el.querySelector(".ui-ans__notice-when")!.textContent).toBe("Trying again in 40 s.");
      expect(el.querySelector('[role="status"]')!.textContent).toBe("Atlas is busy right now.");
      vi.advanceTimersByTime(40_000);
      await el.updateComplete;
      expect(el.querySelector(".ui-ans__notice-when")!.textContent).toBe("Trying again now…");
      const seen: unknown[] = [];
      el.addEventListener("tc-retry", (e) => seen.push((e as CustomEvent).detail));
      byName(el, "Use Nova")!.click();
      await el.updateComplete;
      expect(seen).toEqual([{ model: "Nova", from: "unavailable" }]);
      expect(el.unavailable).toBeNull();
      expect(el.dataset.phase).toBe("reading");
      expect(vi.getTimerCount()).toBeLessThanOrEqual(1);
    });

    test("unavailable: down, a page-given now, minutes and hours, a prevented Try now keeps it", async () => {
      const { el } = await mount({ look, answer: "", now: 1_000_000, unavailable: { model: "Atlas", reason: "down", retryAt: 1_000_000 + 125_000 } });
      expect(el.querySelector(".ui-ans__notice-text span")!.textContent).toBe("Atlas isn't responding right now.");
      expect(el.querySelector(".ui-ans__notice-when")!.textContent).toBe("Trying again in 2 min 5 s.");
      expect(vi.getTimerCount()).toBe(0);
      el.now = 1_000_000 - 3_840_000 + 125_000;
      await el.updateComplete;
      expect(el.querySelector(".ui-ans__notice-when")!.textContent).toBe("Trying again in 1 h 4 min.");
      expect(byName(el, "Use Nova")).toBeUndefined();
      el.addEventListener("tc-retry", (e) => e.preventDefault());
      byName(el, "Try now")!.click();
      await el.updateComplete;
      expect(el.unavailable).not.toBeNull();
      el.unavailable = { message: "The model is resting." };
      await el.updateComplete;
      expect(el.querySelector(".ui-ans__notice-text span")!.textContent).toBe("The model is resting.");
      expect(el.querySelector(".ui-ans__notice-when")).toBeNull();
      expect(el.querySelector(".ui-ans__label-text")!.textContent).toBe("Waiting for the model");
    });

    test("no frames or timers left behind when removed", async () => {
      const { el } = await mount({ look, sources: SOURCES, answer: ANSWER });
      el.remove();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
}

test("the shine moves by transform, the mascot rests, the +N count isn't faded (perf, 2.2.2, 1.4.3)", () => {
  const css = (customElements.get("tc-ai-answer") as unknown as typeof TcAiAnswer).css;
  expect(css).not.toContain("background-position");
  expect(css).not.toMatch(/ui-ans-(look|blink)[^;]*infinite/);
  expect(css).not.toMatch(/\.ui-ans__more \{[^}]*opacity/);
});

test("wrapper: the page owns interrupted – Continue and Retry call back and the notice stays until it clears", async () => {
  vi.useRealTimers();
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const calls: string[] = [];
  let clear = () => {};
  function App() {
    const [cut, setCut] = React.useState(true);
    clear = () => setCut(false);
    return React.createElement(AIAnswer, {
      sources: [],
      answer: ANSWER,
      animate: false,
      interrupted: cut ? { reason: "network" } : null,
      onContinue: (reason) => calls.push(`continue:${reason}`),
      onRetry: (r) => calls.push(`retry:${r.from}`),
    });
  }
  await act(async () => root.render(React.createElement(App)));
  const el = host.querySelector("tc-ai-answer")!;
  await el.updateComplete;
  byName(el, "Continue")!.click();
  byName(el, "Retry")!.click();
  await el.updateComplete;
  expect(calls).toEqual(["continue:network", "retry:interrupted"]);
  expect(el.interrupted).toEqual({ reason: "network" });
  expect(el.querySelector(".ui-ans__notice")).toBeTruthy();
  await act(async () => clear());
  await el.updateComplete;
  expect(el.querySelector(".ui-ans__notice")).toBeNull();
  await act(async () => root.unmount());
});

test("axe: interrupted and unavailable, in either look", async () => {
  vi.useRealTimers();
  const a = await mount({ sources: SOURCES, answer: "Yes, you can [1].", animated: false, interrupted: { reason: "network" } });
  const b = await mount({ look: "clean", sources: SOURCES, answer: "Yes [1].", animated: false, interrupted: { reason: "length" } });
  const c = await mount({ answer: "", unavailable: { model: "Atlas", retryAt: Date.now() + 42_000, fallback: "Nova" } });
  const d = await mount({ look: "clean", answer: "", unavailable: { model: "Atlas", reason: "down", fallback: "Nova" } });
  await new Promise((r) => setTimeout(r, 100));
  for (const x of [a, b, c, d]) await x.el.updateComplete;
  for (const x of document.getAnimations()) if (x.effect?.getComputedTiming().iterations !== Infinity) x.finish();
  document.body.style.background = "Canvas";
  for (const theme of ["light", "dark"]) {
    document.body.dataset.tcTheme = theme;
    await new Promise((r) => setTimeout(r, 20));
    for (const x of document.getAnimations()) if (x.effect?.getComputedTiming().iterations !== Infinity) x.finish();
    const result = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${theme} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  }
  delete document.body.dataset.tcTheme;
  document.body.style.background = "";
});

test("axe: no violations in either look", async () => {
  vi.useRealTimers();
  const a = await mount({ sources: SOURCES, answer: "Yes, you can [1][2].\n\n- One\n- Two", animated: false, followUps: ["More?"] });
  const b = await mount({ look: "clean", sources: SOURCES, answer: "Yes [1].", animated: false });
  await new Promise((r) => setTimeout(r, 100));
  await a.el.updateComplete;
  await b.el.updateComplete;
  for (const x of document.getAnimations()) if (x.effect?.getComputedTiming().iterations !== Infinity) x.finish();
  const result = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});

/* ---------- Passage mode (was tc-cited-answer): sentences ↔ sources, the unfolded passage and the source viewer ---------- */

const PSOURCES: AnswerSource[] = [
  { id: "s1", title: "Latency notes", name: "Notes", quote: "Latency fell by half after the cache change." },
  { id: "s2", title: "Cache design", name: "Design doc", quote: "The cache." },
  { id: "s3", title: "Rollout log", name: "Rollout", quote: "Rolled out." },
];
const PSEGS: AnswerSegment[] = [
  { text: "Latency fell by half. ", cite: ["s1", "s2"] },
  { text: "The rollout was quiet.", cite: ["s3"] },
];
const flush = async () => {
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r));
  await settle();
};
/** Mounts with real timers and waits until the answer is written */
async function passage(template: ReturnType<typeof html>) {
  const el = await fixture<TcAiAnswer>(template);
  for (let i = 0; i < 30 && el.dataset.phase !== "done"; i++) await new Promise((r) => requestAnimationFrame(r));
  await flush();
  return el;
}
const fold = (el: Element) => el.querySelector(".ui-ans__pv-fold")!;
const chip = (el: Element, key: string) => el.querySelector<HTMLButtonElement>(`.ui-ans__cite[data-source="${key}"]`)!;
const word = (el: Element, text: string) => [...el.querySelectorAll<HTMLElement>(".ui-ans__answer .ui-ans__w")].find((w) => !w.querySelector("button") && w.textContent!.trim() === text)!;
const status = (el: Element) => el.querySelector(":scope > .ui-ans__sr[role=status]")!;
const stubClipboard = (writeText: () => Promise<void>) => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

for (const look of ["standard", "clean"] as const) {
  describe(`tc-ai-answer ${look} – passages`, () => {
    beforeEach(() => vi.useRealTimers());

    test("segments become the answer with chips; pages read shows beside the source count", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} pages-read="14" .segments=${PSEGS} .sources=${PSOURCES}></tc-ai-answer>`);
      const text = words(el.querySelector(".ui-ans__answer")!.textContent!);
      expect(text).toMatch(/^Latency fell by half\. Notes\+1 – Latency notes; Cache design The rollout was quiet\. Rollout – Rollout log$/);
      expect(el.querySelector(".ui-ans__meta")!.textContent).toBe("3 sources · 14 pages read");
      // A chip with a passage is a disclosure for it
      expect(chip(el, "s1").getAttribute("aria-expanded")).toBe("false");
      expect(chip(el, "s1").getAttribute("aria-controls")).toBe(fold(el).id);
    });

    test("pointing at a chip lights its sentence; at a source card, every sentence citing it lights and the rest step back", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES}></tc-ai-answer>`);
      chip(el, "s3").dispatchEvent(new MouseEvent("mouseenter"));
      await settle();
      expect(word(el, "rollout").hasAttribute("data-hl")).toBe(true);
      expect(word(el, "Latency").hasAttribute("data-hl")).toBe(false);
      expect(word(el, "Latency").hasAttribute("data-dim")).toBe(false);
      chip(el, "s3").dispatchEvent(new MouseEvent("mouseleave"));
      await new Promise((r) => setTimeout(r, 200));
      el.querySelectorAll<HTMLElement>(".ui-ans__source")[1].dispatchEvent(new MouseEvent("mouseenter"));
      await settle();
      expect(word(el, "Latency").hasAttribute("data-hl")).toBe(true);
      expect(word(el, "rollout").hasAttribute("data-dim")).toBe(true);
      expect(chip(el, "s1").hasAttribute("data-lit")).toBe(true);
    });

    test("in text form, a sentence ends at a full stop or a chip", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .sources=${PSOURCES} answer="One two [1]. Three four. Five [3]."></tc-ai-answer>`);
      chip(el, "s3").dispatchEvent(new MouseEvent("mouseenter"));
      await settle();
      expect(word(el, "Five").hasAttribute("data-hl")).toBe(true);
      expect(word(el, "Three").hasAttribute("data-hl")).toBe(false);
      expect(word(el, "two").hasAttribute("data-hl")).toBe(false);
    });

    test("controlled preview: a prevented click is reported, not applied; the property opens it", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES}></tc-ai-answer>`);
      const changes = vi.fn();
      el.addEventListener("tc-preview-change", (e) => {
        e.preventDefault();
        changes((e as CustomEvent).detail.preview);
      });
      chip(el, "s1").click();
      await settle();
      expect(changes).toHaveBeenCalledWith("s1");
      expect(fold(el).hasAttribute("data-open")).toBe(false);
      el.preview = "s1";
      await settle();
      expect(fold(el).hasAttribute("data-open")).toBe(true);
      expect(chip(el, "s1").getAttribute("aria-expanded")).toBe("true");
      // The unfolded passage lights the sentence that cites it and marks the words it shares with it
      expect(word(el, "Latency").hasAttribute("data-hl")).toBe(true);
      expect([...el.querySelectorAll(".ui-ans__pv-quote mark")].map((m) => m.textContent)).toEqual(["Latency"]);
    });

    test("uncontrolled: Close folds it and reports null; an unknown id shows nothing; a chip without a passage keeps the hover preview", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s1"}></tc-ai-answer>`);
      const changes = vi.fn();
      el.addEventListener("tc-preview-change", (e) => changes((e as CustomEvent).detail.preview));
      expect(fold(el).hasAttribute("data-open")).toBe(true);
      byName(el, "Close source")!.click();
      await settle();
      expect(changes).toHaveBeenCalledWith(null);
      expect(fold(el).hasAttribute("data-open")).toBe(false);
      el.preview = "nope";
      await settle();
      expect(fold(el).hasAttribute("data-open")).toBe(false);
      const plain = await passage(html`<tc-ai-answer look=${look} .animated=${false} .sources=${SOURCES} answer="Yes [1]."></tc-ai-answer>`);
      expect(plain.querySelector(".ui-ans__pv-fold")).toBeNull();
      const c = plain.querySelector<HTMLButtonElement>(".ui-ans__cite")!;
      expect(c.hasAttribute("aria-expanded")).toBe(false);
      c.click();
      await settle();
      expect(plain.querySelector('[role="tooltip"]')).not.toBeNull();
    });

    test("Quote copied only after the clipboard write resolves; a refusal says so", async () => {
      let resolve!: () => void;
      stubClipboard(() => new Promise<void>((r) => (resolve = r)));
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s1"}></tc-ai-answer>`);
      byName(el, "Copy quote")!.click();
      await flush();
      expect(status(el).textContent).not.toBe("Quote copied");
      resolve();
      await flush();
      expect(status(el).textContent).toBe("Quote copied");
      expect(byName(el, "Copied")).toBeTruthy();
      stubClipboard(() => Promise.reject(new Error("denied")));
      const refused = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s1"}></tc-ai-answer>`);
      byName(refused, "Copy quote")!.click();
      await flush();
      expect(byName(refused, "Copied")).toBeUndefined();
      expect(status(refused).textContent).toBe("Couldn't copy the quote");
    });

    test("Open source: a link by default; with open-handled it fires tc-open-source and doesn't navigate", async () => {
      const linked = [{ ...PSOURCES[0], href: "https://example.com/notes" }, ...PSOURCES.slice(1)];
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} open-handled .segments=${PSEGS} .sources=${linked} .preview=${"s1"}></tc-ai-answer>`);
      const opened = vi.fn();
      el.addEventListener("tc-open-source", (e) => opened((e as CustomEvent).detail.source.id));
      const link = el.querySelector<HTMLAnchorElement>("a.ui-ans__pv-btn")!;
      expect(link.href).toBe("https://example.com/notes");
      const click = new MouseEvent("click", { bubbles: true, cancelable: true });
      link.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
      expect(opened).toHaveBeenCalledWith("s1");
      // No url and nobody to open it: no button
      const plain = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s1"}></tc-ai-answer>`);
      expect([...plain.querySelectorAll(".ui-ans__pv a, .ui-ans__pv button")].some((b) => /Open source/.test(b.textContent!))).toBe(false);
    });

    test("action-label adds a button to the last row that fires tc-action", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} hide-actions action-label="Follow up" .segments=${PSEGS} .sources=${PSOURCES}></tc-ai-answer>`);
      const action = vi.fn();
      el.addEventListener("tc-action", action);
      el.querySelector<HTMLButtonElement>(".ui-ans__cta")!.click();
      expect(action).toHaveBeenCalledTimes(1);
      expect(el.querySelector("tc-message-actions")).toBeNull();
    });

    test("closing returns focus to the chip that opened the passage, with Esc or Close; closed from outside too", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${PSEGS} .sources=${PSOURCES}></tc-ai-answer>`);
      const marker = chip(el, "s3");
      marker.focus();
      marker.click();
      await settle();
      const close = byName(el, "Close source")!;
      close.focus();
      close.click();
      await settle();
      expect(document.activeElement).toBe(marker);
      marker.click();
      await settle();
      byName(el, "Close source")!.focus();
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await settle();
      expect(el.preview).toBeNull();
      expect(document.activeElement).toBe(marker);
      marker.click();
      await settle();
      byName(el, "Close source")!.focus();
      el.preview = null;
      await flush();
      expect(document.activeElement).toBe(marker);
    });
  });
}

test("sentences that step back keep readable text – muted, not disabled or faded", () => {
  const css = (customElements.get("tc-ai-answer") as unknown as typeof TcAiAnswer).css;
  expect(css).toMatch(/\.ui-ans__w\[data-dim\] \{ color: var\(--tc-text-muted[,)]/);
  expect(css).not.toMatch(/\[data-dim\](?::not\([^)]*\))?\s*\{[^}]*opacity/);
});

/* ---------- The source viewer ---------- */

const docSources: AnswerSource[] = [
  { id: "a", title: "Annual audit report", name: "Audit office", href: "https://audit.example.org/report", quote: "Three grants were reported late.", document: "report" },
  { id: "b", title: "Annual audit report", name: "Audit office", quote: "the controls  worked as designed", document: "report" },
  { id: "c", title: "Board minutes", name: "Minutes", quote: "Not in the text at all." },
];
const docSegments: AnswerSegment[] = [
  { text: "Three grants were late.", cite: ["a"] },
  { text: " Otherwise the controls held.", cite: ["b"] },
  { text: " The board agreed.", cite: ["c"] },
];
const REPORT = "Annual audit report\n\nOverall, the controls worked\nas designed through the year.\n\nThree grants were reported late. Each was under the reporting threshold.";
const viewer = (el: Element) => el.querySelector<HTMLDialogElement>(".ui-ans__viewer");
const viewBtn = (el: Element) => el.querySelector<HTMLButtonElement>(".ui-ans__pv-view");

for (const look of ["standard", "clean"] as const) {
  describe(`tc-ai-answer ${look} – source viewer`, () => {
    beforeEach(() => vi.useRealTimers());

    test("View in document shows only when the document is available", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .preview=${"a"}></tc-ai-answer>`);
      expect(viewBtn(el)).toBeNull();
      el.documents = { report: REPORT };
      await settle();
      expect(viewBtn(el)!.textContent).toMatch(/View in document/);
      el.preview = "c";
      await flush();
      expect(viewBtn(el)).toBeNull();
      el.loadDocument = async () => "Board minutes";
      await settle();
      expect(viewBtn(el)).not.toBeNull();
    });

    test("opens a modal at the cited passage, steps between passages, and Escape returns focus", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .documents=${{ report: REPORT }} .preview=${"a"}></tc-ai-answer>`);
      const opened = vi.fn();
      el.addEventListener("tc-source-open", (e) => opened((e as CustomEvent).detail));
      const btn = viewBtn(el)!;
      btn.focus();
      btn.click();
      await flush();
      expect(opened).toHaveBeenCalledWith({ sourceId: "a" });
      const dlg = viewer(el)!;
      expect(dlg.open).toBe(true);
      expect(document.getElementById(dlg.getAttribute("aria-labelledby")!)!.textContent).toBe("Annual audit report");
      expect(document.activeElement).toBe(dlg.querySelector(".ui-ans__vw-doc"));
      // Both passages of the report are marked; the current one is a's, matched across the line break for b
      const marks = [...dlg.querySelectorAll<HTMLElement>(".ui-ans__passage")];
      expect(marks.map((m) => m.dataset.source)).toEqual(["b", "a"]);
      expect(dlg.querySelector(".ui-ans__passage[data-current]")!.getAttribute("data-source")).toBe("a");
      expect(dlg.querySelector(".ui-ans__vw-count")!.textContent).toBe("Passage 2 of 2");
      expect(dlg.querySelector("[role=status]")!.textContent).toBe("Passage 2 of 2 in Annual audit report");
      const [prev, next] = [...dlg.querySelectorAll<HTMLButtonElement>(".ui-ans__vw-step")];
      expect(prev.textContent).toMatch(/Previous passage/);
      expect(next.disabled).toBe(true);
      prev.click();
      await flush();
      expect(dlg.querySelector(".ui-ans__passage[data-current]")!.getAttribute("data-source")).toBe("b");
      expect(dlg.querySelector(".ui-ans__vw-count")!.textContent).toBe("Passage 1 of 2");
      expect(prev.disabled).toBe(true);
      // Escape closes the viewer, not the passage, and focus goes back to View in document
      dlg.querySelector<HTMLElement>(".ui-ans__vw-doc")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      dlg.dispatchEvent(new Event("cancel", { cancelable: true }));
      await flush();
      expect(dlg.open).toBe(false);
      expect(el.preview).toBe("a");
      expect(document.activeElement).toBe(btn);
    });

    test("a prevented tc-source-open keeps the viewer closed", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .documents=${{ report: REPORT }} .preview=${"a"}></tc-ai-answer>`);
      el.addEventListener("tc-source-open", (e) => e.preventDefault());
      viewBtn(el)!.click();
      await flush();
      expect(viewer(el)?.open ?? false).toBe(false);
    });

    test("loadDocument: loading, then the text; a failure offers Try again; a passage that isn't there says so", async () => {
      let fail = true;
      let release!: () => void;
      const load = vi.fn((id: string, _signal: AbortSignal) => {
        return new Promise<string>((resolve, reject) => {
          release = () => (fail ? reject(new Error("offline")) : resolve(`Minutes for ${id}. The board agreed.`));
        });
      });
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .loadDocument=${load} .preview=${"c"}></tc-ai-answer>`);
      viewBtn(el)!.click();
      await flush();
      const dlg = viewer(el)!;
      expect(load).toHaveBeenCalledWith("c", expect.any(AbortSignal));
      expect(dlg.querySelector(".ui-ans__vw-doc")!.getAttribute("aria-busy")).toBe("true");
      expect(dlg.textContent).toMatch(/Loading the document/);
      release();
      await flush();
      expect(dlg.textContent).toMatch(/Couldn't load the document/);
      expect(dlg.querySelector("[role=status]")!.textContent).toBe("Couldn't load the document");
      fail = false;
      [...dlg.querySelectorAll<HTMLButtonElement>("button")].find((b) => /Try again/.test(b.textContent!))!.click();
      await flush();
      release();
      await flush();
      expect(dlg.textContent).toMatch(/Minutes for c/);
      expect(dlg.textContent).toMatch(/The cited passage wasn't found/);
      expect(dlg.querySelector(".ui-ans__vw-count")!.textContent).toBe("Passage not found");
      dlg.querySelector<HTMLButtonElement>(".ui-ans__vw-close")!.click();
      await flush();
      expect(dlg.open).toBe(false);
    });

    test("a source that disappears closes the viewer", async () => {
      const el = await passage(html`<tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .documents=${{ report: REPORT }} .preview=${"a"}></tc-ai-answer>`);
      viewBtn(el)!.click();
      await flush();
      expect(viewer(el)!.open).toBe(true);
      el.sources = docSources.slice(1);
      await flush();
      expect(viewer(el)?.open ?? false).toBe(false);
    });
  });
}

test("axe: an unfolded passage, in either look", async () => {
  vi.useRealTimers();
  const wrap = await fixture(html`<div>
    <tc-ai-answer .animated=${false} action-label="Follow up" pages-read="3" .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s1"}></tc-ai-answer>
    <tc-ai-answer look="clean" .animated=${false} action-label="Follow up" .segments=${PSEGS} .sources=${PSOURCES} .preview=${"s3"}></tc-ai-answer>
  </div>`);
  await new Promise((r) => setTimeout(r, 100));
  await settle();
  for (const x of document.getAnimations()) if (x.effect?.getComputedTiming().iterations !== Infinity) x.finish();
  const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  for (const look of ["standard", "clean"] as const) {
    test(`axe (${theme}, ${look}): the open source viewer has no violations`, async () => {
      vi.useRealTimers();
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-ai-answer look=${look} .animated=${false} .segments=${docSegments} .sources=${docSources} .documents=${{ report: REPORT }} .preview=${"a"}></tc-ai-answer>
      </div>`);
      const el = wrap.querySelector("tc-ai-answer")!;
      viewBtn(el)!.click();
      await flush();
      await finish(wrap);
      const result = await axe.run(viewer(el)!, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
}
