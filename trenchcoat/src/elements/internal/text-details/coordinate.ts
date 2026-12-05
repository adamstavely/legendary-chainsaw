import { html, nothing, svg } from "lit";
import { fillGeoTemplate, toDms, type GeoProvider } from "../../geo-location";
import { safeMediaUrl } from "../safe-media";
import { safeUrl } from "../safe-url";
import { copyButton, externalIcon, glyph, pending, type CardCtx, type CardOut } from "./shared";

/*
 * tc-text-details' coordinate kind – finding and checking coordinates: decimal pairs ("38.8977, -77.0365"), decimals
 * with hemispheres ("38.8977° N, 77.0365° W", "N 38.8977 W 77.0365") and degrees, minutes and seconds
 * ("38°53′51.6″N 77°02′11.6″W", or with ASCII ' " and d). Pairs out of range, plain number pairs ("3, 4", prices,
 * version numbers) and numbers inside words stay plain text: a plain decimal pair needs three decimal places on each
 * side and a comma between them. Its card: the place, when the app knows it (name, kind, address, elevation, time zone,
 * a picture), the coordinates in decimal and DMS with Copy, "Open in" links to mapping tools, and a map that loads only
 * when someone presses Show map – a card that opens on hover never loads anything from another site on its own.
 */

/** A pair of coordinates in decimal degrees: north and east positive */
export type Coordinate = { latitude: number; longitude: number };
/** Coordinates found in text: where they are (UTF-16 offsets, `end` exclusive), as written, and the position */
export type CoordinateMatch = Coordinate & { start: number; end: number; text: string };
/** What the app knows about a place, as it supplies it */
export type CoordinatePlace = {
  /** What the place is called – "North weather mast" */
  name: string;
  /** What kind of place it is – "Weather station", "Harbour" */
  kind?: string;
  /** A postal address or a line of locality */
  address?: string;
  /** A sentence about it */
  description?: string;
  /** Height above sea level, metres */
  elevation?: number;
  /** The IANA time zone, "Europe/London" */
  timezone?: string;
  /** A picture of the place (a data: URL works); decorative */
  image?: string;
};
/** How the coordinates are written: decimal degrees or degrees, minutes and seconds */
export type CoordinateNotation = "decimal" | "dms";
/** The map: behind a Show map button, or none. Never "auto" – a card that opens on hover mustn't load a third party */
export type CoordinateEmbed = "click" | "off";

/* ---------- Reading coordinates ---------- */

const isWord = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}_]/u.test(c);
const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";

type Token = { t: "hemi" | "sign" | "num" | "deg" | "min" | "sec" | "sep"; v: string };

/** Splits a candidate into tokens; null when it holds anything else */
function tokenize(input: string): Token[] | null {
  const out: Token[] = [];
  const re = /\s+|([NSEW])(?![A-Za-z])|([-+−])|(\d+(?:\.\d+)?)|([°º˚]|deg\b|d(?=\s?\d))|(''|′′|["″”])|(['′’])|([,;/])/y;
  let i = 0;
  while (i < input.length) {
    re.lastIndex = i;
    const m = re.exec(input);
    if (!m || m[0] === "") return null;
    i = re.lastIndex;
    if (m[1]) out.push({ t: "hemi", v: m[1] });
    else if (m[2]) out.push({ t: "sign", v: m[2] });
    else if (m[3]) out.push({ t: "num", v: m[3] });
    else if (m[4]) out.push({ t: "deg", v: m[4] });
    else if (m[5]) out.push({ t: "sec", v: m[5] });
    else if (m[6]) out.push({ t: "min", v: m[6] });
    else if (m[7]) out.push({ t: "sep", v: m[7] });
  }
  return out;
}

type Part = { hemi?: string; negative: boolean; signed: boolean; value: number; marked: boolean; decimals: number; minutes: boolean };

/** One half of a pair: [hemisphere] [sign] degrees [°] [minutes ′ [seconds ″]] [hemisphere] */
function readPart(tokens: Token[], at: number): { part: Part; next: number } | null {
  let i = at;
  const tok = (k = 0) => tokens[i + k];
  let hemi: string | undefined;
  if (tok()?.t === "hemi") hemi = tokens[i++].v;
  let negative = false;
  let signed = false;
  if (tok()?.t === "sign") {
    signed = true;
    negative = tokens[i++].v !== "+";
  }
  if (tok()?.t !== "num") return null;
  const degText = tokens[i++].v;
  let value = Number(degText);
  let marked = false;
  let decimals = degText.includes(".") ? degText.length - degText.indexOf(".") - 1 : 0;
  let minutes = false;
  if (tok()?.t === "deg") {
    i++;
    marked = true;
  }
  if (tok()?.t === "num" && tok(1)?.t === "min") {
    // Minutes need whole degrees, and seconds whole minutes
    if (degText.includes(".")) return null;
    const minText = tokens[i].v;
    const min = Number(minText);
    if (min >= 60) return null;
    value += min / 60;
    i += 2;
    marked = true;
    minutes = true;
    decimals = 0;
    if (tok()?.t === "num" && tok(1)?.t === "sec") {
      if (minText.includes(".")) return null;
      const sec = Number(tokens[i].v);
      if (sec >= 60) return null;
      value += sec / 3600;
      i += 2;
    }
  }
  if (!hemi && tok()?.t === "hemi") hemi = tokens[i++].v;
  // A hemisphere already says which way – a sign as well is contradictory
  if (hemi && signed) return null;
  if (hemi === "S" || hemi === "W") negative = true;
  if (hemi) marked = true;
  return { part: { hemi, negative, signed, value: negative ? -value : value, marked, decimals, minutes }, next: i };
}

/**
 * Reads one pair of coordinates written as decimal degrees ("38.8977, -77.0365"), decimals with hemispheres
 * ("38.8977° N, 77.0365° W", "N 38.8977 W 77.0365") or degrees, minutes and seconds ("38°53′51.6″N 77°02′11.6″W").
 * Hemisphere letters say which number is the latitude; without them the latitude comes first. Gives null for anything
 * else, and for positions out of range. A plain decimal pair needs a comma between its halves and three decimal places
 * on each, so prices, scores and version numbers aren't read as places.
 */
export function parseCoordinate(input: string): Coordinate | null {
  const tokens = tokenize(String(input ?? "").trim());
  if (!tokens?.length) return null;
  const a = readPart(tokens, 0);
  if (!a) return null;
  let i = a.next;
  let sep = false;
  if (tokens[i]?.t === "sep") {
    sep = tokens[i].v === ",";
    i++;
  }
  const b = readPart(tokens, i);
  if (!b || b.next !== tokens.length) return null;
  const [p, q] = [a.part, b.part];
  const precise = p.decimals >= 3 && q.decimals >= 3;
  if (p.marked !== q.marked) {
    // One side has a hemisphere or a degree sign and the other none: fine only if both are decimals precise enough
    if (!(precise && sep)) return null;
  } else if (!p.marked && !(precise && sep)) return null;
  // Degree signs alone don't make a place: "Highs of 20°, 25°" and "90° / 180°" are angles and temperatures. Marked
  // halves also need a hemisphere letter, minutes, or decimals precise enough
  else if (p.marked && !(p.hemi || q.hemi || p.minutes || q.minutes || precise)) return null;
  const axis = (h?: string) => (h === "N" || h === "S" ? "lat" : h === "E" || h === "W" ? "lng" : undefined);
  let [ax, bx] = [axis(p.hemi), axis(q.hemi)];
  if (ax && ax === bx) return null;
  ax ??= bx === "lat" ? "lng" : "lat";
  bx ??= ax === "lat" ? "lng" : "lat";
  if (ax === bx) return null;
  const latitude = ax === "lat" ? p.value : q.value;
  const longitude = ax === "lat" ? q.value : p.value;
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) return null;
  return { latitude, longitude };
}

/** A candidate: two halves, each [hemisphere] [sign] number [°] [minutes′ [seconds″]] [hemisphere], with a separator */
const HALF = String.raw`(?:[NSEW]\s?)?[-+−]?\d{1,3}(?:\.\d+)?(?:\s?(?:[°º˚]|deg\b|d(?=\s?\d)))?(?:\s?\d{1,2}(?:\.\d+)?\s?['′’](?!'))?(?:\s?\d{1,2}(?:\.\d+)?\s?(?:''|′′|["″”]))?(?:\s?[NSEW](?![A-Za-z]))?`;
const CANDIDATE = new RegExp(String.raw`${HALF}\s?(?:[,;/]\s?)?${HALF}`, "y");

/** May coordinates start at `i`? Not inside a word, a longer number or a decimal ("v2.10", "1.5", "ID-38.9") */
function startsHere(text: string, i: number) {
  const prev = text[i - 1];
  if (prev === undefined) return true;
  if (isWord(prev) || prev === ".") return false;
  if (prev === "-" || prev === "+" || prev === "−") return !isWord(text[i - 2]);
  return true;
}

/**
 * Do they end at `end`? Not running on into a word or more digits. A comma and another number may follow: the next
 * pair in a list ("38.1,-77.1,39.1,-78.1"), a zoom ("@38.8977,-77.0365,15z") or an altitude ("lat,lng,alt")
 */
function endsHere(text: string, end: number) {
  const next = text[end];
  if (isWord(next)) return false;
  if (next === "." && isDigit(text[end + 1])) return false;
  return true;
}

/**
 * Every pair of coordinates in `text` that parseCoordinate() reads, in order. Pairs inside words or longer numbers,
 * out of range, or too vague to be a place (see parseCoordinate) aren't returned.
 */
export function findCoordinates(text: string): CoordinateMatch[] {
  const out: CoordinateMatch[] = [];
  const s = String(text ?? "");
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ((isDigit(c) || "NSEW+-−".includes(c)) && startsHere(s, i)) {
      CANDIDATE.lastIndex = i;
      const m = CANDIDATE.exec(s);
      if (m) {
        // Trailing space the pattern took belongs to the text, not the mark
        const raw = m[0].replace(/\s+$/, "");
        const end = i + raw.length;
        const pos = endsHere(s, end) ? parseCoordinate(raw) : null;
        if (pos) {
          out.push({ start: i, end, text: raw, ...pos });
          i = end;
          continue;
        }
      }
    }
    i++;
  }
  return out;
}

/* ---------- The card ---------- */

/* Lucide, ISC – lucide.dev */
const pinIcon = svg`<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle>`;
const mapIcon = svg`<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"></path><path d="M15 5.764v15"></path><path d="M9 3.236v15"></path>`;

/** The embed may run its own scripts and open links in a new tab, nothing more: no top navigation, forms or modals */
const FRAME_SANDBOX = "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox";
/** A link from a template when it's http(s) – mailto:, tel: and relative links aren't mapping tools */
const webUrl = (url: string) => {
  const safe = safeUrl(url);
  return safe && /^https?:\/\//i.test(safe) ? safe : undefined;
};

/** A place worth showing: one with a name */
export const isCoordinatePlace = (p: unknown): p is CoordinatePlace => !!p && typeof p === "object" && typeof (p as CoordinatePlace).name === "string" && (p as CoordinatePlace).name.trim() !== "";

/** What the status line says once the place is in */
export const coordinateSaid = (p: CoordinatePlace) => `${p.name}${p.kind ? `, ${p.kind}` : ""}`;

/** What the coordinate card needs beyond the shared context */
export type GeoCtx = {
  /** Decimal places in decimal notation */
  precision: number;
  /** The zoom for mapping links and the map */
  zoom: number;
  providers: GeoProvider[];
  embed: CoordinateEmbed;
  embedSrc: string;
  /** Show map was pressed in the open card */
  mapShown: boolean;
  showMap: () => void;
  frame: MapFrame;
};

/** The map's iframe, made once per address: its sandbox has to be set before it loads */
export class MapFrame {
  private f: HTMLIFrameElement | undefined;
  constructor(private readonly p: string) {}
  get(src: string, title: string) {
    if (!this.f || this.f.dataset.src !== src) {
      const f = document.createElement("iframe");
      f.className = `ui-${this.p}__frame`;
      f.setAttribute("sandbox", FRAME_SANDBOX);
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer";
      f.dataset.src = src;
      f.src = src;
      this.f = f;
    }
    this.f.title = title;
    return this.f;
  }
}

/** The coordinates in decimal notation, at `precision` places */
export const toDecimal = (c: Coordinate, precision: number) => {
  const p = Math.max(0, Math.min(8, Math.round(precision)));
  return `${c.latitude.toFixed(p)}, ${c.longitude.toFixed(p)}`;
};

/** The card for coordinates: the place, both notations with Copy, Open in and the map */
export function coordinateCard(m: CoordinateMatch, c: CardCtx, g: GeoCtx): CardOut {
  const { p } = c;
  const place = c.info as CoordinatePlace | null;
  const titleId = `${c.uid}-title`;
  const decimal = toDecimal(m, g.precision);
  const point = { id: "p", latitude: m.latitude, longitude: m.longitude, label: place?.name };
  const img = place?.image ? safeMediaUrl(place.image) : undefined;
  const badge =
    c.entry.status === "loading"
      ? html`<div class=${`ui-${p}__badge`} data-loading aria-hidden="true"></div>`
      : html`<div class=${`ui-${p}__badge`} ?data-image=${!!img}>
          ${img ? html`<img class=${`ui-${p}__img`} src=${img} alt="" loading="lazy" decoding="async" @error=${(e: Event) => ((e.target as HTMLElement).hidden = true)} />` : nothing}${glyph(p, pinIcon, "icon")}
        </div>`;
  const meta = place ? [typeof place.elevation === "number" && Number.isFinite(place.elevation) ? `${Math.round(place.elevation).toLocaleString()} m above sea level` : "", place.timezone ?? ""].filter(Boolean) : [];
  const info =
    pending(c, "Looking up this place…", ["title", "short"]) ??
    html`<p class=${`ui-${p}__title`} id=${titleId}>${place!.name}</p>
      ${place!.kind || place!.address ? html`<p class=${`ui-${p}__where`}>${[place!.kind, place!.address].filter(Boolean).join(" · ")}</p>` : nothing}
      ${place!.description ? html`<p class=${`ui-${p}__summary`}>${place!.description}</p>` : nothing}
      ${meta.length ? html`<p class=${`ui-${p}__meta`}>${meta.map((x, k) => html`${k ? html`<span aria-hidden="true"> · </span><span class="tc-sr-only">, </span>` : nothing}${x}`)}</p>` : nothing}`;
  const form = (notation: CoordinateNotation, name: string, value: string) =>
    html`<div class=${`ui-${p}__form`} data-form=${notation}>
      <dt>${name}</dt>
      <dd><code class=${`ui-${p}__num`}>${value}</code>${copyButton(c, value, notation, notation === "decimal" ? "decimal" : "DMS")}</dd>
    </div>`;
  const body = html`<div class=${`ui-${p}__place`}>${badge}<div class=${`ui-${p}__info`}>${info}</div></div>
    <dl class=${`ui-${p}__forms`}>${form("decimal", "Decimal", decimal)} ${form("dms", "DMS", `${toDms(m.latitude, "lat")} ${toDms(m.longitude, "lng")}`)}</dl>
    ${openIn(c, g, point)} ${map(c, g, point)}`;
  return place ? { body, labelledby: titleId } : { body, label: `Place details for ${decimal}` };
}

function openIn(c: CardCtx, g: GeoCtx, point: { id: string; latitude: number; longitude: number; label?: string }) {
  const { p } = c;
  const links = g.providers.map((pr) => ({ pr, url: webUrl(fillGeoTemplate(pr.url, point, g.zoom)) })).filter((l): l is { pr: GeoProvider; url: string } => !!l.url);
  if (!links.length) return nothing;
  const id = `${c.uid}-open`;
  return html`<div class=${`ui-${p}__open`}>
    <span class=${`ui-${p}__open-label`} id=${id}>Open in</span>
    <ul class=${`ui-${p}__links`} aria-labelledby=${id}>
      ${links.map(
        ({ pr, url }) => html`<li>
          <a class=${`ui-${p}__link`} data-provider=${pr.id} href=${url} target="_blank" rel="noopener noreferrer" @click=${(e: MouseEvent) => c.open(e, url, pr)}
            >${pr.name}<span class="tc-sr-only"> (opens in a new tab)</span>${glyph(p, externalIcon, "ext")}</a
          >
        </li>`,
      )}
    </ul>
  </div>`;
}

function map(c: CardCtx, g: GeoCtx, point: { id: string; latitude: number; longitude: number; label?: string }) {
  const { p } = c;
  if (g.embed === "off") return nothing;
  const src = webUrl(fillGeoTemplate(g.embedSrc, point, g.zoom));
  if (!src) return nothing;
  const name = point.label ?? "this place";
  if (g.mapShown) return html`<div class=${`ui-${p}__map`}>${g.frame.get(src, `Map of ${name}`)}</div>`;
  let host = "";
  try {
    host = new URL(src).hostname.replace(/^www\./, "");
  } catch {
    host = "";
  }
  return html`<div class=${`ui-${p}__map`} data-waiting>
    <button type="button" class=${`tc-btn-sm ui-${p}__show`} @click=${g.showMap}>${glyph(p, mapIcon)}<span>Show map</span><span class="tc-sr-only"> of ${name}</span></button>
    <span class=${`ui-${p}__map-note`}>${host ? `Loads from ${host}` : "Loads from another site"}</span>
  </div>`;
}

/** The coordinate card's own parts */
export const coordinateCss = (p: string) => /* css */ `
.ui-${p}__place { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: var(--tc-space-3); align-items: start; }
.ui-${p}__place:has(.ui-${p}__badge[data-image]) { grid-template-columns: 56px minmax(0, 1fr); }
.ui-${p}__place .ui-${p}__badge[data-image] { width: 56px; background: var(--tc-fill-subtle); color: var(--tc-icon-muted); }
:where([data-look="standard"], [data-look="standard"] *) .ui-${p}__place .ui-${p}__badge[data-image] { box-shadow: var(--tc-shadow-raised); }
.ui-${p}__pop:is([data-status="empty"], [data-status="error"]) .ui-${p}__place .ui-${p}__badge { background: var(--tc-fill-subtle); color: var(--tc-icon-muted); }
.ui-${p}__badge[data-loading] { background: var(--tc-fill-default); animation: ui-${p}-pulse var(--tc-duration-shimmer) var(--tc-ease-standard) infinite; }
.ui-${p}__info { display: grid; gap: var(--tc-space-1); align-content: start; min-width: 0; min-height: 40px; }
.ui-${p}__place .ui-${p}__title { font-size: var(--tc-font-size-lg); line-height: var(--tc-line-height-snug); }
.ui-${p}__where { color: var(--tc-text-secondary); overflow-wrap: anywhere; }
.ui-${p}__meta { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; }
.ui-${p}__forms { display: grid; gap: var(--tc-space-0-5); padding-top: var(--tc-space-2); border-top: var(--tc-hairline) solid var(--tc-divider); }
.ui-${p}__form { display: grid; grid-template-columns: 56px minmax(0, 1fr); align-items: center; gap: var(--tc-space-2); min-height: var(--tc-control-h-sm); }
.ui-${p}__form dt { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-${p}__form dd { display: flex; align-items: center; gap: var(--tc-space-1); min-width: 0; }
.ui-${p}__num { flex: 1; min-width: 0; overflow: hidden; color: var(--tc-text-primary); font-family: var(--tc-font-mono); font-size: var(--tc-font-size-sm); font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; user-select: all; -webkit-user-select: all; }
.ui-${p}__open { display: grid; gap: var(--tc-space-1-5); }
.ui-${p}__open-label { color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); }
.ui-${p}__map { position: relative; height: var(--tc-${p}-map-h); overflow: hidden; border-radius: var(--tc-radius-md); background: var(--tc-fill-subtle); box-shadow: inset 0 0 0 var(--tc-hairline) var(--tc-border-default); }
.ui-${p}__map[data-waiting] { display: flex; align-items: center; justify-content: space-between; gap: var(--tc-space-2); height: auto; padding: var(--tc-space-2); }
.ui-${p}__map-note { min-width: 0; color: var(--tc-text-muted); font-size: var(--tc-font-size-sm); text-align: right; overflow-wrap: anywhere; }
.ui-${p}__frame { display: block; width: 100%; height: 100%; border: 0; }
@media (forced-colors: active) {
  .ui-${p}__map { border: 1px solid CanvasText; }
}
`;
