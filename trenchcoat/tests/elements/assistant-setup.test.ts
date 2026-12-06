/*
 * <tc-assistant-setup> in real browsers: the steps and their checks, the radio groups and keys, "Something else", the
 * review from `recommend` or from the page, Start with onComplete, Skip, controlled use, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/assistant-setup";
import type { SetupAnswers, SetupChoice, SetupRecommendation, SetupResult, TcAssistantSetup } from "../../src/elements/assistant-setup";
import { AssistantSetup } from "../../src/elements/react/assistant-setup";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const GOALS: SetupChoice[] = [
  { id: "survey", label: "Clean survey data", description: "Spot gaps and outliers" },
  { id: "grants", label: "Draft grant proposals" },
];
const ROLES: SetupChoice[] = [
  { id: "steward", label: "Data steward" },
  { id: "pi", label: "Principal investigator" },
];
const REC: SetupRecommendation = {
  personas: [
    { id: "analyst", label: "Methodical analyst" },
    { id: "auditor", label: "Data auditor" },
  ],
  templates: [
    { id: "codebook", label: "Check against the codebook" },
    { id: "dupes", label: "Find duplicates", on: false },
  ],
  tools: [{ id: "sheets", label: "Spreadsheet reader" }],
};

const make = (look = "standard", extra: Partial<TcAssistantSetup> = {}) =>
  fixture<TcAssistantSetup>(html`<tc-assistant-setup look=${look} .goals=${GOALS} .roles=${ROLES} .recommendation=${REC} .step=${extra.step ?? 0} .answers=${extra.answers ?? {}}></tc-assistant-setup>`);
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const radios = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
const button = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!;
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const question = (el: Element) => text(el.querySelector(".ui-asu__q"));

describe("tc-assistant-setup", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: the heading, the progress, a radio group of goals with one tab stop`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("asu");
      expect(el.dataset.look).toBe(look);
      expect(text(el.querySelector(".tc-head__title"))).toBe("Set up your assistant");
      const steps = [...el.querySelectorAll(".ui-asu__step")];
      expect(steps.map((s) => text(s.querySelector(".ui-asu__step-name")))).toEqual(["Goal", "Role", "Review"]);
      expect(steps[0].getAttribute("aria-current")).toBe("step");
      expect(question(el)).toBe("What do you want help with?");
      const group = el.querySelector('[role="radiogroup"]')!;
      expect(group.getAttribute("aria-labelledby")).toBe(el.querySelector(".ui-asu__q")!.id);
      expect(radios(el).map((r) => text(r.querySelector(".ui-asu__choice-label")))).toEqual(["Clean survey data", "Draft grant proposals", "Something else"]);
      expect(radios(el).filter((r) => r.tabIndex === 0)).toHaveLength(1);
      expect(text(el.querySelector(".ui-asu__count"))).toBe("Step 1 of 3");
      expect(el.querySelector(".ui-asu__btn--primary")!.textContent!.trim()).toBe("Continue");
    });
  }

  test("Continue says what's missing; picking a goal reports the answers and moves on", async () => {
    const el = await make();
    const answers: SetupAnswers[] = [];
    const steps: number[] = [];
    el.addEventListener("tc-answers-change", (e) => answers.push((e as CustomEvent<{ answers: SetupAnswers }>).detail.answers));
    el.addEventListener("tc-step-change", (e) => steps.push((e as CustomEvent<{ step: number }>).detail.step));
    button(el, "Continue").click();
    await settle();
    expect(text(el.querySelector(".ui-asu__msg"))).toBe("Pick what you want help with to continue.");
    expect(el.step).toBe(0);
    radios(el)[1].click();
    await settle();
    expect(answers).toEqual([{ goal: "grants" }]);
    expect(radios(el)[1].getAttribute("aria-checked")).toBe("true");
    expect(el.querySelector(".ui-asu__msg")).toBeNull();
    button(el, "Continue").click();
    await settle();
    expect(steps).toEqual([1]);
    expect(el.step).toBe(1);
    expect(question(el)).toBe("What best describes you?");
    expect(document.activeElement).toBe(el.querySelector(".ui-asu__q"));
    button(el, "Continue").click();
    await settle();
    expect(text(el.querySelector(".ui-asu__msg"))).toBe("Pick the one that fits best to continue.");
    button(el, "Back").click();
    await settle();
    expect(el.step).toBe(0);
    expect(radios(el)[1].getAttribute("aria-checked")).toBe("true");
  });

  test("keys: arrows pick and move focus, Home and End go to the ends, Enter continues", async () => {
    const el = await make();
    radios(el)[0].focus();
    key(radios(el)[0], "ArrowDown");
    await settle();
    expect(el.answers.goal).toBe("grants");
    expect(document.activeElement).toBe(radios(el)[1]);
    key(radios(el)[1], "End");
    await settle();
    expect(el.answers.goal).toBe("other");
    key(radios(el)[2], "ArrowDown");
    await settle();
    expect(el.answers.goal).toBe("survey");
    key(radios(el)[0], "Enter");
    await settle();
    expect(el.step).toBe(1);
  });

  test("Something else asks for words of its own", async () => {
    const el = await make();
    radios(el)[2].click();
    await settle();
    const field = el.querySelector<HTMLInputElement>(".ui-asu__other")!;
    expect(field).not.toBeNull();
    button(el, "Continue").click();
    await settle();
    expect(text(el.querySelector(".ui-asu__msg"))).toBe("Say what you want help with to continue.");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(field);
    field.value = "Translate interview notes";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(el.answers).toEqual({ goal: "other", goalText: "Translate interview notes" });
    key(field, "Enter");
    await settle();
    expect(el.step).toBe(1);
    // Picking a listed goal drops the words
    button(el, "Back").click();
    await settle();
    radios(el)[0].click();
    await settle();
    expect(el.answers).toEqual({ goal: "survey" });
  });

  test("controlled: prevented changes keep the answers and the step; no roles leaves that step out", async () => {
    const el = await make();
    el.addEventListener("tc-answers-change", (e) => e.preventDefault(), { once: true });
    radios(el)[0].click();
    await settle();
    expect(el.answers).toEqual({});
    radios(el)[0].click();
    await settle();
    el.addEventListener("tc-step-change", (e) => e.preventDefault(), { once: true });
    button(el, "Continue").click();
    await settle();
    expect(el.step).toBe(0);
    const bare = await fixture<TcAssistantSetup>(html`<tc-assistant-setup .goals=${GOALS} .recommendation=${REC}></tc-assistant-setup>`);
    expect([...bare.querySelectorAll(".ui-asu__step-name")].map((s) => text(s))).toEqual(["Goal", "Review"]);
    radios(bare)[0].click();
    await settle();
    button(bare, "Continue").click();
    await settle();
    expect(question(bare)).toBe("Here's what we'll set up");
  });

  test("the review: the page's recommendation, switches, then Start runs onComplete and says it's ready", async () => {
    const el = await make("standard", { step: 2, answers: { goal: "survey", role: "steward" } });
    const recommend: SetupAnswers[] = [];
    el.addEventListener("tc-recommend", (e) => recommend.push((e as CustomEvent<{ answers: SetupAnswers }>).detail.answers));
    expect(question(el)).toBe("Here's what we'll set up");
    expect(radios(el).map((r) => text(r.querySelector(".ui-asu__choice-label")))).toEqual(["Methodical analyst", "Data auditor"]);
    const boxes = [...el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(boxes.map((b) => b.checked)).toEqual([true, false, true]);
    expect(text(el.querySelectorAll("legend")[0])).toBe("Starter templates");
    boxes[2].click();
    radios(el)[1].click();
    await settle();
    let resolve = () => {};
    el.onComplete = () => new Promise<void>((r) => (resolve = r));
    const done: SetupResult[] = [];
    el.addEventListener("tc-complete", (e) => done.push((e as CustomEvent<SetupResult>).detail));
    button(el, "Start").click();
    await settle();
    expect(done).toEqual([{ goal: "survey", role: "steward", persona: "auditor", templates: ["codebook"], tools: [] }]);
    expect(button(el, "Setting up…").getAttribute("aria-busy")).toBe("true");
    expect(button(el, "Back").disabled).toBe(true);
    resolve();
    await expect.poll(() => text(el.querySelector(".ui-asu__done-title"))).toBe("Your assistant is ready");
    expect(text(el.querySelector(".ui-asu__done"))).toContain("Data auditor · 1 template · 0 tools");
    expect(document.activeElement).toBe(el.querySelector(".ui-asu__done-title"));
    expect(text(el.querySelector('[role="status"]'))).toBe("Your assistant is ready");
  });

  test("Start: a rejected onComplete says so and can be retried; prevented, nothing runs; Skip fires tc-skip", async () => {
    const el = await make("clean", { step: 2, answers: { goal: "survey", role: "pi" } });
    let calls = 0;
    el.onComplete = () => {
      calls++;
      return Promise.reject(new Error("offline"));
    };
    button(el, "Start").click();
    await expect.poll(() => text(el.querySelector(".ui-asu__msg"))).toBe("Couldn't finish setting up. Nothing was saved – try again.");
    expect(button(el, "Start").disabled).toBe(false);
    el.addEventListener("tc-complete", (e) => e.preventDefault(), { once: true });
    button(el, "Start").click();
    await settle();
    expect(calls).toBe(1);
    let skipped = 0;
    el.addEventListener("tc-skip", () => skipped++);
    button(el, "Skip for now").click();
    expect(skipped).toBe(1);
  });

  test("recommend: a skeleton while it runs, Try again when it fails, and it runs again for new answers", async () => {
    const el = await make("standard", { answers: { goal: "survey", role: "steward" } });
    const asked: SetupAnswers[] = [];
    let fail = true;
    el.recommend = async (answers) => {
      asked.push(answers);
      await new Promise((r) => setTimeout(r, 30));
      if (fail) throw new Error("no");
      return { templates: [{ id: answers.goal!, label: `For ${answers.goal}` }] };
    };
    el.step = 2;
    await settle();
    expect(el.querySelector(".ui-asu__pending")!.getAttribute("aria-busy")).toBe("true");
    expect(button(el, "Start").disabled).toBe(true);
    await expect.poll(() => text(el.querySelector(".ui-asu__failed p"))).toBe("Couldn't put a setup together.");
    fail = false;
    button(el, "Try again").click();
    await expect.poll(() => text(el.querySelector(".ui-asu__item"))).toBe("For survey");
    // Same answers, back and forth: no new run; new answers: a new one
    button(el, "Back").click();
    await settle();
    button(el, "Continue").click();
    await settle();
    expect(asked).toHaveLength(2);
    button(el, "Back").click();
    await settle();
    button(el, "Back").click();
    await settle();
    radios(el)[1].click();
    await settle();
    button(el, "Continue").click();
    await settle();
    button(el, "Continue").click();
    await expect.poll(() => text(el.querySelector(".ui-asu__item"))).toBe("For grants");
    expect(asked.at(-1)).toEqual({ goal: "grants", role: "steward" });
  });

  test("tc-recommend prevented: the review waits for the page's recommendation", async () => {
    const el = await fixture<TcAssistantSetup>(html`<tc-assistant-setup .goals=${GOALS} .answers=${{ goal: "survey" }}></tc-assistant-setup>`);
    el.addEventListener("tc-recommend", (e) => e.preventDefault());
    button(el, "Continue").click();
    await settle();
    expect(el.querySelector(".ui-asu__pending")).not.toBeNull();
    el.recommendation = { tools: [{ id: "x", label: "Spreadsheet reader" }] };
    await settle();
    expect(el.querySelector(".ui-asu__pending")).toBeNull();
    expect(text(el.querySelector(".ui-asu__item"))).toBe("Spreadsheet reader");
    expect(text(el.querySelector(".ui-asu__nothing"))).toBe("Nothing to turn on.");
  });

  test("React wrapper: uncontrolled answers survive re-renders; a controlled step stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const skips: number[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(AssistantSetup, { title: "Welcome", goals: GOALS, roles: ROLES, recommendation: REC, onSkip: () => skips.push(n), "data-n": n } as React.ComponentProps<typeof AssistantSetup>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-assistant-setup")!;
    expect(text(el.querySelector(".tc-head__title"))).toBe("Welcome");
    radios(el)[1].click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(radios(el)[1].getAttribute("aria-checked")).toBe("true");
    button(el, "Skip for now").click();
    expect(skips).toEqual([1]);
    const steps: number[] = [];
    await act(async () => root.render(React.createElement(AssistantSetup, { goals: GOALS, roles: ROLES, step: 0, answers: { goal: "survey" }, onStepChange: (s: number) => steps.push(s) })));
    await settle();
    const held = host.querySelector("tc-assistant-setup")!;
    button(held, "Continue").click();
    await settle();
    expect(steps).toEqual([1]);
    expect(question(held)).toBe("What do you want help with?");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-assistant-setup description="A few questions first" .goals=${GOALS} .roles=${ROLES} .answers=${{ goal: "survey" }}></tc-assistant-setup>
        <tc-assistant-setup look="clean" .goals=${GOALS} .roles=${ROLES} .recommendation=${REC} .step=${2} .answers=${{ goal: "survey", role: "pi" }}></tc-assistant-setup>
        <tc-assistant-setup look="standard" .goals=${GOALS} .answers=${{ goal: "other" }}></tc-assistant-setup>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
