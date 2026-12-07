/*
 * <tc-flow-map> in real browsers: the shell (Clean), arrows as wide as their value with heads, flows both ways bowed
 * apart, a place's flows kept and listed when it's pointed at or focused, each place a tab stop whose arrows step
 * through its flows, the plot's own keyboard, the width legend, the table, axe in light and dark, and the React
 * wrapper.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/flow-map";
import type { TcFlowMap } from "../../src/elements/flow-map";
import { SALTMERE, SALTMERE_TOWNS } from "../../src/elements/internal/demo-geo";
import { FlowMap } from "../../src/elements/react/flow-map";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const FLOWS = [
  { source: "harrow", target: "port-saltmere", value: 420 },
  { source: "port-saltmere", target: "harrow", value: 150 },
  { source: "fennick-cross", target: "port-saltmere", value: 610 },
  { source: "kestrel", target: "port-saltmere", value: 180 },
  { source: "Brindle", target: "Port Saltmere", value: 260 },
  { source: "ivelford", target: "harrow", value: 90 },
  { source: "dunmarsh-end", target: "fennick-cross", value: 40 },
  { source: "northmoor-gate", target: "harrow", value: 30 },
  { source: "atlantis", target: "harrow", value: 5 },
];

const make = (o: { still?: boolean; theme?: "light" | "dark" } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style="width: 720px"><tc-flow-map ?still=${o.still ?? true} heading="Commuters" .regions=${SALTMERE} .places=${SALTMERE_TOWNS} .data=${FLOWS}></tc-flow-map></div>`,
  ).then((w) => drawn(w.querySelector<TcFlowMap>("tc-flow-map")!));
const shafts = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-flm__shaft")];
const placeBtn = (el: Element, id: string) => el.querySelector<HTMLButtonElement>(`.ui-flm__place[data-place="${id}"]`)!;
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const rows = (el: Element) => [...el.querySelectorAll(".tc-chart__tip-row")].map((r) => [...r.children].map((c) => c.textContent!.trim()).join(" ").trim());

describe("tc-flow-map", () => {
  test("Clean: the card, a plot described in words, each place a tab stop after the plot", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("flm");
    expect(el.dataset.tc).toBe("");
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toBe(
      "8 flows between 8 places. Largest: Fennick Cross to Port Saltmere 610, Harrow to Port Saltmere 420, Brindle to Port Saltmere 260. 1 row without both places left out.",
    );
    const stops = [...el.querySelectorAll<HTMLElement>("button, [tabindex]")];
    expect(stops.map((b) => b.getAttribute("aria-label") ?? b.className).slice(0, 3)).toEqual(["Chart options", "tc-chart__plot", "Harrow: 1 flow out, 420; 3 flows in, 270"]);
    expect(stops.filter((b) => b.classList.contains("ui-flm__place"))).toHaveLength(8);
  });

  test("an arrow per flow, as wide as its value, with a head; flows both ways bow apart; a width legend", async () => {
    const el = await make();
    const ss = shafts(el);
    expect(ss).toHaveLength(8);
    expect(el.querySelectorAll(".ui-flm__head")).toHaveLength(8);
    const w = ss.map((s) => parseFloat(s.style.strokeWidth));
    // Fennick Cross → Port Saltmere is the widest; Harrow → Port Saltmere by its share
    expect(w[2]).toBe(14);
    expect(w[0]).toBeCloseTo(1.5 + 12.5 * (420 / 610), 0);
    const there = ss[0].getBBox();
    const back = ss[1].getBBox();
    expect(Math.abs(there.y + there.height / 2 - (back.y + back.height / 2))).toBeGreaterThan(8);
    expect([...el.querySelectorAll(".ui-flm__widths text")].map((t) => t.textContent)).toEqual(["150", "310", "610"]);
  });

  test("pointing at a place keeps only its flows and lists them with totals", async () => {
    const el = await make();
    placeBtn(el, "harrow").dispatchEvent(new PointerEvent("pointerenter"));
    await settle();
    expect(shafts(el)).toHaveLength(4);
    expect(el.querySelector(".ui-flm__list .tc-chart__tip-title")!.textContent).toBe("Harrow");
    expect(rows(el)).toEqual(["Out 420", "→ Port Saltmere 420", "In 270", "← Port Saltmere 150", "← Ivelford 90", "← Northmoor Gate 30"]);
    placeBtn(el, "harrow").dispatchEvent(new PointerEvent("pointerleave"));
    await settle();
    expect(shafts(el)).toHaveLength(8);
  });

  test("Tab to a place, then the arrows step through its flows; Enter picks one; Escape goes back to the place", async () => {
    const el = await make();
    const clicks: string[] = [];
    el.addEventListener("tc-mark-click", (e) => clicks.push((e as CustomEvent).detail.event.key));
    const b = placeBtn(el, "harrow");
    b.focus();
    await settle();
    expect(shafts(el)).toHaveLength(4);
    key(b, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Harrow to Port Saltmere: 420, 1 of 4 for Harrow");
    expect(el.querySelector(".ui-flm__flow[data-active]")).not.toBeNull();
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("Harrow → Port Saltmere");
    key(b, "ArrowLeft");
    key(b, "ArrowLeft");
    await settle();
    expect(status(el)).toBe("Ivelford to Harrow: 90, 3 of 4 for Harrow");
    key(b, "Enter");
    expect(clicks).toEqual(["ivelford>harrow"]);
    key(b, "Escape");
    await settle();
    expect(el.active).toBeNull();
    expect(el.querySelector(".ui-flm__list")).not.toBeNull();
    b.blur();
    await settle();
    expect(shafts(el)).toHaveLength(8);
  });

  test("the plot's own arrows move through every flow", async () => {
    const el = await make();
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Harrow to Port Saltmere: 420, 1 of 8");
    key(p, "End");
    await settle();
    expect(status(el)).toBe("Northmoor Gate to Harrow: 30, 8 of 8");
    expect(el.querySelectorAll(".ui-flm__flow[data-rest]")).toHaveLength(7);
  });

  test("the table: source, target, value and its share of the source's flows out", async () => {
    const el = await make();
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect([...el.querySelectorAll(".tc-chart__table thead th")].map((t) => t.textContent)).toEqual(["Source", "Target", "Value", "Share of source"]);
    expect([...[...el.querySelectorAll(".tc-chart__table tbody tr")][0].children].map((c) => c.textContent!.trim()).slice(0, 3).join(" ")).toBe("Harrow Port Saltmere 420");
    expect([...[...el.querySelectorAll(".tc-chart__table tbody tr")][0].children].at(-1)!.textContent!.trim()).toMatch(/^\d+%$/);
  });

  test("the entrance draws the arrows out, the heads last", async () => {
    const el = await make({ still: false });
    await expect.poll(() => el.querySelectorAll(".ui-flm__head").length, { timeout: 5000 }).toBe(8);
  });

  test("empty data: the empty message", async () => {
    const el = await make();
    el.data = [];
    await settle();
    expect(el.querySelector(".tc-chart__empty")!.textContent).toBe("No data to show.");
  });

  test("axe: Clean, light and dark, with a place focused and a flow active", async () => {
    for (const theme of ["light", "dark"] as const) {
      const el = await make({ theme });
      const b = placeBtn(el, "port-saltmere");
      b.focus();
      key(b, "ArrowRight");
      const wrap = el.parentElement!;
      await finish(wrap);
      const r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${theme} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      wrap.remove();
    }
  });

  test("React wrapper: props reach the element; view is controllable; mark events", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "720px";
    const root = createRoot(host);
    const clicks: string[] = [];
    await act(async () => root.render(React.createElement(FlowMap, { title: "Commuters", places: SALTMERE_TOWNS, data: FLOWS, still: true, maxWidth: 10, view: "table" })));
    await settle();
    const el = host.querySelector<TcFlowMap>("tc-flow-map")!;
    expect(el.heading).toBe("Commuters");
    expect(el.maxWidth).toBe(10);
    expect(el.view).toBe("table");
    await act(async () => root.render(React.createElement(FlowMap, { title: "Commuters", places: SALTMERE_TOWNS, data: FLOWS, still: true, onMarkClick: (e) => clicks.push(e.key) })));
    await drawn(el);
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    expect(clicks).toEqual(["harrow>port-saltmere"]);
    await act(async () => root.unmount());
    host.remove();
  });
});
