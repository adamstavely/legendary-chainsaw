/*
 * src/elements/internal/meter.ts – the threshold tone and the role="meter" element shared by Meter Row, Usage Meter,
 * Rate Limit Status, Session State, Session Context Bar and Context Window.
 */
import { html, render } from "lit";
import { afterEach, describe, expect, test } from "vitest";
import { meterBar, meterTone } from "../../src/elements/internal/meter";

afterEach(() => document.body.replaceChildren());

describe("meterTone", () => {
  test("normal below warnAt, warning from it, danger from dangerAt – reaching one counts", () => {
    expect([0, 0.74, 0.75, 0.89, 0.9, 1.2].map((r) => meterTone(r, 0.75, 0.9))).toEqual(["normal", "normal", "warning", "warning", "danger", "danger"]);
  });
  test("danger wins when the thresholds cross", () => {
    expect(meterTone(0.8, 0.9, 0.5)).toBe("danger");
  });
});

describe("meterBar", () => {
  const draw = (o: Partial<Parameters<typeof meterBar>[0]> = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    render(meterBar({ cls: "x-meter", max: 100, now: 62, valueText: "62% of $500", label: "Budget", content: html`<i></i>`, ...o }), host);
    return host.querySelector<HTMLElement>(".x-meter")!;
  };

  test("a meter with its values, named by its label, with no tone unless asked", () => {
    const m = draw();
    expect(m.tagName).toBe("DIV");
    expect(m.getAttribute("role")).toBe("meter");
    expect(m.getAttribute("aria-label")).toBe("Budget");
    expect([m.getAttribute("aria-valuemin"), m.getAttribute("aria-valuemax"), m.getAttribute("aria-valuenow")]).toEqual(["0", "100", "62"]);
    expect(m.getAttribute("aria-valuetext")).toBe("62% of $500");
    expect(m.hasAttribute("data-tone")).toBe(false);
    expect(m.querySelector("i")).not.toBeNull();
  });

  test("a span with a tone; labelledBy replaces the label", () => {
    const m = draw({ tag: "span", tone: "warning", labelledBy: "t1" });
    expect(m.tagName).toBe("SPAN");
    expect(m.dataset.tone).toBe("warning");
    expect(m.getAttribute("aria-labelledby")).toBe("t1");
    expect(m.hasAttribute("aria-label")).toBe(false);
  });
});
