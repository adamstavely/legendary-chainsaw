import { html } from "lit";
import { live } from "lit/directives/live.js";

/*
 * What the decision cards share (audit/shared-internals-adr.md): the confirm / cancel keys, the keyboard hint on the
 * primary button, and the optional reason field. ⌘ / Ctrl + Enter confirms; Escape cancels, unless the content it was
 * pressed in owns it. Each element passes its own class prefix ("ap", "dcd"), so the markup and its CSS stay its own;
 * the buttons, labels and what each decision means stay in the element.
 */

/** The confirm shortcut, for aria-keyshortcuts on the primary button */
export const CONFIRM_KEYS = "Meta+Enter Control+Enter";

/** ⌘ / Ctrl + Enter */
export const isConfirmKey = (e: KeyboardEvent) => e.key === "Enter" && (e.metaKey || e.ctrlKey);

export type DecisionKeys = {
  /** ⌘ / Ctrl + Enter */
  confirm: () => void;
  /** Escape */
  cancel?: () => void;
  /** Escape belongs to the element it was pressed in (a field or menu inside the card), not to cancel */
  ownsEscape?: (target: Element | null) => boolean;
};

/**
 * Routes a keydown to confirm or cancel. Returns true when it handled the key (and prevented its default). An IME
 * composition's Enter or Escape is never a decision. Other guards – already decided, busy – stay with the element.
 */
export function decisionKey(e: KeyboardEvent, keys: DecisionKeys): boolean {
  if (e.isComposing) return false;
  if (isConfirmKey(e)) {
    e.preventDefault();
    keys.confirm();
    return true;
  }
  if (e.key === "Escape" && keys.cancel && !keys.ownsEscape?.(e.target as Element | null)) {
    e.preventDefault();
    keys.cancel();
    return true;
  }
  return false;
}

/** "⌘" on Apple devices, "Ctrl" elsewhere – read when the element connects */
export function platformMod(): "⌘" | "Ctrl" {
  const p = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform;
  return /mac|iphone|ipad|ipod/i.test(p || navigator.userAgent) ? "⌘" : "Ctrl";
}

/** The confirm shortcut as it's shown on the primary button: ⌘↵ or Ctrl ↵. Decorative – the button names it */
export const confirmHint = (prefix: string, mod: "⌘" | "Ctrl" = "⌘") =>
  html`<kbd class=${`ui-${prefix}__kbd`} aria-hidden="true">${mod === "⌘" ? "⌘↵" : "Ctrl ↵"}</kbd>`;

export type ReasonField = {
  /** The element's class prefix */
  prefix: string;
  id: string;
  value: string;
  /** The field's name, read by screen readers, and its placeholder */
  label: string;
  onInput: (value: string) => void;
  rows?: number;
};

/** An optional reason for a decision: a labelled textarea, named by its placeholder text */
export function reasonField({ prefix, id, value, label, onInput, rows = 2 }: ReasonField) {
  return html`<label class=${`ui-${prefix}__reason`}>
    <span class=${`ui-${prefix}__sr`}>${label}</span>
    <textarea
      id=${id}
      class=${`ui-${prefix}__input ui-${prefix}__textarea`}
      rows=${rows}
      .value=${live(value)}
      placeholder=${label}
      @input=${(e: Event) => onInput((e.target as HTMLTextAreaElement).value)}
    ></textarea>
  </label>`;
}

/** A trimmed reason, or nothing to spread into the decision */
export const reasonOf = (value: string) => (value.trim() ? { reason: value.trim() } : {});
