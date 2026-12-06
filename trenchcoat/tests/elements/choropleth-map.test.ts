/*
 * <tc-choropleth-map> in real browsers: the shell (Clean), regions shaded by step with a stepped legend and hatched
 * no-data regions, quantile and explicit thresholds and a diverging scale, the ranked list, the arrows moving between
 * neighbours, selection (controllable, cancelable), the table and CSV, axe in light and dark, and the React wrapper.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/choropleth-map";
import type { ChoroplethRegionSelect, TcChoroplethMap } from "../../src/elements/choropleth-map";
import { SALTMERE } from "../../src/elements/internal/demo-geo";
import { ChoroplethMap } from "../../src/elements/react/choropleth-map";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// Every district but Eastwick, which has no value
const VALUES: Record<string, number> = {
  northmoor: 42, larkspur: 55, copperfold: 61, "kestrel-point": 78,
  "ivel-downs": 38, harrowmere: 66, fennick: 71, gullhaven: 92,
  "marrow-fen": 24, dunmarsh: 31, "brindle-bay": 84,
};
const ROWS = Object.entries(VALUES).map(([region, value]) => ({ region, value }));

const make = (o: { width?: number; still?: boolean; theme?: "light" | "dark" } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style=${`width: ${o.width ?? 720}px`}><tc-choropleth-map look="clean" ?still=${o.still ?? true} heading="Broadband by district" unit="%" .regions=${SALTMERE} .data=${ROWS}></tc-choropleth-map></div>`,
  ).then((w) => drawn(w.querySelector<TcChoroplethMap>("tc-choropleth-map")!));
const regions = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-cho__region")];
const legend = (el: Element) => [...el.querySelectorAll(".ui-cho__key")].map((k) => k.textContent!.trim());
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const tipTitle = (el: Element) => el.querySelector(".tc-chart__tip-title")?.textContent;

describe("tc-choropleth-map", () => {
  test("Clean: the card, a plot named by the heading and described in words, one tab stop", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("cho");
    expect(el.dataset.look).toBe("clean");
    const p = plot(el);
    expect(p.getAttribute("role")).toBe("group");
    expect(document.getElementById(p.getAttribute("aria-labelledby")!)!.textContent).toBe("Broadband by district");
    expect(document.getElementById(p.getAttribute("aria-describedby")!)!.textContent).toBe(
      "12 regions, 11 with data, in 5 steps. Highest: Gullhaven 92%, Brindle Bay 84%, Kestrel Point 78%. Lowest: Marrow Fen 24%, Dunmarsh 31%, Ivel Downs 38%.",
    );
    expect([...el.querySelectorAll("button, [tabindex]")].map((b) => (b.tagName === "BUTTON" ? b.getAttribute("aria-label") : b.className))).toEqual(["Chart options", "tc-chart__plot"]);
  });

  test("regions shaded in five equal steps; the legend says each range, and No data for the hatched region", async () => {
    const el = await make();
    const rs = regions(el);
    expect(rs).toHaveLength(12);
    expect(legend(el)).toEqual(["24%–37.6%", "37.6%–51.2%", "51.2%–64.8%", "64.8%–78.4%", "78.4%–92%", "No data"]);
    // Eastwick is hatched; the lowest and the highest take the palest and deepest shade
    const eastwick = rs[10];
    expect(eastwick.hasAttribute("data-none")).toBe(true);
    expect(eastwick.style.fill).toMatch(/^url\(/);
    expect(rs[8].style.fill).toContain("18%");
    expect(rs[7].style.fill).toContain("100%");
  });

  test("quantile, explicit thresholds and a diverging scale", async () => {
    const el = await make();
    el.method = "quantile";
    el.steps = 4;
    await settle();
    expect(legend(el)).toHaveLength(5);
    el.thresholds = [40, 60, 80];
    await settle();
    expect(legend(el)).toEqual(["< 40%", "40%–60%", "60%–80%", "≥ 80%", "No data"]);
    el.thresholds = null;
    el.method = "quantize";
    el.scale = "diverging";
    el.midpoint = 50;
    await settle();
    const fills = regions(el).map((r) => r.style.fill);
    // Below the midpoint in the low ink, above it in the high one
    expect(fills[8]).toContain("--tc-cho-low");
    expect(fills[7]).toContain("--tc-cho-high");
  });

  test("the ranked list names the highest and lowest; pointing at a row shows its region", async () => {
    const el = await make();
    const rows = [...el.querySelectorAll(".ui-cho__row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
    expect(rows).toEqual(["1 Gullhaven 92%", "2 Brindle Bay 84%", "3 Kestrel Point 78%", "11 Marrow Fen 24%", "10 Dunmarsh 31%", "9 Ivel Downs 38%"]);
    el.querySelectorAll(".ui-cho__row")[1].dispatchEvent(new PointerEvent("pointerenter"));
    await settle();
    expect(tipTitle(el)).toBe("Brindle Bay");
    expect([...el.querySelectorAll(".tc-chart__tip-row")].map((r) => r.textContent!.replace(/\s+/g, " ").trim())).toEqual(["Value 84%", "Step 78.4%–92% (5 of 5)", "Rank 2nd of 11"]);
    el.ranked = 0;
    await settle();
    expect(el.querySelector(".ui-cho__row")).toBeNull();
  });

  test("narrow, the ranked list goes under the map", async () => {
    const el = await make({ width: 420 });
    const map = el.querySelector<SVGGElement>(".ui-cho__region")!.getBBox();
    const row = el.querySelector<SVGGElement>(".ui-cho__row")!.getBBox();
    expect(row.y).toBeGreaterThan(map.y);
    expect(el.querySelectorAll(".ui-cho__row")).toHaveLength(6);
  });

  test("the arrows move to the neighbour that way; Home and End; Escape lets go", async () => {
    const el = await make();
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Northmoor: 42% (37.6%–51.2%), 1 of 12");
    key(p, "ArrowRight");
    await settle();
    expect(tipTitle(el)).toBe("Larkspur");
    key(p, "ArrowDown");
    await settle();
    expect(tipTitle(el)).toBe("Harrowmere");
    key(p, "ArrowRight");
    key(p, "ArrowRight");
    await settle();
    expect(tipTitle(el)).toBe("Gullhaven");
    expect(el.querySelector(".tc-chart__focus")).not.toBeNull();
    // Nothing further east: it stays
    key(p, "ArrowRight");
    await settle();
    expect(tipTitle(el)).toBe("Gullhaven");
    key(p, "End");
    await settle();
    expect(status(el)).toBe("Brindle Bay: 84% (78.4%–92%), 12 of 12");
    key(p, "Escape");
    await settle();
    expect(el.querySelector(".tc-chart__tip")).toBeNull();
  });

  test("a click, Enter or Space selects a region (tc-region-select); again clears; a prevented event keeps it", async () => {
    const el = await make();
    const seen: ChoroplethRegionSelect[] = [];
    el.addEventListener("tc-region-select", (e) => seen.push((e as CustomEvent<ChoroplethRegionSelect>).detail));
    regions(el)[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.selected).toBe("larkspur");
    expect(seen.at(-1)).toEqual({ selected: "larkspur", region: "Larkspur", value: 55 });
    expect(el.querySelector(".ui-cho__selected")).not.toBeNull();
    const p = plot(el);
    key(p, "ArrowRight");
    key(p, "ArrowRight");
    key(p, "Enter");
    await settle();
    expect(el.selected).toBeNull();
    expect(seen.at(-1)).toEqual({ selected: null, region: null, value: null });
    el.addEventListener("tc-region-select", (e) => e.preventDefault(), { once: true });
    key(p, " ");
    await settle();
    expect(el.selected).toBeNull();
  });

  test("the table: region, step and value; the CSV: region, value, step", async () => {
    const el = await make();
    let csv = "";
    el.addEventListener("tc-export", (e) => {
      csv = (e as CustomEvent).detail.content;
      e.preventDefault();
    });
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    const head = [...el.querySelectorAll(".tc-chart__table thead th")].map((t) => t.textContent);
    expect(head).toEqual(["Region", "Step", "Value"]);
    const eastwick = [...el.querySelectorAll(".tc-chart__table tbody tr")][10];
    expect(eastwick.textContent!.replace(/\s+/g, " ").trim()).toBe("Eastwick No data No data");
    await chartMenu(el, '[data-format="csv"]');
    expect(csv.split(/\r?\n/).slice(0, 2)).toEqual(["Region,Value,Step", "Northmoor,42,37.6%–51.2%"]);
  });

  test("the entrance fades the regions in", async () => {
    const el = await make({ still: false });
    await expect.poll(() => regions(el).every((r) => !r.hasAttribute("opacity")), { timeout: 4000 }).toBe(true);
  });

  test("no regions: the empty message and no tab stop; a region with no row is hatched", async () => {
    const el = await make();
    el.data = [];
    await settle();
    expect(regions(el).every((r) => r.hasAttribute("data-none"))).toBe(true);
    expect(legend(el)).toContain("No data");
    el.regions = null;
    await settle();
    expect(el.querySelector(".tc-chart__empty")!.textContent).toBe("No data to show.");
    expect(plot(el).hasAttribute("tabindex")).toBe(false);
  });

  test("axe: Clean, light and dark, with a region active and one selected", async () => {
    for (const theme of ["light", "dark"] as const) {
      const el = await make({ theme });
      el.selected = "fennick";
      key(plot(el), "ArrowRight");
      const wrap = el.parentElement!;
      await finish(wrap);
      const r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${theme} ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      wrap.remove();
    }
  });

  test("React wrapper: props reach the element; selected is controllable; onRegionSelect", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "720px";
    const root = createRoot(host);
    const picks: (string | null)[] = [];
    const render = (selected?: string | null) =>
      act(async () => root.render(React.createElement(ChoroplethMap, { title: "Broadband", regions: SALTMERE, data: ROWS, still: true, ranked: 2, selected, onRegionSelect: (s) => picks.push(s) })));
    await render("fennick");
    const el = await drawn(host.querySelector<TcChoroplethMap>("tc-choropleth-map")!);
    expect(el.heading).toBe("Broadband");
    expect(el.ranked).toBe(2);
    expect(el.selected).toBe("fennick");
    regions(el)[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    // Controlled: the click is reported, the selection stays until the parent changes it
    expect(picks).toEqual(["northmoor"]);
    expect(el.selected).toBe("fennick");
    await render(undefined);
    regions(el)[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.selected).toBe("northmoor");
    await act(async () => root.unmount());
    host.remove();
  });
});
