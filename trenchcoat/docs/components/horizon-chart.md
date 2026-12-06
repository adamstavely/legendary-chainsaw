<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Horizon Chart

**Charts** · New

Dozens of time series in little height, each folded into banded layers above and below a baseline, with a crosshair reading every row and sorting by latest or peak.

- **Element:** `<tc-horizon-chart>`
- **Size:** 30.3 KB gzip · 89.8 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/horizon-chart";` |
| React / Next.js | `import { HorizonChart } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/horizon-chart";` · tags starting with tc- are custom elements |
| Angular | `import { HorizonChart } from "@adamstavely/trenchcoat/angular/horizon-chart";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/horizon-chart";` |

## Example

The live example is in the gallery at `#/horizon-chart`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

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

### When to use

- Dozens of series over the same time range, where height is short: sensors, instruments, services, sites.
- Finding which series swung, when, and which way – a warm spell, a cold dip, a spike.
- Values that run either side of a baseline: a set point, a target, zero.

### When not to use

- A few series, where exact levels matter – use [Line Chart](line-chart.md).
- Comparing the shape of a few distributions – use [Ridgeline Chart](ridgeline-chart.md).
- One amount per day over months – use [Calendar Heatmap](calendar-heatmap.md).
- A chart per series, each with its own axis – use [Small Multiples](small-multiples.md).
- Retention by start group – use [Cohort Chart](cohort-chart.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table,
2. **Legend** `.ui-hzn__legend` – the shades above the baseline, the shades below, and how much a band holds
3. **Row** `.ui-hzn__row` – one series: its track `.ui-hzn__track`, its name at the left, and its value at the right
4. **Band** `.ui-hzn__band` – one folded layer; `[data-below]` for those below the baseline
5. **Time axis** `.tc-chart__tick` – shared by every row, under the last one
6. **Crosshair** `.ui-hzn__cross` – through every row at the time under the pointer or the keyboard; `.ui-hzn__ring`
7. **Tooltip** `.tc-chart__tip` – the time, and the value of the series in focus
8. **Canvas** `.tc-chart__canvas` – where the bands are painted above `canvas-threshold`
9. **Table** `.tc-chart__grid-table` – a row per time and a column per series: visible in table view, and always there

## Looks

There is one look: a white card with the header as its first row. `bare` drops the card and the header, for a chart
inside another component. The layers above the baseline are `--tc-hzn-above` (by default `--tc-plot-accent`) and the
layers below are `--tc-hzn-below` (by default `--tc-plot-line-rest`). Both are mixed into `--tc-plot-bg`, lightest
nearest the baseline. `--tc-hzn-cross` colours the crosshair. Set any of them on the element; the canvas reads the
same tokens. `still`, or the system's reduced-motion setting, draws everything at once.

## Usage

### HTML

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

### React / Next.js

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

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/horizon-chart";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

defineProps<{ x: TcHorizonChart["x"]; y: TcHorizonChart["y"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-horizon-chart :x="x" :y="y" @tc-view-change="onViewChange"></tc-horizon-chart>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { HorizonChart } from "@adamstavely/trenchcoat/angular/horizon-chart";
import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

@Component({
  selector: "app-horizon-chart-example",
  imports: [HorizonChart],
  template: `<tc-horizon-chart [x]="x()" [y]="y()" (tc-view-change)="onViewChange($event)"></tc-horizon-chart>`,
})
export class HorizonChartExample {
  readonly x = input.required<TcHorizonChart["x"]>();
  readonly y = input.required<TcHorizonChart["y"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/horizon-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

  let { x, y }: { x: TcHorizonChart["x"]; y: TcHorizonChart["y"] } = $props();
  let el: TcHorizonChart;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-horizon-chart bind:this={el} {x} {y}></tc-horizon-chart>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `x` | – | `Accessor<T, unknown> \| undefined` | `undefined` | The time field – epoch ms, an ISO date or time, a Date, or a number; by default "x" |
| `y` | – | `Accessor<T, number> \| undefined` | `undefined` | The value field; by default "y". Rows for the same series and time are added up |
| `series` | – | `Accessor<T, unknown> \| undefined` | `undefined` | The series field – a row of the chart each; by default "series" |
| `bands` | `bands` | `number` | `3` | How many layers a row folds into, 1–6 |
| `baseline` | `baseline` | `number` | `0` | The value the bands fold round: above it rises in the first hue, below it hangs in the second |
| `max` | `max` | `number \| undefined` | `undefined` | The distance from the baseline that fills every band; by default the largest in the data, so every row shares one scale |
| `sort` | `sort` | `HorizonSort` | `"none"` | "none" keeps the data's order; "latest" puts the highest latest value first; "peak" the highest peak |
| `rowHeight` | `row-height` | `number` | `24` | Each row's height in px, when `height` isn't set |
| `canvasThreshold` | `canvas-threshold` | `number` | `12000` | Above this many points (series × times) the layers are painted on a canvas instead of drawn in SVG |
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
| `tc-view-change` | – | Yes | View table or View as chart was picked in the ⋮ menu ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a time, or off the chart ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A time was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
| `tc-export` | – | Yes | Download as CSV or SVG was picked ({ format, content, filename }: ChartExport); cancelable – prevented, nothing downloads |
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
| `--tc-hzn-above` | `var(--tc-plot-accent)` | both |
| `--tc-hzn-below` | `var(--tc-plot-line-rest)` | both |
| `--tc-hzn-cross` | `var(--tc-text-primary)` | both |

#### Design tokens it reads (14)

`--tc-duration-slow`, `--tc-ease-out`, `--tc-font-size-xs`, `--tc-hzn-delay`, `--tc-line-height-tight`, `--tc-plot-accent`, `--tc-plot-grid`, `--tc-plot-line-rest`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-3`, `--tc-text-muted`, `--tc-text-primary`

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
| `x` | `el.x = …;` | `<… x={…} />` | `<tc-horizon-chart :x="…">` | `<tc-horizon-chart [x]="…">` | `<tc-horizon-chart {x}>` |
| `y` | `el.y = …;` | `<… y={…} />` | `<tc-horizon-chart :y="…">` | `<tc-horizon-chart [y]="…">` | `<tc-horizon-chart {y}>` |
| `series` | `el.series = …;` | `<… series={…} />` | `<tc-horizon-chart :series="…">` | `<tc-horizon-chart [series]="…">` | `<tc-horizon-chart {series}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-horizon-chart :data="…">` | `<tc-horizon-chart [data]="…">` | `<tc-horizon-chart {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-horizon-chart :highlight="…">` | `<tc-horizon-chart [highlight]="…">` | `<tc-horizon-chart {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-horizon-chart :format="…">` | `<tc-horizon-chart [format]="…">` | `<tc-horizon-chart {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-horizon-chart :labels="…">` | `<tc-horizon-chart [labels]="…">` | `<tc-horizon-chart {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-horizon-chart :periodOptions="…">` | `<tc-horizon-chart [periodOptions]="…">` | `<tc-horizon-chart {periodOptions}>` |

*Also attributes: `bands`, `baseline`, `max`, `sort`, `row-height`, `canvas-threshold`, `heading`, `description` and 16 more – see the API table.*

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
<tc-horizon-chart id="horizon-chart"></tc-horizon-chart>

<script type="module">
  import "@adamstavely/trenchcoat/horizon-chart";

  const el = document.querySelector("#horizon-chart");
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
import "@adamstavely/trenchcoat/horizon-chart";
import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

const props = defineProps<{ initial: TcHorizonChart["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcHorizonChart["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-horizon-chart :view="view" @tc-view-change="onViewChange"></tc-horizon-chart>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { HorizonChart } from "@adamstavely/trenchcoat/angular/horizon-chart";
import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

@Component({
  selector: "app-controlled-horizon-chart",
  imports: [HorizonChart],
  template: `<tc-horizon-chart [view]="view()" (tc-view-change)="onViewChange($event)"></tc-horizon-chart>`,
})
export class ControlledHorizonChart {
  readonly initial = input.required<TcHorizonChart["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcHorizonChart["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/horizon-chart";
  import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";

  let { initial }: { initial: TcHorizonChart["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcHorizonChart;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcHorizonChart["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-horizon-chart bind:this={el} {view}></tc-horizon-chart>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-horizon-chart")` returns a `TcHorizonChart` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";`
- **React / Next.js:** Props: `import type { HorizonChartProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof HorizonChart>`. The element class, for refs: `import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcHorizonChart["x"]` with `import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";`
- **Angular:** The directive types the template: `[x]` takes `TcHorizonChart["x"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcHorizonChart } from "@adamstavely/trenchcoat/horizon-chart";`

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
| ← / → | The previous or next time, wrapping at the ends; the crosshair moves, and every row's value is shown at the right |
| ↑ / ↓ | The series above or below; it's read with its value at that time |
| Page Up / Page Down | A tenth of the range earlier or later |
| Home / End | The first or last time |
| ⌘/Ctrl+Home / End | The first or last series |
| Enter / Space | Picks the time (fires `tc-mark-click`) |
| Escape | Lets go of the crosshair; pressed again, it's the page's |

### Screen readers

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | itself, internal/chart/element, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/chart/element, internal/chart/period | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period, internal/chart/grid-table | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | – |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/chart/accessor | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | internal/chart/element, internal/chart/png-export | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/chart/element, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/chart/element, internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/chart/element | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | internal/chart/element | Scrollbars keep the browser's default width. |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/card-head, internal/kit, internal/chart/element, internal/popover, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.3 KB | 6.5 KB |
| Lit · the library every element is built on, the parts it uses | 19.1 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.2 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 2.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/series` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/scale` · Shared Trenchcoat code | 1.7 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/grid-table` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/canvas` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/lazy` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/i18n` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **89.8 KB** | **30.5 KB** |
| With Lit – the first component on a page | 109.6 KB | 36.8 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **21 ms** | the gallery demo's data, 4,592 DOM nodes – to layout, median of 7 |
| Typical update | **7.7 ms** | one item of data replaced |
| First on the page | 11 ms | default properties; includes adding its CSS to the document |
| 100 items | 2.2 ms | data: first render, 527 nodes; update 0.6 ms |
| 1,000 items | 6.8 ms | data: first render, 1,568 nodes; update 2.2 ms |

1,000 items of data: 6.8 ms, 1,568 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **60 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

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

## Do and don't

### Do

- Sort by peak or latest value when the question is which series matter now.
- Keep the rows short (`row-height` 16–24) – the point is to fit dozens.

### Don't

- Use it for a handful of series where a line chart fits – the folding takes a moment to read.
- Give rows different scales – every row shares one band size, so a dark band means the same everywhere.

## Related

- [Line Chart](line-chart.md) – Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series
- [Ridgeline Chart](ridgeline-chart.md) – How values spread across many groups as overlapping density ridges, each with a tick at its median – the highest median emphasised, sortable by median, ridges that rise and reshape when the data changes, and a table view
- [Small Multiples](small-multiples.md) – One chart repeated in a grid, a panel per value of a field – any chart a spec can draw – on a shared scale, with one legend, linked pointing and columns that fit the width.
- [Calendar Heatmap](calendar-heatmap.md) – An amount per day on a grid of weeks, each day shaded from light to the full accent, the busiest outlined, a year per row over several years, a scale legend, weeks that fade in, a canvas for long ranges, and a table view
- [Cohort Chart](cohort-chart.md) – A retention grid: cohorts by periods since they started, shaded by the share still active, with a size-weighted average row, ▲/▼ on the strongest and weakest cohorts, and empty future cells.

## Changelog

- **New charts:** - **[Cohort Chart](cohort-chart.md)** (`tc-cohort-chart`): a retention grid – cohorts by periods since they started, shaded by the share still active (`metric="count"` for numbers), a size-weighted average row, ▲/▼ on the strongest and weakest cohorts and empty future cells. - **[Horizon Chart](#)** (`tc-horizon-chart`): many time series as rows of folded bands above and below a baseline, a crosshair reading every row, sorting by latest or peak, and a canvas path for long data. - **[Box Plot](box-plot.md):** `variant="raincloud"` – half a density curve, a thin box and every value as a dot; `max-dots` thins large groups and says so. - Chart specs (`<tc-chart>`): `cohort`, `horizon`, `tilegrid`, `raincloud`, `choropleth`, `symbol-map` and `flow-map`.
