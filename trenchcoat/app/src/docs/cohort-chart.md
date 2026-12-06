---
pattern: none
status: new
related: heatmap, calendar-heatmap, funnel-chart, line-chart, horizon-chart
---

## Overview

A retention grid. Each row is a cohort: the people who started in one period, such as a recruitment month, with its
size beside its name. Each column is a period since they started (0, 1, 2 …). Each cell is shaded by the share of the
cohort still active, and the share is written in the cell when it fits. A size-weighted average row sits on top: for
each period it adds up the active people and the sizes of the cohorts that reached it.

Later cohorts have fewer periods behind them, so the grid is a triangle. A cell a cohort hasn't reached yet is left
empty, not drawn as zero. The cohorts that ran furthest above and below the average are marked ▲ and ▼ beside their
names. The measure is the mean distance from the average row, in points, over the periods after the first.
`metric="count"` shades and writes the number still active instead of the share.

Rows fade in from the top when the chart scrolls into view. The ⋮ menu has View table, Download as CSV and Download
as SVG; the table and the CSV are the same grid, cohorts by period.

## When to use

- Retention or survival by start group: study participants by recruitment month, members by sign-up week, devices by
  install batch.
- Comparing how quickly groups drop away, and spotting a cohort that held on better or worse than the rest.
- A dozen or two cohorts and periods, where both the shape of the decline and the exact shares matter.

## When not to use

- One group's drop-off between named stages – use [Funnel Chart](#/funnel-chart).
- Two categories against each other, such as weekday by hour – use [Heatmap](#/heatmap).
- An amount per day over months – use [Calendar Heatmap](#/calendar-heatmap).
- How a few retention curves compare in shape, when exact shares matter less – use [Line Chart](#/line-chart) with a
  series per cohort.
- Dozens of series over a long time axis – use [Horizon Chart](#/horizon-chart).

## Anatomy

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table,
   Download as CSV, Download as SVG)
2. **Legend** `.ui-coh__legend` – the bottom of the scale, the ramp of shades, the top, and what ▲ and ▼ mean
3. **Labels** `.tc-chart__tick` – "Cohort" and "Size" over the names and sizes, and the period numbers along the top
4. **Average row** `.ui-coh__row[data-avg]` – the size-weighted average for each period, set apart by a rule
5. **Cell** `.ui-coh__cell` – shaded by the share still active, with its value `.ui-coh__value` when it fits
6. **Mark** `.ui-coh__mark` – ▲ beside the strongest cohort's name, ▼ beside the weakest
7. **Ring** `.ui-coh__ring` – round the cell under the pointer or the keyboard
8. **Tooltip** `.tc-chart__tip` – the cohort and period, the share with its count and size, and the distance from the
   average
9. **Table** `.tc-chart__grid-table` – the grid as a table, cohorts by period: visible in table view, and always there
   for screen readers

## Looks

There is one look: a white card with the header as its first row. `bare` drops the card and the header, for a chart
inside another component. The shades are `--tc-coh-ink` (by default `--tc-plot-accent`) mixed into `--tc-plot-bg`:
light for a small share and the full ink at 100%. Values on dark cells are written in `--tc-text-on-accent`.
`--tc-coh-best` and `--tc-coh-worst` colour the ▲ and ▼ marks. Set any of them on the element. `still`, or the
system's reduced-motion setting, draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| ← / → | The previous or next period in the cohort; the tooltip shows it, and it's read in full |
| ↑ / ↓ | The same period in the row above or below, or the nearest period that cohort has reached |
| Home / End | The cohort's first or last period |
| ⌘/Ctrl+Home / End | The first or last cell |
| Enter / Space | Picks the cell (fires `tc-mark-click`) |
| Escape | Lets go of the cell; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading. Its description gives the cohorts and periods, the average share at the
  latest period, and the strongest and weakest cohorts.
- A table of the grid is always there for screen readers: a row per cohort (the average first) and a column per
  period, with each cohort's size. Cells a cohort hasn't reached read as a dash. The ⋮ menu (View table) shows it to
  everyone.
- Moving with the arrows reads the cell in full: "Cohort Mar 2026 · month 3 · 42% (210 of 500)", followed by
  "strongest cohort" or "weakest cohort" on a marked row.
- The legend is an image named by its range and the meaning of the marks. The drawing itself is hidden.
- `altText` (`alt-text`) is your own sentence for the point the chart makes. It's read with the chart, before the
  summary made from the data, and goes into the SVG file's description.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; Escape
  closes it and focus goes back to the button.

## Content

- Give a row per cohort and period: `{ cohort: "2026-03", period: 3, value: 210, size: 500 }`. A cohort written
  "2026-03" shows as "Mar 2026"; an ISO day as a date; anything else as it is. Cohorts keep the data's order.
- `value` is the number still active. Rows for the same cohort and period are added up.
- Without a `size` field, a cohort's size is its number in its first period.
- Leave out periods a cohort hasn't reached. Don't send them as zero, or they'll be drawn as a total loss.
- Rename the fields with `cohort`, `age` (the period), `value` and `size`. Name the period with `period-label`
  ("week", "quarter"); it's used in the tooltip and the table.
- Give `unit` (" participants") for counts.

## Do

- Keep the cohorts and periods to what fits: about 24 by 24 before the values stop fitting in the cells.
- Write `alt-text` when a cohort tells the story ("March, recruited with the reminder app, held on best").

## Don't

- Mix cohorts of very different sizes without saying so. The average weights by size, but a tiny cohort's shares
  jump about.
- Use `metric="count"` to compare cohorts of different sizes – the share is what compares.

## Example

```html
<tc-cohort-chart heading="Participant retention" description="By recruitment month" unit=" participants"></tc-cohort-chart>

<script type="module">
  import "@adamstavely/trenchcoat/cohort-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-cohort-chart").data = [
    { cohort: "2026-01", period: 0, value: 500, size: 500 },
    { cohort: "2026-01", period: 1, value: 310, size: 500 },
    { cohort: "2026-02", period: 0, value: 420, size: 420 },
  ];
</script>
```

```tsx
import { useState } from "react";
import { CohortChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { cohort: "2026-01", period: 0, value: 500, size: 500 },
  { cohort: "2026-01", period: 1, value: 310, size: 500 },
  { cohort: "2026-02", period: 0, value: 420, size: 420 },
];

export function Retention() {
  const [counts, setCounts] = useState(false);
  return (
    <>
      <CohortChart title="Participant retention" description="By recruitment month" data={data} metric={counts ? "count" : "share"} unit=" participants" />
      <button type="button" onClick={() => setCounts(!counts)}>{counts ? "Show shares" : "Show counts"}</button>
    </>
  );
}
```
