/*
 * A chart as a PNG picture (the Download as PNG item): the same standalone SVG Download as SVG saves (svg-export.ts),
 * drawn onto a canvas at `scale` device pixels per CSS pixel – 2 by default, sharp on a slide or a retina screen.
 *   · the background is the card's own colour, light or dark as rendered (the SVG carries it as its first rect, and the
 *     canvas is filled with it first, so no corner is ever transparent);
 *   · an SVG drawn as an image can't load the page's web fonts, so every font list ends in a generic family – a font
 *     the computer has is used, else the system's sans-serif, never a serif fallback;
 *   · what can go wrong (the image doesn't load, a canvas read from another origin taints it, the browser won't encode)
 *     rejects with a ChartPngError, which the chart shows in its menu as a message to try again.
 */

/** Why a PNG couldn't be made */
export type ChartPngFailure = "not-drawn" | "image" | "tainted" | "encode";

export class ChartPngError extends Error {
  constructor(
    readonly reason: ChartPngFailure,
    options?: { cause?: unknown },
  ) {
    super(`Couldn't make the chart's PNG (${reason})`, options);
    this.name = "ChartPngError";
  }
}

const GENERIC = /(?:^|,)\s*(?:sans-serif|serif|monospace|system-ui|ui-sans-serif|ui-serif|ui-monospace|cursive|fantasy)\s*$/i;

/** Ends every font-family list in the file with a generic family, so a missing web font falls back to sans-serif */
export function withFontFallback(svgText: string) {
  return svgText.replace(/font-family="([^"]*)"/g, (all, list: string) => (GENERIC.test(list) ? all : `font-family="${list ? `${list}, ` : ""}sans-serif"`));
}

/** The file's own size in CSS px, from its root element */
function sizeOf(svgText: string) {
  const root = /<svg\b[^>]*>/.exec(svgText)?.[0] ?? "";
  const num = (name: string) => Number(new RegExp(`\\s${name}="([\\d.]+)"`).exec(root)?.[1] ?? 0);
  return { width: num("width"), height: num("height") };
}

/** The first rect's fill – the card's background, as svg-export writes it */
function backgroundOf(svgText: string) {
  return /<rect width="100%" height="100%" fill="([^"]+)"/.exec(svgText)?.[1]?.replace(/&quot;/g, '"') ?? null;
}

function loadImage(src: string, doc: Document): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new (doc.defaultView ?? window).Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ChartPngError("image"));
    img.src = src;
  });
}

/** Draws standalone SVG text onto a canvas at `scale` and encodes it as a PNG */
export async function svgToPng(svgText: string, { scale = 2, doc = document }: { scale?: number; doc?: Document } = {}): Promise<Blob> {
  const { width, height } = sizeOf(svgText);
  if (!svgText || !width || !height) throw new ChartPngError("not-drawn");
  const k = Number.isFinite(scale) && scale > 0 ? scale : 2;
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(withFontFallback(svgText))}`, doc);
  const canvas = doc.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ChartPngError("encode");
  const bg = backgroundOf(svgText);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ChartPngError("encode"))), "image/png");
    } catch (cause) {
      // A SecurityError: something drawn came from another origin and tainted the canvas
      reject(new ChartPngError("tainted", { cause }));
    }
  });
}

/** Saves a Blob as a file through a temporary link */
export function saveBlob(doc: Document, blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
