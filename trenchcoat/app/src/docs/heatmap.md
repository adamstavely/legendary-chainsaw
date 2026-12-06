---
pattern: grid
status: new
related: calendar-heatmap, day-rhythm, coverage-matrix, data-table
---

## Overview

A matrix of rows by columns, each cell shaded by its value – instrument use by weekday and hour, error rates by
service and region, scores by team and quarter. The scale is sequential, from light to dark, or diverging, with two
colours either side of a midpoint for a change or a difference. It bins the values into a few shades (5 by default) or
shades them continuously. A legend says what the shades mean, the footer names the highest and lowest cells, and a
cell with no data is hatched. Pointing at or focusing a cell shows “Row · Column: value”, and Enter or a click selects
it. The Table button swaps the chart for the same numbers as a plain table. `legendLabels` puts words at the legend's
ends – “Fewer” and “More” – in place of the end values.

Big matrices – more than `canvas-threshold` cells, 2,500 by default – are painted on a canvas that fits the card's
width, as ztd-charts does (MIT, © 2026 Junhan2). The interaction layer stays on top: the keyboard, the tooltip, the
crosshair, selection and the Table view work as before, but only the focused cell is an element, the row and column
labels thin out to what fits, and `show-values` is off because the cells are too small to write in.

`layout="clock"` draws each row as a clock instead – for when in the day something happens. The 24 columns are the
hours from midnight on two rings of twelve segments, the inner ring AM and the outer PM, with 12 at the top so the
3 PM segment sits where 3 is on a clock face. Each segment is shaded as its cell would be, on the same scale; an hour
with no data is outlined. The middle of a clock shows the row's name – the day – or the hour under the pointer or focus
and its value. It is the same grid underneath: the same keys, selection, events, legend, summary and Table view.

## When to use

- Patterns across two dimensions: busy hours in the week, hot spots by region and service.
- Comparing many cells at once, where the shape matters more than any one number.
- A change or difference against a baseline – with the diverging scale.
- When in the day something happens, day by day – with `layout="clock"`, a row per day and a column per hour.

## When not to use

- An amount per day over months or years – use `calendar-heatmap`.
- What each hour of a day was spent on, rather than how much happened – use `day-rhythm`.
- Which checks cover which parts, with a status per cell – use `coverage-matrix`.
- Exact values people will sort, filter and compare row by row – use `data-table`.

## Anatomy

1. **Table** `.ui-heat__toggle` – swaps the chart for the table, in the header
2. **Row label** `.ui-heat__rowhead` – down the side, staying put while the grid scrolls
3. **Column label** `.ui-heat__colhead` – along the top
4. **Cell** `.ui-heat__cell` – a square shaded by its value; hatched when there's no data
5. **Value** `.ui-heat__num` – the value in the cell, with `show-values`
6. **Tooltip** `.ui-heat__tip` – “Row · Column: value” for the cell under the pointer or focus
7. **Summary** `.ui-heat__summary` – the highest and lowest cells
8. **Legend** `.ui-heat__legend` – the scale's ends and its shades, and no data when some cells have none
9. **Data table** `.ui-heat__table` – the table view
10. **Plot** `.ui-heat__plot` – canvas mode: the painted cells under the focused cell `.ui-heat__vcell` and the
    selection and pointer marks `.ui-heat__mark`; the labels are `.ui-heat__ylabel` and `.ui-heat__xlabel`
11. **Clock** `.ui-heat__clock` – `layout="clock"`: a row's clock in the grid `.ui-heat__clocks`, its hours the
    segments `.ui-heat__seg`, the rings named by `.ui-heat__ring-label`, the day or the hour in `.ui-heat__centre`

## Looks

Standard is a white card on a gray tray, with the header on the tray above it. Clean is one white card with the header
as its first row. The cells mix `--tc-heat-ink` (by default `--tc-chart-1`) into `--tc-heat-track`; a diverging scale
uses `--tc-heat-ink-low` (`--tc-chart-3`) below the midpoint. `--tc-heat-cell-w`, `--tc-heat-cell-h`,
`--tc-heat-label` and `--tc-heat-gap` size the cells, the row labels and the gaps. All can be set on the element.
The canvas reads the same inks, resolved to real colours when it paints.

## Keyboard

The chart is one tab stop, on the selected cell or else the first; inside it the arrows move between cells.

| Key | What it does |
|---|---|
| ↑ / ↓ / ← / → | Moves one cell |
| Home / End | Moves to the first or last cell in the row |
| Page Up / Page Down | Moves to the first or last cell in the column |
| ⌘/Ctrl+Home / ⌘/Ctrl+End | Moves to the first or last cell |
| Enter / Space | Selects the cell, or clears it if it's selected |
| Escape | Clears the selection, or hides the tooltip |
| Tab | Leaves the chart |

A cell moved to off the edge of the scrolling area scrolls into view. Canvas mode keeps the same keys. In
`layout="clock"` ↑ / ↓ move a day and ← / → an hour, and Page Up / Page Down swap between the same hour AM and PM.

## Screen readers

The chart is a `grid` named by the heading and described by “Arrow keys move between cells; Enter selects the cell”
and the summary, “Highest Wed · 14:00 100%. Lowest Mon · 08:00 0%.” Rows are labelled by row headers and columns by
column headers; each cell reads “Wed · 14:00: 96%”, or “No data”, and the selected cell is `aria-selected`. Selecting
is confirmed politely, “Selected Wed · 14:00: 96%”. The Table button is a toggle (`aria-pressed`), and the table view
is a plain data table captioned by the heading. With `legendLabels` the legend's ends read as the word and the value,
“Fewer (0%)”.

In `layout="clock"` the grid's rows are the clocks, each named by its row's label, and each segment is a gridcell read
as “Mon 2 · 3 PM: 42 min”; the drawn ring labels and the middle are hidden, since the cells say the same.

In canvas mode the grid holds only the focused cell, with `aria-rowcount` and `aria-colcount` for the whole matrix and
`aria-rowindex` / `aria-colindex` for where the cell is, and that cell's row and column headers; it reads the same
“Wed · 14:00: 96%”. The canvas itself is `aria-hidden`. The Table view has every value.

## Content

- Keep row and column labels short – “Mon”, “08:00”, “eu-west” – they sit beside small cells.
- Set `unit` or `format` so the tooltip, legend and summary read as values.
- Use null for a cell you have no data for: it's hatched and read as “No data”, not as zero.
- For a change, use `scale="diverging"` with `midpoint` at no change (usually 0), and `min` / `max` equal either side.
- For `layout="clock"`, give exactly 24 columns, the hours from midnight, named as people say them (“3 PM”), and a
  row per day; the row's label sits in the middle of its clock, so keep it to a few characters (“Tue 3”).
- Legend words are short and plain – “Fewer” / “More”, “Quieter” / “Busier” – low first.

## Do

- Set `min` and `max` when several heatmaps on a page should share one scale.
- Keep the default five steps unless the exact shade matters – bins are easier to read than a gradient.
- Pair a selected cell with what's behind it: the bookings, the errors, the runs.

## Don't

- Don't use a diverging scale for values that only go one way – it suggests a meaning the data doesn't have.
- Don't use more than about 30 columns for a grid people point at cell by cell – past that, let it go to the canvas
  and lean on the keyboard, the tooltip and the Table view for single values.
- Don't rely on shade alone to compare two close cells – the tooltip and the table give the numbers.

## Example

```html
<tc-heatmap id="use" heading="Instrument use" unit="%" row-header="Day" crosshair canvas-threshold="2500"></tc-heatmap>

<script type="module">
  import "@adamstavely/trenchcoat/heatmap";
  import "@adamstavely/trenchcoat/tokens.css";

  const map = document.querySelector("#use");
  map.rows = ["Mon", "Tue", "Wed"];
  map.columns = ["08:00", "10:00", "12:00", "14:00"];
  map.values = [
    [12, 48, 40, 66],
    [20, 71, null, 80],
    [35, 88, 92, 96],
  ];
  map.legendLabels = ["Quieter", "Busier"];
  map.addEventListener("tc-selected-change", (e) => console.log(e.detail.selected, e.detail.value));
</script>
```

```tsx
import { useState } from "react";
import { Heatmap, type HeatmapCell } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function InstrumentUse({ values }: { values: (number | null)[][] }) {
  const [selected, setSelected] = useState<HeatmapCell | null>(null);
  return (
    <Heatmap
      title="Instrument use"
      unit="%"
      rows={["Mon", "Tue", "Wed"]}
      columns={["08:00", "10:00", "12:00", "14:00"]}
      values={values}
      crosshair
      legendLabels={["Quieter", "Busier"]}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}

/** When in the day the bench is busy: a clock per day, the inner ring AM and the outer PM */
export function BenchHours({ days, minutes }: { days: string[]; minutes: (number | null)[][] }) {
  const hours = Array.from({ length: 24 }, (_, h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`);
  return <Heatmap title="Bench use" unit="min" layout="clock" rows={days} columns={hours} values={minutes} legendLabels={["Less", "More"]} />;
}
```
