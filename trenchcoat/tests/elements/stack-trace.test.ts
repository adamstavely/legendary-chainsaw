/*
 * <tc-stack-trace> in real browsers: the error and message, the four stack formats, library frames folded, the
 * project root, source lines, the cause chain, tc-open and Copy (tc-copy cancelable), the keyboard, data instead of
 * text, the React wrapper and axe in both looks and both themes.
 */
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import "../../src/elements/stack-trace";
import { formatStack, isStackLibraryFrame, parseStack, type StackTraceCopy, type StackTraceOpen, type TcStackTrace } from "../../src/elements/stack-trace";
import { StackTrace } from "../../src/elements/react/stack-trace";
import { cleanup, finish, settle } from "./helpers";

afterEach(cleanup);

const NODE = `TypeError: Cannot read properties of undefined (reading 'trim')
    at parseRow (/srv/pipeline/src/import/rows.ts:42:18)
    at Array.map (<anonymous>)
    at importCsv (/srv/pipeline/src/import/csv.ts:88:11)
    at Parser.__onRecord (/srv/pipeline/node_modules/csv-parse/dist/index.js:412:21)
    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)
    at runJob (/srv/pipeline/src/jobs/nightly.ts:17:5) {
  [cause]: RangeError: Row 1,204 has 9 columns, expected 8
      at checkWidth (/srv/pipeline/src/import/schema.ts:31:11)
}`;
const PYTHON = `Traceback (most recent call last):
  File "/srv/etl/load.py", line 52, in read_rows
    depth = float(row["depth_m"])
            ^^^^^^^^^^^^^^^^^^^^^
ValueError: could not convert string to float: 'n/a'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "/srv/etl/nightly.py", line 18, in <module>
    run(date="2026-12-04")
  File "/usr/lib/python3.12/site-packages/etl_kit/retry.py", line 31, in wrapper
    return fn(*args, **kwargs)
ImportError: Row 1,204 could not be loaded`;
const JAVA = `java.lang.IllegalStateException: Import failed
\tat org.institute.etl.Loader.load(Loader.java:42)
\tat java.base/java.util.ArrayList.forEach(ArrayList.java:1596)
\tat org.institute.etl.Main.main(Main.java:12)
Caused by: java.lang.NumberFormatException: For input string: "n/a"
\tat java.base/java.lang.Double.parseDouble(Double.java:651)
\tat org.institute.etl.Row.cell(Row.java:88)
\t... 2 more`;
const GECKO = `parseRow@https://app.example.org/src/rows.js:42:18
importCsv@https://app.example.org/src/csv.js:88:11`;

const make = async (stack: string, look: "standard" | "clean" = "standard", root = "") => {
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = `<tc-stack-trace look="${look}" project-root="${root}"></tc-stack-trace>`;
  const el = host.firstElementChild as TcStackTrace;
  el.stack = stack;
  await settle(host);
  return el;
};
const top = (el: Element) => el.querySelector(":scope .ui-strc__body > .ui-strc__frames")!;
const fns = (list: Element) => [...list.querySelectorAll(":scope > .ui-strc__frame .ui-strc__fn")].map((f) => f.textContent!.trim());
const navs = (el: Element) => [...el.querySelectorAll<HTMLElement>("[data-nav]")].filter((n) => !n.closest("[hidden]"));

describe("tc-stack-trace", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: the error as the heading, the message, own frames, library frames folded, one tab stop`, async () => {
      const el = await make(NODE, look, "/srv/pipeline");
      expect(el.dataset.ui).toBe("strc");
      expect(el.dataset.look).toBe(look);
      expect(el.querySelector(".tc-head__title")!.textContent).toBe("TypeError");
      expect(el.querySelector(".ui-strc__message--top")!.textContent).toBe("Cannot read properties of undefined (reading 'trim')");
      expect(fns(top(el))).toEqual(["parseRow", "importCsv", "runJob"]);
      const folds = top(el).querySelectorAll(".ui-strc__fold");
      expect([...folds].map((f) => f.textContent!.trim())).toEqual(["1 library frame", "2 library frames"]);
      expect(folds[1].getAttribute("aria-expanded")).toBe("false");
      // The root is left off the paths shown
      expect(top(el).querySelector(".ui-strc__loc")!.textContent).toBe("src/import/rows.ts:42:18");
      expect(el.querySelectorAll('[data-nav][tabindex="0"]')).toHaveLength(1);
      expect(top(el).getAttribute("aria-label")).toBe("Stack, most recent call first");
    });
  }

  test("the cause chain is nested: Node's [cause]", async () => {
    const el = await make(NODE);
    const cause = el.querySelector(".ui-strc__cause")!;
    expect(cause.querySelector(".ui-strc__name")!.textContent).toBe("RangeError");
    expect(cause.querySelector(".ui-strc__message")!.textContent).toBe("Row 1,204 has 9 columns, expected 8");
    expect(cause.getAttribute("aria-label")).toBe("Caused by RangeError");
    expect(fns(cause.querySelector(".ui-strc__frames")!)).toEqual(["checkWidth"]);
  });

  test("Python: newest frame first, source lines with the failing one marked, the chained cause", async () => {
    const el = await make(PYTHON, "clean", "/srv/etl");
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("ImportError");
    expect(fns(top(el))).toEqual(["(top level)"]);
    const src = el.querySelector(".ui-strc__frame[data-own] .ui-strc__src")!;
    expect(src.querySelector("[data-here]")!.textContent).toContain('run(date="2026-12-04")');
    expect(src.querySelector("[data-here] .ui-strc__sr")!.textContent).toContain("Failed here:");
    const cause = el.querySelector(".ui-strc__cause")!;
    expect(cause.querySelector(".ui-strc__name")!.textContent).toBe("ValueError");
    expect(fns(cause.querySelector(".ui-strc__frames")!)).toEqual(["read_rows"]);
  });

  test("Java: Caused by and '... N more'; JDK frames are library frames", async () => {
    const el = await make(JAVA);
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("java.lang.IllegalStateException");
    expect(fns(top(el))).toEqual(["org.institute.etl.Loader.load", "org.institute.etl.Main.main"]);
    expect(el.querySelector(".ui-strc__cause .ui-strc__omitted")!.textContent).toBe("2 more frames, the same as the error above");
  });

  test("Firefox / Safari: frames only, with `error` giving the message", async () => {
    const el = await make(GECKO);
    el.error = { name: "TypeError", message: "row is undefined" };
    await settle();
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("TypeError");
    expect(fns(top(el))).toEqual(["parseRow", "importCsv"]);
  });

  test("helpers: parse, format and the library test", () => {
    const t = parseStack(NODE);
    expect(t.frames[0]).toEqual({ fn: "parseRow", file: "/srv/pipeline/src/import/rows.ts", line: 42, column: 18 });
    expect(t.cause!.error.name).toBe("RangeError");
    expect(formatStack({ error: { name: "Error", message: "x" }, frames: [{ fn: "a", file: "b.ts", line: 1, column: 2 }] })).toBe("Error: x\n    at a (b.ts:1:2)");
    expect(isStackLibraryFrame({ file: "/srv/other/x.ts" }, "/srv/pipeline")).toBe(true);
    expect(isStackLibraryFrame({ file: "/srv/pipeline/x.ts" }, "/srv/pipeline")).toBe(false);
    expect(isStackLibraryFrame({ file: "x.ts", library: true })).toBe(true);
  });

  test("a library run opens and closes; show-library shows every frame", async () => {
    const el = await make(NODE);
    const fold = top(el).querySelectorAll<HTMLButtonElement>(".ui-strc__fold")[1];
    fold.click();
    await settle();
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    const list = document.getElementById(fold.getAttribute("aria-controls")!)!;
    expect(list.hidden).toBe(false);
    expect(fns(list)).toEqual(["Parser.__onRecord", "process.processTicksAndRejections"]);
    el.showLibrary = true;
    await settle();
    expect(el.querySelector(".ui-strc__fold")).toBeNull();
    expect(fns(top(el))).toHaveLength(6);
  });

  test("tc-open carries the frame; <anonymous> frames aren't buttons", async () => {
    const el = await make(NODE);
    const seen: StackTraceOpen[] = [];
    el.addEventListener("tc-open", (e) => seen.push((e as CustomEvent<StackTraceOpen>).detail));
    top(el).querySelector<HTMLButtonElement>("button.ui-strc__loc")!.click();
    expect(seen).toEqual([{ file: "/srv/pipeline/src/import/rows.ts", line: 42, column: 18, fn: "parseRow" }]);
    top(el).querySelectorAll<HTMLButtonElement>(".ui-strc__fold")[0].click();
    await settle();
    expect(el.querySelector(".ui-strc__frames--lib:not([hidden]) .ui-strc__loc")!.tagName).toBe("SPAN");
  });

  test("Copy: tc-copy is cancelable – prevented, nothing is written; otherwise it says Copied", async () => {
    const el = await make(NODE);
    const texts: string[] = [];
    const stop = (e: Event) => {
      texts.push((e as CustomEvent<StackTraceCopy>).detail.text);
      e.preventDefault();
    };
    el.addEventListener("tc-copy", stop);
    el.querySelector<HTMLButtonElement>(".ui-strc__copy")!.click();
    await settle();
    expect(texts).toEqual([NODE]);
    expect(el.querySelector(".ui-strc__copy")!.hasAttribute("data-copied")).toBe(false);
    // Data instead of text: Copy builds the trace
    el.stack = "";
    el.error = { name: "Error", message: "x" };
    el.frames = [{ fn: "a", file: "b.ts", line: 1 }];
    await settle();
    el.querySelector<HTMLButtonElement>(".ui-strc__copy")!.click();
    expect(texts[1]).toBe("Error: x\n    at a (b.ts:1)");
  });

  test("keyboard: arrows move over frames and library rows, → opens a row, ← goes back to it", async () => {
    const el = await make(NODE, "standard", "/srv/pipeline");
    const first = navs(el)[0];
    first.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => document.activeElement?.classList.contains("ui-strc__fold")).toBe(true);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect.poll(() => document.activeElement?.textContent?.trim()).toBe("2 library frames");
    const fold = document.activeElement as HTMLElement;
    await userEvent.keyboard("{ArrowRight}");
    await expect.poll(() => fold.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => (document.activeElement as HTMLElement | null)?.dataset.in).toBe(fold.dataset.run);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(() => document.activeElement).toBe(fold);
    await userEvent.keyboard("{ArrowLeft}");
    await expect.poll(() => fold.getAttribute("aria-expanded")).toBe("false");
    await userEvent.keyboard("{End}");
    const all = navs(el);
    await expect.poll(() => document.activeElement).toBe(all[all.length - 1]);
    await userEvent.keyboard("{Home}");
    await expect.poll(() => document.activeElement).toBe(navs(el)[0]);
    expect(el.querySelectorAll('[data-nav][tabindex="0"]')).toHaveLength(1);
  });

  test("no frames: says so", async () => {
    const el = await make("");
    el.error = { name: "AbortError", message: "The job was cancelled" };
    await settle();
    expect(el.querySelector(".ui-strc__empty")!.textContent).toBe("No stack frames");
  });

  test("React: onOpenFrame gets the frame; onCopyTrace returning false copies nothing", async () => {
    const wrap = document.body.appendChild(document.createElement("div"));
    const root = createRoot(wrap);
    const opened: string[] = [];
    const copied: string[] = [];
    await act(async () =>
      root.render(
        React.createElement(StackTrace, {
          stack: NODE,
          projectRoot: "/srv/pipeline",
          onOpenFrame: (f) => void opened.push(`${f.file}:${f.line}`),
          onCopyTrace: (t) => {
            copied.push(t);
            return false;
          },
        }),
      ),
    );
    const el = wrap.querySelector<TcStackTrace>("tc-stack-trace")!;
    await settle(wrap);
    el.querySelector<HTMLButtonElement>("button.ui-strc__loc")!.click();
    el.querySelector<HTMLButtonElement>(".ui-strc__copy")!.click();
    await settle(wrap);
    expect(opened).toEqual(["/srv/pipeline/src/import/rows.ts:42"]);
    expect(copied).toEqual([NODE]);
    expect(el.querySelector(".ui-strc__copy")!.hasAttribute("data-copied")).toBe(false);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = document.body.appendChild(document.createElement("div"));
      wrap.style.cssText = `color-scheme: ${theme}`;
      wrap.innerHTML = `<tc-stack-trace look="standard" project-root="/srv/pipeline"></tc-stack-trace><tc-stack-trace look="clean" project-root="/srv/etl"></tc-stack-trace>`;
      const [a, b] = wrap.querySelectorAll<TcStackTrace>("tc-stack-trace");
      a.stack = NODE;
      b.stack = PYTHON;
      await settle(wrap);
      wrap.querySelectorAll<HTMLElement>(".ui-strc__fold").forEach((f) => f.click());
      await settle(wrap);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
