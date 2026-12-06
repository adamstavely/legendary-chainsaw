<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Line Chart

**Charts** · New

Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series

- **Element:** `<tc-line-chart>`
- **Size:** 41.7 KB gzip · 122.5 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/line-chart";` |
| React / Next.js | `import { LineChart } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/line-chart";` · tags starting with tc- are custom elements |
| Angular | `import { LineChart } from "@adamstavely/trenchcoat/angular/line-chart";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/line-chart";` |

## Example

The live example is in the gallery at `#/line-chart`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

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

### When to use

- A trend over time, with one series to watch against others.
- Comparing a measure against a target or a limit.
- How a total and its make-up change over time: `fill="area"`, stacked or to 100%.
- The rhythm of five or more series flowing over time, where exact values matter less: `stack="stream"`.

### When not to use

- Few categories with no order – use [Bar Chart](bar-chart.md).
- The same measure for many groups side by side – use [Small Multiples](small-multiples.md).
- A trend inside a sentence or a table cell – use [Sparkline](sparkline.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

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

## Usage

### HTML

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

### React / Next.js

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

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/line-chart";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

defineProps<{ dots: TcLineChart["dots"]; data: TcLineChart["data"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-line-chart :dots="dots" :data="data" @tc-view-change="onViewChange"></tc-line-chart>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { LineChart } from "@adamstavely/trenchcoat/angular/line-chart";
import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

@Component({
  selector: "app-line-chart-example",
  imports: [LineChart],
  template: `<tc-line-chart [dots]="dots()" [data]="data()" (tc-view-change)="onViewChange($event)"></tc-line-chart>`,
})
export class LineChartExample {
  readonly dots = input.required<TcLineChart["dots"]>();
  readonly data = input.required<TcLineChart["data"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/line-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

  let { dots, data }: { dots: TcLineChart["dots"]; data: TcLineChart["data"] } = $props();
  let el: TcLineChart;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-line-chart bind:this={el} {dots} {data}></tc-line-chart>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `dots` | – | `boolean \| "auto"` | `"auto"` | Marks the points of lines: always, never, or "auto" – when there are 16 or fewer |
| `fill` | `fill` | `LineFill` | `"none"` | "none" draws lines; "under" a soft fill under the emphasised line; "area" fills every series (several stack unless `stack="none"`) |
| `stack` | `stack` | `LineStack \| undefined` | `undefined` | "none" overlaps the series, "stacked" piles them up, "percent" stacks them to 100%, "stream" makes a streamgraph round a moving centre; any stack fills them. By default stacked when `fill="area"` and there are several, else none |
| `offset` | `offset` | `StreamOffset` | `"wiggle"` | A streamgraph's centre (`stack="stream"`): "wiggle" keeps the layers from swaying; "silhouette" centres them on a straight line |
| `reorder` | `reorder` | `boolean` | `true` | Reorders a streamgraph's layers inside-out (early peaks in the middle); `reorder="false"` keeps the data's order |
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

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-view-change` | – | Yes | The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to an x, or off the chart ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | An x was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
| `tc-brush` | – | No | A range of x was picked by dragging or Shift+arrows and Enter, or cleared ({ range }: ChartBrushChange) |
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
| `dots` | `el.dots = …;` | `<… dots={…} />` | `<tc-line-chart :dots="…">` | `<tc-line-chart [dots]="…">` | `<tc-line-chart {dots}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-line-chart :data="…">` | `<tc-line-chart [data]="…">` | `<tc-line-chart {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-line-chart :highlight="…">` | `<tc-line-chart [highlight]="…">` | `<tc-line-chart {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-line-chart :format="…">` | `<tc-line-chart [format]="…">` | `<tc-line-chart {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-line-chart :labels="…">` | `<tc-line-chart [labels]="…">` | `<tc-line-chart {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-line-chart :periodOptions="…">` | `<tc-line-chart [periodOptions]="…">` | `<tc-line-chart {periodOptions}>` |

*Also attributes: `fill`, `stack`, `offset`, `reorder`, `heading`, `description`, `alt-text`, `unit` and 13 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-view-change` | Yes | `el.addEventListener("tc-view-change", (e) => …)` | `ref.current.addEventListener("tc-view-change", …)` | `@tc-view-change="…"` | `(tc-view-change)="…($event)"` | `el.addEventListener("tc-view-change", …)` |
| `tc-mark-hover` | No | `el.addEventListener("tc-mark-hover", (e) => …)` | `onMarkHover={…}` | `@tc-mark-hover="…"` | `(tc-mark-hover)="…($event)"` | `el.addEventListener("tc-mark-hover", …)` |
| `tc-mark-click` | No | `el.addEventListener("tc-mark-click", (e) => …)` | `onMarkClick={…}` | `@tc-mark-click="…"` | `(tc-mark-click)="…($event)"` | `el.addEventListener("tc-mark-click", …)` |
| `tc-brush` | No | `el.addEventListener("tc-brush", (e) => …)` | `onBrush={…}` | `@tc-brush="…"` | `(tc-brush)="…($event)"` | `el.addEventListener("tc-brush", …)` |
| `tc-export` | Yes | `el.addEventListener("tc-export", (e) => …)` | `onTcExport={…}` | `@tc-export="…"` | `(tc-export)="…($event)"` | `el.addEventListener("tc-export", …)` |
| `tc-period-change` | Yes | `el.addEventListener("tc-period-change", (e) => …)` | `ref.current.addEventListener("tc-period-change", …)` | `@tc-period-change="…"` | `(tc-period-change)="…($event)"` | `el.addEventListener("tc-period-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `view` and `currentPeriod` itself unless a listener calls `preventDefault()` on `tc-view-change` or `tc-period-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-line-chart id="line-chart"></tc-line-chart>

<script type="module">
  import "@adamstavely/trenchcoat/line-chart";

  const el = document.querySelector("#line-chart");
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
import "@adamstavely/trenchcoat/line-chart";
import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

const props = defineProps<{ initial: TcLineChart["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcLineChart["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-line-chart :view="view" @tc-view-change="onViewChange"></tc-line-chart>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { LineChart } from "@adamstavely/trenchcoat/angular/line-chart";
import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

@Component({
  selector: "app-controlled-line-chart",
  imports: [LineChart],
  template: `<tc-line-chart [view]="view()" (tc-view-change)="onViewChange($event)"></tc-line-chart>`,
})
export class ControlledLineChart {
  readonly initial = input.required<TcLineChart["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcLineChart["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/line-chart";
  import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";

  let { initial }: { initial: TcLineChart["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcLineChart;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcLineChart["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-line-chart bind:this={el} {view}></tc-line-chart>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-line-chart")` returns a `TcLineChart` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";`
- **React / Next.js:** Props: `import type { LineChartProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof LineChart>`. The element class, for refs: `import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcLineChart["dots"]` with `import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";`
- **Angular:** The directive types the template: `[dots]` takes `TcLineChart["dots"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcLineChart } from "@adamstavely/trenchcoat/line-chart";`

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
| `onBrush` | `(range: XRange \| null) => void` | A range of x was picked (with `brush`), or cleared (null) |

*Renamed or hidden on the wrapper: `heading`, `view`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the plot – one tab stop |
| Arrow keys | Move to the next or previous point; the tooltip shows it and it's read with its value |
| Home / End | The first or last point |
| Enter / Space | Picks the point (fires `tc-mark-click`) |
| Shift + ← / → | With `brush`, widens a range from the point; Enter settles it (or zooms into it) |
| Escape | Clears a picked range, then a zoom, then lets go of the point; pressed again, it's the page's |

### Screen readers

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
| :is() and :where() | 88 | 78 | 14 | 14 | internal/chart/element, internal/chart/xy, internal/base, internal/chart/annotations, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/chart/element, internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/chart/element | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | internal/chart/element | Scrollbars keep the browser's default width. |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/chart/element, internal/card-head, internal/kit, internal/popover, internal/chart/brush, internal/chart/annotations, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 4.3 KB | 2.1 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.3 KB | – |
| `internal/chart/xy` · Shared Trenchcoat code | 24.3 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/annotations` · Shared Trenchcoat code | 7.6 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/brush` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/chart/series` · Shared Trenchcoat code | 2.5 KB | – |
| `internal/chart/scale` · Shared Trenchcoat code | 2.4 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 2.4 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 1.4 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 1.4 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/stack` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/live` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/chart/reference` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/highlight` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/lazy` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **122.5 KB** | **41.9 KB** |
| With Lit – the first component on a page | 141.8 KB | 48.1 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.9 ms** | the gallery demo's data, 55 DOM nodes – to layout, median of 7 |
| Typical update | **0.5 ms** | one item of data replaced |
| First on the page | 10 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.8 ms | data: first render, 55 nodes; update 0.2 ms |
| 1,000 items | 1.2 ms | data: first render, 55 nodes; update 0.6 ms |

What it renders doesn't grow with data (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **59 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText), `setTimeout` (internal/chart/live – LiveVoice).
- 1 infinite CSS animation.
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
- Pass dates as ISO strings ("2026-03") or epoch ms; they're placed in time, not evenly.
- Name series in a word or two; they're written at the lines' ends.
- Label reference lines with what they mean ("Target 45 min"), not just the number.
- Label annotations in a word or two ("Launch", "Outage") – they're written on small flags and read with the points.
- A live chart needs a `window` once it's been running a while: without one every point stays and they bunch up.
- Stack only series that add up to something meaningful.

## Do and don't

### Do

- Emphasise the one series the reader should follow.
- Use `y-label` for the unit when it's long ("Requests / min").

### Don't

- Draw more than five or six lines in categorical mode.
- Use a streamgraph when people need to read exact values.
- Use it for categories with no order between them.

## Related

- [Bar Chart](bar-chart.md) – Values by category as bars – grouped, stacked or stacked to 100%, upright or lying down – the highest one emphasised, values at the bars' ends, bars that grow in and glide when the data changes, and a table view
- [KPI Chart](kpi-chart.md) – Metric card with a multi-line chart and a tooltip that follows the pointer
- [Sparkline](sparkline.md) – A small trend chart that sits in text or a table cell – line, area, bars or win-loss, sized from the text – with markers, a reference line, a tone for which way it went and, when interactive, a tooltip per point
- [Small Multiples](small-multiples.md) – One chart repeated in a grid, a panel per value of a field – any chart a spec can draw – on a shared scale, with one legend, linked pointing and columns that fit the width.

## Changelog

- **Line Chart** (`tc-line-chart`): lines over time, one emphasised against quiet others or each in its own ink, with end labels, reference lines and the nearest point read across every series.
