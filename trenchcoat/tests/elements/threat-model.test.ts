/*
 * <tc-threat-model> in real browsers: the diagram (boundaries, flows, marks, badges), the threat list and its status
 * filter, picking a threat lights its target, Enter on the diagram narrows the list, keyboard, controlled use, the
 * React wrapper and axe (Clean, light and dark).
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/threat-model";
import type { TcThreatModel, Threat, ThreatBoundary, ThreatElement, ThreatFlow, ThreatSelectedChangeDetail } from "../../src/elements/threat-model";
import { ThreatModel } from "../../src/elements/react/threat-model";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const BOUNDARIES: ThreatBoundary[] = [
  { id: "app", label: "Institute app" },
  { id: "vendor", label: "Third parties" },
];
const ELEMENTS: ThreatElement[] = [
  { id: "user", kind: "actor", label: "Researcher" },
  { id: "api", kind: "process", label: "Upload API", boundary: "app" },
  { id: "store", kind: "store", label: "Paper store", boundary: "app" },
  { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor" },
];
const FLOWS: ThreatFlow[] = [
  { id: "f1", from: "user", to: "api", label: "Upload", data: ["personal", "secret"] },
  { id: "f2", from: "api", to: "store", label: "Text" },
  { id: "f3", from: "api", to: "llm", label: "Prompt", data: ["personal"] },
];
const THREATS: Threat[] = [
  { id: "t1", target: "f3", category: "I", title: "Manuscripts reach the provider", severity: "critical", status: "open", mitigation: "Strip author names." },
  { id: "t2", target: "api", category: "D", title: "Huge PDFs stall the queue", severity: "medium", status: "mitigated", mitigation: "50 MB cap." },
  { id: "t3", target: "api", category: "R", title: "No record of who asked", severity: "low", status: "accepted" },
];

const make = (extra = html``) =>
  fixture<TcThreatModel>(html`<tc-threat-model .elements=${ELEMENTS} .boundaries=${BOUNDARIES} .flows=${FLOWS} .threats=${THREATS}>${extra}</tc-threat-model>`);
const threat = (el: Element, id: string) => el.querySelector<HTMLButtonElement>(`.ui-tmod__threat[data-id="${id}"]`)!;
const node = (el: Element, id: string) => el.querySelector<HTMLButtonElement>(`[data-id="${id}"]:is(.ui-tmod__node, .ui-tmod__flow)`)!;
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

describe("tc-threat-model", () => {
  test("renders the card, boundaries, elements, flows and the list", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("tmod");
    expect(el.getAttribute("role")).toBe("region");
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Threat model");
    expect(el.querySelectorAll(".ui-tmod__zone")).toHaveLength(2);
    expect(el.querySelectorAll(".ui-tmod__node")).toHaveLength(4);
    expect(el.querySelectorAll(".ui-tmod__flow")).toHaveLength(3);
    expect(el.querySelectorAll(".ui-tmod__threat")).toHaveLength(3);
    expect(el.querySelector(".ui-tmod__tally")!.textContent).toBe("1 open · 1 mitigated");
  });

  test("marks personal data, secrets and boundary crossings in words", async () => {
    const el = await make();
    const f1 = node(el, "f1");
    expect(f1.querySelector('[data-mark="personal"]')!.textContent).toBe("Personal");
    expect(f1.querySelector('[data-mark="secret"]')!.textContent).toBe("Secret");
    expect(f1.textContent).toContain("crosses a trust boundary");
    expect(node(el, "f2").querySelector('[data-mark="cross"]')).toBeNull();
    expect(el.querySelectorAll('.ui-tmod__line[data-cross]')).toHaveLength(2);
  });

  test("badges number threats on their targets", async () => {
    const el = await make();
    expect([...node(el, "api").querySelectorAll(".ui-tmod__badge")].map((b) => b.textContent)).toEqual(["2", "3"]);
    expect(node(el, "f3").querySelector(".ui-tmod__badge")!.textContent).toBe("1");
    expect(node(el, "api").textContent).toContain("2 threats");
  });

  test("picking a threat lights its target and shows the mitigation; picking again clears", async () => {
    const el = await make();
    const seen: ThreatSelectedChangeDetail[] = [];
    el.addEventListener("tc-selected-change", (e) => seen.push((e as CustomEvent<ThreatSelectedChangeDetail>).detail));
    threat(el, "t1").click();
    await settle();
    expect(el.selected).toBe("t1");
    expect(seen[0].threat!.id).toBe("t1");
    expect(node(el, "f3").hasAttribute("data-lit")).toBe(true);
    expect(node(el, "api").hasAttribute("data-dim")).toBe(true);
    expect(el.querySelector(".ui-tmod__mitigation")!.textContent).toContain("Strip author names.");
    await expect.poll(() => el.querySelector('[role="status"]')!.textContent).toContain("Prompt is highlighted");
    threat(el, "t1").click();
    await settle();
    expect(el.selected).toBeNull();
    expect(el.querySelector("[data-lit]")).toBeNull();
  });

  test("a prevented tc-selected-change keeps the selection", async () => {
    const el = await make();
    el.addEventListener("tc-selected-change", (e) => e.preventDefault());
    threat(el, "t2").click();
    await settle();
    expect(el.selected).toBeNull();
  });

  test("the status filter narrows the list and the badges", async () => {
    const el = await make();
    const changes: string[] = [];
    el.addEventListener("tc-status-filter-change", (e) => changes.push((e as CustomEvent).detail.statusFilter));
    el.querySelector<HTMLButtonElement>('.ui-tmod__filter[data-filter="open"]')!.click();
    await settle();
    expect(el.statusFilter).toBe("open");
    expect(changes).toEqual(["open"]);
    expect([...el.querySelectorAll(".ui-tmod__threat")].map((b) => (b as HTMLElement).dataset.id)).toEqual(["t1"]);
    expect(node(el, "api").querySelector(".ui-tmod__badge")).toBeNull();
    el.addEventListener("tc-status-filter-change", (e) => e.preventDefault());
    el.querySelector<HTMLButtonElement>('.ui-tmod__filter[data-filter="all"]')!.click();
    await settle();
    expect(el.statusFilter).toBe("open");
  });

  test("Enter on a diagram element lists only its threats; Show all and Escape clear it", async () => {
    const el = await make();
    node(el, "api").click();
    await settle();
    expect([...el.querySelectorAll(".ui-tmod__threat")].map((b) => (b as HTMLElement).dataset.id)).toEqual(["t2", "t3"]);
    expect(el.querySelector(".ui-tmod__scope")!.textContent).toContain("Upload API");
    el.querySelector<HTMLButtonElement>(".ui-tmod__scope button")!.click();
    await settle();
    expect(el.querySelectorAll(".ui-tmod__threat")).toHaveLength(3);
    node(el, "f3").click();
    await settle();
    expect(el.querySelectorAll(".ui-tmod__threat")).toHaveLength(1);
    key(node(el, "f3"), "Escape");
    await settle();
    expect(el.querySelectorAll(".ui-tmod__threat")).toHaveLength(3);
  });

  test("arrow keys rove the diagram and the list, one tab stop each", async () => {
    const el = await make();
    expect([...el.querySelectorAll(".ui-tmod__node, .ui-tmod__flow")].filter((b) => (b as HTMLElement).tabIndex === 0)).toHaveLength(1);
    node(el, "user").focus();
    key(node(el, "user"), "ArrowRight");
    await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.id).toBe("api");
    key(document.activeElement!, "End");
    await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.id).toBe("f3");
    threat(el, "t1").focus();
    key(threat(el, "t1"), "ArrowDown");
    await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.id).toBe("t2");
    key(document.activeElement!, "Home");
    await expect.poll(() => (document.activeElement as HTMLElement)?.dataset.id).toBe("t1");
  });

  test("the wrapper: title, controlled selection, uncontrolled filter survives a re-render", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const picks: (string | null)[] = [];
    let rerender: (n: number) => void = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      rerender = setN;
      return React.createElement(ThreatModel, { title: `Model ${n}`, elements: ELEMENTS, boundaries: BOUNDARIES, flows: FLOWS, threats: THREATS, selected: "t2", onSelectedChange: (id) => picks.push(id) });
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-threat-model")!;
    threat(el, "t1").click();
    el.querySelector<HTMLButtonElement>('.ui-tmod__filter[data-filter="mitigated"]')!.click();
    await act(async () => settle());
    await act(async () => rerender(1));
    await settle();
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Model 1");
    expect(picks).toEqual(["t1"]);
    expect(el.selected).toBe("t2");
    expect(el.statusFilter).toBe("mitigated");
    await act(async () => root.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe: no violations (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style=${theme === "dark" ? "background: #0e0e10; color-scheme: dark" : ""}>
        <tc-threat-model heading="Selected" .elements=${ELEMENTS} .boundaries=${BOUNDARIES} .flows=${FLOWS} .threats=${THREATS} selected="t1"></tc-threat-model>
        <tc-threat-model heading="Filtered" status-filter="accepted" .elements=${ELEMENTS} .boundaries=${BOUNDARIES} .flows=${FLOWS} .threats=${THREATS}></tc-threat-model>
        <tc-threat-model heading="Empty"></tc-threat-model>
      </div>`);
      node(wrap, "api").click();
      await settle();
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
