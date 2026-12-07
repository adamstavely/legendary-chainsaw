import { html, nothing, svg } from "lit";
import { activityLevel, activitySteps } from "../activity-scale";
import { getter, numGetter } from "./accessor";
import { toDate } from "./format";
import { plural } from "./i18n";
import type { Accessor, ChartEventColumn } from "./types";

/*
 * What <tc-calendar-heatmap> adds beyond its grid of weeks, kept out of the element so it stays inside its size
 * budget (the element passes its `static ui` prefix; the classes and CSS are its own):
 *   · `layout="month"` – a block per month (seven columns, a row per week, the month's name over it), laid out as many
 *     to a row as fit the width; with a `goal` each day is a ring filled to its share of the goal, a check when it met
 *     it, and the header gives the month's days at goal, best streak and busiest weekday (from tc-active-days)
 *   · `levels` – stepped shading, a few shades from empty to full (from tc-activity-calendar)
 *   · the WAI-ARIA grid keys: Page Up / Down, Home / End along the row, ⌘/Ctrl+Home / End to the ends
 */

export type CalendarLayout = "year" | "month";
/** tc-selected-change: a day was selected (Enter, Space or a click) or cleared (again, or Escape) */
export type CalendarSelectedChange = {
  /** The selected day, "YYYY-MM-DD"; null when cleared */
  selected: string | null;
  /** The day's total; null when it has no data */
  value?: number | null;
};

/** The fields of a day these need */
type Day = {
  i: number;
  t: number;
  week: number;
  wd: number;
  year: number;
  value: number;
};

/** A month block: the narrowest it gets, the room between blocks, its name's and the weekdays' rows, its largest day */
const MIN_BLOCK = 196;
const GAP_X = 20;
const TITLE_H = 22;
const WD_H = 16;
const MAX_CELL = 40;

/** The days with data, added up per day; the years they cover; the categories, in the order they first appear */
export type CalendarPrep<T> = {
  byDay: Map<number, { v: number; d: T; parts: Map<string, number> }>;
  keys: number[];
  years: number[];
  cats: string[];
};

/** The rows by day (local midnight): a day's total, its last row and its amounts by category ("Other" for rows without one) */
export function calendarPrep<T>(
  data: readonly T[],
  date: Accessor<T, unknown> | undefined,
  value: Accessor<T, number> | undefined,
  category: Accessor<T, unknown> | undefined,
): CalendarPrep<T> {
  const gd = getter(date, "date");
  const gv = numGetter(value, "value");
  const gc = getter(category, "category");
  const byDay = new Map<
    number,
    { v: number; d: T; parts: Map<string, number> }
  >();
  const cats = new Set<string>();
  data.forEach((d, i) => {
    const dt = toDate(gd(d, i));
    if (!dt) return;
    const k = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
    // A missing value stays missing unless the day also has a real one
    const v = gv(d, i);
    const prev = byDay.get(k);
    const pv = prev?.v ?? NaN;
    const parts = prev?.parts ?? new Map<string, number>();
    const c = gc(d, i);
    const name =
      c === undefined || c === null || c === "" ? "Other" : String(c);
    cats.add(name);
    if (Number.isFinite(v)) parts.set(name, (parts.get(name) ?? 0) + v);
    byDay.set(k, {
      v: Number.isFinite(v) ? (Number.isFinite(pv) ? pv : 0) + v : pv,
      d,
      parts,
    });
  });
  const keys = [...byDay.keys()].sort((a, b) => a - b);
  const years = [...new Set(keys.map((k) => new Date(k).getFullYear()))].sort(
    (a, b) => a - b,
  );
  return { byDay, keys, years, cats: [...cats] };
}

/** How the month blocks fit a width: how many to a row, each one's size and a day's */
export function monthFit(width: number, months: number) {
  const n = Math.max(1, months);
  const cols = Math.max(
    1,
    Math.min(n, Math.floor((width + GAP_X) / (MIN_BLOCK + GAP_X))),
  );
  const blockW = (width - GAP_X * (cols - 1)) / cols;
  const cell = Math.max(14, Math.min(MAX_CELL, blockW / 7));
  return {
    cols,
    blockW,
    cell,
    blockH: TITLE_H + WD_H + 6 * cell + 12,
    rows: Math.ceil(n / cols),
  };
}

/** How many months a range of days covers */
export const monthCount = (first: number, last: number) => {
  const a = new Date(first);
  const b = new Date(last);
  return (
    (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1
  );
};

export type MonthBlock = {
  x: number;
  y: number;
  label: string;
  from: number;
  to: number;
  ghosts: { x: number; y: number; n: number }[];
};
export type MonthGeo = ReturnType<typeof monthFit> & {
  blocks: MonthBlock[];
  xy: Float64Array;
  wdNames: string[];
};

/** Where each day goes: a block per month, the 1st under its weekday; the rest of the last month is written in, unmarked */
export function layoutMonths(
  days: readonly Day[],
  width: number,
  ws: number,
  locale?: string,
): MonthGeo {
  const fit = monthFit(
    width,
    days.length ? monthCount(days[0].t, days[days.length - 1].t) : 1,
  );
  const xy = new Float64Array(days.length * 2);
  const blocks: MonthBlock[] = [];
  const name = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  });
  const narrow = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
  let key = -1;
  let b: MonthBlock | null = null;
  let lead = 0;
  const place = (blk: MonthBlock, date: number) => {
    const slot = lead + date - 1;
    return {
      x: blk.x + (slot % 7) * fit.cell,
      y: blk.y + TITLE_H + WD_H + Math.floor(slot / 7) * fit.cell,
    };
  };
  for (const d of days) {
    const dt = new Date(d.t);
    const k = dt.getFullYear() * 12 + dt.getMonth();
    if (k !== key) {
      key = k;
      const n = blocks.length;
      b = {
        x: (n % fit.cols) * (fit.blockW + GAP_X),
        y: Math.floor(n / fit.cols) * fit.blockH,
        label: name.format(dt),
        from: d.i,
        to: d.i,
        ghosts: [],
      };
      blocks.push(b);
      lead =
        (new Date(dt.getFullYear(), dt.getMonth(), 1).getDay() - ws + 7) % 7;
    }
    b!.to = d.i;
    const p = place(b!, dt.getDate());
    xy[d.i * 2] = p.x;
    xy[d.i * 2 + 1] = p.y;
  }
  // The days still to come in the last month: their dates, with no ring or shade
  if (b && days.length) {
    const last = new Date(days[days.length - 1].t);
    const end = new Date(last.getFullYear(), last.getMonth() + 1, 0).getDate();
    for (let n = last.getDate() + 1; n <= end; n++)
      b.ghosts.push({ ...place(b, n), n });
  }
  // 4 January 1970 was a Sunday
  const wdNames = Array.from({ length: 7 }, (_, i) =>
    narrow.format(new Date(1970, 0, 4 + ((ws + i) % 7), 12)),
  );
  return { ...fit, blocks, xy, wdNames };
}

/** The day under a point in a month layout, or -1 */
export function monthHit(g: MonthGeo, n: number, px: number, py: number) {
  for (let i = 0; i < n; i++) {
    const x = g.xy[i * 2];
    const y = g.xy[i * 2 + 1];
    if (px >= x && px < x + g.cell && py >= y && py < y + g.cell) return i;
  }
  return -1;
}

/** A month's days at goal, its best run of them, and the weekday (0 Sunday) with the most in all, or -1 */
export function monthStats(
  days: readonly Day[],
  from: number,
  to: number,
  goal: number,
) {
  let met = 0;
  let run = 0;
  let streak = 0;
  const byWd = Array<number>(7).fill(0);
  for (let i = from; i <= to; i++) {
    const d = days[i];
    const ok = d.value >= goal;
    if (ok) met++;
    run = ok ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (Number.isFinite(d.value)) byWd[new Date(d.t).getDay()] += d.value;
  }
  const top = Math.max(...byWd);
  return { met, streak, busiest: top > 0 ? byWd.indexOf(top) : -1 };
}

/** The header's figures for a month with a goal */
export function monthStatsView(
  p: string,
  label: string,
  s: ReturnType<typeof monthStats>,
  locale?: string,
) {
  const k = `ui-${p}`;
  // 4 January 1970 was a Sunday
  const wd =
    s.busiest < 0
      ? "–"
      : new Intl.DateTimeFormat(locale, { weekday: "long" }).format(
          new Date(1970, 0, 4 + s.busiest, 12),
        );
  return html`<dl class=${`${k}__stats`}>
    <div>
      <dt>${label}</dt>
      <dd>${plural(s.met, "day")} at goal</dd>
    </div>
    <div>
      <dt>Best streak</dt>
      <dd>${plural(s.streak, "day")}</dd>
    </div>
    <div>
      <dt>Busiest</dt>
      <dd>${wd}</dd>
    </div>
  </dl>`;
}

/** The share of the accent in a stepped shade, 0–1, or null for the empty shade */
export function levelShare(v: number, top: number, levels: number) {
  const steps = activitySteps(levels);
  const level = activityLevel(v, top, steps);
  return level <= 0 ? null : steps === 1 ? 1 : (level - 1) / (steps - 1);
}

/** The shares of the legend's stepped shades */
export const levelShares = (levels: number) => {
  const steps = activitySteps(levels);
  return Array.from({ length: steps }, (_, l) =>
    steps === 1 ? 1 : l / (steps - 1),
  );
};

/** The day the grid keys move to, or null for a key they don't handle (the chart's own keyboard has it) */
export function calendarMove(
  e: KeyboardEvent,
  at: number,
  days: readonly Day[],
  month: boolean,
  mod: boolean,
): number | null {
  const n = days.length;
  const d = days[at];
  if (!d) return null;
  const clamp = (i: number) => Math.max(0, Math.min(n - 1, i));
  const byT = (t: number) => {
    for (let i = 0; i < n; i++) if (days[i].t === t) return i;
    return -1;
  };
  const dt = new Date(d.t);
  if ((e.key === "Home" || e.key === "End") && mod)
    return e.key === "Home" ? 0 : n - 1;
  if (month) {
    switch (e.key) {
      case "ArrowLeft":
        return clamp(at - 1);
      case "ArrowRight":
        return clamp(at + 1);
      case "ArrowUp":
        return clamp(at - 7);
      case "ArrowDown":
        return clamp(at + 7);
      case "Home":
        return clamp(at - d.wd);
      case "End":
        return clamp(at + 6 - d.wd);
      case "PageUp":
      case "PageDown": {
        const m = dt.getMonth() + (e.key === "PageUp" ? -1 : 1);
        const t = new Date(
          dt.getFullYear(),
          m,
          Math.min(
            dt.getDate(),
            new Date(dt.getFullYear(), m + 1, 0).getDate(),
          ),
        ).getTime();
        const i = byT(t);
        return i >= 0 ? i : e.key === "PageUp" ? 0 : n - 1;
      }
    }
    return null;
  }
  switch (e.key) {
    case "PageUp":
    case "PageDown": {
      // Four weeks, or as far as the days go
      const i = byT(
        new Date(
          dt.getFullYear(),
          dt.getMonth(),
          dt.getDate() + (e.key === "PageUp" ? -28 : 28),
        ).getTime(),
      );
      return i >= 0 ? i : e.key === "PageUp" ? 0 : n - 1;
    }
    case "Home":
    case "End": {
      // Along the weekday's row to its first or last week; where that week has no such day, the row's first or last day
      const row = days.filter((x) => x.year === d.year);
      const week = e.key === "Home" ? row[0].week : row[row.length - 1].week;
      const hit = row.find((x) => x.week === week && x.wd === d.wd);
      return hit ? hit.i : (e.key === "Home" ? row[0] : row[row.length - 1]).i;
    }
  }
  return null;
}

/** The month layout's days: a ring filled to the goal (a check when met) or a shaded square, under each month's name */
export function monthDays(
  p: string,
  o: {
    days: readonly Day[];
    g: MonthGeo;
    goal: number | undefined;
    fill: (i: number) => string;
    hi: ReadonlySet<number>;
    enter: boolean;
    wait: boolean;
    duration: number;
  },
) {
  const k = `ui-${p}`;
  const { g, days } = o;
  const c = g.cell;
  const r = c * 0.36;
  const sw = Math.max(2, c * 0.09);
  const num = (x: number, y: number, n: number, upcoming = false) =>
    svg`<text class=${`${k}__num`} ?data-upcoming=${upcoming} x=${(x + c / 2).toFixed(1)} y=${(y + c / 2).toFixed(1)} dy="0.35em" text-anchor="middle">${n}</text>`;
  return svg`<g ?data-wait=${o.wait}>${g.blocks.map((b, bi) => {
    const delay = Math.round(
      (bi / Math.max(1, g.blocks.length - 1)) * o.duration * 0.9,
    );
    const list = [];
    for (let i = b.from; i <= b.to; i++) {
      const d = days[i];
      const x = g.xy[i * 2];
      const y = g.xy[i * 2 + 1];
      const none = !Number.isFinite(d.value);
      if (o.goal === undefined) {
        list.push(
          svg`<rect class=${`${k}__day`} ?data-hi=${o.hi.has(i)} ?data-none=${none} x=${x + 2} y=${y + 2} width=${c - 4} height=${c - 4} rx="3" style=${`fill: ${o.fill(i)}`}></rect>`,
        );
        continue;
      }
      const cx = x + c / 2;
      const cy = y + c / 2;
      const share = none ? 0 : Math.max(0, Math.min(1, d.value / o.goal));
      const met = !none && d.value >= o.goal;
      list.push(svg`<g class=${`${k}__goal`} ?data-met=${met}>
        <circle class=${`${k}__track`} ?data-none=${none} cx=${cx} cy=${cy} r=${r} stroke-width=${sw}></circle>
        ${share > 0 ? svg`<circle class=${`${k}__arc`} cx=${cx} cy=${cy} r=${r} stroke-width=${sw} pathLength="100" stroke-dasharray=${`${(share * 100).toFixed(2)} 100`} transform=${`rotate(-90 ${cx} ${cy})`}></circle>` : nothing}
        ${num(x, y, new Date(d.t).getDate())}
        ${met ? svg`<g class=${`${k}__check`}><circle cx=${x + c * 0.84} cy=${y + c * 0.16} r=${Math.max(4, c * 0.15)}></circle><path d=${`M${x + c * 0.78} ${y + c * 0.16} l${c * 0.045} ${c * 0.045} l${c * 0.08} -${c * 0.09}`}></path></g>` : nothing}
      </g>`);
    }
    return svg`<g class=${`${k}__week`} ?data-enter=${o.enter} style=${o.enter ? `--tc-${p}-delay: ${delay}ms` : ""}>
      <text class="tc-chart__tick" data-strong x=${b.x} y=${b.y + 9} dy="0.35em">${b.label}</text>
      ${g.wdNames.map((w, j) => svg`<text class="tc-chart__tick" x=${(b.x + (j + 0.5) * c).toFixed(1)} y=${b.y + TITLE_H + 6} dy="0.35em" text-anchor="middle">${w}</text>`)}
      ${list}
      ${b.ghosts.map((q) => num(q.x, q.y, q.n, true))}
    </g>`;
  })}</g>`;
}

/** The calendar's CSS – the grid's, the month layout's and the header figures' – under the element's prefix */
export const calendarCss = (p: string) => /* css */ `
[data-ui="${p}"] {
  --tc-${p}-ink: var(--tc-plot-accent);
  --tc-${p}-empty: var(--tc-plot-grid);
  --tc-${p}-mark: var(--tc-plot-focus);
}
.ui-${p}__day { transition: fill var(--tc-duration-slow) var(--tc-ease-standard); }
.ui-${p}__day[data-hi] { stroke: var(--tc-${p}-mark); stroke-width: 1.2; }
.ui-${p}__ring { pointer-events: none; }
/* Before the chart is on screen the weeks wait unseen, then fade in from left to right */
[data-wait] > .ui-${p}__week { opacity: 0; }
.ui-${p}__week[data-enter] { animation: ui-${p}-in var(--tc-duration-slow) var(--tc-ease-out) both; animation-delay: var(--tc-${p}-delay); }
@keyframes ui-${p}-in { from { opacity: 0; } to { opacity: 1; } }
/* The legend: the lowest value, the empty shade and the ramp, the top of the scale */
.ui-${p}__legend { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); color: var(--tc-text-muted); font-variant-numeric: tabular-nums; }
.ui-${p}__ramp { display: inline-flex; gap: var(--tc-space-0-5); }
/* Colour by category: a toggle per category; one that's off keeps its name but loses its colour */
.ui-${p}__cats { display: inline-flex; flex-wrap: wrap; gap: var(--tc-space-1); }
.ui-${p}__cat { display: inline-flex; align-items: center; gap: var(--tc-space-1-5); min-height: var(--tc-space-6); padding: 0 var(--tc-space-1-5); border: 0; border-radius: var(--tc-radius-sm); background: none; color: var(--tc-text-muted); font: inherit; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); cursor: pointer; }
.ui-${p}__cat:hover { background: var(--tc-fill-hover); color: var(--tc-text-primary); }
.ui-${p}__cat:focus-visible { outline: var(--tc-focus-outline); outline-offset: var(--tc-focus-ring-offset); }
.ui-${p}__cat-swatch { background: var(--tc-${p}-cat); }
.ui-${p}__cat[aria-pressed="false"] { text-decoration: line-through; }
.ui-${p}__cat[aria-pressed="false"] .ui-${p}__cat-swatch { background: none; box-shadow: inset 0 0 0 max(1px, var(--tc-hairline)) var(--tc-border-control); }
@media (forced-colors: active) {
  .ui-${p}__day, .ui-${p}__ramp .tc-chart__swatch, .ui-${p}__cat-swatch { forced-color-adjust: none; }
}
.ui-${p}__day[data-none] { stroke: var(--tc-border-default); stroke-width: 1; stroke-dasharray: 2 2; }
.ui-${p}__sel { fill: none; stroke: var(--tc-text-primary); stroke-width: 2; pointer-events: none; }
.ui-${p}__none { display: inline-block; width: 10px; height: 10px; border-radius: var(--tc-radius-2xs); box-shadow: inset 0 0 0 1px var(--tc-border-default); }
.ui-${p}__track { fill: none; stroke: var(--tc-${p}-empty); }
.ui-${p}__track[data-none] { stroke: var(--tc-border-default); stroke-width: 1; stroke-dasharray: 2 2; }
.ui-${p}__arc { fill: none; stroke: var(--tc-${p}-ink); stroke-linecap: round; transition: stroke-dasharray var(--tc-duration-slow) var(--tc-ease-standard); }
.ui-${p}__num { font-size: var(--tc-font-size-2xs); fill: var(--tc-text-secondary); font-variant-numeric: tabular-nums; pointer-events: none; }
.ui-${p}__goal[data-met] .ui-${p}__num { fill: var(--tc-text-primary); font-weight: var(--tc-font-weight-medium); }
.ui-${p}__num[data-upcoming] { fill: var(--tc-text-disabled); }
.ui-${p}__check circle { fill: var(--tc-${p}-ink); }
.ui-${p}__check path { fill: none; stroke: var(--tc-plot-bg); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.ui-${p}__stats { display: inline-flex; flex-wrap: wrap; gap: var(--tc-space-1) var(--tc-space-4); margin: 0; font-size: var(--tc-font-size-xs); line-height: var(--tc-line-height-tight); }
.ui-${p}__stats > div { display: grid; }
.ui-${p}__stats dt { color: var(--tc-text-muted); }
.ui-${p}__stats dd { margin: 0; font-weight: var(--tc-font-weight-medium); color: var(--tc-text-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
@media (forced-colors: active) {
  .ui-${p}__arc, .ui-${p}__check circle { stroke: Highlight; }
  .ui-${p}__sel { stroke: Highlight; }
}
`;

type ColumnDay = { value: number; parts: readonly { category: string; value: number }[] };
/**
 * A day's table columns when there's a goal or categories – its value, its share of the goal, then a column per
 * category – as `{ columns }` to spread into its event; `{}` when there's neither, so the table stays Day | Value
 */
export function dayColumns(days: readonly ColumnDay[], o: { value: string; goal: number | undefined; fv: (v: number) => string; pct: (v: number) => string }) {
  const cats = [...new Set(days.flatMap((d) => d.parts.map((p) => p.category)))];
  const goal = o.goal || 0;
  return (d: ColumnDay): { columns?: ChartEventColumn[] } => {
    if (!goal && !cats.length) return {};
    const known = Number.isFinite(d.value);
    const share = known && goal ? (d.value / goal) * 100 : null;
    const columns: ChartEventColumn[] = [
      { name: o.value, value: known ? d.value : null, text: known ? o.fv(d.value) : undefined, total: true },
      ...(goal ? [{ name: "Of the goal", value: share, text: share === null ? undefined : o.pct(share) }] : []),
      ...cats.map((c) => {
        const v = d.parts.find((p) => p.category === c)?.value;
        return { name: c, value: v ?? null, text: v === undefined ? undefined : o.fv(v) };
      }),
    ];
    return { columns };
  };
}
