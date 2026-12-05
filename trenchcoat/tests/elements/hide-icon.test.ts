/*
 * `hide-icon` (TcElement.hideIcon) in real browsers: the card header leaves its icon box out, and puts it back when
 * the toggle goes off – through cardHead(), the chart base's header and an element's own header icon. A nested
 * element reads its own toggle, not its parent's.
 */
import { html } from "lit";
import { afterEach, describe, expect, test } from "vitest";
import "../../src/elements/ai-summary";
import "../../src/elements/bar-chart";
import "../../src/elements/structured-output";
import type { TcAiSummary } from "../../src/elements/ai-summary";
import type { TcBarChart } from "../../src/elements/bar-chart";
import type { TcStructuredOutput } from "../../src/elements/structured-output";
import { cleanup, fixture, settle } from "./helpers";

afterEach(cleanup);

/** The icon boxes this element's own header draws (not a nested element's) */
const icons = (el: Element) => [...el.querySelectorAll(".tc-head__icon")].filter((i) => i.closest("[data-ui]") === el);

describe("hide-icon", () => {
  test("the card header leaves its icon out, and puts it back", async () => {
    const el = await fixture<TcAiSummary>(html`<tc-ai-summary hide-icon status="done" summary="Gist."></tc-ai-summary>`);
    expect(el.hideIcon).toBe(true);
    expect(icons(el)).toHaveLength(0);
    expect(el.querySelector(".tc-head__title")).not.toBeNull();
    el.hideIcon = false;
    await settle();
    expect(icons(el)).toHaveLength(1);
    el.toggleAttribute("hide-icon", true);
    await settle();
    expect(icons(el)).toHaveLength(0);
  });

  test("a chart's header follows it", async () => {
    const data = [{ label: "A", value: 1 }, { label: "B", value: 2 }];
    const el = await fixture<TcBarChart>(html`<div style="width: 600px"><tc-bar-chart heading="Samples" .data=${data}></tc-bar-chart></div>`);
    const chart = el.querySelector("tc-bar-chart") as TcBarChart;
    expect(icons(chart)).toHaveLength(1);
    chart.hideIcon = true;
    await settle();
    expect(icons(chart)).toHaveLength(0);
  });

  test("structured output's own header icon follows it", async () => {
    const el = await fixture<TcStructuredOutput>(html`<tc-structured-output .text=${`{"a": 1}`}></tc-structured-output>`);
    expect(el.querySelector(".ui-so__head-icon")).not.toBeNull();
    el.hideIcon = true;
    await settle();
    expect(el.querySelector(".ui-so__head-icon")).toBeNull();
    expect(el.querySelector(".ui-so__heading")?.textContent).toBe("Output");
  });

  test("a nested element keeps its icon unless it hides its own", async () => {
    const outer = await fixture<TcAiSummary>(html`<tc-ai-summary hide-icon status="done" summary="Gist."
      ><tc-ai-summary status="done" summary="Inner."></tc-ai-summary
    ></tc-ai-summary>`);
    const inner = outer.querySelector("tc-ai-summary") as TcAiSummary;
    await settle();
    expect(icons(outer)).toHaveLength(0);
    expect(icons(inner)).toHaveLength(1);
  });
});
