/*
 * <tc-record-list> in real browsers: rows with icons, avatars, masked values, meta, amounts and statuses; groups;
 * the stats strip; the header's total or counts by status; revealing values; Copy, the page's actions and Open; the
 * roving keyboard across groups; single selection as a listbox; sort, filter chips, limit and View all; the React
 * wrapper; and axe in both looks and both themes. (It replaced account, asset, document, contact, place and watch lists.)
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/record-list";
import { maskValue } from "../../src/elements/record-list";
import type {
  RecordActionEvent,
  RecordCopy,
  RecordFilterChange,
  RecordGroup,
  RecordItem,
  RecordOpen,
  RecordRevealedChange,
  RecordSelectedChange,
  RecordStat,
  RecordStatus,
  TcRecordList,
} from "../../src/elements/record-list";
import { RecordList } from "../../src/elements/react/record-list";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

/* Assets in groups, as Asset List showed them */
const GROUPS: RecordGroup[] = [
  { id: "v", label: "Vehicles" },
  { id: "empty", label: "Boats" },
  { id: "d", label: "Devices" },
];
const ASSETS: RecordItem[] = [
  { id: "car", group: "v", icon: "car", title: "Audi A6", value: "AB-441-KX", valueLabel: "Plate", meta: ["Black · 2023"], note: "Registered to customer", status: "confirmed" },
  { id: "bike", group: "v", icon: "motorcycle", title: "BMW R1250", status: "suspected" },
  { id: "phone", group: "d", icon: "smartphone", title: "iPhone 15", value: "356938035643809", valueLabel: "IMEI", status: "in-analysis" },
  { id: "key", group: "d", icon: "drive", title: "USB key", value: "A1", status: "custom" },
];
const ASSET_STATUSES: Record<string, RecordStatus> = {
  confirmed: { label: "Confirmed", tone: "success" },
  suspected: { label: "Suspected", tone: "warning" },
  "in-analysis": { label: "In analysis", tone: "info" },
};

/* Accounts with IBANs, amounts and stats, as Account List showed them */
const ACCOUNTS: RecordItem[] = [
  { id: "op", icon: "bank-card", title: "Banque Rhône", subtitle: "Lyon, France", meta: ["Business operating"], value: "FR7630006000011234567890189", valueLabel: "Identifier", mask: "iban", status: "flagged", amount: { value: 298000, label: "Flagged · 90 days" }, note: "New payee" },
  { id: "pc", icon: "bank-card", title: "Crédit Saône", value: "FR7614508000400556677881234", valueLabel: "Identifier", mask: "iban", status: "active" },
  { id: "short", icon: "bank-card", title: "Petty", value: "1234", status: "review" },
  { id: "x", icon: "bank-card", title: "Limassol Trust", status: "frozen" },
];
const STATS: RecordStat[] = [
  { id: "vol", label: "Flagged volume", value: "€428K", detail: "last 90 days" },
  { id: "n", label: "Linked accounts", value: "4" },
];

/* Contact points, as Contact Channels showed them */
const CHANNELS: RecordItem[] = [
  { id: "e1", group: "email", icon: "email", title: "Primary email", value: "elena@example.com", valueLabel: "Email", mask: "email", status: "verified" },
  { id: "p1", group: "phone", icon: "phone", title: "Primary phone", value: "+34 612 448 107", valueLabel: "Phone", mask: "phone", status: "verified", actions: [{ id: "call", label: "Call" }] },
  { id: "a1", group: "address", icon: "pin", title: "Home", value: "Calle de la Luna 14, Madrid", valueLabel: "Address", mask: "address", status: "flagged" },
];

/* A watchlist, as Watchlist showed it: risks as statuses, in order */
const RISKS: Record<string, RecordStatus> = {
  critical: { label: "Critical", tone: "danger" },
  elevated: { label: "Elevated", tone: "warning" },
  guarded: { label: "Guarded", tone: "info" },
  low: { label: "Low", tone: "neutral" },
};
const WATCH: RecordItem[] = [
  { id: "c", title: "Ravi Menon", meta: ["CUS-2210", "Chargebacks"], status: "elevated", avatar: {} },
  { id: "a", title: "Northwind Traders", meta: ["MER-4471"], status: "critical", avatar: { shape: "square" } },
  { id: "d", title: "Mia Lindqvist", status: "low", avatar: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" } },
  { id: "b", title: "Dana Okafor", meta: ["CUS-0098"], status: "critical", avatar: {} },
];

const rowOf = (el: Element, id: string) => el.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
const text = (n: Element | null) => n!.textContent!.replace(/\s+/g, " ").trim();
const titles = (el: Element) => [...el.querySelectorAll(".ui-rcl__name")].map((n) => n.textContent);
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const makeAssets = (look: "standard" | "clean" = "standard") =>
  fixture<TcRecordList>(html`<tc-record-list look=${look} heading="Assets" noun="asset" description="Review." .groups=${GROUPS} .records=${ASSETS} .statuses=${ASSET_STATUSES}></tc-record-list>`);
const makeAccounts = () => fixture<TcRecordList>(html`<tc-record-list heading="Linked accounts" noun="account" open-label="View" .records=${ACCOUNTS} .stats=${STATS}></tc-record-list>`);

describe("tc-record-list", () => {
  test("masking by kind keeps just enough to recognise the value", () => {
    expect(maskValue("tail", "AB-441-KX")).toBe("•••• 1-KX");
    expect(maskValue("iban", "FR7630006000011234567890189")).toBe("FR76 •••• 0189");
    expect(maskValue("email", "elena@example.com")).toBe("e••••@example.com");
    expect(maskValue("phone", "+34 612 448 107")).toBe("•••• •• 07");
    expect(maskValue("address", "Calle de la Luna 14, Madrid")).toBe("••••, Madrid");
    expect(maskValue("handle", "@elena")).toBe("@••••");
  });

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: groups with headers and counts, empty groups left out, a row per record with its details and status`, async () => {
      const el = await makeAssets(look);
      expect(el.dataset.ui).toBe("rcl");
      expect(el.dataset.look).toBe(look);
      expect([...el.querySelectorAll(".ui-rcl__group-head")].map(text)).toEqual(["Vehicles2 assets", "Devices2 assets"]);
      expect(text(el.querySelector(".ui-rcl__total"))).toBe("4 assets");
      const car = rowOf(el, "car");
      expect(car.querySelector(".ui-rcl__name")!.textContent).toBe("Audi A6");
      expect(car.querySelector(".ui-rcl__icon svg")).toBeTruthy();
      expect(car.querySelector(".ui-rcl__meta-item")!.textContent).toBe("Black · 2023");
      expect(car.querySelector(".ui-rcl__note")!.textContent).toBe("Registered to customer");
      expect(text(car.querySelector(".ui-rcl__pill"))).toBe("Confirmed");
      expect(text(rowOf(el, "phone").querySelector(".ui-rcl__pill"))).toBe("In analysis");
      // A status the element doesn't know is named from its key, in a neutral tone
      expect(text(rowOf(el, "key").querySelector(".ui-rcl__pill"))).toBe("Custom");
      expect(rowOf(el, "key").dataset.tone).toBe("neutral");
      // One tab stop across all groups: the first row's Open
      expect(el.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
      expect(car.querySelector(".ui-rcl__open")!.getAttribute("tabindex")).toBe("0");
    });
  }

  test("values are masked until revealed; a reveal is cancelable and announced; masked off shows everything", async () => {
    const el = await makeAssets();
    const value = () => rowOf(el, "car").querySelector(".ui-rcl__value")!;
    expect(text(value())).toBe("Plate •••• 1-KXending 1-KX, hidden");
    // Too short to mask: no reveal button
    expect(rowOf(el, "key").querySelector(".ui-rcl__reveal")).toBeNull();
    const seen: RecordRevealedChange[] = [];
    el.addEventListener("tc-revealed-change", (e) => seen.push((e as CustomEvent<RecordRevealedChange>).detail));
    const reveal = rowOf(el, "car").querySelector<HTMLButtonElement>(".ui-rcl__reveal")!;
    expect(reveal.getAttribute("aria-label")).toBe("Show plate, Audi A6");
    reveal.click();
    await settle();
    expect(text(value())).toBe("Plate AB-441-KX");
    expect(reveal.getAttribute("aria-pressed")).toBe("true");
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Audi A6 plate shown");
    reveal.click();
    await settle();
    expect(value().hasAttribute("data-masked")).toBe(true);
    expect(seen).toEqual([
      { revealed: ["car"], id: "car", shown: true },
      { revealed: [], id: "car", shown: false },
    ]);
    el.addEventListener("tc-revealed-change", (e) => e.preventDefault());
    reveal.click();
    await settle();
    expect(el.revealed).toEqual([]);
    el.revealed = ["phone"];
    await settle();
    expect(text(rowOf(el, "phone").querySelector(".ui-rcl__value"))).toBe("IMEI 356938035643809");
    el.masked = false;
    await settle();
    expect(text(value())).toBe("Plate AB-441-KX");
    expect(el.querySelector(".ui-rcl__reveal")).toBeNull();
  });

  test("IBAN-style values, amounts, the stats strip and Open with a renamed label", async () => {
    const el = await makeAccounts();
    const op = rowOf(el, "op");
    expect(op.querySelector(".ui-rcl__title")!.textContent).toBe("Banque Rhône · Lyon, France");
    expect(op.querySelector('.ui-rcl__value [aria-hidden="true"]')!.textContent).toBe("FR76 •••• 0189");
    expect(op.querySelector(".ui-rcl__amount-value")!.textContent).toBe(new Intl.NumberFormat(undefined, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(298000));
    expect(op.querySelector(".ui-rcl__amount-label")!.textContent).toBe("Flagged · 90 days");
    expect(text(el.querySelector(".ui-rcl__total"))).toBe("4 accounts");
    op.querySelector<HTMLButtonElement>(".ui-rcl__reveal")!.click();
    await settle();
    expect(text(op.querySelector(".ui-rcl__value"))).toBe("Identifier FR76 3000 6000 0112 3456 7890 189");
    const stats = [...el.querySelectorAll(".ui-rcl__stat")];
    expect(stats.map((s) => [s.querySelector("dt")!.textContent, s.querySelector(".ui-rcl__stat-value")!.textContent])).toEqual([
      ["Flagged volume", "€428K"],
      ["Linked accounts", "4"],
    ]);
    expect(stats[0].querySelector(".ui-rcl__stat-detail")!.textContent).toBe("last 90 days");
    const opened: RecordOpen[] = [];
    el.addEventListener("tc-open", (e) => opened.push((e as CustomEvent<RecordOpen>).detail));
    const view = rowOf(el, "x").querySelector<HTMLButtonElement>(".ui-rcl__open")!;
    expect(view.getAttribute("aria-label")).toBe("View Limassol Trust");
    expect(text(view)).toBe("View");
    view.click();
    expect(opened.map((o) => o.record.id)).toEqual(["x"]);
    el.stats = [];
    el.openLabel = "";
    await settle();
    expect(el.querySelector(".ui-rcl__stats")).toBeNull();
    expect(el.querySelector(".ui-rcl__open")).toBeNull();
  });

  test("statuses: default names and tones, a mark in each pill; renamed; counts by status in the header", async () => {
    const el = await makeAccounts();
    const pill = (id: string) => rowOf(el, id).querySelector<HTMLElement>(".ui-rcl__pill")!;
    expect(["op", "pc", "short", "x"].map((id) => [pill(id).dataset.tone, text(pill(id))])).toEqual([
      ["warning", "Flagged"],
      ["info", "Active"],
      ["warning", "Under review"],
      ["neutral", "Frozen"],
    ]);
    expect(pill("op").querySelector("svg")).toBeTruthy();
    el.statuses = { frozen: { label: "Frozen by court order", tone: "danger" } };
    el.statusCounts = true;
    await settle();
    expect([pill("x").dataset.tone, text(pill("x"))]).toEqual(["danger", "Frozen by court order"]);
    expect(el.querySelector(".ui-rcl__total")).toBeNull();
    expect([...el.querySelectorAll(".ui-rcl__count")].map(text)).toEqual(["1 Flagged", "1 Active", "1 Under review", "1 Frozen by court order"]);
  });

  test("Copy appears once a value is shown and is cancelable; the page's and the row's actions fire tc-action", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const el = await fixture<TcRecordList>(html`<tc-record-list copyable open-label="" .records=${CHANNELS} .actions=${[{ id: "message", label: "Message" }]}></tc-record-list>`);
    expect(el.querySelector(".ui-rcl__copy")).toBeNull();
    expect(text(rowOf(el, "e1").querySelector(".ui-rcl__value"))).toBe("Email e••••@example.comat example.com, hidden");
    rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__reveal")!.click();
    await settle();
    const copies: RecordCopy[] = [];
    el.addEventListener("tc-copy", (e) => copies.push((e as CustomEvent<RecordCopy>).detail));
    const copy = rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__copy")!;
    expect(copy.getAttribute("aria-label")).toBe("Copy email, Primary email");
    copy.click();
    await expect.poll(() => rowOf(el, "e1").querySelector(".ui-rcl__copy")!.getAttribute("aria-label")).toBe("Copied email, Primary email");
    expect(write).toHaveBeenCalledWith("elena@example.com");
    expect(copies.map((c) => c.text)).toEqual(["elena@example.com"]);
    el.addEventListener("tc-copy", (e) => e.preventDefault());
    write.mockClear();
    rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__copy")!.click();
    await settle();
    expect(write).not.toHaveBeenCalled();
    const seen: RecordActionEvent[] = [];
    el.addEventListener("tc-action", (e) => seen.push((e as CustomEvent<RecordActionEvent>).detail));
    expect([...rowOf(el, "p1").querySelectorAll(".ui-rcl__action")].map((b) => b.getAttribute("aria-label"))).toEqual(["Message, Primary phone", "Call, Primary phone"]);
    rowOf(el, "a1").querySelector<HTMLButtonElement>(".ui-rcl__action")!.click();
    rowOf(el, "p1").querySelectorAll<HTMLButtonElement>(".ui-rcl__action")[1].click();
    expect(seen.map((s) => [s.action, s.record!.id])).toEqual([
      ["message", "a1"],
      ["call", "p1"],
    ]);
  });

  test("keyboard: ↑ ↓ move between rows across groups, ← → between a row's buttons, Home / End to the ends", async () => {
    const el = await makeAssets();
    const at = () => document.activeElement?.getAttribute("data-at");
    el.querySelector<HTMLElement>('[data-at="0:open"]')!.focus();
    const press = async (k: string) => {
      key(document.activeElement!, k);
      await expect.poll(() => el.querySelectorAll('button[tabindex="0"]').length).toBe(1);
      await settle();
    };
    await press("ArrowLeft");
    expect(at()).toBe("0:reveal");
    await press("ArrowDown");
    // The motorcycle has no value: the move lands on its Open
    expect(at()).toBe("1:open");
    await press("ArrowDown");
    expect(at()).toBe("2:open");
    await press("ArrowLeft");
    expect(at()).toBe("2:reveal");
    await press("End");
    expect(at()).toBe("3:open");
    await press("Home");
    expect(at()).toBe("0:open");
    await press("ArrowRight");
    expect(at()).toBe("0:open");
  });

  test("selectable: a listbox; a click picks, again clears; Enter / Space / Escape; cancelable; a vanished pick clears", async () => {
    const el = await fixture<TcRecordList>(html`<tc-record-list selectable heading="Places" .records=${WATCH}></tc-record-list>`);
    const box = el.querySelector('[role="listbox"]')!;
    expect(document.getElementById(box.getAttribute("aria-labelledby")!)!.textContent).toBe("Places");
    expect(box.querySelectorAll('[role="option"]')).toHaveLength(4);
    expect(el.querySelector("button")).toBeNull();
    const opt = (id: string) => rowOf(el, id);
    const seen: [string | null, string | undefined][] = [];
    el.addEventListener("tc-selected-change", (e) => {
      const d = (e as CustomEvent<RecordSelectedChange>).detail;
      seen.push([d.selected, d.record?.title]);
    });
    opt("a").click();
    await settle();
    expect(opt("a").getAttribute("aria-selected")).toBe("true");
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Northwind Traders selected");
    opt("a").click();
    await settle();
    expect(el.selected).toBeNull();
    el.addEventListener("tc-selected-change", (e) => e.preventDefault(), { once: true });
    opt("c").click();
    await settle();
    expect(el.selected).toBeNull();
    expect(seen).toEqual([
      ["a", "Northwind Traders"],
      [null, undefined],
      ["c", "Ravi Menon"],
    ]);
    // Keyboard
    opt("c").focus();
    const at = () => document.activeElement?.getAttribute("data-rec");
    const press = async (k: string) => {
      key(document.activeElement!, k);
      await expect.poll(() => el.querySelectorAll('[role="option"][tabindex="0"]').length).toBe(1);
      await settle();
    };
    await press("ArrowDown");
    expect(at()).toBe("a");
    await press("End");
    expect(at()).toBe("b");
    await press("Home");
    expect(at()).toBe("c");
    await press("ArrowDown");
    await press(" ");
    expect(el.selected).toBe("a");
    await press("Escape");
    expect(el.selected).toBeNull();
    await press("Enter");
    expect(el.selected).toBe("a");
    el.records = WATCH.filter((w) => w.id !== "a");
    await settle();
    expect(el.selected).toBeNull();
  });

  test("avatars: initials or a picture, round or square; sort by status (the statuses' order) or title; limit", async () => {
    const el = await fixture<TcRecordList>(html`<tc-record-list sort="status" open-label="" .records=${WATCH} .statuses=${RISKS}></tc-record-list>`);
    expect(titles(el)).toEqual(["Dana Okafor", "Northwind Traders", "Ravi Menon", "Mia Lindqvist"]);
    const a = rowOf(el, "a").querySelector(".ui-rcl__avatar")!;
    expect(a.textContent!.trim()).toBe("NT");
    expect(a.getAttribute("data-shape")).toBe("square");
    expect(rowOf(el, "d").querySelector("img")!.getAttribute("alt")).toBe("");
    expect(rowOf(el, "d").querySelector(".ui-rcl__meta")).toBeNull();
    el.sort = "title";
    await settle();
    expect(titles(el)).toEqual(["Dana Okafor", "Mia Lindqvist", "Northwind Traders", "Ravi Menon"]);
    el.sort = "none";
    el.limit = 2;
    await settle();
    expect(titles(el)).toEqual(["Ravi Menon", "Northwind Traders"]);
    // The total is what the filter holds, not what the limit shows
    expect(text(el.querySelector(".ui-rcl__total"))).toBe("4 records");
  });

  test("filters: All and each status with rows, with counts; choosing one fires tc-filter-change and narrows the list", async () => {
    const el = await fixture<TcRecordList>(html`<tc-record-list filters sort="status" .records=${WATCH} .statuses=${RISKS}></tc-record-list>`);
    const seen: RecordFilterChange[] = [];
    el.addEventListener("tc-filter-change", (e) => seen.push((e as CustomEvent<RecordFilterChange>).detail));
    const buttons = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-rcl__filter")];
    expect(buttons().map((b) => b.textContent!.replace(/\s+/g, ""))).toEqual(["All4", "Critical2", "Elevated1", "Low1"]);
    expect(el.querySelector(".ui-rcl__filters")!.getAttribute("aria-label")).toBe("Filter by status");
    expect(buttons()[0].getAttribute("aria-pressed")).toBe("true");
    buttons()[1].click();
    await settle();
    expect(el.filter).toBe("critical");
    expect(titles(el)).toEqual(["Dana Okafor", "Northwind Traders"]);
    expect(el.querySelector(".ui-rcl__total-n")!.textContent).toBe("2");
    el.addEventListener("tc-filter-change", (e) => e.preventDefault(), { once: true });
    buttons()[0].click();
    await settle();
    expect(el.filter).toBe("critical");
    expect(seen.map((s) => s.filter)).toEqual(["critical", "all"]);
    // A filter whose status has no rows left goes back to All
    el.records = WATCH.filter((i) => i.status !== "critical");
    await settle();
    expect(el.filter).toBe("all");
  });

  test("View all fires tc-action; an empty list says so, with no total", async () => {
    const el = await fixture<TcRecordList>(html`<tc-record-list view-all="View all" .records=${WATCH}></tc-record-list>`);
    const actions: RecordActionEvent[] = [];
    el.addEventListener("tc-action", (e) => actions.push((e as CustomEvent<RecordActionEvent>).detail));
    el.querySelector<HTMLButtonElement>(".ui-rcl__all")!.click();
    expect(actions).toEqual([{ action: "view-all" }]);
    el.records = [];
    el.empty = "Nothing on the watchlist.";
    await settle();
    expect(el.querySelector(".ui-rcl__all")).toBeNull();
    expect(el.querySelector(".ui-rcl__total")).toBeNull();
    expect(el.querySelector(".ui-rcl__empty")!.textContent).toBe("Nothing on the watchlist.");
  });

  test("React wrapper: uncontrolled reveals and filter survive re-renders; onOpen, onAction, onViewAll; onCopyValue can stop a copy", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: unknown[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(RecordList, {
        title: "Fleet",
        records: [...ASSETS, ...CHANNELS],
        filters: true,
        copyable: true,
        viewAll: "View all",
        actions: [{ id: "flag", label: "Flag" }],
        onFilterChange: (f: string) => void seen.push(`filter ${f}`),
        onOpen: (r: RecordItem) => void seen.push(`open ${r.id}`),
        onAction: (a: string, r: RecordItem) => void seen.push(`${a} ${r.id}`),
        onViewAll: () => void seen.push("all"),
        onCopyValue: () => false,
        "data-n": n,
      } as React.ComponentProps<typeof RecordList>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-record-list")!;
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Fleet");
    rowOf(el, "car").querySelector<HTMLButtonElement>(".ui-rcl__reveal")!.click();
    el.querySelector<HTMLButtonElement>('[data-filter="verified"]')!.click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(el.revealed).toEqual(["car"]);
    expect(el.filter).toBe("verified");
    rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__open")!.click();
    rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__action")!.click();
    el.querySelector<HTMLButtonElement>(".ui-rcl__all")!.click();
    el.masked = false;
    await settle();
    rowOf(el, "e1").querySelector<HTMLButtonElement>(".ui-rcl__copy")!.click();
    await settle();
    expect(write).not.toHaveBeenCalled();
    expect(seen).toEqual(["filter verified", "open e1", "flag e1", "all"]);
    await act(async () => root.unmount());
  });

  test("React wrapper: controlled revealed and selected stay until the parent changes them", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const asked: unknown[] = [];
    await act(async () =>
      root.render(React.createElement(RecordList, { records: ASSETS, revealed: [], onRevealedChange: (r) => void asked.push(r) })),
    );
    await settle();
    const el = host.querySelector("tc-record-list")!;
    rowOf(el, "car").querySelector<HTMLButtonElement>(".ui-rcl__reveal")!.click();
    await settle();
    expect(asked).toEqual([["car"]]);
    expect(el.revealed).toEqual([]);
    await act(async () => root.unmount());
    const host2 = document.createElement("div");
    document.body.append(host2);
    const root2 = createRoot(host2);
    await act(async () =>
      root2.render(React.createElement(RecordList, { selectable: true, records: WATCH, selected: null, onSelectedChange: (s, r) => void asked.push([s, r?.title]) })),
    );
    await settle();
    const el2 = host2.querySelector("tc-record-list")!;
    rowOf(el2, "b").click();
    await settle();
    expect(el2.selected).toBeNull();
    expect(asked.at(-1)).toEqual(["b", "Dana Okafor"]);
    await act(async () => root2.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-record-list description="Review." .groups=${GROUPS} .records=${ASSETS} .revealed=${["phone"]} .statuses=${ASSET_STATUSES}></tc-record-list>
        <tc-record-list look="clean" status-counts open-label="View" .records=${ACCOUNTS} .stats=${STATS}></tc-record-list>
        <tc-record-list copyable .records=${CHANNELS} .revealed=${["e1"]} .actions=${[{ id: "message", label: "Message" }]}></tc-record-list>
        <tc-record-list selectable filters view-all="View all" .records=${WATCH} .statuses=${RISKS} .selected=${"a"}></tc-record-list>
        <tc-record-list look="clean" selectable .groups=${GROUPS} .records=${ASSETS}></tc-record-list>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
