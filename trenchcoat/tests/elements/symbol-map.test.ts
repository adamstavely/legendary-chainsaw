/*
 * <tc-symbol-map> in real browsers: the shell (Clean), symbols sized by value on a square-root scale with a size
 * legend, shapes and colours by category with a header legend, a region's centre for rows without a place, the
 * overlapping pair gathered into a count bubble that a click zooms into, zoom by buttons, keys and Ctrl-wheel, the
 * detail card and tc-point-select, the table and CSV, axe in light and dark, and the React wrapper.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import { SALTMERE, SALTMERE_TOWNS } from "../../src/elements/internal/demo-geo";
import { SymbolMap } from "../../src/elements/react/symbol-map";
import "../../src/elements/symbol-map";
import type { SymbolMapPointSelect, TcSymbolMap } from "../../src/elements/symbol-map";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// The towns, plus a quay right beside Port Saltmere, which overlaps it until zoomed in
const ROWS: Record<string, unknown>[] = [
  ...SALTMERE_TOWNS.map((t) => ({ name: t.name, lat: t.lat, lon: t.lon, value: t.people, category: t.kind })),
  { name: "Saltmere Quay", lat: 45.06, lon: -37.33, value: 6, category: "Port" },
];

const make = (o: { width?: number; still?: boolean; theme?: "light" | "dark"; rows?: Record<string, unknown>[] } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style=${`width: ${o.width ?? 720}px`}><tc-symbol-map look="clean" ?still=${o.still ?? true} heading="Towns" unit="k" .regions=${SALTMERE} .data=${o.rows ?? ROWS}></tc-symbol-map></div>`,
  ).then((w) => drawn(w.querySelector<TcSymbolMap>("tc-symbol-map")!));
const symbols = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-smap__symbol")];
const bubbles = (el: Element) => [...el.querySelectorAll(".ui-smap__cluster")];
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const tipTitle = (el: Element) => el.querySelector(".tc-chart__tip-title")?.textContent;
const btn = (el: Element, label: string) => el.querySelector<HTMLButtonElement>(`.ui-smap__zoom-btn[aria-label="${label}"]`)!;

describe("tc-symbol-map", () => {
  test("Clean: the card, a plot named by the heading and described in words, the zoom buttons", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("smap");
    expect(el.dataset.look).toBe("clean");
    const p = plot(el);
    expect(document.getElementById(p.getAttribute("aria-labelledby")!)!.textContent).toBe("Towns");
    expect(document.getElementById(p.getAttribute("aria-describedby")!)!.textContent).toBe("9 places in 3 categories. Largest: Port Saltmere 182k, Fennick Cross 64k, Brindle 57k.");
    expect(el.querySelectorAll(".ui-smap__land")).toHaveLength(12);
    expect([...el.querySelectorAll(".ui-smap__zoom-btn")].map((b) => [b.getAttribute("aria-label"), (b as HTMLButtonElement).disabled])).toEqual([
      ["Zoom in", false],
      ["Zoom out", true],
      ["Show the whole map", true],
    ]);
  });

  test("sizes by the square root of value; shapes and colours by category, named in the legend; a size legend", async () => {
    const el = await make();
    const ss = symbols(el);
    // Port Saltmere and its quay are one bubble: seven symbols and one bubble of two
    expect(ss).toHaveLength(7);
    expect(bubbles(el)).toHaveLength(1);
    expect(bubbles(el)[0].textContent!.trim()).toBe("2");
    const size = (p: SVGPathElement) => p.getBBox().width;
    const byShape = (s: string) => ss.filter((p) => p.dataset.shape === s);
    expect(byShape("circle").length + byShape("square").length + byShape("diamond").length).toBe(7);
    // Market towns: Fennick Cross (64k) against Harrow (41k), by the square root
    const market = byShape("square").map(size).sort((a, b) => b - a);
    expect(market[0] / market[1]).toBeCloseTo(Math.sqrt(64 / 41), 1);
    expect([...el.querySelectorAll(".tc-chart__legend .tc-chart__key")].map((k) => k.textContent!.trim())).toEqual(["Port", "Market town", "Village"]);
    expect([...el.querySelectorAll(".ui-smap__sizes text")].map((t) => t.textContent)).toEqual(["23k", "91k", "182k"]);
  });

  test("a row with a region and no lat and lon sits at that region's centre", async () => {
    const el = await make({ rows: [{ name: "Fennick depot", region: "fennick", value: 10 }, { name: "Nowhere", region: "atlantis", value: 5 }] });
    expect(symbols(el)).toHaveLength(1);
    expect(document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent).toContain("1 row without a place left out.");
  });

  test("the bubble: its tooltip lists the places; a click zooms in until they part", async () => {
    const el = await make();
    bubbles(el)[0].dispatchEvent(new PointerEvent("pointerenter"));
    await settle();
    expect(tipTitle(el)).toBe("2 places");
    bubbles(el)[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.mapView.k).toBeGreaterThan(1);
    expect(btn(el, "Zoom out").disabled).toBe(false);
    for (let n = 0; n < 6 && bubbles(el).length; n++) {
      btn(el, "Zoom in").click();
      await settle();
    }
    expect(bubbles(el)).toHaveLength(0);
    btn(el, "Show the whole map").click();
    await settle();
    expect(el.mapView).toEqual({ k: 1, x: 0, y: 0 });
  });

  test("keys: + and − zoom, 0 resets, Shift with the arrows pans; Ctrl with the wheel zooms, the wheel alone doesn't", async () => {
    const el = await make();
    const p = plot(el);
    key(p, "+");
    await settle();
    const k1 = el.mapView.k;
    expect(k1).toBeCloseTo(1.6);
    const x0 = el.mapView.x;
    p.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true }));
    await settle();
    expect(el.mapView.x).toBeLessThan(x0);
    key(p, "-");
    await settle();
    expect(el.mapView.k).toBe(1);
    key(p, "+");
    key(p, "0");
    await settle();
    expect(el.mapView.k).toBe(1);
    const svgEl = el.querySelector(".tc-chart__svg")!;
    const r = svgEl.getBoundingClientRect();
    const at = { clientX: r.left + r.width / 2, clientY: r.top + 100, bubbles: true, cancelable: true };
    svgEl.dispatchEvent(new WheelEvent("wheel", { ...at, deltaY: -200 }));
    await settle();
    expect(el.mapView.k).toBe(1);
    svgEl.dispatchEvent(new WheelEvent("wheel", { ...at, deltaY: -200, ctrlKey: true, metaKey: true }));
    await settle();
    expect(el.mapView.k).toBeGreaterThan(1);
  });

  test("the arrows move through the symbols, read with category and value; a clustered one says Enter zooms in", async () => {
    const el = await make();
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Port Saltmere (Port): 182k, in a group of 2 – Enter zooms in, 1 of 9");
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Fennick Cross (Market town): 64k, 2 of 9");
    expect(tipTitle(el)).toBe("Fennick Cross");
    expect([...el.querySelectorAll(".tc-chart__tip-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim())).toEqual(["Market town 64k", "Location 45.08° N, 38.15° W"]);
    expect(el.querySelector(".tc-chart__focus")).not.toBeNull();
  });

  test("selecting opens the detail card and fires tc-point-select; its close button clears it; prevented keeps it", async () => {
    const el = await make();
    const seen: SymbolMapPointSelect[] = [];
    el.addEventListener("tc-point-select", (e) => seen.push((e as CustomEvent<SymbolMapPointSelect>).detail));
    const p = plot(el);
    key(p, "ArrowRight");
    key(p, "ArrowRight");
    key(p, "Enter");
    await settle();
    expect(el.selected).toBe("Fennick Cross");
    expect(seen.at(-1)!.selected).toBe("Fennick Cross");
    expect((seen.at(-1)!.point as Record<string, unknown>).category).toBe("Market town");
    const card = el.querySelector(".ui-smap__card")!;
    expect(card.getAttribute("aria-label")).toBe("Fennick Cross");
    expect([...card.querySelectorAll("dl > div")].map((d) => `${d.querySelector("dt")!.textContent} ${d.querySelector("dd")!.textContent}`)).toEqual(["Value 64k", "Category Market town", "Location 45.08° N, 38.15° W"]);
    expect(el.querySelector(".ui-smap__selected")).not.toBeNull();
    el.addEventListener("tc-point-select", (e) => e.preventDefault(), { once: true });
    card.querySelector<HTMLButtonElement>(".ui-smap__card-close")!.click();
    await settle();
    expect(el.selected).toBe("Fennick Cross");
    el.querySelector<HTMLButtonElement>(".ui-smap__card-close")!.click();
    await settle();
    expect(el.selected).toBeNull();
    expect(el.querySelector(".ui-smap__card")).toBeNull();
  });

  test("the table: name, category, value; the CSV: name, latitude, longitude, value, category", async () => {
    const el = await make();
    let csv = "";
    el.addEventListener("tc-export", (e) => {
      csv = (e as CustomEvent).detail.content;
      e.preventDefault();
    });
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect([...el.querySelectorAll(".tc-chart__table thead th")].map((t) => t.textContent)).toEqual(["Name", "Category", "Value"]);
    await chartMenu(el, '[data-format="csv"]');
    expect(csv.split(/\r?\n/).slice(0, 2)).toEqual(["Name,Latitude,Longitude,Value,Category", "Port Saltmere,45.05,-37.35,182,Port"]);
  });

  test("the entrance grows the symbols", async () => {
    const el = await make({ still: false });
    await expect.poll(() => symbols(el).length, { timeout: 4000 }).toBe(7);
    await expect.poll(() => Math.max(...symbols(el).map((s) => s.getBBox().width)), { timeout: 4000 }).toBeGreaterThan(20);
  });

  test("empty data: the empty message; the selection goes with its row", async () => {
    const el = await make();
    el.selected = "Harrow";
    await settle();
    expect(el.querySelector(".ui-smap__card")).not.toBeNull();
    el.data = ROWS.filter((r) => r.name !== "Harrow");
    await settle();
    expect(el.querySelector(".ui-smap__card")).toBeNull();
    el.data = [];
    await settle();
    expect(el.querySelector(".tc-chart__empty")!.textContent).toBe("No data to show.");
  });

  test("narrow: the card moves under the map", async () => {
    const el = await make({ width: 360 });
    el.selected = "Harrow";
    await settle();
    const card = el.querySelector<HTMLElement>(".ui-smap__card")!;
    expect(card.getBoundingClientRect().top - plot(el).getBoundingClientRect().top).toBeGreaterThan(40);
  });

  test("axe: Clean, light and dark, with a symbol active and one selected", async () => {
    for (const theme of ["light", "dark"] as const) {
      const el = await make({ theme });
      el.selected = "Harrow";
      key(plot(el), "ArrowRight");
      const wrap = el.parentElement!;
      await finish(wrap);
      const r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${theme} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      wrap.remove();
    }
  });

  test("React wrapper: props reach the element; selected is controllable; onPointSelect", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "720px";
    const root = createRoot(host);
    const picks: (string | null)[] = [];
    const render = (selected?: string | null) =>
      act(async () => root.render(React.createElement(SymbolMap, { title: "Towns", regions: SALTMERE, data: ROWS, still: true, maxRadius: 16, selected, onPointSelect: (s) => picks.push(s) })));
    await render("Harrow");
    const el = await drawn(host.querySelector<TcSymbolMap>("tc-symbol-map")!);
    expect(el.heading).toBe("Towns");
    expect(el.maxRadius).toBe(16);
    expect(el.querySelector(".ui-smap__card-title")!.textContent).toBe("Harrow");
    el.querySelector<HTMLButtonElement>(".ui-smap__card-close")!.click();
    await settle();
    expect(picks).toEqual([null]);
    expect(el.selected).toBe("Harrow");
    // Uncontrolled: the element keeps its own pick
    await render(undefined);
    expect(el.selected).toBeNull();
    key(plot(el), "ArrowRight");
    key(plot(el), "ArrowRight");
    key(plot(el), "Enter");
    await settle();
    expect(el.selected).toBe("Fennick Cross");
    expect(picks.at(-1)).toBe("Fennick Cross");
    await act(async () => root.unmount());
    host.remove();
  });
});
