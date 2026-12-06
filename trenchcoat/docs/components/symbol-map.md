<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Symbol Map

**Charts** · New

Symbols sized by value at places, shaped and coloured by category, with a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place.

- **Element:** `<tc-symbol-map>`
- **Size:** 30.0 KB gzip · 91.3 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/symbol-map";` |
| React / Next.js | `import { SymbolMap } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/symbol-map";` · tags starting with tc- are custom elements |
| Angular | `import { SymbolMap } from "@adamstavely/trenchcoat/angular/symbol-map";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/symbol-map";` |

## Example

The live example is in the gallery at `#/symbol-map`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The map layer view: one symbol per row at its place, sized by value – towns by population, sites by incidents,
stores by sales. A row gives `lat` and `lon`, or names a `region` whose centre it sits at. Symbols are sized on a
square-root scale, so a symbol's area – not its width – reads as the amount, and a size legend under the map gives
three sizes and their values.

Give rows a `category` and each kind takes its own shape as well as its own colour – circle, square, diamond,
triangle, cross, star – named in the header's legend. Pass `regions` (GeoJSON) to draw a basemap under the symbols.

Symbols that overlap gather into a bubble with their count; its tooltip names them, and a click zooms in until they
part. Zoom with the +, − and reset buttons in the corner, the + and − keys, or Ctrl or ⌘ with the wheel (the wheel
alone still scrolls the page); drag or Shift with the arrows to pan. Selecting a symbol opens a card with its value,
category and coordinates, and fires `tc-point-select`; `selected` is controllable.

### When to use

- Amounts at places, where where they are matters: people per town, outages per site, sales per store.
- Places of a few kinds on one map, told apart by shape.

### When not to use

- A rate across regions that cover the whole map – use [Choropleth Map](choropleth-map.md).
- Movement between places – use [Flow Map](flow-map.md).
- Three measures with no geography – use [Bubble Chart](bubble-chart.md).
- One place and its coordinates – use [Geo Location](geo-location.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, the category legend, and the ⋮ Chart options menu
2. **Basemap** `.ui-smap__land` – the regions, on a quiet sea `.ui-smap__sea`
3. **Symbol** `.ui-smap__symbol` – one per row, its area by value, its shape and colour by category
4. **Bubble** `.ui-smap__cluster` – overlapping symbols gathered, with their count
5. **Size legend** `.ui-smap__sizes` – three sizes and their values
6. **Zoom** `.ui-smap__zoom-btn` – Zoom in, Zoom out and Show the whole map
7. **Card** `.ui-smap__card` – the selected symbol's name, value, category and location, with a close button
8. **Tooltip** `.tc-chart__tip` – the symbol's value and location, or the bubble's places

## Looks

One look: a white card with the header as its first row; `bare` drops the card. With no category every symbol is a
circle in `--tc-plot-accent`; categories take `--tc-plot-ink-1` to `-6` and a shape each. `max-radius` and
`min-radius` set the largest and smallest symbol; `cluster=false` draws every symbol; `max-zoom` limits how far in the
map goes (bubbles always part at the deepest zoom).

## Usage

### HTML

```html
<tc-symbol-map heading="Towns" unit="k"></tc-symbol-map>

<script type="module">
  import "@adamstavely/trenchcoat/symbol-map";
  import "@adamstavely/trenchcoat/tokens.css";
  const map = document.querySelector("tc-symbol-map");
  map.data = [
    { name: "Port Saltmere", lat: 45.05, lon: -37.35, value: 182, category: "Port" },
    { name: "Harrow", lat: 45.1, lon: -38.95, value: 41, category: "Market town" },
    { name: "Ivelford", lat: 45.08, lon: -39.65, value: 18, category: "Village" },
  ];
  map.addEventListener("tc-point-select", (e) => console.log(e.detail.selected));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { SymbolMap } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const towns = [
  { name: "Port Saltmere", lat: 45.05, lon: -37.35, value: 182, category: "Port" },
  { name: "Harrow", lat: 45.1, lon: -38.95, value: 41, category: "Market town" },
  { name: "Ivelford", lat: 45.08, lon: -39.65, value: 18, category: "Village" },
];

export function Towns() {
  const [selected, setSelected] = useState<string | null>("Harrow");
  return <SymbolMap title="Towns" unit="k" data={towns} selected={selected} onPointSelect={setSelected} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/symbol-map";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

defineProps<{ regions: TcSymbolMap["regions"]; name: TcSymbolMap["name"] }>();
const onPointSelect = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-symbol-map :regions="regions" :name="name" @tc-point-select="onPointSelect"></tc-symbol-map>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { SymbolMap } from "@adamstavely/trenchcoat/angular/symbol-map";
import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

@Component({
  selector: "app-symbol-map-example",
  imports: [SymbolMap],
  template: `<tc-symbol-map [regions]="regions()" [name]="name()" (tc-point-select)="onPointSelect($event)"></tc-symbol-map>`,
})
export class SymbolMapExample {
  readonly regions = input.required<TcSymbolMap["regions"]>();
  readonly name = input.required<TcSymbolMap["name"]>();
  onPointSelect(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/symbol-map";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

  let { regions, name }: { regions: TcSymbolMap["regions"]; name: TcSymbolMap["name"] } = $props();
  let el: TcSymbolMap;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-point-select", on);
    return () => el.removeEventListener("tc-point-select", on);
  });
</script>

<tc-symbol-map bind:this={el} {regions} {name}></tc-symbol-map>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `regions` | – | `GeoInput \| null` | `null` | A basemap under the symbols: a GeoJSON FeatureCollection or a list of Features |
| `name` | – | `Accessor<T, string> \| undefined` | `undefined` | The symbol's name field – also its key for `selected`; by default "name" |
| `lat` | – | `Accessor<T, number> \| undefined` | `undefined` | The latitude field; by default "lat" |
| `lon` | – | `Accessor<T, number> \| undefined` | `undefined` | The longitude field; by default "lon" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The value field, which sizes the symbol; by default "value" |
| `category` | – | `Accessor<T, string> \| undefined` | `undefined` | The category field, which picks shape and colour; by default "category" (none: every symbol a circle) |
| `region` | – | `Accessor<T, string> \| undefined` | `undefined` | The field naming a region whose centre places a row without lat and lon; by default "region" |
| `idField` | `id-field` | `string` | `"id"` | The feature property holding a region's id; without it, the feature's own `id` |
| `nameField` | `name-field` | `string` | `"name"` | The feature property holding a region's name |
| `projection` | `projection` | `ProjectionName` | `"mercator"` | How longitude and latitude become the plane: "mercator" or "equirectangular" |
| `maxRadius` | `max-radius` | `number` | `20` | The largest symbol's radius, in px |
| `minRadius` | `min-radius` | `number` | `3` | The smallest symbol's radius, in px, so small values stay visible |
| `cluster` | `cluster` | `boolean` | `true` | Gathers overlapping symbols into a count bubble until zoomed in; false draws every symbol |
| `maxZoom` | `max-zoom` | `number` | `8` | How far in the map zooms, as a multiple of the whole map |
| `selected` | `selected` | `string \| null` | `null` | The selected symbol's key (its name). Changed by a click, Enter or Space unless a tc-point-select listener calls preventDefault() |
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
| `tc-point-select` | – | Yes | A symbol was selected or its card closed ({ selected, point }: SymbolMapPointSelect); cancelable – prevented, `selected` stays as it was |
| `tc-view-change` | – | Yes | The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a symbol, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A symbol was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `regions` | `el.regions = …;` | `<… regions={…} />` | `<tc-symbol-map :regions="…">` | `<tc-symbol-map [regions]="…">` | `<tc-symbol-map {regions}>` |
| `name` | `el.name = …;` | `<… name={…} />` | `<tc-symbol-map :name="…">` | `<tc-symbol-map [name]="…">` | `<tc-symbol-map {name}>` |
| `lat` | `el.lat = …;` | `<… lat={…} />` | `<tc-symbol-map :lat="…">` | `<tc-symbol-map [lat]="…">` | `<tc-symbol-map {lat}>` |
| `lon` | `el.lon = …;` | `<… lon={…} />` | `<tc-symbol-map :lon="…">` | `<tc-symbol-map [lon]="…">` | `<tc-symbol-map {lon}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-symbol-map :value="…">` | `<tc-symbol-map [value]="…">` | `<tc-symbol-map {value}>` |
| `category` | `el.category = …;` | `<… category={…} />` | `<tc-symbol-map :category="…">` | `<tc-symbol-map [category]="…">` | `<tc-symbol-map {category}>` |
| `region` | `el.region = …;` | `<… region={…} />` | `<tc-symbol-map :region="…">` | `<tc-symbol-map [region]="…">` | `<tc-symbol-map {region}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-symbol-map :data="…">` | `<tc-symbol-map [data]="…">` | `<tc-symbol-map {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-symbol-map :highlight="…">` | `<tc-symbol-map [highlight]="…">` | `<tc-symbol-map {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-symbol-map :format="…">` | `<tc-symbol-map [format]="…">` | `<tc-symbol-map {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-symbol-map :labels="…">` | `<tc-symbol-map [labels]="…">` | `<tc-symbol-map {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-symbol-map :periodOptions="…">` | `<tc-symbol-map [periodOptions]="…">` | `<tc-symbol-map {periodOptions}>` |

*Also attributes: `id-field`, `name-field`, `projection`, `max-radius`, `min-radius`, `cluster`, `max-zoom`, `selected` and 18 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-point-select` | Yes | `el.addEventListener("tc-point-select", (e) => …)` | `ref.current.addEventListener("tc-point-select", …)` | `@tc-point-select="…"` | `(tc-point-select)="…($event)"` | `el.addEventListener("tc-point-select", …)` |
| `tc-view-change` | Yes | `el.addEventListener("tc-view-change", (e) => …)` | `ref.current.addEventListener("tc-view-change", …)` | `@tc-view-change="…"` | `(tc-view-change)="…($event)"` | `el.addEventListener("tc-view-change", …)` |
| `tc-mark-hover` | No | `el.addEventListener("tc-mark-hover", (e) => …)` | `onMarkHover={…}` | `@tc-mark-hover="…"` | `(tc-mark-hover)="…($event)"` | `el.addEventListener("tc-mark-hover", …)` |
| `tc-mark-click` | No | `el.addEventListener("tc-mark-click", (e) => …)` | `onMarkClick={…}` | `@tc-mark-click="…"` | `(tc-mark-click)="…($event)"` | `el.addEventListener("tc-mark-click", …)` |
| `tc-export` | Yes | `el.addEventListener("tc-export", (e) => …)` | `onTcExport={…}` | `@tc-export="…"` | `(tc-export)="…($event)"` | `el.addEventListener("tc-export", …)` |
| `tc-period-change` | Yes | `el.addEventListener("tc-period-change", (e) => …)` | `ref.current.addEventListener("tc-period-change", …)` | `@tc-period-change="…"` | `(tc-period-change)="…($event)"` | `el.addEventListener("tc-period-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `selected`, `view` and `currentPeriod` itself unless a listener calls `preventDefault()` on `tc-point-select`, `tc-view-change` or `tc-period-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-symbol-map id="symbol-map"></tc-symbol-map>

<script type="module">
  import "@adamstavely/trenchcoat/symbol-map";

  const el = document.querySelector("#symbol-map");
  el.addEventListener("tc-point-select", (e) => {
    e.preventDefault(); // the element keeps its selected…
    if (allowed(e.detail.selected)) el.selected = e.detail.selected; // …until the app sets it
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
import "@adamstavely/trenchcoat/symbol-map";
import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

const props = defineProps<{ initial: TcSymbolMap["selected"] }>();
const selected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onPointSelect = (e: CustomEvent<{ selected: TcSymbolMap["selected"] }>) => {
  e.preventDefault();
  selected.value = e.detail.selected;
};
</script>

<template>
  <tc-symbol-map :selected="selected" @tc-point-select="onPointSelect"></tc-symbol-map>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { SymbolMap } from "@adamstavely/trenchcoat/angular/symbol-map";
import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

@Component({
  selector: "app-controlled-symbol-map",
  imports: [SymbolMap],
  template: `<tc-symbol-map [selected]="selected()" (tc-point-select)="onPointSelect($event)"></tc-symbol-map>`,
})
export class ControlledSymbolMap {
  readonly initial = input.required<TcSymbolMap["selected"]>();
  readonly selected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onPointSelect(e: CustomEvent<{ selected: TcSymbolMap["selected"] }>) {
    e.preventDefault();
    this.selected.set(e.detail.selected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/symbol-map";
  import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";

  let { initial }: { initial: TcSymbolMap["selected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let selected = $derived(initial);
  let el: TcSymbolMap;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      selected = (e as CustomEvent<{ selected: TcSymbolMap["selected"] }>).detail.selected;
    };
    el.addEventListener("tc-point-select", on);
    return () => el.removeEventListener("tc-point-select", on);
  });
</script>

<tc-symbol-map bind:this={el} {selected}></tc-symbol-map>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-symbol-map")` returns a `TcSymbolMap` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";`
- **React / Next.js:** Props: `import type { SymbolMapProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof SymbolMap>`. The element class, for refs: `import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcSymbolMap["regions"]` with `import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";`
- **Angular:** The directive types the template: `[regions]` takes `TcSymbolMap["regions"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcSymbolMap } from "@adamstavely/trenchcoat/symbol-map";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the map's name |
| `selected` | `string \| null` | The selected symbol's key (its name) – controlled when given (null for none) |
| `defaultSelected` | `string \| null` | The symbol selected on mount when `selected` isn't controlled |
| `onPointSelect` | `(selected: string \| null, detail: SymbolMapPointSelect) => void` | A symbol was selected or its card closed: its key (null when cleared), with its row |
| `view` | `ChartView` | The map or the table – controlled when given |
| `defaultView` | `ChartView` | The view on mount when `view` isn't controlled |
| `onViewChange` | `(view: ChartView) => void` | View table or View as chart was picked in the ⋮ menu |
| `onMarkHover` | `(event: ChartEvent \| null) => void` | The pointer or keyboard moved to a symbol (null: off them) |
| `onMarkClick` | `(event: ChartEvent) => void` | A symbol was clicked, or picked with Enter or Space |

*Renamed or hidden on the wrapper: `heading`, `view`, `selected`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map, then the zoom buttons and the card's close button |
| Arrow keys | Move through the symbols; a symbol off the edge of a zoomed map is brought into view |
| Home / End | The first or last symbol |
| Enter / Space | Selects the symbol and opens its card, or closes it; on a bubble, zooms in on it |
| + / − | Zoom in or out, about the active symbol |
| 0 | Shows the whole map |
| Shift + arrows | Pan |
| Escape | Lets go; pressed again, it's the page's |

### Screen readers

- The map is a group named by the heading, described in words: how many places and categories, and the three largest.
- A table of every symbol with its category and value is always there; View table in the ⋮ menu shows it to everyone.
  Download as CSV adds latitude and longitude.
- Moving with the arrows announces the name, category and value; a symbol in a bubble says so ("in a group of 2 –
  Enter zooms in").
- The card is a labelled section; its close button is named for the place ("Close Kestrel").
- Shapes and names tell categories apart, never colour alone.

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/chart/element, internal/symbol-map-css, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/chart/element, internal/symbol-map-css | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/chart/element, internal/chart/period, internal/symbol-map-css | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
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
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/chart/element, internal/popover, internal/symbol-map-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.8 KB | 6.5 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.2 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/symbol-map-css` · Shared Trenchcoat code | 4.2 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/geo` · Shared Trenchcoat code | 2.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/map-kit` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/chart/scale` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/i18n` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.0 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **91.3 KB** | **30.1 KB** |
| With Lit – the first component on a page | 110.8 KB | 36.2 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.8 ms** | the gallery demo's data, 63 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of data replaced |
| First on the page | 9.4 ms | default properties; includes adding its CSS to the document |
| 100 items | 1.6 ms | data: first render, 218 nodes; update 0.2 ms |
| 1,000 items | 2.7 ms | data: first render, 218 nodes; update 1.0 ms |

1,000 items of data: 2.7 ms, 218 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **51 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- One row per place: `name`, `lat`, `lon`, `value`, and optionally `category`, or `region` in place of lat and lon.
  Rename the fields with the accessors.
- Names are the keys `selected` uses – keep them unique, or the second "Harrow" is "Harrow (2)".
- Six categories at most; beyond that, shapes repeat.

## Do and don't

### Do

- Size by amounts (people, incidents) – the area adds up the way the numbers do.
- Give a `unit` so the size legend reads as amounts.

### Don't

- Size by a rate; shade regions with a choropleth instead.
- Turn off clustering on a crowded map – overlapping symbols hide each other.

## Related

- [Choropleth Map](choropleth-map.md) – Regions shaded in steps by value, with a stepped legend, hatched no-data regions, a ranked list of the highest and lowest, arrow keys between neighbouring regions, and a selected region.
- [Flow Map](flow-map.md) – Curved arrows between places as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused.
- [Bubble Chart](bubble-chart.md) – Points by two values with a third as the circle's area, or a scatter plot without it – the largest emphasised and named where names fit, points by group with a legend that isolates, hides and shows each group, stat tiles under it, and a canvas for thousands of points
- [Geo Location](geo-location.md) – Coordinates made useful – decimal or degrees-minutes-seconds, Copy, Open in Google Maps, Apple Maps, OpenStreetMap, Bing or your own tools, and an embedded map that loads nothing until Show map

## Changelog

- **New maps** on the chart base (⋮ menu, table view, CSV, SVG, alt text, locale), with a shared GeoJSON module (`internal/geo.ts`: projections, paths, centroids, neighbours for the arrow keys) – pages pass their own `regions`: - **[Choropleth Map](choropleth-map.md)** (`tc-choropleth-map`): regions shaded in steps by value (quantize, quantile or `thresholds`; sequential or diverging), a stepped legend, hatched no-data regions, the highest and lowest ranked beside the map, arrow keys between neighbouring regions and a selectable region (`tc-region-select`). - **[Symbol Map](#)** (`tc-symbol-map`): symbols sized by value at places, shaped and coloured by category, a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place (`tc-point-select`). - **[Flow Map](flow-map.md)** (`tc-flow-map`): curved arrows between `places` as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused. - **[Tile Grid Map](tile-grid-map.md)** (`tc-tile-grid-map`): a value per region as equal-size square or hex tiles that keep the map's rough shape, a stepped scale, hatched no-data tiles, arrow keys by direction and a selectable region; `layout="us-states"` built in, or your own `{id, label, row, col}` grid.
- **New charts:** - **[Cohort Chart](cohort-chart.md)** (`tc-cohort-chart`): a retention grid – cohorts by periods since they started, shaded by the share still active (`metric="count"` for numbers), a size-weighted average row, ▲/▼ on the strongest and weakest cohorts and empty future cells. - **[Horizon Chart](horizon-chart.md)** (`tc-horizon-chart`): many time series as rows of folded bands above and below a baseline, a crosshair reading every row, sorting by latest or peak, and a canvas path for long data. - **[Box Plot](box-plot.md):** `variant="raincloud"` – half a density curve, a thin box and every value as a dot; `max-dots` thins large groups and says so. - Chart specs (`<tc-chart>`): `cohort`, `horizon`, `tilegrid`, `raincloud`, `choropleth`, `symbol-map` and `flow-map`.
