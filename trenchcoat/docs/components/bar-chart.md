<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Bar Chart

**Charts** · New

Values by category as bars – grouped, stacked or stacked to 100%, upright or lying down – the highest one emphasised, values at the bars' ends, bars that grow in and glide when the data changes, and a table view

- **Element:** `<tc-bar-chart>`
- **Size:** 34.6 KB gzip · 101.1 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/bar-chart";` |
| React / Next.js | `import { BarChart } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/bar-chart";` · tags starting with tc- are custom elements |
| Angular | `import { BarChart } from "@adamstavely/trenchcoat/angular/bar-chart";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/bar-chart";` |

## Example

The live example is in the gallery at `#/bar-chart`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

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

`annotations` marks the categories of upright bars, as on [Line Chart](line-chart.md): `{ kind: "period", from, to,
label }` shades the bars' bands, `{ kind: "event", at, label }` draws a line with a labelled flag, and
`{ kind: "forecast", from }` makes the bars from there paler and hatched – the hatch tells them apart, not colour alone.
`trend` draws a least-squares line through the bars (the emphasised series' when there are several), named Trend in the
legend, and `shade-weekends` shades categories that are dates on a Saturday or Sunday. Lying-down bars take none of
these.

### When to use

- Comparing a value across a handful to a few dozen categories.
- Showing what a total is made of (`stacked`) or how the mix differs (`percent`).
- A ranking of many items, kept light: `mark="lollipop"`.
- Daily values against a goal: `reference-lines` with a `highlight` predicate for the days that met it.

### When not to use

- Change over time with many points – use [Line Chart](line-chart.md).
- A stacked bar people slice by measure and segment – use [Breakdown Chart](breakdown-chart.md).
- One headline metric with its trend – use [KPI Chart](kpi-chart.md).
- Steps of a process with the share left at each – use [Funnel Chart](funnel-chart.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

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

## Usage

### HTML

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

### React / Next.js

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

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/bar-chart";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

defineProps<{ x: TcBarChart["x"]; y: TcBarChart["y"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-bar-chart :x="x" :y="y" @tc-view-change="onViewChange"></tc-bar-chart>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { BarChart } from "@adamstavely/trenchcoat/angular/bar-chart";
import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

@Component({
  selector: "app-bar-chart-example",
  imports: [BarChart],
  template: `<tc-bar-chart [x]="x()" [y]="y()" (tc-view-change)="onViewChange($event)"></tc-bar-chart>`,
})
export class BarChartExample {
  readonly x = input.required<TcBarChart["x"]>();
  readonly y = input.required<TcBarChart["y"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/bar-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

  let { x, y }: { x: TcBarChart["x"]; y: TcBarChart["y"] } = $props();
  let el: TcBarChart;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-bar-chart bind:this={el} {x} {y}></tc-bar-chart>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `x` | – | `Accessor<T, string> \| undefined` | `undefined` | The category field (also for lying-down bars); by default "x" |
| `y` | – | `Accessor<T, number> \| string[] \| undefined` | `undefined` | The value field; a list of fields draws each as a series (a wide table); by default "y" |
| `series` | – | `Accessor<T, string> \| undefined` | `undefined` | The series field, for a long table with one row per category and series |
| `mark` | `mark` | `BarMark` | `"bar"` | Each value as a rounded bar ("bar") or a stem with a dot at its end ("lollipop" – lighter with many items; grouped only) |
| `referenceLines` | – | `BarReferenceLine[]` | `[]` | Dashed lines at a value, with an optional label: a goal, a limit – [{ y: 400, label: "Goal 400" }] |
| `layout` | `layout` | `BarLayout` | `"grouped"` | Several series side by side ("grouped"), on top of each other ("stacked") or stacked to 100% ("percent"); lollipops are always grouped |
| `orientation` | `orientation` | `BarOrientation` | `"vertical"` | Upright bars ("vertical") or lying down ("horizontal") |
| `sort` | `sort` | `boolean` | `false` | Orders one series' bars from the largest |
| `yDomain` | – | `[number, number] \| undefined` | `undefined` | A fixed value range, [low, high], to compare several charts on one scale; keep 0 inside it. Not for "percent" |
| `compare` | – | `Accessor<T, number> \| undefined` | `undefined` | Last period's value for each category – one series – drawn dashed above or across its bar, with the change in the tooltip |
| `compareLabel` | `compare-label` | `string` | `"Last period"` | What last period is called (default "Last period") |
| `live` | `live` | `boolean` | `false` | The last category is still counting – today: its bar breathes and its value reads "so far" |
| `liveLabel` | `live-label` | `string` | `"so far"` | The words after a live value (default "so far") |
| `annotations` | – | `ChartAnnotation[]` | `[]` | Notes on the categories, upright bars only: shaded periods ({ kind: "period", from, to, label }), events ({ kind: "event", at, label }) and where a forecast starts ({ kind: "forecast", from }) – paler, hatched bars from there |
| `trend` | `trend` | `ChartTrend` | `false` | A least-squares trend line through the bars (the emphasised series'), upright bars only: true or "linear" |
| `shadeWeekends` | `shade-weekends` | `boolean` | `false` | Shades categories that are dates on a Saturday or Sunday |
| `heading` | `heading` | `string` | `""` | The heading, and the chart's name |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading |
| `altText` | `alt-text` | `string` | `""` | Your own words for what the chart shows – the point it makes ("Genomics processed nearly twice as many samples as Imaging"). Screen readers hear it with the chart, before the summary made from the data; Download as SVG keeps it |
| `data` | – | `readonly T[]` | `[]` | The rows to draw |
| `highlight` | – | `Highlight<T> \| undefined` | `undefined` | What to emphasise: an index, a label, a list of them, "max", "min", "first", "last", "none", or a test |
| `format` | – | `FormatSpec \| undefined` | `undefined` | How values are written: "number", "integer", "percent", "compact", "currency", Intl options, or a function |
| `unit` | `unit` | `string` | `""` | The unit after each value: "%", "ms", " runs" |
| `locale` | `locale` | `string \| undefined` | `undefined` | The language for numbers and dates, e.g. "de"; by default the browser's |
| `height` | `height` | `number \| undefined` | `undefined` | The plot's height in px; by default the chart's own for its width |
| `still` | `still` | `boolean` | `false` | Draws everything at once: no entrance and no transitions |
| `easing` | `easing` | `EasingName` | `"spring"` | How marks move: "spring", "easeOut", "easeInOut" or "linear" |
| `duration` | `duration` | `number \| undefined` | `undefined` | How long a move takes, in ms; by default the chart's own |
| `hideLabels` | `hide-labels` | `boolean` | `false` | Leaves the values off the marks |
| `hideTooltip` | `hide-tooltip` | `boolean` | `false` | No tooltip on hover or focus |
| `bare` | `bare` | `boolean` | `false` | No card: just the plot, for a chart inside another component |
| `view` | `view` | `ChartView` | `"chart"` | The chart or the same numbers as a table. Changed by the Table button unless a tc-view-change listener calls preventDefault() |
| `labels` | – | `Partial<ChartLabels>` | `{}` | The words it shows and says, merged over defaultChartLabels |
| `sync` | `sync` | `string \| undefined` | `undefined` | A group name: charts with the same one follow each other's pointer – pointing at a day in one shows that day, with its tooltip, in the others (matched by x) |
| `overallTotal` | `overall-total` | `ChartTotal` | `"auto"` | The overall total above the plot and as the table's last row: "auto" shows it where the values add up (amounts such as counts or spend, not percentages, prices or scores), "on" always, "off" never |
| `periodOptions` | – | `readonly ChartPeriod[]` | `[]` | Periods the chart can show – a menu button at the right of the header ("Last 30 days ▾"); picking one fires tc-period-change |
| `currentPeriod` | `current-period` | `string \| undefined` | `undefined` | The id of the period showing, of `periodOptions` (the first when unset). Changed by the period menu unless a tc-period-change listener calls preventDefault() |
| `pngScale` | `png-scale` | `number` | `2` | Device pixels per CSS pixel in Download as PNG and toPng() |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-view-change` | – | Yes | The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a bar, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A bar was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
| `tc-export` | – | Yes | Download as CSV, SVG or PNG was picked in the ⋮ menu ({ format, content, filename }: ChartExport – `content` is text for CSV and SVG, a Blob for PNG); cancelable – without a listener preventing it, the file downloads |
| `tc-period-change` | – | Yes | A period was picked in the header's period menu ({ period }: ChartPeriodChange); cancelable – prevented, `currentPeriod` stays as it was. Swap `data` for the new period |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `replay()` | `void` | Plays the entrance again |
| `linkActive(key: string \| null)` | `void` | Shows the mark with this event key (or none) as active, as an echo of another chart – drawn, but with no tooltip, announcement or event – for charts that move together (tc-small-multiples). A mark the chart's own pointer or keyboard is on wins |
| `toCsv()` | `void` | The table's numbers as CSV text – what Download CSV saves |
| `toSvg()` | `void` | The drawing as SVG text, styles inlined, with the heading, total and legend above it – what Download SVG saves. Empty until the chart has drawn |
| `toPng()` | `Promise<Blob>` | The drawing as a PNG picture at `pngScale` – what Download as PNG saves. Rejects (a ChartPngError) until the chart has drawn, or when the browser can't draw it |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-brc-stem` | `2.2` | both |

#### Design tokens it reads (4)

`--tc-duration-shimmer`, `--tc-ease-standard`, `--tc-plot-bg`, `--tc-plot-line-rest`

## Frameworks

*The site shows these one framework at a time, behind tabs; here they're all written out. [Set-up for each framework](../foundations/frameworks.md)*

### Set-up

- **HTML:** Import the module once – it registers the tag – and load `@adamstavely/trenchcoat/tokens.css`. Nothing else to set up.
- **React / Next.js:** The wrappers in `@adamstavely/trenchcoat/react` take React props and callbacks. In Next.js (App Router) they render on the client only: use them from a `"use client"` file.
- **Vue / Nuxt:** Tell the template compiler that `tc-` tags are custom elements: `compilerOptions.isCustomElement` in the Vue plugin, or `vue.compilerOptions` in `nuxt.config.ts`.
- **Angular:** Import the element's directive from its own entry point, `@adamstavely/trenchcoat/angular/<name>` (it loads that element only, so a lazy route keeps it), into the component's `imports` – no `CUSTOM_ELEMENTS_SCHEMA`. The directive registers the tag, and strict templates check every binding and event.
- **Svelte:** Import the module in the component's script. Svelte sets a property when the element has one, so lists and objects pass as they are.

### Data properties

*Lists, objects and functions are properties, not attributes – bind them as properties:*

| Property | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- |
| `x` | `el.x = …;` | `<… x={…} />` | `<tc-bar-chart :x="…">` | `<tc-bar-chart [x]="…">` | `<tc-bar-chart {x}>` |
| `y` | `el.y = …;` | `<… y={…} />` | `<tc-bar-chart :y="…">` | `<tc-bar-chart [y]="…">` | `<tc-bar-chart {y}>` |
| `series` | `el.series = …;` | `<… series={…} />` | `<tc-bar-chart :series="…">` | `<tc-bar-chart [series]="…">` | `<tc-bar-chart {series}>` |
| `referenceLines` | `el.referenceLines = …;` | `<… referenceLines={…} />` | `<tc-bar-chart :referenceLines="…">` | `<tc-bar-chart [referenceLines]="…">` | `<tc-bar-chart {referenceLines}>` |
| `yDomain` | `el.yDomain = …;` | `<… yDomain={…} />` | `<tc-bar-chart :yDomain="…">` | `<tc-bar-chart [yDomain]="…">` | `<tc-bar-chart {yDomain}>` |
| `compare` | `el.compare = …;` | `<… compare={…} />` | `<tc-bar-chart :compare="…">` | `<tc-bar-chart [compare]="…">` | `<tc-bar-chart {compare}>` |
| `annotations` | `el.annotations = …;` | `<… annotations={…} />` | `<tc-bar-chart :annotations="…">` | `<tc-bar-chart [annotations]="…">` | `<tc-bar-chart {annotations}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-bar-chart :data="…">` | `<tc-bar-chart [data]="…">` | `<tc-bar-chart {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-bar-chart :highlight="…">` | `<tc-bar-chart [highlight]="…">` | `<tc-bar-chart {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-bar-chart :format="…">` | `<tc-bar-chart [format]="…">` | `<tc-bar-chart {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-bar-chart :labels="…">` | `<tc-bar-chart [labels]="…">` | `<tc-bar-chart {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-bar-chart :periodOptions="…">` | `<tc-bar-chart [periodOptions]="…">` | `<tc-bar-chart {periodOptions}>` |

*Also attributes: `mark`, `layout`, `orientation`, `sort`, `compare-label`, `live`, `live-label`, `trend` and 19 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-view-change` | Yes | `el.addEventListener("tc-view-change", (e) => …)` | `ref.current.addEventListener("tc-view-change", …)` | `@tc-view-change="…"` | `(tc-view-change)="…($event)"` | `el.addEventListener("tc-view-change", …)` |
| `tc-mark-hover` | No | `el.addEventListener("tc-mark-hover", (e) => …)` | `onMarkHover={…}` | `@tc-mark-hover="…"` | `(tc-mark-hover)="…($event)"` | `el.addEventListener("tc-mark-hover", …)` |
| `tc-mark-click` | No | `el.addEventListener("tc-mark-click", (e) => …)` | `onMarkClick={…}` | `@tc-mark-click="…"` | `(tc-mark-click)="…($event)"` | `el.addEventListener("tc-mark-click", …)` |
| `tc-export` | Yes | `el.addEventListener("tc-export", (e) => …)` | `onTcExport={…}` | `@tc-export="…"` | `(tc-export)="…($event)"` | `el.addEventListener("tc-export", …)` |
| `tc-period-change` | Yes | `el.addEventListener("tc-period-change", (e) => …)` | `ref.current.addEventListener("tc-period-change", …)` | `@tc-period-change="…"` | `(tc-period-change)="…($event)"` | `el.addEventListener("tc-period-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `view` and `currentPeriod` itself unless a listener calls `preventDefault()` on `tc-view-change` or `tc-period-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-bar-chart id="bar-chart"></tc-bar-chart>

<script type="module">
  import "@adamstavely/trenchcoat/bar-chart";

  const el = document.querySelector("#bar-chart");
  el.addEventListener("tc-view-change", (e) => {
    e.preventDefault(); // the element keeps its view…
    if (allowed(e.detail.view)) el.view = e.detail.view; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

*The wrapper doesn't take this value with a callback of its own – see the props below, or use the element through a ref.*

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/bar-chart";
import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

const props = defineProps<{ initial: TcBarChart["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcBarChart["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-bar-chart :view="view" @tc-view-change="onViewChange"></tc-bar-chart>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { BarChart } from "@adamstavely/trenchcoat/angular/bar-chart";
import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

@Component({
  selector: "app-controlled-bar-chart",
  imports: [BarChart],
  template: `<tc-bar-chart [view]="view()" (tc-view-change)="onViewChange($event)"></tc-bar-chart>`,
})
export class ControlledBarChart {
  readonly initial = input.required<TcBarChart["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcBarChart["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/bar-chart";
  import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";

  let { initial }: { initial: TcBarChart["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcBarChart;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcBarChart["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-bar-chart bind:this={el} {view}></tc-bar-chart>
```

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-bar-chart")` returns a `TcBarChart` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";`
- **React / Next.js:** Props: `import type { BarChartProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof BarChart>`. The element class, for refs: `import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcBarChart["x"]` with `import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";`
- **Angular:** The directive types the template: `[x]` takes `TcBarChart["x"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcBarChart } from "@adamstavely/trenchcoat/bar-chart";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the chart's name |
| `view` | `ChartView` | The chart or the table – controlled when given |
| `defaultView` | `ChartView` | The view on mount when `view` isn't controlled |
| `onViewChange` | `(view: ChartView) => void` | View table or View as chart was picked in the ⋮ menu |
| `onMarkHover` | `(event: ChartEvent \| null) => void` | The pointer or keyboard moved to a mark (null: off them) |
| `onMarkClick` | `(event: ChartEvent) => void` | A mark was clicked, or picked with Enter or Space |

*Renamed or hidden on the wrapper: `heading`, `view`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| Arrow keys | Move to the next or previous bar; the tooltip shows it and it's read with its value |
| Home / End | The first or last bar |
| Enter / Space | Picks the bar (fires `tc-mark-click`) |
| Escape | Lets go of the bar; pressed again, it's the page's |

### Screen readers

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

### Every component

- Passes axe (WCAG 2.2 A and AA) in both looks, light and dark, in Chromium, Firefox and WebKit.
- Forced colours (Windows High Contrast): controls keep a system-colour border, selection is Highlight, focus shows an outline.
- Reduced motion: animations stop or shorten under `prefers-reduced-motion`.
- Not yet tested with a screen reader by a person (VoiceOver, NVDA).

## Browser support

| Browser | Works fully from | Set by |
| --- | --- | --- |
| Chrome / Edge | **123** | light-dark() |
| Firefox | **121** | :has() |
| Safari (macOS) | **17.5** | light-dark() |
| Safari (iOS, iPadOS) | **17.5** | light-dark() |

*Tested in Chromium 156, Firefox 157 and WebKit 27.2 – the engines behind Chrome and Edge, Firefox, and Safari – where every element's tests and axe checks run (Playwright 1.64.0). The versions come from the platform features the component uses, from MDN's browser-compat-data; [how they're worked out](../foundations/browser-support.md).*

### Features it needs

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Why |
| --- | --- | --- | --- | --- | --- | --- |
| light-dark() | 123 | 120 | 17.5 | 17.5 | tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/chart/element, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/chart/element, internal/chart/period, internal/kit | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | – |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/chart/accessor | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | internal/chart/element, internal/chart/png-export | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/chart/element, internal/base, internal/chart/annotations, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/chart/element, internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/chart/element | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | internal/chart/element | Scrollbars keep the browser's default width. |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/chart/element, internal/chart/brush, internal/card-head, internal/kit, internal/popover, internal/chart/annotations, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 16.4 KB | 7.0 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.3 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/annotations` · Shared Trenchcoat code | 7.3 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/series` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 1.7 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/scale` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/brush` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/chart/stack` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/chart/reference` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/chart/highlight` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/lazy` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **101.1 KB** | **34.8 KB** |
| With Lit – the first component on a page | 120.5 KB | 41.0 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.7 ms** | the gallery demo's data, 52 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of data replaced |
| First on the page | 9.4 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.9 ms | data: first render, 52 nodes; update 0.2 ms |
| 1,000 items | 1.0 ms | data: first render, 52 nodes; update 0.2 ms |

What it renders doesn't grow with data (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **60 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- 2 infinite CSS animations.
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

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

## Do and don't

### Do

- Let one bar carry the accent – the point of the chart.
- Use `layout="percent"` when the mix matters more than the totals.

### Don't

- Stack more than about six series; the inks repeat after six.
- Start a bar chart's axis anywhere but zero – it's set for you.

## Related

- [Line Chart](line-chart.md) – Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series
- [Funnel Chart](funnel-chart.md) – How many are left at each step of a process as centred bars narrowing down the page, joined by curved necks, each step's rate against the one before or the first, the biggest drop emphasised, and a table view
- [Breakdown Chart](breakdown-chart.md) – Stacked bar chart with measure, slice and segment pickers, a hover breakdown and a linked table
- [KPI Chart](kpi-chart.md) – Metric card with a multi-line chart and a tooltip that follows the pointer

## Changelog

- **Bar Chart** (`tc-bar-chart`): grouped, stacked or 100% bars, upright or lying down, the highest emphasised.
