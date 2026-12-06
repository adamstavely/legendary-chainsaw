/*
 * <tc-agent-tree> in real browsers – the React component's contract and regression checks, ported.
 */
import { html } from "lit";
import axe from "axe-core";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, test, vi } from "vitest";
import "../../src/elements/agent-tree";
import type { AgentTreeSteer, TcAgentTree, TreeAgent } from "../../src/elements/agent-tree";
import { AgentTree } from "../../src/elements/react/agent-tree";
import { cleanup, finish, fixture, settle } from "./helpers";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
/** Counts the element's renders from now on */
const renders = (el: TcAgentTree) => vi.spyOn(el as unknown as { render: () => unknown }, "render");

const ROOT: TreeAgent = {
  id: "lead",
  name: "Lead",
  task: "Plan the migration",
  status: "done",
  children: [
    { id: "a", name: "Schema", task: "Map the tables", status: "done" },
    { id: "b", name: "Tests", task: "Port the tests", status: "queued" },
  ],
};
const tree: TreeAgent = {
  id: "lead",
  name: "Lead",
  task: "Plan",
  status: "running",
  children: [{ id: "w", name: "Writer", task: "Draft", status: "waiting", ask: "Publish?", children: [{ id: "s", name: "Search", task: "Find", status: "done" }] }],
};
const byText = (el: Element, selector: string, text: string | RegExp) =>
  [...el.querySelectorAll<HTMLElement>(selector)].find((b) => (typeof text === "string" ? b.textContent!.trim() === text || b.getAttribute("aria-label") === text : text.test(b.textContent!) || text.test(b.getAttribute("aria-label") ?? "")))!;

describe("tc-agent-tree", () => {
  test("the host is the root; wide trees lay the first level side by side", async () => {
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree style="width: 800px" .root=${ROOT} now="0"></tc-agent-tree>`);
    await settle();
    expect(el.dataset.ui).toBe("agt");
    expect(el.dataset.look).toBe("clean");
    expect(el.hasAttribute("data-wide")).toBe(true);
    el.style.width = "400px";
    await expect.poll(() => el.hasAttribute("data-wide"), { timeout: 3000 }).toBe(false);
  });

  for (const look of ["standard", "clean"] as const) {
    describe(look, () => {
      test("connectors are drawn and follow a moving card without a render per frame", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} style="width: 800px" .root=${ROOT} now="0"></tc-agent-tree>`);
        const paths = () => [...el.querySelectorAll(".ui-agt__links:not(.ui-agt__dots) path")].map((p) => p.getAttribute("d"));
        await expect.poll(() => paths().length, { timeout: 3000 }).toBeGreaterThan(0);
        const start = paths();
        expect(el.querySelectorAll(".ui-agt__dots circle").length).toBeGreaterThan(0);
        const count = renders(el);
        // The follow loop runs ~900ms after mount: move a card 1px per frame meanwhile
        const card = el.querySelector<HTMLElement>('.ui-agt__node[data-id="b"]')!;
        for (let i = 1; i <= 20; i++) {
          card.style.translate = `${i}px 0`;
          await frame();
        }
        expect(paths()).not.toEqual(start);
        // Far fewer renders than the 20 frames – a stalled runner stretches them over seconds, so the once-a-second
        // clock can add a few renders of its own
        expect(count.mock.calls.length).toBeLessThan(10);
      });

      test("no renders once still", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${ROOT} now="0"></tc-agent-tree>`);
        await wait(1600);
        const count = renders(el);
        await wait(600);
        expect(count).not.toHaveBeenCalled();
      });

      test("uncontrolled collapsed folds and fires; prevented, it only fires", async () => {
        const seen: string[][] = [];
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0" @tc-collapsed-change=${(e: CustomEvent<{ collapsed: string[] }>) => seen.push(e.detail.collapsed)}></tc-agent-tree>`);
        const button = [...el.querySelectorAll<HTMLButtonElement>(".ui-agt__fold")].pop()!;
        button.click();
        await settle();
        expect(seen).toEqual([["w"]]);
        expect(button.getAttribute("aria-expanded")).toBe("false");
        expect(button.getAttribute("aria-label")).toBe("+1 sub-agents of Writer");

        const c = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0" .collapsed=${[]} @tc-collapsed-change=${(e: Event) => e.preventDefault()}></tc-agent-tree>`);
        const b2 = [...c.querySelectorAll<HTMLButtonElement>(".ui-agt__fold")].pop()!;
        b2.click();
        await settle();
        expect(b2.getAttribute("aria-expanded")).toBe("true");
        c.collapsed = ["w"];
        await settle();
        expect(b2.getAttribute("aria-expanded")).toBe("false");
      });

      test("an async answer waits, and a rejection keeps the window open and says so", async () => {
        let fail: (e: Error) => void = () => {};
        const resolver = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
        const fired: string[] = [];
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0" .resolver=${resolver} @tc-resolve=${(e: CustomEvent<{ action: string }>) => fired.push(e.detail.action)}></tc-agent-tree>`);
        byText(el, ".ui-agt__sum-btn", /needs you/).click();
        await settle();
        const approve = byText(el, ".ui-agt__btn", "Approve") as HTMLButtonElement;
        approve.click();
        await settle();
        expect(resolver).toHaveBeenCalledWith(expect.objectContaining({ id: "w" }), "approve");
        expect(fired).toEqual(["approve"]);
        expect(approve.disabled).toBe(true);
        fail(new Error("offline"));
        await settle();
        expect(el.querySelector('[role="alert"]')!.textContent).toMatch(/try again/);
        expect((byText(el, ".ui-agt__btn", "Approve") as HTMLButtonElement).disabled).toBe(false);
      });

      test("the internal clock writes running times without a render, and pauses while hidden", async () => {
        vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
        const running: TreeAgent = { id: "r", name: "Runner", task: "Work", status: "running", started: Date.now() };
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${running}></tc-agent-tree>`);
        const time = () => el.querySelector(".ui-agt__time")!.textContent;
        const count = renders(el);
        vi.advanceTimersByTime(3000);
        expect(time()).toBe(" · 3s");
        expect(count).not.toHaveBeenCalled();
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
        document.dispatchEvent(new Event("visibilitychange"));
        expect(vi.getTimerCount()).toBe(0);
        delete (document as { visibilityState?: unknown }).visibilityState;
        vi.advanceTimersByTime(3000);
        document.dispatchEvent(new Event("visibilitychange"));
        expect(time()).toBe(" · 6s");
        el.remove();
        expect(vi.getTimerCount()).toBe(0);
      });

      /* WCAG pass */
      test("nested lists, no tree roles, fold names contain their visible text", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0"></tc-agent-tree>`);
        expect(el.querySelector('[role="tree"], [role="treeitem"], [role="group"]')).toBeNull();
        const outer = el.querySelector('[role="list"][aria-label="Agents"]')!;
        const items = el.querySelectorAll('[role="listitem"]');
        expect(items.length).toBe(3);
        expect(outer.contains(el.querySelector('[role="list"][aria-label="Started by Writer"]'))).toBe(true);
        for (const li of items) expect(li.hasAttribute("aria-label")).toBe(false);
        const fold = byText(el, ".ui-agt__fold", "1 sub-agents of Writer");
        expect(fold.textContent!.trim()).toBe("1");
        expect(fold.getAttribute("aria-expanded")).toBe("true");
      });

      test("selectable: the name is a button firing tc-select; the card is not focusable and holds no nested control", async () => {
        const picked: string[] = [];
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0" selectable @tc-select=${(e: CustomEvent<{ agent: TreeAgent }>) => picked.push(e.detail.agent.id)}></tc-agent-tree>`);
        byText(el, ".ui-agt__select", "Writer").click();
        expect(picked).toEqual(["w"]);
        el.querySelector<HTMLElement>('.ui-agt__node[data-id="s"] .ui-agt__task')!.click();
        expect(picked).toEqual(["w", "s"]);
        for (const node of el.querySelectorAll(".ui-agt__node")) {
          expect(node.hasAttribute("tabindex")).toBe(false);
          expect(node.getAttribute("role")).toBeNull();
        }
      });

      test("the run summary is not a live region; a narrow status is there from the start", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0"></tc-agent-tree>`);
        expect(el.querySelector("[aria-live]")).toBeNull();
        const status = el.querySelector('[role="status"]')!;
        expect(status.textContent).toBe("1 agent needs you");
      });

      test("Esc in the window returns focus to the button that opened it", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0"></tc-agent-tree>`);
        const trigger = byText(el, ".ui-agt__sum-btn", /needs you/);
        trigger.click();
        await settle();
        const approve = byText(el, ".ui-agt__btn", "Approve");
        expect(document.activeElement).toBe(approve);
        approve.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        await settle();
        expect(el.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(trigger);
      });

      test("answering the last one closes the window without dropping focus to <body>", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0"></tc-agent-tree>`);
        const trigger = byText(el, ".ui-agt__sum-btn", /needs you/);
        trigger.click();
        await settle();
        const approve = byText(el, ".ui-agt__btn", "Approve");
        approve.focus();
        approve.click();
        await settle();
        await wait(0);
        expect(el.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(trigger);
      });

      test("a click elsewhere closes the window", async () => {
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${tree} now="0"></tc-agent-tree>`);
        byText(el, ".ui-agt__sum-btn", /needs you/).click();
        await settle();
        expect(el.querySelector('[role="dialog"]')).not.toBeNull();
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        await settle();
        expect(el.querySelector('[role="dialog"]')).toBeNull();
      });

      test("folding a branch that holds focus moves it to the branch's fold button; leaving cards are inert", async () => {
        const deep: TreeAgent = { ...tree, children: [{ ...tree.children![0], children: [{ id: "s", name: "Search", task: "Find", status: "done", children: [{ id: "x", name: "Fetch", task: "Get", status: "done" }] }] }] };
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${deep} now="0" .collapsed=${[]}></tc-agent-tree>`);
        byText(el, ".ui-agt__fold", "1 sub-agents of Search").focus();
        el.collapsed = ["w"];
        await settle();
        await wait(0);
        const leaving = el.querySelectorAll(".ui-agt__node[data-leaving]");
        expect(leaving.length).toBeGreaterThan(0);
        for (const node of leaving) expect((node as HTMLElement).inert).toBe(true);
        expect(document.activeElement).toBe(byText(el, ".ui-agt__fold", "+2 sub-agents of Writer"));
      });

      test("avatars and tool marks are cloned into the cards", async () => {
        const mark = (name: string) => {
          const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          s.setAttribute("data-mark", name);
          return s;
        };
        const agent: TreeAgent = { id: "r", name: "Runner", task: "Work", status: "done", avatar: mark("logo"), tools: [mark("gh"), mark("gh")] };
        const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${agent} now="0"></tc-agent-tree>`);
        expect(el.querySelector('.ui-agt__avatar[data-logo] svg[data-mark="logo"]')).toBeTruthy();
        expect(el.querySelectorAll('.ui-agt__tool svg[data-mark="gh"]')).toHaveLength(2);
        expect(agent.avatar!.isConnected).toBe(false);
      });
    });
  }

  test("off screen: the connectors stop following and the tree is marked; back on screen it catches up", async () => {
    const wrap = await fixture<HTMLDivElement>(html`<div style="padding-top: 0"><tc-agent-tree .root=${ROOT} now="0"></tc-agent-tree></div>`);
    const el = wrap.querySelector("tc-agent-tree")!;
    await wait(1500);
    wrap.style.paddingTop = "5000px";
    await expect.poll(() => el.querySelector(".ui-agt__tree")!.hasAttribute("data-offscreen"), { timeout: 3000 }).toBe(true);
    el.root = { ...ROOT, children: [...ROOT.children!, { id: "c", name: "Docs", task: "Write", status: "running" }] };
    await settle();
    expect((el as unknown as { raf: number }).raf).toBe(0);
    wrap.style.paddingTop = "0";
    await expect.poll(() => el.querySelector(".ui-agt__tree")!.hasAttribute("data-offscreen"), { timeout: 3000 }).toBe(false);
  });

  test("queued and stopped cards fade their marks, not their text", async () => {
    await fixture(html`<tc-agent-tree .root=${ROOT} now="0"></tc-agent-tree>`);
    const css = (customElements.get("tc-agent-tree") as unknown as { css: string }).css;
    expect(css).not.toMatch(/\.ui-agt__node\[data-status="queued"\][^{]*\{ opacity/);
    expect(css).toMatch(/:is\(\.ui-agt__avatar, \.ui-agt__tools\) \{ opacity/);
  });

  test("timers stop when the element leaves the page", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree .root=${{ ...tree, started: 1 }}></tc-agent-tree>`);
    el.collapsed = ["w"];
    await el.updateComplete;
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
  });

  /* ---------- Context, handoffs and steering ---------- */

  const LIMIT = 200_000;
  const busy: TreeAgent = {
    id: "lead",
    name: "Lead",
    task: "Plan",
    status: "running",
    context: { used: 100_000, limit: LIMIT },
    children: [
      { id: "r", name: "Researcher", task: "Find sources", status: "done", context: { used: 170_000, limit: LIMIT } },
      { id: "w", name: "Writer", task: "Draft", status: "waiting", ask: "Publish?", context: { used: 195_000, limit: LIMIT }, children: [{ id: "s", name: "Search", task: "Find", status: "failed" }] },
    ],
  };
  const node = (el: Element, id: string) => el.querySelector<HTMLElement>(`.ui-agt__node[data-id="${id}"]`)!;

  for (const look of ["standard", "clean"] as const)
    test(`context: a meter per card, its words and tone from 80 % and 95 % (${look})`, async () => {
      const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} style="width: 800px" .root=${busy} now="0"></tc-agent-tree>`);
      const meter = (id: string) => node(el, id).querySelector<HTMLElement>(".ui-agt__ctx-bar")!;
      expect(meter("lead").role).toBe("meter");
      expect(meter("lead").getAttribute("aria-label")).toBe("Context of Lead");
      expect(meter("lead").getAttribute("aria-valuenow")).toBe("100000");
      expect(meter("lead").getAttribute("aria-valuemax")).toBe("200000");
      expect(meter("lead").getAttribute("aria-valuetext")).toBe("50% of the context used");
      expect(node(el, "lead").querySelector(".ui-agt__ctx")!.getAttribute("data-tone")).toBe("normal");
      expect(node(el, "lead").querySelector(".ui-agt__ctx-text")!.textContent!.trim()).toBe("50% context");
      expect(node(el, "r").querySelector(".ui-agt__ctx")!.getAttribute("data-tone")).toBe("warning");
      expect(node(el, "r").querySelector(".ui-agt__ctx-text")!.textContent!.trim()).toBe("85% context · filling up");
      expect(node(el, "r").querySelector(".ui-agt__ctx-text svg")).toBeTruthy();
      expect(node(el, "w").querySelector(".ui-agt__ctx")!.getAttribute("data-tone")).toBe("danger");
      expect(meter("w").getAttribute("aria-valuetext")).toBe("98% of the context used, nearly full");
      expect(node(el, "s").querySelector(".ui-agt__ctx")).toBeNull();
      expect(getComputedStyle(node(el, "w").querySelector(".ui-agt__ctx-fill")!).width).not.toBe("0px");
    });

  test("handoff: the receiving card says so, a light runs up and down the connectors, a new `at` replays it", async () => {
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree style="width: 800px" .root=${busy} now="0"></tc-agent-tree>`);
    await expect.poll(() => el.querySelectorAll(".ui-agt__links:not(.ui-agt__dots) path").length, { timeout: 3000 }).toBeGreaterThan(2);
    // From a grandchild to its uncle: up two connectors, down one
    el.lastHandoff = { from: "s", to: "r", at: 1, summary: "12 sources, ranked" };
    await settle();
    const note = node(el, "r").querySelector(".ui-agt__handoff")!;
    expect(note.textContent!.replace(/\s+/g, " ").trim()).toBe("Handed off from Search · 12 sources, ranked");
    expect(node(el, "r").hasAttribute("data-handoff")).toBe(true);
    expect(node(el, "w").hasAttribute("data-handoff")).toBe(false);
    expect([...el.querySelectorAll('[role="status"]')].map((s) => s.textContent)).toContain("Search handed off to Researcher: 12 sources, ranked.");
    const beams = () => [...el.querySelectorAll<SVGPathElement>(".ui-agt__beams .ui-agt__beam")];
    expect(beams().map((b) => b.hasAttribute("data-reverse"))).toEqual([true, true, false]);
    expect(beams().every((b) => b.getAttribute("d"))).toBe(true);
    expect(el.querySelector(".ui-agt__beams")!.getAttribute("aria-hidden")).toBe("true");
    // The light lives outside the connectors' layer, which repaints by index
    expect(el.querySelector(".ui-agt__links:not(.ui-agt__dots) .ui-agt__beam")).toBeNull();
    const first = beams()[0];
    el.lastHandoff = { from: "s", to: "r", at: 2, summary: "12 sources, ranked" };
    await settle();
    expect(beams()[0]).not.toBe(first);
    // Parent to child: one connector, forwards
    el.lastHandoff = { from: "lead", to: "w", at: 3 };
    await settle();
    expect(beams().map((b) => b.hasAttribute("data-reverse"))).toEqual([false]);
    expect(node(el, "w").querySelector(".ui-agt__handoff")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Handed off from Lead");
    expect(node(el, "r").querySelector(".ui-agt__handoff")).toBeNull();
    el.lastHandoff = null;
    await settle();
    expect(el.querySelector(".ui-agt__beams, .ui-agt__handoff, [data-handoff]")).toBeNull();
  });

  test("handoff with reduced motion: no light, the card's ring and note still say it", async () => {
    const real = window.matchMedia.bind(window);
    vi.spyOn(window, "matchMedia").mockImplementation((q: string) => (q.includes("prefers-reduced-motion") ? ({ ...real(q), matches: true, media: q } as MediaQueryList) : real(q)));
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree style="width: 800px" .root=${busy} now="0" .lastHandoff=${{ from: "r", to: "w", at: 5 }}></tc-agent-tree>`);
    await settle();
    expect(el.querySelector(".ui-agt__beams")).toBeNull();
    expect(node(el, "w").hasAttribute("data-handoff")).toBe(true);
    expect(node(el, "w").querySelector(".ui-agt__handoff")).toBeTruthy();
  });

  for (const look of ["standard", "clean"] as const)
    test(`steer: a button on every agent that isn't done opens its window; actions follow the status (${look})`, async () => {
      const el = await fixture<TcAgentTree>(html`<tc-agent-tree look=${look} .root=${busy} now="0" steerable></tc-agent-tree>`);
      // A Steer window hides while its button is scrolled out of view: bring each into view before opening it
      const btn = (id: string) => {
        const b = node(el, id).querySelector<HTMLButtonElement>(".ui-agt__steer-btn");
        b?.scrollIntoView({ block: "center" });
        return b;
      };
      expect(btn("r")).toBeNull();
      expect(btn("lead")!.textContent!.replace(/\s+/g, " ").trim()).toBe("Steer Lead");
      expect(btn("lead")!.getAttribute("aria-haspopup")).toBe("dialog");
      expect(btn("lead")!.getAttribute("aria-expanded")).toBe("false");
      const actions = () => [...el.querySelectorAll<HTMLButtonElement>(".ui-agt__steer .ui-agt__btn")].map((b) => b.textContent!.trim());
      btn("w")!.click();
      await settle();
      const dialog = el.querySelector<HTMLElement>(".ui-agt__steer")!;
      expect(dialog.getAttribute("role")).toBe("dialog");
      expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)!.textContent).toBe("Steer Writer");
      expect(actions()).toEqual(["Approve", "Pause", "Send"]);
      expect(btn("w")!.getAttribute("aria-expanded")).toBe("true");
      await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-agt__steer-field"));
      expect(el.querySelector("label.ui-agt__steer-label")!.getAttribute("for")).toBe(el.querySelector(".ui-agt__steer-field")!.id);
      btn("s")!.click();
      await settle();
      expect(actions()).toEqual(["Retry", "Send"]);
      btn("lead")!.click();
      await settle();
      expect(actions()).toEqual(["Pause", "Send"]);
      // The same button again closes it
      btn("lead")!.click();
      await settle();
      expect(el.querySelector(".ui-agt__steer")).toBeNull();
    });

  test("steer: an action fires tc-steer with what was typed and closes; prevented, it stays open; Send waits for words", async () => {
    const seen: AgentTreeSteer[] = [];
    let block = false;
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree .root=${busy} now="0" steerable @tc-steer=${(e: CustomEvent<AgentTreeSteer>) => {
      seen.push(e.detail);
      if (block) e.preventDefault();
    }}></tc-agent-tree>`);
    const trigger = node(el, "w").querySelector<HTMLButtonElement>(".ui-agt__steer-btn")!;
    trigger.scrollIntoView({ block: "center" });
    trigger.focus();
    trigger.click();
    await settle();
    const send = () => el.querySelector<HTMLButtonElement>('.ui-agt__steer [data-action="message"]')!;
    expect(send().getAttribute("aria-disabled")).toBe("true");
    send().click();
    expect(seen).toEqual([]);
    const field = el.querySelector<HTMLTextAreaElement>(".ui-agt__steer-field")!;
    field.value = "  Keep it short  ";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(send().getAttribute("aria-disabled")).toBe("false");
    block = true;
    send().click();
    await settle();
    expect(seen.at(-1)).toMatchObject({ agentId: "w", action: "message", message: "Keep it short" });
    expect(seen.at(-1)!.agent.name).toBe("Writer");
    expect(el.querySelector(".ui-agt__steer")).toBeTruthy();
    block = false;
    el.querySelector<HTMLButtonElement>('.ui-agt__steer [data-action="approve"]')!.click();
    await settle();
    expect(seen.at(-1)).toMatchObject({ agentId: "w", action: "approve", message: "Keep it short" });
    await expect.poll(() => el.querySelector(".ui-agt__steer")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    // ⌘/Ctrl + Enter sends; Escape closes and hands focus back
    trigger.click();
    await settle();
    const again = el.querySelector<HTMLTextAreaElement>(".ui-agt__steer-field")!;
    expect(again.value).toBe("");
    again.value = "Cite the audit";
    again.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    again.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, metaKey: true, bubbles: true, cancelable: true }));
    await settle();
    expect(seen.at(-1)).toMatchObject({ action: "message", message: "Cite the audit" });
    trigger.click();
    await settle();
    await expect.poll(() => document.activeElement).toBe(el.querySelector(".ui-agt__steer-field"));
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(el.querySelector(".ui-agt__steer")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test("steer: the button doesn't select the card", async () => {
    const picked: string[] = [];
    const el = await fixture<TcAgentTree>(html`<tc-agent-tree .root=${busy} now="0" steerable selectable @tc-select=${(e: CustomEvent<{ agent: TreeAgent }>) => picked.push(e.detail.agent.id)}></tc-agent-tree>`);
    node(el, "lead").querySelector<HTMLButtonElement>(".ui-agt__steer-btn")!.click();
    await settle();
    expect(picked).toEqual([]);
    expect(el.querySelector(".ui-agt__steer")).toBeTruthy();
  });

  test("wrapper: onSteer gets the agent it was given, turns the buttons on, and false keeps the window open", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const seen: [string, string, string][] = [];
    let keep = true;
    await act(async () =>
      root.render(
        React.createElement(AgentTree, {
          root: busy as React.ComponentProps<typeof AgentTree>["root"],
          now: 0,
          lastHandoff: { from: "r", to: "w", at: 1 },
          onSteer: (agent, action, message) => {
            seen.push([agent.name, action, message]);
            return keep ? false : undefined;
          },
        }),
      ),
    );
    await settle();
    const el = host.querySelector("tc-agent-tree")!;
    expect(node(el, "w").querySelector(".ui-agt__handoff")).toBeTruthy();
    node(el, "lead").querySelector<HTMLButtonElement>(".ui-agt__steer-btn")!.click();
    await settle();
    el.querySelector<HTMLButtonElement>('.ui-agt__steer [data-action="pause"]')!.click();
    await settle();
    expect(seen).toEqual([["Lead", "pause", ""]]);
    expect(el.querySelector(".ui-agt__steer")).toBeTruthy();
    keep = false;
    el.querySelector<HTMLButtonElement>('.ui-agt__steer [data-action="pause"]')!.click();
    await settle();
    await expect.poll(() => el.querySelector(".ui-agt__steer")).toBeNull();
    await act(async () => root.unmount());
    host.remove();
  });

  for (const theme of ["light", "dark"] as const)
    test(`axe: context, a handoff and an open Steer window in both looks (${theme})`, async () => {
      const wrap = await fixture(html`<div data-tc-theme=${theme} style="background: Canvas">
        <tc-agent-tree .root=${busy} now="0" steerable .lastHandoff=${{ from: "s", to: "r", at: 1, summary: "12 sources" }}></tc-agent-tree>
        <tc-agent-tree look="clean" heading="Clean run" .root=${busy} now="0" steerable .lastHandoff=${{ from: "lead", to: "w", at: 1 }}></tc-agent-tree>
      </div>`);
      wrap.querySelector<HTMLButtonElement>('tc-agent-tree[look="clean"] .ui-agt__steer-btn')!.click();
      await settle();
      await finish(wrap);
      const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });

  test("axe: no violations in either look", async () => {
    const wrap = await fixture(html`<div>
      <tc-agent-tree .root=${tree} now="0" selectable></tc-agent-tree>
      <tc-agent-tree look="clean" heading="Clean run" .root=${ROOT} now="0"></tc-agent-tree>
    </div>`);
    await finish(wrap);
    const result = await axe.run(wrap, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
