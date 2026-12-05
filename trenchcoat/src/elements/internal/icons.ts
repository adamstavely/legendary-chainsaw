import { html, svg } from "lit";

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

/* Glyphs several elements draw, as SVG content for a 24×24 viewBox – for lucide(), or a card header's `icon` */

/** shield-check: terms, policies, protection */
export const shieldCheck = svg`<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path>`;
