import { html, type svg } from "lit";

/*
 * A Lucide icon (ISC, lucide.dev) at a size, drawn in the text colour and hidden from assistive technology – the
 * wrapper forty-odd elements each carried a copy of (audit/shared-internals-adr.md). `lucide` draws at Lucide's stroke
 * width of 2; `lucideLight` at 1.9, which about half the elements use.
 */
type Body = ReturnType<typeof svg>;

export const lucide = (size: number, body: Body) =>
  html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const lucideLight = (size: number, body: Body) =>
  html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
