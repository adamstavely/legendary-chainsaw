/*
 * <tc-dry-run> in real browsers: the groups, counts and totals, opening effects (diff, fields, receipt), the keys,
 * Run for real with onRun, Re-run simulation, the four statuses, controlled use, the React wrapper and axe.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/dry-run";
import type { DryRunEffect, DryRunRunDetail, DryRunStatus, TcDryRun } from "../../src/elements/dry-run";
import { DryRun } from "../../src/elements/react/dry-run";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const EFFECTS: DryRunEffect[] = [
  { id: "rows", kind: "delete", target: "survey-2019-coastal.csv", summary: "Removed from the catalogue", count: 4120 },
  { id: "copy", kind: "create", target: "archive/2019/coastal.tar.gz" },
  { id: "reg", kind: "update", target: "Dataset register", fields: [{ label: "Status", before: "Active", after: "Archived" }] },
  { id: "mail", kind: "send", target: "3 dataset owners", diff: { before: "Old subject", after: "New subject" }, count: 3 },
  { id: "cost", kind: "charge", target: "Cold storage", amount: 18.4 },
];
const make = (look = "standard", effects = EFFECTS, status: DryRunStatus = "ready") =>
  fixture<TcDryRun>(
    html`<tc-dry-run look=${look} heading="Archive the 2019 survey" status=${status} locale="en-US" .effects=${effects} .warnings=${["Archives take 12 hours to restore."]} .simulatedAt=${Date.UTC(2026, 10, 14, 14, 32)}></tc-dry-run>`,
  );
const text = (el: Element | null | undefined) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const rows = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>("button.ui-dry__row")];
const button = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!;
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

describe("tc-dry-run", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: the banner, warnings, groups in order with counts, totals and one tab stop`, async () => {
      const el = await make(look);
      expect(el.dataset.ui).toBe("dry");
      expect(el.dataset.look).toBe(look);
      expect(text(el.querySelector(".tc-head__title"))).toBe("Archive the 2019 survey");
      expect(text(el.querySelector(".ui-dry__pill"))).toBe("Dry run");
      expect(text(el.querySelector(".ui-dry__banner"))).toBe("Dry run – nothing has changed yet.");
      expect(text(el.querySelector(".ui-dry__warning"))).toBe("Warning: Archives take 12 hours to restore.");
      expect([...el.querySelectorAll(".ui-dry__group-head")].map((h) => text(h))).toEqual(["Creates 1", "Updates 1", "Deletes 1", "Sends 1", "Charges 1"]);
      const del = el.querySelector('.ui-dry__group[data-kind="delete"]')!;
      expect(del.getAttribute("aria-labelledby")).toBe(del.querySelector("h4")!.id);
      expect(text(del.querySelector(".ui-dry__aside"))).toBe("4,120 records");
      expect(text(el.querySelector(".ui-dry__totals"))).toBe("5 changes · 4,126 records · $18.40 charged");
      // Only effects with more to show open; one of them is in the tab order
      expect(rows(el).map((r) => r.dataset.id)).toEqual(["reg", "mail", "cost"]);
      expect(rows(el).map((r) => r.tabIndex)).toEqual([0, -1, -1]);
      expect(text(el.querySelector(".ui-dry__when"))).toContain("Re-run simulation");
    });
  }

  test("opening an effect shows its fields, diff or receipt; cancelable", async () => {
    const el = await make();
    const seen: string[][] = [];
    el.addEventListener("tc-expanded-change", (e) => seen.push((e as CustomEvent<{ expanded: string[] }>).detail.expanded));
    rows(el)[0].click();
    await settle();
    expect(rows(el)[0].getAttribute("aria-expanded")).toBe("true");
    const detail = el.querySelector(`#${rows(el)[0].getAttribute("aria-controls")}`)!;
    expect([...detail.querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => text(c)).join(" "))).toEqual(["Status Active Archived"]);
    rows(el)[1].click();
    await settle();
    expect(text(el.querySelector(".ui-dry__del"))).toBe("Before: −Old subject");
    expect(text(el.querySelector(".ui-dry__ins"))).toBe("After: +New subject");
    rows(el)[2].click();
    await settle();
    expect(text(el.querySelector(".ui-dry__receipt"))).toBe("Amount $18.40");
    expect(seen).toEqual([["reg"], ["reg", "mail"], ["reg", "mail", "cost"]]);
    el.addEventListener("tc-expanded-change", (e) => e.preventDefault(), { once: true });
    rows(el)[0].click();
    await settle();
    expect(el.expanded).toEqual(["reg", "mail", "cost"]);
    rows(el)[0].click();
    await settle();
    expect(rows(el)[0].getAttribute("aria-expanded")).toBe("false");
  });

  test("keys: ↑ / ↓ / Home / End move between the effects that open", async () => {
    const el = await make();
    rows(el)[0].focus();
    key(rows(el)[0], "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(rows(el)[1]);
    expect(rows(el)[1].tabIndex).toBe(0);
    key(rows(el)[1], "End");
    await settle();
    expect(document.activeElement).toBe(rows(el)[2]);
    key(rows(el)[2], "ArrowDown");
    await settle();
    expect(document.activeElement).toBe(rows(el)[2]);
    key(rows(el)[2], "Home");
    await settle();
    expect(document.activeElement).toBe(rows(el)[0]);
  });

  test("Run for real: tc-run, then Running… until onRun settles, then it ran", async () => {
    const el = await make();
    const runs: DryRunRunDetail[] = [];
    const statuses: DryRunStatus[] = [];
    el.addEventListener("tc-run", (e) => runs.push((e as CustomEvent<DryRunRunDetail>).detail));
    el.addEventListener("tc-status-change", (e) => statuses.push((e as CustomEvent<{ status: DryRunStatus }>).detail.status));
    let resolve = () => {};
    el.onRun = () => new Promise<void>((r) => (resolve = r));
    button(el, "Run for real").click();
    await settle();
    expect(runs).toHaveLength(1);
    expect(runs[0].effects).toBe(el.effects);
    const run = button(el, "Running…");
    expect(run.getAttribute("aria-busy")).toBe("true");
    expect(button(el, "Edit").disabled).toBe(true);
    resolve();
    await expect.poll(() => el.status).toBe("ran");
    expect(statuses).toEqual(["ran"]);
    expect(text(el.querySelector(".ui-dry__banner"))).toBe("Done – these changes were made.");
    expect(text(el.querySelector(".ui-dry__pill"))).toBe("Done");
    expect(el.querySelector(".ui-dry__foot")).toBeNull();
    expect(text(el.querySelector('[role="status"]'))).toBe("Done – these changes were made.");
  });

  test("Run: a rejected onRun says nothing changed and can be retried; prevented, onRun doesn't run", async () => {
    const el = await make("clean");
    let calls = 0;
    el.onRun = () => {
      calls++;
      return Promise.reject(new Error("timeout"));
    };
    button(el, "Run for real").click();
    await expect.poll(() => text(el.querySelector(".ui-dry__msg"))).toBe("Couldn't run it. Nothing changed – try again.");
    expect(el.status).toBe("ready");
    expect(button(el, "Run for real").disabled).toBe(false);
    el.addEventListener("tc-run", (e) => e.preventDefault(), { once: true });
    button(el, "Run for real").click();
    await settle();
    expect(calls).toBe(1);
    // A prevented status change keeps it ready
    el.onRun = undefined;
    el.addEventListener("tc-status-change", (e) => e.preventDefault(), { once: true });
    button(el, "Run for real").click();
    await settle();
    expect(el.status).toBe("ready");
  });

  test("Re-run simulation, simulating, failed, empty; Edit and Cancel", async () => {
    const el = await make();
    let edits = 0;
    let cancels = 0;
    el.addEventListener("tc-edit", () => edits++);
    el.addEventListener("tc-cancel", () => cancels++);
    button(el, "Edit").click();
    button(el, "Cancel").click();
    expect([edits, cancels]).toEqual([1, 1]);
    el.addEventListener("tc-resimulate", (e) => e.preventDefault(), { once: true });
    button(el, "Re-run simulation").click();
    await settle();
    expect(el.status).toBe("ready");
    button(el, "Re-run simulation").click();
    await settle();
    expect(el.status).toBe("simulating");
    expect(el.querySelector(".ui-dry__card")!.getAttribute("aria-busy")).toBe("true");
    expect(text(el.querySelector(".ui-dry__pending-text"))).toBe("Simulating what this would do…");
    expect(text(el.querySelector(".ui-dry__pill"))).toBe("Simulating");
    expect(button(el, "Run for real").disabled).toBe(true);
    el.status = "failed";
    el.error = "The register didn't answer.";
    await settle();
    expect(text(el.querySelector(".ui-dry__failed p"))).toBe("The register didn't answer.");
    const again: number[] = [];
    el.addEventListener("tc-resimulate", () => again.push(1));
    button(el.querySelector(".ui-dry__failed")!, "Re-run simulation").click();
    await settle();
    expect(again).toHaveLength(1);
    expect(el.status).toBe("simulating");
    const empty = await make("standard", []);
    expect(text(empty.querySelector(".ui-dry__empty"))).toBe("This action wouldn't change anything.");
  });

  test("React wrapper: uncontrolled expanded survives re-renders; a controlled status stays until the parent changes it", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const dismissed: number[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(DryRun, { title: "Archive", effects: EFFECTS, onDismiss: () => dismissed.push(n), "data-n": n } as React.ComponentProps<typeof DryRun>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-dry-run")!;
    expect(text(el.querySelector(".tc-head__title"))).toBe("Archive");
    rows(el)[0].click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(rows(el)[0].getAttribute("aria-expanded")).toBe("true");
    button(el, "Cancel").click();
    expect(dismissed).toEqual([1]);
    const statuses: DryRunStatus[] = [];
    await act(async () => root.render(React.createElement(DryRun, { effects: EFFECTS, status: "ready", onStatusChange: (s: DryRunStatus) => statuses.push(s) })));
    await settle();
    const held = host.querySelector("tc-dry-run")!;
    button(held, "Re-run simulation").click();
    await settle();
    expect(statuses).toEqual(["simulating"]);
    expect(held.getAttribute("status")).toBe("ready");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-dry-run heading="Archive the survey" description="Requested by an agent" .effects=${EFFECTS} .warnings=${["Two owners are outside your organisation."]} .expanded=${["reg", "mail", "cost"]} .simulatedAt=${Date.UTC(2026, 10, 14, 14, 32)}></tc-dry-run>
        <tc-dry-run look="clean" heading="Archive the survey" status="ran" .effects=${EFFECTS}></tc-dry-run>
        <tc-dry-run look="clean" heading="Archive the survey" status="simulating"></tc-dry-run>
        <tc-dry-run look="standard" heading="Archive the survey" status="failed" error="The register didn't answer."></tc-dry-run>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
