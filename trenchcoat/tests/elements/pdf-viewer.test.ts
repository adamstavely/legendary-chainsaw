/*
 * <tc-pdf-viewer> in real browsers: pages as images or text, page nav and the jump field, zoom, the thumbnails, cited
 * passages boxed and marked with a list that jumps to each, cancelable page and passage changes, the keyboard, scroll
 * mode, the React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/pdf-viewer";
import type { PdfActiveHighlightChange, PdfHighlight, PdfPage, PdfPageChange, TcPdfViewer } from "../../src/elements/pdf-viewer";
import { PdfViewer } from "../../src/elements/react/pdf-viewer";
import { cleanup, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const sheet = (fill: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="${fill}"/></svg>`)}`;
const PAGES: PdfPage[] = [
  { src: sheet("#fff"), width: 800, height: 1000, alt: "Cover" },
  { text: "Director's review\n\nRestored salt marsh stored 41% more carbon per hectare than unrestored sites.", width: 800, height: 1000 },
  { src: sheet("#fafafa"), width: 800, height: 1000 },
  { text: "Looking ahead\n\nSpending on research rose to 87p of every pound.", width: 800, height: 1000 },
];
const HIGHLIGHTS: PdfHighlight[] = [
  { id: "spend", page: 4, label: "Research spending", quote: "87p of every pound", tone: "info" },
  { id: "carbon", page: 2, label: "Carbon storage", quote: "41% more carbon per hectare", tone: "success" },
  { id: "grants", page: 3, label: "Grant income", rects: [{ x: 50, y: 100, w: 400, h: 80 }] },
];

const viewer = (extra: Partial<TcPdfViewer> = {}) =>
  fixture<TcPdfViewer>(html`<tc-pdf-viewer heading="Annual Report 2025" source="report.pdf" .pages=${PAGES} .highlights=${HIGHLIGHTS}></tc-pdf-viewer>`).then(async (el) => {
    Object.assign(el, extra);
    await settle();
    return el;
  });
const btn = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!.trim()) === label)!;
const key = async (target: Element, k: string, init: KeyboardEventInit = {}) => {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
  await settle();
};
const listen = <T>(el: Element, name: string, prevent = false) => {
  const seen: T[] = [];
  el.addEventListener(name, (e) => {
    seen.push((e as CustomEvent<T>).detail);
    if (prevent) e.preventDefault();
  });
  return seen;
};
const status = (el: Element) => el.querySelector('[role="status"]')!.textContent;
const view = (el: Element) => el.querySelector<HTMLElement>(".ui-pdfv__view")!;
const items = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-pdfv__item")];
const thumbs = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-pdfv__thumb")];
const field = (el: Element) => el.querySelector<HTMLInputElement>(".ui-pdfv__page")!;

describe("tc-pdf-viewer", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`structure – ${look}: heading, toolbar, one page, thumbnails and the passages list`, async () => {
      const el = await fixture<TcPdfViewer>(html`<tc-pdf-viewer look=${look} heading="Annual Report 2025" source="report.pdf" .pages=${PAGES} .highlights=${HIGHLIGHTS}></tc-pdf-viewer>`);
      expect(el.dataset.ui).toBe("pdfv");
      expect(el.querySelector(".tc-head__title")!.textContent).toBe("Annual Report 2025");
      expect(el.querySelector('[role="toolbar"]')!.getAttribute("aria-label")).toBe("Page and zoom");
      expect(el.querySelector(".ui-pdfv__of")!.textContent).toBe("of 4");
      expect(field(el).value).toBe("1");
      expect(el.querySelectorAll(".ui-pdfv__sheet")).toHaveLength(1);
      expect(el.querySelector<HTMLImageElement>(".ui-pdfv__img")!.alt).toBe("Cover");
      expect(view(el).getAttribute("aria-label")).toBe("Annual Report 2025, page 1 of 4");
      expect(thumbs(el)).toHaveLength(4);
      expect(thumbs(el)[0].getAttribute("aria-current")).toBe("page");
      expect(thumbs(el)[1].textContent!.replace(/\s+/g, " ").trim()).toBe("2, 1 cited");
      expect(el.querySelector(".ui-pdfv__lt")!.textContent).toBe("3 cited passages");
      // Listed in page order, whatever order they came in
      expect(items(el).map((b) => b.querySelector(".ui-pdfv__il")!.textContent!.replace(/ · p\. \d+$/, ""))).toEqual(["Carbon storage", "Grant income", "Research spending"]);
      expect(btn(el, "Previous page").getAttribute("aria-disabled")).toBe("true");
      expect(btn(el, "Next page").hasAttribute("aria-disabled")).toBe(false);
    });
  }

  test("Previous, Next and the page field turn pages; tc-page-change carries the page and can be cancelled", async () => {
    const el = await viewer();
    const seen = listen<PdfPageChange>(el, "tc-page-change");
    btn(el, "Next page").click();
    await settle();
    expect(el.page).toBe(2);
    expect(seen).toEqual([{ page: 2 }]);
    expect(status(el)).toBe("Page 2 of 4");
    expect(el.querySelector('.ui-pdfv__text[role="document"]')).not.toBeNull();
    const input = field(el);
    input.value = "9";
    input.dispatchEvent(new Event("change"));
    await settle();
    expect(el.page).toBe(4);
    expect(btn(el, "Next page").getAttribute("aria-disabled")).toBe("true");
    btn(el, "Next page").click();
    await settle();
    expect(el.page).toBe(4);
    el.addEventListener("tc-page-change", (e) => e.preventDefault());
    btn(el, "Previous page").click();
    input.value = "1";
    input.dispatchEvent(new Event("change"));
    await settle();
    expect(el.page).toBe(4);
    expect(field(el).value).toBe("4");
  });

  test("a thumbnail goes to its page; ↑ ↓ Home End move between thumbnails", async () => {
    // Wide enough for the rail – it's hidden below 640 px
    const el = await viewer();
    el.style.width = "900px";
    await settle();
    thumbs(el)[2].click();
    await settle();
    expect(el.page).toBe(3);
    expect(thumbs(el)[2].getAttribute("aria-current")).toBe("page");
    thumbs(el)[2].focus();
    await key(thumbs(el)[2], "ArrowDown");
    expect(document.activeElement).toBe(thumbs(el)[3]);
    await key(thumbs(el)[3], "Home");
    expect(document.activeElement).toBe(thumbs(el)[0]);
    expect(thumbs(el).filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });

  test("Page Down / Page Up turn pages and + / − zoom, from the page view", async () => {
    const el = await viewer();
    await key(view(el), "PageDown");
    expect(el.page).toBe(2);
    await key(view(el), "PageUp");
    expect(el.page).toBe(1);
    el.zoom = 1;
    await settle();
    await key(view(el), "+");
    expect(el.zoom).toBe(1.25);
    expect(status(el)).toBe("Zoom 125%");
    await key(view(el), "-");
    await key(view(el), "-");
    expect(el.zoom).toBe(0.75);
    // Typing in the page field isn't a shortcut
    await key(field(el), "PageDown");
    expect(el.page).toBe(1);
  });

  test("zoom: the toggle switches fit and 100 %; a number sets the page's width; the ends disable", async () => {
    const el = await viewer();
    const toggle = el.querySelector<HTMLButtonElement>(".ui-pdfv__zoom")!;
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(toggle.textContent!.replace(/\s+/g, " ").trim()).toBe("Fit to width, now Fit");
    toggle.click();
    await settle();
    expect(el.zoom).toBe(1);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(el.querySelector<HTMLElement>(".ui-pdfv__sheet")!.style.width).toBe("800px");
    el.zoom = 2;
    await settle();
    expect(btn(el, "Zoom in").getAttribute("aria-disabled")).toBe("true");
    btn(el, "Zoom in").click();
    await settle();
    expect(el.zoom).toBe(2);
    el.zoom = 0.5;
    await settle();
    expect(btn(el, "Zoom out").getAttribute("aria-disabled")).toBe("true");
  });

  test("picking a passage goes to its page, marks it and says so; tc-active-highlight-change can be cancelled", async () => {
    const el = await viewer();
    const seen = listen<PdfActiveHighlightChange>(el, "tc-active-highlight-change");
    const pages = listen<PdfPageChange>(el, "tc-page-change");
    items(el)[0].click();
    await settle();
    expect(seen).toEqual([{ activeHighlight: "carbon", highlight: HIGHLIGHTS[1] }]);
    expect(pages).toEqual([{ page: 2 }]);
    expect(el.page).toBe(2);
    expect(items(el)[0].getAttribute("aria-current")).toBe("true");
    const mark = el.querySelector<HTMLElement>('.ui-pdfv__mark[data-hl="carbon"]')!;
    expect(mark.hasAttribute("data-active")).toBe(true);
    expect(mark.dataset.tone).toBe("success");
    expect(mark.textContent).toBe("Passage 1: 41% more carbon per hectare");
    expect(status(el)).toBe("Passage 1 of 3: Carbon storage, page 2");
    // An image page's passage is a box, numbered and labelled while picked
    items(el)[1].click();
    await settle();
    expect(el.page).toBe(3);
    const box = el.querySelector<HTMLElement>('.ui-pdfv__box[data-hl="grants"]')!;
    expect(box.hasAttribute("data-active")).toBe(true);
    expect(box.dataset.n).toBe("2 · Grant income");
    expect(box.style.left).toBe("6.25%");
    expect(box.getAttribute("aria-hidden")).toBe("true");
    el.addEventListener("tc-active-highlight-change", (e) => e.preventDefault());
    items(el)[2].click();
    await settle();
    expect(el.activeHighlight).toBe("grants");
    expect(el.page).toBe(3);
  });

  test("a cancelled page change keeps the page, though the passage is picked", async () => {
    const el = await viewer();
    el.addEventListener("tc-page-change", (e) => e.preventDefault());
    items(el)[2].click();
    await settle();
    expect(el.activeHighlight).toBe("spend");
    expect(el.page).toBe(1);
  });

  test("setting activeHighlight from outside shows its page", async () => {
    const el = await viewer({ activeHighlight: "spend" });
    expect(el.page).toBe(4);
    el.activeHighlight = "carbon";
    await settle();
    expect(el.page).toBe(2);
    // An id that isn't a passage is dropped
    el.activeHighlight = "nope";
    await settle();
    expect(el.activeHighlight).toBeNull();
  });

  test("↑ ↓ Home End move through the passages list with one tab stop", async () => {
    const el = await viewer();
    items(el)[0].focus();
    await key(items(el)[0], "ArrowDown");
    expect(document.activeElement).toBe(items(el)[1]);
    await key(items(el)[1], "End");
    expect(document.activeElement).toBe(items(el)[2]);
    await key(items(el)[2], "ArrowUp");
    expect(document.activeElement).toBe(items(el)[1]);
    expect(items(el).filter((b) => b.tabIndex === 0)).toEqual([items(el)[1]]);
    expect(el.activeHighlight).toBeNull();
  });

  test("scroll mode shows every page; Next scrolls to it", async () => {
    const el = await viewer({ mode: "scroll" });
    expect(el.querySelectorAll(".ui-pdfv__sheet")).toHaveLength(4);
    expect(view(el).dataset.mode).toBe("scroll");
    btn(el, "Next page").click();
    await settle();
    expect(el.page).toBe(2);
    await expect.poll(() => view(el).scrollTop).toBeGreaterThan(0);
    // Picking a passage doesn't change pages in scroll mode by itself – the view scrolls to it
    const pages = listen<PdfPageChange>(el, "tc-page-change", true);
    items(el)[2].click();
    await settle();
    expect(el.activeHighlight).toBe("spend");
    expect(pages.filter((p) => p.page === 4).length).toBeLessThanOrEqual(1);
  });

  test("empty: no pages and no passages", async () => {
    const el = await fixture<TcPdfViewer>(html`<tc-pdf-viewer heading="Report"></tc-pdf-viewer>`);
    expect(el.querySelector(".ui-pdfv__empty")!.textContent!.trim()).toBe("No pages");
    expect(el.querySelector('[role="toolbar"]')).toBeNull();
    expect(el.querySelector(".ui-pdfv__list")).toBeNull();
    expect(el.querySelector(".ui-pdfv__thumbs")).toBeNull();
  });

  test("hide-thumbnails leaves out the rail; one passage reads singular", async () => {
    const el = await fixture<TcPdfViewer>(html`<tc-pdf-viewer hide-thumbnails passages-label="{n} sources cited" .pages=${PAGES} .highlights=${HIGHLIGHTS.slice(0, 1)}></tc-pdf-viewer>`);
    expect(el.querySelector(".ui-pdfv__thumbs")).toBeNull();
    expect(el.querySelector(".ui-pdfv__lt")!.textContent).toBe("1 sources cited");
    el.passagesLabel = "{n} cited passages";
    await settle();
    expect(el.querySelector(".ui-pdfv__lt")!.textContent).toBe("1 cited passage");
  });

  test("React wrapper: title, uncontrolled page and passage, callbacks fire", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onPageChange = vi.fn();
    const onActiveHighlightChange = vi.fn();
    const draw = (n: number) => root.render(React.createElement(PdfViewer, { title: `Report ${n}`, pages: PAGES, highlights: HIGHLIGHTS, onPageChange, onActiveHighlightChange, className: "consumer" }));
    await act(async () => draw(1));
    await settle();
    const el = host.querySelector("tc-pdf-viewer")!;
    expect(el.classList.contains("consumer")).toBe(true);
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Report 1");
    await act(async () => items(el)[1].click());
    await settle();
    expect(onActiveHighlightChange).toHaveBeenCalledWith("grants", HIGHLIGHTS[2]);
    expect(onPageChange).toHaveBeenCalledWith(3);
    await act(async () => draw(2));
    await settle();
    expect(el.page).toBe(3);
    expect(el.activeHighlight).toBe("grants");
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Report 2");
    await act(async () => root.unmount());
  });

  test("React wrapper, controlled: the page and passage stay with the app", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onPageChange = vi.fn();
    const onActiveHighlightChange = vi.fn();
    await act(async () => root.render(React.createElement(PdfViewer, { pages: PAGES, highlights: HIGHLIGHTS, page: 1, onPageChange, activeHighlight: null, onActiveHighlightChange })));
    await settle();
    const el = host.querySelector("tc-pdf-viewer")!;
    await act(async () => btn(el, "Next page").click());
    await settle();
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(el.page).toBe(1);
    await act(async () => items(el)[0].click());
    await settle();
    expect(onActiveHighlightChange).toHaveBeenCalledWith("carbon", HIGHLIGHTS[1]);
    expect(el.activeHighlight).toBeNull();
    // The app picks a passage: the viewer shows its page
    await act(async () => root.render(React.createElement(PdfViewer, { pages: PAGES, highlights: HIGHLIGHTS, page: 1, onPageChange, activeHighlight: "spend", onActiveHighlightChange })));
    await settle();
    expect(onPageChange).toHaveBeenLastCalledWith(4);
    await act(async () => root.unmount());
  });

  for (const look of ["standard", "clean"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`axe: no violations – ${look}, ${theme}`, async () => {
        const wrap = await fixture(
          html`<div data-tc-theme=${theme} style="padding: 16px; background: ${theme === "dark" ? "#0e0e10" : "#fff"}">
            <tc-pdf-viewer look=${look} heading="Report" source="report.pdf" .pages=${PAGES} .highlights=${HIGHLIGHTS} .page=${2} active-highlight="carbon"></tc-pdf-viewer>
            <div style="width: 360px"><tc-pdf-viewer look=${look} .pages=${PAGES} .highlights=${HIGHLIGHTS} mode="scroll"></tc-pdf-viewer></div>
          </div>`,
        );
        await settle();
        const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
        expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  }
});
