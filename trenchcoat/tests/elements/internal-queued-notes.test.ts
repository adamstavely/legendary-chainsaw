/*
 * src/elements/internal/queued-notes.ts – the queue of notes Run Controls and Agent Steering share: chips in order,
 * numbers, the element's own buttons, ✕ with its name, and focus moving on before a note goes.
 */
import { html, render } from "lit";
import { afterEach, describe, expect, test, vi } from "vitest";
import { queuedNotes, type QueuedNotesOptions } from "../../src/elements/internal/queued-notes";

afterEach(() => document.body.replaceChildren());

type Note = { id: string; text: string };
const host = document.createElement("div");
const draw = <T,>(o: QueuedNotesOptions<T>) => {
  if (!host.isConnected) document.body.append(host);
  render(queuedNotes(o), host);
  return host;
};
const text = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

describe("queuedNotes", () => {
  test("nothing for an empty queue", () => {
    draw({ ui: "q", listClass: "q-list", notes: [], text: (s: string) => s });
    expect(host.querySelector("ol")).toBeNull();
  });

  test("an ordered list of chips, numbered, named, tracked, with the element's buttons", () => {
    const notes: Note[] = [
      { id: "a", text: "One" },
      { id: "b", text: "Two" },
    ];
    draw({
      ui: "q",
      listClass: "q-list",
      label: "2 queued",
      notes,
      key: (n) => n.id,
      text: (n) => n.text,
      numbered: true,
      track: (n) => `queued:${n.id}`,
      actions: (n) => html`<button class="q-now">Now ${n.id}</button>`,
    });
    const list = host.querySelector("ol.q-list")!;
    expect(list.getAttribute("aria-label")).toBe("2 queued");
    const chips = [...list.querySelectorAll<HTMLElement>("li.ui-q__chip")];
    expect(chips.map(text)).toEqual(["1One Now a", "2Two Now b"]);
    expect(chips.map((c) => c.dataset.track)).toEqual(["queued:a", "queued:b"]);
    expect(chips[0].querySelector(".ui-q__chip-n")!.getAttribute("aria-hidden")).toBe("true");
    expect(host.querySelector(".ui-q__chip-x")).toBeNull();
  });

  test("✕ has its name and focus key, can be disabled, and hands focus on before the note goes", () => {
    const field = document.createElement("textarea");
    document.body.append(field);
    let notes = ["One", "Two", "One"];
    const onRemove = vi.fn((_: string, i: number) => {
      notes = notes.filter((_, j) => j !== i);
      redraw();
    });
    const redraw = (disabled = false) =>
      draw({
        ui: "q",
        listClass: "q-list",
        notes,
        text: (s) => s,
        remove: { label: (s) => `Remove ${s}`, icon: "×", disabled, focusKey: (s) => `x:${s}`, fallback: () => [field], onRemove },
      });
    redraw();
    const xs = () => [...host.querySelectorAll<HTMLButtonElement>(".ui-q__chip-x")];
    expect(xs().map((b) => b.getAttribute("aria-label"))).toEqual(["Remove One", "Remove Two", "Remove One"]);
    expect(xs()[1].dataset.focusKey).toBe("x:Two");
    // The middle one: focus to the next ✕, which keeps its node though its index changed
    const third = xs()[2];
    xs()[1].focus();
    xs()[1].click();
    expect(onRemove).toHaveBeenLastCalledWith("Two", 1);
    expect(notes).toEqual(["One", "One"]);
    expect(document.activeElement).toBe(third);
    expect(xs()[1]).toBe(third);
    // The last one: focus to the one before
    xs()[1].click();
    expect(document.activeElement).toBe(xs()[0]);
    // The only one: focus to the fallback
    xs()[0].click();
    expect(notes).toEqual([]);
    expect(document.activeElement).toBe(field);
    notes = ["Again"];
    redraw(true);
    expect(xs()[0].disabled).toBe(true);
  });
});
