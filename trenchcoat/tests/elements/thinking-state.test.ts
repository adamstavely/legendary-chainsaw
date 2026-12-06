/*
 * <tc-thinking-state> in real browsers – the React component's contract and regression checks, ported.
 */
import { html } from "lit";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/thinking-state";
import type { TcThinkingState, ThinkingStep } from "../../src/elements/thinking-state";
import { cleanup, fixture, settle } from "./helpers";

const fake = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
beforeEach(fake);
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

/** Moves the fake clock in steps, letting the element update after each */
const advance = async (el: TcThinkingState, ms: number, step = 100) => {
  for (let t = 0; t < ms; t += step) {
    vi.advanceTimersByTime(step);
    await el.updateComplete;
  }
};

const A: ThinkingStep = { kind: "step", label: "Reading the brief" };
const B: ThinkingStep = { kind: "step", label: "Drafting the plan" };
const C: ThinkingStep = { kind: "step", label: "Checking the numbers" };
const SEARCH: ThinkingStep = { kind: "search", label: "Searched the web", sources: [{ label: "Docs", href: "https://example.com/docs" }] };
const labels = (el: Element) => [...el.querySelectorAll(".ui-think__item:not([data-kind='done']) .ui-think__label")].map((l) => l.textContent);

for (const look of ["standard", "clean"] as const) {
  describe(`tc-thinking-state ${look}`, () => {
    test("the host is the root, with the look", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]}></tc-thinking-state>`);
      expect(el.dataset.ui).toBe("think");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelector(".ui-think__head")!.getAttribute("aria-expanded")).toBe("true");
    });

    test("an appended step continues the timeline instead of restarting it", async () => {
      const onDone = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} step-ms="400" .steps=${[A, B]} @tc-done=${(e: CustomEvent) => onDone(e.detail.seconds)}></tc-thinking-state>`);
      await advance(el, 1200);
      expect(labels(el)).toContain(B.label);
      // Streaming: a longer array – what was shown stays shown
      el.steps = [A, B, C];
      await el.updateComplete;
      expect(labels(el)).toEqual([A.label, B.label]);
      await advance(el, 1500);
      expect(labels(el)).toContain(C.label);
      expect(onDone).toHaveBeenCalled();
      expect(el.querySelector(".ui-think__title")!.textContent).toMatch(/^Worked for/);
    });

    test("a different list starts over", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} step-ms="400" .steps=${[A, B]}></tc-thinking-state>`);
      await advance(el, 1200);
      el.steps = [C, B];
      await el.updateComplete;
      expect(labels(el)).not.toContain(B.label);
    });

    test("a new array with the same steps, set on every parent render, doesn't restart the timeline (H3)", async () => {
      const onDone = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} step-ms="400" .steps=${[A, B]} @tc-done=${onDone}></tc-thinking-state>`);
      // A parent re-rendering for unrelated reasons (e.g. streaming tokens) passes a fresh inline array each time
      for (let t = 0; t < 6000; t += 200) {
        el.steps = [{ ...A }, { ...B }];
        await advance(el, 200);
      }
      expect(onDone).toHaveBeenCalled();
    });

    test("controlled progress shows exactly that many steps and the timeline leaves them alone", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A, B, C]} progress="1"></tc-thinking-state>`);
      await advance(el, 5000);
      expect(labels(el)).toEqual([A.label]);
      expect(el.hasAttribute("data-done")).toBe(false);
      for (const value of [2, 3]) {
        el.progress = value;
        await el.updateComplete;
        expect(labels(el)).toHaveLength(value);
      }
    });

    test("controlled done finishes when the page says so and reports the seconds", async () => {
      const onDone = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A, B]} step-ms="100" .done=${false} @tc-done=${(e: CustomEvent) => onDone(e.detail.seconds)}></tc-thinking-state>`);
      await advance(el, 3000);
      expect(onDone).not.toHaveBeenCalled();
      expect(labels(el)).toContain(B.label);
      el.done = true;
      await el.updateComplete;
      expect(onDone).toHaveBeenCalledWith(3);
      expect(el.hasAttribute("data-done")).toBe(true);
      expect(el.querySelector(".ui-think__title")!.textContent).toBe("Worked for 3s");
    });

    test("finished, the header counts the sources its searches turned up; hide-tally leaves it off", async () => {
      const MORE: ThinkingStep = { kind: "search", label: "Searched the docs", sources: [{ label: "Guide" }, { label: "API" }], moreSources: [{ label: "FAQ" }] };
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A, SEARCH, MORE]} .done=${true}></tc-thinking-state>`);
      await el.updateComplete;
      expect(el.tally).toBe("4 sources");
      expect(el.querySelector(".ui-think__title")!.textContent!.replace(/\s+/g, " ")).toMatch(/^Worked for \d+s · 4 sources$/);
      expect(el.querySelector('[role="status"]')!.textContent).toMatch(/Worked for \d+s, searched 4 sources$/);
      el.hideTally = true;
      await el.updateComplete;
      expect(el.querySelector(".ui-think__tally")).toBeNull();
      el.steps = [A, B];
      el.hideTally = false;
      await el.updateComplete;
      expect(el.tally).toBe("");
      expect(el.querySelector(".ui-think__tally")).toBeNull();
    });

    test("the timeline reports each step it reveals", async () => {
      const onProgress = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A, B]} step-ms="400" @tc-progress-change=${(e: CustomEvent) => onProgress(e.detail.progress)}></tc-thinking-state>`);
      await advance(el, 2000);
      expect(onProgress).toHaveBeenLastCalledWith(2);
    });

    test("started-at sets where the header's timer counts from", async () => {
      vi.setSystemTime(1_000_000);
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} progress="1" started-at=${1_000_000 - 65_000}></tc-thinking-state>`);
      await advance(el, 300);
      expect(el.querySelector(".ui-think__time")!.textContent).toBe("1m 05s");
    });

    test("open: the header toggles it; preventDefault keeps it (controlled)", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} .open=${false}></tc-thinking-state>`);
      const head = el.querySelector<HTMLButtonElement>(".ui-think__head")!;
      expect(head.getAttribute("aria-expanded")).toBe("false");
      const onOpen = vi.fn();
      const prevent = (e: Event) => {
        e.preventDefault();
        onOpen((e as CustomEvent).detail.open);
      };
      el.addEventListener("tc-open-change", prevent);
      head.click();
      await el.updateComplete;
      expect(onOpen).toHaveBeenCalledWith(true);
      expect(head.getAttribute("aria-expanded")).toBe("false");
      el.removeEventListener("tc-open-change", prevent);
      head.click();
      await el.updateComplete;
      expect(head.getAttribute("aria-expanded")).toBe("true");
      el.open = false;
      await el.updateComplete;
      expect(head.getAttribute("aria-expanded")).toBe("false");
    });

    test("the live timer is painted without re-rendering", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} progress="1"></tc-thinking-state>`);
      await advance(el, 100);
      const renders = vi.spyOn(el as unknown as { render: () => unknown }, "render");
      await advance(el, 3000, 250);
      expect(el.querySelector(".ui-think__time")!.textContent).toBe("3s");
      expect(renders).not.toHaveBeenCalled();
    });

    test("folded steps are inert; the header controls them", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[SEARCH]} progress="1" .open=${false}></tc-thinking-state>`);
      const head = el.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
      const body = document.getElementById(head.getAttribute("aria-controls")!)!;
      expect(body.hasAttribute("inert")).toBe(true);
      el.open = true;
      await el.updateComplete;
      expect(body.hasAttribute("inert")).toBe(false);
    });

    test("only the outcome is announced, from a region that's there from the start; the timer isn't in the name", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} step-ms="300" done-label="Done"></tc-thinking-state>`);
      expect(el.querySelector('[role="status"]')!.textContent).toBe("");
      expect(el.querySelector("ol")!.hasAttribute("aria-live")).toBe(false);
      expect(el.querySelector(".ui-think__time")!.getAttribute("aria-hidden")).toBe("true");
      await advance(el, 2000);
      expect(el.querySelector('[role="status"]')!.textContent).toMatch(/^Done\. Worked for \d+s$/);
    });

    test("loop stops by itself after a few runs", async () => {
      const onDone = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} step-ms="200" loop @tc-done=${onDone}></tc-thinking-state>`);
      await advance(el, 30_000, 250);
      expect(onDone).toHaveBeenCalledTimes(3);
    });

    test("loop stays put once focus is inside", async () => {
      const onDone = vi.fn();
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A]} step-ms="200" loop @tc-done=${onDone}></tc-thinking-state>`);
      el.querySelector<HTMLButtonElement>("button")!.focus();
      await advance(el, 15_000, 250);
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    test("+N more shows the extra sources; Escape hides a source's tooltip without moving focus", async () => {
      const step: ThinkingStep = { ...SEARCH, kind: "search", moreSources: [{ label: "Wiki" }] } as ThinkingStep;
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[step]} progress="1"></tc-thinking-state>`);
      const more = el.querySelector<HTMLButtonElement>(".ui-think__more")!;
      expect(more.textContent).toBe("+1 more");
      more.click();
      await el.updateComplete;
      expect(more.getAttribute("aria-expanded")).toBe("true");
      expect(el.querySelectorAll(".ui-think__source-label").length).toBe(2);
      const chip = el.querySelector<HTMLAnchorElement>("a")!;
      chip.focus();
      expect(chip.hasAttribute("data-tip-off")).toBe(false);
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      expect(chip.hasAttribute("data-tip-off")).toBe(true);
      expect(document.activeElement).toBe(chip);
      chip.blur();
      expect(chip.hasAttribute("data-tip-off")).toBe(false);
    });

    test("a source icon element is cloned", async () => {
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("data-mine", "");
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[{ kind: "search", label: "S", sources: [{ label: "X", icon }] }]} progress="1"></tc-thinking-state>`);
      expect(el.querySelector(".ui-think__favicon svg[data-mine]")).toBeTruthy();
      expect(icon.isConnected).toBe(false);
    });

    test("no timers left behind when removed", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[A, B]} loop></tc-thinking-state>`);
      el.remove();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
}

test("axe: no violations in either look", async () => {
  vi.useRealTimers();
  const wrap = await fixture(html`<div>
    <tc-thinking-state .steps=${[A, SEARCH]} progress="2" .done=${true}></tc-thinking-state>
    <tc-thinking-state look="clean" .steps=${[A, SEARCH]} progress="2"></tc-thinking-state>
  </div>`);
  await settle();
  for (const a of wrap.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
  const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});

/* ---------- Deep research: the report outline ---------- */

const FUNDERS: ThinkingStep = {
  kind: "search",
  label: "Searched funder guidance",
  sources: [
    { id: "guide", label: "Funder guide", href: "https://example.org/guide" },
    { id: "rubric", label: "Scoring rubric", href: "https://example.org/rubric" },
  ],
  moreSources: [{ id: "faq", label: "Applicant FAQ" }],
};
const PILOT: ThinkingStep = { kind: "search", label: "Searched pilot results", sources: [{ id: "pilot", label: "Pilot report", href: "https://example.org/pilot" }] };
const SECTIONS = [
  { label: "Aims", state: "done" as const, sources: ["guide", "rubric"] },
  { label: "Methods", state: "drafting" as const, sources: ["rubric", "pilot"] },
  { label: "Budget", sources: ["faq"] },
];
const sectionRows = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-think__section")];

for (const look of ["standard", "clean"] as const) {
  describe(`tc-thinking-state ${look}: sections`, () => {
    test("each section shows its state and counts only the sources found so far", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[FUNDERS, PILOT]} progress="1" .sections=${SECTIONS}></tc-thinking-state>`);
      const outline = el.querySelector(".ui-think__outline")!;
      expect(outline.getAttribute("role")).toBe("group");
      expect(el.querySelector(`#${outline.getAttribute("aria-labelledby")}`)!.textContent).toBe("Report outline");
      const rows = sectionRows(el);
      expect(rows.map((r) => r.dataset.state)).toEqual(["done", "drafting", "waiting"]);
      expect(rows.map((r) => r.querySelector(".ui-think__section-count")!.textContent)).toEqual(["2 sources", "1 source", "1 source"]);
      // The pilot search hasn't run yet; once it has, Methods has two
      el.progress = 2;
      await el.updateComplete;
      expect(rows[1].querySelector(".ui-think__section-count")!.textContent).toBe("2 sources");
      // Screen readers hear the state and the sources' names
      expect(rows[1].querySelector(".ui-think__section-btn")!.textContent!.replace(/\s+/g, " ")).toContain("Methods 2 sources , drafting. Sources: Scoring rubric, Pilot report");
    });

    test("a picked section marks the sources that feed it; picking it again lets go", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[FUNDERS, PILOT]} progress="2" .sections=${SECTIONS}></tc-thinking-state>`);
      const btn = sectionRows(el)[1].querySelector<HTMLButtonElement>(".ui-think__section-btn")!;
      btn.click();
      btn.blur();
      await el.updateComplete;
      expect(btn.getAttribute("aria-pressed")).toBe("true");
      const marked = () => [...el.querySelectorAll<HTMLElement>(".ui-think__source[data-linked]")].map((c) => c.dataset.key);
      expect(marked()).toEqual(["rubric", "pilot"]);
      expect(sectionRows(el)[1].hasAttribute("data-linked")).toBe(true);
      btn.click();
      btn.blur();
      await el.updateComplete;
      expect(btn.getAttribute("aria-pressed")).toBe("false");
      expect(marked()).toEqual([]);
    });

    test("a source under focus marks the sections it feeds, and says so to screen readers", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[FUNDERS]} progress="1" .sections=${SECTIONS}></tc-thinking-state>`);
      const rubric = el.querySelector<HTMLAnchorElement>('a[data-key="rubric"]')!;
      expect(rubric.textContent).toContain("Scoring rubric, feeds Aims, Methods");
      rubric.focus();
      await el.updateComplete;
      expect(sectionRows(el).map((r) => r.hasAttribute("data-linked"))).toEqual([true, true, false]);
      rubric.blur();
      await el.updateComplete;
      expect(sectionRows(el).some((r) => r.hasAttribute("data-linked"))).toBe(false);
    });

    test("without sections there's no outline, and sources say nothing more", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${[FUNDERS]} progress="1"></tc-thinking-state>`);
      expect(el.querySelector(".ui-think__outline")).toBeNull();
      expect(el.querySelector('a[data-key="rubric"]')!.textContent).not.toContain("feeds");
    });
  });

  /* ---------- The summary ---------- */

  describe(`tc-thinking-state ${look}: summary`, () => {
    const timed: ThinkingStep[] = [
      { kind: "step", label: "Reading the call", ms: 2000, model: "Claude Haiku" },
      { ...FUNDERS, ms: 9000, model: "Claude Opus" } as ThinkingStep,
      { kind: "step", label: "Drafting the aims", ms: 300, model: "Claude Opus" },
    ];

    test("finished, it shows time per step, the models and the sources, and folds the steps away", async () => {
      const opens: boolean[] = [];
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} variant="summary" .steps=${timed} progress="3" @tc-open-change=${(e: CustomEvent) => opens.push(e.detail.open)}></tc-thinking-state>`);
      expect(el.querySelector(".ui-think__summary")).toBeNull();
      el.done = true;
      await el.updateComplete;
      const rows = [...el.querySelectorAll(".ui-think__time-row")];
      expect(rows.map((r) => r.querySelector(".ui-think__time-label")!.textContent)).toEqual(["Reading the call", "Searched funder guidance", "Drafting the aims"]);
      expect(rows.map((r) => r.querySelector(".ui-think__time-value")!.textContent)).toEqual(["2s", "9s", "<1s"]);
      expect(el.querySelector(".ui-think__times")!.getAttribute("aria-label")).toBe("Time per step");
      expect(el.querySelector(".ui-think__meta")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Models: Claude Haiku, Claude Opus 3 sources");
      expect(opens).toEqual([false]);
      const head = el.querySelector<HTMLButtonElement>(".ui-think__head")!;
      expect(head.getAttribute("aria-expanded")).toBe("false");
      head.click();
      await el.updateComplete;
      expect(head.getAttribute("aria-expanded")).toBe("true");
    });

    test("without ms, each step's time is measured from when it appeared", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} variant="summary" .steps=${[A, B]} progress="1"></tc-thinking-state>`);
      await advance(el, 3000);
      el.progress = 2;
      await el.updateComplete;
      await advance(el, 1000);
      el.done = true;
      await el.updateComplete;
      expect([...el.querySelectorAll(".ui-think__time-value")].map((v) => v.textContent)).toEqual(["3s", "1s"]);
    });

    test("the trace variant shows no summary and keeps the steps open", async () => {
      const el = await fixture<TcThinkingState>(html`<tc-thinking-state look=${look} .steps=${timed} progress="3" .done=${true}></tc-thinking-state>`);
      expect(el.querySelector(".ui-think__summary")).toBeNull();
      expect(el.open).toBe(true);
    });
  });
}

describe("sections and summary: axe", () => {
  for (const look of ["standard", "clean"]) {
    for (const scheme of ["light", "dark"]) {
      test(`no axe violations, ${look} ${scheme}`, async () => {
        vi.useRealTimers();
        const wrap = await fixture<HTMLElement>(html`<div data-look=${look} style=${`color-scheme: ${scheme}; background: Canvas; padding: 8px`}>
          <tc-thinking-state .steps=${[FUNDERS, PILOT]} progress="2" .sections=${SECTIONS}></tc-thinking-state>
          <tc-thinking-state variant="summary" .steps=${[{ ...A, ms: 1200, model: "Claude Haiku" }, FUNDERS]} progress="2" .done=${true} .sections=${SECTIONS}></tc-thinking-state>
        </div>`);
        const [first] = wrap.querySelectorAll("tc-thinking-state");
        first.querySelector<HTMLButtonElement>(".ui-think__section-btn")!.click();
        await settle();
        for (const a of wrap.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
        const { violations } = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  }
});
