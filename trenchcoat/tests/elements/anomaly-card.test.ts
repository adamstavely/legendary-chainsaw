/*
 * <tc-anomaly-card> in real browsers: the headline in words and numbers (a cost spike and a quality drop), the chart
 * and its caption and table, causes with their shares and confidence, evidence and where it clusters, an action that
 * asks first (focus, Escape, preventDefault), Mark as expected and Undo, the React wrapper and axe in both looks and
 * both themes.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/anomaly-card";
import {
  anomalyPoint,
  type AnomalyAction,
  type AnomalyActionEvent,
  type AnomalyCause,
  type AnomalyEvidence,
  type AnomalyEvidenceOpen,
  type AnomalyPoint,
  type AnomalySegment,
  type AnomalyStatusChange,
  type AnomalyTarget,
  type TcAnomalyCard,
} from "../../src/elements/anomaly-card";
import { AnomalyCard } from "../../src/elements/react/anomaly-card";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const DAY = 86_400_000;
const START = Date.UTC(2026, 10, 9);
const USD = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
/** Five ordinary days, then 1,640 against 400 expected: 1,240 over, 310% above */
const DAYS: AnomalyPoint[] = [410, 380, 420, 395, 402, 1640].map((value, i) => ({ at: START + i * DAY, value, expected: 400, low: 340, high: 460 }));
const CAUSES: AnomalyCause[] = [
  { id: "inv", kind: "Agent", name: "Invoice matcher", share: 0.75, note: "Retried every invoice" },
  { id: "l1", kind: "Model", name: "large-1", share: 0.25 },
];
const EVIDENCE: AnomalyEvidence[] = [{ id: "r1", label: "Run 8f2c", detail: "6 retries", value: 38, at: START + 5 * DAY + 9 * 3_600_000 }];
const LIMIT: AnomalyAction[] = [{ id: "limit", label: "Set a limit" }];
const LABELS = { chart: "Daily spend", share: "of the extra cost" };

/* The quality drop: Correctness from 4.4 to 3.8 after a prompt change */
const AT = Date.UTC(2026, 10, 3);
const SCORES: AnomalyPoint[] = Array.from({ length: 10 }, (_, i) => ({ at: AT - 5 * DAY + i * DAY, value: i < 5 ? 4.4 : 3.8, expected: 4.4 }));
const PROMPT: AnomalyCause = { id: "v14", kind: "Prompt", name: "Prompt v13 → v14", at: AT, confidence: "high", note: "Went live the day scores fell." };
const QUOTES: AnomalyEvidence[] = [
  { id: "c1", label: "You can claim £60 a night.", detail: "The limit is £120", quote: true },
  { id: "c2", label: "Receipts aren't needed under £50.", quote: true },
];
const SEGMENTS: AnomalySegment[] = [
  { id: "leave", label: "Leave", share: 0.27 },
  { id: "travel", label: "Travel", share: 0.46 },
];
const ROLLBACK: AnomalyAction[] = [
  { id: "rollback", label: "Roll back to v13", status: "rolled-back", done: "Live chats are back on v13.", tone: "danger", confirm: { items: ["The instructions go back to v13", "Chats already answered keep their answers"] } },
];

const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, " ").trim();
const btn = (el: Element, label: string) => [...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === label)!;
const cost = (look: "standard" | "clean" = "standard") =>
  fixture<TcAnomalyCard>(
    html`<tc-anomaly-card look=${look} locale="en-US" metric="Spend" .format=${USD} .labels=${LABELS} .series=${DAYS} .causes=${CAUSES} .evidence=${EVIDENCE} .actions=${LIMIT}></tc-anomaly-card>`,
  );
const quality = (look: "standard" | "clean" = "standard") =>
  fixture<TcAnomalyCard>(
    html`<tc-anomaly-card
      look=${look}
      locale="en-GB"
      metric="Correctness"
      .at=${AT}
      .series=${SCORES}
      .causes=${[PROMPT]}
      .evidence=${QUOTES}
      .segments=${SEGMENTS}
      .actions=${ROLLBACK}
      .statusLabels=${{ "rolled-back": "Rolled back to v13" }}
      .labels=${{ segmentShare: "of failing chats", dismiss: "Dismiss as expected" }}
    ></tc-anomaly-card>`,
  );

describe("tc-anomaly-card", () => {
  for (const look of ["standard", "clean"] as const) {
    test(`${look}: a cost spike – the headline, the status, the chart and its caption`, async () => {
      const el = await cost(look);
      expect(el.dataset.ui).toBe("anc");
      expect(el.dataset.look).toBe(look);
      expect(text(el.querySelector(".ui-anc__headline"))).toBe("$1,240 over expected on Nov 14");
      expect(text(el.querySelector(".ui-anc__subline"))).toBe("Spend was $1,640 against an expected $400 – 310% above");
      expect(text(el.querySelector(".ui-anc__status"))).toBe("Open");
      const chart = el.querySelector("tc-line-chart")!;
      expect(chart.bare).toBe(true);
      expect(chart.data).toHaveLength(6);
      expect(chart.lower).toBe("low");
      expect(chart.compare).toBe("expected");
      expect(text(el.querySelector(".ui-anc__summary"))).toBe("Daily spend from Nov 9 to Nov 14. Usually $340–$460; on Nov 14 it was $1,640.");
    });

    test(`${look}: a quality drop – under expected, the cause in words, the quotes, where it clusters`, async () => {
      const el = await quality(look);
      expect(text(el.querySelector(".ui-anc__headline"))).toBe("0.6 under expected on 3 Nov");
      expect(text(el.querySelector(".ui-anc__subline"))).toBe("Correctness was 3.8 against an expected 4.4 – 14% below");
      expect(text(el.querySelector(".ui-anc__sub"))).toBe("Likely cause");
      expect(text(el.querySelector(".ui-anc__cause-top"))).toBe("Prompt v13 → v14 Prompt · 3 Nov High confidence");
      expect(el.querySelectorAll(".ui-anc__ev q")).toHaveLength(2);
      expect([...el.querySelectorAll(".ui-anc__chip")].map((c) => text(c))).toEqual(["Travel 46% of failing chats", "Leave 27% of failing chats"]);
      expect([...el.querySelectorAll(".ui-anc__buttons button")].map((b) => text(b))).toEqual(["Roll back to v13", "Investigate", "Dismiss as expected"]);
      // No range: no band
      expect(el.querySelector("tc-line-chart")!.lower).toBeUndefined();
    });
  }

  test("anomalyPoint: the given one, else the furthest from expected", () => {
    expect(anomalyPoint(DAYS)!.value).toBe(1640);
    expect(anomalyPoint(DAYS, START + DAY)!.value).toBe(380);
    expect(anomalyPoint(SCORES)!.value).toBe(3.8);
    expect(anomalyPoint([])).toBeUndefined();
  });

  test("Show as table swaps the chart for a table", async () => {
    const el = await cost();
    const toggle = el.querySelector<HTMLButtonElement>(".ui-anc__toggle")!;
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    toggle.click();
    await settle();
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(el.querySelector("tc-line-chart")).toBeNull();
    const rows = [...el.querySelectorAll(".ui-anc__table tbody tr")].map((r) => [...r.children].map((c) => c.textContent!.trim()));
    expect(rows.at(-1)).toEqual(["Nov 14", "$1,640", "$340–$460"]);
  });

  test("causes with their shares, the likely one first; evidence opens", async () => {
    const el = await cost();
    expect(text(el.querySelector(".ui-anc__sub"))).toBe("What drove it");
    const first = el.querySelector(".ui-anc__cause")!;
    expect(text(first.querySelector(".ui-anc__likely"))).toBe("Likely cause");
    expect(text(first.querySelector(".ui-anc__cause-share"))).toBe("75% of the extra cost ($930)");
    expect(first.querySelector<HTMLElement>(".ui-anc__fill")!.style.inlineSize).toBe("75%");
    const opened: string[] = [];
    el.addEventListener("tc-evidence-open", (e) => opened.push((e as CustomEvent<AnomalyEvidenceOpen>).detail.id));
    const ev = el.querySelector<HTMLButtonElement>(".ui-anc__ev")!;
    expect(text(ev)).toBe("Run 8f2c 9:00 AM · 6 retries $38");
    ev.click();
    expect(opened).toEqual(["r1"]);
  });

  test("an action without confirm fires tc-action at once; Investigate names the likely cause", async () => {
    const el = await cost();
    const seen: string[] = [];
    el.addEventListener("tc-action", (e) => seen.push(`${(e as CustomEvent<AnomalyActionEvent>).detail.id}:${(e as CustomEvent<AnomalyActionEvent>).detail.target?.id}`));
    el.addEventListener("tc-investigate", (e) => seen.push(`look:${(e as CustomEvent<AnomalyTarget>).detail.target?.id}`));
    btn(el, "Set a limit").click();
    btn(el, "Investigate").click();
    await settle();
    expect(seen).toEqual(["limit:inv", "look:inv"]);
    expect(el.status).toBe("open");
  });

  test("an action that asks first: says what it does, takes focus, Escape returns to it", async () => {
    const el = await quality();
    btn(el, "Roll back to v13").click();
    await settle();
    const confirm = el.querySelector(".ui-anc__confirm")!;
    expect(confirm.getAttribute("role")).toBe("group");
    expect(text(el.querySelector(`#${confirm.getAttribute("aria-labelledby")}`))).toBe("Roll back to v13?");
    expect([...confirm.querySelectorAll("li")].map((li) => text(li))).toEqual(["The instructions go back to v13", "Chats already answered keep their answers"]);
    await expect.poll(() => document.activeElement).toBe(confirm.querySelector(".ui-anc__go"));
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(el.querySelector(".ui-anc__confirm")).toBeNull();
    await expect.poll(() => document.activeElement).toBe(el.querySelector('.ui-anc__action[data-id="rollback"]'));
  });

  test("confirming fires tc-action then tc-status-change; the card folds, focus goes to Undo; Undo reopens", async () => {
    const el = await quality();
    const seen: unknown[] = [];
    el.addEventListener("tc-action", (e) => seen.push((e as CustomEvent<AnomalyActionEvent>).detail.id));
    el.addEventListener("tc-status-change", (e) => seen.push((e as CustomEvent<AnomalyStatusChange>).detail));
    // Prevented, the confirmation stays
    el.addEventListener("tc-action", (e) => e.preventDefault(), { once: true });
    btn(el, "Roll back to v13").click();
    await settle();
    el.querySelector<HTMLButtonElement>(".ui-anc__go")!.click();
    await settle();
    expect(el.status).toBe("open");
    expect(el.querySelector(".ui-anc__confirm")).not.toBeNull();
    el.querySelector<HTMLButtonElement>(".ui-anc__go")!.click();
    await settle();
    expect(el.status).toBe("rolled-back");
    expect(el.getAttribute("status")).toBe("rolled-back");
    expect(text(el.querySelector(".ui-anc__status"))).toBe("Rolled back to v13");
    expect(text(el.querySelector(".ui-anc__done"))).toBe("Live chats are back on v13.");
    expect(el.querySelector("tc-line-chart")).toBeNull();
    expect(text(el.querySelector('[role="status"]'))).toBe("Rolled back to v13");
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-anc__undo"));
    el.querySelector<HTMLButtonElement>(".ui-anc__undo")!.click();
    await settle();
    expect(el.status).toBe("open");
    await expect.poll(() => document.activeElement).toBe(el.querySelector('.ui-anc__action[data-id="rollback"]'));
    expect(seen).toEqual(["rollback", "rollback", { status: "rolled-back" }, { status: "open" }]);
  });

  test("Mark as expected, then Undo: focus follows, status changes are cancelable", async () => {
    const el = await cost();
    const seen: string[] = [];
    el.addEventListener("tc-status-change", (e) => seen.push((e as CustomEvent<AnomalyStatusChange>).detail.status));
    btn(el, "Mark as expected").click();
    await settle();
    expect(el.status).toBe("expected");
    expect(text(el.querySelector(".ui-anc__status"))).toBe("Expected");
    expect(text(el.querySelector(".ui-anc__done"))).toBe("Marked as expected – it won't alert again.");
    expect(el.querySelector(".ui-anc__action")).toBeNull();
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Expected");
    await expect.poll(() => document.activeElement?.classList.contains("ui-anc__undo")).toBe(true);
    (document.activeElement as HTMLButtonElement).click();
    await settle();
    expect(el.status).toBe("open");
    await expect.poll(() => document.activeElement?.classList.contains("ui-anc__dismiss")).toBe(true);
    el.addEventListener("tc-status-change", (e) => e.preventDefault());
    btn(el, "Mark as expected").click();
    await settle();
    expect(el.status).toBe("open");
    expect(seen).toEqual(["expected", "open", "expected"]);
  });

  test("no series; one cause reads as the likely cause; no expected value, no subline", async () => {
    const empty = await fixture<TcAnomalyCard>(html`<tc-anomaly-card></tc-anomaly-card>`);
    expect(empty.querySelector(".ui-anc__empty")).toBeTruthy();
    const plain = await fixture<TcAnomalyCard>(
      html`<tc-anomaly-card locale="en-US" .series=${DAYS.map(({ at, value }) => ({ at, value }))} .at=${START + 5 * DAY} .causes=${[CAUSES[0]]}></tc-anomaly-card>`,
    );
    expect(text(plain.querySelector(".ui-anc__headline"))).toBe("1,640 on Nov 14");
    expect(plain.querySelector(".ui-anc__subline")).toBeNull();
    expect(text(plain.querySelector(".ui-anc__sub"))).toBe("Likely cause");
    expect(plain.querySelector(".ui-anc__likely")).toBeNull();
  });

  test("narrow: the card keeps its content inside", async () => {
    const wrap = await fixture<HTMLElement>(html`<div style="width: 300px"><tc-anomaly-card .series=${DAYS} .causes=${CAUSES} .evidence=${EVIDENCE} .segments=${SEGMENTS}></tc-anomaly-card></div>`);
    const el = wrap.querySelector("tc-anomaly-card")!;
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  });

  test("React wrapper: uncontrolled status survives re-renders; callbacks get their details", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: unknown[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(AnomalyCard, {
        title: "Spike",
        series: DAYS,
        causes: CAUSES,
        evidence: EVIDENCE,
        actions: LIMIT,
        onStatusChange: (s) => void seen.push(s),
        onAction: (id, _a, t) => void seen.push(`${id}:${t?.id}`),
        onEvidenceOpen: (id) => void seen.push(`ev:${id}`),
        "data-n": n,
      } as React.ComponentProps<typeof AnomalyCard>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-anomaly-card")!;
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Spike");
    btn(el, "Set a limit").click();
    el.querySelector<HTMLButtonElement>(".ui-anc__ev")!.click();
    btn(el, "Mark as expected").click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(el.status).toBe("expected");
    expect(seen).toEqual(["limit:inv", "ev:r1", "expected"]);
    await act(async () => root.unmount());
  });

  test("React wrapper: a controlled status stays until the parent changes it; onAction can refuse", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: unknown[] = [];
    let allow = false;
    const props = {
      series: SCORES,
      causes: [PROMPT],
      actions: ROLLBACK,
      onAction: (id: string) => {
        seen.push(id);
        return allow;
      },
      onStatusChange: (s: string) => void seen.push(s),
    } as React.ComponentProps<typeof AnomalyCard>;
    await act(async () => root.render(React.createElement(AnomalyCard, { ...props, status: "open" })));
    await settle();
    const el = host.querySelector("tc-anomaly-card")!;
    btn(el, "Roll back to v13").click();
    await settle();
    el.querySelector<HTMLButtonElement>(".ui-anc__go")!.click();
    await settle();
    expect(el.querySelector(".ui-anc__confirm")).not.toBeNull();
    allow = true;
    el.querySelector<HTMLButtonElement>(".ui-anc__go")!.click();
    await settle();
    // Controlled: asked, but the parent hasn't changed it yet
    expect(el.status).toBe("open");
    await act(async () => root.render(React.createElement(AnomalyCard, { ...props, status: "rolled-back" })));
    await settle();
    expect(el.status).toBe("rolled-back");
    expect(seen).toEqual(["rollback", "rollback", "rolled-back"]);
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations in either look – open, table, confirming, folded`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="padding: 16px; background: var(--tc-surface-base)">
        <tc-anomaly-card metric="Spend" .format=${USD} .series=${DAYS} .causes=${CAUSES} .evidence=${EVIDENCE} .actions=${LIMIT}></tc-anomaly-card>
        <tc-anomaly-card look="clean" class="table" .series=${DAYS} .causes=${CAUSES}></tc-anomaly-card>
        <tc-anomaly-card look="clean" class="confirming" metric="Correctness" .series=${SCORES} .causes=${[{ ...PROMPT, confidence: "medium" }]} .evidence=${QUOTES} .segments=${SEGMENTS} .actions=${ROLLBACK}></tc-anomaly-card>
        <tc-anomaly-card status="expected" .series=${SCORES} .causes=${[{ ...PROMPT, confidence: "low" }]}></tc-anomaly-card>
      </div>`);
      wrap.querySelector<HTMLButtonElement>(".table .ui-anc__toggle")!.click();
      btn(wrap.querySelector(".confirming")!, "Roll back to v13").click();
      await settle(wrap);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
