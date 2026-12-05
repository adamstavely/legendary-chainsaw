/*
 * A chart as a standalone SVG file, for slides and documents (the Download SVG button).
 *   · the drawing is copied and every element's computed paint and type written onto it as presentation attributes –
 *     the page's stylesheets and tokens don't travel with the file, and PowerPoint and Keynote read attributes best;
 *   · what's only for the pointer and keyboard (hit areas, the focus ring) and anything hidden is left out;
 *   · a canvas drawn under the SVG (charts with many marks) goes in as an image, in place;
 *   · above the drawing: the heading, the overall total and the legend's keys, each when there is one; behind it all,
 *     the card's own background, so the colours read as they do on the page.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

/** The computed properties that carry an SVG element's look */
const PAINT = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-anchor",
  "dominant-baseline",
  "letter-spacing",
  "paint-order",
  "shape-rendering",
] as const;

/** Values that are the property's default anyway – left off to keep the file small */
const DEFAULTS: Record<string, string> = {
  "fill-opacity": "1",
  "stroke-opacity": "1",
  opacity: "1",
  "stroke-dasharray": "none",
  "stroke-dashoffset": "0px",
  "font-style": "normal",
  "letter-spacing": "normal",
  "paint-order": "normal",
  "shape-rendering": "auto",
  "dominant-baseline": "auto",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The first background colour that isn't transparent, from the element outwards */
function backgroundOf(el: Element | null): string {
  for (let e = el; e; e = e.parentElement) {
    const bg = getComputedStyle(e).backgroundColor;
    if (bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg)) return bg;
  }
  return "#ffffff";
}

/** Copies the computed look of `from` and its descendants onto the matching nodes of `to`, a deep clone of it */
function inlineStyles(from: Element, to: Element) {
  const cs = getComputedStyle(from);
  if (cs.display === "none" || cs.visibility === "hidden" || from.matches(".tc-chart__hit, .tc-chart__focus")) {
    to.remove();
    return;
  }
  for (const p of PAINT) {
    const v = cs.getPropertyValue(p).trim();
    if (v && DEFAULTS[p] !== v) to.setAttribute(p, v);
  }
  to.removeAttribute("class");
  to.removeAttribute("style");
  to.removeAttribute("pointer-events");
  to.removeAttribute("aria-hidden");
  const a = [...from.children];
  const b = [...to.children];
  a.forEach((child, i) => b[i] && inlineStyles(child, b[i]));
}

export type ChartSvgOptions = {
  /** The chart's host element (for the legend and the background) */
  host: HTMLElement;
  /** The plot holding the drawn <svg> and any canvas under it */
  plot: HTMLElement;
  heading: string;
  /** The author's text alternative, written into the file's <desc> */
  desc?: string;
  /** "Total 674", or null */
  total: { label: string; value: string } | null;
};

/** The chart as SVG text: the heading, total and legend above the drawing, all styles inlined */
export function chartSvg({ host, plot, heading, desc, total }: ChartSvgOptions): string {
  const drawn = plot.querySelector<SVGSVGElement>("svg.tc-chart__svg");
  if (!drawn) return "";
  const view = drawn.viewBox.baseVal;
  const W = Math.max(1, Math.round(view?.width || drawn.clientWidth));
  const H = Math.max(1, Math.round(view?.height || drawn.clientHeight));
  const pad = 16;
  const ink = getComputedStyle(host).color;
  const strong = getComputedStyle(host.querySelector(".tc-head__title, .tc-head h2, .tc-head h3") ?? host).color || ink;
  const font = getComputedStyle(host).fontFamily;

  // Above the drawing: heading, total, legend – each a line when present
  const lines: string[] = [];
  let y = pad;
  if (heading) {
    y += 15;
    lines.push(`<text x="${pad}" y="${y}" font-family="${esc(font)}" font-size="15" font-weight="600" fill="${esc(strong)}">${esc(heading)}</text>`);
    y += 8;
  }
  if (total) {
    y += 18;
    lines.push(
      `<text x="${pad}" y="${y}" font-family="${esc(font)}" fill="${esc(strong)}"><tspan font-size="12" font-weight="600">${esc(total.label)}</tspan><tspan dx="8" font-size="17" font-weight="600">${esc(total.value)}</tspan></text>`,
    );
    y += 6;
  }
  const keys = [...host.querySelectorAll<HTMLElement>(".tc-chart__key")];
  if (keys.length) {
    y += 16;
    let x = pad;
    for (const k of keys) {
      const sw = k.querySelector<HTMLElement>(".tc-chart__swatch");
      const label = (k.textContent ?? "").trim();
      const colour = sw ? getComputedStyle(sw).backgroundColor : ink;
      const tw = label.length * 6.6;
      if (x > pad && x + 16 + tw > W + pad) {
        x = pad;
        y += 18;
      }
      lines.push(`<rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${esc(colour)}"></rect>`);
      lines.push(`<text x="${x + 15}" y="${y}" font-family="${esc(font)}" font-size="12" fill="${esc(ink)}">${esc(label)}</text>`);
      x += 15 + tw + 16;
    }
    y += 6;
  }
  const top = lines.length ? y + 12 : pad;

  // The drawing, styles inlined; a canvas under it goes in as an image
  const copy = drawn.cloneNode(true) as SVGSVGElement;
  inlineStyles(drawn, copy);
  const canvas = plot.querySelector<HTMLCanvasElement>("canvas.tc-chart__canvas");
  let under = "";
  if (canvas && canvas.width > 0) {
    try {
      under = `<image x="0" y="0" width="${W}" height="${H}" href="${canvas.toDataURL("image/png")}"></image>`;
    } catch {
      // a tainted canvas can't be read – the SVG marks still go in
    }
  }
  const body = new XMLSerializer().serializeToString(copy).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");

  const fullW = W + pad * 2;
  const fullH = top + H + pad;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${SVG_NS}" role="img" width="${fullW}" height="${fullH}" viewBox="0 0 ${fullW} ${fullH}" font-family="${esc(font)}">
<title>${esc(heading || "Chart")}</title>${desc ? `\n<desc>${esc(desc)}</desc>` : ""}
<rect width="100%" height="100%" fill="${esc(backgroundOf(plot))}"></rect>
${lines.join("\n")}
<g transform="translate(${pad} ${top})">${under}${body}</g>
</svg>
`;
}
