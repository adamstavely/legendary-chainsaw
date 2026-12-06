/*
 * <tc-prompt-enhancer> in real browsers: the word diff, Enhance through an enhancer or the page, Stop, errors and Try
 * again, Use this / Edit / Keep mine / Undo, the shortcut, controlled use, the React wrapper and axe in both looks and
 * both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/prompt-enhancer";
import type { EnhancerDismiss, EnhancerFn, EnhancerUse, EnhancerValueChange, TcPromptEnhancer } from "../../src/elements/prompt-enhancer";
import { changeCount, wordDiff } from "../../src/elements/internal/word-diff";
import { PromptEnhancer } from "../../src/elements/react/prompt-enhancer";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const DRAFT = "summarise the grant applications";
const REWRITE = "Summarise the coastal grant applications for the review panel as a table";
const make = (look = "standard", value = DRAFT) => fixture<TcPromptEnhancer>(html`<tc-prompt-enhancer look=${look} value=${value}></tc-prompt-enhancer>`);
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const field = (el: Element) => el.querySelector<HTMLTextAreaElement>(".ui-pen__draft")!;
const enhanceBtn = (el: Element) => el.querySelector<HTMLButtonElement>(".ui-pen__enhance")!;
const button = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!;
const status = (el: Element) => text(el.querySelector('[role="status"]'));
const type = async (el: Element, value: string) => {
  field(el).value = value;
  field(el).dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
};
/** An enhancer the test resolves or rejects by hand */
function manual() {
  const calls: { draft: string; signal: AbortSignal; resolve: (v: Awaited<ReturnType<EnhancerFn>>) => void; reject: (e: unknown) => void }[] = [];
  const fn: EnhancerFn = (draft, signal) => new Promise((resolve, reject) => calls.push({ draft, signal, resolve, reject }));
  return { fn, calls };
}

describe("word diff", () => {
  test("keeps, removes and adds runs of words", () => {
    const runs = wordDiff("the quick fox", "the slow fox jumps");
    expect(runs).toEqual([
      { kind: "same", text: "the " },
      { kind: "removed", text: "quick" },
      { kind: "added", text: "slow" },
      { kind: "same", text: " fox" },
      { kind: "added", text: " jumps" },
    ]);
    expect(changeCount(runs)).toBe(2);
    expect(wordDiff("same", "same")).toEqual([{ kind: "same", text: "same" }]);
    expect(changeCount(wordDiff("same", "same"))).toBe(0);
    expect(wordDiff("", "new words").map((r) => r.kind)).toEqual(["added"]);
  });
  test("a space alone between two changes joins them", () => {
    const runs = wordDiff("a lot faster", "twice as fast");
    expect(changeCount(runs)).toBe(1);
  });
});

describe("tc-prompt-enhancer", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: the draft, Enhance and the shortcut hint`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("pen");
      expect(el.dataset.look).toBe(look);
      expect(field(el).value).toBe(DRAFT);
      expect(text(el.querySelector(`label[for="${field(el).id}"]`))).toBe("Your prompt");
      expect(text(enhanceBtn(el))).toBe("Enhance");
      expect(el.querySelectorAll(".ui-pen__keys kbd")).toHaveLength(2);
      expect(el.querySelector(".ui-pen__suggestion")).toBeNull();
    });
  }

  test("Enhance calls the enhancer, shows Enhancing… with Stop, then the suggestion against the draft", async () => {
    const el = await make();
    const { fn, calls } = manual();
    el.enhancer = fn;
    const asked: string[] = [];
    el.addEventListener("tc-enhance", (e) => asked.push((e as CustomEvent<{ value: string }>).detail.value));
    enhanceBtn(el).click();
    await settle();
    expect(asked).toEqual([DRAFT]);
    expect(calls).toHaveLength(1);
    expect(calls[0].draft).toBe(DRAFT);
    expect(text(enhanceBtn(el))).toBe("Enhancing…Stop");
    expect(el.querySelector(".ui-pen__field")!.getAttribute("aria-busy")).toBe("true");
    calls[0].resolve({ suggestion: REWRITE, reasons: ["Named the audience", "Asked for a table"] });
    await expect.poll(() => el.querySelector(".ui-pen__suggestion")).not.toBeNull();
    expect(el.suggestion).toBe(REWRITE);
    expect(text(enhanceBtn(el))).toBe("Enhance");
    expect(el.querySelectorAll(".ui-pen__del").length).toBeGreaterThan(0);
    expect(el.querySelectorAll(".ui-pen__ins").length).toBeGreaterThan(0);
    expect(el.querySelector(".ui-pen__diff")!.getAttribute("aria-hidden")).toBe("true");
    expect(text(el.querySelector(".ui-pen__suggestion .tc-sr-only"))).toBe(REWRITE);
    expect([...el.querySelectorAll(".ui-pen__reasons li")].map((li) => text(li))).toEqual(["Named the audience", "Asked for a table"]);
    expect(text(el.querySelector(".ui-pen__count"))).toMatch(/^\d+ changes?$/);
    expect(status(el)).toMatch(/^Suggestion ready: \d+ changes?$/);
  });

  test("Stop aborts the enhancer; a string result has no reasons", async () => {
    const el = await make();
    const { fn, calls } = manual();
    el.enhancer = fn;
    enhanceBtn(el).click();
    await settle();
    enhanceBtn(el).click();
    await settle();
    expect(calls[0].signal.aborted).toBe(true);
    expect(text(enhanceBtn(el))).toBe("Enhance");
    calls[0].resolve(REWRITE);
    await settle();
    expect(el.suggestion).toBeUndefined();
    enhanceBtn(el).click();
    await settle();
    calls[1].resolve(REWRITE);
    await expect.poll(() => el.suggestion).toBe(REWRITE);
    expect(el.querySelector(".ui-pen__reasons")).toBeNull();
  });

  test("a rejected enhancer shows the error with Try again", async () => {
    const el = await make();
    const { fn, calls } = manual();
    el.enhancer = fn;
    enhanceBtn(el).click();
    await settle();
    calls[0].reject(new Error("model down"));
    await expect.poll(() => text(el.querySelector(".ui-pen__error"))).toBe("Couldn't improve the prompt. Try again");
    expect(field(el).getAttribute("aria-describedby")).toBe(el.querySelector(".ui-pen__error")!.id);
    button(el, "Try again").click();
    await settle();
    expect(calls).toHaveLength(2);
    expect(el.querySelector(".ui-pen__error")).toBeNull();
  });

  test("tc-enhance prevented: the page sets pending, then the suggestion", async () => {
    const el = await make();
    const { fn, calls } = manual();
    el.enhancer = fn;
    el.addEventListener("tc-enhance", (e) => {
      e.preventDefault();
      el.pending = true;
    });
    enhanceBtn(el).click();
    await settle();
    expect(calls).toHaveLength(0);
    expect(enhanceBtn(el).disabled).toBe(true);
    expect(text(enhanceBtn(el))).toBe("Enhancing…");
    el.suggestion = REWRITE;
    el.reasons = ["Named the audience"];
    await settle();
    expect(el.pending).toBe(false);
    expect(el.querySelector(".ui-pen__suggestion")).not.toBeNull();
  });

  test("Use this replaces the draft, fires tc-use, and Undo brings the draft back", async () => {
    const el = await make();
    el.suggestion = REWRITE;
    await settle();
    const changes: EnhancerValueChange[] = [];
    const used: EnhancerUse[] = [];
    el.addEventListener("tc-value-change", (e) => changes.push((e as CustomEvent<EnhancerValueChange>).detail));
    el.addEventListener("tc-use", (e) => used.push((e as CustomEvent<EnhancerUse>).detail));
    button(el, "Use this").click();
    await settle();
    expect(el.value).toBe(REWRITE);
    expect(el.suggestion).toBeUndefined();
    expect(changes).toEqual([{ value: REWRITE, reason: "use" }]);
    expect(used).toEqual([{ text: REWRITE }]);
    expect(document.activeElement).toBe(field(el));
    expect(text(el.querySelector(".ui-pen__used"))).toBe("Using the suggestion Undo");
    expect(status(el)).toBe("Using the suggestion");
    button(el, "Undo").click();
    await settle();
    expect(el.value).toBe(DRAFT);
    expect(changes[1]).toEqual({ value: DRAFT, reason: "undo" });
    expect(el.querySelector(".ui-pen__used")).toBeNull();
  });

  test("Edit puts the suggestion in the field; typing ends Undo; a prevented edit keeps the draft", async () => {
    const el = await make();
    el.suggestion = REWRITE;
    await settle();
    button(el, "Edit").click();
    await settle();
    expect(el.value).toBe(REWRITE);
    expect(field(el).value).toBe(REWRITE);
    expect(el.querySelector(".ui-pen__suggestion")).toBeNull();
    expect(el.querySelector(".ui-pen__used")).not.toBeNull();
    await type(el, `${REWRITE}!`);
    expect(el.querySelector(".ui-pen__used")).toBeNull();
    el.addEventListener("tc-value-change", (e) => e.preventDefault(), { once: true });
    await type(el, "nope");
    expect(field(el).value).toBe(`${REWRITE}!`);
    expect(el.value).toBe(`${REWRITE}!`);
  });

  test("Keep mine and Esc drop the suggestion; prevented, it stays", async () => {
    const el = await make();
    el.suggestion = REWRITE;
    await settle();
    const dropped: EnhancerDismiss[] = [];
    el.addEventListener("tc-dismiss", (e) => dropped.push((e as CustomEvent<EnhancerDismiss>).detail));
    el.addEventListener("tc-dismiss", (e) => e.preventDefault(), { once: true });
    button(el, "Keep mine").click();
    await settle();
    expect(el.suggestion).toBe(REWRITE);
    button(el, "Keep mine").click();
    await settle();
    expect(el.suggestion).toBeUndefined();
    expect(el.value).toBe(DRAFT);
    expect(document.activeElement).toBe(enhanceBtn(el));
    el.suggestion = REWRITE;
    await settle();
    field(el).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(el.suggestion).toBeUndefined();
    expect(dropped).toHaveLength(3);
  });

  test("⌘E / Ctrl E enhances only while focus is inside; hotkey=false turns it off; empty drafts can't enhance", async () => {
    const el = await make();
    const asked: string[] = [];
    el.addEventListener("tc-enhance", (e) => {
      e.preventDefault();
      asked.push((e as CustomEvent<{ value: string }>).detail.value);
    });
    const press = () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE", ctrlKey: true, metaKey: true, bubbles: true, cancelable: true }));
    press();
    await settle();
    expect(asked).toEqual([]);
    field(el).focus();
    press();
    await settle();
    expect(asked).toEqual([DRAFT]);
    el.hotkey = false;
    await settle();
    expect(el.querySelector(".ui-pen__keys")).toBeNull();
    press();
    await settle();
    expect(asked).toHaveLength(1);
    await type(el, "   ");
    expect(enhanceBtn(el).disabled).toBe(true);
  });

  test("name adds a hidden input with the draft; disabled turns everything off", async () => {
    const el = await fixture<TcPromptEnhancer>(html`<tc-prompt-enhancer name="prompt" value=${DRAFT} disabled></tc-prompt-enhancer>`);
    expect(el.querySelector<HTMLInputElement>('input[type="hidden"][name="prompt"]')!.value).toBe(DRAFT);
    expect(field(el).disabled).toBe(true);
    expect(enhanceBtn(el).disabled).toBe(true);
    expect(el.querySelector(".ui-pen__keys")).toBeNull();
  });

  test("React wrapper: a controlled draft stays until the parent changes it; the enhancer's suggestion survives re-renders", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const { fn, calls } = manual();
    const reported: string[] = [];
    const used: string[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(PromptEnhancer, {
        title: "Ask",
        value: DRAFT,
        onValueChange: (v: string) => reported.push(v),
        enhance: fn,
        onUse: (t: string) => used.push(t),
        "data-n": n,
      } as React.ComponentProps<typeof PromptEnhancer>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-prompt-enhancer")!;
    expect(text(el.querySelector(".tc-head__title"))).toBe("Ask");
    await type(el, "changed");
    expect(reported).toEqual(["changed"]);
    expect(field(el).value).toBe(DRAFT);
    enhanceBtn(el).click();
    await settle();
    await act(async () => calls[0].resolve({ suggestion: REWRITE, reasons: ["Added the audience"] }));
    await expect.poll(() => el.querySelector(".ui-pen__suggestion")).not.toBeNull();
    await act(async () => bump());
    await settle();
    expect(el.querySelector(".ui-pen__suggestion")).not.toBeNull();
    button(el, "Use this").click();
    await settle();
    expect(used).toEqual([REWRITE]);
    expect(reported[1]).toBe(REWRITE);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-prompt-enhancer value=${DRAFT} suggestion=${REWRITE} .reasons=${["Named the audience", "Asked for a table"]}></tc-prompt-enhancer>
        <tc-prompt-enhancer look="clean" value=${DRAFT} suggestion=${REWRITE}></tc-prompt-enhancer>
        <tc-prompt-enhancer look="clean" value=${DRAFT} error="Couldn't improve the prompt." pending></tc-prompt-enhancer>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
