/*
 * The chart base's Download as PNG (⋮ menu, toPng(), pngScale, its pending and failed states) and the header's period
 * switcher (periodOptions, currentPeriod, tc-period-change), on a bar chart in Clean, light and dark.
 */
import axe from "axe-core";
import { html } from "lit";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/bar-chart";
import type { TcBarChart } from "../../src/elements/bar-chart";
import { BarChart } from "../../src/elements/react/bar-chart";
import type { ChartExport, ChartPeriodChange } from "../../src/elements/internal/chart/element";
import { ChartPngError, svgToPng, withFontFallback } from "../../src/elements/internal/chart/png-export";
import { chartMenu, drawn, key } from "./chart-kit";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const LABS = [
  { x: "Genomics", y: 182 },
  { x: "Imaging", y: 96 },
  { x: "Proteomics", y: 24 },
];
const PERIODS = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
];
const bar = (opts: { periods?: typeof PERIODS; data?: typeof LABS; scheme?: "light" | "dark" } = {}) =>
  fixture<HTMLElement>(
    html`<div style=${`width: 600px; color-scheme: ${opts.scheme ?? "light"}`}><tc-bar-chart look="clean" heading="Samples processed" .data=${opts.data ?? LABS} .periodOptions=${opts.periods ?? []} still></tc-bar-chart></div>`,
  )
    .then((w) => w.querySelector<TcBarChart>("tc-bar-chart")!)
    .then(drawn);

const pngItem = (el: Element) => el.querySelector<HTMLElement>('.tc-chart__menu [data-format="png"]')!;
const openMenu = async (el: Element) => {
  const more = el.querySelector<HTMLButtonElement>(".tc-chart__more")!;
  more.scrollIntoView({ block: "nearest", inline: "nearest" });
  more.click();
  await settle();
};
/** The PNG's pixels: its size, and the colour at a point */
async function pixels(blob: Blob) {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0);
  return { width: bmp.width, height: bmp.height, at: (x: number, y: number) => [...ctx.getImageData(x, y, 1, 1).data] };
}
const svgSize = (svg: string) => {
  const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  return { width: Number(root.getAttribute("width")), height: Number(root.getAttribute("height")) };
};
const rgb = (css: string) => css.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);

describe("Download as PNG", () => {
  test("the ⋮ menu has it after SVG; it fires a cancelable tc-export with a PNG Blob at 2×, and the menu closes back to ⋮", async () => {
    const el = await bar();
    await openMenu(el);
    expect([...el.querySelectorAll(".tc-chart__menu [role='menuitem']")].map((b) => b.textContent!.trim())).toEqual(["View table", "Download as CSV", "Download as SVG", "Download as PNG"]);
    const got: ChartExport[] = [];
    el.addEventListener("tc-export", (e) => {
      got.push((e as CustomEvent<ChartExport>).detail);
      e.preventDefault();
    });
    pngItem(el).click();
    await expect.poll(() => got.length).toBe(1);
    await settle();
    expect(got[0].format).toBe("png");
    expect(got[0].filename).toBe("samples-processed.png");
    expect(got[0].content).toBeInstanceOf(Blob);
    const blob = got[0].content as Blob;
    expect(blob.type).toBe("image/png");
    const size = svgSize(el.toSvg());
    const px = await pixels(blob);
    expect(px.width).toBe(size.width * 2);
    expect(px.height).toBe(size.height * 2);
    expect(el.querySelector(".tc-chart__menu")).toBeNull();
    expect(document.activeElement).toBe(el.querySelector(".tc-chart__more"));
  });

  test("toPng() follows png-scale; from the table view it draws the chart off screen", async () => {
    const el = await bar();
    el.pngScale = 1;
    const size = svgSize(el.toSvg());
    expect(await pixels(await el.toPng()).then((p) => [p.width, p.height])).toEqual([size.width, size.height]);
    el.setAttribute("png-scale", "3");
    await settle();
    await chartMenu(el, ".tc-chart__toggle");
    await settle();
    expect(el.view).toBe("table");
    const p = await pixels(await el.toPng());
    expect(p.width).toBe(size.width * 3);
    expect(el.querySelectorAll(".tc-chart__plot").length).toBe(0);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`${scheme}: the background is the card's own colour, opaque to the corners`, async () => {
      const el = await bar({ scheme });
      const card = rgb(getComputedStyle(el).backgroundColor);
      const p = await pixels(await el.toPng());
      for (const [x, y] of [
        [0, 0],
        [p.width - 1, p.height - 1],
      ]) {
        const [r, g, b, a] = p.at(x, y);
        expect(a).toBe(255);
        [r, g, b].forEach((v, i) => expect(Math.abs(v - card[i])).toBeLessThanOrEqual(2));
      }
      const lum = card.reduce((n, v) => n + v, 0) / 3;
      expect(scheme === "dark" ? lum < 128 : lum > 128).toBe(true);
    });
  }

  test("not prevented, the file downloads through a link named for the chart", async () => {
    const el = await bar();
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    await openMenu(el);
    pngItem(el).click();
    await expect.poll(() => saved).toEqual(["samples-processed.png"]);
  });

  test("while it's drawn the item says so and ignores clicks; when it fails the menu stays open and says try again, and trying again works", async () => {
    const el = await bar();
    const real = el.toPng.bind(el);
    let fail!: (e: unknown) => void;
    const calls = vi.fn(() => new Promise<Blob>((_, reject) => (fail = reject)));
    el.toPng = calls;
    const got: ChartExport[] = [];
    el.addEventListener("tc-export", (e) => {
      got.push((e as CustomEvent<ChartExport>).detail);
      e.preventDefault();
    });
    await openMenu(el);
    pngItem(el).click();
    await settle();
    expect(pngItem(el).textContent!.trim()).toBe("Making the PNG…");
    expect(pngItem(el).getAttribute("aria-busy")).toBe("true");
    pngItem(el).click();
    expect(calls).toHaveBeenCalledTimes(1);
    fail(new ChartPngError("tainted"));
    await expect.poll(() => pngItem(el)?.textContent?.trim()).toBe("Couldn't make the PNG – try again");
    expect(pngItem(el).hasAttribute("aria-busy")).toBe(false);
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Couldn't make the PNG – try again");
    expect(el.querySelector(".tc-chart__menu")).not.toBeNull();
    expect(got).toHaveLength(0);
    // Recoverable: picking it again retries
    el.toPng = real;
    pngItem(el).click();
    await expect.poll(() => got.length).toBe(1);
    await settle();
    expect(el.querySelector(".tc-chart__menu")).toBeNull();
    expect(el.querySelector('[role="status"]')!.textContent).toBe("");
  });

  test("a failure is forgotten when the menu closes: it opens saying Download as PNG again", async () => {
    const el = await bar();
    el.toPng = () => Promise.reject(new ChartPngError("image"));
    await openMenu(el);
    pngItem(el).click();
    await expect.poll(() => pngItem(el)?.textContent?.trim()).toBe("Couldn't make the PNG – try again");
    key(pngItem(el), "Escape");
    await settle();
    expect(el.querySelector(".tc-chart__menu")).toBeNull();
    await openMenu(el);
    expect(pngItem(el).textContent!.trim()).toBe("Download as PNG");
  });

  test("svgToPng: nothing drawn rejects with not-drawn; every font list ends in a generic family", async () => {
    await expect(svgToPng("")).rejects.toMatchObject({ name: "ChartPngError", reason: "not-drawn" });
    expect(withFontFallback('<text font-family="Inter"></text><text font-family="&quot;Geist&quot;, system-ui"></text>')).toBe(
      '<text font-family="Inter, sans-serif"></text><text font-family="&quot;Geist&quot;, system-ui"></text>',
    );
  });
});

describe("the period switcher", () => {
  // Scrolled into view first, as chart-kit does for ⋮: the test window is narrower than some charts
  const button = (el: Element) => {
    const b = el.querySelector<HTMLButtonElement>(".tc-chart__period");
    b?.scrollIntoView({ block: "nearest", inline: "nearest" });
    return b;
  };
  const items = (el: Element) => [...el.querySelectorAll<HTMLElement>(".tc-chart__period-menu [role='menuitemradio']")];

  test("without periodOptions there's no button", async () => {
    const el = await bar();
    expect(button(el)).toBeNull();
  });

  test("a menu button in the header beside ⋮, showing the first period; picking one fires tc-period-change and shows it", async () => {
    const el = await bar({ periods: PERIODS });
    const b = button(el)!;
    expect(b.textContent!.trim()).toBe("Last 7 days");
    expect(b.getAttribute("aria-label")).toBe("Period: Last 7 days");
    expect(b.getAttribute("aria-haspopup")).toBe("menu");
    expect(b.getAttribute("aria-expanded")).toBe("false");
    // In the header, left of ⋮ and level with it, not under it
    const more = el.querySelector(".tc-chart__more")!.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    expect(el.querySelector(".tc-head")!.contains(b)).toBe(true);
    expect(r.right).toBeLessThanOrEqual(more.left);
    expect(Math.abs((r.top + r.bottom) / 2 - (more.top + more.bottom) / 2)).toBeLessThan(1.5);

    const got: string[] = [];
    el.addEventListener("tc-period-change", (e) => got.push((e as CustomEvent<ChartPeriodChange>).detail.period));
    b.click();
    await settle();
    const menu = el.querySelector<HTMLElement>(".tc-chart__period-menu")!;
    expect(menu.getAttribute("role")).toBe("menu");
    expect(b.getAttribute("aria-controls")).toBe(menu.id);
    expect(b.getAttribute("aria-expanded")).toBe("true");
    expect(items(el).map((i) => [i.textContent!.trim(), i.getAttribute("aria-checked")])).toEqual([
      ["Last 7 days", "true"],
      ["Last 30 days", "false"],
      ["Last 90 days", "false"],
    ]);
    expect(items(el)[0].querySelector(".tc-chart__check")).not.toBeNull();
    expect(document.activeElement).toBe(items(el)[0]);
    items(el)[2].click();
    await settle();
    expect(got).toEqual(["90d"]);
    expect(el.currentPeriod).toBe("90d");
    expect(el.querySelector(".tc-chart__period-menu")).toBeNull();
    expect(button(el)!.textContent!.trim()).toBe("Last 90 days");
    expect(document.activeElement).toBe(button(el));
    // Reopened, focus starts on the period showing
    button(el)!.click();
    await settle();
    expect(document.activeElement).toBe(items(el)[2]);
    // Picking the one showing changes nothing
    items(el)[2].click();
    await settle();
    expect(got).toEqual(["90d"]);
  });

  test("with a description and a legend, wide or narrow: level with ⋮ and the title, nothing under ⋮", async () => {
    const rows = ["NovaSeq", "MiSeq", "PacBio"].flatMap((series, k) => ["Mon", "Tue"].map((x, i) => ({ x, series, y: 3 + k + i })));
    for (const width of [720, 340]) {
      const el = await fixture<HTMLElement>(
        html`<div style=${`width: ${width}px`}><tc-bar-chart look="clean" heading="Sequencing runs" description="By day and instrument" .data=${rows} .series=${"series"} .periodOptions=${PERIODS} still></tc-bar-chart></div>`,
      )
        .then((w) => w.querySelector<TcBarChart>("tc-bar-chart")!)
        .then(drawn);
      const r = (q: string) => el.querySelector(q)!.getBoundingClientRect();
      const more = r(".tc-chart__more");
      const b = r(".tc-chart__period");
      const title = r(".tc-head__title");
      expect(b.right).toBeLessThanOrEqual(more.left);
      expect(title.right).toBeLessThanOrEqual(Math.min(more.left, width === 720 ? b.left : more.left));
      if (width === 720) expect(Math.abs((b.top + b.bottom) / 2 - (more.top + more.bottom) / 2)).toBeLessThan(1.5);
      for (const k of el.querySelectorAll(".tc-chart__key")) expect(k.getBoundingClientRect().right).toBeLessThanOrEqual(more.left);
      cleanup();
    }
  });

  test("controllable: a prevented tc-period-change keeps the period; current-period sets it", async () => {
    const el = await bar({ periods: PERIODS });
    el.setAttribute("current-period", "30d");
    await settle();
    expect(button(el)!.textContent!.trim()).toBe("Last 30 days");
    el.addEventListener("tc-period-change", (e) => e.preventDefault());
    button(el)!.click();
    await settle();
    items(el)[0].click();
    await settle();
    expect(el.currentPeriod).toBe("30d");
    expect(button(el)!.textContent!.trim()).toBe("Last 30 days");
  });

  test("by keyboard like ⋮: ↓ opens on the first, ↑ on the last; arrows wrap, Home and End; Escape closes back to the button", async () => {
    const el = await bar({ periods: PERIODS });
    const b = button(el)!;
    b.focus();
    key(b, "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(items(el)[0]);
    key(items(el)[0], "ArrowUp");
    expect(document.activeElement).toBe(items(el)[2]);
    key(items(el)[2], "ArrowDown");
    expect(document.activeElement).toBe(items(el)[0]);
    key(items(el)[0], "End");
    expect(document.activeElement).toBe(items(el)[2]);
    key(items(el)[2], "Home");
    expect(document.activeElement).toBe(items(el)[0]);
    key(items(el)[0], "Escape");
    await settle();
    expect(el.querySelector(".tc-chart__period-menu")).toBeNull();
    expect(b.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(b);
    key(b, "ArrowUp");
    await settle();
    expect(document.activeElement).toBe(items(el)[2]);
    // Tab closes it and lets focus move on
    key(items(el)[2], "Tab");
    await settle();
    expect(el.querySelector(".tc-chart__period-menu")).toBeNull();
  });

  test("the page swaps data on tc-period-change; with no data the button stays so another period can be picked", async () => {
    const el = await bar({ periods: PERIODS });
    el.addEventListener("tc-period-change", (e) => {
      const p = (e as CustomEvent<ChartPeriodChange>).detail.period;
      el.data = p === "90d" ? [] : LABS.map((r) => ({ ...r, y: r.y * 2 }));
    });
    button(el)!.click();
    await settle();
    items(el)[1].click();
    await settle();
    expect(el.toCsv()).toContain("Genomics,364");
    button(el)!.click();
    await settle();
    items(el)[2].click();
    await settle();
    expect(el.querySelector(".tc-chart__empty")).not.toBeNull();
    expect(el.querySelector(".tc-chart__more")).toBeNull();
    expect(button(el)!.textContent!.trim()).toBe("Last 90 days");
  });

  test("axe: Clean, light and dark, the period menu open and a failed PNG in the ⋮ menu", async () => {
    for (const scheme of ["light", "dark"] as const) {
      const el = await bar({ periods: PERIODS, scheme });
      const wrap = el.parentElement!;
      button(el)!.click();
      await finish(wrap);
      let r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${scheme} period ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      key(items(el)[0], "Escape");
      await settle();
      el.toPng = () => Promise.reject(new ChartPngError("tainted"));
      await openMenu(el);
      pngItem(el).click();
      await expect.poll(() => pngItem(el)?.dataset.state).toBe("failed");
      await finish(wrap);
      r = await axe.run(wrap);
      expect(r.violations.flatMap((v) => v.nodes.map((n) => `${scheme} png ${v.id} ${n.html.slice(0, 90)}`))).toEqual([]);
      cleanup();
    }
  });

  test("React wrapper: period is controllable, defaultPeriod sets the first, onPeriodChange hears picks", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = "600px";
    const root = createRoot(host);
    const heard: string[] = [];
    const props = { title: "Labs", data: LABS, still: true, periodOptions: PERIODS, onPeriodChange: (p: string) => heard.push(p) };
    const pick = async (el: TcBarChart, i: number) => {
      button(el)!.click();
      await settle();
      items(el)[i].click();
      await settle();
    };
    // Uncontrolled from defaultPeriod: the element keeps what's picked across re-renders
    await act(async () => root.render(React.createElement(BarChart, { ...props, defaultPeriod: "30d" })));
    await settle();
    const el = host.querySelector<TcBarChart>("tc-bar-chart")!;
    expect(button(el)!.textContent!.trim()).toBe("Last 30 days");
    await pick(el, 2);
    expect(heard).toEqual(["90d"]);
    await act(async () => root.render(React.createElement(BarChart, { ...props, defaultPeriod: "30d", description: "Re-rendered" })));
    await settle();
    expect(el.currentPeriod).toBe("90d");
    // Controlled: a pick asks, the parent keeps its period
    await act(async () => root.render(React.createElement(BarChart, { ...props, period: "7d" })));
    await settle();
    expect(button(el)!.textContent!.trim()).toBe("Last 7 days");
    await pick(el, 1);
    expect(heard).toEqual(["90d", "30d"]);
    expect(el.currentPeriod).toBe("7d");
    await act(async () => root.unmount());
    host.remove();
  });
});
