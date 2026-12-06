/*
 * <tc-state-machine> in real browsers: states laid out from the initial one with kind marks and words, labelled
 * arrows and a self-loop, the current state, the path and visit counts, unreachable states, firing events (and
 * preventing it), a blocked event, a state's transitions on Enter, the keyboard, the Table view, the React wrapper,
 * and axe in light and dark.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/state-machine";
import type { StateMachineState, StateMachineTransition, StateMachineTransitionEvent, TcStateMachine } from "../../src/elements/state-machine";
import { StateMachine } from "../../src/elements/react/state-machine";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(cleanup);

const STATES: StateMachineState[] = [
  { id: "draft", label: "Draft", kind: "initial" },
  { id: "review", label: "Under review" },
  { id: "revise", label: "Revisions" },
  { id: "accepted", label: "Accepted", kind: "final" },
  { id: "rejected", label: "Rejected", kind: "error" },
  { id: "archived", label: "Archived" },
];
const TRANSITIONS: StateMachineTransition[] = [
  { from: "draft", to: "review", event: "Submit" },
  { from: "review", to: "revise", event: "Request changes" },
  { from: "revise", to: "review", event: "Resubmit" },
  { from: "review", to: "accepted", event: "Accept", guard: "2 approvals", blocked: "1 of 2 approvals" },
  { from: "review", to: "rejected", event: "Reject" },
  { from: "review", to: "review", event: "Add referee" },
];

const state = (el: Element, id: string) => {
  const i = [...el.querySelectorAll<HTMLElement>(".ui-stm__state")].findIndex((b) => b.querySelector(".ui-stm__label")!.textContent === STATES.find((s) => s.id === id)!.label);
  return el.querySelectorAll<HTMLButtonElement>(".ui-stm__state")[i];
};
const named = (b: Element) => {
  const c = b.cloneNode(true) as Element;
  c.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return c.textContent!.replace(/\s+/g, " ").replace(/ ,/g, ",").replace(/,+/g, ",").trim();
};
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
const fires = (el: Element) => [...el.querySelectorAll<HTMLButtonElement>(".ui-stm__next .ui-stm__fire")];
const make = (history: string[] = ["draft", "review", "revise", "review"]) =>
  fixture<TcStateMachine>(html`<div style="width: 1000px"><tc-state-machine heading="Paper" current="review" .states=${STATES} .transitions=${TRANSITIONS} .history=${history}></tc-state-machine></div>`).then(
    (w) => w.querySelector("tc-state-machine")!,
  );

describe("tc-state-machine", () => {
  test("Clean card; states as a list of buttons with kind words, one tab stop on the current state; arrows and a loop", async () => {
    const el = await make();
    expect(el.dataset.ui).toBe("stm");
    expect(el.dataset.look).toBe("clean");
    const list = el.querySelector("ul.ui-stm__states")!;
    expect(document.getElementById(list.getAttribute("aria-labelledby")!)!.textContent).toBe("Paper");
    expect(el.querySelector(".tc-head__sub")!.textContent).toBe("6 states · 6 transitions · now Under review");
    expect(list.querySelectorAll(".ui-stm__state")).toHaveLength(6);
    expect(list.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(state(el, "review").getAttribute("tabindex")).toBe("0");
    expect(state(el, "draft").dataset.kind).toBe("initial");
    expect(state(el, "draft").querySelector(".ui-stm__meta")!.textContent).toContain("Start");
    expect(state(el, "accepted").querySelector(".ui-stm__meta")!.textContent).toContain("End");
    expect(state(el, "rejected").querySelector(".ui-stm__meta")!.textContent).toContain("Error");
    // Every transition is drawn, the loop included, with its event and guard; the svg is hidden
    const labels = [...el.querySelectorAll(".tc-dg__label")].map((t) => t.textContent);
    expect(labels).toContain("Accept [2 approvals]");
    expect(labels).toContain("Add referee");
    expect(el.querySelectorAll(".tc-dg__edge")).toHaveLength(6);
    expect(el.querySelector(".tc-dg__svg")!.getAttribute("aria-hidden")).toBe("true");
    // The initial state is in the first column
    const x = (id: string) => state(el, id).getBoundingClientRect().left;
    expect(x("draft")).toBeLessThan(x("review"));
    expect(x("review")).toBeLessThan(x("accepted"));
  });

  test("the current state is ringed and tagged; visits, taken arrows and the path; unreachable states flagged", async () => {
    const el = await make();
    const review = state(el, "review");
    expect(review.hasAttribute("data-current")).toBe(true);
    expect(review.getAttribute("aria-current")).toBe("true");
    expect(review.querySelector(".ui-stm__now")!.textContent).toContain("Current");
    expect(el.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
    expect(review.querySelector(".ui-stm__meta")!.textContent).toBe(", 2 visits");
    expect(named(review)).toBe("Current, Under review, 2 visits, 4 outgoing");
    expect([...el.querySelectorAll(".tc-dg__label")].map((t) => t.textContent)).toContain("Resubmit ×1");
    expect(el.querySelectorAll(".ui-stm__edge--taken")).toHaveLength(3);
    expect([...el.querySelectorAll(".ui-stm__crumb")].map((c) => c.textContent)).toEqual(["Draft", "Under review", "Revisions", "Under review"]);
    const archived = state(el, "archived");
    expect(archived.hasAttribute("data-unreachable")).toBe(true);
    expect(archived.querySelector(".ui-stm__meta")!.textContent).toContain("Unreachable");
    expect(state(el, "rejected").hasAttribute("data-unreachable")).toBe(false);
  });

  test("firing an event moves current and grows history; preventDefault keeps both; a blocked event says why", async () => {
    const el = await make();
    const seen: StateMachineTransitionEvent[] = [];
    el.addEventListener("tc-transition", (e) => seen.push((e as CustomEvent<StateMachineTransitionEvent>).detail));
    expect(fires(el).map((b) => named(b))).toEqual(["Request changes to Revisions", "Accept to Accepted, can't fire: 1 of 2 approvals", "Reject to Rejected", "Add referee to Under review"]);
    const accept = fires(el)[1];
    expect(accept.getAttribute("aria-disabled")).toBe("true");
    accept.click();
    await settle();
    expect(seen).toHaveLength(0);
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Accept can't fire: 1 of 2 approvals");
    fires(el)[0].click();
    await settle();
    expect(seen.map((d) => [d.event, d.from, d.to])).toEqual([["Request changes", "review", "revise"]]);
    expect(el.current).toBe("revise");
    expect(el.history).toEqual(["draft", "review", "revise", "review", "revise"]);
    expect(el.querySelector('[role="status"]')!.textContent).toBe("Request changes: Under review to Revisions. Now Revisions");
    expect(state(el, "revise").hasAttribute("data-current")).toBe(true);
    el.addEventListener("tc-transition", (e) => e.preventDefault());
    fires(el)[0].click();
    await settle();
    expect(el.current).toBe("revise");
    expect(el.history).toHaveLength(5);
  });

  test("an end state offers nothing; read-only hides the event buttons", async () => {
    const el = await make();
    el.current = "accepted";
    await settle();
    expect(el.querySelector(".ui-stm__next .ui-stm__none")!.textContent).toBe("An end state – nothing leaves it");
    el.readOnly = true;
    await settle();
    expect(el.querySelector(".ui-stm__next")).toBeNull();
  });

  test("keyboard: arrows move to the nearest state, Home / End; Enter opens a state's transitions, Escape and Close shut them", async () => {
    const el = await make();
    const review = state(el, "review");
    review.focus();
    key(review, "ArrowLeft");
    await expect.poll(() => document.activeElement).toBe(state(el, "draft"));
    key(document.activeElement!, "End");
    await expect.poll(() => document.activeElement?.querySelector(".ui-stm__label")?.textContent).toBe("Archived");
    key(document.activeElement!, "Home");
    await expect.poll(() => document.activeElement).toBe(state(el, "draft"));
    expect(el.querySelectorAll('.ui-stm__state[tabindex="0"]')).toHaveLength(1);
    const asked: (string | null)[] = [];
    el.addEventListener("tc-selected-change", (e) => asked.push((e as CustomEvent).detail.selected));
    state(el, "review").click();
    await settle();
    const panel = el.querySelector<HTMLElement>(".ui-stm__detail")!;
    expect(state(el, "review").getAttribute("aria-expanded")).toBe("true");
    expect(state(el, "review").getAttribute("aria-controls")).toBe(panel.id);
    expect([...panel.querySelectorAll(".ui-stm__rows")[0].querySelectorAll("li")].map((li) => li.textContent!.replace(/\s+/g, " ").trim())).toEqual([
      "Request changes → Revisions taken 1×",
      "Accept [2 approvals] → Accepted 1 of 2 approvals",
      "Reject → Rejected",
      "Add referee ↻ stays",
    ]);
    // The current state's panel can fire too
    expect(panel.querySelectorAll(".ui-stm__fire")).toHaveLength(4);
    key(state(el, "review"), "Escape");
    await settle();
    expect(el.querySelector(".ui-stm__detail")).toBeNull();
    state(el, "draft").click();
    await settle();
    el.querySelector<HTMLButtonElement>(".tc-dg__close")!.click();
    await expect.poll(() => document.activeElement).toBe(state(el, "draft"));
    expect(asked).toEqual(["review", null, "draft", null]);
  });

  test("the Table view lists every transition with what was taken, and names the unreachable states", async () => {
    const el = await make();
    const views = el.querySelectorAll<HTMLButtonElement>(".tc-dg__switch-btn");
    expect([...views].map((b) => [b.textContent, b.getAttribute("aria-pressed")])).toEqual([["Diagram", "true"], ["Table", "false"]]);
    views[1].click();
    await settle();
    expect(el.view).toBe("table");
    const rows = [...el.querySelectorAll("tbody tr")].map((r) => [...r.querySelectorAll("td")].map((td) => td.textContent!.trim()));
    expect(rows[0]).toEqual(["Draft", "Submit", "–", "Under review", "1"]);
    expect(rows[3]).toEqual(["Under review Current", "Accept", "2 approvals", "Accepted", "0"]);
    expect(el.querySelector(".ui-stm__note")!.textContent).toBe("Unreachable: Archived");
    expect(el.querySelector(".ui-stm__states")).toBeNull();
  });

  test("with no states it says so", async () => {
    const el = await fixture<TcStateMachine>(html`<tc-state-machine></tc-state-machine>`);
    expect(el.querySelector(".ui-stm__empty")!.textContent).toBe("No states yet.");
  });

  test("React wrapper: uncontrolled current moves on fire and survives re-renders; controlled waits for the parent", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: string[] = [];
    let bump = () => {};
    function App() {
      const [n, setN] = React.useState(0);
      bump = () => setN((x) => x + 1);
      return React.createElement(StateMachine, { title: "Paper", states: STATES, transitions: TRANSITIONS, onTransition: (t) => void seen.push(t.to), "data-n": n } as React.ComponentProps<typeof StateMachine>);
    }
    await act(async () => root.render(React.createElement(App)));
    await settle();
    const el = host.querySelector("tc-state-machine")!;
    expect(el.querySelector(".tc-head__title")!.textContent).toBe("Paper");
    fires(el)[0].click();
    await settle();
    await act(async () => bump());
    await settle();
    expect(seen).toEqual(["review"]);
    expect(state(el, "review").hasAttribute("data-current")).toBe(true);
    await act(async () => root.unmount());
    const root2 = createRoot(host);
    await act(async () => root2.render(React.createElement(StateMachine, { states: STATES, transitions: TRANSITIONS, current: "draft", onTransition: (t) => void seen.push(`asked ${t.to}`) })));
    await settle();
    const el2 = host.querySelector("tc-state-machine")!;
    fires(el2)[0].click();
    await settle();
    expect(seen).toEqual(["review", "asked review"]);
    expect(state(el2, "draft").hasAttribute("data-current")).toBe(true);
    expect(el2.history).toEqual([]);
    await act(async () => root2.unmount());
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe (${theme}): no violations, diagram and table, a state open`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="width: 1000px; padding: 16px; background: var(--tc-surface-base)">
        <tc-state-machine heading="Paper" current="review" .states=${STATES} .transitions=${TRANSITIONS} .history=${["draft", "review"]} .selected=${"review"}></tc-state-machine>
        <tc-state-machine heading="Paper (table)" view="table" .states=${STATES} .transitions=${TRANSITIONS}></tc-state-machine>
      </div>`);
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }
});
