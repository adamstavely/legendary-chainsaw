/*
 * <tc-tile-grid-map> in real browsers (Clean): the built-in US layout and a custom hex one, the stepped scale and its
 * legend, hatched regions with no data, arrow keys that move by direction, selection and tc-region-select, the table
 * view, the React wrapper and axe in light and dark.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import { TileGridMap } from "../../src/elements/react/tile-grid-map";
import "../../src/elements/tile-grid-map";
import type { TcTileGridMap, TileGridMapSelect } from "../../src/elements/tile-grid-map";
import { chartMenu, drawn, key, plot } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// Partner labs; Texas matched by its full name, the other 46 regions have no data
const DATA = [
  { region: "CA", value: 40 },
  { region: "OR", value: 10 },
  { region: "WA", value: 20 },
  { region: "NV", value: 5 },
  { region: "Texas", value: 30 },
];
const PROVINCE = [
  { id: "NH", label: "Northhaven", row: 0, col: 1 },
  { id: "AS", label: "Ashmoor", row: 1, col: 0 },
  { id: "CR", label: "Crestfall", row: 1, col: 1 },
];

const make = (o: { data?: unknown[]; theme?: string; still?: boolean } = {}) =>
  fixture<HTMLElement>(
    html`<div data-tc-theme=${o.theme ?? "light"} style="width: 640px; padding: 8px; background: var(--tc-surface-base)"><tc-tile-grid-map look="clean" ?still=${o.still ?? true} heading="Partner labs" .data=${o.data ?? DATA}></tc-tile-grid-map></div>`,
  ).then((w) => drawn(w.querySelector<TcTileGridMap>("tc-tile-grid-map")!));
const tiles = (el: Element) => [...el.querySelectorAll<SVGPathElement>(".ui-tgm__tile")];
const tile = (el: Element, id: string) => tiles(el).find((t) => t.parentElement!.querySelector(".ui-tgm__code")?.textContent === id)!;
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent!.trim();
const desc = (el: Element) => document.getElementById(plot(el).getAttribute("aria-describedby")!)!.textContent!;

describe("tc-tile-grid-map", () => {
  test("clean: the US layout's 51 tiles with their codes, the data matched by id or name, the rest hatched", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("tgm");
    expect(el.dataset.look).toBe("clean");
    expect(tiles(el)).toHaveLength(51);
    expect(el.querySelectorAll(".ui-tgm__code")).toHaveLength(51);
    expect(tiles(el).filter((t) => t.hasAttribute("data-none"))).toHaveLength(46);
    expect(tile(el, "TX").hasAttribute("data-none")).toBe(false);
    expect(tile(el, "AK").style.fill).toMatch(/^url\(/);
    expect(desc(el)).toBe("51 regions. Highest California 40, lowest Nevada 5; 46 with no data.");
    // One tab stop: the plot, and the menu button
    expect([...el.querySelectorAll("button, [tabindex]")].map((b) => (b.tagName === "BUTTON" ? b.getAttribute("aria-label") : b.className))).toEqual(["Chart options", "tc-chart__plot"]);
  });

  test("the stepped scale: the lowest and highest steps, and a legend with a swatch per step and No data", async () => {
    const el = await make();
    expect(tile(el, "CA").style.getPropertyValue("--m")).toBe("94.0%");
    expect(tile(el, "NV").style.getPropertyValue("--m")).toBe("14.0%");
    const legend = el.querySelector(".ui-tgm__legend")!;
    expect(legend.querySelectorAll(".ui-tgm__swatch:not([data-none])")).toHaveLength(5);
    expect(legend.textContent!.replace(/\s+/g, " ").trim()).toBe("5 40 No data");
    el.steps = 3;
    await settle();
    expect(el.querySelectorAll(".ui-tgm__legend .ui-tgm__swatch:not([data-none])")).toHaveLength(3);
    // Values show on tiles large enough for them
    expect(tile(el, "CA").parentElement!.querySelector(".ui-tgm__value")!.textContent).toBe("40");
  });

  test("arrow keys move to the tile in that direction, and stay when there's none", async () => {
    const el = await make();
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toBe("Alaska: No data, 1 of 51");
    for (const k of ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown", "ArrowLeft"]) key(p, k);
    await settle();
    expect(status(el)).toMatch(/^California: 40, \d+ of 51$/);
    expect(el.querySelector(".tc-chart__tip-title")!.textContent).toBe("California");
    key(p, "ArrowLeft");
    await settle();
    expect(status(el)).toMatch(/^California/);
    key(p, "End");
    await settle();
    expect(status(el)).toBe("Florida: No data, 51 of 51");
    key(p, "Escape");
    await settle();
    expect(el.querySelector(".tc-chart__tip")).toBeNull();
  });

  test("Enter selects a tile and fires tc-region-select; again clears it; a prevented event keeps it", async () => {
    const el = await make();
    const got: TileGridMapSelect[] = [];
    el.addEventListener("tc-region-select", (e) => got.push((e as CustomEvent<TileGridMapSelect>).detail));
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    for (const k of ["ArrowDown", "ArrowDown"]) key(p, k);
    key(p, "Enter");
    await settle();
    expect(got.at(-1)).toEqual({ selected: "OR", label: "Oregon", value: 10 });
    expect(el.selected).toBe("OR");
    expect(tile(el, "OR").hasAttribute("data-selected")).toBe(true);
    expect(status(el)).toBe("Oregon, selected");
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-region-select", stop);
    key(p, "Enter");
    await settle();
    expect(el.selected).toBe("OR");
    el.removeEventListener("tc-region-select", stop);
    key(p, "Enter");
    await settle();
    expect(got.at(-1)!.selected).toBeNull();
    expect(el.selected).toBeNull();
    // A click selects too, and `selected` set from outside draws
    tile(el, "CA").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(el.selected).toBe("CA");
    el.selected = "TX";
    await settle();
    expect(tile(el, "TX").hasAttribute("data-selected")).toBe(true);
  });

  test("the table view: a region and a value column, No data written out", async () => {
    const el = await make();
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    expect([...el.querySelectorAll(".tc-chart__scroll thead th")].map((t) => t.textContent)).toEqual(["Region", "Value"]);
    const rows = [...el.querySelectorAll(".tc-chart__scroll tbody tr")].map((r) => r.textContent!.replace(/\s+/g, " ").trim());
    expect(rows).toHaveLength(51);
    expect(rows).toContain("California 40");
    expect(rows[0]).toBe("Alaska No data");
    expect(el.toCsv().split(/\r?\n/)[0]).toBe("Region,Value");
  });

  test("a custom layout as hexes, matched by id", async () => {
    const el = await make({ data: [{ region: "CR", value: 12 }, { region: "nh", value: 4 }] });
    el.layout = PROVINCE;
    el.shape = "hex";
    await settle();
    expect(tiles(el)).toHaveLength(3);
    // A hex: six corners
    expect(tile(el, "CR").getAttribute("d")!.split("L")).toHaveLength(6);
    expect(tile(el, "AS").hasAttribute("data-none")).toBe(true);
    expect(desc(el)).toBe("3 regions. Highest Crestfall 12, lowest Northhaven 4; 1 with no data.");
    const p = plot(el);
    p.focus();
    key(p, "ArrowRight");
    key(p, "ArrowDown");
    await settle();
    expect(status(el)).toMatch(/^Ashmoor: No data/);
    key(p, "ArrowRight");
    await settle();
    expect(status(el)).toMatch(/^Crestfall: 12/);
  });

  test("the entrance fills the tiles in from the track", async () => {
    const el = await make({ still: false });
    await expect.poll(() => parseFloat(tile(el, "CA").style.getPropertyValue("--m")), { timeout: 4000 }).toBeGreaterThan(90);
  });

  test("React wrapper: title, a controlled selection, onSelectedChange with the region's detail", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "640px";
    const root = createRoot(host);
    const seen: (string | null)[] = [];
    const render = (selected: string | null) =>
      act(async () => root.render(React.createElement(TileGridMap, { title: "Labs", data: DATA, still: true, selected, onSelectedChange: (s: string | null, d: TileGridMapSelect) => seen.push(s, d.label) } as never)));
    await render("WA");
    const el = await drawn(host.querySelector<TcTileGridMap>("tc-tile-grid-map")!);
    expect(el.heading).toBe("Labs");
    expect(el.selected).toBe("WA");
    tile(el, "CA").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(seen).toEqual(["CA", "California"]);
    // Controlled: the parent didn't move it
    expect(el.selected).toBe("WA");
    await act(async () => root.unmount());
    host.remove();
  });

  for (const theme of ["light", "dark"])
    test(`axe: clean, ${theme}, with a tile active and one selected`, async () => {
      const el = await make({ theme });
      el.selected = "CA";
      key(plot(el), "ArrowRight");
      const wrap = el.parentElement!;
      await finish(wrap);
      const r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
    });
});
