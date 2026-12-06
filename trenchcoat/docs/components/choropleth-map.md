<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Choropleth Map

**Charts** · New

Regions shaded in steps by value, with a stepped legend, hatched no-data regions, a ranked list of the highest and lowest, arrow keys between neighbouring regions, and a selected region.

- **Element:** `<tc-choropleth-map>`
- **Size:** 28.6 KB gzip · 85.5 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/choropleth-map";` |
| React / Next.js | `import { ChoroplethMap } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/choropleth-map";` · tags starting with tc- are custom elements |
| Angular | `import { ChoroplethMap } from "@adamstavely/trenchcoat/angular/choropleth-map";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/choropleth-map";` |

## Example

The live example is in the gallery at `#/choropleth-map`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Regions shaded in steps by their value: broadband by district, turnout by ward, change since last year by county. The
page passes the regions as GeoJSON (`regions`, Polygon and MultiPolygon features) and one row per region (`data`:
`{ region, value }`); a row's `region` matches a feature's id or its name. No map comes bundled – bring your own
shapes.

Values are cut into steps – equal ranges (`method="quantize"`), equal counts (`method="quantile"`), or your own breaks
(`thresholds`) – and shaded from one ink, deeper for more (`scale="sequential"`), or two inks either side of a
`midpoint` (`scale="diverging"`). A stepped legend under the map gives each step's range. Regions with no value are
hatched, and the legend says "No data".

Beside the map – under it when the card is narrow – a ranked list names the highest and lowest regions (`ranked`, 3
at each end by default). Pointing at a region or a row of the list shows its name, value, step and rank. A click,
Enter or Space selects a region; `selected` is controllable.

### When to use

- A rate or share that differs from place to place, where the pattern across the map matters: which side of the
  province lags, which districts cluster.
- Change from a baseline across regions, with a diverging scale round zero.

### When not to use

- Counts or amounts at places – big regions look important whatever their value; use [Symbol Map](symbol-map.md).
- Movement between places – use [Flow Map](flow-map.md).
- Values where two categories meet, with no geography – use [Heatmap](heatmap.md).
- Pointing out a continent, with no data – use [World Map](../illustrations/world-map.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG)
2. **Region** `.ui-cho__region` – one per feature, shaded by its step; hatched when it has no value
3. **Outline** `.ui-cho__outline` – round the region under the pointer or keyboard
4. **Selected** `.ui-cho__selected` – the firmer outline round the selected region
5. **Legend** `.ui-cho__key` – a swatch and range per step, then No data
6. **Ranked list** `.ui-cho__row` – rank, swatch, name and value for the highest and lowest
7. **Tooltip** `.tc-chart__tip` – the region's value, step and rank

## Looks

One look: a white card with the header as its first row; `bare` drops the card, for a map inside another component.
The steps mix `--tc-cho-high` (by default `--tc-plot-accent`) – and for a diverging scale `--tc-cho-low` (by default
`--tc-chart-3`) – into `--tc-cho-base` (the card); override them on the element. A hairline between regions keeps
pale steps apart. `projection` picks `"mercator"` (the default) or `"equirectangular"`.

## Usage

### HTML

```html
<tc-choropleth-map heading="Fast broadband" description="Share of homes, by district" unit="%"></tc-choropleth-map>

<script type="module">
  import "@adamstavely/trenchcoat/choropleth-map";
  import "@adamstavely/trenchcoat/tokens.css";
  const map = document.querySelector("tc-choropleth-map");
  map.regions = {
    type: "FeatureCollection",
    features: [
      { type: "Feature", id: "north", properties: { name: "North" }, geometry: { type: "Polygon", coordinates: [[[0, 1], [1, 1], [1, 2], [0, 2], [0, 1]]] } },
      { type: "Feature", id: "south", properties: { name: "South" }, geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] } },
    ],
  };
  map.data = [{ region: "north", value: 42 }, { region: "south", value: 71 }];
  map.addEventListener("tc-region-select", (e) => console.log(e.detail.selected));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { ChoroplethMap, type GeoFeatureCollection } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const regions: GeoFeatureCollection = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", id: "north", properties: { name: "North" }, geometry: { type: "Polygon", coordinates: [[[0, 1], [1, 1], [1, 2], [0, 2], [0, 1]]] } },
    { type: "Feature", id: "south", properties: { name: "South" }, geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] } },
  ],
};
const data = [{ region: "north", value: 42 }, { region: "south", value: 71 }];

export function Broadband() {
  const [selected, setSelected] = useState<string | null>(null);
  return <ChoroplethMap title="Fast broadband" unit="%" regions={regions} data={data} thresholds={[25, 50, 75]} selected={selected} onRegionSelect={setSelected} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/choropleth-map";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

defineProps<{ regions: TcChoroplethMap["regions"]; region: TcChoroplethMap["region"] }>();
const onRegionSelect = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-choropleth-map :regions="regions" :region="region" @tc-region-select="onRegionSelect"></tc-choropleth-map>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { ChoroplethMap } from "@adamstavely/trenchcoat/angular/choropleth-map";
import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

@Component({
  selector: "app-choropleth-map-example",
  imports: [ChoroplethMap],
  template: `<tc-choropleth-map [regions]="regions()" [region]="region()" (tc-region-select)="onRegionSelect($event)"></tc-choropleth-map>`,
})
export class ChoroplethMapExample {
  readonly regions = input.required<TcChoroplethMap["regions"]>();
  readonly region = input.required<TcChoroplethMap["region"]>();
  onRegionSelect(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/choropleth-map";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

  let { regions, region }: { regions: TcChoroplethMap["regions"]; region: TcChoroplethMap["region"] } = $props();
  let el: TcChoroplethMap;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-region-select", on);
    return () => el.removeEventListener("tc-region-select", on);
  });
</script>

<tc-choropleth-map bind:this={el} {regions} {region}></tc-choropleth-map>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `regions` | – | `GeoInput \| null` | `null` | The regions to draw: a GeoJSON FeatureCollection or a list of Features (Polygon or MultiPolygon) |
| `region` | – | `Accessor<T, string> \| undefined` | `undefined` | The field naming a row's region – its id or its name; by default "region" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The row's value field; by default "value" |
| `idField` | `id-field` | `string` | `"id"` | The feature property holding a region's id; without it, the feature's own `id` |
| `nameField` | `name-field` | `string` | `"name"` | The feature property holding a region's name |
| `projection` | `projection` | `ProjectionName` | `"mercator"` | How longitude and latitude become the plane: "mercator" or "equirectangular" |
| `method` | `method` | `StepMethod` | `"quantize"` | How values are cut into steps when `thresholds` isn't set: "quantize" (equal ranges) or "quantile" (equal counts) |
| `steps` | `steps` | `number` | `5` | How many steps, 2 to 9, when `thresholds` isn't set |
| `thresholds` | – | `readonly number[] \| null` | `null` | The page's own breaks between steps, low to high: [10, 20, 40] makes four steps |
| `scale` | `scale` | `StepScale` | `"sequential"` | "sequential": one ink, deeper for more. "diverging": two inks either side of `midpoint` |
| `midpoint` | `midpoint` | `number` | `0` | The value a diverging scale turns at |
| `ranked` | `ranked` | `number` | `3` | How many regions the ranked list names at each end; 0 hides it |
| `selected` | `selected` | `string \| null` | `null` | The selected region's id. Changed by a click, Enter or Space unless a tc-region-select listener calls preventDefault() |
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
| `tc-region-select` | – | Yes | A region was selected or cleared ({ selected, region, value }: ChoroplethRegionSelect); cancelable – prevented, `selected` stays as it was |
| `tc-view-change` | – | Yes | The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a region, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A region was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `--tc-cho-high` | `var(--tc-plot-accent)` | both |
| `--tc-cho-low` | `var(--tc-chart-3)` | both |
| `--tc-cho-base` | `var(--tc-plot-bg)` | both |

#### Design tokens it reads (10)

`--tc-chart-3`, `--tc-duration-fast`, `--tc-duration-moderate`, `--tc-ease-standard`, `--tc-fill-default`, `--tc-plot-accent`, `--tc-plot-bg`, `--tc-plot-focus`, `--tc-plot-rest`, `--tc-text-muted`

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
| `regions` | `el.regions = …;` | `<… regions={…} />` | `<tc-choropleth-map :regions="…">` | `<tc-choropleth-map [regions]="…">` | `<tc-choropleth-map {regions}>` |
| `region` | `el.region = …;` | `<… region={…} />` | `<tc-choropleth-map :region="…">` | `<tc-choropleth-map [region]="…">` | `<tc-choropleth-map {region}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-choropleth-map :value="…">` | `<tc-choropleth-map [value]="…">` | `<tc-choropleth-map {value}>` |
| `thresholds` | `el.thresholds = …;` | `<… thresholds={…} />` | `<tc-choropleth-map :thresholds="…">` | `<tc-choropleth-map [thresholds]="…">` | `<tc-choropleth-map {thresholds}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-choropleth-map :data="…">` | `<tc-choropleth-map [data]="…">` | `<tc-choropleth-map {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-choropleth-map :highlight="…">` | `<tc-choropleth-map [highlight]="…">` | `<tc-choropleth-map {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-choropleth-map :format="…">` | `<tc-choropleth-map [format]="…">` | `<tc-choropleth-map {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-choropleth-map :labels="…">` | `<tc-choropleth-map [labels]="…">` | `<tc-choropleth-map {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-choropleth-map :periodOptions="…">` | `<tc-choropleth-map [periodOptions]="…">` | `<tc-choropleth-map {periodOptions}>` |

*Also attributes: `id-field`, `name-field`, `projection`, `method`, `steps`, `scale`, `midpoint`, `ranked` and 19 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-region-select` | Yes | `el.addEventListener("tc-region-select", (e) => …)` | `ref.current.addEventListener("tc-region-select", …)` | `@tc-region-select="…"` | `(tc-region-select)="…($event)"` | `el.addEventListener("tc-region-select", …)` |
| `tc-view-change` | Yes | `el.addEventListener("tc-view-change", (e) => …)` | `ref.current.addEventListener("tc-view-change", …)` | `@tc-view-change="…"` | `(tc-view-change)="…($event)"` | `el.addEventListener("tc-view-change", …)` |
| `tc-mark-hover` | No | `el.addEventListener("tc-mark-hover", (e) => …)` | `onMarkHover={…}` | `@tc-mark-hover="…"` | `(tc-mark-hover)="…($event)"` | `el.addEventListener("tc-mark-hover", …)` |
| `tc-mark-click` | No | `el.addEventListener("tc-mark-click", (e) => …)` | `onMarkClick={…}` | `@tc-mark-click="…"` | `(tc-mark-click)="…($event)"` | `el.addEventListener("tc-mark-click", …)` |
| `tc-export` | Yes | `el.addEventListener("tc-export", (e) => …)` | `onTcExport={…}` | `@tc-export="…"` | `(tc-export)="…($event)"` | `el.addEventListener("tc-export", …)` |
| `tc-period-change` | Yes | `el.addEventListener("tc-period-change", (e) => …)` | `ref.current.addEventListener("tc-period-change", …)` | `@tc-period-change="…"` | `(tc-period-change)="…($event)"` | `el.addEventListener("tc-period-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `selected`, `view` and `currentPeriod` itself unless a listener calls `preventDefault()` on `tc-region-select`, `tc-view-change` or `tc-period-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-choropleth-map id="choropleth-map"></tc-choropleth-map>

<script type="module">
  import "@adamstavely/trenchcoat/choropleth-map";

  const el = document.querySelector("#choropleth-map");
  el.addEventListener("tc-region-select", (e) => {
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
import "@adamstavely/trenchcoat/choropleth-map";
import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

const props = defineProps<{ initial: TcChoroplethMap["selected"] }>();
const selected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onRegionSelect = (e: CustomEvent<{ selected: TcChoroplethMap["selected"] }>) => {
  e.preventDefault();
  selected.value = e.detail.selected;
};
</script>

<template>
  <tc-choropleth-map :selected="selected" @tc-region-select="onRegionSelect"></tc-choropleth-map>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { ChoroplethMap } from "@adamstavely/trenchcoat/angular/choropleth-map";
import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

@Component({
  selector: "app-controlled-choropleth-map",
  imports: [ChoroplethMap],
  template: `<tc-choropleth-map [selected]="selected()" (tc-region-select)="onRegionSelect($event)"></tc-choropleth-map>`,
})
export class ControlledChoroplethMap {
  readonly initial = input.required<TcChoroplethMap["selected"]>();
  readonly selected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onRegionSelect(e: CustomEvent<{ selected: TcChoroplethMap["selected"] }>) {
    e.preventDefault();
    this.selected.set(e.detail.selected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/choropleth-map";
  import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";

  let { initial }: { initial: TcChoroplethMap["selected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let selected = $derived(initial);
  let el: TcChoroplethMap;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      selected = (e as CustomEvent<{ selected: TcChoroplethMap["selected"] }>).detail.selected;
    };
    el.addEventListener("tc-region-select", on);
    return () => el.removeEventListener("tc-region-select", on);
  });
</script>

<tc-choropleth-map bind:this={el} {selected}></tc-choropleth-map>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-choropleth-map")` returns a `TcChoroplethMap` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";`
- **React / Next.js:** Props: `import type { ChoroplethMapProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof ChoroplethMap>`. The element class, for refs: `import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcChoroplethMap["regions"]` with `import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";`
- **Angular:** The directive types the template: `[regions]` takes `TcChoroplethMap["regions"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcChoroplethMap } from "@adamstavely/trenchcoat/choropleth-map";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the map's name |
| `selected` | `string \| null` | The selected region's id – controlled when given (null for none) |
| `defaultSelected` | `string \| null` | The region selected on mount when `selected` isn't controlled |
| `onRegionSelect` | `(selected: string \| null, detail: ChoroplethRegionSelect) => void` | A region was selected or cleared: its id (null when cleared), with its name and value |
| `view` | `ChartView` | The map or the table – controlled when given |
| `defaultView` | `ChartView` | The view on mount when `view` isn't controlled |
| `onViewChange` | `(view: ChartView) => void` | View table or View as chart was picked in the ⋮ menu |
| `onMarkHover` | `(event: ChartEvent \| null) => void` | The pointer or keyboard moved to a region (null: off them) |
| `onMarkClick` | `(event: ChartEvent) => void` | A region was clicked, or picked with Enter or Space |

*Renamed or hidden on the wrapper: `heading`, `view`, `selected`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map – one tab stop |
| Arrow keys | The first press picks the first (or last) region; then each moves to the neighbouring region that way |
| Home / End | The first or last region |
| Enter / Space | Selects the region, or clears it if it's selected (fires `tc-region-select` and `tc-mark-click`) |
| Escape | Lets go; pressed again, it's the page's |

### Screen readers

- The map is a group named by the heading, described in words: how many regions and steps, and the three highest and
  lowest.
- A table of every region with its step and value is always there for screen readers; View table in the ⋮ menu shows
  it to everyone. Regions with no value read "No data".
- Moving with the arrows announces the region, its value and its step ("Northmoor: 42% (37.6%–51.2%), 1 of 12").
- The drawing is hidden; nothing is said by colour alone – the legend writes each range, and no data is hatched as
  well as named.
- `altText` (`alt-text`) – your own sentence for the point the map makes. It's read before the summary.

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | itself, internal/chart/element, internal/map-kit, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/chart/element, internal/chart/period | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | – |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/chart/accessor | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | itself, internal/chart/element, internal/chart/png-export, internal/map-kit | – |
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
| **This component alone** | 12.3 KB | 5.1 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.1 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.0 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/geo` · Shared Trenchcoat code | 3.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/map-kit` · Shared Trenchcoat code | 1.8 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/i18n` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **85.5 KB** | **28.7 KB** |
| With Lit – the first component on a page | 105.0 KB | 34.9 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.9 ms** | the gallery demo's data, 62 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of data replaced |
| First on the page | 13 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.9 ms | data: first render, 62 nodes; update 0.2 ms |
| 1,000 items | 0.8 ms | data: first render, 62 nodes; update 0.3 ms |

What it renders doesn't grow with data (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **50 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- One row per region: `region` (a feature's id or name) and `value`; rename the fields with the accessors, and the
  features' id and name properties with `id-field` and `name-field`.
- Use rates and shares, not raw counts: a large region with a big count reads as more than it is.
- Pick 4 to 6 steps; with `thresholds`, round breaks people recognise (10, 25, 50).

## Do and don't

### Do

- Say the unit (`unit`, `format`) so the legend's ranges read as amounts.
- Use a diverging scale only when the midpoint means something – zero change, the national average.

### Don't

- Shade a map whose regions differ hugely in size without the ranked list or table beside it.
- Leave missing regions out of `regions` – hatched "No data" says more than a hole.

## Related

- [Symbol Map](symbol-map.md) – Symbols sized by value at places, shaped and coloured by category, with a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place.
- [Flow Map](flow-map.md) – Curved arrows between places as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused.
- [Heatmap](heatmap.md) – A matrix of rows by columns shaded by value – sequential or diverging, binned or continuous – with a legend, the highest and lowest cells, a tooltip per cell, an optional crosshair, selection and a table view
- [World Map Continental](../illustrations/world-map.md) – World map with one highlighted continent and a pastel band along its coastline, switchable between all six

## Changelog

- **New maps** on the chart base (⋮ menu, table view, CSV, SVG, alt text, locale), with a shared GeoJSON module (`internal/geo.ts`: projections, paths, centroids, neighbours for the arrow keys) – pages pass their own `regions`: - **[Choropleth Map](#)** (`tc-choropleth-map`): regions shaded in steps by value (quantize, quantile or `thresholds`; sequential or diverging), a stepped legend, hatched no-data regions, the highest and lowest ranked beside the map, arrow keys between neighbouring regions and a selectable region (`tc-region-select`). - **[Symbol Map](symbol-map.md)** (`tc-symbol-map`): symbols sized by value at places, shaped and coloured by category, a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place (`tc-point-select`). - **[Flow Map](flow-map.md)** (`tc-flow-map`): curved arrows between `places` as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused. - **[Tile Grid Map](tile-grid-map.md)** (`tc-tile-grid-map`): a value per region as equal-size square or hex tiles that keep the map's rough shape, a stepped scale, hatched no-data tiles, arrow keys by direction and a selectable region; `layout="us-states"` built in, or your own `{id, label, row, col}` grid.
