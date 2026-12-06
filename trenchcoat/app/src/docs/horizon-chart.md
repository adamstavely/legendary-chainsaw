---
pattern: none
status: new
related: line-chart, ridgeline-chart, small-multiples, calendar-heatmap, cohort-chart
---

## Overview

Many time series in little height. Each series is a short row, and its values are folded into `bands` layers (3 by
default) of the same height. Above the baseline, the layers rise from the row's foot in one hue, each band darker than
the one below it. Below the baseline, they hang from the row's top in a second, quieter tone. A dark patch is a big
swing, and its position shows which way it went, so colour isn't the only cue.

Every row shares the time axis and the band size, so the rows can be compared. The legend gives the shades above and
below, and how much one band holds. The pointer or the keyboard puts a crosshair through every row. The column at the
right reads each series' value at the crosshair; until then, it shows each series' latest value. `sort` orders the
rows by their latest value or by their peak.

The rows fade in from the top when the chart scrolls into view. Above `canvas-threshold` points (series × times,
12,000 by default), the layers are painted on a canvas under the drawing. The ⋮ menu has View table, Download as CSV
and Download as SVG; the table lists times by series. Charts with the same `sync` group move their crosshairs
together, matched by time.

## When to use

- Dozens of series over the same time range, where height is short: sensors, instruments, services, sites.
- Finding which series swung, when, and which way – a warm spell, a cold dip, a spike.
- Values that run either side of a baseline: a set point, a target, zero.

## When not to use

- A few series, where exact levels matter – use [Line Chart](#/line-chart).
- Comparing the shape of a few distributions – use [Ridgeline Chart](#/ridgeline-chart).
- One amount per day over months – use [Calendar Heatmap](#/calendar-heatmap).
- A chart per series, each with its own axis – use [Small Multiples](#/small-multiples).
- Retention by start group – use [Cohort Chart](#/cohort-chart).

## Anatomy

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table,
   Download as CSV, Download as SVG)
2. **Legend** `.ui-hzn__legend` – the shades above the baseline, the shades below, and how much a band holds
3. **Row** `.ui-hzn__row` – one series: its track `.ui-hzn__track`, its name at the left, and its value at the right
   (`.tc-chart__value`)
4. **Band** `.ui-hzn__band` – one folded layer; `[data-below]` for those below the baseline
5. **Time axis** `.tc-chart__tick` – shared by every row, under the last one
6. **Crosshair** `.ui-hzn__cross` – through every row at the time under the pointer or the keyboard; `.ui-hzn__ring`
   outlines the row in focus
7. **Tooltip** `.tc-chart__tip` – the time, and the value of the series in focus
8. **Canvas** `.tc-chart__canvas` – where the bands are painted above `canvas-threshold`
9. **Table** `.tc-chart__grid-table` – a row per time and a column per series: visible in table view, and always there
   for screen readers

## Looks

There is one look: a white card with the header as its first row. `bare` drops the card and the header, for a chart
inside another component. The layers above the baseline are `--tc-hzn-above` (by default `--tc-plot-accent`) and the
layers below are `--tc-hzn-below` (by default `--tc-plot-line-rest`). Both are mixed into `--tc-plot-bg`, lightest
nearest the baseline. `--tc-hzn-cross` colours the crosshair. Set any of them on the element; the canvas reads the
same tokens. `still`, or the system's reduced-motion setting, draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| ← / → | The previous or next time, wrapping at the ends; the crosshair moves, and every row's value is shown at the right |
| ↑ / ↓ | The series above or below; it's read with its value at that time |
| Page Up / Page Down | A tenth of the range earlier or later |
| Home / End | The first or last time |
| ⌘/Ctrl+Home / End | The first or last series |
| Enter / Space | Picks the time (fires `tc-mark-click`) |
| Escape | Lets go of the crosshair; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading. Its description gives the series, the times and range, how many series
  ended above and below the baseline, and the largest distance from it.
- A table of every value is always there for screen readers: a row per time and a column per series, in the order
  drawn, up to 400 rows. The ⋮ menu (View table) shows it to everyone, and Download as CSV has every row.
- Moving with the arrows reads the time, the series in focus, its value and its place: "Wed, Mar 4, 2:00 PM · Freezer
  B2: 2.4 °C, 5 of 24 series".
- The legend is an image that explains the bands: "Above 0: 3 bands rising from each row's foot, darker the further
  above; below 0: 3 bands hanging from each row's top …; each band 0.9 °C". The drawing itself is hidden.
- `altText` (`alt-text`) is your own sentence for the point the chart makes. It's read with the chart, before the
  summary made from the data, and goes into the SVG file's description.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; Escape
  closes it and focus goes back to the button.

## Content

- Give a row per series and time: `{ x: "2026-03-02T14:00", series: "Freezer B2", y: 1.4 }`. Rename the fields with
  `x`, `y` and `series`. Times can be ISO strings, epoch ms, Dates or plain numbers.
- Leave a time out, or send its value as null, when a series has no reading. The row shows a gap there, not a zero.
- Set `baseline` to the value the bands fold round, such as a set point or a target. With deviations already worked
  out, leave it at 0.
- `max` fixes what fills every band, so the scale stays the same while the data changes. By default, it's the largest
  distance from the baseline in the data.
- Give `unit` (" °C") rather than baking it into the values.
- Keep `bands` at 2–4. More bands are hard to tell apart.

## Do

- Sort by peak or latest value when the question is which series matter now.
- Keep the rows short (`row-height` 16–24) – the point is to fit dozens.

## Don't

- Use it for a handful of series where a line chart fits – the folding takes a moment to read.
- Give rows different scales – every row shares one band size, so a dark band means the same everywhere.

## Example

```html
<tc-horizon-chart heading="Cold-room sensors" description="Distance from set point, hourly" unit=" °C"></tc-horizon-chart>

<script type="module">
  import "@adamstavely/trenchcoat/horizon-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-horizon-chart").data = [
    { x: "2026-03-02T00:00", series: "Freezer A1", y: 0.3 },
    { x: "2026-03-02T01:00", series: "Freezer A1", y: -0.4 },
    { x: "2026-03-02T00:00", series: "Fridge 2", y: 1.2 },
    { x: "2026-03-02T01:00", series: "Fridge 2", y: 0.8 },
  ];
</script>
```

```tsx
import { useState } from "react";
import { HorizonChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { time: "2026-03-02T00:00", sensor: "Freezer A1", deviation: 0.3 },
  { time: "2026-03-02T01:00", sensor: "Freezer A1", deviation: -0.4 },
  { time: "2026-03-02T00:00", sensor: "Fridge 2", deviation: 1.2 },
  { time: "2026-03-02T01:00", sensor: "Fridge 2", deviation: 0.8 },
];

export function Sensors() {
  const [byPeak, setByPeak] = useState(false);
  return (
    <>
      <HorizonChart title="Cold-room sensors" data={data} x="time" y="deviation" series="sensor" unit=" °C" sort={byPeak ? "peak" : "none"} rowHeight={20} />
      <button type="button" onClick={() => setByPeak(!byPeak)}>{byPeak ? "Data order" : "Sort by peak"}</button>
    </>
  );
}
```
