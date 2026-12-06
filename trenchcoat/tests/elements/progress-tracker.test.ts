/*
 * <tc-progress-tracker> in real browsers – the React component's contract and regression checks, ported.
 */
import { html } from "lit";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { ProgressTracker } from "../../src/elements/react/progress-tracker";
import "../../src/elements/progress-tracker";
import type { ProgressDoneChange, ProgressGroup, ProgressStep, TcProgressTracker } from "../../src/elements/progress-tracker";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const steps: ProgressStep[] = [
  { id: "a", label: "Connect your inbox", done: true },
  { id: "b", label: "Invite a teammate" },
];
const three: ProgressStep[] = [
  { id: "a", label: "One" },
  { id: "b", label: "Two" },
  { id: "c", label: "Three" },
];
const box = (el: Element, name: string) => [...el.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')].find((b) => b.textContent!.trim() === name)!;
const checked = (el: Element) => [...el.querySelectorAll('[role="checkbox"]')].map((b) => b.getAttribute("aria-checked"));
const bar = (el: Element) => el.querySelector('[role="progressbar"]')!;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("tc-progress-tracker", () => {
  test("the host is the root; the bar is named by the heading and says the count", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${steps}></tc-progress-tracker>`);
    expect(el.dataset.ui).toBe("progress");
    expect(el.dataset.look).toBe("clean"); // Clean is the default look
    el.look = "standard";
    await settle();
    expect(el.dataset.look).toBe("standard");
    expect(el.querySelector("h3")!.textContent).toBe("Getting started");
    expect(bar(el).getAttribute("aria-label")).toBe("Getting started");
    expect(bar(el).getAttribute("aria-valuetext")).toBe("1 of 2 done");
    expect(el.hasAttribute("data-complete")).toBe(false);
  });

  test("the header comes first – on the tray above the card in Standard, the card's first row in Clean – and holds the count", async () => {
    for (const look of ["standard", "clean"] as const) {
      const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .steps=${steps}></tc-progress-tracker>`);
      const head = el.querySelector(":scope > .tc-head:first-child")!;
      expect(head.querySelector("h3.tc-head__title")!.textContent).toBe("Getting started");
      expect(head.querySelector(".tc-head__aside .ui-progress__count")!.textContent).toBe("1/2");
      expect(el.querySelector(":scope > .tc-head + .ui-progress__body > [role='progressbar'] + .ui-progress__list")).toBeTruthy();
      cleanup();
    }
  });

  test("a toggle fires tc-done-change once with the ids and every step's flag", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${steps}></tc-progress-tracker>`);
    const onChange = vi.fn();
    el.addEventListener("tc-done-change", (e) => onChange((e as CustomEvent<ProgressDoneChange>).detail));
    box(el, "Invite a teammate").click();
    await settle();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.lastCall![0].done).toEqual(["a", "b"]);
    expect(onChange.mock.lastCall![0].steps.map((s: ProgressStep) => s.done)).toEqual([true, true]);
    expect(el.hasAttribute("data-complete")).toBe(true);
    box(el, "Connect your inbox").click();
    await settle();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange.mock.lastCall![0].steps.map((s: ProgressStep) => s.done)).toEqual([false, true]);
  });

  test("controlled done: preventDefault reports without applying; setting done shows it", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${steps} .done=${[]}></tc-progress-tracker>`);
    const onChange = vi.fn();
    el.addEventListener("tc-done-change", (e) => {
      e.preventDefault();
      onChange((e as CustomEvent<ProgressDoneChange>).detail.done);
    });
    box(el, "Invite a teammate").click();
    await settle();
    expect(onChange).toHaveBeenCalledWith(["b"]);
    expect(box(el, "Invite a teammate").getAttribute("aria-checked")).toBe("false");
    for (const value of [["a"], ["a", "b"]]) {
      el.done = value;
      await settle();
      expect(checked(el)).toEqual(steps.map((s) => (value.includes(s.id) ? "true" : "false")));
    }
  });

  test("uncontrolled: steps added later render, and changed step flags win over local ticks", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${steps}></tc-progress-tracker>`);
    box(el, "Invite a teammate").click();
    await settle();
    el.steps = [...steps, { id: "c", label: "Ship it" }];
    await settle();
    expect(box(el, "Invite a teammate").getAttribute("aria-checked")).toBe("true");
    expect(bar(el).getAttribute("aria-valuetext")).toBe("2 of 3 done");
    el.steps = [{ ...steps[0], done: false }, steps[1], { id: "c", label: "Ship it", done: true }];
    await settle();
    expect(bar(el).getAttribute("aria-valuetext")).toBe("1 of 3 done");
    expect(box(el, "Ship it").getAttribute("aria-checked")).toBe("true");
  });

  test("defaultDone sets the first ticks", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three} .defaultDone=${["b", "c"]}></tc-progress-tracker>`);
    expect(checked(el)).toEqual(["false", "true", "true"]);
  });

  test("auto-play switched on after mount starts playing", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${steps} interval="60"></tc-progress-tracker>`);
    await wait(200);
    expect(bar(el).getAttribute("aria-valuenow")).toBe("1");
    el.autoPlay = true;
    await settle();
    await expect.poll(() => bar(el).getAttribute("aria-valuenow"), { timeout: 3000 }).toBe("2");
  });

  test("WCAG 2.2.2: auto-play has one Pause / Play button that stops and restarts it and keeps focus", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three} interval="150" auto-play></tc-progress-tracker>`);
    await expect.poll(() => bar(el).getAttribute("aria-valuenow"), { timeout: 3000 }).toBe("1");
    const pause = el.querySelector<HTMLButtonElement>(".ui-progress__play")!;
    expect(pause.getAttribute("aria-label")).toBe("Pause auto-play");
    pause.focus();
    pause.click();
    await settle();
    await wait(400);
    expect(bar(el).getAttribute("aria-valuenow")).toBe("1");
    const play = el.querySelector<HTMLButtonElement>(".ui-progress__play")!;
    expect(play).toBe(pause);
    expect(play.getAttribute("aria-label")).toBe("Play auto-play");
    expect(document.activeElement).toBe(play);
    play.click();
    await settle();
    // Restarted: it moves on again (how far by the time it's read depends on the runner)
    await expect.poll(() => Number(bar(el).getAttribute("aria-valuenow")), { timeout: 3000 }).toBeGreaterThanOrEqual(2);
  });

  test("an interaction stops auto-play", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three} interval="60" auto-play></tc-progress-tracker>`);
    box(el, "Three").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await settle();
    // Nothing moves on after the interaction (a slow runner may already have ticked once while mounting)
    const at = bar(el).getAttribute("aria-valuenow");
    await wait(250);
    expect(bar(el).getAttribute("aria-valuenow")).toBe(at);
    expect(el.querySelector(".ui-progress__play")!.getAttribute("aria-label")).toBe("Play auto-play");
  });

  test("no Pause button without auto-play", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three}></tc-progress-tracker>`);
    expect(el.querySelector(".ui-progress__play")).toBeNull();
  });

  test("reduced motion: auto-play doesn't tick on its own", async () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((q: string) => (q.includes("reduce") ? ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList) : real(q)));
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three} interval="40" auto-play></tc-progress-tracker>`);
    await wait(200);
    expect(bar(el).getAttribute("aria-valuenow")).toBe("0");
    expect(el.querySelector(".ui-progress__play")!.getAttribute("aria-label")).toBe("Play auto-play");
  });

  test("no timer left behind when removed", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three} interval="40" auto-play></tc-progress-tracker>`);
    const onChange = vi.fn();
    el.addEventListener("tc-done-change", onChange);
    el.remove();
    await wait(150);
    expect(onChange).not.toHaveBeenCalled();
  });

  test("keyboard: Space and Enter tick a step", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${three}></tc-progress-tracker>`);
    box(el, "One").focus();
    await userEvent.keyboard(" ");
    await settle();
    box(el, "Two").focus();
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(checked(el)).toEqual(["true", "true", "false"]);
  });

  test("an icon element is cloned", async () => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("data-mine", "");
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${[{ id: "a", label: "A", icon }]}></tc-progress-tracker>`);
    expect(el.querySelector(".ui-progress__icon svg[data-mine]")).toBeTruthy();
    expect(icon.isConnected).toBe(false);
  });

  test("1.4.10 / 1.4.11 / performance: labels wrap, the unchecked ring is a control edge, the shine uses transform", () => {
    const css = (customElements.get("tc-progress-tracker") as unknown as typeof TcProgressTracker).css;
    expect(css).not.toMatch(/\.ui-progress__label \{[^}]*nowrap/);
    expect(css).toMatch(/ui-progress__check \{[^}]*--tc-border-control/);
    expect(css).not.toMatch(/background-position/);
  });

  const states: ProgressStep[] = [
    { id: "a", label: "Upload the files", done: true },
    { id: "b", label: "Scan for secrets", state: "failed" },
    { id: "c", label: "Build the index", state: "pending" },
    { id: "d", label: "Invite reviewers", disabled: true },
    { id: "e", label: "Publish" },
  ];

  test("failed and pending steps say so, don't count as done and can't be ticked", async () => {
    const onDone = vi.fn();
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${[...states.slice(0, 2), { ...states[2], done: true }]} @tc-done-change=${onDone}></tc-progress-tracker>`);
    expect(el.querySelectorAll('[role="checkbox"]').length).toBe(1);
    const failed = el.querySelector<HTMLElement>('[data-status="failed"]')!;
    expect(failed.tagName).toBe("DIV");
    expect(failed.textContent!.replace(/\s+/g, " ").trim()).toBe("Scan for secrets, Failed");
    expect(failed.querySelector(".ui-progress__check svg path")).toBeTruthy();
    const pending = el.querySelector<HTMLElement>('[data-status="pending"]')!;
    expect(pending.textContent!.replace(/\s+/g, " ").trim()).toBe("Build the index, In progress");
    failed.click();
    await settle();
    expect(onDone).not.toHaveBeenCalled();
    // A pending step's done flag doesn't count
    expect(bar(el).getAttribute("aria-valuetext")).toBe("1 of 3 done");
  });

  test("a disabled step stays focusable with aria-disabled and ignores clicks and keys", async () => {
    const onDone = vi.fn();
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${states} @tc-done-change=${onDone}></tc-progress-tracker>`);
    const step = box(el, "Invite reviewers");
    expect(step.getAttribute("aria-disabled")).toBe("true");
    expect(step.disabled).toBe(false);
    step.click();
    step.focus();
    await userEvent.keyboard(" ");
    await settle();
    expect(onDone).not.toHaveBeenCalled();
    expect(step.getAttribute("aria-checked")).toBe("false");
    box(el, "Publish").click();
    await settle();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  test("readonly: a status list – no checkboxes, the state in words, no auto play", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker readonly auto-play interval="20" .steps=${states}></tc-progress-tracker>`);
    expect(el.querySelectorAll('[role="checkbox"], button.ui-progress__step').length).toBe(0);
    expect(el.querySelector(".ui-progress__play")).toBeNull();
    const rows = [...el.querySelectorAll(".ui-progress__step")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
    expect(rows).toEqual(["Upload the files, done", "Scan for secrets, Failed", "Build the index, In progress", "Invite reviewers, not done", "Publish, not done"]);
    await wait(120);
    expect(bar(el).getAttribute("aria-valuenow")).toBe("1");
  });

  test("a step's own readonly makes just that row a status row", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${[{ id: "a", label: "A", done: true, readonly: true }, { id: "b", label: "B" }]}></tc-progress-tracker>`);
    expect(el.querySelectorAll('[role="checkbox"]').length).toBe(1);
    expect(el.querySelector('div[data-status="done"]')!.textContent).toContain(", done");
  });

  test("auto play skips steps it can't tick", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker auto-play interval="80" .steps=${states}></tc-progress-tracker>`);
    await expect.poll(() => box(el, "Publish").getAttribute("aria-checked"), { timeout: 3000 }).toBe("true");
    expect(box(el, "Invite reviewers").getAttribute("aria-checked")).toBe("false");
  });

  test("done-style plain: no line through done steps; fit widens or fills", async () => {
    const wrap = await fixture(html`<div style="width: 900px">
      <tc-progress-tracker look="standard" .steps=${steps}></tc-progress-tracker>
      <tc-progress-tracker look="standard" done-style="plain" fit="wide" .steps=${steps}></tc-progress-tracker>
      <tc-progress-tracker look="clean" done-style="plain" fit="fill" .steps=${steps}></tc-progress-tracker>
      <tc-progress-tracker .steps=${steps}></tc-progress-tracker>
    </div>`);
    for (const a of wrap.getAnimations({ subtree: true })) a.finish();
    const [strike, plain, fill, clean] = [...wrap.querySelectorAll<TcProgressTracker>("tc-progress-tracker")];
    const line = (el: Element) => getComputedStyle(el.querySelector('[data-status="done"] .ui-progress__label > span')!).backgroundSize;
    expect(line(strike)).toMatch(/^100%/);
    expect(line(plain)).toMatch(/^0%/);
    expect(line(fill)).toMatch(/^0%/);
    expect(strike.getBoundingClientRect().width).toBe(360);
    expect(plain.getBoundingClientRect().width).toBe(560);
    expect(fill.getBoundingClientRect().width).toBe(900);
    // Compact in Clean (the default look) is a little narrower
    expect(line(clean)).toMatch(/^100%/);
    expect(clean.getBoundingClientRect().width).toBe(340);
    expect(plain.doneStyle).toBe("plain");
  });

  test("the wrapper: readonly, doneStyle, fit and step states reach the element", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(ProgressTracker, { title: "Import", steps: states as React.ComponentProps<typeof ProgressTracker>["steps"], readonly: true, doneStyle: "plain", fit: "wide" })));
    await settle();
    const el = host.querySelector("tc-progress-tracker")!;
    expect(el.getAttribute("fit")).toBe("wide");
    expect(el.getAttribute("done-style")).toBe("plain");
    expect(el.querySelectorAll('[role="checkbox"]').length).toBe(0);
    expect(el.querySelector('[data-status="failed"]')).toBeTruthy();
    await act(async () => root.unmount());
  });

  for (const scheme of ["light", "dark"] as const)
    test(`axe: the step states in both looks (${scheme})`, async () => {
      const wrap = await fixture(html`<div style=${`color-scheme: ${scheme}`}>
        <tc-progress-tracker .steps=${states}></tc-progress-tracker>
        <tc-progress-tracker look="clean" readonly heading="Clean" .steps=${states}></tc-progress-tracker>
      </div>`);
      for (const a of wrap.getAnimations({ subtree: true })) if (a.effect?.getTiming().iterations !== Infinity) a.finish();
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });

  test("axe: no violations in either look", async () => {
    const wrap = await fixture(html`<div>
      <tc-progress-tracker .steps=${steps} auto-play interval="100000"></tc-progress-tracker>
      <tc-progress-tracker look="clean" heading="Clean" .steps=${steps}></tc-progress-tracker>
    </div>`);
    // The heading fades in: check the settled colours
    for (const a of wrap.getAnimations({ subtree: true })) a.finish();
    const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  /* Groups and sequential (what Setup Guide was) */
  const groups: ProgressGroup[] = [
    { id: "basics one", title: "Basics", steps: [{ id: "a", label: "First", done: true }, { id: "b", label: "Second" }] },
    { id: "launch", title: "Launch", steps: [{ id: "c", label: "Third" }] },
  ];
  const groupHead = (el: Element, title: string) => [...el.querySelectorAll<HTMLButtonElement>(".ui-progress__group-head")].find((b) => b.querySelector(".ui-progress__group-title")!.textContent!.startsWith(title))!;
  const openTitles = (el: Element) => [...el.querySelectorAll(".ui-progress__group[data-open] .ui-progress__group-title")].map((t) => t.textContent);

  for (const look of ["standard", "clean"] as const) {
    describe(`groups (${look})`, () => {
      test("groups replace steps: each has its own count, the bar counts them all, and a tick fires every step", async () => {
        const onDone = vi.fn();
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .groups=${groups} @tc-done-change=${(e: CustomEvent<ProgressDoneChange>) => onDone(e.detail)}></tc-progress-tracker>`);
        expect(bar(el).getAttribute("aria-valuetext")).toBe("1 of 3 done");
        expect([...el.querySelectorAll(".ui-progress__group-count")].map((c) => c.textContent)).toEqual(["1/2", "0/1"]);
        expect(groupHead(el, "Basics").textContent!.replace(/\s+/g, " ").trim()).toBe("Basics 1/2 , 1 of 2 done");
        expect(openTitles(el)).toEqual(["Basics", "Launch"]);
        box(el, "Second").click();
        await settle();
        expect(onDone).toHaveBeenCalledOnce();
        expect(onDone.mock.calls[0][0].done).toEqual(["a", "b"]);
        expect(onDone.mock.calls[0][0].steps.map((s: ProgressStep) => [s.id, s.done])).toEqual([["a", true], ["b", true], ["c", false]]);
        expect(groupHead(el, "Basics").querySelector(".ui-progress__group-title")!.hasAttribute("data-done")).toBe(true);
      });

      test("open groups: controlled through tc-open-groups-change; a folded panel is inert", async () => {
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .groups=${groups} .openGroups=${["launch"]}></tc-progress-tracker>`);
        expect(openTitles(el)).toEqual(["Launch"]);
        const head = groupHead(el, "Basics");
        expect(head.getAttribute("aria-expanded")).toBe("false");
        expect(el.querySelector(`[id="${head.getAttribute("aria-controls")}"]`)!.hasAttribute("inert")).toBe(true);
        el.addEventListener("tc-open-groups-change", (e) => e.preventDefault(), { once: true });
        head.click();
        await settle();
        expect(openTitles(el)).toEqual(["Launch"]);
        groupHead(el, "Launch").click();
        await settle();
        expect(openTitles(el)).toEqual([]);
        expect(el.openGroups).toEqual([]);
      });

      test("panel ids are the element's own, not built from group ids", async () => {
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .groups=${groups}></tc-progress-tracker>`);
        const ids = [...el.querySelectorAll(".ui-progress__panel")].map((p) => p.id);
        expect(ids.every((id) => id && !id.includes("basics") && !id.includes("launch"))).toBe(true);
        expect(new Set(ids).size).toBe(2);
      });

      test("sequential: a step waits for the one before it, names why and can't be ticked", async () => {
        const onDone = vi.fn();
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} sequential .groups=${[{ id: "g", title: "Basics", steps: [{ id: "a", label: "First" }, { id: "b", label: "Second" }] }]} @tc-done-change=${onDone}></tc-progress-tracker>`);
        const locked = [...el.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')][1];
        expect(locked.textContent!.replace(/\s+/g, " ").trim()).toBe("Second – finish the step before it first");
        expect(locked.getAttribute("aria-disabled")).toBe("true");
        expect(locked.hasAttribute("data-locked")).toBe(true);
        locked.click();
        await settle();
        expect(onDone).not.toHaveBeenCalled();
        box(el, "First").click();
        await settle();
        expect(locked.hasAttribute("aria-disabled")).toBe(false);
      });

      test("sequential: only the first unfinished group is open; finishing it folds it, unfolds the next and moves focus to its header first (2.4.3)", async () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        const seen: string[][] = [];
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} sequential .groups=${groups} @tc-open-groups-change=${(e: CustomEvent<{ openGroups: string[] }>) => seen.push(e.detail.openGroups)}></tc-progress-tracker>`);
        expect(openTitles(el)).toEqual(["Basics"]);
        const second = box(el, "Second");
        second.focus();
        second.click();
        await el.updateComplete;
        vi.advanceTimersByTime(500);
        await el.updateComplete;
        expect(seen).toEqual([["launch"]]);
        expect(openTitles(el)).toEqual(["Launch"]);
        expect(document.activeElement).toBe(groupHead(el, "Basics"));
        expect(groupHead(el, "Basics").textContent).toMatch(/, done/);
        box(el, "Third").click();
        await el.updateComplete;
        expect(vi.getTimerCount()).toBe(1);
        el.remove();
        expect(vi.getTimerCount()).toBe(0);
        vi.useRealTimers();
      });

      test("keyboard: a group header toggles with Enter and Space, steps tick with Space", async () => {
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .groups=${groups} .openGroups=${[]}></tc-progress-tracker>`);
        groupHead(el, "Launch").focus();
        await userEvent.keyboard("{Enter}");
        await settle();
        expect(openTitles(el)).toEqual(["Launch"]);
        groupHead(el, "Basics").focus();
        await userEvent.keyboard(" ");
        await settle();
        expect(openTitles(el)).toEqual(["Basics", "Launch"]);
        box(el, "Second").focus();
        await userEvent.keyboard(" ");
        await settle();
        expect(box(el, "Second").getAttribute("aria-checked")).toBe("true");
      });

      test("minimizable and closable: Minimize folds the body (inert) through tc-minimized-change; Close fires tc-close", async () => {
        const plain = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} .groups=${groups}></tc-progress-tracker>`);
        expect(plain.querySelector(".ui-progress__tool")).toBeNull();
        cleanup();
        const onClose = vi.fn();
        const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker look=${look} heading="Setup guide" minimizable closable .groups=${groups} @tc-close=${onClose}></tc-progress-tracker>`);
        const body = el.querySelector(".ui-progress__body")!;
        const toggle = el.querySelector<HTMLButtonElement>('[aria-label="Minimize Setup guide"]')!;
        expect(toggle.getAttribute("aria-controls")).toBe(body.id);
        expect(toggle.getAttribute("aria-expanded")).toBe("true");
        el.addEventListener("tc-minimized-change", (e) => e.preventDefault(), { once: true });
        toggle.click();
        await settle();
        expect(body.hasAttribute("inert")).toBe(false);
        toggle.click();
        await settle();
        expect(el.minimized).toBe(true);
        expect(body.hasAttribute("inert")).toBe(true);
        expect(body.hasAttribute("data-hidden")).toBe(true);
        expect(el.querySelector('[aria-label="Expand Setup guide"]')!.getAttribute("aria-expanded")).toBe("false");
        el.querySelector<HTMLButtonElement>('[aria-label="Close Setup guide"]')!.click();
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  }

  /* Steps with an action (what Tips Panel was) */
  const tips: ProgressStep[] = [
    { id: "a", label: "First", description: "One", action: "Try A" },
    { id: "b", label: "Second", description: "Two", action: "Try B", doneLabel: "Enabled", primary: true },
  ];
  const button = (el: Element, name: string) => [...el.querySelectorAll("button")].find((b) => b.textContent!.trim() === name);

  test("an action step: its button fires tc-step-action, then the step is done and shows its done label", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${tips} .defaultDone=${["a"]}></tc-progress-tracker>`);
    const onAction = vi.fn();
    const onDone = vi.fn();
    el.addEventListener("tc-step-action", (e) => onAction((e as CustomEvent).detail.id));
    el.addEventListener("tc-done-change", (e) => onDone((e as CustomEvent).detail.done));
    expect(el.querySelectorAll('[role="checkbox"]').length).toBe(0);
    expect(el.querySelector('[data-kind="action"] .ui-progress__desc')!.textContent).toBe("One");
    button(el, "Try B")!.click();
    await settle();
    expect(onAction).toHaveBeenCalledWith("b");
    expect(onDone).toHaveBeenCalledWith(["a", "b"]);
    expect(button(el, "Try B")).toBeUndefined();
    expect([...el.querySelectorAll(".ui-progress__done")].map((d) => d.textContent)).toEqual(["Done", "Enabled"]);
    expect(bar(el).getAttribute("aria-valuetext")).toBe("2 of 2 done");
  });

  test("an action step: tc-step-action prevented leaves it open; a controlled done keeps it until set", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${tips} .done=${[]}></tc-progress-tracker>`);
    el.addEventListener("tc-step-action", (e) => e.preventDefault(), { once: true });
    button(el, "Try A")!.click();
    await settle();
    expect(button(el, "Try A")).toBeTruthy();
    el.addEventListener("tc-done-change", (e) => e.preventDefault(), { once: true });
    button(el, "Try A")!.click();
    await settle();
    expect(button(el, "Try A")).toBeTruthy();
    el.done = ["a"];
    await settle();
    expect(button(el, "Try A")).toBeUndefined();
    el.done = [];
    await settle();
    expect(button(el, "Try A")).toBeTruthy();
  });

  test("taking an action moves focus onto the step's done mark (2.4.3); one status line says what and the count (4.1.3)", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${tips}></tc-progress-tracker>`);
    const status = el.querySelector('[role="status"]')!;
    expect(status.textContent).toBe("");
    const b = button(el, "Try B")!;
    b.focus();
    await userEvent.keyboard("{Enter}");
    await settle();
    await settle();
    expect(document.activeElement?.textContent).toBe("Enabled");
    expect(status.textContent).toBe("Second: Enabled. 1 of 2 done.");
    expect([...el.querySelectorAll('[role="status"]')]).toEqual([status]);
    button(el, "Try A")!.focus();
    await userEvent.keyboard(" ");
    await settle();
    expect(status.textContent).toBe("First: Done. 2 of 2 done.");
  });

  test("an action step's description is cloned and describes its button; the primary action is flat ink", async () => {
    const d = document.createElement("span");
    d.innerHTML = 'Press <kbd class="ui-progress__kbd">K</kbd>';
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${[{ ...tips[1], description: d }]}></tc-progress-tracker>`);
    expect(el.querySelector(".ui-progress__desc kbd")!.textContent).toBe("K");
    expect(d.isConnected).toBe(false);
    const act = button(el, "Try B")!;
    expect(el.querySelector(`[id="${act.getAttribute("aria-describedby")}"]`)!.textContent).toBe("Press K");
    expect(getComputedStyle(act).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("a checkbox step with a description is named by its label and described by the description", async () => {
    const el = await fixture<TcProgressTracker>(html`<tc-progress-tracker .steps=${[{ id: "a", label: "Connect Slack", description: "So alerts reach the team" }]}></tc-progress-tracker>`);
    const cb = el.querySelector('[role="checkbox"]')!;
    expect(el.querySelector(`[id="${cb.getAttribute("aria-labelledby")}"]`)!.textContent).toBe("Connect Slack");
    expect(el.querySelector(`[id="${cb.getAttribute("aria-describedby")}"]`)!.textContent).toBe("So alerts reach the team");
  });

  test("the wrapper: groups, action steps with React descriptions, onStepAction and onClose", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const onStepAction = vi.fn(() => false);
    const onClose = vi.fn();
    const rgroups = [{ id: "g", title: "Tips", steps: [{ id: "a", label: "Search", description: React.createElement("b", null, "Fast"), action: "Try it" }] }];
    await act(async () => root.render(React.createElement(ProgressTracker, { title: "Tips", groups: rgroups, onStepAction, onClose, closable: true })));
    await settle();
    const el = host.querySelector("tc-progress-tracker")!;
    expect(el.querySelector(".ui-progress__desc b")!.textContent).toBe("Fast");
    button(el, "Try it")!.click();
    await settle();
    expect(onStepAction).toHaveBeenCalledWith("a", rgroups[0].steps[0]);
    expect(button(el, "Try it")).toBeTruthy();
    el.querySelector<HTMLButtonElement>('[aria-label="Close Tips"]')!.click();
    expect(onClose).toHaveBeenCalledOnce();
    await act(async () => root.unmount());
  });

  test("axe: groups, sequential, actions and Minimize / Close in either look", async () => {
    const wrap = await fixture(html`<div>
      <tc-progress-tracker minimizable closable sequential .groups=${groups}></tc-progress-tracker>
      <tc-progress-tracker look="clean" heading="Clean" minimizable .groups=${groups}></tc-progress-tracker>
      <tc-progress-tracker heading="Tips" .steps=${tips} .defaultDone=${["a"]}></tc-progress-tracker>
      <tc-progress-tracker look="clean" heading="Clean tips" .steps=${tips}></tc-progress-tracker>
    </div>`);
    await finish(wrap);
    const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
