import type { ReactiveController, ReactiveControllerHost } from "lit";

/*
 * Chat Message's and Chat Thread's shared clock and time words. A thread of a hundred messages showing "5 min ago"
 * needs one clock, not a hundred: every host that wants the time joins one set, the time is read once when the first
 * joins and then every 30 seconds, and each tick asks the hosts to render. Hosts read `value` before rendering, never
 * during it. A page that passes `now` keeps its hosts off the clock.
 */

const hosts = new Set<ReactiveControllerHost>();
let current = 0;
let timer = 0;
const TICK = 30_000;

function tick() {
  current = Date.now();
  for (const h of hosts) h.requestUpdate();
}

/** The shared clock: joins while `want()` holds, leaves when it stops or the host disconnects */
export class ChatClock implements ReactiveController {
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly want: () => boolean,
  ) {
    host.addController(this);
  }
  /** The time as of the last tick, in epoch ms */
  get value() {
    return current;
  }
  hostUpdate() {
    const want = this.want();
    if (want && !hosts.has(this.host)) {
      hosts.add(this.host);
      if (!timer) {
        current = Date.now();
        timer = window.setInterval(tick, TICK);
      }
    } else if (!want && hosts.has(this.host)) this.hostDisconnected();
  }
  hostDisconnected() {
    hosts.delete(this.host);
    if (!hosts.size && timer) {
      clearInterval(timer);
      timer = 0;
    }
  }
}

export type ChatTimeLabels = {
  /** Under a minute ago */
  justNow: string;
  /** The day before today, in a date line and before a time: "Yesterday" */
  yesterday: string;
  /** Today, in a date line */
  today: string;
};
export const defaultChatTimeLabels: ChatTimeLabels = { justNow: "Just now", yesterday: "Yesterday", today: "Today" };

const formats = new Map<string, Intl.DateTimeFormat | Intl.RelativeTimeFormat>();
function fmt<T extends Intl.DateTimeFormat | Intl.RelativeTimeFormat>(key: string, make: () => T): T {
  let f = formats.get(key) as T | undefined;
  if (!f) formats.set(key, (f = make()));
  return f;
}
const clock = (locale?: string) => fmt(`t|${locale ?? ""}`, () => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }));
const weekday = (locale?: string) => fmt(`w|${locale ?? ""}`, () => new Intl.DateTimeFormat(locale, { weekday: "long" }));
const shortDate = (locale?: string, year = false) =>
  fmt(`d|${year}|${locale ?? ""}`, () => new Intl.DateTimeFormat(locale, year ? { day: "numeric", month: "short", year: "numeric" } : { weekday: "short", day: "numeric", month: "short" }));
const full = (locale?: string) => fmt(`f|${locale ?? ""}`, () => new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short" }));
const relative = (locale?: string) => fmt(`r|${locale ?? ""}`, () => new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" }));

/** Midnight of the day `ms` falls on, local time */
export const dayStart = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
/** Whole days from `then`'s day to `now`'s (0 = same day) */
const daysBetween = (then: number, now: number) => Math.round((dayStart(now) - dayStart(then)) / 86_400_000);

/**
 * A message's time, short: "Just now", "5 min. ago" within the hour, the clock time today, "Yesterday 14:05", the
 * weekday and time within the week, then the date and time.
 */
export function chatTime(ms: number, now: number, locale: string | undefined, labels: ChatTimeLabels = defaultChatTimeLabels) {
  const ago = now - ms;
  if (ago >= -60_000 && ago < 60_000) return labels.justNow;
  if (ago > 0 && ago < 3_600_000) return relative(locale).format(-Math.floor(ago / 60_000), "minute");
  const days = daysBetween(ms, now);
  const t = clock(locale).format(ms);
  if (days === 0) return t;
  if (days === 1) return `${labels.yesterday} ${t}`;
  if (days > 1 && days < 7) return `${weekday(locale).format(ms)} ${t}`;
  return `${shortDate(locale, new Date(ms).getFullYear() !== new Date(now).getFullYear()).format(ms)}, ${t}`;
}

/** The full date and time, for a tooltip and a screen reader */
export const chatTimeFull = (ms: number, locale?: string) => full(locale).format(ms);

/** A date line between days: "Today", "Yesterday", the weekday within the week, else the date */
export function chatDay(ms: number, now: number, locale: string | undefined, labels: ChatTimeLabels = defaultChatTimeLabels) {
  const days = daysBetween(ms, now);
  if (days === 0) return labels.today;
  if (days === 1) return labels.yesterday;
  if (days > 1 && days < 7) return weekday(locale).format(ms);
  return shortDate(locale, new Date(ms).getFullYear() !== new Date(now).getFullYear()).format(ms);
}

/** A file size in words: "820 KB", "2.4 MB" */
export function fileSize(bytes: number, locale?: string) {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;
  let n = bytes;
  let u = 0;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return new Intl.NumberFormat(locale, { style: "unit", unit: units[u], unitDisplay: "short", maximumFractionDigits: n < 10 && u > 0 ? 1 : 0 }).format(n);
}
