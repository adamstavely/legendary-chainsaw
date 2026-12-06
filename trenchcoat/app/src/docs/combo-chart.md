---
pattern: none
status: new
related: bar-chart, line-chart, kpi-chart, pareto-chart
---

## Overview

Bars and lines over one shared x. `bars` names the fields drawn as bars, side by side or, with `stacked`, on top of
each other, and `lines` the fields drawn as lines with a dot at each category. It's for a volume next to a rate:
samples processed against turnaround, runs against success rate, spend against budget.

When the lines' range is far from the bars' (more than three times larger or smaller), they get their own axis at the
right. `line-axis` fixes either side. With one bar series and one line the bars stay quiet and the line takes the
accent; more series take the chart inks in order, bars first. The legend draws bars as squares and lines as strokes,
and names the axis each is read against, so colour is never the only cue. Bars grow from the baseline when the chart
scrolls into view, then the lines draw in; both glide to new values when the data changes.

## When to use

- A count or amount and a rate or average that explains it, over the same months or categories.
- Two measures with different units, where a second axis keeps both readable.

## When not to use

- Several series of the same kind – use [Bar Chart](#/bar-chart) or [Line Chart](#/line-chart).
- Bars sorted from the largest with a running share – use [Pareto Chart](#/pareto-chart).
- One headline metric with its trend – use [KPI Chart](#/kpi-chart).

## Anatomy

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG, Download as PNG) and, given `periodOptions`, the period button beside it ("Last 30 days ▾")
2. **Bar** `.ui-cmb__bar` – one per category and bar series
3. **Line** `.ui-cmb__line` – one per line series, with a dot `.ui-cmb__dot` at each category
4. **Axes** `.tc-chart__grid` – the left axis's grid lines and values; the right axis's values when there are two; the categories under the bars
5. **Legend** `.ui-cmb__stroke` – a short stroke for a line, the shared square for a bar, and `.ui-cmb__axis` naming its axis
6. **Tooltip** `.tc-chart__tip` – the category and every series' value there

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first
row; `bare` drops both, for a chart inside another component. Inks come from the chart tokens: `--tc-plot-accent` and
`--tc-plot-rest` for a bar–line pair, `--tc-plot-ink-1` … `-6` for more series, `--tc-plot-grid` for grid lines.
`--tc-cmb-line-width` and `--tc-cmb-line-width-hi` set the lines' weight. Values are written in the text inks, never on
a bar. `still` (or the system's reduced-motion setting) draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| Arrow keys | Move to the next or previous category; the tooltip shows it and every series is read |
| Home / End | The first or last category |
| Enter / Space | Picks the category (fires `tc-mark-click`) |
| Escape | Lets go; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading, described in words: the span of x, which series are bars and which are lines, and the axis the lines use.
- A table of every category with each series' value is always there for screen readers; View table in the ⋮ menu shows it to everyone.
- Moving with the arrows reads the category with every series ("Mar: Genomics 210, Proteomics 118, Median turnaround 47 h, 3 of 12").
- The drawing itself is hidden; nothing is said by colour alone.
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
- Give each field a display name in `seriesLabels`.
- Put units in `unit` for the bars and `line-unit` for the lines rather than in the values.
- Title both axes with `y-label` and `y2-label` when there are two.

## Do

- Pair one volume with one rate – the clearest combo.
- Let the second axis appear only when the ranges are far apart; a shared axis is easier to read.

## Don't

- Put more than two or three series on one combo chart.
- Use a second axis to make two unrelated measures look related.

## Example

```html
<tc-combo-chart heading="Samples and turnaround" line-unit=" h" y-label="Samples" y2-label="Hours"></tc-combo-chart>

<script type="module">
  import "@adamstavely/trenchcoat/combo-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  const chart = document.querySelector("tc-combo-chart");
  chart.x = "month";
  chart.bars = ["samples"];
  chart.lines = ["hours"];
  chart.seriesLabels = { samples: "Samples", hours: "Median turnaround" };
  chart.data = [
    { month: "2026-01", samples: 278, hours: 41 },
    { month: "2026-02", samples: 300, hours: 44 },
    { month: "2026-03", samples: 328, hours: 47 },
  ];
</script>
```

```tsx
import { ComboChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { month: "2026-01", samples: 278, hours: 41 },
  { month: "2026-02", samples: 300, hours: 44 },
  { month: "2026-03", samples: 328, hours: 47 },
];

export function Turnaround() {
  return (
    <ComboChart
      title="Samples and turnaround"
      data={data}
      x="month"
      bars={["samples"]}
      lines={["hours"]}
      seriesLabels={{ samples: "Samples", hours: "Median turnaround" }}
      lineUnit=" h"
      onMarkClick={(e) => console.log(e.label)}
    />
  );
}
```
