/*
 * <tc-segmented-control> in real browsers – the React component's contract and regression checks, ported; and
 * `multiple`: toggle buttons, `values`, `min`, the keyboard, the form and the React wrapper.
 */
import { html } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import "../../src/elements/segmented-control";
import { SegmentedControl } from "../../src/elements/react/segmented-control";
import type { SegmentOption, SegmentValueChange, TcSegmentedControl } from "../../src/elements/segmented-control";
import { cleanup, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const options: SegmentOption[] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];
const radios = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
const checked = (el: Element) => el.querySelector('[role="radio"][aria-checked="true"]')?.textContent?.trim().charAt(0).toLowerCase();
const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
const pointer = (target: Element, type: string, x: number, y: number, init: PointerEventInit = {}) =>
  target.dispatchEvent(new PointerEvent(type, { button: 0, pointerId: 1, pointerType: "mouse", clientX: x, clientY: y, bubbles: true, cancelable: true, ...init }));

describe(`tc-segmented-control`, () => {
  test("the host is the root; aria-label names the radiogroup inside", async () => {
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" .options=${options}></tc-segmented-control>`);
    expect(el.dataset.ui).toBe("seg");
    expect(el.dataset.tc).toBe("");
    expect(el.dataset.size).toBe("md");
    expect(el.dataset.variant).toBe("buttons");
    const group = el.querySelector('[role="radiogroup"]')!;
    expect(group.getAttribute("aria-label")).toBe("Pick");
    expect(el.hasAttribute("aria-label")).toBe(false);
    // Unset value: the first enabled option
    expect(checked(el)).toBe("a");
  });

  test("the buttons variant", async () => {
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control variant="buttons" aria-label="Pick" .options=${options}></tc-segmented-control>`);
    expect(el.dataset.variant).toBe("buttons");
  });

  test("controlled value follows its property; a prevented change is reported, not applied", async () => {
    const onChange = vi.fn();
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control
      aria-label="Pick"
      value="a"
      .options=${options}
      @tc-value-change=${(e: CustomEvent<SegmentValueChange>) => {
        e.preventDefault();
        onChange(e.detail.value);
      }}
    ></tc-segmented-control>`);
    expect(checked(el)).toBe("a");
    radios(el)[1].click();
    await settle();
    expect(onChange).toHaveBeenCalledWith("b");
    expect(checked(el)).toBe("a");
    el.value = "b";
    await settle();
    expect(checked(el)).toBe("b");
  });

  test("an option swapped in after the first render (same count) is observed", async () => {
    const observed: Element[] = [];
    const Real = ResizeObserver;
    vi.stubGlobal(
      "ResizeObserver",
      class extends Real {
        override observe(target: Element, opts?: ResizeObserverOptions) {
          observed.push(target);
          super.observe(target, opts);
        }
      },
    );
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" .options=${options}></tc-segmented-control>`);
    el.options = [options[0], { value: "c", label: "Gamma" }];
    await settle();
    const gamma = radios(el).find((r) => r.textContent!.includes("Gamma"))!;
    expect(observed).toContain(gamma);
    vi.unstubAllGlobals();
  });

  test("name renders a hidden input with the current value; disabled leaves it out of the form", async () => {
    const form = await fixture<HTMLFormElement>(html`<form><tc-segmented-control aria-label="Pick" name="plan" value="b" .options=${options}></tc-segmented-control></form>`);
    const el = form.querySelector("tc-segmented-control")!;
    expect(new FormData(form).get("plan")).toBe("b");
    radios(el)[0].click();
    await settle();
    expect(new FormData(form).get("plan")).toBe("a");
    el.disabled = true;
    await settle();
    expect(new FormData(form).get("plan")).toBeNull();
    expect(el.hasAttribute("data-disabled")).toBe(true);
  });

  test("uncontrolled still moves, and keys during IME composition are ignored", async () => {
    const onChange = vi.fn();
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" .options=${options} @tc-value-change=${(e: CustomEvent<SegmentValueChange>) => onChange(e.detail.value)}></tc-segmented-control>`);
    const group = el.querySelector('[role="radiogroup"]')!;
    key(group, "ArrowRight", { isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    key(group, "ArrowRight");
    await settle();
    expect(onChange).toHaveBeenCalledWith("b");
    expect(radios(el)[1].getAttribute("aria-checked")).toBe("true");
  });

  test("a mouse press picks on release, not on press (2.5.2)", async () => {
    const onChange = vi.fn();
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" value="b" .options=${options} @tc-value-change=${(e: CustomEvent<SegmentValueChange>) => onChange(e.detail.value)}></tc-segmented-control>`);
    const track = el.querySelector('[role="radiogroup"]')!;
    const r = radios(el)[0].getBoundingClientRect();
    const x = r.left + 4;
    const y = r.top + r.height / 2;
    pointer(track, "pointerdown", x, y);
    expect(onChange).not.toHaveBeenCalled();
    pointer(track, "pointerup", x, y);
    expect(onChange).toHaveBeenCalledWith("a");
  });

  test("dragging across the options picks as it goes", async () => {
    const onChange = vi.fn();
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" value="a" .options=${options} @tc-value-change=${(e: CustomEvent<SegmentValueChange>) => onChange(e.detail.value)}></tc-segmented-control>`);
    const track = el.querySelector('[role="radiogroup"]')!;
    const [a, b] = radios(el).map((r) => r.getBoundingClientRect());
    pointer(track, "pointerdown", a.left + 4, a.top + 4);
    expect(el.hasAttribute("data-pressed")).toBe(true);
    pointer(track, "pointermove", b.left + 6, b.top + 4);
    expect(onChange).toHaveBeenCalledWith("b");
    pointer(track, "pointerup", b.left + 6, b.top + 4);
    expect(el.hasAttribute("data-pressed")).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("radiogroup keeps one tab stop; arrows, Home and End move focus with the selection", async () => {
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" value="a" .options=${[...options, { value: "c", label: "Gamma", disabled: true }, { value: "d", label: "Delta" }]}></tc-segmented-control>`);
    const [alpha, beta, gamma, delta] = radios(el);
    expect(alpha.tabIndex).toBe(0);
    expect(beta.tabIndex).toBe(-1);
    alpha.focus();
    key(alpha, "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(beta);
    expect(beta.getAttribute("aria-checked")).toBe("true");
    expect(beta.tabIndex).toBe(0);
    key(beta, "ArrowDown");
    await settle();
    // The disabled option is skipped
    expect(gamma.disabled).toBe(true);
    expect(document.activeElement).toBe(delta);
    key(delta, "Home");
    await settle();
    expect(document.activeElement).toBe(alpha);
    key(alpha, "End");
    await settle();
    expect(document.activeElement).toBe(delta);
    key(delta, "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(alpha);
  });

  test("tabs: a tablist whose tabs say aria-selected and control their panel; up and down don't move", async () => {
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control kind="tabs" aria-label="Sections" value="a" .options=${options.map((o) => ({ ...o, controls: "panel" }))}></tc-segmented-control>`);
    const list = el.querySelector('[role="tablist"]')!;
    expect(list.getAttribute("aria-orientation")).toBe("horizontal");
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(tabs[0].getAttribute("aria-controls")).toBe("panel");
    expect(tabs[0].hasAttribute("aria-checked")).toBe(false);
    key(list, "ArrowDown");
    await settle();
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
  });

  test("counts, badges, icons and element labels render; the pill sits under the active option", async () => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("data-mine", "");
    const label = document.createElement("em");
    label.textContent = "Fancy";
    const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" value="b" .options=${[{ value: "a", icon, ariaLabel: "Icon" }, { value: "b", label, count: 3, badge: "New" }]}></tc-segmented-control>`);
    await settle();
    const [a, b] = radios(el);
    expect(a.getAttribute("aria-label")).toBe("Icon");
    expect(a.querySelector("svg[data-mine]")).toBeTruthy();
    expect(b.querySelector("em")!.textContent).toBe("Fancy");
    expect(b.querySelector(".ui-seg__count")!.textContent).toBe("3");
    expect(b.querySelector(".ui-seg__badge")!.textContent).toBe("New");
    const pill = el.querySelector<HTMLElement>(".ui-seg__pill")!;
    expect(pill.style.opacity).toBe("1");
    expect(Math.abs(parseFloat(pill.style.left) - b.offsetLeft)).toBeLessThan(1);
  });
});

test("text spacing applied after render (WCAG 1.4.12) never cuts a label off, not even for a frame", async () => {
  for (const variant of ["buttons", "tray", "underline"] as const) {
    for (const fullWidth of [false, true]) {
      const el = await fixture<TcSegmentedControl>(
        html`<div style="width: 600px"><tc-segmented-control aria-label="Pick" variant=${variant} ?full-width=${fullWidth} .options=${[...options, { value: "c", label: "Gamma ray", count: 12 }]}></tc-segmented-control></div>`,
      );
      await Promise.all(document.getAnimations().map((a) => a.finished));
      const style = document.createElement("style");
      style.textContent = "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }";
      document.head.append(style);
      try {
        // Read at once: before the observer re-measures and while no width has glided yet
        const cut = [...el.querySelectorAll<HTMLElement>(".ui-seg__opt")].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent);
        expect(cut, `${variant}${fullWidth ? " full-width" : ""}`).toEqual([]);
      } finally {
        style.remove();
        cleanup();
      }
    }
  }
});

test("removing the element stops its observers and timers", async () => {
  const disconnect = vi.spyOn(ResizeObserver.prototype, "disconnect");
  const el = await fixture<TcSegmentedControl>(html`<tc-segmented-control aria-label="Pick" .options=${options}></tc-segmented-control>`);
  el.remove();
  expect(disconnect).toHaveBeenCalled();
});

test("axe: no violations, radio and tabs", async () => {
  const wrap = await fixture(html`<div>
    <tc-segmented-control aria-label="Standard" .options=${options}></tc-segmented-control>
    <tc-segmented-control aria-label="Clean" .options=${options}></tc-segmented-control>
    <tc-segmented-control kind="tabs" variant="underline" aria-label="Tabs" .options=${options}></tc-segmented-control>
    <tc-segmented-control kind="tabs" variant="underline" aria-label="Clean tabs" .options=${options}></tc-segmented-control>
  </div>`);
  await Promise.all(document.getAnimations().map((a) => a.finished));
  const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});

describe("tc-segmented-control multiple", () => {
  const tools: SegmentOption[] = [
    { value: "spec", label: "Spectrometer" },
    { value: "micro", label: "Microscope" },
    { value: "seq", label: "Sequencer" },
    { value: "off", label: "Offline", disabled: true },
  ];
  const toggles = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-seg__opt")];
  const pressed = (el: Element) => toggles(el).map((b) => b.getAttribute("aria-pressed"));
  const make = (o: { values?: string[]; min?: number; variant?: string } = {}) =>
    fixture<TcSegmentedControl>(
      html`<tc-segmented-control variant=${ifDefined(o.variant)} multiple aria-label="Instruments" .min=${o.min ?? 0} .values=${o.values ?? ["spec"]} .options=${tools}></tc-segmented-control>`,
    );

  test("a group of toggle buttons with aria-pressed; no radios, no pill", async () => {
    const el = await make({ values: ["spec", "seq"] });
    const group = el.querySelector('[role="group"]')!;
    expect(group.getAttribute("aria-label")).toBe("Instruments");
    expect(el.querySelector('[role="radio"], [role="radiogroup"]')).toBeNull();
    expect(pressed(el)).toEqual(["true", "false", "true", "false"]);
    expect(toggles(el).every((b) => !b.hasAttribute("aria-checked"))).toBe(true);
    expect(el.querySelector<HTMLElement>(".ui-seg__pill")!.style.opacity).toBe("0");
    // Each one that's on is filled on its own
    expect(getComputedStyle(toggles(el)[0]).backgroundColor).not.toBe(getComputedStyle(toggles(el)[1]).backgroundColor);
  });

  test("a click toggles; the change carries the full list in the options' order; cancelable", async () => {
    const el = await make({ values: ["seq"] });
    const seen: string[][] = [];
    el.addEventListener("tc-values-change", (e) => seen.push((e as CustomEvent).detail.values));
    toggles(el)[0].click();
    await settle();
    expect(seen).toEqual([["spec", "seq"]]);
    expect(el.values).toEqual(["spec", "seq"]);
    toggles(el)[2].click();
    await settle();
    expect(el.values).toEqual(["spec"]);
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-values-change", stop);
    toggles(el)[1].click();
    await settle();
    expect(seen.at(-1)).toEqual(["spec", "micro"]);
    expect(el.values).toEqual(["spec"]);
    expect(pressed(el)).toEqual(["true", "false", "false", "false"]);
    // A disabled option doesn't toggle
    el.removeEventListener("tc-values-change", stop);
    toggles(el)[3].click();
    await settle();
    expect(el.values).toEqual(["spec"]);
  });

  test("min keeps that many on", async () => {
    const el = await make({ values: ["spec", "micro"], min: 1 });
    toggles(el)[0].click();
    await settle();
    expect(el.values).toEqual(["micro"]);
    const seen = vi.fn();
    el.addEventListener("tc-values-change", seen);
    toggles(el)[1].click();
    await settle();
    expect(seen).not.toHaveBeenCalled();
    expect(el.values).toEqual(["micro"]);
  });

  test("keyboard: one tab stop; arrows, Home and End move without toggling, skipping disabled; Space and Enter toggle", async () => {
    const el = await make({ values: ["micro"] });
    expect(toggles(el).map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
    toggles(el)[1].focus();
    key(toggles(el)[1], "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(toggles(el)[2]);
    expect(el.values).toEqual(["micro"]);
    expect(toggles(el).map((b) => b.tabIndex)).toEqual([-1, -1, 0, -1]);
    key(toggles(el)[2], "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(toggles(el)[0]);
    key(toggles(el)[0], "End");
    await settle();
    expect(document.activeElement).toBe(toggles(el)[2]);
    key(toggles(el)[2], "Home");
    await settle();
    expect(document.activeElement).toBe(toggles(el)[0]);
    // Space and Enter press the button – a native button turns them into a click
    await userEvent.keyboard(" ");
    await settle();
    expect(el.values).toEqual(["spec", "micro"]);
    await userEvent.keyboard("{Enter}");
    await settle();
    expect(el.values).toEqual(["micro"]);
  });

  test("name submits a hidden input per option that's on", async () => {
    const form = await fixture<HTMLFormElement>(html`<form><tc-segmented-control multiple name="tool" aria-label="Instruments" .values=${["spec", "seq"]} .options=${tools}></tc-segmented-control></form>`);
    await settle();
    expect(new FormData(form).getAll("tool")).toEqual(["spec", "seq"]);
  });

  test("React wrapper: values are controllable, and uncontrolled ones kept", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const changes: string[][] = [];
    const props = { "aria-label": "Instruments", multiple: true, options: tools.map(({ value, label, disabled }) => ({ value, label: label as string, disabled })), onValuesChange: (v: string[]) => changes.push(v) };
    await act(async () => root.render(React.createElement(SegmentedControl, { ...props, values: ["micro"] })));
    await settle();
    const el = host.querySelector<TcSegmentedControl>("tc-segmented-control")!;
    toggles(el)[0].click();
    await settle();
    expect(changes).toEqual([["spec", "micro"]]);
    expect(el.values).toEqual(["micro"]);
    await act(async () => root.render(React.createElement(SegmentedControl, { ...props, key: "own", defaultValues: ["seq"] })));
    await settle();
    const own = host.querySelector<TcSegmentedControl>("tc-segmented-control")!;
    expect(own.values).toEqual(["seq"]);
    toggles(own)[1].click();
    await settle();
    expect(own.values).toEqual(["micro", "seq"]);
    await act(async () => root.unmount());
    host.remove();
  });

  test("axe: every variant, light and dark", async () => {
    for (const scheme of ["light", "dark"]) {
      const wrap = await fixture<HTMLElement>(html`<div data-tc-theme=${scheme} style="padding: 16px; display: grid; gap: 12px; background: var(--tc-surface-base)">
        <tc-segmented-control multiple aria-label="Standard" .values=${["spec"]} .options=${tools}></tc-segmented-control>
        <tc-segmented-control multiple variant="underline" aria-label="Standard underline" .values=${["spec"]} .options=${tools}></tc-segmented-control>
        <tc-segmented-control multiple aria-label="Clean" .values=${["spec", "seq"]} .options=${tools}></tc-segmented-control>
        <tc-segmented-control multiple variant="tray" aria-label="Clean tray" .values=${["micro"]} .options=${tools}></tc-segmented-control>
        <tc-segmented-control multiple variant="underline" aria-label="Clean underline" .values=${["micro"]} .options=${tools}></tc-segmented-control>
      </div>`);
      await Promise.all(document.getAnimations().map((a) => a.finished));
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${scheme} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      wrap.remove();
    }
  });
});
