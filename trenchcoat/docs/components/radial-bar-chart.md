<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Radial Bar Chart

**Charts** · New

A few ratios as rings round a centre, each filled towards its target – the largest emphasised, each named with its value where its ring starts, or activity rings with a lap past each target and a tile per ring – rings that sweep round in turn

- **Element:** `<tc-radial-bar-chart>`
- **Size:** 26.7 KB gzip · 82.3 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/radial-bar-chart";` |
| React / Next.js | `import { RadialBarChart } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/radial-bar-chart";` · tags starting with tc- are custom elements |
| Angular | `import { RadialBarChart } from "@adamstavely/trenchcoat/angular/radial-bar-chart";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/radial-bar-chart";` |

## Example

The live example is in the gallery at `#/radial-bar-chart`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A few ratios as rings round a centre: each item's ring is filled as far round its track as its value is towards
`max` (100 by default), so progress towards a target reads at a glance. The largest takes the accent and the rest stay
quiet; `highlight` picks a different one, or several. On an open sweep (`sweep`, 270° by default) each ring is named
with its value in the empty corner where the rings start; `sweep={360}` closes the rings and writes the emphasised
value in the middle.

Values are written as percentages by default. The rings sweep round one after another when the chart scrolls into
view and glide to new values when the data changes. Ported from ztd-charts (MIT).

`variant="rings"` draws activity rings: thick full circles, each in the next categorical ink on a track tinted with
it, filling towards its own `target` (a field; `max` when it's missing). A ring past its target wraps round again in a
darker lap, up to twice round. Each ring starts at the top with a glyph – the label's first letter, or `glyph` – and
under the chart a tile per ring gives its name and its value against its target ("6 / 8"). Pointing at or focusing a
tile isolates its ring, and pointing at a ring marks its tile. Values are plain numbers in this variant unless
`format` says otherwise; `unit` follows the target in the tiles.

### When to use

- Progress of three to eight items towards the same kind of target – milestones met, budget spent, checks passed.
- A compact, eye-catching summary where a bar chart would feel heavy.
- Daily or weekly goals with different targets, where going past a target is worth showing – `variant="rings"`.

### When not to use

- One headline number against a target – use [Gauge](gauge.md).
- Shares of one whole – use [Pie Chart](pie-chart.md).
- Precise comparison between items – use [Bar Chart](bar-chart.md); outer rings look longer than inner ones.

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG)
2. **Track** `.ui-rbr__track` – the full sweep each ring could fill
3. **Ring** `.ui-rbr__bar` – the value, filled round the track; the emphasised one in the accent
4. **Name** `.tc-chart__value` – the item and its value where its ring starts (or the value in the middle)
5. **Tooltip** `.tc-chart__tip` – the item, its value and its share of the target (and the target, for rings)
6. **Lap** `.ui-rbr__lap` – rings: the darker second lap past the target
7. **Glyph** `.ui-rbr__glyph` – rings: the mark where each ring starts
8. **Tile** `.ui-rbr__tile` – rings: one per ring under the chart, its name `.ui-rbr__tile-name` and its value against

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first
row; `bare` drops both, for a chart inside another component. Inks come from the chart tokens through overridable
component tokens on the element: `--tc-plot-accent` and `--tc-plot-rest` for emphasis, and `--tc-rbr-track` (the
grid ink) for the tracks. Names are written in the text inks beside the rings rather than on them, so they stay
legible whatever the inks are. `still` (or the system's reduced-motion setting) draws everything at once.

Activity rings take `--tc-plot-ink-1` onwards; `--tc-rbr-ring-tint` sets how much of a ring's ink tints its track,
and `--tc-rbr-lap-mix` and `--tc-rbr-lap-ink` the darker lap past the target. Tiles are white tiles on the Standard
tray and wells in the Clean card, at least `--tc-rbr-tile-min` wide and wrapping on narrow cards; the active tile is
outlined in its ring's ink.

## Usage

### HTML

```html
<tc-radial-bar-chart heading="Grant milestones" description="Deliverables met, of target"></tc-radial-bar-chart>

<script type="module">
  import "@adamstavely/trenchcoat/radial-bar-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  document.querySelector("tc-radial-bar-chart").data = [
    { label: "Genomics", value: 82 },
    { label: "Imaging", value: 64 },
    { label: "Proteomics", value: 91 },
  ];

  // Activity rings: each goal against its own target
  document.querySelector("#goals").data = [
    { label: "Reviews", value: 6, target: 8 },
    { label: "Interviews", value: 4, target: 3 },
    { label: "Hours logged", value: 5.5, target: 7 },
  ];
  document.querySelector("#goals").target = "target";
</script>
<tc-radial-bar-chart id="goals" heading="Today's goals" variant="rings"></tc-radial-bar-chart>
```

### React / Next.js

```tsx
import { RadialBarChart } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const data = [
  { label: "Genomics", value: 82 },
  { label: "Imaging", value: 64 },
  { label: "Proteomics", value: 91 },
];

const goals = [
  { label: "Reviews", value: 6, target: 8 },
  { label: "Interviews", value: 4, target: 3 },
  { label: "Hours logged", value: 5.5, target: 7 },
];

export function Goals() {
  return <RadialBarChart title="Today's goals" variant="rings" data={goals} target="target" />;
}

export function Milestones() {
  return <RadialBarChart title="Grant milestones" description="Deliverables met, of target" data={data} onMarkClick={(e) => console.log(e.label)} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/radial-bar-chart";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

defineProps<{ label: TcRadialBarChart["label"]; value: TcRadialBarChart["value"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-radial-bar-chart :label="label" :value="value" @tc-view-change="onViewChange"></tc-radial-bar-chart>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { RadialBarChart } from "@adamstavely/trenchcoat/angular/radial-bar-chart";
import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

@Component({
  selector: "app-radial-bar-chart-example",
  imports: [RadialBarChart],
  template: `<tc-radial-bar-chart [label]="label()" [value]="value()" (tc-view-change)="onViewChange($event)"></tc-radial-bar-chart>`,
})
export class RadialBarChartExample {
  readonly label = input.required<TcRadialBarChart["label"]>();
  readonly value = input.required<TcRadialBarChart["value"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/radial-bar-chart";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

  let { label, value }: { label: TcRadialBarChart["label"]; value: TcRadialBarChart["value"] } = $props();
  let el: TcRadialBarChart;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-radial-bar-chart bind:this={el} {label} {value}></tc-radial-bar-chart>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | – | `Accessor<T, string> \| undefined` | `undefined` | The label field; by default "label" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The value field; by default "value" |
| `max` | `max` | `number` | `100` | The value of a full ring – the target; by default 100 |
| `sweep` | `sweep` | `number` | `270` | How far round a ring goes, in degrees (30–360); by default 270 |
| `variant` | `variant` | `RadialBarVariant` | `"bars"` | "bars" (open rings named where they start) or "rings" (activity rings with a tile each) |
| `target` | – | `Accessor<T, number> \| undefined` | `undefined` | Each item's own target – a full ring – for the rings variant; by default `max` |
| `glyph` | – | `Accessor<T, string> \| undefined` | `undefined` | The short mark drawn where each activity ring starts; by default the first letter of its label |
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
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a ring, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A ring was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `--tc-rbr-track` | `var(--tc-plot-grid)` | both |
| `--tc-rbr-ring-tint` | `18%` | both |
| `--tc-rbr-lap-mix` | `70%` | both |
| `--tc-rbr-lap-ink` | `var(--tc-zinc-950)` | both |
| `--tc-rbr-tile-min` | `112px` | both |

#### Design tokens it reads (29)

`--tc-card-radius`, `--tc-card-shadow`, `--tc-control-h-sm`, `--tc-duration-fast`, `--tc-ease-standard`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-size-lg`, `--tc-font-size-xl`, `--tc-font-size-xs`, `--tc-font-weight-strong`, `--tc-plot-bg`, `--tc-plot-focus`, `--tc-plot-grid`, `--tc-radius-full`, `--tc-radius-md`, `--tc-rbr-ink`, `--tc-space-0-5`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-3`, `--tc-space-4`, `--tc-surface-on-tray`, `--tc-surface-sunken`, `--tc-text-muted`, `--tc-text-on-accent`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-zinc-950`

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
| `label` | `el.label = …;` | `<… label={…} />` | `<tc-radial-bar-chart :label="…">` | `<tc-radial-bar-chart [label]="…">` | `<tc-radial-bar-chart {label}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-radial-bar-chart :value="…">` | `<tc-radial-bar-chart [value]="…">` | `<tc-radial-bar-chart {value}>` |
| `target` | `el.target = …;` | `<… target={…} />` | `<tc-radial-bar-chart :target="…">` | `<tc-radial-bar-chart [target]="…">` | `<tc-radial-bar-chart {target}>` |
| `glyph` | `el.glyph = …;` | `<… glyph={…} />` | `<tc-radial-bar-chart :glyph="…">` | `<tc-radial-bar-chart [glyph]="…">` | `<tc-radial-bar-chart {glyph}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-radial-bar-chart :data="…">` | `<tc-radial-bar-chart [data]="…">` | `<tc-radial-bar-chart {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-radial-bar-chart :highlight="…">` | `<tc-radial-bar-chart [highlight]="…">` | `<tc-radial-bar-chart {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-radial-bar-chart :format="…">` | `<tc-radial-bar-chart [format]="…">` | `<tc-radial-bar-chart {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-radial-bar-chart :labels="…">` | `<tc-radial-bar-chart [labels]="…">` | `<tc-radial-bar-chart {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-radial-bar-chart :periodOptions="…">` | `<tc-radial-bar-chart [periodOptions]="…">` | `<tc-radial-bar-chart {periodOptions}>` |

*Also attributes: `max`, `sweep`, `variant`, `heading`, `description`, `alt-text`, `unit`, `locale` and 13 more – see the API table.*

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
<tc-radial-bar-chart id="radial-bar-chart"></tc-radial-bar-chart>

<script type="module">
  import "@adamstavely/trenchcoat/radial-bar-chart";

  const el = document.querySelector("#radial-bar-chart");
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
import "@adamstavely/trenchcoat/radial-bar-chart";
import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

const props = defineProps<{ initial: TcRadialBarChart["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcRadialBarChart["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-radial-bar-chart :view="view" @tc-view-change="onViewChange"></tc-radial-bar-chart>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { RadialBarChart } from "@adamstavely/trenchcoat/angular/radial-bar-chart";
import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

@Component({
  selector: "app-controlled-radial-bar-chart",
  imports: [RadialBarChart],
  template: `<tc-radial-bar-chart [view]="view()" (tc-view-change)="onViewChange($event)"></tc-radial-bar-chart>`,
})
export class ControlledRadialBarChart {
  readonly initial = input.required<TcRadialBarChart["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcRadialBarChart["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/radial-bar-chart";
  import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";

  let { initial }: { initial: TcRadialBarChart["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcRadialBarChart;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcRadialBarChart["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-radial-bar-chart bind:this={el} {view}></tc-radial-bar-chart>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-radial-bar-chart")` returns a `TcRadialBarChart` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";`
- **React / Next.js:** Props: `import type { RadialBarChartProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof RadialBarChart>`. The element class, for refs: `import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcRadialBarChart["label"]` with `import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";`
- **Angular:** The directive types the template: `[label]` takes `TcRadialBarChart["label"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcRadialBarChart } from "@adamstavely/trenchcoat/radial-bar-chart";`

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
| Arrow keys | Move to the next or previous ring; the tooltip shows it and it's read with its value |
| Home / End | The first or last ring |
| Enter / Space | Picks the ring (fires `tc-mark-click`) |
| Escape | Lets go of the ring; pressed again, it's the page's |

With `variant="rings"`, the tiles are a second tab stop:

| Key | Does |
| --- | --- |
| Tab | Reaches the last focused tile, which isolates its ring |
| Arrow keys / Home / End | Move between the tiles, each ring announced as you go |
| Enter / Space | Picks the ring (fires `tc-mark-click`) |
| Escape | Lets go of the ring |

### Screen readers

- The plot is a group named by the heading, with the chart described in words (each item and its value).
- A table of every value is always there for screen readers; View table in the ⋮ menu shows it to everyone.
- Moving with the arrows announces the ring with its value and position ("Imaging: 64%, 2 of 5").
- Rings: the description and each announcement give the value against the target ("Reviews 6 of 8"); the tiles are a
  list named "Rings" of buttons, each named by its label and its value against its target.
- The drawing itself is hidden; nothing is said by colour alone.
- `altText` (`alt-text`) – your own sentence for the point the chart makes ("Genomics processed nearly twice as many
  samples as Imaging"). It's read with the chart, before the summary made from the data, and goes into the SVG file's
  description. Write it when the chart has a takeaway; the numbers are already read.
- The ⋮ Chart options button is a menu button: Enter, Space or ↓ opens it on its first item, ↑ on its last; the arrows
  move through View table, Download as CSV and Download as SVG; Escape closes it and focus goes back to the button.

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
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/kit, internal/chart/element, internal/chart/period | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | – |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/chart/accessor | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | internal/chart/element, internal/chart/png-export | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/base, internal/chart/element, tokens.css | Every rule is keyed on :where() so the page can override it. |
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
| **This component alone** | 13.3 KB | 5.3 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.2 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/highlight` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **82.3 KB** | **26.8 KB** |
| With Lit – the first component on a page | 101.9 KB | 33.0 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.6 ms** | the gallery demo's data, 41 DOM nodes – to layout, median of 7 |
| Typical update | **0.2 ms** | one item of data replaced |
| First on the page | 11 ms | default properties; includes adding its CSS to the document |
| 100 items | 2.2 ms | data: first render, 208 nodes; update 0.4 ms |
| 1,000 items | 4.2 ms | data: first render, 208 nodes; update 1.4 ms |

1,000 items of data: 4.2 ms, 208 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **60 frames/s** on screen, **2 frames/s** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Keep labels short – they share the corner left of the rings' start.
- Use the same kind of target for every ring; set `max` when it isn't 100.
- Set `format` (or `unit`) when the values aren't percentages.
- For rings, give each item its own `target` and a unit that reads after it (" h", " calls").

## Do and don't

### Do

- Order the items so the one that matters most is on the outside.
- Keep to about eight rings; beyond that they get too thin to name.

### Don't

- Compare rings by length – the outer ones are longer for the same value.
- Use it for values that can exceed the target by a lot; a ring stops at full (activity rings at twice round).

## Related

- [Gauge](gauge.md) – One value against its range as a 270° dial, a half dial or a bar – the value in big type with the band it's in, bands and ticks round it, a target line and the change since last time; optionally a slider you drag or move with the keys
- [Pie Chart](pie-chart.md) – A few shares of a whole as slices, each in its own ink or one emphasised, the shares written beside them and the pointed-at slice lifting out
- [Bar Chart](bar-chart.md) – Values by category as bars – grouped, stacked or stacked to 100%, upright or lying down – the highest one emphasised, values at the bars' ends, bars that grow in and glide when the data changes, and a table view
- [Line Chart](line-chart.md) – Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series

## Changelog

- **Radial Bar Chart** (`tc-radial-bar-chart`): a few ratios as rings towards their targets.
