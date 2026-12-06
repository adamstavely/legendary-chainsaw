<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Cohort Chart

**Charts** · New

A retention grid: cohorts by periods since they started, shaded by the share still active, with a size-weighted average row, ▲/▼ on the strongest and weakest cohorts, and empty future cells.

- **Element:** `<tc-cohort-chart>`
- **Size:** 28.4 KB gzip · 85.7 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/cohort-chart";` |
| React / Next.js | `import { CohortChart } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/cohort-chart";` · tags starting with tc- are custom elements |
| Angular | `import { CohortChart } from "@adamstavely/trenchcoat/angular/cohort-chart";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/cohort-chart";` |

## Example

The live example is in the gallery at `#/cohort-chart`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A retention grid. Each row is a cohort: the people who started in one period, such as a recruitment month, with its
size beside its name. Each column is a period since they started (0, 1, 2 …). Each cell is shaded by the share of the
cohort still active, and the share is written in the cell when it fits. A size-weighted average row sits on top: for
each period it adds up the active people and the sizes of the cohorts that reached it.

Later cohorts have fewer periods behind them, so the grid is a triangle. A cell a cohort hasn't reached yet is left
empty, not drawn as zero. The cohorts that ran furthest above and below the average are marked ▲ and ▼ beside their
names. The measure is the mean distance from the average row, in points, over the periods after the first.
`metric="count"` shades and writes the number still active instead of the share.

Rows fade in from the top when the chart scrolls into view. The ⋮ menu has View table, Download as CSV and Download
as SVG; the table and the CSV are the same grid, cohorts by period.

### When to use

- Retention or survival by start group: study participants by recruitment month, members by sign-up week, devices by
  install batch.
- Comparing how quickly groups drop away, and spotting a cohort that held on better or worse than the rest.
- A dozen or two cohorts and periods, where both the shape of the decline and the exact shares matter.

### When not to use

- One group's drop-off between named stages – use [Funnel Chart](funnel-chart.md).
- Two categories against each other, such as weekday by hour – use [Heatmap](heatmap.md).
- An amount per day over months – use [Calendar Heatmap](calendar-heatmap.md).
- How a few retention curves compare in shape, when exact shares matter less – use [Line Chart](line-chart.md) with a
  series per cohort.
- Dozens of series over a long time axis – use [Horizon Chart](horizon-chart.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, the legend and the ⋮ Chart options menu (View table,
2. **Legend** `.ui-coh__legend` – the bottom of the scale, the ramp of shades, the top, and what ▲ and ▼ mean
3. **Labels** `.tc-chart__tick` – "Cohort" and "Size" over the names and sizes, and the period numbers along the top
4. **Average row** `.ui-coh__row[data-avg]` – the size-weighted average for each period, set apart by a rule
5. **Cell** `.ui-coh__cell` – shaded by the share still active, with its value `.ui-coh__value` when it fits
6. **Mark** `.ui-coh__mark` – ▲ beside the strongest cohort's name, ▼ beside the weakest
7. **Ring** `.ui-coh__ring` – round the cell under the pointer or the keyboard
8. **Tooltip** `.tc-chart__tip` – the cohort and period, the share with its count and size, and the distance from the
9. **Table** `.tc-chart__grid-table` – the grid as a table, cohorts by period: visible in table view, and always there

## Looks

There is one look: a white card with the header as its first row. `bare` drops the card and the header, for a chart
inside another component. The shades are `--tc-coh-ink` (by default `--tc-plot-accent`) mixed into `--tc-plot-bg`:
light for a small share and the full ink at 100%. Values on dark cells are written in `--tc-text-on-accent`.
`--tc-coh-best` and `--tc-coh-worst` colour the ▲ and ▼ marks. Set any of them on the element. `still`, or the
system's reduced-motion setting, draws everything at once.

## Usage

### HTML

```html
<tc-cohort-chart heading="Participant retention" description="By recruitment month" unit=" participants"></tc-cohort-chart>

<script type="module">
  import "@adamstavely/trenchcoat/cohort-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-cohort-chart").data = [
    { cohort: "2026-01", period: 0, value: 500, size: 500 },
    { cohort: "2026-01", period: 1, value: 310, size: 500 },
    { cohort: "2026-02", period: 0, value: 420, size: 420 },
  ];
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { CohortChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { cohort: "2026-01", period: 0, value: 500, size: 500 },
  { cohort: "2026-01", period: 1, value: 310, size: 500 },
  { cohort: "2026-02", period: 0, value: 420, size: 420 },
];

export function Retention() {
  const [counts, setCounts] = useState(false);
  return (
    <>
      <CohortChart title="Participant retention" description="By recruitment month" data={data} metric={counts ? "count" : "share"} unit=" participants" />
      <button type="button" onClick={() => setCounts(!counts)}>{counts ? "Show shares" : "Show counts"}</button>
    </>
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/cohort-chart";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

defineProps<{ cohort: TcCohortChart["cohort"]; age: TcCohortChart["age"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-cohort-chart :cohort="cohort" :age="age" @tc-view-change="onViewChange"></tc-cohort-chart>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { CohortChart } from "@adamstavely/trenchcoat/angular/cohort-chart";
import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

@Component({
  selector: "app-cohort-chart-example",
  imports: [CohortChart],
  template: `<tc-cohort-chart [cohort]="cohort()" [age]="age()" (tc-view-change)="onViewChange($event)"></tc-cohort-chart>`,
})
export class CohortChartExample {
  readonly cohort = input.required<TcCohortChart["cohort"]>();
  readonly age = input.required<TcCohortChart["age"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/cohort-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

  let { cohort, age }: { cohort: TcCohortChart["cohort"]; age: TcCohortChart["age"] } = $props();
  let el: TcCohortChart;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-cohort-chart bind:this={el} {cohort} {age}></tc-cohort-chart>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `cohort` | – | `Accessor<T, unknown> \| undefined` | `undefined` | The cohort field – a period such as "2026-03" (written "Mar 2026"), a date or any name; by default "cohort". Cohorts keep the data's order |
| `age` | – | `Accessor<T, unknown> \| undefined` | `undefined` | The field with the cohort's age – the periods since its start, 0, 1, 2 …; by default "period" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The field with the number still active in that period; by default "value". Rows for the same cohort and period are added up |
| `size` | – | `Accessor<T, number> \| undefined` | `undefined` | The field with the cohort's size; by default "size". Without one, a cohort's size is its number in its first period |
| `metric` | `metric` | `CohortMetric` | `"share"` | "share" shades and writes the share of the cohort still active; "count" the number still active |
| `periodLabel` | `period-label` | `string` | `"month"` | What a period is called, in the tooltip and the table: "month 3", "week 3" |
| `extremes` | `extremes` | `boolean` | `true` | Marks the strongest cohort ▲ and the weakest ▼ against the average; `extremes="false"` leaves them unmarked |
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
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a cell, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A cell was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `--tc-coh-ink` | `var(--tc-plot-accent)` | both |
| `--tc-coh-best` | `var(--tc-text-primary)` | both |
| `--tc-coh-worst` | `var(--tc-text-secondary)` | both |

#### Design tokens it reads (17)

`--tc-coh-delay`, `--tc-duration-slow`, `--tc-ease-out`, `--tc-ease-standard`, `--tc-font-size-2xs`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-font-weight-strong`, `--tc-line-height-tight`, `--tc-plot-accent`, `--tc-space-0-5`, `--tc-space-1-5`, `--tc-space-2`, `--tc-text-muted`, `--tc-text-on-accent`, `--tc-text-primary`, `--tc-text-secondary`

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
| `cohort` | `el.cohort = …;` | `<… cohort={…} />` | `<tc-cohort-chart :cohort="…">` | `<tc-cohort-chart [cohort]="…">` | `<tc-cohort-chart {cohort}>` |
| `age` | `el.age = …;` | `<… age={…} />` | `<tc-cohort-chart :age="…">` | `<tc-cohort-chart [age]="…">` | `<tc-cohort-chart {age}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-cohort-chart :value="…">` | `<tc-cohort-chart [value]="…">` | `<tc-cohort-chart {value}>` |
| `size` | `el.size = …;` | `<… size={…} />` | `<tc-cohort-chart :size="…">` | `<tc-cohort-chart [size]="…">` | `<tc-cohort-chart {size}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-cohort-chart :data="…">` | `<tc-cohort-chart [data]="…">` | `<tc-cohort-chart {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-cohort-chart :highlight="…">` | `<tc-cohort-chart [highlight]="…">` | `<tc-cohort-chart {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-cohort-chart :format="…">` | `<tc-cohort-chart [format]="…">` | `<tc-cohort-chart {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-cohort-chart :labels="…">` | `<tc-cohort-chart [labels]="…">` | `<tc-cohort-chart {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-cohort-chart :periodOptions="…">` | `<tc-cohort-chart [periodOptions]="…">` | `<tc-cohort-chart {periodOptions}>` |

*Also attributes: `metric`, `period-label`, `extremes`, `heading`, `description`, `alt-text`, `unit`, `locale` and 13 more – see the API table.*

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
<tc-cohort-chart id="cohort-chart"></tc-cohort-chart>

<script type="module">
  import "@adamstavely/trenchcoat/cohort-chart";

  const el = document.querySelector("#cohort-chart");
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
import "@adamstavely/trenchcoat/cohort-chart";
import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

const props = defineProps<{ initial: TcCohortChart["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcCohortChart["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-cohort-chart :view="view" @tc-view-change="onViewChange"></tc-cohort-chart>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { CohortChart } from "@adamstavely/trenchcoat/angular/cohort-chart";
import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

@Component({
  selector: "app-controlled-cohort-chart",
  imports: [CohortChart],
  template: `<tc-cohort-chart [view]="view()" (tc-view-change)="onViewChange($event)"></tc-cohort-chart>`,
})
export class ControlledCohortChart {
  readonly initial = input.required<TcCohortChart["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcCohortChart["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/cohort-chart";
  import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";

  let { initial }: { initial: TcCohortChart["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcCohortChart;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcCohortChart["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-cohort-chart bind:this={el} {view}></tc-cohort-chart>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-cohort-chart")` returns a `TcCohortChart` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";`
- **React / Next.js:** Props: `import type { CohortChartProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof CohortChart>`. The element class, for refs: `import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcCohortChart["cohort"]` with `import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";`
- **Angular:** The directive types the template: `[cohort]` takes `TcCohortChart["cohort"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcCohortChart } from "@adamstavely/trenchcoat/cohort-chart";`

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
| ← / → | The previous or next period in the cohort; the tooltip shows it, and it's read in full |
| ↑ / ↓ | The same period in the row above or below, or the nearest period that cohort has reached |
| Home / End | The cohort's first or last period |
| ⌘/Ctrl+Home / End | The first or last cell |
| Enter / Space | Picks the cell (fires `tc-mark-click`) |
| Escape | Lets go of the cell; pressed again, it's the page's |

### Screen readers

- The plot is a group named by the heading. Its description gives the cohorts and periods, the average share at the
  latest period, and the strongest and weakest cohorts.
- A table of the grid is always there for screen readers: a row per cohort (the average first) and a column per
  period, with each cohort's size. Cells a cohort hasn't reached read as a dash. The ⋮ menu (View table) shows it to
  everyone.
- Moving with the arrows reads the cell in full: "Cohort Mar 2026 · month 3 · 42% (210 of 500)", followed by
  "strongest cohort" or "weakest cohort" on a marked row.
- The legend is an image named by its range and the meaning of the marks. The drawing itself is hidden.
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
| Container size queries | 105 | 110 | 16 | 16 | itself, internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/chart/element, internal/chart/period | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period, internal/chart/grid-table | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | itself, internal/chart/element, internal/chart/period | – |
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
| **This component alone** | 15.8 KB | 6.8 KB |
| Lit · the library every element is built on, the parts it uses | 19.1 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.2 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 2.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/grid-table` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/i18n` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **85.7 KB** | **28.5 KB** |
| With Lit – the first component on a page | 105.5 KB | 34.8 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **2.0 ms** | the gallery demo's data, 435 DOM nodes – to layout, median of 7 |
| Typical update | **1.7 ms** | one item of data replaced |
| First on the page | 9.0 ms | default properties; includes adding its CSS to the document |
| 100 items | 2.0 ms | data: first render, 435 nodes; update 0.5 ms |
| 1,000 items | 2.2 ms | data: first render, 435 nodes; update 0.6 ms |

What it renders doesn't grow with data (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **59 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Give a row per cohort and period: `{ cohort: "2026-03", period: 3, value: 210, size: 500 }`. A cohort written
  "2026-03" shows as "Mar 2026"; an ISO day as a date; anything else as it is. Cohorts keep the data's order.
- `value` is the number still active. Rows for the same cohort and period are added up.
- Without a `size` field, a cohort's size is its number in its first period.
- Leave out periods a cohort hasn't reached. Don't send them as zero, or they'll be drawn as a total loss.
- Rename the fields with `cohort`, `age` (the period), `value` and `size`. Name the period with `period-label`
  ("week", "quarter"); it's used in the tooltip and the table.
- Give `unit` (" participants") for counts.

## Do and don't

### Do

- Keep the cohorts and periods to what fits: about 24 by 24 before the values stop fitting in the cells.
- Write `alt-text` when a cohort tells the story ("March, recruited with the reminder app, held on best").

### Don't

- Mix cohorts of very different sizes without saying so. The average weights by size, but a tiny cohort's shares
  jump about.
- Use `metric="count"` to compare cohorts of different sizes – the share is what compares.

## Related

- [Heatmap](heatmap.md) – A matrix of rows by columns shaded by value – sequential or diverging, binned or continuous – with a legend, the highest and lowest cells, a tooltip per cell, an optional crosshair, selection and a table view
- [Calendar Heatmap](calendar-heatmap.md) – An amount per day on a grid of weeks, each day shaded from light to the full accent, the busiest outlined, a year per row over several years, a scale legend, weeks that fade in, a canvas for long ranges, and a table view
- [Funnel Chart](funnel-chart.md) – How many are left at each step of a process as centred bars narrowing down the page, joined by curved necks, each step's rate against the one before or the first, the biggest drop emphasised, and a table view
- [Line Chart](line-chart.md) – Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series
- [Horizon Chart](horizon-chart.md) – Dozens of time series in little height, each folded into banded layers above and below a baseline, with a crosshair reading every row and sorting by latest or peak.

## Changelog

- **New charts:** - **[Cohort Chart](#)** (`tc-cohort-chart`): a retention grid – cohorts by periods since they started, shaded by the share still active (`metric="count"` for numbers), a size-weighted average row, ▲/▼ on the strongest and weakest cohorts and empty future cells. - **[Horizon Chart](horizon-chart.md)** (`tc-horizon-chart`): many time series as rows of folded bands above and below a baseline, a crosshair reading every row, sorting by latest or peak, and a canvas path for long data. - **[Box Plot](box-plot.md):** `variant="raincloud"` – half a density curve, a thin box and every value as a dot; `max-dots` thins large groups and says so. - Chart specs (`<tc-chart>`): `cohort`, `horizon`, `tilegrid`, `raincloud`, `choropleth`, `symbol-map` and `flow-map`.
