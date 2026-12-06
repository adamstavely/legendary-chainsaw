<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Tile Grid Map

**Charts** · New

A value per region as equal-size square or hex tiles that keep the map's rough shape, stepped shades with a legend; US states built in, or your own grid.

- **Element:** `<tc-tile-grid-map>`
- **Size:** 26.7 KB gzip · 80.3 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/tile-grid-map";` |
| React / Next.js | `import { TileGridMap } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/tile-grid-map";` · tags starting with tc- are custom elements |
| Angular | `import { TileGridMap } from "@adamstavely/trenchcoat/angular/tile-grid-map";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/tile-grid-map";` |

## Example

The live example is in the gallery at `#/tile-grid-map`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A value per region on a map where every region is the same size: one square tile each, or a hex with
`shape="hex"`, laid out on a grid that roughly keeps where the regions are. Small regions count as much as large ones,
which a real map can't do. Tiles are shaded on a stepped scale (`steps`, five by default) that the legend in the header
explains; a region with no data is hatched, and the legend says so. Each tile shows its short code, and its value when
there's room.

`layout="us-states"` is built in: the 50 states and DC, by postal code. Any other map is a list of
`{ id, label, row, col }` – the id is what the tile shows and what `region` in the data matches (a region's full name
matches too). Clicking a tile, or Enter on it, selects it: `selected` holds its id, and `tc-region-select` fires first,
so a listener can stop it. The tiles fill in from the top left when the map comes on screen and change shade smoothly
when the data changes.

### When to use

- A value per state, district or region where every region matters equally: partner labs per state, field stations per
  district.
- Comparing regions at a glance when some are too small to see on a real map.

### When not to use

- Exact shapes, borders or distances matter – use a real map.
- Exact values matter more than where the regions are – use [Bar Chart](bar-chart.md).
- Values where two categories meet – use [Heatmap](heatmap.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, the legend, and the ⋮ Chart options menu (View table,
2. **Legend** `.ui-tgm__legend` – the lowest value, a swatch for each step, the highest value, and No data when a region
3. **Tile** `.ui-tgm__tile` – one per region, shaded by its step; hatched with no data; outlined when selected
4. **Code** `.ui-tgm__code` – the region's id on its tile
5. **Value** `.ui-tgm__value` – under the code, when the tile is large enough
6. **Tooltip** `.tc-chart__tip` – the region's full name and value

## Looks

Clean: one white card with the header, legend included, as its first row; `bare` drops the card, for a map inside
another component. The shades mix `--tc-tgm-ink` (the first chart ink) into `--tc-tgm-track`; codes and values on the
darker steps switch to `--tc-text-on-accent`. `still` (or the system's reduced-motion setting) draws everything at once.

## Usage

### HTML

```html
<tc-tile-grid-map heading="Partner labs by state" description="Labs in each state's network"></tc-tile-grid-map>

<script type="module">
  import "@adamstavely/trenchcoat/tile-grid-map";
  import "@adamstavely/trenchcoat/tokens.css";
  const map = document.querySelector("tc-tile-grid-map");
  map.data = [
    { region: "CA", value: 42 },
    { region: "MA", value: 31 },
    { region: "TX", value: 24 },
  ];
  map.addEventListener("tc-region-select", (e) => console.log(e.detail.selected));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { TileGridMap } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const districts = [
  { id: "NH", label: "Northhaven", row: 0, col: 1 },
  { id: "AS", label: "Ashmoor", row: 1, col: 0 },
  { id: "CR", label: "Crestfall", row: 1, col: 1 },
];

export function FieldStations() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <TileGridMap
      title="Field stations"
      layout={districts}
      shape="hex"
      data={[{ region: "NH", value: 4 }, { region: "CR", value: 12 }]}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/tile-grid-map";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

defineProps<{ region: TcTileGridMap["region"]; value: TcTileGridMap["value"] }>();
const onRegionSelect = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-tile-grid-map :region="region" :value="value" @tc-region-select="onRegionSelect"></tc-tile-grid-map>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { TileGridMap } from "@adamstavely/trenchcoat/angular/tile-grid-map";
import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

@Component({
  selector: "app-tile-grid-map-example",
  imports: [TileGridMap],
  template: `<tc-tile-grid-map [region]="region()" [value]="value()" (tc-region-select)="onRegionSelect($event)"></tc-tile-grid-map>`,
})
export class TileGridMapExample {
  readonly region = input.required<TcTileGridMap["region"]>();
  readonly value = input.required<TcTileGridMap["value"]>();
  onRegionSelect(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/tile-grid-map";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

  let { region, value }: { region: TcTileGridMap["region"]; value: TcTileGridMap["value"] } = $props();
  let el: TcTileGridMap;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-region-select", on);
    return () => el.removeEventListener("tc-region-select", on);
  });
</script>

<tc-tile-grid-map bind:this={el} {region} {value}></tc-tile-grid-map>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `region` | – | `Accessor<T, string> \| undefined` | `undefined` | The region field, matched to a tile's id or full name; by default "region" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The value field; by default "value" |
| `layout` | – | `TileGridLayoutName \| readonly TileGridCell[]` | `"us-states"` | The tiles: "us-states" (the 50 states and DC), or your own list of { id, label, row, col } |
| `shape` | `shape` | `TileGridShape` | `"square"` | Square tiles, or hexes with every other row shifted half a tile |
| `steps` | `steps` | `number` | `5` | How many shades the legend bins the values into |
| `selected` | `selected` | `string \| null` | `null` | The selected region's id, or null. Changed by a click or Enter unless a tc-region-select listener calls preventDefault() |
| `mapLabels` | – | `Partial<TileGridMapLabels>` | `{}` | The map's own words, merged over defaultTileGridMapLabels |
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
| `tc-region-select` | – | Yes | A tile was clicked or picked with Enter or Space ({ selected, label, value }: TileGridMapSelect); cancelable – prevented, `selected` stays as it was |
| `tc-view-change` | – | Yes | The Table button was pressed ({ view }: ChartViewChange); cancelable – prevented, `view` stays as it was |
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a tile, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A tile was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `--tc-tgm-ink` | `var(--tc-chart-1)` | both |
| `--tc-tgm-track` | `var(--tc-fill-default)` | both |

#### Design tokens it reads (19)

`--tc-border-default`, `--tc-border-strong`, `--tc-chart-1`, `--tc-duration-fast`, `--tc-ease-standard`, `--tc-fill-default`, `--tc-font-size-2xs`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-font-weight-semibold`, `--tc-plot-bg`, `--tc-radius-2xs`, `--tc-space-0-5`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-3`, `--tc-text-muted`, `--tc-text-on-accent`, `--tc-text-primary`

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
| `region` | `el.region = …;` | `<… region={…} />` | `<tc-tile-grid-map :region="…">` | `<tc-tile-grid-map [region]="…">` | `<tc-tile-grid-map {region}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-tile-grid-map :value="…">` | `<tc-tile-grid-map [value]="…">` | `<tc-tile-grid-map {value}>` |
| `layout` | `el.layout = …;` | `<… layout={…} />` | `<tc-tile-grid-map :layout="…">` | `<tc-tile-grid-map [layout]="…">` | `<tc-tile-grid-map {layout}>` |
| `mapLabels` | `el.mapLabels = …;` | `<… mapLabels={…} />` | `<tc-tile-grid-map :mapLabels="…">` | `<tc-tile-grid-map [mapLabels]="…">` | `<tc-tile-grid-map {mapLabels}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-tile-grid-map :data="…">` | `<tc-tile-grid-map [data]="…">` | `<tc-tile-grid-map {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-tile-grid-map :highlight="…">` | `<tc-tile-grid-map [highlight]="…">` | `<tc-tile-grid-map {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-tile-grid-map :format="…">` | `<tc-tile-grid-map [format]="…">` | `<tc-tile-grid-map {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-tile-grid-map :labels="…">` | `<tc-tile-grid-map [labels]="…">` | `<tc-tile-grid-map {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-tile-grid-map :periodOptions="…">` | `<tc-tile-grid-map [periodOptions]="…">` | `<tc-tile-grid-map {periodOptions}>` |

*Also attributes: `shape`, `steps`, `selected`, `heading`, `description`, `alt-text`, `unit`, `locale` and 13 more – see the API table.*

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
<tc-tile-grid-map id="tile-grid-map"></tc-tile-grid-map>

<script type="module">
  import "@adamstavely/trenchcoat/tile-grid-map";

  const el = document.querySelector("#tile-grid-map");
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
import "@adamstavely/trenchcoat/tile-grid-map";
import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

const props = defineProps<{ initial: TcTileGridMap["selected"] }>();
const selected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onRegionSelect = (e: CustomEvent<{ selected: TcTileGridMap["selected"] }>) => {
  e.preventDefault();
  selected.value = e.detail.selected;
};
</script>

<template>
  <tc-tile-grid-map :selected="selected" @tc-region-select="onRegionSelect"></tc-tile-grid-map>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { TileGridMap } from "@adamstavely/trenchcoat/angular/tile-grid-map";
import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

@Component({
  selector: "app-controlled-tile-grid-map",
  imports: [TileGridMap],
  template: `<tc-tile-grid-map [selected]="selected()" (tc-region-select)="onRegionSelect($event)"></tc-tile-grid-map>`,
})
export class ControlledTileGridMap {
  readonly initial = input.required<TcTileGridMap["selected"]>();
  readonly selected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onRegionSelect(e: CustomEvent<{ selected: TcTileGridMap["selected"] }>) {
    e.preventDefault();
    this.selected.set(e.detail.selected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/tile-grid-map";
  import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";

  let { initial }: { initial: TcTileGridMap["selected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let selected = $derived(initial);
  let el: TcTileGridMap;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      selected = (e as CustomEvent<{ selected: TcTileGridMap["selected"] }>).detail.selected;
    };
    el.addEventListener("tc-region-select", on);
    return () => el.removeEventListener("tc-region-select", on);
  });
</script>

<tc-tile-grid-map bind:this={el} {selected}></tc-tile-grid-map>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-tile-grid-map")` returns a `TcTileGridMap` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";`
- **React / Next.js:** Props: `import type { TileGridMapProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof TileGridMap>`. The element class, for refs: `import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcTileGridMap["region"]` with `import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";`
- **Angular:** The directive types the template: `[region]` takes `TcTileGridMap["region"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcTileGridMap } from "@adamstavely/trenchcoat/tile-grid-map";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the map's name |
| `selected` | `string \| null` | The selected region's id – controlled when given (null for none) |
| `defaultSelected` | `string \| null` | The region selected on mount when `selected` isn't controlled |
| `onSelectedChange` | `(selected: string \| null, detail: TileGridMapSelect) => void` | A region was selected or cleared; `detail` has its full name and value |
| `view` | `ChartView` | The chart or the table – controlled when given |
| `defaultView` | `ChartView` | The view on mount when `view` isn't controlled |
| `onViewChange` | `(view: ChartView) => void` | View table or View as chart was picked in the ⋮ menu |
| `onMarkHover` | `(event: ChartEvent \| null) => void` | The pointer or keyboard moved to a tile (null: off them) |
| `onMarkClick` | `(event: ChartEvent) => void` | A tile was clicked, or picked with Enter or Space |

*Renamed or hidden on the wrapper: `heading`, `selected`, `view`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map – one tab stop |
| Arrow keys | The first press starts on the first tile (← or ↑ on the last); after that, move to the nearest tile in that direction (nothing that way, they stay) |
| Home / End | The first or last tile, in reading order |
| Enter / Space | Selects the tile, or clears it if it was selected (fires `tc-region-select` and `tc-mark-click`) |
| Escape | Lets go of the tile; pressed again, it's the page's |

### Screen readers

- The map is a group named by the heading, described in words: how many regions, the highest and lowest, and how many
  have no data.
- A table of every region and its value is always there for screen readers; View table in the ⋮ menu shows it to
  everyone. No data is written out, not left blank.
- Moving with the arrows announces the region by its full name ("California: 42, 5 of 51"); selecting one announces
  "California, selected".
- The drawing itself is hidden, and the shades are never the only way to read a value.
- `altText` (`alt-text`) – your own sentence for the point the map makes, read before the summary.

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
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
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
| **This component alone** | 11.0 KB | 4.7 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.1 KB | – |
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
| `internal/tile-layouts` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **80.3 KB** | **26.8 KB** |
| With Lit – the first component on a page | 99.9 KB | 32.9 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.2 ms** | the gallery demo's data, 194 DOM nodes – to layout, median of 7 |
| Typical update | **0.5 ms** | one item of data replaced |
| First on the page | 11 ms | default properties; includes adding its CSS to the document |
| 100 items | 1.1 ms | data: first render, 194 nodes; update 0.2 ms |
| 1,000 items | 1.0 ms | data: first render, 194 nodes; update 0.2 ms |

What it renders doesn't grow with data (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText).
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Use ids short enough to fit a tile – two or three letters.
- Keep a custom layout's rows and columns close to the real map, so people can find their region.
- Give `unit` rather than baking it into the values; rename the map's words through `mapLabels`.

## Do and don't

### Do

- Say in the description what's counted and when.
- Leave regions with no data out of `data`, so they're hatched rather than shown as zero.

### Don't

- Use it for values that need a precise comparison – the steps group close values together.
- Give a custom layout two tiles at the same row and column.

## Related

- [Heatmap](heatmap.md) – A matrix of rows by columns shaded by value – sequential or diverging, binned or continuous – with a legend, the highest and lowest cells, a tooltip per cell, an optional crosshair, selection and a table view
- [Waffle Chart](waffle-chart.md) – Shares of a whole as a grid of 100 cells, one category emphasised with its share written large beside it, the rest in the chart inks with a legend, cells that pop in one by one and a share that counts up, and a table view
- [Bar Chart](bar-chart.md) – Values by category as bars – grouped, stacked or stacked to 100%, upright or lying down – the highest one emphasised, values at the bars' ends, bars that grow in and glide when the data changes, and a table view
- [Box Plot](box-plot.md) – How values spread within each group – quartile boxes with medians, whiskers to 1.5 IQR and outlier rings, or violins, or both – the highest median emphasised, boxes that open from their medians, and a table view

## Changelog

- **New maps** on the chart base (⋮ menu, table view, CSV, SVG, alt text, locale), with a shared GeoJSON module (`internal/geo.ts`: projections, paths, centroids, neighbours for the arrow keys) – pages pass their own `regions`: - **[Choropleth Map](choropleth-map.md)** (`tc-choropleth-map`): regions shaded in steps by value (quantize, quantile or `thresholds`; sequential or diverging), a stepped legend, hatched no-data regions, the highest and lowest ranked beside the map, arrow keys between neighbouring regions and a selectable region (`tc-region-select`). - **[Symbol Map](symbol-map.md)** (`tc-symbol-map`): symbols sized by value at places, shaped and coloured by category, a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place (`tc-point-select`). - **[Flow Map](flow-map.md)** (`tc-flow-map`): curved arrows between `places` as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused. - **[Tile Grid Map](#)** (`tc-tile-grid-map`): a value per region as equal-size square or hex tiles that keep the map's rough shape, a stepped scale, hatched no-data tiles, arrow keys by direction and a selectable region; `layout="us-states"` built in, or your own `{id, label, row, col}` grid.
