---
pattern: none
status: new
related: area-chart, bar-chart, kpi-chart, sparkline
---

## Overview

Values over time – or along any x – as lines. The emphasised series takes the accent and the rest stay quiet
(`highlight` picks which); `color-mode="categorical"` gives each its own ink instead. With several series their names
sit at the lines' ends, nudged apart so they never overlap. Dates, numbers and categories on x are recognised; long
series are thinned to about two points per pixel without losing their peaks.

The pointer reads the nearest x across every series; dashed `referenceLines` mark a target or a limit. Lines draw
themselves in when the chart scrolls into view and glide when the data changes. Ported from ztd-charts (MIT).

`lower` and `upper` shade a band round each line – a forecast's range or a measurement's uncertainty – in the
line's own ink, faint, drawn under it; the axis grows to hold it, the band glides with its line, and each value with
a band is read with its range ("42 min (34 min–53 min)"). With a list of y fields the rows are shared, so only the
emphasised series takes the band.

With `brush="select"`, dragging across the plot (or Shift+arrows and Enter) picks a range and shows its change
with its highest and lowest points, firing `tc-brush`; `brush="zoom"` narrows the chart to the range, with a Show
all button to undo it.

`compare` names last period's value on each row (`.compare=${"prev"}`): the emphasised series' last period is drawn as
a quiet dashed line behind it, a small legend names This period and Last period (`current-label`, `compare-label`),
and the tooltip reads this period's value with its change – "410 · +17.1%" – above last period's. Use it for "this
week against last week" on a dashboard card.

`sync` gives several charts one pointer: charts with the same name – a Line Chart of spend, a Bar Chart of requests –
show the same day at once, each with its own tooltip, matched by x. A chart a person is moving through with the
keyboard keeps its own place. It works on every chart.

## When to use

- A trend over time, with one series to watch against others.
- Comparing a measure against a target or a limit.

## When not to use

- Few categories with no order – use [Bar Chart](#/bar-chart).
- How a total splits over time – use [Area Chart](#/area-chart).
- A trend inside a sentence or a table cell – use [Sparkline](#/sparkline).

## Anatomy

1. **Header** `.tc-head` – the icon, heading, description and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG)
2. **Line** `.tc-xy__line` – one per series; the emphasised one thicker, in the accent
3. **Dot** `.tc-xy__dot` – the points, when there are few
4. **Band** `.tc-xy__band` – the range round a line, from `lower` to `upper`
5. **Reference line** `.tc-xy__ref` – a dashed target or limit with its label
6. **Cursor** `.tc-xy__cursor` – the line at the pointed-at x, with a point on every series
7. **Tooltip** `.tc-chart__tip` – the x and every series' value there

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first
row; `bare` drops both, for a chart inside another component. Inks come from the chart tokens through overridable
component tokens on the element: `--tc-plot-accent` and `--tc-plot-rest` for emphasis, `--tc-plot-ink-1` … `-6` for
categories, `--tc-plot-grid` for grid lines. Values are written in the text inks, beside marks rather than on them, so
they stay legible whatever the inks are. `still` (or the system's reduced-motion setting) draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| Arrow keys | Move to the next or previous point; the tooltip shows it and it's read with its value |
| Home / End | The first or last point |
| Enter / Space | Picks the point (fires `tc-mark-click`) |
| Shift + ← / → | With `brush`, widens a range from the point; Enter settles it (or zooms into it) |
| Escape | Clears a picked range, then a zoom, then lets go of the point; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading, with the chart described in words (the series, the range of x and the number of points).
- A table of every value is always there for screen readers; View table in the ⋮ menu shows it to everyone.
- Moving with the arrows announces the point with its value and position ("Imaging: 96, 2 of 6").
- The drawing itself is hidden; nothing is said by colour alone.
- `altText` (`alt-text`) – your own sentence for the point the chart makes ("Genomics processed nearly twice as many
  samples as Imaging"). It's read with the chart, before the summary made from the data, and goes into the SVG file's
  description. Write it when the chart has a takeaway; the numbers are already read.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; the arrows
  move through View table, Download as CSV and Download as SVG; Escape closes it and focus goes back to the button.

## Content

- Pass dates as ISO strings ("2026-03") or epoch ms; they're placed in time, not evenly.
- Name series in a word or two; they're written at the lines' ends.
- Label reference lines with what they mean ("Target 45 min"), not just the number.

## Do

- Emphasise the one series the reader should follow.
- Use `y-label` for the unit when it's long ("Requests / min").

## Don't

- Draw more than five or six lines in categorical mode.
- Use it for categories with no order between them.

## Example

```html
<tc-line-chart heading="Median queue time" unit=" min"></tc-line-chart>

<script type="module">
  import "@adamstavely/trenchcoat/line-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-line-chart").data = [
    { x: "2026-01", y: 42 },
    { x: "2026-02", y: 48 },
    { x: "2026-03", y: 61 },
  ];
</script>
```

```tsx
import { LineChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { x: "2026-01", y: 42 },
  { x: "2026-02", y: 48 },
  { x: "2026-03", y: 61 },
];

export function QueueTime() {
  return <LineChart title="Median queue time" unit=" min" data={data} referenceLines={[{ y: 45, label: "Target 45 min" }]} />;
}
```
