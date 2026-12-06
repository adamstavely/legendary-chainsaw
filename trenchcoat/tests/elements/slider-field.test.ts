import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/slider-field";
import type { TcSliderField } from "../../src/elements/slider-field";
import { SliderField } from "../../src/elements/react/slider-field";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);
const clear = async (el: HTMLInputElement) => {
  el.value = "";
  el.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
};
describe("tc-slider-field", () => {
  test("clearing the number box of an optional field submits nothing instead of the previous value", async () => {
    const form = await fixture<HTMLFormElement>(
      html`<form>
        <tc-slider-field name="temperature" .value=${40}></tc-slider-field>
      </form>`,
    );
    const el = form.querySelector("tc-slider-field")!;
    const changes: unknown[] = [];
    el.addEventListener("tc-value-change", (e) =>
      changes.push((e as CustomEvent<{ value: unknown }>).detail.value),
    );
    await clear(el.querySelector('input[type="number"]')!);
    expect(changes).toEqual([null]);
    expect(el.value).toBe(null);
    expect(el.querySelector<HTMLInputElement>('input[type="number"]')!.value).toBe("");
    expect(new FormData(form).has("temperature")).toBe(false);
    expect(form.checkValidity()).toBe(true);
    const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
    range.value = "60";
    range.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(new FormData(form).get("temperature")).toBe("60");
  });

  test("clearing a required field makes it invalid", async () => {
    const form = await fixture<HTMLFormElement>(
      html`<form>
        <tc-slider-field name="temperature" required .value=${40}></tc-slider-field>
      </form>`,
    );
    const el = form.querySelector("tc-slider-field")!;
    expect(form.checkValidity()).toBe(true);
    await clear(el.querySelector('input[type="number"]')!);
    expect(form.checkValidity()).toBe(false);
    expect(el.reportValidity()).toBe(false);
    expect(new FormData(form).has("temperature")).toBe(false);
  });
});

describe("tc-slider-field: ticks and snap", () => {
  const range = (el: Element) => el.querySelector<HTMLInputElement>('input[type="range"]')!;
  const marks = (el: Element) => [...el.querySelectorAll<HTMLElement>(".tc-slider-tick")];
  const drag = async (el: Element, to: number) => {
    const r = range(el);
    r.value = String(to);
    r.dispatchEvent(new Event("input", { bubbles: true }));
    r.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
  };
  const key = (el: Element, k: string) => {
    const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
    range(el).dispatchEvent(e);
    return e;
  };

  test("ticks: one per step, one every N units, or a list of labelled stops; none past the limit", async () => {
    const el = await fixture<TcSliderField>(html`<tc-slider-field min="0" max="1" step="0.25" ticks></tc-slider-field>`);
    expect(el.ticks).toBe(true);
    expect(marks(el)).toHaveLength(5);
    expect(el.querySelector(".tc-slider-ticks")!.getAttribute("aria-hidden")).toBe("true");
    el.setAttribute("ticks", "0.5");
    el.max = 2;
    await settle();
    expect(el.ticks).toBe(0.5);
    expect(el.stops).toEqual([0, 0.5, 1, 1.5, 2]);
    el.setAttribute("ticks", JSON.stringify([{ value: 0, label: "Precise" }, { value: 1, label: "Balanced" }, { value: 2, label: "Creative" }, { value: 9 }]));
    await settle();
    expect(el.stops).toEqual([0, 1, 2]);
    expect(marks(el).map((m) => m.textContent!.trim())).toEqual(["Precise", "Balanced", "Creative"]);
    expect(el.querySelector(".tc-slider-ticks")!.hasAttribute("data-labelled")).toBe(true);
    el.ticks = true;
    el.step = 0.001;
    await settle();
    expect(marks(el)).toHaveLength(0);
    el.ticks = false;
    await settle();
    expect(el.querySelector(".tc-slider-ticks")).toBeNull();
  });

  test("marks sit under the track at their value, and the ones reached are marked", async () => {
    const el = await fixture<TcSliderField>(html`<div style="width: 400px"><tc-slider-field min="0" max="100" step="25" ticks .value=${50}></tc-slider-field></div>`).then((w) => w.querySelector("tc-slider-field")!);
    const m = marks(el);
    expect(m.map((x) => x.hasAttribute("data-reached"))).toEqual([true, true, true, false, false]);
    const r = range(el).getBoundingClientRect();
    const x = (i: number) => { const b = m[i].getBoundingClientRect(); return b.left + b.width / 2; };
    expect(x(0)).toBeGreaterThanOrEqual(r.left);
    expect(x(4)).toBeLessThanOrEqual(r.right);
    expect(Math.abs(x(2) - (r.left + r.right) / 2)).toBeLessThan(2);
    expect(m[0].getBoundingClientRect().top).toBeGreaterThanOrEqual(r.bottom - 1);
  });

  test("snap: letting go lands on the nearest mark, gliding there; preventing the change keeps the value", async () => {
    const el = await fixture<TcSliderField>(html`<tc-slider-field min="0" max="2" step="0.01" ticks="0.5" snap .value=${0}></tc-slider-field>`);
    const seen: unknown[] = [];
    el.addEventListener("tc-value-change", (e) => seen.push((e as CustomEvent<{ value: number }>).detail.value));
    await drag(el, 0.62);
    expect(seen).toEqual([0.62, 0.5]);
    expect(el.value).toBe(0.5);
    await expect.poll(() => range(el).value).toBe("0.5");
    const keep = (e: Event) => { if ((e as CustomEvent<{ value: number }>).detail.value === 1) e.preventDefault(); };
    el.addEventListener("tc-value-change", keep);
    await drag(el, 1.1);
    expect(el.value).toBe(1.1);
    el.removeEventListener("tc-value-change", keep);
    // Without snap, letting go keeps the dragged value
    el.snap = false;
    await settle();
    await drag(el, 1.37);
    expect(el.value).toBe(1.37);
  });

  test("keyboard: with snap the arrows go mark to mark, Home and End to the ends; without, the native step", async () => {
    const stops = [{ value: 0, label: "Off" }, { value: 0.33, label: "Low" }, { value: 1, label: "High" }];
    const el = await fixture<TcSliderField>(html`<tc-slider-field min="0" max="1" step="0.1" snap .ticks=${stops} .value=${0}></tc-slider-field>`);
    expect(range(el).step).toBe("any");
    expect(key(el, "ArrowRight").defaultPrevented).toBe(true);
    await settle();
    expect(el.value).toBe(0.33);
    expect(range(el).getAttribute("aria-valuetext")).toBe("Low");
    // A custom stop off the step grid is still valid
    expect(el.checkValidity()).toBe(true);
    key(el, "ArrowUp");
    await settle();
    expect(el.value).toBe(1);
    key(el, "ArrowRight");
    await settle();
    expect(el.value).toBe(1);
    key(el, "Home");
    await settle();
    expect(el.value).toBe(0);
    key(el, "End");
    await settle();
    expect(el.value).toBe(1);
    key(el, "ArrowLeft");
    await settle();
    expect(el.value).toBe(0.33);
    el.snap = false;
    await settle();
    expect(range(el).step).toBe("0.1");
    expect(key(el, "ArrowRight").defaultPrevented).toBe(false);
    expect(range(el).hasAttribute("aria-valuetext")).toBe(true);
    el.value = 0.5;
    await settle();
    expect(range(el).hasAttribute("aria-valuetext")).toBe(false);
  });

  test("React: ticks and snap pass through, and a controlled value stays until the parent changes it", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const seen: (number | null)[] = [];
    await act(async () => root.render(React.createElement(SliderField, { label: "Temperature", min: 0, max: 2, step: 0.01, ticks: 0.5, snap: true, value: 1, onChange: (v) => seen.push(v) })));
    await settle();
    const el = host.querySelector<TcSliderField>("tc-slider-field")!;
    expect(el.stops).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(el.snap).toBe(true);
    await drag(el, 1.4);
    expect(seen).toEqual([1.4, 1.5]);
    expect(el.value).toBe(1);
    await act(async () => root.unmount());
    host.remove();
  });

  for (const look of ["standard", "clean"])
    for (const theme of ["light", "dark"])
      test(`axe: labelled ticks, ${look}, ${theme}`, async () => {
        const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: var(--tc-surface-base); padding: 8px">
          <tc-slider-field look=${look} label="Creativity" min="0" max="2" step="1" snap .value=${1} .ticks=${[{ value: 0, label: "Precise" }, { value: 1, label: "Balanced" }, { value: 2, label: "Creative" }]}></tc-slider-field>
        </div>`);
        await finish(wrap);
        const { violations } = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
        expect(violations.map((v) => v.id)).toEqual([]);
      });
});
