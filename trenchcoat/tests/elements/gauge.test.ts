/*
 * <tc-gauge> in real browsers: the meter and what it's read as, the band the value falls in, the bands, ticks and
 * target, the change from `previous`, the shapes and sizes, the ticks ring (its count, what's lit, the lights changing
 * in turn, reduced motion), the editable slider by keyboard and pointer, controlled use, the React wrapper and axe in
 * both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/gauge";
import type { GaugeBand, GaugeMetric, GaugePart, GaugePartChange, GaugeValueChange, TcGauge } from "../../src/elements/gauge";
import "../../src/elements/segmented-bar";
import { TcGauge as GaugeClass } from "../../src/elements/gauge";
import { Gauge } from "../../src/elements/react/gauge";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const BANDS: GaugeBand[] = [
  { to: 60, tone: "success", label: "Normal" },
  { to: 85, tone: "warning", label: "Warning" },
  { to: 100, tone: "danger", label: "Critical" },
];
const meter = (el: Element) => el.querySelector<HTMLElement>(".ui-gau__meter")!;
const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
const make = (look: "standard" | "clean" = "standard") =>
  fixture<TcGauge>(html`<tc-gauge look=${look} label="Storage used" unit="%" .value=${72} .bands=${BANDS} .target=${80} .previous=${68} good="down"></tc-gauge>`);

describe("tc-gauge", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a meter named by its label, read with its band`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("gau");
      expect(el.dataset.look).toBe(look);
      const m = meter(el);
      expect(m.getAttribute("role")).toBe("meter");
      expect(m.hasAttribute("tabindex")).toBe(false);
      expect(document.getElementById(m.getAttribute("aria-labelledby")!)!.textContent).toBe("Storage used");
      expect([m.getAttribute("aria-valuenow"), m.getAttribute("aria-valuemin"), m.getAttribute("aria-valuemax")]).toEqual(["72", "0", "100"]);
      expect(m.getAttribute("aria-valuetext")).toBe("72%, Warning");
      expect(el.querySelector(".ui-gau__value")!.textContent).toBe("72%");
      const band = el.querySelector<HTMLElement>(".ui-gau__band-label")!;
      expect(band.textContent!.trim()).toBe("Warning");
      expect(band.dataset.tone).toBe("warning");
    });
  }

  test("the band: up to and including each `to`, the last running to max; no bands, no band word", async () => {
    const el = await make();
    const said = async (v: number) => {
      el.value = v;
      await settle();
      return meter(el).getAttribute("aria-valuetext");
    };
    expect(await said(60)).toBe("60%, Normal");
    expect(await said(60.5)).toBe("60.5%, Warning");
    expect(await said(100)).toBe("100%, Critical");
    // Out of range: read as it is, the meter's number kept in range
    expect(await said(120)).toBe("120%, Critical");
    expect(meter(el).getAttribute("aria-valuenow")).toBe("100");
    el.bands = [];
    await settle();
    expect(meter(el).getAttribute("aria-valuetext")).toBe("120%");
    expect(el.querySelector(".ui-gau__band-label")).toBeNull();
  });

  test("the dial: bands round it, a tick between each, a target line, the fill to the value", async () => {
    const el = await make();
    expect([...el.querySelectorAll<SVGElement>(".ui-gau__band")].map((b) => b.dataset.tone)).toEqual(["success", "warning", "danger"]);
    expect(el.querySelectorAll(".ui-gau__tick")).toHaveLength(2);
    expect(el.querySelector(".ui-gau__target")).not.toBeNull();
    const fill = el.querySelector<SVGPathElement>(".ui-gau__fill")!;
    expect(parseFloat(fill.style.strokeDashoffset)).toBe(28);
    expect(fill.dataset.tone).toBe("warning");
    el.value = 0;
    await settle();
    expect(fill.hasAttribute("data-empty")).toBe(true);
    // The target, and the change: down is good, so up is red
    el.value = 72;
    await settle();
    expect(el.querySelector(".ui-gau__target-text")!.textContent!.trim()).toBe("Target 80%");
    const change = el.querySelector<HTMLElement>(".ui-gau__change")!;
    expect(change.textContent!.replace(/\s+/g, " ").trim()).toBe("▲Up 4% from last time");
    expect(change.dataset.tone).toBe("danger");
    expect(change.querySelector("[aria-hidden]")!.textContent).toBe("▲");
    el.previous = 72.02;
    el.previousLabel = "the last reading";
    await settle();
    expect(el.querySelector(".ui-gau__change")!.textContent).toBe("No change from the last reading");
  });

  test("a range below zero, a unit with a space and a format", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge label="Freezer B" unit="°C" .min=${-90} .max=${-60} .value=${-78}></tc-gauge>`);
    expect(meter(el).getAttribute("aria-valuetext")).toBe("-78°C");
    expect(parseFloat(el.querySelector<SVGPathElement>(".ui-gau__fill")!.style.strokeDashoffset)).toBe(60);
    el.unit = "racks";
    await settle();
    expect(el.querySelector(".ui-gau__value")!.textContent).toBe("-78 racks");
    el.format = (v) => `${Math.abs(v)} below`;
    await settle();
    expect(el.querySelector(".ui-gau__value")!.textContent).toBe("78 below");
  });

  test("shapes and sizes: a half dial and a bar; size changes the dial", async () => {
    const el = await make();
    const md = el.querySelector(".ui-gau__face")!.getBoundingClientRect().width;
    el.size = "lg";
    await settle();
    expect(el.querySelector(".ui-gau__face")!.getBoundingClientRect().width).toBeGreaterThan(md);
    el.variant = "semicircle";
    await settle();
    expect(el.querySelector(".ui-gau__svg")!.getAttribute("viewBox")).toBe("0 0 120 66");
    expect(meter(el).dataset.variant).toBe("semicircle");
    el.variant = "bar";
    await settle();
    expect(el.querySelector(".ui-gau__svg")).toBeNull();
    expect(el.querySelector<HTMLElement>(".ui-gau__bar-fill")!.style.transform).toBe("scaleX(0.72)");
    expect(el.querySelectorAll(".ui-gau__bar-band")).toHaveLength(3);
    expect(el.querySelector<HTMLElement>(".ui-gau__bar-target")!.style.left).toBe("80%");
    expect([...el.querySelectorAll(".ui-gau__ends span")].map((s) => s.textContent)).toEqual(["0%", "100%"]);
  });

  test("ticks: a 270° ring of marks lit up to the value, with the bands round it, their ticks and the target", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge variant="ticks" label="Storage used" unit="%" .value=${72} .bands=${BANDS} .target=${80}></tc-gauge>`);
    const marks = () => [...el.querySelectorAll<SVGPathElement>(".ui-gau__mark")];
    expect(meter(el).dataset.variant).toBe("ticks");
    expect(meter(el).getAttribute("role")).toBe("meter");
    expect(meter(el).getAttribute("aria-valuetext")).toBe("72%, Warning");
    // No arc: the marks are the dial
    expect(el.querySelector(".ui-gau__fill")).toBeNull();
    // Fitted to the size: 38 at md; lit while i / 37 ≤ 0.72, so the first 27
    expect(marks()).toHaveLength(38);
    expect(marks().filter((m) => m.hasAttribute("data-on"))).toHaveLength(27);
    expect(marks().findIndex((m) => !m.hasAttribute("data-on"))).toBe(27);
    // Lit in the band's colour
    expect(el.querySelector<SVGGElement>(".ui-gau__ticks")!.dataset.tone).toBe("warning");
    expect(el.querySelectorAll(".ui-gau__band")).toHaveLength(3);
    expect(el.querySelectorAll(".ui-gau__tick")).toHaveLength(2);
    expect(el.querySelector(".ui-gau__target")).not.toBeNull();
    // The first and last marks sit at the sweep's ends: down-left and down-right of the centre
    const end = (m: SVGPathElement) => m.getAttribute("d")!.split(" L ")[1].split(" ").map(Number);
    const [x0, y0] = end(marks()[0]);
    const [x1, y1] = end(marks()[37]);
    expect([x0 < 60, y0 > 60, x1 > 60, y1 > 60]).toEqual([true, true, true, true]);
    expect(x0 + x1).toBeCloseTo(120, 1);
    // Nothing lit at the start of the range; everything at the end
    el.value = 0;
    await settle();
    expect(marks().filter((m) => m.hasAttribute("data-on"))).toHaveLength(0);
    el.value = 100;
    await settle();
    expect(marks().filter((m) => m.hasAttribute("data-on"))).toHaveLength(38);
  });

  test("ticks: the count fits the size, or `ticks` sets it (2–120, whole)", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge variant="ticks" size="sm" label="Storage used" .value=${50}></tc-gauge>`);
    const count = () => el.querySelectorAll(".ui-gau__mark").length;
    expect(count()).toBe(25);
    el.size = "lg";
    await settle();
    expect(count()).toBe(48);
    el.ticks = 12;
    await settle();
    expect(count()).toBe(12);
    // Halfway: i / 11 ≤ 0.5 lights the first 6
    expect(el.querySelectorAll(".ui-gau__mark[data-on]")).toHaveLength(6);
    el.ticks = 1;
    await settle();
    expect(count()).toBe(2);
    el.ticks = 500;
    await settle();
    expect(count()).toBe(120);
    el.ticks = 20.4;
    await settle();
    expect(count()).toBe(20);
    // From markup
    const attr = await fixture<TcGauge>(html`<tc-gauge variant="ticks" ticks="30" label="Storage used" .value=${50}></tc-gauge>`);
    expect(attr.ticks).toBe(30);
    expect(attr.querySelectorAll(".ui-gau__mark")).toHaveLength(30);
  });

  test("ticks: a new value lights the marks in turn from the old one – up the ring going up, down it going down", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge variant="ticks" ticks="11" label="Storage used" unit="%" .value=${20}></tc-gauge>`);
    const marks = () => [...el.querySelectorAll<SVGPathElement>(".ui-gau__mark")];
    const delay = (m: SVGPathElement) => Number(m.style.getPropertyValue("--tc-gau-delay"));
    const stroke = (m: SVGPathElement) => getComputedStyle(m).stroke;
    await finish(el);
    // Start: 0, 0.1 and 0.2 lit
    const on = stroke(marks()[0]);
    const off = stroke(marks()[10]);
    expect(on).not.toBe(off);
    expect(marks().map(delay).every((d) => d === 0)).toBe(true);
    el.value = 80;
    await el.updateComplete;
    // The five newly lit marks (0.3 … 0.7, 0.8) change one after another: the nearest the old value first
    expect(marks().filter((m) => m.hasAttribute("data-on"))).toHaveLength(9);
    expect(marks().slice(3, 9).map(delay)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(marks().slice(0, 3).concat(marks().slice(9)).every((m) => delay(m) === 0)).toBe(true);
    // The last to light still shows unlit at first, then ends lit
    expect(stroke(marks()[8])).toBe(off);
    await expect.poll(() => stroke(marks()[8]), { timeout: 4000 }).toBe(on);
    // Going down: the highest goes out first
    el.value = 50;
    await el.updateComplete;
    expect(marks().slice(6, 9).map(delay)).toEqual([1, 0.5, 0]);
    await finish(el);
    expect(stroke(marks()[6])).toBe(off);
    expect(stroke(marks()[5])).toBe(on);
  });

  test("ticks: reduced motion turns the lights' transitions off", () => {
    const css = GaugeClass.css;
    const block = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toMatch(/\[data-ui="gau"\] \*[^{]*\{ animation: none !important; transition: none !important; \}/);
    // The marks' delays come from the transition, so with it off every mark changes at once
    expect(css).toMatch(/\.ui-gau__mark \{[^}]*transition: stroke[^}]*transition-delay: calc\(var\(--tc-duration-slowest\) \* var\(--tc-gau-delay\)\)/);
  });

  test("ticks, editable: a slider round the ring, by keyboard and pointer", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge editable variant="ticks" label="Alarm level" .value=${10}></tc-gauge>`);
    expect(meter(el).getAttribute("role")).toBe("slider");
    key(meter(el), "End");
    await settle();
    expect(el.value).toBe(100);
    expect(el.querySelectorAll(".ui-gau__mark:not([data-on])")).toHaveLength(0);
    const face = el.querySelector<HTMLElement>(".ui-gau__face")!;
    const box = face.getBoundingClientRect();
    // Straight up is halfway through the 270° sweep
    face.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 4, clientX: box.left + box.width / 2, clientY: box.top + 2, bubbles: true }));
    face.dispatchEvent(new PointerEvent("pointerup", { pointerId: 4, bubbles: true }));
    await settle();
    expect(el.value).toBe(50);
  });

  test("editable: a slider – arrows by `step`, Page Up / Down by ten, Home / End; tc-value-change, preventable", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge editable label="Alarm level" .value=${50} .step=${0.5}></tc-gauge>`);
    const m = meter(el);
    expect(m.getAttribute("role")).toBe("slider");
    expect(m.tabIndex).toBe(0);
    const seen: number[] = [];
    el.addEventListener("tc-value-change", (e) => seen.push((e as CustomEvent<GaugeValueChange>).detail.value));
    key(m, "ArrowRight");
    key(m, "ArrowUp");
    await settle();
    expect(el.value).toBe(51);
    key(m, "PageDown");
    await settle();
    expect(el.value).toBe(46);
    key(m, "End");
    key(m, "ArrowRight");
    await settle();
    expect(el.value).toBe(100);
    key(m, "Home");
    await settle();
    expect(seen).toEqual([50.5, 51, 46, 100, 0]);
    // Prevented, it stays
    el.addEventListener("tc-value-change", (e) => e.preventDefault(), { once: true });
    key(m, "ArrowRight");
    await settle();
    expect(el.value).toBe(0);
    // Not editable: the keys do nothing
    el.editable = false;
    await settle();
    key(meter(el), "ArrowRight");
    await settle();
    expect(el.value).toBe(0);
    expect(meter(el).getAttribute("role")).toBe("meter");
  });

  test("editable: pressing along the bar or round the dial sets the value", async () => {
    const el = await fixture<TcGauge>(html`<tc-gauge editable variant="bar" label="Alarm level" .value=${10}></tc-gauge>`);
    const face = () => el.querySelector<HTMLElement>(".ui-gau__face")!;
    let box = face().getBoundingClientRect();
    face().dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: box.left + box.width * 0.3, clientY: box.top + 4, bubbles: true }));
    await settle();
    expect(el.value).toBe(30);
    face().dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: box.left + box.width * 0.75, clientY: box.top + 4, bubbles: true }));
    face().dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));
    await settle();
    expect(el.value).toBe(75);
    expect(document.activeElement).toBe(meter(el));
    // Round the dial: straight up is halfway through a 270° sweep; past the end snaps to the nearer end
    el.variant = "arc";
    await settle();
    box = face().getBoundingClientRect();
    face().dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: box.left + box.width / 2, clientY: box.top + 2, bubbles: true }));
    face().dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, bubbles: true }));
    await settle();
    expect(el.value).toBe(50);
    face().dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 3, clientX: box.left + box.width * 0.45, clientY: box.bottom - 2, bubbles: true }));
    face().dispatchEvent(new PointerEvent("pointerup", { pointerId: 3, bubbles: true }));
    await settle();
    expect(el.value).toBe(0);
  });

  test("React wrapper: uncontrolled keeps the user's value through re-renders; controlled waits for the parent", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: number[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(Gauge, { label: "Alarm", editable: true, defaultValue: 20, variant: "ticks", ticks: 21, onValueChange: (v) => void seen.push(v), "data-n": n } as React.ComponentProps<typeof Gauge>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-gauge")!;
    // The ticks options reach the element
    expect([el.variant, el.ticks]).toEqual(["ticks", 21]);
    expect(el.querySelectorAll(".ui-gau__mark")).toHaveLength(21);
    key(meter(el), "ArrowRight");
    await settle();
    await act(async () => bump());
    await settle();
    expect(el.value).toBe(21);
    expect(seen).toEqual([21]);
    // A new root element: a controlled gauge
    await act(async () => root.render(React.createElement(Gauge, { label: "Alarm", editable: true, value: 40, onValueChange: (v) => void seen.push(v) })));
    await settle();
    const controlled = host.querySelector("tc-gauge")!;
    key(meter(controlled), "ArrowRight");
    await settle();
    expect(seen).toEqual([21, 41]);
    expect(controlled.value).toBe(40);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="display: grid; gap: 16px; padding: 16px; background: var(--tc-surface-base)">
        <tc-gauge label="Storage used" description="Biobank, all racks" unit="%" .value=${72} .bands=${BANDS} .target=${80} .previous=${68} good="down"></tc-gauge>
        <tc-gauge look="clean" variant="semicircle" size="sm" label="Freezer A" unit="°C" .min=${-90} .max=${-60} .value=${-81} .bands=${[{ to: -75, tone: "success", label: "In range" }, { to: -60, tone: "danger", label: "Too warm" }]}></tc-gauge>
        <tc-gauge editable variant="bar" label="Alarm level" .value=${30} .bands=${BANDS} .previous=${40} good="up"></tc-gauge>
        <tc-gauge look="clean" variant="ticks" label="Run progress" unit="%" .value=${64} .bands=${BANDS} .target=${70}></tc-gauge>
        <tc-gauge editable variant="ticks" size="lg" label="Fan speed" unit="%" .value=${40}></tc-gauge>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }

  /* ---------- From tc-score-ring: variant="segments" ---------- */

  /** Survey records scored on four parts: completeness counts most */
  const PARTS: GaugePart[] = [
    { id: "complete", label: "Completeness", value: 90, weight: 4 },
    { id: "accurate", label: "Accuracy", value: 80, weight: 2 },
    { id: "fresh", label: "Freshness", value: 60, weight: 1 },
    { id: "consistent", label: "Consistency", value: 70, weight: 1 },
  ];
  const METRICS: GaugeMetric[] = [
    { label: "Records checked", value: 48210, change: "+2,140" },
    { label: "Duplicates", value: 386, change: "+41", trend: "bad" },
    { label: "Median age", value: 19, unit: "days" },
  ];
  const BAND_WORDS: GaugeBand[] = [
    { to: 59, tone: "danger", label: "Needs attention" },
    { to: 79, tone: "warning", label: "Fair" },
    { to: 100, tone: "success", label: "Good" },
  ];
  const makeParts = (look: "standard" | "clean" = "standard") =>
    fixture<TcGauge>(html`<tc-gauge look=${look} label="Data quality" variant="segments" caption="out of 100" .parts=${PARTS} .bands=${BAND_WORDS} .metrics=${METRICS}></tc-gauge>`);
  const rows = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-gau__row")];
  const read = (el: Element) => el.querySelector(".ui-gau__read")!.textContent!.replace(/\s+/g, " ").trim();

  test("segments: a segment per part as long as its weight, filled to its value; the reading their weighted average", async () => {
    const el = await makeParts();
    const m = meter(el);
    expect(m.dataset.variant).toBe("segments");
    // (90×4 + 80×2 + 60 + 70) / 8 = 81.25
    expect(el.value).toBe(81.25);
    expect(m.getAttribute("aria-valuetext")).toBe("81.3, Good");
    expect(read(el)).toBe("81.3 Good out of 100");
    const fills = [...el.querySelectorAll<SVGPathElement>(".ui-gau__part-fill")];
    expect(fills.map((f) => f.getAttribute("style"))).toEqual(["stroke-dasharray: 90.00 100", "stroke-dasharray: 80.00 100", "stroke-dasharray: 60.00 100", "stroke-dasharray: 70.00 100"]);
    // Completeness has half the ring, accuracy a quarter
    const len = (i: number) => el.querySelectorAll<SVGPathElement>(".ui-gau__part-track")[i].getTotalLength();
    expect(len(0) / len(1)).toBeCloseTo(2, 1);
    expect(len(2) / len(3)).toBeCloseTo(1, 1);
    // A row per part: its share of the whole and its value; the metrics under them
    expect(rows(el).map((r) => r.textContent!.replace(/\s+/g, " ").trim())).toEqual([
      "Completeness 50% of the whole 90",
      "Accuracy 25% of the whole 80",
      "Freshness 13% of the whole 60",
      "Consistency 13% of the whole 70",
    ]);
    expect([...el.querySelectorAll(".ui-gau__metric-label")].map((d) => d.textContent)).toEqual(["Records checked", "Duplicates", "Median age"]);
    expect(el.querySelector(".ui-gau__metric-change[data-trend='bad']")!.textContent).toBe("+41");
    expect(el.querySelector(".ui-gau__metric-value")!.textContent!.trim()).toMatch(/^48,210/);
  });

  test("segments: pointing at a part or its row isolates it and the middle reads it; the rows are one tab stop", async () => {
    const el = await makeParts();
    rows(el)[2].dispatchEvent(new PointerEvent("pointerenter"));
    await settle();
    expect(read(el)).toBe("60 Freshness");
    const parts = [...el.querySelectorAll(".ui-gau__part")];
    expect(parts.map((g) => g.hasAttribute("data-muted"))).toEqual([true, true, false, true]);
    rows(el)[2].dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    el.querySelector(".ui-gau__parts")!.dispatchEvent(new PointerEvent("pointerleave"));
    await settle();
    expect(read(el)).toBe("81.3 Good out of 100");
    expect(rows(el).map((r) => r.tabIndex)).toEqual([0, -1, -1, -1]);
    rows(el)[0].focus();
    key(rows(el)[0], "End");
    await settle();
    expect(document.activeElement).toBe(rows(el)[3]);
    expect(read(el)).toBe("70 Consistency");
    key(rows(el)[3], "Home");
    await settle();
    expect(document.activeElement).toBe(rows(el)[0]);
  });

  test("segments: Enter or a click selects a part (again clears it); Escape clears it; tc-selected-change, cancelable", async () => {
    const el = await makeParts();
    const seen: GaugePartChange[] = [];
    el.addEventListener("tc-selected-change", (e) => seen.push((e as CustomEvent<GaugePartChange>).detail));
    rows(el)[1].click();
    await settle();
    expect(el.selected).toBe("accurate");
    expect(seen.map((d) => [d.selected, d.item?.label])).toEqual([["accurate", "Accuracy"]]);
    expect(rows(el)[1].getAttribute("aria-pressed")).toBe("true");
    expect(el.querySelector('.ui-gau__card [role="status"]')!.textContent).toBe("Selected Accuracy");
    rows(el)[1].focus();
    key(rows(el)[1], "Escape");
    await settle();
    expect(el.selected).toBeNull();
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-selected-change", stop);
    el.querySelectorAll<SVGGElement>(".ui-gau__part")[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.selected).toBeNull();
    el.removeEventListener("tc-selected-change", stop);
    el.querySelectorAll<SVGGElement>(".ui-gau__part")[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.selected).toBe("complete");
    // A selected part that goes away clears
    el.parts = PARTS.slice(1);
    await settle();
    expect(el.selected).toBeNull();
  });

  test("the default slot: a split bar under the dial, in the card – a coverage ring is a gauge and a segmented bar", async () => {
    const wrap = await fixture<HTMLElement>(html`<div style="width: 360px">
      <tc-gauge label="Gap coverage" unit="%" .value=${61} caption="covered" tone="success">
        <tc-segmented-bar bare variant="thin" heading="Topics by coverage" .sort=${false} color-mode="categorical" .data=${[{ label: "Well covered", value: 5 }, { label: "Thin", value: 2 }]}></tc-segmented-bar>
      </tc-gauge>
    </div>`);
    const el = wrap.querySelector("tc-gauge")!;
    expect(read(el)).toBe("61% covered");
    const bar = el.querySelector("tc-segmented-bar")!;
    expect(bar.parentElement).toBe(el);
    const card = el.querySelector(".ui-gau__card")!.getBoundingClientRect();
    const box = bar.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(card.bottom - 1);
    expect(getComputedStyle(bar).backgroundColor).toBe(getComputedStyle(el.querySelector(".ui-gau__card")!).backgroundColor);
  });

  test("React wrapper: parts and children reach the element; an uncontrolled part survives re-renders; a controlled one waits", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const seen: (string | null)[] = [];
    const props = { label: "Data quality", variant: "segments" as const, parts: PARTS, onSelectedChange: (p: string | null) => void seen.push(p) };
    await act(async () => root.render(React.createElement(Gauge, { ...props, defaultSelected: "fresh" }, React.createElement("p", { className: "note" }, "Scored this week"))));
    await settle();
    const el = host.querySelector("tc-gauge")!;
    expect(el.selected).toBe("fresh");
    expect(el.querySelector(":scope > p.note")!.textContent).toBe("Scored this week");
    rows(el)[0].click();
    await settle();
    await act(async () => root.render(React.createElement(Gauge, { ...props, defaultSelected: "fresh" })));
    expect(el.selected).toBe("complete");
    await act(async () => root.render(React.createElement(Gauge, { ...props, key: "c", selected: "accurate" })));
    await settle();
    const ctl = host.querySelector("tc-gauge")!;
    rows(ctl)[3].click();
    await settle();
    expect(ctl.selected).toBe("accurate");
    expect(seen).toEqual(["complete", "consistent"]);
    await act(async () => root.unmount());
    host.remove();
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe (${theme}): segments, metrics and the default slot in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="display: grid; gap: 16px; padding: 16px; background: var(--tc-surface-base)">
        <tc-gauge label="Data quality" variant="segments" caption="out of 100" selected="fresh" .parts=${PARTS} .bands=${BAND_WORDS} .metrics=${METRICS}></tc-gauge>
        <tc-gauge look="clean" label="Gap coverage" unit="%" .value=${61} caption="covered" tone="success">
          <tc-segmented-bar bare variant="thin" heading="Topics by coverage" .sort=${false} .data=${[{ label: "Well covered", value: 5 }, { label: "Thin", value: 2 }]}></tc-segmented-bar>
        </tc-gauge>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});
