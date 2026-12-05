---
pattern: none
status: stable
related: segmented-bar, kpi-chart, data-table, sparkline
---

## Overview

A stacked bar chart that people can re-cut themselves. Three pickers choose what to measure (a count, or the sum of
a field), how to slice the bars and how to segment them; hovering or focusing a bar shows its breakdown, and the
legend hides and shows segments. A table under the chart holds the same numbers, so they can be read exactly and
by screen readers. It answers “where is the work, and what is it made of” without building a chart for every
question.

`view="ranked"` lists the slice values instead of drawing bars – who or what is behind most of the total, biggest
first. Each row has its rank, its share of the total as a bar (split in the segment's colours), the amount, the change
on the `previous` records in words (“Up 40%”, “Down 8%”, “New”) and, with `trend` set to a dimension such as the day,
a [Sparkline](#/sparkline) along it. Past `limit` rows (8) the long tail folds into one line, “and 38 others – $1,204”.
The legend chips still hide segment values, so with the segment set to a kind (team, member, agent) they filter the
rows by kind. Opening a row – a click, Enter or Space – fires `tc-row-open`; unless that is prevented, the row is
picked as the page's filter (`selected`, `tc-slice-select`), and opening it again clears it.

A measure can carry `currency` (“USD”) or `format` (`Intl.NumberFormat` options), used for every number the chart
shows. Spend per day is the bars view with the slice set to the date, the segment to the model and the measure to
the cost; the period is the page's – pass that period's `records` (and the period before as `previous`).

## When to use

- Workload, spend or usage broken down by two fields at once – status by priority, team by type.
- Dashboards where people explore the same records from several angles.
- Any chart whose exact numbers matter as much as its shape.
- Spend by model, team or user – per day as bars, or ranked with the change on the period before.
- A leaderboard of who or what drives a total, with the long tail folded away (`view="ranked"`).

## When not to use

- One total split into a few parts in a small space, without pickers – use `segmented-bar` with `total`.
- A metric over time – use `kpi-chart`.
- Many columns of record-level detail to sort and filter – use `data-table`.

## Anatomy

1. **Header** – the shared card header: a boxed chart icon, the title, and the grand total `.ui-bc__total` with its unit
2. **Pickers** `.ui-bc__controls` – Measure, Slice and Segment
3. **Bar** `.ui-bc__col` – one slice value, stacked by segment; hover or focus shows its breakdown
4. **Breakdown** `.ui-bc__tooltip` – the bar's total and each segment's share, largest first
5. **Table** `.ui-bc__table` – the same numbers, one row per bar and one column per segment
6. **Legend** `.ui-bc__foot` – a chip per segment value to hide or show it, wrapping onto more rows when narrow, and Show all

In `view="ranked"` the bars and the table give way to a list of rows (`.ui-bc__ranked`): each row (`.ui-bc__rank-row`)
holds the rank, the name, the share bar (`.ui-bc__track`), the amount with the change in words (`.ui-bc__change`) and
the sparkline; the long tail folds into one line (`.ui-bc__tail`).

## Looks

Standard sets the pickers, chart and table on a white card in the gray tray, with the legend on the tray below.
Clean has no tray: one white card with the title and total on top, quiet white pickers, hairline gridlines and the
legend as the card's last row. Each look has its own segment palette, every colour at least 3:1 against the
surface in both themes. In both looks the legend wraps onto more rows when the chips don't fit, so none is cut off on
a phone. Both stop at 560 px wide; set `fill` to let the chart take its container's whole width on a dashboard.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the pickers, the bars, the legend chips and Show all; the table too when it scrolls sideways |
| ↓ / ↑ (on a picker) | Opens its list on the picked option; Enter and Space open it too |
| ↓ / ↑, Home / End (in a list) | Moves through the options |
| Enter / Space (in a list) | Picks the option and closes the list |
| Escape | Closes a picker's list, back on its button; on a bar, closes the breakdown without moving focus |
| Enter / Space (on a legend chip) | Hides or shows that segment |
| ↓ / ↑, Home / End (ranked rows) | Moves between the rows – they are one tab stop |
| Enter / Space (on a ranked row) | Opens the row; picks it as the filter, or clears it when it was picked |

## Screen readers

The chart is a region named by its title. Each picker is a button that opens a listbox, named by its label and
value (“Segment Priority”), with the picked option `aria-selected`. Each bar is a button named with its total
(“In progress: 14 tasks”) and, while its breakdown is open, described by it. The legend is a group named
“Priority – click to show or hide”, its chips toggle buttons whose `aria-pressed` says whether the segment is shown.
The table has row and column headers, and when it is wider than the card it becomes a scrollable region named
“Sprint 24 workload table”.

The ranked rows are a listbox named “Top spenders, ranked by cost”; each option reads as one sentence (“1. Audit;
$420, 53% of the total; Up 40% on the period before”), with the picked one `aria-selected`. The share bar and the
sparkline are hidden from assistive technology – the sentence says the same.

## Content

- Title the chart with what the records are and their scope: “Sprint 24 workload”, not “Chart”.
- Give each measure a plural `unit` people would say – “tasks”, “points”, “hours” – it follows every total.
- List dimension `values` in their natural order (Backlog → Done, Urgent → Low), not alphabetically.
- Keep values short; long ones are cut under the bars and shown in full on hover and in the table.
- For money, give the measure `currency` and an empty `unit`; the change words read best with a `previous` of the same
  length.

## Do

- Give segment values `colors` that mean something (red for Urgent) and keep each at 3:1 against the surface.
- Add `icons` for status-like values – the chart shows them under the bars and in the table.
- Offer a count and at least one summed measure, so people can switch between “how many” and “how much”.

## Don't

- Don't segment by a dimension with more than about seven values – the colours stop being distinguishable.
- Don't slice by time to show one metric's trend – use `kpi-chart`; slice by day only when what each day is made of
  matters (spend per day by model).
- Don't hide the table to save room – it is the accessible form of the chart.
- Don't stretch a chart with two or three bars across a wide page with `fill`; keep `fill` for many slice values or a
  dashboard column.

## Example

```html
<tc-breakdown-chart id="work" heading="Sprint 24 workload" fill></tc-breakdown-chart>

<script type="module">
  import "@adamstavely/trenchcoat/breakdown-chart";
  import "@adamstavely/trenchcoat/tokens.css";

  const chart = document.querySelector("#work");
  chart.dimensions = [
    { key: "status", label: "Status", values: ["Todo", "In progress", "Done"] },
    { key: "priority", label: "Priority", values: ["High", "Low"], colors: { High: "#db2777", Low: "#2f6bff" } },
  ];
  chart.measures = [
    { key: "count", label: "Count", unit: "tasks" },
    { key: "points", label: "Points", unit: "points", field: "points" },
  ];
  chart.records = [
    { status: "Todo", priority: "High", points: 3 },
    { status: "In progress", priority: "Low", points: 5 },
    { status: "Done", priority: "High", points: 2 },
  ];
  chart.addEventListener("tc-segment-change", (e) => console.log(e.detail.segment));
</script>
```

```tsx
import { BreakdownChart, type BreakdownRecord, type Dimension, type Measure } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const dimensions: Dimension[] = [
  { key: "status", label: "Status", values: ["Todo", "In progress", "Done"] },
  { key: "priority", label: "Priority", values: ["High", "Low"] },
];
const measures: Measure[] = [{ key: "count", label: "Count", unit: "tasks" }];

export function Workload({ records }: { records: BreakdownRecord[] }) {
  return <BreakdownChart title="Sprint 24 workload" records={records} dimensions={dimensions} measures={measures} defaultSegment="priority" fill />;
}

const spenders: Dimension[] = [
  { key: "who", label: "Spender", values: ["Audit", "Maya", "Search"] },
  { key: "kind", label: "Kind", values: ["Team", "Member", "Agent"] },
  { key: "date", label: "Day", values: ["Nov 10", "Nov 11"] },
];
const cost: Measure[] = [{ key: "cost", label: "Cost", unit: "", field: "cost", currency: "USD" }];

export function TopSpenders({ records, previous }: { records: BreakdownRecord[]; previous: BreakdownRecord[] }) {
  return (
    <BreakdownChart
      title="Top spenders"
      view="ranked"
      limit={8}
      trend="date"
      records={records}
      previous={previous}
      dimensions={spenders}
      measures={cost}
      defaultSegment="kind"
      onSliceSelect={(who) => console.log("filter", who)}
      onRowOpen={(row) => console.log("open", row.value)}
    />
  );
}
```
