/*
 * <tc-org-chart> in real browsers: the tree and its default branches, folding, the tree pattern's keys, search,
 * picking with the strip, zoom, the outline layout, odd data (a forest, a missing manager, a loop), controlled use, the
 * React wrapper and axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/org-chart";
import type { OrgChartEscalation, OrgChartExpandedChange, OrgChartPerson, OrgChartSelectedChange, TcOrgChart } from "../../src/elements/org-chart";
import { OrgChart } from "../../src/elements/react/org-chart";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const PEOPLE: OrgChartPerson[] = [
  { id: "dir", name: "Ines Okafor", title: "Director", team: "Leadership" },
  { id: "res", name: "Tomás Reyes", title: "Head of Research", team: "Research", manager: "dir" },
  { id: "ops", name: "Mira Lindqvist", title: "Head of Operations", team: "Operations", manager: "dir" },
  { id: "r1", name: "Hana Sato", title: "Principal scientist", team: "Coastal ecology", manager: "res" },
  { id: "r2", name: "Elif Demir", title: "Senior scientist", team: "Coastal ecology", manager: "r1", status: "away" },
  { id: "r3", name: "Open role", title: "Postdoctoral fellow", team: "Coastal ecology", manager: "r1", status: "vacant" },
  { id: "o1", name: "Samuel Brooks", title: "Facilities lead", team: "Facilities", manager: "ops" },
];

const make = (look = "standard", people = PEOPLE) => fixture<TcOrgChart>(html`<tc-org-chart look=${look} heading="Institute" .people=${people}></tc-org-chart>`);
const items = (el: Element) => [...el.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const ids = (el: Element) => items(el).map((i) => i.dataset.id);
const item = (el: Element, id: string) => el.querySelector<HTMLElement>(`[role="treeitem"][data-id="${id}"]`)!;
const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const search = async (el: Element, q: string) => {
  const input = el.querySelector<HTMLInputElement>(".ui-org__search-input")!;
  input.value = q;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  return input;
};

describe("tc-org-chart", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a tree named by the heading, the top and one level open, one tab stop, people counted`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("org");
      expect(el.dataset.look).toBe(look);
      const tree = el.querySelector('[role="tree"]')!;
      expect(tree.getAttribute("aria-labelledby")).toBe(el.querySelector(".tc-head__title")!.id);
      expect(ids(el)).toEqual(["dir", "res", "ops"]);
      expect(item(el, "dir").getAttribute("aria-expanded")).toBe("true");
      expect(item(el, "res").getAttribute("aria-expanded")).toBe("false");
      expect(item(el, "res").getAttribute("aria-level")).toBe("2");
      expect(item(el, "ops").getAttribute("aria-posinset")).toBe("2");
      expect(item(el, "ops").getAttribute("aria-setsize")).toBe("2");
      expect(items(el).filter((i) => i.tabIndex === 0)).toHaveLength(1);
      expect(text(el.querySelector(".tc-head__sub"))).toBe("6 people · 1 open role");
      expect(text(item(el, "res").querySelector(".ui-org__fold"))).toBe("1 report · 3 in all");
    });
  }

  test("fold and open: the reports button and a cancelable tc-expanded-change", async () => {
    const el = await make();
    const seen: OrgChartExpandedChange[] = [];
    el.addEventListener("tc-expanded-change", (e) => seen.push((e as CustomEvent<OrgChartExpandedChange>).detail));
    item(el, "res").querySelector<HTMLButtonElement>(".ui-org__fold")!.click();
    await settle();
    expect(ids(el)).toEqual(["dir", "res", "r1", "ops"]);
    expect(seen[0]).toEqual({ expanded: ["dir", "res"], id: "res", open: true });
    // Vacant and away read as such
    item(el, "r1").querySelector<HTMLButtonElement>(".ui-org__fold")!.click();
    await settle();
    expect(text(item(el, "r3").querySelector(".ui-org__who"))).toBe("Open role, vacant Postdoctoral fellow Coastal ecology");
    expect(item(el, "r3").hasAttribute("data-vacant")).toBe(true);
    expect(text(item(el, "r2").querySelector(".ui-org__away"))).toBe("Away");
    el.addEventListener("tc-expanded-change", (e) => e.preventDefault(), { once: true });
    item(el, "dir").querySelector<HTMLButtonElement>(".ui-org__fold")!.click();
    await settle();
    expect(item(el, "dir").getAttribute("aria-expanded")).toBe("true");
  });

  test("keys: ↓ ↑, → opens then goes to the first report, ← folds then goes to the manager, Home / End, *", async () => {
    const el = await make();
    item(el, "dir").focus();
    key(item(el, "dir"), "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(item(el, "res"));
    key(item(el, "res"), "ArrowRight");
    await settle();
    expect(item(el, "res").getAttribute("aria-expanded")).toBe("true");
    key(item(el, "res"), "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(item(el, "r1"));
    key(item(el, "r1"), "ArrowLeft");
    await settle();
    expect(document.activeElement).toBe(item(el, "res"));
    key(item(el, "res"), "ArrowLeft");
    await settle();
    expect(item(el, "res").getAttribute("aria-expanded")).toBe("false");
    key(item(el, "res"), "End");
    await settle();
    expect(document.activeElement).toBe(item(el, "ops"));
    key(item(el, "ops"), "*");
    await settle();
    expect(item(el, "res").getAttribute("aria-expanded")).toBe("true");
    expect(item(el, "ops").getAttribute("aria-expanded")).toBe("true");
    key(item(el, "ops"), "Home");
    await settle();
    expect(document.activeElement).toBe(item(el, "dir"));
    expect(items(el).filter((i) => i.tabIndex === 0)).toEqual([item(el, "dir")]);
  });

  test("search: marks and counts matches, opens the way to them, Enter steps through, Escape clears", async () => {
    const el = await make();
    const input = await search(el, "coastal");
    expect(text(el.querySelector(".ui-org__count"))).toBe("3 matches");
    expect(ids(el)).toContain("r2");
    expect(items(el).filter((i) => i.hasAttribute("data-match")).map((i) => i.dataset.id)).toEqual(["r1", "r2", "r3"]);
    expect(el.querySelectorAll(".ui-org__mark").length).toBeGreaterThanOrEqual(3);
    key(input, "Enter");
    await settle();
    expect(text(el.querySelector(".ui-org__count"))).toBe("1 of 3 matches");
    expect(item(el, "r1").hasAttribute("data-current")).toBe(true);
    key(input, "Escape");
    await settle();
    expect(el.filter).toBe("");
    expect(ids(el)).toEqual(["dir", "res", "ops"]);
    await search(el, "zzz");
    expect(text(el.querySelector(".ui-org__count"))).toBe("No matches");
  });

  test("pick: Enter or a click, the strip with manager and reports, chips move there; prevented, it stays", async () => {
    const el = await make();
    const seen: OrgChartSelectedChange[] = [];
    el.addEventListener("tc-selected-change", (e) => seen.push((e as CustomEvent<OrgChartSelectedChange>).detail));
    item(el, "res").focus();
    key(item(el, "res"), "Enter");
    await settle();
    expect(el.selected).toBe("res");
    expect(item(el, "res").getAttribute("aria-selected")).toBe("true");
    expect(seen[0].person!.name).toBe("Tomás Reyes");
    const strip = el.querySelector(".ui-org__strip")!;
    expect(strip.getAttribute("aria-label")).toBe("Tomás Reyes's place");
    const chips = [...strip.querySelectorAll<HTMLButtonElement>(".ui-org__chip")];
    expect(chips.map((c) => text(c.querySelector(":scope > span:last-child")))).toEqual(["Ines Okafor", "Hana Sato"]);
    chips[1].click();
    await settle();
    expect(el.selected).toBe("r1");
    expect(document.activeElement).toBe(item(el, "r1"));
    el.addEventListener("tc-selected-change", (e) => e.preventDefault(), { once: true });
    item(el, "dir").click();
    await settle();
    expect(el.selected).toBe("r1");
  });

  test("zoom in: the drawing's size settles – measuring it doesn't feed back into the zoom", async () => {
    const el = await make();
    el.layout = "tree";
    el.style.width = "900px";
    await settle();
    el.querySelectorAll<HTMLButtonElement>(".ui-org__tool")[1].click();
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await frames();
    await settle();
    const sizer = el.querySelector<HTMLElement>(".ui-org__sizer")!;
    const first = sizer.style.width;
    for (let i = 0; i < 4; i++) await frames();
    expect(sizer.style.width).toBe(first);
    expect(parseFloat(first)).toBeCloseTo(el.querySelector<HTMLElement>(".ui-org__tree")!.offsetWidth * 1.25, 0);
  });

  test("a strip chip opens every closed branch above them", async () => {
    const el = await make();
    el.expanded = [];
    el.selected = "r1";
    await settle();
    expect(ids(el)).toEqual(["dir"]);
    const chips = [...el.querySelectorAll<HTMLButtonElement>(".ui-org__strip .ui-org__chip")];
    expect(chips.map((c) => text(c.querySelector(":scope > span:last-child")))).toEqual(["Tomás Reyes", "Elif Demir", "Open role"]);
    chips[1].click();
    await settle();
    expect(el.selected).toBe("r2");
    expect(document.activeElement).toBe(item(el, "r2"));
    expect([...el.expanded!].sort()).toEqual(["dir", "r1", "res"]);
  });

  test("zoom: − and + step and stop at the ends; Fit; list layout is an outline without zoom", async () => {
    const el = await make();
    const [out, inn, fit] = [...el.querySelectorAll<HTMLButtonElement>(".ui-org__tool")];
    expect(text(el.querySelector(".ui-org__pct"))).toBe("100%");
    inn.click();
    await settle();
    expect(text(el.querySelector(".ui-org__pct"))).toBe("125%");
    expect(inn.disabled).toBe(true);
    for (let i = 0; i < 6; i++) out.click();
    await settle();
    expect(text(el.querySelector(".ui-org__pct"))).toBe("50%");
    expect(out.disabled).toBe(true);
    fit.click();
    await settle();
    expect(Number(text(el.querySelector(".ui-org__pct")).replace("%", ""))).toBeGreaterThanOrEqual(50);
    el.layout = "list";
    await settle();
    expect(getComputedStyle(el.querySelector(".ui-org__tree")!).display).toBe("block");
    expect(getComputedStyle(el.querySelector(".ui-org__zoom")!).display).toBe("none");
  });

  test("odd data: several roots, a manager not in the list, someone managing themselves, a loop, nobody", async () => {
    const el = await make("standard", [
      { id: "a", name: "Ana" },
      { id: "b", name: "Ben", manager: "ghost" },
      { id: "c", name: "Cy", manager: "c" },
      { id: "d", name: "Di", manager: "e" },
      { id: "e", name: "Ed", manager: "d" },
      { id: "a", name: "Ana again" },
    ]);
    // The loop is headed by whoever of it comes first; an id listed twice shows once
    expect(ids(el)).toEqual(["a", "b", "c", "d", "e"]);
    expect(item(el, "c").hasAttribute("aria-expanded")).toBe(false);
    // Searching into the loop, then folding it, finishes – and counts only who's there
    const input = await search(el, "Ed");
    expect(text(el.querySelector(".ui-org__count"))).toBe("1 match");
    item(el, "d").querySelector<HTMLButtonElement>(".ui-org__fold")!.click();
    await settle();
    expect(input.value).toBe("");
    expect(ids(el)).toEqual(["a", "b", "c", "d"]);
    const empty = await make("standard", []);
    expect(text(empty.querySelector(".ui-org__empty"))).toBe("No one to show yet.");
  });

  test("React wrapper: uncontrolled picks survive re-renders; controlled expanded stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const picks: (string | null)[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(OrgChart, { title: "Team", people: PEOPLE, onSelectedChange: (id) => void picks.push(id), "data-n": n } as React.ComponentProps<typeof OrgChart>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-org-chart")!;
    item(el, "ops").click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(item(el, "ops").getAttribute("aria-selected")).toBe("true");
    expect(picks).toEqual(["ops"]);
    await act(async () => root.render(React.createElement(OrgChart, { people: PEOPLE, expanded: ["dir"] })));
    await settle();
    const held = host.querySelector("tc-org-chart")!;
    item(held, "res").querySelector<HTMLButtonElement>(".ui-org__fold")!.click();
    await settle();
    expect(item(held, "res").getAttribute("aria-expanded")).toBe("false");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look, searching and with a pick`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-org-chart heading="Institute" selected="res" .people=${PEOPLE} .expanded=${["dir", "res", "r1"]}></tc-org-chart>
        <tc-org-chart look="clean" heading="Institute list" layout="list" filter="coastal" .people=${PEOPLE}></tc-org-chart>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});

describe("tc-org-chart: agents and escalations", () => {
  const MIXED: OrgChartPerson[] = [
    ...PEOPLE,
    { id: "ag", name: "Grant intake", kind: "agent", title: "Screens applications", manager: "ops", owner: "o1" },
    { id: "ag2", name: "Sorter", kind: "agent", manager: "ops", owner: "An outside vendor" },
  ];
  const ESC: OrgChartEscalation[] = [
    { from: "ag", to: "o1", reason: "Budgets over €250,000" },
    { from: "o1", to: "dir" },
    { from: "ag", to: "missing" },
  ];
  const open = ["dir", "ops", "res"];
  const mixed = (extra: Partial<TcOrgChart> = {}) =>
    fixture<TcOrgChart>(html`<tc-org-chart heading="Institute" .people=${MIXED} .escalations=${ESC} .expanded=${open} layout=${extra.layout ?? "tree"}></tc-org-chart>`);

  test("an agent gets the agent mark, an Agent tag, its owner, and says so to screen readers", async () => {
    const el = await mixed();
    const card = item(el, "ag");
    expect(card.hasAttribute("data-agent")).toBe(true);
    expect(card.querySelector(".ui-org__avatar[data-agent] svg")).toBeTruthy();
    expect(text(card.querySelector(".ui-org__kind"))).toBe("Agent");
    expect(text(card.querySelector(".ui-org__owner"))).toBe("Owner: Samuel Brooks");
    expect(text(card.querySelector(".ui-org__name"))).toBe("Grant intake, agent");
    expect(text(item(el, "ag2").querySelector(".ui-org__owner"))).toBe("Owner: An outside vendor");
    expect(item(el, "o1").hasAttribute("data-agent")).toBe(false);
    expect(text(el.querySelector(".tc-head__sub"))).toBe("6 people · 2 agents · 1 open role");
  });

  test("picking an agent: the strip says Agent and names the owner", async () => {
    const el = await mixed();
    item(el, "ag").click();
    await settle();
    expect(text(el.querySelector(".ui-org__strip"))).toContain("Agent");
    expect(text(el.querySelector(".ui-org__strip"))).toContain("Owner: Samuel Brooks");
  });

  test("escalations are listed in words with a legend; unknown ids are left out", async () => {
    const el = await mixed();
    const list = el.querySelector('.ui-org__esc-list[aria-label="Escalation paths"]')!;
    expect([...list.querySelectorAll("li")].map(text)).toEqual(["Grant intake escalates to Samuel Brooks: Budgets over €250,000", "Samuel Brooks escalates to Ines Okafor"]);
    expect(el.querySelector(".ui-org__legend")!.getAttribute("aria-hidden")).toBe("true");
    expect(text(el.querySelector(".ui-org__legend"))).toBe("Reports to Escalates to");
  });

  test("the arrows are drawn dashed between both cards while they show, and go when one is folded away", async () => {
    const el = await mixed();
    await expect.poll(() => el.querySelectorAll(".ui-org__wire").length).toBe(2);
    const wire = el.querySelector<SVGPathElement>('.ui-org__wire[data-key="ag>o1"]')!;
    expect(getComputedStyle(wire).strokeDasharray).not.toBe("none");
    expect(wire.querySelector("title")!.textContent).toBe("Grant intake escalates to Samuel Brooks: Budgets over €250,000");
    expect(el.querySelector(".ui-org__wires")!.getAttribute("aria-hidden")).toBe("true");
    // The path starts at the agent's card edge and ends beside Samuel's
    const canvas = el.querySelector(".ui-org__canvas")!.getBoundingClientRect();
    const a = item(el, "ag").getBoundingClientRect();
    const [x0, y0] = wire.getAttribute("d")!.match(/^M ([\d.-]+) ([\d.-]+)/)!.slice(1).map(Number);
    expect(Math.abs(y0 - ((a.top + a.bottom) / 2 - canvas.top))).toBeLessThan(1.5);
    expect(Math.min(Math.abs(x0 - (a.left - canvas.left)), Math.abs(x0 - (a.right - canvas.left)))).toBeLessThan(1.5);
    // Fold Operations: the agent and Samuel are hidden, so neither arrow has both ends showing
    el.expanded = ["dir", "res"];
    await expect.poll(() => [...el.querySelectorAll<SVGPathElement>(".ui-org__wire")].map((w) => w.dataset.key)).toEqual([]);
    // The words stay
    expect(el.querySelectorAll(".ui-org__esc-list li")).toHaveLength(2);
  });

  test("in the outline nothing is drawn and the paths show in words", async () => {
    const el = await mixed({ layout: "list" });
    await settle();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(el.querySelector(".ui-org__wire")).toBeNull();
    const list = el.querySelector<HTMLElement>(".ui-org__esc-list")!;
    expect(list.getBoundingClientRect().height).toBeGreaterThan(10);
    expect(getComputedStyle(el.querySelector(".ui-org__legend")!).display).toBe("none");
  });

  test("no escalations, no legend or arrows; old people without a kind are people", async () => {
    const el = await make();
    expect(el.querySelector(".ui-org__escalations")).toBeNull();
    expect(el.querySelector(".ui-org__wires")).toBeNull();
    expect(el.querySelector("[data-agent]")).toBeNull();
  });

  test("axe: agents and escalations in both looks and themes", async () => {
    for (const look of ["standard", "clean"]) {
      for (const scheme of ["light", "dark"]) {
        const wrap = await fixture<HTMLElement>(html`<div data-look=${look} style=${`color-scheme: ${scheme}; background: Canvas`}><tc-org-chart heading="Institute" layout="tree" .people=${MIXED} .escalations=${ESC} .expanded=${open} selected="ag"></tc-org-chart></div>`);
        await expect.poll(() => wrap.querySelectorAll(".ui-org__wire").length).toBe(2);
        await finish(wrap);
        const { violations } = await axe.run(wrap);
        expect(violations.map((v) => `${look} ${scheme} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
        wrap.remove();
      }
    }
  });
});
