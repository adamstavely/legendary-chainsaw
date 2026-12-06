/*
 * <tc-commit-history> in real browsers: day headings, rows with checks, refs and hashes, merges that fold, picking two
 * to compare, open / copy / load more with their events, the grid's keys, narrow width, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/commit-history";
import type { CommitItem, TcCommitHistory } from "../../src/elements/commit-history";
import { CommitHistory } from "../../src/elements/react/commit-history";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

// 4 pm local time, so "today" and "yesterday" hold whatever the runner's time zone
const NOW = new Date(2026, 10, 12, 16, 0).getTime();
const H = 3_600_000;
const COMMITS: CommitItem[] = [
  { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate sensors", author: "Imani Okafor", time: NOW - 1.5 * H, checks: "running", refs: ["HEAD", "main"] },
  {
    sha: "4f2c9e1a7b3d8065c912",
    subject: "Merge branch 'feature/plot-maps'",
    author: "Tomás Herrera",
    time: NOW - 4 * H,
    checks: "passed",
    merge: {
      branch: "feature/plot-maps",
      commits: [
        { sha: "b7d0a3c94e1f62857a0d", subject: "Draw plot boundaries", author: "Tomás Herrera", time: NOW - 26 * H },
        { sha: "e15c8f20d9a47b3c6e81", subject: "Colour plots", author: "Tomás Herrera", time: NOW - 27 * H },
      ],
    },
  },
  { sha: "d83b5a1e6c0f9247d1a4", subject: "Fix nitrogen totals", body: "Missing readings were counted as zero.", author: "Lena Fischer", time: NOW - 25 * H, checks: "failed" },
  { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: NOW - 5 * 24 * H, checks: "passed", refs: ["v2.4.0"] },
];
const make = (look: "standard" | "clean" = "standard", extra: Partial<TcCommitHistory> = {}) =>
  fixture<TcCommitHistory>(html`<tc-commit-history look=${look} branch="main" .commits=${COMMITS} .now=${NOW} .hasMore=${!!extra.hasMore}></tc-commit-history>`);
const row = (el: Element, sha: string) => el.querySelector<HTMLElement>(`.ui-cmth__row[data-sha="${sha}"]`)!;
const shas = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-cmth__row[data-sha]")].map((r) => r.dataset.sha!.slice(0, 4));
const key = (target: Element, k: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));

describe("tc-commit-history", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a grid with day headings, rows, checks, refs and one tab stop`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("cmth");
      expect(el.dataset.look).toBe(look);
      const grid = el.querySelector('[role="grid"]')!;
      expect(grid.getAttribute("aria-labelledby")).toBe(el.querySelector(".tc-head__title")!.id);
      expect(el.querySelector(".tc-head__sub")!.textContent).toBe("main");
      expect([...el.querySelectorAll(".ui-cmth__day")].map((d) => d.textContent)).toEqual(["Today", "Yesterday", expect.any(String)]);
      expect(shas(el)).toEqual(["9c41", "4f2c", "d83b", "a2f9"]);
      const first = row(el, COMMITS[0].sha);
      expect([...first.querySelectorAll(".ui-cmth__ref")].map((r) => r.textContent)).toEqual(["HEAD", "main"]);
      expect(first.querySelector(".ui-cmth__checks")!.textContent).toContain("Checks running");
      expect(first.querySelector(".ui-cmth__avatar")!.textContent).toBe("IO");
      expect(first.querySelector(".ui-cmth__time")!.textContent).toContain("1 hr. ago");
      expect(row(el, COMMITS[2].sha).querySelector(".ui-cmth__checks")!.getAttribute("data-checks")).toBe("failed");
      expect(first.querySelector(".ui-cmth__hash code")!.textContent).toBe("9c41e07");
      const tabbable = [...el.querySelectorAll<HTMLElement>('[role="grid"] [tabindex="0"]')];
      expect(tabbable.length).toBe(1);
      expect(tabbable[0].classList.contains("ui-cmth__select")).toBe(true);
    });
  }

  test("a merge folds its commits; a prevented tc-expanded-change keeps it shut", async () => {
    const el = await make();
    const toggle = el.querySelector<HTMLButtonElement>(".ui-cmth__merge-toggle")!;
    expect(toggle.textContent).toContain("Merged 2 commits from feature/plot-maps");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    toggle.click();
    await settle();
    expect(el.expanded).toEqual([COMMITS[1].sha]);
    expect(shas(el)).toEqual(["9c41", "4f2c", "b7d0", "e15c", "d83b", "a2f9"]);
    expect(row(el, "b7d0a3c94e1f62857a0d").hasAttribute("data-nested")).toBe(true);
    el.addEventListener("tc-expanded-change", (e) => e.preventDefault());
    el.querySelector<HTMLButtonElement>(".ui-cmth__merge-toggle")!.click();
    await settle();
    expect(el.expanded).toEqual([COMMITS[1].sha]);
  });

  test("the message opens below the subject", async () => {
    const el = await make();
    const r = row(el, COMMITS[2].sha);
    const t = r.querySelector<HTMLButtonElement>(".ui-cmth__body-toggle")!;
    expect(r.querySelector<HTMLElement>(".ui-cmth__body")!.hidden).toBe(true);
    t.click();
    await settle();
    expect(t.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(t.getAttribute("aria-controls")!)!.textContent).toBe("Missing readings were counted as zero.");
  });

  test("picking two enables Compare, which fires from the older to the newer; a third pick replaces the oldest pick", async () => {
    const el = await make();
    const compare = el.querySelector<HTMLButtonElement>(".ui-cmth__compare")!;
    expect(compare.disabled).toBe(true);
    const seen: unknown[] = [];
    el.addEventListener("tc-selected-change", (e) => seen.push((e as CustomEvent).detail.selected.length));
    el.addEventListener("tc-compare", (e) => seen.push((e as CustomEvent).detail));
    row(el, COMMITS[0].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!.click();
    row(el, COMMITS[3].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!.click();
    await settle();
    expect(el.selected).toEqual([COMMITS[0].sha, COMMITS[3].sha]);
    expect(row(el, COMMITS[0].sha).hasAttribute("data-picked")).toBe(true);
    expect(compare.disabled).toBe(false);
    expect(compare.textContent!.trim()).toBe("Compare a2f9c6e…9c41e07");
    compare.click();
    expect(seen.at(-1)).toEqual({ from: COMMITS[3].sha, to: COMMITS[0].sha });
    row(el, COMMITS[2].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!.click();
    await settle();
    expect(el.selected).toEqual([COMMITS[3].sha, COMMITS[2].sha]);
  });

  test("a prevented tc-selected-change leaves the checkbox unticked", async () => {
    const el = await make();
    el.addEventListener("tc-selected-change", (e) => e.preventDefault());
    const box = row(el, COMMITS[0].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!;
    box.click();
    await settle();
    expect(el.selected).toEqual([]);
    expect(box.checked).toBe(false);
  });

  test("the subject fires tc-open; the hash fires a cancelable tc-copy and announces", async () => {
    const el = await make();
    const opened: string[] = [];
    el.addEventListener("tc-open", (e) => opened.push((e as CustomEvent).detail.sha));
    row(el, COMMITS[2].sha).querySelector<HTMLButtonElement>(".ui-cmth__subject")!.click();
    expect(opened).toEqual([COMMITS[2].sha]);
    el.addEventListener("tc-copy", (e) => e.preventDefault(), { once: true });
    row(el, COMMITS[2].sha).querySelector<HTMLButtonElement>(".ui-cmth__hash")!.click();
    await settle();
    expect(el.querySelector('[role="status"]')!.textContent).toBe("");
    const copied: string[] = [];
    el.addEventListener("tc-copy", (e) => copied.push((e as CustomEvent).detail.sha));
    row(el, COMMITS[2].sha).querySelector<HTMLButtonElement>(".ui-cmth__hash")!.click();
    expect(copied).toEqual([COMMITS[2].sha]);
    await expect.poll(() => el.querySelector('[role="status"]')!.textContent).toBe("Copied d83b5a1");
  });

  test("Load more fires tc-load-more with the last hash and shows it's loading; prevented, it doesn't", async () => {
    const el = await make("standard", { hasMore: true });
    const btn = () => el.querySelector<HTMLButtonElement>(".ui-cmth__load")!;
    el.addEventListener("tc-load-more", (e) => e.preventDefault(), { once: true });
    btn().click();
    await settle();
    expect(el.loading).toBe(false);
    const seen: unknown[] = [];
    el.addEventListener("tc-load-more", (e) => seen.push((e as CustomEvent).detail.after));
    btn().click();
    await settle();
    expect(seen).toEqual([COMMITS[3].sha]);
    expect(el.loading).toBe(true);
    expect(btn().disabled).toBe(true);
    expect(btn().textContent!.trim()).toBe("Loading…");
  });

  test("keys: ↑ ↓ between rows, ← → between controls, Home and End", async () => {
    const el = await make();
    const first = row(el, COMMITS[0].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!;
    first.focus();
    key(first, "ArrowRight");
    await expect.poll(() => document.activeElement?.classList.contains("ui-cmth__subject")).toBe(true);
    key(document.activeElement!, "ArrowDown");
    await expect.poll(() => (document.activeElement as HTMLElement).closest<HTMLElement>(".ui-cmth__row")?.dataset.row).toBe(`c:${COMMITS[1].sha}`);
    key(document.activeElement!, "ArrowDown");
    await expect.poll(() => document.activeElement?.classList.contains("ui-cmth__merge-toggle")).toBe(true);
    key(document.activeElement!, "ArrowDown");
    await expect.poll(() => (document.activeElement as HTMLElement).closest<HTMLElement>(".ui-cmth__row")?.dataset.sha).toBe(COMMITS[2].sha);
    key(document.activeElement!, "End");
    await expect.poll(() => document.activeElement?.classList.contains("ui-cmth__hash")).toBe(true);
    key(document.activeElement!, "Home");
    await expect.poll(() => document.activeElement?.classList.contains("ui-cmth__select")).toBe(true);
    key(document.activeElement!, "End", { ctrlKey: true, metaKey: true });
    await expect.poll(() => (document.activeElement as HTMLElement).closest<HTMLElement>(".ui-cmth__row")?.dataset.sha).toBe(COMMITS[3].sha);
    expect(el.querySelectorAll('[role="grid"] [tabindex="0"]').length).toBe(1);
  });

  test("empty, labels and locale", async () => {
    const el = await fixture<TcCommitHistory>(html`<tc-commit-history .commits=${[]} .labels=${{ empty: "Nothing here" }}></tc-commit-history>`);
    expect(el.querySelector(".ui-cmth__empty")!.textContent).toBe("Nothing here");
    expect(el.querySelector('[role="grid"]')).toBeNull();
    expect(el.querySelector(".ui-cmth__compare")).toBeNull();
    const de = await fixture<TcCommitHistory>(html`<tc-commit-history locale="de" .commits=${COMMITS} .now=${NOW} .labels=${{ today: "Heute" }}></tc-commit-history>`);
    expect(de.querySelector(".ui-cmth__day")!.textContent).toBe("Heute");
    expect(de.querySelector(".ui-cmth__time")!.textContent).toContain(new Intl.RelativeTimeFormat("de", { numeric: "auto", style: "short" }).format(-1, "hour"));
  });

  test("narrow: the author's name drops, the initials stay", async () => {
    const wrap = document.body.appendChild(document.createElement("div"));
    wrap.style.width = "320px";
    wrap.innerHTML = `<tc-commit-history></tc-commit-history>`;
    const el = wrap.firstElementChild as TcCommitHistory;
    Object.assign(el, { commits: COMMITS, now: NOW });
    await settle(wrap);
    expect(getComputedStyle(el.querySelector(".ui-cmth__author")!).display).toBe("none");
    expect(getComputedStyle(el.querySelector(".ui-cmth__avatar")!).display).not.toBe("none");
  });

  test("React: selected is controlled; expanded uncontrolled survives a re-render", async () => {
    const wrap = document.body.appendChild(document.createElement("div"));
    const root = createRoot(wrap);
    const seen: string[][] = [];
    await act(async () => root.render(React.createElement(CommitHistory, { commits: COMMITS, now: NOW, selected: [], onSelectedChange: (s) => void seen.push(s) })));
    const el = wrap.querySelector<TcCommitHistory>("tc-commit-history")!;
    await settle();
    row(el, COMMITS[0].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!.click();
    await settle();
    expect(seen).toEqual([[COMMITS[0].sha]]);
    expect(el.selected).toEqual([]);
    expect(row(el, COMMITS[0].sha).querySelector<HTMLInputElement>(".ui-cmth__select")!.checked).toBe(false);
    await act(async () => root.unmount());
    const root2 = createRoot(wrap);
    await act(async () => root2.render(React.createElement(CommitHistory, { title: "History", commits: COMMITS, now: NOW })));
    const el2 = wrap.querySelector<TcCommitHistory>("tc-commit-history")!;
    await settle();
    el2.querySelector<HTMLButtonElement>(".ui-cmth__merge-toggle")!.click();
    await act(async () => root2.render(React.createElement(CommitHistory, { title: "History", commits: [...COMMITS], now: NOW })));
    expect(el2.expanded).toEqual([COMMITS[1].sha]);
    await act(async () => root2.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = document.body.appendChild(document.createElement("div"));
      wrap.style.cssText = `color-scheme: ${theme}; width: 560px`;
      wrap.setAttribute("data-tc-theme", theme);
      wrap.innerHTML = `<tc-commit-history look="standard" branch="main" has-more></tc-commit-history><tc-commit-history look="clean" heading=""></tc-commit-history>`;
      const els = [...wrap.querySelectorAll<TcCommitHistory>("tc-commit-history")];
      for (const el of els) Object.assign(el, { commits: COMMITS, now: NOW });
      els[0].selected = [COMMITS[0].sha, COMMITS[2].sha];
      els[0].expanded = [COMMITS[1].sha];
      await settle(wrap);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
