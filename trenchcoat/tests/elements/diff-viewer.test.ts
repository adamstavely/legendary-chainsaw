/*
 * <tc-diff-viewer> in real browsers: statuses and counts, opening, the keyboard, controlled use, the React wrapper and
 * axe in both looks and both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/diff-viewer";
import { diffFileCounts, diffFileStatus, type DiffFile, type DiffStep, type TcDiffViewer } from "../../src/elements/diff-viewer";
import { DiffViewer } from "../../src/elements/react/diff-viewer";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const FILES: DiffFile[] = [
  { path: "src/a.ts", before: "one\ntwo\nthree\n", after: "one\n2\nthree\nfour\n" },
  { path: "src/new.ts", after: "a\nb\n" },
  { path: "src/old.ts", before: "gone\n" },
  { path: "src/moved.ts", previousPath: "lib/moved.ts", before: "x\n", after: "x\n" },
  { path: "map.png", binary: true },
];
const make = (look: "standard" | "clean" = "standard", files = FILES) => fixture<TcDiffViewer>(html`<tc-diff-viewer look=${look} .files=${files}></tc-diff-viewer>`);
const row = (el: Element, path: string) => el.querySelector<HTMLButtonElement>(`[data-path="${path}"] .ui-dfv__toggle`)!;

describe("tc-diff-viewer", () => {
  test("helpers work out the status and counts", () => {
    expect(FILES.map(diffFileStatus)).toEqual(["modified", "added", "deleted", "renamed", "modified"]);
    expect(diffFileCounts(FILES[0])).toEqual({ additions: 2, deletions: 1 });
    expect(diffFileCounts(FILES[1]).additions).toBe(2);
    expect(diffFileCounts(FILES[2]).deletions).toBe(1);
    expect(diffFileCounts(FILES[4])).toEqual({ additions: 0, deletions: 0 });
  });

  test("counts include blank lines, and a long file with scattered edits counts only those lines", () => {
    expect(diffFileCounts({ path: "n", after: "a\n\nb\n" })).toEqual({ additions: 3, deletions: 0 });
    expect(diffFileCounts({ path: "d", before: "a\n\n\nb\n" })).toEqual({ additions: 0, deletions: 4 });
    const before = Array.from({ length: 20000 }, (_, i) => `line ${i}`);
    const after = before.map((l, i) => (i % 100 === 0 ? `${l} changed` : l));
    expect(diffFileCounts({ path: "big", before: before.join("\n"), after: after.join("\n") })).toEqual({ additions: 200, deletions: 200 });
  });

  for (const look of ["standard", "clean"] as const) {
    test(`${look}: totals, a row per file, the first ones open`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("dfv");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelectorAll(".ui-dfv__file")).toHaveLength(5);
      expect(el.querySelector(".ui-dfv__totals")!.textContent).toContain("5 files");
      expect(el.querySelectorAll("tc-code-block")).toHaveLength(3);
      expect(row(el, "src/new.ts").textContent).toContain("Added");
      expect(row(el, "src/moved.ts").textContent).toContain("lib/moved.ts →");
    });
  }

  test("an open file draws a diff with its changes", async () => {
    const el = await make();
    const block = el.querySelector("tc-code-block")!;
    await expect.poll(() => block.querySelector('[data-view="diff"]')).not.toBeNull();
    expect(block.textContent).toContain("four");
  });

  test("a row opens and closes; a prevented change stays", async () => {
    const el = await make();
    const toggle = row(el, "src/a.ts");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    toggle.click();
    await el.updateComplete;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("tc-expanded-change", stop);
    toggle.click();
    await el.updateComplete;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    // Nothing happened, so nothing is said
    expect(el.querySelector('[role="status"]')!.textContent).not.toContain("open");
  });

  test("a binary file says so and doesn't open", async () => {
    const el = await make();
    const toggle = row(el, "map.png");
    expect(toggle.disabled).toBe(true);
    expect(toggle.hasAttribute("aria-expanded")).toBe(false);
    expect(toggle.textContent).toContain("Binary file");
  });

  test("Expand all and Collapse all", async () => {
    const el = await make();
    const all = () => el.querySelector<HTMLButtonElement>(".ui-dfv__all")!;
    expect(all().textContent).toBe("Expand all");
    all().click();
    await settle(el.parentElement!);
    expect(el.querySelectorAll("tc-code-block")).toHaveLength(4);
    expect(all().textContent).toBe("Collapse all");
    all().click();
    await settle(el.parentElement!);
    expect(el.querySelectorAll("tc-code-block")).toHaveLength(0);
  });

  test("arrows, Home and End move between rows, skipping binary files", async () => {
    const el = await make();
    row(el, "src/a.ts").focus();
    const key = (k: string) => (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    key("ArrowDown");
    expect(document.activeElement).toBe(row(el, "src/new.ts"));
    key("End");
    expect(document.activeElement).toBe(row(el, "src/moved.ts"));
    key("ArrowDown");
    expect(document.activeElement).toBe(row(el, "src/a.ts"));
    key("ArrowUp");
    expect(document.activeElement).toBe(row(el, "src/moved.ts"));
    key("Home");
    expect(document.activeElement).toBe(row(el, "src/a.ts"));
  });

  test("no files says so", async () => {
    const el = await make("standard", []);
    expect(el.querySelector(".ui-dfv__empty")!.textContent).toBe("No changes");
    expect(el.querySelector(".ui-dfv__totals")).toBeNull();
  });

  test("narrow: nothing overflows, and the file's name stays", async () => {
    const el = await make();
    el.style.width = "260px";
    await finish(el);
    const toggle = row(el, "src/a.ts");
    expect(toggle.scrollWidth).toBeLessThanOrEqual(toggle.clientWidth + 1);
    expect(el.querySelector<HTMLElement>('[data-path="src/a.ts"] .ui-dfv__base')!.offsetWidth).toBeGreaterThan(0);
  });

  test("React: uncontrolled survives re-renders; controlled stays until changed", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(React.createElement(DiffViewer, { files: FILES, defaultExpanded: [] })));
    const el = host.querySelector("tc-diff-viewer") as TcDiffViewer;
    await act(async () => row(el, "src/new.ts").click());
    await act(async () => root.render(React.createElement(DiffViewer, { files: FILES, defaultExpanded: [], title: "Edits" })));
    expect(row(el, "src/new.ts").getAttribute("aria-expanded")).toBe("true");
    await act(async () => root.render(React.createElement(DiffViewer, { files: FILES, expanded: ["src/a.ts"] })));
    await act(async () => row(el, "src/new.ts").click());
    await settle(host);
    expect(row(el, "src/new.ts").getAttribute("aria-expanded")).toBe("false");
    await act(async () => root.unmount());
  });

  for (const look of ["standard", "clean"] as const)
    for (const theme of ["light", "dark"] as const)
      test(`axe: ${look} ${theme}`, async () => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.style.colorScheme = theme;
        const el = await make(look);
        await finish(el.parentElement!);
        const r = await axe.run(el);
        document.documentElement.classList.remove("dark");
        document.documentElement.style.colorScheme = "";
        expect(r.violations.map((v) => v.id)).toEqual([]);
      });
});

/* ---------- Walking a run of edits ---------- */

const EDITS: DiffStep[] = [
  { id: "e1", label: "Drafted the aims", author: "Ada Okafor", at: "May 1", files: [{ path: "report/aims.md", after: "Aims\n" }] },
  { id: "e2", label: "Tightened the aims", author: "Lin Park", at: "May 2", files: [{ path: "report/aims.md", before: "Aims\n", after: "Aims, in two lines\n" }] },
  { id: "e3", label: "Added the budget", at: "May 3", files: [{ path: "report/aims.md", before: "a\n", after: "a\n" }, { path: "report/budget.md", after: "Budget\n" }] },
];
const stepsOf = (look: "standard" | "clean" = "standard", extra = "") =>
  fixture<TcDiffViewer>(html`<tc-diff-viewer look=${look} .steps=${EDITS} play-ms=${extra ? 300 : 2500}></tc-diff-viewer>`);
const btn = (el: Element, name: string) => el.querySelector<HTMLButtonElement>(`.ui-dfv__steps button[aria-label="${name}"]`)!;
const range = (el: Element) => el.querySelector<HTMLInputElement>(".ui-dfv__range")!;
const paths = (el: Element) => [...el.querySelectorAll<HTMLElement>(".ui-dfv__file")].map((f) => f.dataset.path);

describe("tc-diff-viewer steps", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: shows the first edit's files, what it did, who and when`, async () => {
      const el = await stepsOf(look);
      const group = el.querySelector(".ui-dfv__steps")!;
      expect(group.getAttribute("role")).toBe("group");
      expect(group.getAttribute("aria-label")).toBe("Edits");
      expect(paths(el)).toEqual(["report/aims.md"]);
      expect(el.querySelector(".ui-dfv__step-label")!.textContent).toBe("Drafted the aims");
      expect(el.querySelector(".ui-dfv__step-meta")!.textContent).toBe("Ada Okafor · May 1");
      expect(el.querySelector(".ui-dfv__step-count")!.textContent).toBe("1 / 3");
      expect(range(el).getAttribute("aria-valuetext")).toBe("Edit 1 of 3: Drafted the aims, by Ada Okafor, May 1");
      expect(btn(el, "Previous edit").disabled).toBe(true);
    });
  }

  test("next, previous and the slider walk the edits, each with its own diff, and say which", async () => {
    const seen: [number, string][] = [];
    const el = await fixture<TcDiffViewer>(html`<tc-diff-viewer .steps=${EDITS} @tc-step-change=${(e: CustomEvent) => seen.push([e.detail.step, e.detail.id])}></tc-diff-viewer>`);
    btn(el, "Next edit").click();
    await el.updateComplete;
    expect(el.step).toBe(1);
    expect(el.querySelector(".ui-dfv__totals")!.textContent).toContain("+1");
    expect(el.querySelector(".ui-dfv__sr")!.textContent).toBe("Edit 2 of 3: Tightened the aims, by Lin Park, May 2");
    range(el).value = "2";
    range(el).dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(paths(el)).toEqual(["report/aims.md", "report/budget.md"]);
    expect(el.querySelector(".ui-dfv__step-meta")!.textContent).toBe("May 3");
    expect(btn(el, "Next edit").disabled).toBe(true);
    btn(el, "Previous edit").click();
    await el.updateComplete;
    expect(seen).toEqual([[1, "e2"], [2, "e3"], [1, "e2"]]);
  });

  test("← → Home End on the buttons move the edits", async () => {
    const el = await stepsOf();
    const play = btn(el, "Play the edits");
    play.focus();
    const key = async (k: string) => {
      play.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
      await el.updateComplete;
    };
    await key("ArrowRight");
    expect(el.step).toBe(1);
    await key("End");
    expect(el.step).toBe(2);
    await key("ArrowLeft");
    expect(el.step).toBe(1);
    await key("Home");
    expect(el.step).toBe(0);
  });

  test("a prevented change keeps the edit, and the slider goes back", async () => {
    const el = await fixture<TcDiffViewer>(html`<tc-diff-viewer .steps=${EDITS} @tc-step-change=${(e: Event) => e.preventDefault()}></tc-diff-viewer>`);
    range(el).value = "2";
    range(el).dispatchEvent(new Event("input", { bubbles: true }));
    await el.updateComplete;
    expect(el.step).toBe(0);
    expect(range(el).value).toBe("0");
    btn(el, "Next edit").click();
    await el.updateComplete;
    expect(el.step).toBe(0);
  });

  test("Play walks to the last edit and stops; Pause stops it", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    try {
      const el = await stepsOf("standard", "fast");
      btn(el, "Play the edits").click();
      await el.updateComplete;
      expect(btn(el, "Pause")).toBeTruthy();
      vi.advanceTimersByTime(300);
      await el.updateComplete;
      expect(el.step).toBe(1);
      btn(el, "Pause").click();
      await el.updateComplete;
      vi.advanceTimersByTime(1000);
      expect(el.step).toBe(1);
      btn(el, "Play the edits").click();
      vi.advanceTimersByTime(300);
      await el.updateComplete;
      expect(el.step).toBe(2);
      expect(btn(el, "Play the edits")).toBeTruthy();
      // From the end, Play starts over
      btn(el, "Play the edits").click();
      await el.updateComplete;
      expect(el.step).toBe(0);
      el.remove();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test("without steps there's no scrubber", async () => {
    const el = await make();
    expect(el.querySelector(".ui-dfv__steps")).toBeNull();
  });

  test("React: uncontrolled walks by itself; controlled follows `step`, and Play keeps going while the page follows", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
      const seen: number[] = [];
      await act(async () => root.render(React.createElement(DiffViewer, { steps: EDITS, onStepChange: (s: number) => seen.push(s) })));
      const el = host.querySelector("tc-diff-viewer") as TcDiffViewer;
      await act(async () => btn(el, "Next edit").click());
      await act(async () => root.render(React.createElement(DiffViewer, { steps: EDITS, title: "Edits", onStepChange: (s: number) => seen.push(s) })));
      expect(el.step).toBe(1);
      expect(seen).toEqual([1]);
      // Controlled and held: stays
      await act(async () => root.render(React.createElement(DiffViewer, { steps: EDITS, step: 0 })));
      await act(async () => btn(el, "Next edit").click());
      await settle(host);
      expect(el.step).toBe(0);
      // Controlled and following: Play walks on
      function Follow() {
        const [step, setStep] = React.useState(0);
        return React.createElement(DiffViewer, { steps: EDITS, step, onStepChange: setStep, playMs: 300 });
      }
      await act(async () => root.render(React.createElement(Follow)));
      const followed = host.querySelector("tc-diff-viewer") as TcDiffViewer;
      await act(async () => btn(followed, "Play the edits").click());
      await act(async () => vi.advanceTimersByTime(300));
      await act(async () => vi.advanceTimersByTime(300));
      expect(followed.step).toBe(2);
    } finally {
      await act(async () => root.unmount());
      vi.useRealTimers();
    }
  });

  for (const look of ["standard", "clean"] as const)
    for (const theme of ["light", "dark"] as const)
      test(`axe with steps: ${look} ${theme}`, async () => {
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.style.colorScheme = theme;
        const el = await stepsOf(look);
        btn(el, "Next edit").click();
        await finish(el.parentElement!);
        const r = await axe.run(el);
        document.documentElement.classList.remove("dark");
        document.documentElement.style.colorScheme = "";
        expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      });
});
