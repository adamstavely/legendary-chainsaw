/*
 * <tc-nl-filter> in real browsers: chip words, reading words through a parser or the page, errors and Try again, the
 * editor, removing and clearing, Search as text instead, the toolbar's roving focus, controlled use, the React wrapper
 * and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/nl-filter";
import type { NlFilterField, NlFilterItem, NlFilterParser, NlFiltersChange, TcNlFilter } from "../../src/elements/nl-filter";
import { NlFilter } from "../../src/elements/react/nl-filter";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const FIELDS: NlFilterField[] = [
  { id: "status", label: "Status", type: "enum", options: [{ value: "open", label: "Open" }, { value: "funded", label: "Funded" }] },
  { id: "amount", label: "Amount", type: "number", prefix: "$" },
  { id: "updated", label: "Updated", type: "date" },
  { id: "lead", label: "Lead", type: "text" },
];
const START: NlFilterItem[] = [
  { id: "a", field: "status", op: "is", value: "open" },
  { id: "b", field: "amount", op: "gt", value: 50000 },
  { id: "c", field: "updated", op: "in-last", value: 7 },
  { id: "d", field: "", op: "contains", value: "dunes" },
];
const make = (look = "standard", filters = START) =>
  fixture<TcNlFilter>(html`<tc-nl-filter look=${look} heading="Grants" locale="en-US" .fields=${FIELDS} .filters=${filters}></tc-nl-filter>`);
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const chips = (el: Element) => [...el.querySelectorAll(".ui-nlf__chip-btn")].map((b) => text(b));
const chip = (el: Element, words: string) => [...el.querySelectorAll<HTMLButtonElement>(".ui-nlf__chip-btn")].find((b) => text(b) === words)!;
const button = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!;
const input = (el: Element) => el.querySelector<HTMLInputElement>(".ui-nlf__input")!;
const status = (el: Element) => text(el.querySelector('[role="status"]'));
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const search = async (el: TcNlFilter, words: string) => {
  input(el).value = words;
  input(el).dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  el.querySelector<HTMLFormElement>(".ui-nlf__search")!.requestSubmit();
  await settle();
};
const pick = async (select: Element, value: string) => {
  select.dispatchEvent(new CustomEvent("tc-value-change", { detail: { value }, bubbles: true }));
  await settle();
};
/** A parser the test resolves or rejects by hand */
function manual() {
  const calls: { query: string; signal: AbortSignal; current: NlFilterItem[]; resolve: (v: NlFilterItem[]) => void; reject: (e: unknown) => void }[] = [];
  const fn: NlFilterParser = (query, signal, current) => new Promise((resolve, reject) => calls.push({ query, signal, current, resolve, reject }));
  return { fn, calls };
}

describe("tc-nl-filter", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a search landmark, chips in words and one tab stop`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("nlf");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelector('[role="search"]')).not.toBeNull();
      expect(text(el.querySelector(`label[for="${input(el).id}"]`))).toBe("Describe what to find");
      expect(chips(el)).toEqual(["Status is Open", "Amount > $50,000", "Updated in the last 7 days", "contains “dunes”"]);
      expect(el.querySelector(".ui-nlf__chip:last-of-type")!.hasAttribute("data-free")).toBe(true);
      const bar = el.querySelector('[role="toolbar"]')!;
      expect(bar.getAttribute("aria-label")).toBe("Grants: 4 filters");
      const stops = [...bar.querySelectorAll("button")].filter((b) => b.tabIndex === 0);
      expect(stops).toHaveLength(1);
      expect(text(el.querySelector(".ui-nlf__count"))).toBe("4 filters");
      expect(el.querySelector(".ui-nlf__chip-x")!.getAttribute("aria-label")).toBe("Remove Status is Open");
    });
  }

  test("describe: dates, labels and operators", async () => {
    const el = await make();
    expect(el.describe({ field: "updated", op: "before", value: "2026-11-01" })).toBe("Updated before Nov 1, 2026");
    expect(el.describe({ field: "lead", op: "is-not", value: "Okafor" })).toBe("Lead is not “Okafor”");
    expect(el.describe({ field: "amount", op: "lte", value: 1200.5 })).toBe("Amount ≤ $1,200.5");
    expect(el.describe({ id: "x", field: "status", op: "is", value: "funded", label: "Already funded" })).toBe("Already funded");
  });

  test("Enter reads the words through the parser: Reading…, then chips and the Interpreted line", async () => {
    const el = await make("standard", []);
    const { fn, calls } = manual();
    el.parser = fn;
    const changes: NlFiltersChange[] = [];
    el.addEventListener("tc-filters-change", (e) => changes.push((e as CustomEvent<NlFiltersChange>).detail));
    await search(el, "open grants over $500 about kelp");
    expect(calls).toHaveLength(1);
    expect(calls[0].query).toBe("open grants over $500 about kelp");
    expect(calls[0].current).toEqual([]);
    expect(text(el.querySelector(".ui-nlf__go"))).toBe("Reading…");
    expect(el.querySelector('[role="search"]')!.getAttribute("aria-busy")).toBe("true");
    calls[0].resolve([
      { id: "", field: "status", op: "is", value: "open" },
      { id: "", field: "amount", op: "gt", value: 500 },
      { id: "", field: "", op: "contains", value: "kelp" },
    ]);
    await expect.poll(() => chips(el)).toEqual(["Status is Open", "Amount > $500", "contains “kelp”"]);
    expect(el.filters.every((f) => f.id)).toBe(true);
    expect(changes.map((c) => c.reason)).toEqual(["parse"]);
    expect(input(el).value).toBe("");
    expect(text(el.querySelector(".ui-nlf__interp"))).toBe("Interpreted open grants over $500 about kelp → 3 filters Search as text instead");
    expect(status(el)).toBe("3 filters");
  });

  test("a new Enter aborts the parse before it; a rejected parse shows the error with Try again", async () => {
    const el = await make("standard", []);
    const { fn, calls } = manual();
    el.parser = fn;
    await search(el, "open");
    await search(el, "funded");
    expect(calls[0].signal.aborted).toBe(true);
    calls[1].reject(new Error("down"));
    await expect.poll(() => text(el.querySelector(".ui-nlf__error"))).toBe("Couldn't read that search. Try again");
    expect(input(el).getAttribute("aria-describedby")).toBe(el.querySelector(".ui-nlf__error")!.id);
    button(el, "Try again").click();
    await settle();
    expect(calls).toHaveLength(3);
    expect(calls[2].query).toBe("funded");
    expect(el.querySelector(".ui-nlf__error")).toBeNull();
  });

  test("without a parser the words become a free-text chip; tc-parse prevented leaves it to the page", async () => {
    const el = await make("standard", []);
    await search(el, "salt marsh");
    expect(chips(el)).toEqual(["contains “salt marsh”"]);
    el.addEventListener("tc-parse", (e) => {
      e.preventDefault();
      el.pending = true;
    });
    await search(el, "funded");
    expect(chips(el)).toHaveLength(1);
    expect(el.querySelector<HTMLButtonElement>(".ui-nlf__go")!.disabled).toBe(true);
    el.filters = [{ id: "z", field: "status", op: "is", value: "funded" }];
    el.interpreted = "funded";
    await settle();
    expect(el.pending).toBe(false);
    expect(chips(el)).toEqual(["Status is Funded"]);
  });

  test("Search as text instead turns the chips back into the words", async () => {
    const el = await make();
    el.interpreted = "open grants over $50,000 about dunes";
    await settle();
    button(el, "Search as text instead").click();
    await settle();
    expect(chips(el)).toEqual(["contains “open grants over $50,000 about dunes”"]);
    expect(el.querySelector(".ui-nlf__interp")).toBeNull();
  });

  test("a chip opens its editor; changing field, condition and value then Apply edits it", async () => {
    const el = await make();
    const changes: NlFiltersChange[] = [];
    el.addEventListener("tc-filters-change", (e) => changes.push((e as CustomEvent<NlFiltersChange>).detail));
    const amount = chip(el, "Amount > $50,000");
    amount.click();
    await settle();
    const editor = el.querySelector(".ui-nlf__editor")!;
    expect(editor.getAttribute("role")).toBe("group");
    expect(amount.getAttribute("aria-expanded")).toBe("true");
    expect(amount.getAttribute("aria-controls")).toBe(editor.id);
    expect(text(el.querySelector(".ui-nlf__editor-title"))).toBe("Edit filter: Amount > $50,000");
    const [, cond] = editor.querySelectorAll("tc-select");
    await pick(cond, "lt");
    const value = el.querySelector<HTMLInputElement>(".ui-nlf__value-input")!;
    expect(value.type).toBe("number");
    value.value = "20000";
    value.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    key(value, "Enter");
    await settle();
    expect(chips(el)[1]).toBe("Amount < $20,000");
    expect(el.filters[1]).toEqual({ id: "b", field: "amount", op: "lt", value: 20000 });
    expect(changes.at(-1)!.reason).toBe("edit");
    expect(el.querySelector(".ui-nlf__editor")).toBeNull();
    await expect.poll(() => document.activeElement).toBe(chip(el, "Amount < $20,000"));
  });

  test("switching the field resets the condition and value; Esc cancels back to the chip", async () => {
    const el = await make();
    chip(el, "Status is Open").click();
    await settle();
    const [fieldSel] = el.querySelectorAll(".ui-nlf__editor tc-select");
    await pick(fieldSel, "lead");
    const value = el.querySelector<HTMLInputElement>(".ui-nlf__value-input")!;
    expect(value.type).toBe("text");
    expect(value.value).toBe("");
    expect(button(el, "Apply").disabled).toBe(true);
    key(value, "Escape");
    await settle();
    expect(el.querySelector(".ui-nlf__editor")).toBeNull();
    expect(chips(el)[0]).toBe("Status is Open");
    await expect.poll(() => document.activeElement).toBe(chip(el, "Status is Open"));
  });

  test("Add filter makes a new chip; Remove in the editor, × and Delete remove; Clear all clears", async () => {
    const el = await make();
    const reasons: string[] = [];
    el.addEventListener("tc-filters-change", (e) => reasons.push((e as CustomEvent<NlFiltersChange>).detail.reason));
    button(el, "Add filter").click();
    await settle();
    expect(text(el.querySelector(".ui-nlf__editor-title"))).toBe("New filter: Status is Open");
    expect(button(el, "Remove")).toBeUndefined();
    const [, , valueSel] = el.querySelectorAll(".ui-nlf__editor tc-select");
    await pick(valueSel, "funded");
    button(el, "Apply").click();
    await settle();
    expect(chips(el)).toHaveLength(5);
    expect(chips(el)[4]).toBe("Status is Funded");
    chip(el, "Status is Funded").click();
    await settle();
    button(el, "Remove").click();
    await settle();
    expect(chips(el)).toHaveLength(4);
    el.querySelector<HTMLButtonElement>(".ui-nlf__chip-x")!.click();
    await settle();
    expect(status(el)).toBe("Removed: Status is Open");
    key(chip(el, "Amount > $50,000"), "Delete");
    await settle();
    expect(chips(el)).toEqual(["Updated in the last 7 days", "contains “dunes”"]);
    await expect.poll(() => document.activeElement).toBe(chip(el, "Updated in the last 7 days"));
    button(el, "Clear all").click();
    await settle();
    expect(chips(el)).toEqual([]);
    expect(el.querySelector(".ui-nlf__clear")).toBeNull();
    expect(status(el)).toBe("Filters cleared");
    await expect.poll(() => document.activeElement).toBe(input(el));
    expect(reasons).toEqual(["add", "remove", "remove", "remove", "clear"]);
  });

  test("arrows, Home and End move the one tab stop along the chips", async () => {
    const el = await make();
    const items = () => [...el.querySelectorAll<HTMLElement>(".ui-nlf__toolbar [data-item]")];
    items()[0].focus();
    key(items()[0], "ArrowRight");
    await expect.poll(() => document.activeElement).toBe(items()[1]);
    key(items()[1], "End");
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-nlf__clear"));
    key(document.activeElement!, "ArrowRight");
    await expect.poll(() => document.activeElement).toBe(items()[0]);
    key(items()[0], "ArrowLeft");
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-nlf__clear"));
    key(document.activeElement!, "Home");
    await expect.poll(() => document.activeElement).toBe(items()[0]);
    expect(items().filter((b) => b.tabIndex === 0)).toEqual([items()[0]]);
  });

  test("tc-filters-change prevented keeps the filters", async () => {
    const el = await make();
    el.addEventListener("tc-filters-change", (e) => e.preventDefault());
    button(el, "Clear all").click();
    await settle();
    expect(chips(el)).toHaveLength(4);
    key(chip(el, "Status is Open"), "Delete");
    await settle();
    expect(el.filters).toEqual(START);
  });

  test("name adds a hidden input with the filters as JSON; disabled turns everything off", async () => {
    const el = await fixture<TcNlFilter>(html`<tc-nl-filter name="f" disabled .fields=${FIELDS} .filters=${START}></tc-nl-filter>`);
    expect(JSON.parse(el.querySelector<HTMLInputElement>('input[type="hidden"][name="f"]')!.value)).toEqual(START);
    expect(input(el).disabled).toBe(true);
    expect([...el.querySelectorAll<HTMLButtonElement>(".ui-nlf__toolbar button")].every((b) => b.disabled)).toBe(true);
  });

  test("React wrapper: controlled filters change only through the parent; parse feeds the chips", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const { fn, calls } = manual();
    const reported: string[] = [];
    let accept = false;
    function App() {
      const [filters, setFilters] = React.useState<NlFilterItem[]>(START);
      return React.createElement(NlFilter, {
        title: "Grants",
        fields: FIELDS,
        filters,
        locale: "en-US",
        parse: fn,
        onFiltersChange: (next: NlFilterItem[], reason: string) => {
          reported.push(reason);
          if (accept) setFilters(next);
        },
      });
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-nl-filter")!;
    expect(text(el.querySelector(".tc-head__title"))).toBe("Grants");
    button(el, "Clear all").click();
    await settle();
    expect(reported).toEqual(["clear"]);
    expect(chips(el)).toHaveLength(4);
    accept = true;
    await search(el, "funded");
    expect(calls[0].current).toHaveLength(4);
    await act(async () => calls[0].resolve([{ id: "n1", field: "status", op: "is", value: "funded" }]));
    await expect.poll(() => chips(el)).toEqual(["Status is Funded"]);
    expect(text(el.querySelector(".ui-nlf__interp q"))).toBe("funded");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-nl-filter heading="Grants" .fields=${FIELDS} .filters=${START} interpreted="open grants over $50,000"></tc-nl-filter>
        <tc-nl-filter look="clean" heading="Grants" .fields=${FIELDS} .filters=${START} error="Couldn't read that search."></tc-nl-filter>
      </div>`);
      const open = wrap.querySelector<HTMLButtonElement>(".ui-nlf__chip-btn")!;
      open.click();
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
