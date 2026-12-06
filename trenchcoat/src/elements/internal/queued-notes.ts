import { html, nothing, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { rescueFocus } from "./controllers";

/*
 * What the steering composers share – Run Controls and Agent Steering: the queue of notes waiting for the agent, as an
 * ordered list of chips, each with its text, the element's own buttons (Agent Steering's "Now") and an optional ✕.
 * Pressing ✕ first hands focus to the next chip's ✕, else the one before's, else the fallbacks – then the note goes.
 * Classes follow the element's prefix: ui-<ui>__chip, __chip-n (the number), __chip-text and __chip-x; how they look
 * stays each element's own.
 *
 *   queuedNotes({ ui: "runc", listClass: "ui-runc__queue", label: "2 queued", notes: queue, text: (q) => q,
 *     numbered: true, remove: { label: (q) => `Remove ${q}`, icon: x, onRemove: (_, i) => … } })
 */

export type QueuedNoteRemove<T> = {
  /** The ✕ button's accessible name */
  label: (note: T) => string;
  icon: unknown;
  disabled?: boolean;
  /** `data-focus-key` on the ✕, for a FocusRescueController */
  focusKey?: (note: T) => string;
  /** Where focus goes when the last note goes, in order */
  fallback?: () => Array<Element | null | undefined>;
  /** Called after focus has moved on */
  onRemove: (note: T, index: number) => void;
};

export type QueuedNotesOptions<T> = {
  /** The element's ui name – the chips' class prefix */
  ui: string;
  /** The list's class */
  listClass: string;
  /** The list's accessible name, if it has no visible one */
  label?: string;
  notes: readonly T[];
  /** A stable key per note; unset, its text and which repeat of that text it is – so a chip keeps its node (and
   *  focus) when one before it goes */
  key?: (note: T) => string;
  text: (note: T) => string;
  /** Shows each note's place in the queue (1, 2, …) before its text */
  numbered?: boolean;
  /** `data-track` on each chip, for elements that animate them */
  track?: (note: T) => string;
  /** The element's own buttons, between the text and ✕ */
  actions?: (note: T, index: number) => unknown;
  /** Unset: no ✕ */
  remove?: QueuedNoteRemove<T>;
};

/** Removes the chip whose ✕ was pressed, after moving focus to a neighbour's ✕ (or the fallbacks) */
function removeFrom<T>(e: Event, ui: string, remove: QueuedNoteRemove<T>, note: T, index: number) {
  const li = (e.currentTarget as HTMLElement).closest("li");
  const near = (el: Element | null | undefined) => el?.querySelector(`.ui-${ui}__chip-x`);
  rescueFocus(li, [near(li?.nextElementSibling), near(li?.previousElementSibling), ...(remove.fallback?.() ?? [])]);
  remove.onRemove(note, index);
}

/** The queued notes as an ordered list of chips; nothing when the queue is empty */
export function queuedNotes<T>(o: QueuedNotesOptions<T>): TemplateResult | typeof nothing {
  if (!o.notes.length) return nothing;
  const p = o.ui;
  const r = o.remove;
  const seen = new Map<string, number>();
  const keys = o.notes.map((n) => {
    if (o.key) return o.key(n);
    const text = o.text(n);
    const k = seen.get(text) ?? 0;
    seen.set(text, k + 1);
    return `${k}:${text}`;
  });
  return html`<ol class=${o.listClass} aria-label=${ifDefined(o.label)}>
    ${repeat(
      o.notes,
      (_, i) => keys[i],
      (n, i) => html`<li class=${`ui-${p}__chip`} data-track=${ifDefined(o.track?.(n))}>
        ${o.numbered ? html`<span class=${`ui-${p}__chip-n`} aria-hidden="true">${i + 1}</span>` : nothing}<span class=${`ui-${p}__chip-text`}>${o.text(n)}</span>
        ${o.actions?.(n, i) ?? nothing}
        ${r
          ? html`<button
              type="button"
              class=${`ui-${p}__chip-x`}
              data-focus-key=${ifDefined(r.focusKey?.(n))}
              aria-label=${r.label(n)}
              ?disabled=${!!r.disabled}
              @click=${(e: Event) => removeFrom(e, o.ui, r, n, i)}
            >${r.icon}</button>`
          : nothing}
      </li>`,
    )}
  </ol>`;
}
