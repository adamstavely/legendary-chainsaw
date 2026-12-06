---
pattern: none
status: new
related: line-chart, funnel-chart, breakdown-chart, kpi-chart
---

## Overview

Values by category as bars. One series draws one bar per category, the highest taking the accent and the rest
kept quiet, so the eye lands on what matters; `highlight` picks a different one, or several. Several series sit side
by side (`layout="grouped"`), on top of each other (`"stacked"`) or stacked to 100% (`"percent"`), each in its own
chart ink and named in the legend. `orientation="horizontal"` lays the bars down for long category names. `yDomain` fixes
the value axis's range, so several charts side by side share one scale (Small Multiples sets it for you).

Values sit at the bars' ends, thinned when they'd overlap. The bars grow from the baseline when the chart scrolls into
view and glide to new values when the data changes. Ported from ztd-charts (MIT).

`compare` names last period's value on each row (one series). Where last period was higher, a dashed open box sits
above the bar up to it, and the value is written above the box; where it was lower, a dashed line crosses the bar at
its height. The tooltip reads the value with its change – "320 · +6.7%" – above last period's (`compare-label` renames
it).

`live` is for usage that's still counting: the last bar – today – breathes, and its value is read "so far"
(`live-label`). Raise its value as the numbers come in and it grows into its new height. Use it on metering and
billing pages; leave it off for a finished period.

`mark="lollipop"` draws each value as a thin stem with a dot at its end instead of a bar – lighter than bars when
there are many items, a ranking of 7 to 20, say. Lollipops always stand side by side (`layout` is treated as
"grouped"); with `orientation="horizontal"` and `sort` they make a ranked list with the names on the left.

`reference-lines` draws dashed lines across the plot at a value, each with an optional label – a goal, a limit
(`.referenceLines=${[{ y: 400, label: "Goal 400" }]}`); the value axis grows to hold a line above the data. To
emphasise the bars at or over a goal, give `highlight` a predicate: `.highlight=${(r) => r.y >= 400}`. For a week of
daily values against a goal, pass the seven days as the data; to page between weeks, swap the data.

`sync` gives several charts one pointer: charts with the same name show the same category at once, each with its own
tooltip, so a bar chart of requests and a line chart of spend can be read together.

`annotations` marks the categories of upright bars, as on [Line Chart](#/line-chart): `{ kind: "period", from, to,
label }` shades the bars' bands, `{ kind: "event", at, label }` draws a line with a labelled flag, and
`{ kind: "forecast", from }` makes the bars from there paler and hatched – the hatch tells them apart, not colour alone.
`trend` draws a least-squares line through the bars (the emphasised series' when there are several), named Trend in the
legend, and `shade-weekends` shades categories that are dates on a Saturday or Sunday. Lying-down bars take none of
these.

## When to use

- Comparing a value across a handful to a few dozen categories.
- Showing what a total is made of (`stacked`) or how the mix differs (`percent`).
- A ranking of many items, kept light: `mark="lollipop"`.
- Daily values against a goal: `reference-lines` with a `highlight` predicate for the days that met it.

## When not to use

- Change over time with many points – use [Line Chart](#/line-chart).
- A stacked bar people slice by measure and segment – use [Breakdown Chart](#/breakdown-chart).
- One headline metric with its trend – use [KPI Chart](#/kpi-chart).
- Steps of a process with the share left at each – use [Funnel Chart](#/funnel-chart).

## Anatomy

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG, Download as PNG) and, given `periodOptions`, the period button beside it ("Last 30 days ▾")
2. **Bar** `.ui-brc__bar` – one per category and series; the emphasised one in the accent
3. **Stem** `.ui-brc__stem` – a lollipop's line from the baseline (`mark="lollipop"`)
4. **Dot** `.ui-brc__dot` – a lollipop's end, ringed in the card's colour
5. **Reference line** `.ui-brc__ref` – a dashed goal or limit with its label
6. **Value** `.tc-chart__value` – the value at the bar's end
7. **Axis** `.tc-chart__grid` – the grid lines and their values; the category names under the bars
8. **Tooltip** `.tc-chart__tip` – the category and every series' value there

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first
row; `bare` drops both, for a chart inside another component. Inks come from the chart tokens through overridable
component tokens on the element: `--tc-plot-accent` and `--tc-plot-rest` for emphasis, `--tc-plot-ink-1` … `-6` for
categories, `--tc-plot-grid` for grid lines. Values are written in the text inks, beside marks rather than on them, so
they stay legible whatever the inks are. `--tc-brc-stem` sets a lollipop stem's width (2.2px). `still` (or the system's reduced-motion setting) draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| Arrow keys | Move to the next or previous bar; the tooltip shows it and it's read with its value |
| Home / End | The first or last bar |
| Enter / Space | Picks the bar (fires `tc-mark-click`) |
| Escape | Lets go of the bar; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading, with the chart described in words (each category and its value).
- A table of every value is always there for screen readers; View table in the ⋮ menu shows it to everyone.
- Moving with the arrows announces the bar with its value and position ("Imaging: 96, 2 of 6").
- The drawing itself is hidden; nothing is said by colour alone.
- Annotations, reference lines and the trend are listed after the chart ("Launch: 2026-03-05", "Goal: 35"), counted in
  the summary, and read with each bar they touch – "2026-03-03: 34 · Promo" – in the table too.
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
- Keep category names short; long ones read better with `orientation="horizontal"`.
- Give `unit` (" ms", "%") rather than baking it into the values.
- Sort with `sort` when the order of categories carries no meaning.
- Label reference lines with what they mean ("Goal 400"), not just the number.
- Write annotations' `from`, `to` and `at` as the categories are written ("2026-03-05", "Tue").

## Do

- Let one bar carry the accent – the point of the chart.
- Use `layout="percent"` when the mix matters more than the totals.

## Don't

- Stack more than about six series; the inks repeat after six.
- Start a bar chart's axis anywhere but zero – it's set for you.

## Example

```html
<tc-bar-chart heading="Samples processed" description="This week, by lab"></tc-bar-chart>
<!-- Lollipops against a target -->
<tc-bar-chart id="pops" heading="Samples processed" mark="lollipop" orientation="horizontal" sort></tc-bar-chart>

<script type="module">
  import "@adamstavely/trenchcoat/bar-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  const data = [
    { x: "Genomics", y: 182 },
    { x: "Imaging", y: 96 },
    { x: "Proteomics", y: 124 },
  ];
  for (const el of document.querySelectorAll("tc-bar-chart")) el.data = data;
  document.querySelector("#pops").referenceLines = [{ y: 120, label: "Target 120" }];
</script>
```

```tsx
import { BarChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { x: "Genomics", y: 182 },
  { x: "Imaging", y: 96 },
  { x: "Proteomics", y: 124 },
];

export function Samples() {
  return (
    <>
      <BarChart title="Samples processed" description="This week, by lab" data={data} onMarkClick={(e) => console.log(e.label)} />
      <BarChart title="Samples against target" data={data} referenceLines={[{ y: 120, label: "Target 120" }]} highlight={(r) => Number(r.y) >= 120} />
    </>
  );
}
```
