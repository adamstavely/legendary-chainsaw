import { html, svg } from "lit";

/* tc-ai-answer's assistant marks: Standard's cloud with eyes, Clean's sparkle */

/** The cloud of the Frost Cloud illustration: puffs that melt into one shape through a soft "goo" filter */
const PUFFS = [
  { cx: 115, cy: 93, r: 43 },
  { cx: 163, cy: 111, r: 39 },
  { cx: 156, cy: 155, r: 31 },
  { cx: 107, cy: 155, r: 35 },
  { cx: 72, cy: 126, r: 34 },
];
const CORE = { x: 80, y: 100, width: 80, height: 65 };

/**
 * Standard's assistant: a small blue cloud with a soft white glow along the inside of its edge, a thin light blue
 * outline and two white eyes. The eyes scan the sources while reading, follow the text while writing, and look around
 * once done.
 */
export function cloudMark(id: string) {
  const ref = (name: string) => `${id}-${name}`;
  const eye = (x: number, right = false) =>
    svg`<g class=${right ? "ui-ans__eye ui-ans__eye-r" : "ui-ans__eye"}><rect x=${x} y="106" width="18" height="31" rx="9" fill=${`url(#${ref("eye")})`}></rect><rect x=${x} y="108.5" width="18" height="31" rx="9" fill="none" class="ui-ans__mark-eye-shade" stroke-width="5" filter=${`url(#${ref("blur-s")})`} clip-path=${`url(#${ref(right ? "clip-r" : "clip-l")})`}></rect></g>`;
  return html`<svg viewBox="30 40 180 160" class="ui-ans__mark" aria-hidden="true">${svg`
    <defs>
      <filter id=${ref("goo")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
        <feGaussianBlur stdDeviation="3.5"></feGaussianBlur>
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12"></feColorMatrix>
      </filter>
      <filter id=${ref("inner")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
        <feGaussianBlur in="SourceAlpha" stdDeviation="15" result="soft"></feGaussianBlur>
        <feComposite in="SourceAlpha" in2="soft" operator="out" result="rim"></feComposite>
        <feFlood style="flood-color: var(--tc-ai-answer-mark-glow)"></feFlood>
        <feComposite in2="rim" operator="in"></feComposite>
      </filter>
      <filter id=${ref("blur-s")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
        <feGaussianBlur stdDeviation="2"></feGaussianBlur>
      </filter>
      <filter id=${ref("outline")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse">
        <feMorphology operator="dilate" radius="6"></feMorphology>
        <feGaussianBlur stdDeviation="0.8"></feGaussianBlur>
      </filter>
      <g id=${ref("shape")} filter=${`url(#${ref("goo")})`}>
        ${PUFFS.map((p) => svg`<circle cx=${p.cx} cy=${p.cy} r=${p.r}></circle>`)}
        <rect x=${CORE.x} y=${CORE.y} width=${CORE.width} height=${CORE.height}></rect>
      </g>
      <mask id=${ref("mask")} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
        <use href=${`#${ref("shape")}`} fill="#fff"></use>
      </mask>
      <linearGradient id=${ref("body")} x1="0" y1="50" x2="0" y2="192" gradientUnits="userSpaceOnUse">
        <stop offset="0" style="stop-color: var(--tc-ai-answer-mark-top)"></stop>
        <stop offset="1" style="stop-color: var(--tc-ai-answer-mark-bottom)"></stop>
      </linearGradient>
      <linearGradient id=${ref("eye")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color: var(--tc-ai-answer-mark-eye-top)"></stop>
        <stop offset="1" style="stop-color: var(--tc-ai-answer-mark-eye-bottom)"></stop>
      </linearGradient>
      <clipPath id=${ref("clip-l")}><rect x="96.5" y="106" width="18" height="31" rx="9"></rect></clipPath>
      <clipPath id=${ref("clip-r")}><rect x="127.5" y="106" width="18" height="31" rx="9"></rect></clipPath>
    </defs>
    <use href=${`#${ref("shape")}`} class="ui-ans__mark-edge" filter=${`url(#${ref("outline")})`}></use>
    <g mask=${`url(#${ref("mask")})`}>
      <rect x="0" y="0" width="240" height="240" fill=${`url(#${ref("body")})`}></rect>
      <use href=${`#${ref("shape")}`} filter=${`url(#${ref("inner")})`}></use>
    </g>
    <g class="ui-ans__eyes">${eye(96.5)}${eye(127.5, true)}</g>
  `}</svg>`;
}

/** Clean's assistant: a solid blue sparkle with a small one beside it */
export const sparkleMark = html`<svg viewBox="0 0 16 16" class="ui-ans__mark" aria-hidden="true">${svg`<path class="ui-ans__mark-big" d="M6.5 2.2c.2 0 .36.14.4.33.53 2.6 1.4 3.48 4 4.02a.4.4 0 0 1 0 .79c-2.6.53-3.47 1.4-4 4a.4.4 0 0 1-.8 0c-.53-2.6-1.4-3.47-4-4a.4.4 0 0 1 0-.79c2.6-.54 3.47-1.42 4-4.02a.4.4 0 0 1 .4-.33Z"></path><path class="ui-ans__mark-small" d="M12 9.6c.12 0 .22.08.25.2.28 1.3.72 1.75 2.03 2.03a.25.25 0 0 1 0 .49c-1.31.28-1.75.72-2.03 2.03a.25.25 0 0 1-.5 0c-.28-1.31-.72-1.75-2.03-2.03a.25.25 0 0 1 0-.49c1.31-.28 1.75-.73 2.03-2.03a.25.25 0 0 1 .25-.2Z"></path>`}</svg>`;
