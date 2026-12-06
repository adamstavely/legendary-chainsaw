import { html, nothing } from "lit";
import { firstOfOverlaps, isWordChar } from "../inline-details";

/*
 * tc-text-details' time kind – times written with a zone, found and read as instants: "06:00 UTC", "6 PM ET",
 * "9:30am PST", "18:00 CET", "14:00 GMT+1", "06:00Z", ISO stamps ("2026-11-08T06:00:00Z", "…+05:30"), an ISO date before
 * a time ("2026-11-08 06:00 UTC") and ranges ("14:00–16:00 UTC", the start taking the end's zone). A time without a
 * date falls on `date`, or on today in the zone it was written in. Times without a zone, dates alone and version
 * numbers stay plain text. Generic North American names (ET, CT, MT, PT) follow daylight saving on that date; EST, PDT
 * and the rest are fixed. Its card is a tooltip: the time in the reader's zone, and the day when it isn't the one
 * written.
 */

/** Something found in text: where it is (UTF-16 offsets, `end` exclusive), as written, and the instant it means */
export type TimeMatch = {
  start: number;
  end: number;
  text: string;
  /** The instant, epoch ms */
  at: number;
  /** The zone as written – "UTC", "ET", "+05:30" */
  zone: string;
  /** The written zone's offset from UTC at that instant, minutes (east is positive) */
  offset: number;
  /** A date was written with it; otherwise it fell on `date`, or today in its zone */
  dated: boolean;
};
/** What findTimes needs for times written without a date */
export type FindTimesOptions = {
  /** The day bare times fall on, "YYYY-MM-DD" in the zone each is written in */
  date?: string;
  /** The time now, epoch ms – today is taken from it when `date` isn't given (default: the clock) */
  now?: number;
};
/** The words the tooltip uses, to translate or reword */
export type TimeDetailsLabels = {
  /** Above the converted time */
  yours: string;
  /** After the date when the reader's day is the one before */
  before: string;
  /** After the date when the reader's day is the one after */
  after: string;
  /** Under the time when the reader is in the zone it was written in */
  same: string;
};

export const defaultTimeDetailsLabels: TimeDetailsLabels = {
  yours: "Your local time",
  before: "The day before",
  after: "The next day",
  same: "Your time zone too",
};

/**
 * The zone names it reads: a fixed offset in minutes, or an IANA zone for names that follow daylight saving. IST,
 * AST and others that name several zones are left out, so they're never converted wrongly.
 */
export const timeZoneAbbreviations: Readonly<Record<string, number | string>> = {
  UTC: 0, GMT: 0, Z: 0, WET: 0, WEST: 60, BST: 60, CET: 60, CEST: 120, EET: 120, EEST: 180, MSK: 180,
  ET: "America/New_York", EST: -300, EDT: -240,
  CT: "America/Chicago", CST: -360, CDT: -300,
  MT: "America/Denver", MST: -420, MDT: -360,
  PT: "America/Los_Angeles", PST: -480, PDT: -420,
  AKST: -540, AKDT: -480, HST: -600,
  SGT: 480, HKT: 480, AWST: 480, JST: 540, KST: 540, ACST: 570, AEST: 600, AEDT: 660, NZST: 720, NZDT: 780,
};

/* ---------- Zones ---------- */

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
type Zone = number | string;
type Wall = { y: number; mo: number; d: number; h: number; mi: number; s: number };

const partsFormats = new Map<string, Intl.DateTimeFormat>();
function partsFormat(zone: string) {
  let f = partsFormats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    partsFormats.set(zone, f);
  }
  return f;
}

/** The wall clock in `zone` (an IANA name, or a fixed offset in minutes) at instant `ms` */
function wallAt(ms: number, zone: Zone): Wall {
  if (typeof zone === "number") {
    const t = new Date(ms + zone * MIN);
    return { y: t.getUTCFullYear(), mo: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes(), s: t.getUTCSeconds() };
  }
  const p: Record<string, number> = {};
  for (const x of partsFormat(zone).formatToParts(ms)) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { y: p.year, mo: p.month, d: p.day, h: p.hour % 24, mi: p.minute, s: p.second };
}

/** The zone's offset from UTC at instant `ms`, minutes */
function offsetAt(ms: number, zone: Zone): number {
  if (typeof zone === "number") return zone;
  const w = wallAt(ms, zone);
  return Math.round((Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s) - Math.floor(ms / 1000) * 1000) / MIN);
}

/** The instant a wall-clock time in `zone` means (the later reading when the clocks went back) */
function instantOf(w: Wall, zone: Zone): number {
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  const first = guess - offsetAt(guess, zone) * MIN;
  const second = guess - offsetAt(first, zone) * MIN;
  return second;
}

/** "UTC+5:30" / "GMT-3" / "+05:30" → minutes; NaN when out of range */
function readOffset(sign: string, hh: string, mm = "0") {
  const h = Number(hh);
  const m = Number(mm);
  if (h > 14 || m > 59) return NaN;
  return (sign === "+" ? 1 : -1) * (h * 60 + m);
}

/* ---------- Finding them ---------- */

const ABBR = Object.keys(timeZoneAbbreviations)
  .filter((k) => k !== "Z")
  .sort((a, b) => b.length - a.length)
  .join("|");
/** An ISO stamp with its own offset */
const ISO_RE = /(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})/g;
/** [ISO date] a clock time [am/pm] and a zone */
const CLOCK_RE = new RegExp(
  String.raw`(?:(\d{4})-(\d{2})-(\d{2})[T ])?(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?(\s?(?:[ap]\.?m\.?))?(?:(Z)|\s?(?:(UTC|GMT)(?:\s?([+\-−])(\d{1,2})(?::?(\d{2}))?)?|(${ABBR})))`,
  "gi",
);
/** The start of a range just before a match: "14:00–", "9 am to " */
const RANGE_START_RE = /(\d{1,2})(?::(\d{2}))?(\s?(?:[ap]\.?m\.?))?\s?(?:–|—|-|to)\s?$/i;

/** Today's date in `zone` at `now` */
function today(now: number, zone: Zone) {
  const w = wallAt(now, zone);
  return { y: w.y, mo: w.mo, d: w.d };
}

function readDate(date: string | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? "");
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? { y, mo, d } : null;
}

/** 24-hour clock from an hour and an optional am/pm; null when it isn't a time */
function hourOf(hh: string, ampm: string | undefined): number | null {
  const h = Number(hh);
  if (!ampm) return h <= 23 ? h : null;
  if (h < 1 || h > 12) return null;
  const pm = /p/i.test(ampm);
  return (h % 12) + (pm ? 12 : 0);
}

function findIso(s: string, out: TimeMatch[]) {
  for (const m of s.matchAll(ISO_RE)) {
    const start = m.index;
    const end = start + m[0].length;
    if (isWordChar(s[start - 1]) || isWordChar(s[end])) continue;
    const at = Date.parse(m[0]);
    if (Number.isNaN(at)) continue;
    const zone = m[7] === "Z" ? "Z" : m[7].replace(/^([+-]\d{2})(\d{2})$/, "$1:$2");
    const offset = m[7] === "Z" ? 0 : readOffset(m[7][0], m[7].slice(1, 3), m[7].slice(-2));
    out.push({ start, end, text: m[0], at, zone, offset, dated: true });
  }
}

function findClocks(s: string, out: TimeMatch[], opts: FindTimesOptions) {
  const fixedDate = readDate(opts.date);
  for (const m of s.matchAll(CLOCK_RE)) {
    const [whole, y, mo, d, hh, mi, sec, ampm, z, utc, sign, oh, om, abbr] = m;
    const start = m.index;
    const end = start + whole.length;
    const prev = s[start - 1];
    // Not inside a word, a number or a longer time; zone names are upper case ("6 pm et al." isn't a time)
    if (isWordChar(prev) || (prev !== undefined && ":.,".includes(prev) && /\d/.test(s[start - 2] ?? ""))) continue;
    if (isWordChar(s[end]) || (s[end] === ":" && /\d/.test(s[end + 1] ?? ""))) continue;
    if ((z && z !== "Z") || (utc && utc !== utc.toUpperCase()) || (abbr && abbr !== abbr.toUpperCase())) continue;
    // A bare hour needs am/pm ("at 6 UTC" could be anything); "Z" sits right against a 24-hour time
    if (mi === undefined && !ampm) continue;
    if (z && ampm) continue;
    const h = hourOf(hh, ampm);
    if (h === null || (mi !== undefined && Number(mi) > 59) || (sec !== undefined && Number(sec) > 59)) continue;
    let zone: Zone;
    let label: string;
    if (z) {
      zone = 0;
      label = "Z";
    } else if (utc) {
      zone = sign ? readOffset(sign === "−" ? "-" : sign, oh, om) : 0;
      label = sign ? `${utc}${sign === "−" ? "-" : sign}${oh}${om ? `:${om}` : ""}` : utc;
    } else {
      zone = timeZoneAbbreviations[abbr];
      label = abbr;
    }
    if (typeof zone === "number" && Number.isNaN(zone)) continue;
    const written = y ? readDate(`${y}-${mo}-${d}`) : null;
    if (y && !written) continue;
    const day = written ?? fixedDate ?? today(opts.now ?? Date.now(), zone);
    const wall: Wall = { ...day, h, mi: Number(mi ?? 0), s: Number(sec ?? 0) };
    const at = instantOf(wall, zone);
    const offset = offsetAt(at, zone);
    out.push({ start, end, text: whole, at, zone: label, offset, dated: !!written });

    // "14:00–16:00 UTC": the start is in the same zone, on the same day
    const before = RANGE_START_RE.exec(s.slice(Math.max(0, start - 16), start));
    if (!before) continue;
    const rs = start - before[0].length;
    if (isWordChar(s[rs - 1]) || (s[rs - 1] === ":" && /\d/.test(s[rs - 2] ?? ""))) continue;
    // "9–5 pm": the start borrows the end's am/pm only when it has none and the end has one
    const rh = hourOf(before[1], before[3] ?? (before[2] === undefined ? ampm : undefined));
    if (rh === null || (before[2] === undefined && !before[3] && !ampm) || (before[2] !== undefined && Number(before[2]) > 59)) continue;
    const rtext = before[0].replace(/\s?(?:–|—|-|to)\s?$/i, "");
    const rat = instantOf({ ...day, h: rh, mi: Number(before[2] ?? 0), s: 0 }, zone);
    out.push({ start: rs, end: rs + rtext.length, text: rtext, at: rat, zone: label, offset: offsetAt(rat, zone), dated: !!written });
  }
}

/**
 * Every time with a zone in `text`, in order, with the instant it means. Times without a date fall on `date`
 * ("YYYY-MM-DD"), or on today (from `now`) in the zone they're written in.
 */
export function findTimes(text: string, opts: FindTimesOptions = {}): TimeMatch[] {
  const s = String(text ?? "");
  const found: TimeMatch[] = [];
  findIso(s, found);
  findClocks(s, found, opts);
  return firstOfOverlaps(found);
}

/* ---------- The tooltip ---------- */

/** The reader's zone: `timeZone` when it's a zone the browser knows, else undefined (the browser's own) */
export function readerZone(timeZone: string | undefined): string | undefined {
  if (!timeZone) return undefined;
  try {
    partsFormat(timeZone);
    return timeZone;
  } catch {
    return undefined;
  }
}

/** What the tooltip says about a time: the reader's time, the day when it's written or differs, and how the days relate */
export function timeLocal(m: TimeMatch, o: { zone: string | undefined; home: string; locale: string | undefined; labels: TimeDetailsLabels }) {
  const timeZone = o.zone;
  const reader = timeZone ?? o.home;
  const seconds = /:\d{2}:\d{2}/.test(m.text) && new Date(m.at).getUTCSeconds() !== 0;
  const time = new Intl.DateTimeFormat(o.locale, { hour: "numeric", minute: "2-digit", second: seconds ? "2-digit" : undefined, timeZone, timeZoneName: "short" }).format(m.at);
  const mine = wallAt(m.at, reader);
  const theirs = wallAt(m.at, m.offset);
  const shift = Math.round((Date.UTC(mine.y, mine.mo - 1, mine.d) - Date.UTC(theirs.y, theirs.mo - 1, theirs.d)) / DAY);
  const date = new Intl.DateTimeFormat(o.locale, { weekday: "long", day: "numeric", month: "long", timeZone }).format(m.at);
  const relation = shift < 0 ? o.labels.before : shift > 0 ? o.labels.after : "";
  const same = offsetAt(m.at, reader) === m.offset;
  return { time, date: m.dated || shift !== 0 ? date : "", relation, same };
}

/** What a screen reader hears on the mark: the same words the tooltip shows */
export const timeDescription = (l: ReturnType<typeof timeLocal>, yours: string) => `${yours}: ${l.time}${l.date ? `, ${l.date}` : ""}${l.relation ? `, ${l.relation.toLowerCase()}` : ""}`;

/** The tooltip's body */
export const timeTip = (p: string, l: ReturnType<typeof timeLocal>, labels: TimeDetailsLabels) =>
  html`<p class=${`ui-${p}__label`}>${labels.yours}</p>
    <p class=${`ui-${p}__time`}>${l.time}</p>
    ${l.date ? html`<p class=${`ui-${p}__date`}>${l.date}${l.relation ? html` · <span class=${`ui-${p}__rel`}>${l.relation}</span>` : nothing}</p>` : nothing}
    ${l.same ? html`<p class=${`ui-${p}__same`}>${labels.same}</p>` : nothing}`;

/** The time marks and the tooltip: a dotted underline, and a small card above the mark */
export const timeCss = (p: string) => /* css */ `
.ui-${p}__mark[data-kind="time"] { display: inline; padding: 0; color: inherit; font-family: inherit; font-variant-numeric: tabular-nums; white-space: normal; text-decoration: underline dotted; text-decoration-thickness: 1.5px; cursor: help; }
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__mark[data-kind="time"] { background: none; text-decoration-color: var(--tc-accent-text); }
:where([data-look="standard"], [data-look="standard"] *).ui-${p}__mark[data-kind="time"]:is(:hover, [data-open]) { background: var(--tc-accent-subtle); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__mark[data-kind="time"] { text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); }
:where([data-look="clean"], [data-look="clean"] *).ui-${p}__mark[data-kind="time"]:is(:hover, [data-open]) { background: none; text-decoration-color: currentColor; }
.tc-pop.ui-${p}__pop[data-kind="time"] { gap: var(--tc-space-0-5); width: auto; max-width: 280px; padding: var(--tc-space-2) var(--tc-space-3); font-size: var(--tc-font-size-sm); }
.ui-${p}__label, .ui-${p}__same { color: var(--tc-text-muted); }
.ui-${p}__time { color: var(--tc-text-primary); font-size: var(--tc-font-size-lg); font-weight: var(--tc-font-weight-strong); font-variant-numeric: tabular-nums; }
.ui-${p}__date { color: var(--tc-text-secondary); }
.ui-${p}__rel { color: var(--tc-text-primary); }
@media (forced-colors: active) {
  .ui-${p}__mark[data-kind="time"] { color: CanvasText; text-decoration-color: LinkText; }
}
`;
