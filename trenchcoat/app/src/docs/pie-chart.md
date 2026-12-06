---
pattern: none
status: new
related: bar-chart, gauge, citation-sections, segmented-bar
---

## Overview

A few shares of a whole as slices. Each slice takes the next chart ink; `color-mode="emphasis"` paints only the
largest (or `highlight`) and leaves the rest quiet. Shares are written beside the slices, outside the circle, nudged so
none overlap – `label-mode` writes values or names instead, or nothing.

`inner-radius` (0.2 to 0.9; 0, the default, is a pie) makes it a donut: the hole holds the total, with
`center-label` under it, and a legend lists every slice and its share. The legend sits beside the donut when there's
room and under it when narrow (`legend` fixes it, or `legend="none"` drops it); `center-value` shows the highlighted
slice's value, a number of the page's, or nothing instead of the total. A donut leaves the shares to its legend, so
its slices aren't labelled unless `label-mode` says so.

The slices sweep round from twelve o'clock (`start-angle` turns them) when the chart scrolls into view, a donut's
total counting up with them; the pointed-at slice lifts out. Ported from ztd-charts (MIT).

## When to use

- Two to five shares of one whole.
- Showing that one part dominates.
- A breakdown where the total matters as much as the parts: a donut (`inner-radius="0.62"`) for a dashboard tile.

## When not to use

- Many categories, or comparing close values – use [Bar Chart](#/bar-chart).
- One share at a glance – use [Gauge](#/gauge).

## Anatomy

1. **Header** `.tc-head` – the icon, heading, description and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG)
2. **Slice** `.tc-pie__slice` – one per item, parted by the card's colour
3. **Label** `.tc-chart__value` – each slice's share beside it (a donut's legend names and shares too)
4. **Total** `.tc-pie__total` – a donut's number in the middle, with its label under it
5. **Legend** `.tc-pie__swatch` – a donut's key: each item's ink, name and share
6. **Tooltip** `.tc-chart__tip` – the item's value and share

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
| Arrow keys | Move to the next or previous slice; the tooltip shows it and it's read with its value |
| Home / End | The first or last slice |
| Enter / Space | Picks the slice (fires `tc-mark-click`) |
| Escape | Lets go of the slice; pressed again, it's the page's |

## Screen readers

- The plot is a group named by the heading, with the chart described in words (the number of items, the total and the largest shares).
- A table of every value is always there for screen readers; View table in the ⋮ menu shows it to everyone.
- Moving with the arrows announces the slice with its value and position ("Imaging: 96, 2 of 6").
- The drawing itself is hidden; nothing is said by colour alone.
- `altText` (`alt-text`) – your own sentence for the point the chart makes ("Genomics processed nearly twice as many
  samples as Imaging"). It's read with the chart, before the summary made from the data, and goes into the SVG file's
  description. Write it when the chart has a takeaway; the numbers are already read.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; the arrows
  move through View table, Download as CSV and Download as SVG; Escape closes it and focus goes back to the button.

## Content

- Keep to five slices or fewer; group the rest as "Other".
- Give values in their own unit; shares are worked out for you.
- Write a donut's `center-label` as what's counted ("Findings"), not a sentence.

## Do

- Sort with `sort` when the items have no natural order.
- Use emphasis to make one share the point.
- Use a donut's middle for the one number people look for.

## Don't

- Use it to compare similar shares – angles are hard to judge.
- Show negative values; they're drawn as zero.

## Example

```html
<tc-pie-chart heading="Funding by source"></tc-pie-chart>
<!-- A donut: the total in the middle and a legend -->
<tc-pie-chart heading="Funding by source" inner-radius="0.62" center-label="$ millions"></tc-pie-chart>

<script type="module">
  import "@adamstavely/trenchcoat/pie-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  const data = [
    { label: "Federal grants", value: 48 },
    { label: "Foundations", value: 21 },
    { label: "Industry", value: 14 },
  ];
  for (const el of document.querySelectorAll("tc-pie-chart")) el.data = data;
</script>
```

```tsx
import { PieChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { label: "Federal grants", value: 48 },
  { label: "Foundations", value: 21 },
  { label: "Industry", value: 14 },
];

export function Funding() {
  return (
    <>
      <PieChart title="Funding by source" data={data} />
      <PieChart title="Funding by source" innerRadius={0.62} centerLabel="$ millions" data={data} />
    </>
  );
}
```
