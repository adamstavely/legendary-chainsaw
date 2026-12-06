---
pattern: none
status: new
related: bar-chart, kpi-chart, sparkline, small-multiples
---

## Overview

Values over time – or along any x – as lines or filled areas. The emphasised series takes the accent and the rest stay quiet
(`highlight` picks which); `color-mode="categorical"` gives each its own ink instead. With several series their names
sit at the lines' ends, nudged apart so they never overlap. Dates, numbers and categories on x are recognised; long
series are thinned to about two points per pixel without losing their peaks.

The pointer reads the nearest x across every series; dashed `referenceLines` mark a target or a limit. Lines draw
themselves in when the chart scrolls into view and glide when the data changes. Ported from ztd-charts (MIT).

`fill` says what's filled: `"none"` (the default) draws lines, `"under"` lays a soft glow under the emphasised line,
and `"area"` fills every series. Several filled series stack by default, each in the next chart ink
(`color-mode="highlight"` paints one and leaves the rest quiet); `stack` chooses how series pile up – `"none"`
overlaps them, `"stacked"` piles them up, `"percent"` stacks them to 100% (the tooltip gives each layer's share) – and
any stack fills them. Areas rise from the floor when the chart comes on screen.

`stack="stream"` makes a streamgraph: the series flow round a moving centre line rather than a floor, with no y axis.
The series with the largest total takes the accent and the rest are shades of the quiet ink. `offset="wiggle"` (the
default) keeps the layers from swaying; `"silhouette"` centres them on a straight line. The layers are reordered
inside-out so early peaks sit in the middle; `reorder="false"` keeps the data's order. Long stacked series are
averaged into buckets about two pixels apart, so every layer keeps the same x.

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

`annotations` marks the x axis – shared with Bar and Candlestick Charts. `{ kind: "period", from, to, label }` shades a
stretch; `{ kind: "event", at, label }` draws a line with a small labelled flag at the top (flags that would collide
step down a row); `{ kind: "forecast", from }` draws the lines (and areas) after it again, paler and dashed. x values are
written as the data writes them ("2026-03-09", a number or a category). `trend` (or `trend="linear"`) draws a
least-squares line through the emphasised series, named Trend in the legend; `shade-weekends` shades Saturdays and
Sundays on a daily date axis; `baseline-split` colours the emphasised line (or area) one way above a value and another
below it, the legend saying which is which ("Above 55", "Below 55"). `referenceLines` stay as they were. None of them is
for stacked areas.

`live` streams: new points – from `push(point)` or a growing `data` – glide in from the right as the rest slide left,
the y axis eases to fit, and a Live badge (`live-label`) sits in the header. `window` keeps only the last stretch of x
in view (ms on a date axis, `window="60000"` for a minute; units on a number axis; points on categories). The pointer on
the plot, or focus anywhere in the chart, pauses it – the badge says Paused and the drawing holds still while points
keep arriving – and it catches up when they leave. The status region reads the newest point at most once every
`announce-every` seconds (10 by default). With reduced motion (or `still`) points jump instead of gliding. With `sync`,
a chart that's following another keeps its point as the window slides.

## When to use

- A trend over time, with one series to watch against others.
- Comparing a measure against a target or a limit.
- How a total and its make-up change over time: `fill="area"`, stacked or to 100%.
- The rhythm of five or more series flowing over time, where exact values matter less: `stack="stream"`.

## When not to use

- Few categories with no order – use [Bar Chart](#/bar-chart).
- The same measure for many groups side by side – use [Small Multiples](#/small-multiples).
- A trend inside a sentence or a table cell – use [Sparkline](#/sparkline).

## Anatomy

1. **Header** `.tc-head` – the icon, heading, description and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG, Download as PNG) and, given `periodOptions`, the period button beside it ("Last 30 days ▾")
2. **Line** `.tc-xy__line` – one per series; the emphasised one thicker, in the accent
3. **Area** `.tc-xy__area` – a filled series (`fill="area"` or a stack), with its edge `.tc-xy__edge`
4. **Dot** `.tc-xy__dot` – the points, when there are few
5. **Band** `.tc-xy__band` – the range round a line, from `lower` to `upper`
6. **Reference line** `.tc-xy__ref` – a dashed target or limit with its label
7. **Cursor** `.tc-xy__cursor` – the line at the pointed-at x, with a point on every series
8. **Tooltip** `.tc-chart__tip` – the x and every series' value there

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
- Annotations, reference lines, the trend and a baseline split are listed after the chart ("Launch: 3/9",
  "Forecast: 3/12 – 3/15", "Goal: 60"), counted in the summary, and read with each point they touch – "3/9: 57 ·
  Launch, 8 of 14" – in the table too.
- A live chart reads its newest point in the status region at most once every `announce-every` seconds; while you're on
  it with the keyboard it's paused and reads only where you are.
- `altText` (`alt-text`) – your own sentence for the point the chart makes ("Genomics processed nearly twice as many
  samples as Imaging"). It's read with the chart, before the summary made from the data, and goes into the SVG file's
  description. Write it when the chart has a takeaway; the numbers are already read.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; the arrows
  move through View table, Download as CSV, Download as SVG and Download as PNG; Escape closes it and focus goes back to the button.
- Download as PNG draws the same file as Download as SVG onto a picture at `pngScale` (2×) on the card's own
  background, light or dark. While it's drawn the item says "Making the PNG…"; if the browser can't make it the menu
  stays open, the item says "Couldn't make the PNG – try again" (announced too), and picking it again retries.
  `tc-export` carries the PNG as a Blob (`format: "png"`); `toPng()` gives you one.
- The period button is a menu button like ⋮, named "Period: Last 30 days": Enter, Space or a click opens it on the
  period showing (checked ✓), ↓ on the first, ↑ on the last; the arrows, Home and End move; Escape closes it back to the
  button.

## Content

- Periods: give `periodOptions` (`[{ id: "30d", label: "Last 30 days" }, …]`) and the chart shows a period button at
  the right of the header. Picking one fires a cancelable `tc-period-change` (`{ period }`) – swap `data` for that
  period and the marks move to the new values; `currentPeriod` (`current-period`) is the one showing, controllable
  (React: `period`, `defaultPeriod`, `onPeriodChange`). Keep the labels short and in the same form ("Last 7 days",
  "Last 30 days").
- Pass dates as ISO strings ("2026-03") or epoch ms; they're placed in time, not evenly.
- Name series in a word or two; they're written at the lines' ends.
- Label reference lines with what they mean ("Target 45 min"), not just the number.
- Label annotations in a word or two ("Launch", "Outage") – they're written on small flags and read with the points.
- A live chart needs a `window` once it's been running a while: without one every point stays and they bunch up.
- Stack only series that add up to something meaningful.

## Do

- Emphasise the one series the reader should follow.
- Use `y-label` for the unit when it's long ("Requests / min").

## Don't

- Draw more than five or six lines in categorical mode.
- Use a streamgraph when people need to read exact values.
- Use it for categories with no order between them.

## Example

```html
<tc-line-chart heading="Median queue time" unit=" min"></tc-line-chart>
<!-- Stacked areas: every series filled -->
<tc-line-chart id="tiers" heading="Storage by tier" unit=" TB" fill="area"></tc-line-chart>

<script type="module">
  import "@adamstavely/trenchcoat/line-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-line-chart").data = [
    { x: "2026-01", y: 42 },
    { x: "2026-02", y: 48 },
    { x: "2026-03", y: 61 },
  ];
  const tiers = document.querySelector("#tiers");
  tiers.x = "month";
  tiers.y = ["hot", "warm", "archive"];
  tiers.data = [
    { month: "2026-01", hot: 100, warm: 300, archive: 600 },
    { month: "2026-02", hot: 120, warm: 330, archive: 650 },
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
  return (
    <>
      <LineChart title="Median queue time" unit=" min" data={data} referenceLines={[{ y: 45, label: "Target 45 min" }]} />
      <LineChart title="Queue time, as an area" unit=" min" data={data} fill="area" />
    </>
  );
}
```
