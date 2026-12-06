/*
 * <tc-facet-sidebar> in real browsers: checkboxes, radios, range sliders and fields, dates, chips with Clear all,
 * folding, Show more and a facet's search, zero counts, controlled use, the React wrapper and axe in both looks and
 * both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/facet-sidebar";
import { facetActive, type Facet, type FacetQueryChange, type FacetValueChange, type FacetValues, type TcFacetSidebar } from "../../src/elements/facet-sidebar";
import { FacetSidebar } from "../../src/elements/react/facet-sidebar";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const PROGRAMMES = ["Coral", "Kelp", "Seagrass", "Plankton", "Mangrove", "Sensors", "Plastics", "Tidal", "Fisheries"];
const FACETS: Facet[] = [
  { id: "kind", label: "Kind", type: "checkbox", options: [{ value: "doc", label: "Documents", count: 12 }, { value: "note", label: "Lab notes", count: 4 }, { value: "image", label: "Images", count: 0 }] },
  { id: "prog", label: "Programme", type: "checkbox", options: PROGRAMMES.map((p, i) => ({ value: p.toLowerCase(), label: p, count: i + 1 })) },
  { id: "access", label: "Access", type: "radio", options: [{ value: "open", label: "Open", count: 9 }, { value: "staff", label: "Staff", count: 3 }] },
  { id: "pages", label: "Length", type: "range", min: 0, max: 100, step: 5, unit: "pages" },
  { id: "when", label: "Updated", type: "date" },
];
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const facet = (el: Element, id: string) => el.querySelector<HTMLElement>(`[data-facet="${id}"]`)!;
const option = (el: Element, id: string, label: string) => [...facet(el, id).querySelectorAll<HTMLLabelElement>(".ui-fct__option-label")].find((l) => text(l.querySelector(".ui-fct__option-text")) === label)!;
const chips = (el: Element) => [...el.querySelectorAll(".ui-fct__chip > span")].map(text);
const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
const make = (look = "standard", value: FacetValues = {}) => fixture<TcFacetSidebar>(html`<tc-facet-sidebar look=${look} .facets=${FACETS} .value=${value}></tc-facet-sidebar>`);

describe("tc-facet-sidebar", () => {
  test("facetActive: what narrows", () => {
    expect(facetActive(FACETS[0], ["doc"])).toBe(true);
    expect(facetActive(FACETS[0], [])).toBe(false);
    expect(facetActive(FACETS[3], [0, 100])).toBe(false);
    expect(facetActive(FACETS[3], [5, 100])).toBe(true);
    expect(facetActive(FACETS[4], { to: "2026-01-01" })).toBe(true);
  });

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: facets with counts, a group per facet, zero counts dimmed`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("fct");
      expect(el.dataset.look).toBe(look);
      expect([...el.querySelectorAll(".ui-fct__toggle")].map((b) => [text(b), b.getAttribute("aria-expanded")])).toEqual([
        ["Kind", "true"],
        ["Programme", "true"],
        ["Access", "true"],
        ["Length", "true"],
        ["Updated", "true"],
      ]);
      expect(facet(el, "kind").querySelector('[role="group"]')!.getAttribute("aria-label")).toBe("Kind");
      expect(facet(el, "access").querySelector('[role="radiogroup"]')).not.toBeNull();
      const img = option(el, "kind", "Images");
      expect(img.closest(".ui-fct__option")!.hasAttribute("data-empty")).toBe(true);
      expect(img.querySelector("input")!.disabled).toBe(false);
      expect(el.querySelector(".ui-fct__chips")).toBeNull();
    });
  }

  test("checkbox and radio: chips appear, Clear all; a picked radio clicked again goes back to any", async () => {
    const el = await make();
    const seen: FacetValueChange[] = [];
    el.addEventListener("tc-value-change", (e) => seen.push((e as CustomEvent<FacetValueChange>).detail));
    option(el, "kind", "Documents").querySelector("input")!.click();
    option(el, "access", "Staff").querySelector("input")!.click();
    await settle();
    expect(el.value).toEqual({ kind: ["doc"], access: ["staff"] });
    expect(chips(el)).toEqual(["Documents", "Staff"]);
    expect(text(facet(el, "kind").querySelector(".ui-fct__badge"))).toBe("1 in use");
    option(el, "access", "Staff").querySelector("input")!.click();
    await settle();
    expect(el.value).toEqual({ kind: ["doc"] });
    el.querySelector<HTMLButtonElement>(".ui-fct__clear")!.click();
    await settle();
    expect(el.value).toEqual({});
    expect(seen.map((s) => s.facet)).toEqual(["kind", "access", "access", ""]);
  });

  test("search-label: a white search box above the filters; typing fires tc-query-change, Clear all empties it", async () => {
    const plain = await make();
    expect(plain.querySelector(".ui-fct__query")).toBeNull();
    const el = await fixture<TcFacetSidebar>(html`<tc-facet-sidebar search-label="Search topics" .facets=${FACETS}></tc-facet-sidebar>`);
    const input = el.querySelector<HTMLInputElement>(".ui-fct__query input")!;
    expect(input.placeholder).toBe("Search topics");
    expect(text(el.querySelector(".ui-fct__query"))).toBe("Search topics");
    expect(el.querySelector(".ui-fct__clear")).toBeNull();
    const seen: string[] = [];
    el.addEventListener("tc-query-change", (e) => seen.push((e as CustomEvent<FacetQueryChange>).detail.query));
    input.value = "quan";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(el.query).toBe("quan");
    // A search alone brings Clear all, which empties it and keeps focus in the box
    el.querySelector<HTMLButtonElement>(".ui-fct__clear")!.click();
    await settle();
    expect(el.query).toBe("");
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    // With filters too, Clear all empties both
    el.query = "kelp";
    option(el, "kind", "Documents").querySelector("input")!.click();
    await settle();
    el.querySelector<HTMLButtonElement>(".ui-fct__clear")!.click();
    await settle();
    expect([el.query, el.value]).toEqual(["", {}]);
    expect(seen).toEqual(["quan", "", ""]);
    // White, not the sunken fill a facet's own search has
    expect(getComputedStyle(input).backgroundColor).toBe("rgb(255, 255, 255)");
  });

  test("a long option ends in an ellipsis inside the card, its count still showing, its whole name on hover", async () => {
    const long = "Americas and Counternarcotics Mission Center";
    const el = await fixture<TcFacetSidebar>(html`<div style="width: 280px"><tc-facet-sidebar .facets=${[{ id: "region", label: "Region", type: "checkbox", options: [{ value: "acmc", label: long, count: 12 }] }]}></tc-facet-sidebar></div>`);
    const label = option(el, "region", long);
    const card = el.querySelector(".ui-fct__card")!.getBoundingClientRect();
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(card.right);
    expect(label.querySelector(".ui-fct__option-count")!.getBoundingClientRect().right).toBeLessThanOrEqual(card.right);
    const name = label.querySelector<HTMLElement>(".ui-fct__option-text")!;
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    expect(name.title).toBe(long);
  });

  test("a chip's × removes it and focus moves on; prevented, the value stays", async () => {
    const el = await make("standard", { kind: ["doc", "note"] });
    el.querySelectorAll<HTMLButtonElement>(".ui-fct__chip-x")[0].click();
    await settle();
    expect(el.value).toEqual({ kind: ["note"] });
    expect(document.activeElement).toBe(el.querySelector(".ui-fct__chip-x"));
    el.addEventListener("tc-value-change", (e) => e.preventDefault(), { once: true });
    el.querySelector<HTMLButtonElement>(".ui-fct__chip-x")!.click();
    await settle();
    expect(el.value).toEqual({ kind: ["note"] });
  });

  test("long facets: five shown, Show more, and a search box past eight", async () => {
    const el = await make();
    const prog = facet(el, "prog");
    expect(prog.querySelectorAll(".ui-fct__option")).toHaveLength(5);
    expect(prog.querySelector(".ui-fct__search-input")).not.toBeNull();
    const more = prog.querySelector<HTMLButtonElement>(".ui-fct__more")!;
    expect(text(more)).toBe("Show 4 more");
    more.click();
    await settle();
    expect(prog.querySelectorAll(".ui-fct__option")).toHaveLength(9);
    expect(text(prog.querySelector(".ui-fct__more"))).toBe("Show less");
    const search = prog.querySelector<HTMLInputElement>(".ui-fct__search-input")!;
    search.value = "tid";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect([...prog.querySelectorAll(".ui-fct__option-text")].map(text)).toEqual(["Tidal"]);
  });

  test("range: sliders step with the keys and the fields commit; dates set from and to", async () => {
    const el = await make();
    const [lo, hi] = facet(el, "pages").querySelectorAll<HTMLElement>('[role="slider"]');
    expect(lo.getAttribute("aria-valuetext")).toBe("0 pages");
    key(lo, "ArrowRight");
    await settle();
    expect(el.value.pages).toEqual([5, 100]);
    key(lo, "ArrowRight", { shiftKey: true });
    await settle();
    expect(el.value.pages).toEqual([55, 100]);
    key(hi, "Home");
    await settle();
    expect(el.value.pages).toEqual([55, 55]);
    const fields = facet(el, "pages").querySelectorAll<HTMLInputElement>('input[type="number"]');
    fields[1].value = "80";
    fields[1].dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(el.value.pages).toEqual([55, 80]);
    expect(chips(el)).toEqual(["Length: 55–80 pages"]);
    const [from] = facet(el, "when").querySelectorAll<HTMLInputElement>('input[type="date"]');
    from.value = "2026-01-01";
    from.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(el.value.when).toEqual({ from: "2026-01-01" });
    expect(chips(el)).toContain("Updated: from 2026-01-01");
  });

  test("range fields: emptied goes back to its end; a value that changes nothing is put back; dates past each other swap", async () => {
    const el = await make("standard", { pages: [20, 80] });
    const fields = facet(el, "pages").querySelectorAll<HTMLInputElement>('input[type="number"]');
    const commit = async (f: HTMLInputElement, v: string) => {
      f.value = v;
      f.dispatchEvent(new Event("change", { bubbles: true }));
      await settle();
    };
    // Emptying To goes back to the top of the range, not to 0
    await commit(fields[1], "");
    expect(el.value.pages).toEqual([20, 100]);
    expect(fields[1].value).toBe("100");
    // 150 clamps to 100, which is where it already is: the field shows 100 again
    await commit(fields[1], "150");
    expect(el.value.pages).toEqual([20, 100]);
    expect(fields[1].value).toBe("100");
    await commit(fields[0], "");
    expect(el.value.pages).toBeUndefined();
    const [from, to] = facet(el, "when").querySelectorAll<HTMLInputElement>('input[type="date"]');
    await commit(to, "2026-04-01");
    await commit(from, "2026-05-01");
    expect(el.value.when).toEqual({ from: "2026-04-01", to: "2026-05-01" });
  });

  test("a range without min / max is in use only off 0–100, as it's drawn", () => {
    const f: Facet = { id: "size", label: "Size", type: "range" };
    expect(facetActive(f, [0, 100])).toBe(false);
    expect(facetActive(f, [10, 100])).toBe(true);
  });

  test("controlled: after a chip's × or Clear all, focus moves on once the page applies the change", async () => {
    const el = await make("standard", { kind: ["doc", "note"] });
    el.addEventListener("tc-value-change", (e) => {
      e.preventDefault();
      el.value = (e as CustomEvent<FacetValueChange>).detail.value;
    });
    el.querySelectorAll<HTMLButtonElement>(".ui-fct__chip-x")[0].focus();
    el.querySelectorAll<HTMLButtonElement>(".ui-fct__chip-x")[0].click();
    await settle();
    expect(chips(el)).toEqual(["Lab notes"]);
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-fct__chip-x"));
    el.querySelector<HTMLButtonElement>(".ui-fct__clear")!.click();
    await settle();
    expect(chips(el)).toEqual([]);
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-fct__toggle"));
  });

  test("fold: tc-collapsed-change; prevented, it stays open", async () => {
    const el = await make();
    facet(el, "kind").querySelector<HTMLButtonElement>(".ui-fct__toggle")!.click();
    await settle();
    expect(el.collapsed).toEqual(["kind"]);
    expect(facet(el, "kind").querySelector(".ui-fct__body")).toBeNull();
    el.addEventListener("tc-collapsed-change", (e) => e.preventDefault(), { once: true });
    facet(el, "prog").querySelector<HTMLButtonElement>(".ui-fct__toggle")!.click();
    await settle();
    expect(el.collapsed).toEqual(["kind"]);
  });

  test("React wrapper: uncontrolled value survives re-renders; controlled value stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const values: FacetValues[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(FacetSidebar, { facets: FACETS, onValueChange: (v) => void values.push(v), "data-n": n } as React.ComponentProps<typeof FacetSidebar>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-facet-sidebar")!;
    option(el, "kind", "Documents").querySelector("input")!.click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(el.value).toEqual({ kind: ["doc"] });
    expect(values).toEqual([{ kind: ["doc"] }]);
    await act(async () => root.render(React.createElement(FacetSidebar, { facets: FACETS, value: {} })));
    await settle();
    const held = host.querySelector("tc-facet-sidebar")!;
    option(held, "kind", "Documents").querySelector("input")!.click();
    await settle();
    expect(held.value).toEqual({});
    expect(option(held, "kind", "Documents").querySelector("input")!.checked).toBe(false);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base); width: 300px">
        <tc-facet-sidebar .facets=${FACETS} .value=${{ kind: ["doc"], pages: [10, 60] }}></tc-facet-sidebar>
        <tc-facet-sidebar look="clean" search-label="Search topics" query="kelp" .facets=${FACETS} .collapsed=${["prog"]}></tc-facet-sidebar>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});

/* What <tc-facet-sidebar> took over from <tc-filter-menu>: form submission, chip prefixes, Clean's one line of chips,
   key hints, ↑ ↓ across options, and windowing for long facets */
describe("tc-facet-sidebar: form, chips, hints and long facets", () => {
  // Up to 3 s, like the other windowing tests: a slow runner (WebKit on CI) takes longer than half a second to scroll
  // the window to the end and focus the last option
  const until = (check: () => boolean) => expect.poll(check, { timeout: 3000 }).toBe(true);

  test("name: the form gets name[facet] per picked option, [min]/[max] for a range, [from]/[to] for a date", async () => {
    const value: FacetValues = { kind: ["doc", "note"], access: ["staff"], pages: [10, 60], when: { from: "2026-01-01" } };
    const form = await fixture<HTMLFormElement>(html`<form><tc-facet-sidebar name="f" .facets=${FACETS} .value=${value}></tc-facet-sidebar></form>`);
    const el = form.querySelector("tc-facet-sidebar")!;
    const data = new FormData(form);
    expect(data.getAll("f[kind]")).toEqual(["doc", "note"]);
    expect(data.getAll("f[access]")).toEqual(["staff"]);
    expect([data.get("f[pages][min]"), data.get("f[pages][max]")]).toEqual(["10", "60"]);
    expect(data.get("f[when][from]")).toBe("2026-01-01");
    expect(data.has("f[when][to]")).toBe(false);
    option(el, "kind", "Documents").click();
    await settle();
    expect(new FormData(form).getAll("f[kind]")).toEqual(["note"]);
    el.name = "";
    await settle();
    expect([...new FormData(form).keys()]).toEqual([]);
  });

  test("chipPrefix goes in front of a facet's chips, and replaces “Label: ” on a range", async () => {
    const facets: Facet[] = [
      { ...FACETS[0], chipPrefix: "Kind: " },
      { ...FACETS[3], chipPrefix: "Pages " },
    ];
    const el = await fixture<TcFacetSidebar>(html`<tc-facet-sidebar .facets=${facets} .value=${{ kind: ["doc"], pages: [10, 60] }}></tc-facet-sidebar>`);
    expect(chips(el)).toEqual(["Kind: Documents", "Pages 10–60 pages"]);
    expect(el.querySelector(".ui-fct__chip-x .tc-sr-only")!.textContent).toBe("Remove Kind: Documents");
  });

  test("clean: chips stay on one line; “+N” shows every hidden chip (removable) and folds back", async () => {
    const many: FacetValues = { kind: ["doc", "note"], prog: ["coral", "kelp", "seagrass"] };
    const wrap = await fixture(html`<div style="width: 220px"><tc-facet-sidebar look="clean" .facets=${FACETS} .value=${many}></tc-facet-sidebar></div>`);
    const el = wrap.firstElementChild as TcFacetSidebar;
    await settle();
    await expect.poll(() => !!el.querySelector(".ui-fct__chips button.ui-fct__chip-more")).toBe(true);
    const more = el.querySelector<HTMLButtonElement>(".ui-fct__chips button.ui-fct__chip-more")!;
    expect(more.getAttribute("aria-expanded")).toBe("false");
    const hidden = Number(text(more.querySelector("[aria-hidden]")).slice(1));
    expect(hidden).toBeGreaterThan(0);
    expect(el.querySelectorAll(".ui-fct__chips > li.ui-fct__chip")).toHaveLength(5 - hidden);
    expect(more.querySelector(".tc-sr-only")!.textContent).toMatch(new RegExp(`^Show ${hidden} more: `));
    // The row is one line: every chip shown sits on the first chip's line
    const tops = [...el.querySelectorAll<HTMLElement>(".ui-fct__chips > li")].map((c) => Math.round(c.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    more.click();
    await settle();
    expect(el.querySelectorAll(".ui-fct__chips > li.ui-fct__chip")).toHaveLength(5);
    expect(el.querySelector<HTMLButtonElement>(".ui-fct__chips button.ui-fct__chip-more")!.textContent!.trim()).toBe("Show less");
    // A hidden chip, shown, can be removed
    el.querySelectorAll<HTMLButtonElement>(".ui-fct__chip-x")[4].click();
    await settle();
    expect(el.value.prog).toEqual(["coral", "kelp"]);
    el.querySelector<HTMLButtonElement>(".ui-fct__chips button.ui-fct__chip-more")!.click();
    await settle();
    expect(el.querySelector(".ui-fct__chips")!.hasAttribute("data-wrap")).toBe(false);
    // Wide enough, every chip fits and there's no "+N"
    wrap.style.width = "900px";
    await expect.poll(() => el.querySelector(".ui-fct__chips button.ui-fct__chip-more"), { timeout: 3000 }).toBeNull();
    expect(el.querySelectorAll(".ui-fct__chips > li.ui-fct__chip")).toHaveLength(4);
  });

  test("standard: chips wrap onto as many lines as they need, with no “+N”", async () => {
    const wrap = await fixture(html`<div style="width: 220px"><tc-facet-sidebar look="standard" .facets=${FACETS} .value=${{ kind: ["doc", "note"], prog: ["coral", "kelp", "seagrass"] }}></tc-facet-sidebar></div>`);
    await settle();
    expect(wrap.querySelectorAll(".ui-fct__chips > li.ui-fct__chip")).toHaveLength(5);
    expect(wrap.querySelector(".ui-fct__chip-more")).toBeNull();
    expect(wrap.querySelector(".ui-fct__measure")).toBeNull();
  });

  for (const look of ["standard", "clean"] as const)
    test(`${look}: hints are off by default; on, a hidden row – in the tray under the card, or the card's last row`, async () => {
      const el = await make(look);
      expect(el.querySelector(".ui-fct__hints")).toBeNull();
      el.hints = true;
      await settle();
      const row = el.querySelector(".ui-fct__hints")!;
      expect(row.getAttribute("aria-hidden")).toBe("true");
      expect(row.parentElement!.classList.contains("ui-fct__card")).toBe(look === "clean");
      expect([...row.querySelectorAll("kbd")].map((k) => k.textContent)).toEqual(["↑", "↓", "Space"]);
      expect(text(row)).toMatch(/to move.*to pick/);
    });

  test("keyboard: ↑ ↓ Home End move across a checkbox facet's options; Space picks", async () => {
    const el = await make();
    const input = (label: string) => option(el, "prog", label).querySelector("input")!;
    input("Coral").focus();
    key(input("Coral"), "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(input("Kelp"));
    key(document.activeElement!, "End");
    await settle();
    expect(document.activeElement).toBe(input("Mangrove"));
    key(document.activeElement!, "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(input("Mangrove"));
    key(document.activeElement!, "Home");
    await settle();
    expect(document.activeElement).toBe(input("Coral"));
    // A radio keeps the browser's own arrows
    const open = option(el, "access", "Open").querySelector("input")!;
    open.focus();
    const e = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    open.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });

  describe("windowing", () => {
    const N = 5000;
    const LONG: Facet[] = [
      { id: "tag", label: "Tag", type: "checkbox", options: Array.from({ length: N }, (_, i) => ({ value: `t${i}`, label: `Tag ${i}` })) },
      { id: "kind", label: "Kind", type: "checkbox", options: [{ value: "doc", label: "Documents" }] },
    ];
    const list = (el: Element) => el.querySelector<HTMLElement>('.ui-fct__options[data-list="tag"]')!;
    const has = (el: Element, i: number) => !!list(el).querySelector(`[data-index="${i}"]`);
    const expand = async (el: Element) => {
      facet(el, "tag").querySelector<HTMLButtonElement>(".ui-fct__more")!.click();
      await settle();
    };

    test("folded to five, nothing to window; shown in full, only the options near the viewport render, spacers hold the rest", async () => {
      const el = await fixture<TcFacetSidebar>(html`<tc-facet-sidebar .facets=${LONG}></tc-facet-sidebar>`);
      expect(list(el).querySelectorAll(".ui-fct__option")).toHaveLength(5);
      expect(list(el).querySelector(".ui-fct__spacer")).toBeNull();
      await expand(el);
      const rendered = list(el).querySelectorAll(".ui-fct__option").length;
      expect(rendered).toBeGreaterThan(0);
      expect(rendered).toBeLessThan(200);
      const row = list(el).querySelector<HTMLElement>(".ui-fct__option")!.offsetHeight;
      expect(list(el).scrollHeight).toBeGreaterThan(N * row * 0.95);
    });

    test("scrolling the page moves the window", async () => {
      const el = await fixture<TcFacetSidebar>(html`<tc-facet-sidebar .facets=${LONG}></tc-facet-sidebar>`);
      await expand(el);
      expect(has(el, 2500)).toBe(false);
      const row = list(el).querySelector<HTMLElement>(".ui-fct__option")!.offsetHeight;
      window.scrollTo(0, list(el).getBoundingClientRect().top + window.scrollY + 2500 * row);
      await expect.poll(() => has(el, 2500), { timeout: 3000 }).toBe(true);
      await settle();
      expect(has(el, 0)).toBe(false);
      window.scrollTo(0, 0);
    });

    test("End reaches the last option outside the window; Space picks it and the form gets it", async () => {
      const form = await fixture<HTMLFormElement>(html`<form><tc-facet-sidebar name="f" .facets=${LONG}></tc-facet-sidebar></form>`);
      const el = form.querySelector("tc-facet-sidebar")!;
      await expand(el);
      list(el).querySelector<HTMLInputElement>('[data-index="0"] input')!.focus();
      key(document.activeElement!, "End");
      await until(() => (document.activeElement as HTMLElement).closest<HTMLElement>("[data-index]")?.dataset.index === String(N - 1));
      (document.activeElement as HTMLInputElement).click();
      await settle();
      expect(new FormData(form).getAll("f[tag]")).toEqual([`t${N - 1}`]);
      window.scrollTo(0, 0);
    });

    test("the focused option stays rendered when the page scrolls away from it", async () => {
      const el = await fixture<TcFacetSidebar>(html`<tc-facet-sidebar .facets=${LONG}></tc-facet-sidebar>`);
      await expand(el);
      const first = list(el).querySelector<HTMLInputElement>('[data-index="0"] input')!;
      first.focus();
      const row = list(el).querySelector<HTMLElement>(".ui-fct__option")!.offsetHeight;
      window.scrollTo(0, list(el).getBoundingClientRect().top + window.scrollY + 3000 * row);
      await expect.poll(() => has(el, 3000), { timeout: 3000 }).toBe(true);
      await settle();
      expect(document.activeElement).toBe(first);
      expect(first.isConnected).toBe(true);
      expect(Math.abs(list(el).scrollHeight - N * row)).toBeLessThan(row * 3);
      window.scrollTo(0, 0);
    });
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe (${theme}): one-line chips with “+N”, hints and hidden inputs in both looks`, async () => {
      const many: FacetValues = { kind: ["doc", "note"], prog: ["coral", "kelp", "seagrass"] };
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base); width: 260px">
        <tc-facet-sidebar name="a" hints .facets=${FACETS} .value=${many}></tc-facet-sidebar>
        <tc-facet-sidebar look="clean" name="b" hints .facets=${FACETS} .value=${many}></tc-facet-sidebar>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
});
