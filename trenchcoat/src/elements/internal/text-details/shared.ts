import { html, nothing, svg, type TemplateResult } from "lit";
import { ifDefined } from "lit/directives/if-defined.js";
import type { GeoProvider } from "../../geo-location";
import type { LookupEntry } from "../inline-details";
import { safeUrl } from "../safe-url";

/*
 * What every card of tc-text-details shares: the context the element hands a family's card (CardCtx), the icons, the
 * loading / error / nothing-known blocks, Copy, field lists and link lists, and the CSS for them. The element passes its
 * own prefix (`p`), so every class here is `ui-${p}__part` and the element's anatomy stays its own.
 */

/** What a family's card gets from the element */
export type CardCtx = {
  /** The element's ui prefix: classes are ui-${p}__part */
  p: string;
  /** A unique id stem for ids inside the card */
  uid: string;
  /** What the open match's kind is called */
  label: string;
  /** Where the lookup stands */
  entry: LookupEntry<unknown>;
  /** The answer, already checked by the family (null while loading, on error, or when nothing's known) */
  info: unknown;
  /** The form just copied ("value", "decimal", "isbn13"…), for the check mark; "" for none */
  copied: string;
  /** Copies `text` (firing tc-copy); `name` is what the status line says was copied */
  copy: (text: string, form: string, name: string) => void;
  /** Forgets the failed answer and asks again */
  retry: () => void;
  /** A link in the card was clicked: fires tc-open, and prevents `e` when that was prevented */
  open: (e: MouseEvent, url: string, provider?: GeoProvider) => void;
  notFoundText: string;
  errorText: string;
};

/** A family's card: its body, and how the dialog is named (by ids inside the body, or by a label) */
export type CardOut = { body: TemplateResult; labelledby?: string; label?: string };

/* ---------- Icons (Lucide, ISC – lucide.dev) ---------- */
/** An icon, `ui-${p}__${part}` (default the 14px glyph), hidden from assistive technology */
export const glyph = (p: string, d: TemplateResult, part = "glyph") => html`<svg class=${`ui-${p}__${part}`} viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const copyIcon = svg`<rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>`;
export const checkIcon = svg`<path d="M20 6 9 17l-5-5"></path>`;
export const retryIcon = svg`<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>`;
export const externalIcon = svg`<path d="M15 3h6v6"></path><path d="M10 14 21 3"></path><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>`;

/* ---------- Blocks ---------- */

/** While the lookup runs: a screen-reader line and the grey shapes of what's coming ("title", "text" or "short" lines) */
export const loading = (p: string, say: string, lines: string[]) =>
  html`<span class="tc-sr-only">${say}</span>${lines.map((w) => html`<span class=${`ui-${p}__line`} data-w=${w} aria-hidden="true"></span>`)}`;

/** The lookup failed: the error text and Retry */
export const failed = (c: CardCtx) =>
  html`<p class=${`ui-${c.p}__msg`} data-kind="error">${c.errorText}</p>
    <button type="button" class=${`tc-btn-sm ui-${c.p}__retry`} @click=${c.retry}>${glyph(c.p, retryIcon)}<span>Retry</span></button>`;

/** Nothing more known */
export const none = (c: CardCtx) => html`<p class=${`ui-${c.p}__msg`}>${c.notFoundText}</p>`;

/** Loading, failed or nothing known – or null when there's an answer to show */
export function pending(c: CardCtx, say: string, lines: string[]) {
  if (c.entry.status === "loading") return loading(c.p, say, lines);
  if (c.entry.status === "error") return failed(c);
  return c.info ? null : none(c);
}

/** An icon button that copies `text`: a check for a moment after */
export function copyButton(c: CardCtx, text: string, form: string, name: string) {
  const done = c.copied === form;
  return html`<button type="button" class=${`ui-${c.p}__copy`} aria-label=${`Copy ${name}`} title=${done ? "Copied" : `Copy ${name}`} ?data-done=${done} @click=${() => c.copy(text, form, name)}>
    ${glyph(c.p, done ? checkIcon : copyIcon)}
  </button>`;
}

/** Label-and-value facts, as a definition list of `part` rows */
export function factList(p: string, facts: { label: string; value: string; warn?: boolean }[], part = "fact", warn?: TemplateResult) {
  const list = facts.filter((f) => f && f.label && f.value !== undefined && f.value !== "");
  if (!list.length) return nothing;
  return html`<dl class=${`ui-${p}__${part}s`}>
    ${list.map((f) => html`<div class=${`ui-${p}__${part}`} ?data-warn=${f.warn}><dt>${f.label}</dt> <dd>${f.warn && warn ? warn : nothing}${f.value}</dd></div>`)}
  </dl>`;
}

/** Links to open – only safe ones; web links open in a new tab and say so */
export function linkList(c: CardCtx, links: { label: string; url: string }[], o: { label?: string; part?: string } = {}) {
  const safe = links.map((l) => ({ label: l.label, url: safeUrl(l.url) })).filter((l): l is { label: string; url: string } => !!l.url && !!l.label);
  if (!safe.length) return nothing;
  return html`<ul class=${`ui-${c.p}__${o.part ?? "links"}`} aria-label=${ifDefined(o.label)}>
    ${safe.map((l) => {
      const web = /^https?:/i.test(l.url);
      return html`<li>
        <a class=${`ui-${c.p}__link`} href=${l.url} target=${ifDefined(web ? "_blank" : undefined)} rel=${ifDefined(web ? "noopener noreferrer" : undefined)} @click=${(e: MouseEvent) => c.open(e, l.url)}
          >${l.label}${web ? html`<span class="tc-sr-only"> (opens in a new tab)</span>${glyph(c.p, externalIcon, "ext")}` : nothing}</a
        >
      </li>`;
    })}
  </ul>`;
}

/** A kind's header: its badge, what it's called and its value (the ids name the dialog) */
export const head = (c: CardCtx, badge: TemplateResult, value: TemplateResult): CardOut["body"] =>
  html`<div class=${`ui-${c.p}__head`}>
    ${badge}
    <div class=${`ui-${c.p}__id`}>
      <p class=${`ui-${c.p}__kind`} id=${`${c.uid}-kind`}>${c.label}</p>
      ${value}
    </div>
  </div>`;

/** The answer's text when it's there and a string */
export const text = (v: unknown) => typeof v === "string" && v.trim() !== "";

/** The card's shared parts */
export const sharedCss = (p: string) => /* css */ `
.ui-${p}__glyph { display: block; flex: none; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.8; }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__glyph { stroke-width: 1.4; }
.ui-${p}__head { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: var(--tc-space-3); align-items: center; }
.ui-${p}__badge { position: relative; display: grid; place-items: center; width: 40px; aspect-ratio: 1; overflow: hidden; border-radius: var(--tc-radius-md); background: var(--tc-accent-subtle); color: var(--tc-accent-text); }
:where([data-look="clean"], [data-look="clean"] *) .ui-${p}__badge { background: var(--tc-fill-subtle); color: var(--tc-icon-muted); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-${p}__img { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; object-fit: cover; }
.ui-${p}__img[hidden] { display: none; }
.ui-${p}__icon { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.7; }
.ui-${p}__id { display: grid; gap: var(--tc-space-0-5); min-width: 0; }
.ui-${p}__kind { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-${p}__facts, .ui-${p}__fields { display: grid; gap: var(--tc-space-1); }
.ui-${p}__facts { padding-top: var(--tc-space-2); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${p}__fields { margin-top: var(--tc-space-1); }
.ui-${p}__fact, .ui-${p}__field { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: var(--tc-space-2); align-items: baseline; }
.ui-${p}__fact dt, .ui-${p}__field dt { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-${p}__fact dd, .ui-${p}__field dd { display: flex; align-items: center; gap: var(--tc-space-1); min-width: 0; color: var(--tc-text-primary); overflow-wrap: anywhere; }
.ui-${p}__more { display: grid; gap: var(--tc-space-1); min-height: var(--tc-control-h-sm); align-content: start; }
.ui-${p}__name, .ui-${p}__title { color: var(--tc-text-primary); font-weight: var(--tc-font-weight-strong); overflow-wrap: anywhere; }
.ui-${p}__summary { color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); line-height: var(--tc-line-height-normal); }
.ui-${p}__msg { color: var(--tc-text-secondary); font-size: var(--tc-font-size-sm); }
.ui-${p}__msg[data-kind="error"] { color: var(--tc-status-danger-fg); }
.ui-${p}__retry { justify-self: start; }
.ui-${p}__links { display: flex; flex-wrap: wrap; gap: var(--tc-space-1); }
.ui-${p}__link { display: inline-flex; align-items: center; gap: var(--tc-space-1); min-height: var(--tc-control-h-sm); padding: 0 var(--tc-space-2); border-radius: var(--tc-control-radius-sm); background: var(--tc-fill-default); color: var(--tc-text-primary); font-size: var(--tc-font-size-sm); text-decoration: none; transition: background-color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${p}__link:hover { background: var(--tc-fill-strong); }
.ui-${p}__ext { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.9; color: var(--tc-text-muted); }
.ui-${p}__copy { display: grid; place-items: center; flex: none; width: var(--tc-control-h-sm); height: var(--tc-control-h-sm); border-radius: var(--tc-control-radius-sm); color: var(--tc-icon-muted); transition: background-color var(--tc-duration-fast) var(--tc-ease-standard), color var(--tc-duration-fast) var(--tc-ease-standard); }
.ui-${p}__copy:hover { background: var(--tc-action-ghost-bg-hover); color: var(--tc-text-primary); }
.ui-${p}__copy[data-done] { color: var(--tc-status-success-fg); }
/* Loading: the shapes of what's coming */
.ui-${p}__line { display: block; width: 85%; height: 10px; margin: var(--tc-space-1) 0; border-radius: var(--tc-radius-2xs); background: var(--tc-fill-default); animation: ui-${p}-pulse var(--tc-duration-shimmer) var(--tc-ease-standard) infinite; }
.ui-${p}__line[data-w="title"] { width: 60%; height: 12px; }
.ui-${p}__line[data-w="short"] { width: 45%; }
@keyframes ui-${p}-pulse { 50% { opacity: 0.5; } }
@media (forced-colors: active) {
  .ui-${p}__badge, .ui-${p}__link { border: 1px solid CanvasText; }
}
@media (pointer: coarse) {
  .ui-${p}__copy, .ui-${p}__link { min-height: var(--tc-control-h-md); min-width: var(--tc-control-h-md); }
}
`;
