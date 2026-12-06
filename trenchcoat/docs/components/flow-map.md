<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Flow Map

**Charts** · New

Curved arrows between places as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused.

- **Element:** `<tc-flow-map>`
- **Size:** 28.5 KB gzip · 86.2 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/flow-map";` |
| React / Next.js | `import { FlowMap } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/flow-map";` · tags starting with tc- are custom elements |
| Angular | `import { FlowMap } from "@adamstavely/trenchcoat/angular/flow-map";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/flow-map";` |

## Example

The live example is in the gallery at `#/flow-map`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Movement between places on a map: commuters between towns, shipments between depots, transfers between offices. Each
row is a flow (`data`: `{ source, target, value }`), drawn as a curved arrow from one place to the other, as wide as its
value. The page says where the places are (`places`: `{ id, name, lat, lon }`), or passes `regions` (GeoJSON), whose
centres place any id missing from `places` and which draw a basemap under the arrows.

Arcs bow to the right of their direction of travel, so flows both ways between two places sit side by side instead of
on top of each other. Rows for the same pair add up into one arrow. A width legend under the map gives three widths and
their values.

Pointing at a place – or tabbing to it, each place is a stop – keeps only its flows in and out and lists them beside
it, with the totals each way. With a place focused, the arrows step through its flows; the map's own arrows step
through every flow.

### When to use

- How much moves between places, where the places' positions matter: which towns feed the port, which depots supply
  which stores.
- Flows both ways between the same places, read side by side.

### When not to use

- Flows through stages, where position on a map doesn't matter – use [Sankey Chart](sankey-chart.md).
- Exchanges both ways between groups, with no geography – use [Chord Chart](chord-chart.md).
- Amounts at places, not between them – use [Symbol Map](symbol-map.md).
- One route through stops in order – use [Map Itinerary](map-itinerary.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Header** `.tc-head` – the icon, heading and description, and the ⋮ Chart options menu (View table, Download as CSV, Download as SVG)
2. **Basemap** `.ui-flm__land` – the regions, when given, on a quiet sea `.ui-flm__sea`
3. **Flow** `.ui-flm__flow` – one arrow per pair: its shaft `.ui-flm__shaft`, as wide as its value, and head `.ui-flm__head`
4. **Place** `.ui-flm__place-mark` – a dot and the place's name; over it, a button `.ui-flm__place` to focus it
5. **Place list** `.ui-flm__list` – the place's flows out and in, with their totals
6. **Width legend** `.ui-flm__widths` – three widths and their values
7. **Tooltip** `.tc-chart__tip` – a flow's value and its share of what leaves its source

## Looks

One look: a white card with the header as its first row; `bare` drops the card. Arrows take `--tc-flm-ink` (by
default `--tc-plot-accent`), a little lighter so crossings read; while one flow is pointed at the rest turn gray.
`max-width` and `min-width` set the widest and narrowest arrow; `curvature` how far arcs bow (0 draws straight lines,
and flows both ways then overlap).

## Usage

### HTML

```html
<tc-flow-map heading="Commuters" description="Trips on a weekday"></tc-flow-map>

<script type="module">
  import "@adamstavely/trenchcoat/flow-map";
  import "@adamstavely/trenchcoat/tokens.css";
  const map = document.querySelector("tc-flow-map");
  map.places = [
    { id: "port", name: "Port Saltmere", lat: 45.05, lon: -37.35 },
    { id: "harrow", name: "Harrow", lat: 45.1, lon: -38.95 },
    { id: "fennick", name: "Fennick Cross", lat: 45.08, lon: -38.15 },
  ];
  map.data = [
    { source: "harrow", target: "port", value: 420 },
    { source: "port", target: "harrow", value: 150 },
    { source: "fennick", target: "port", value: 610 },
  ];
</script>
```

### React / Next.js

```tsx
import { FlowMap, type FlowMapPlace } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const places: FlowMapPlace[] = [
  { id: "port", name: "Port Saltmere", lat: 45.05, lon: -37.35 },
  { id: "harrow", name: "Harrow", lat: 45.1, lon: -38.95 },
  { id: "fennick", name: "Fennick Cross", lat: 45.08, lon: -38.15 },
];
const data = [
  { source: "harrow", target: "port", value: 420 },
  { source: "port", target: "harrow", value: 150 },
  { source: "fennick", target: "port", value: 610 },
];

export function Commuters() {
  return <FlowMap title="Commuters" description="Trips on a weekday" places={places} data={data} onMarkClick={(e) => console.log(e.key)} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/flow-map";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

defineProps<{ places: TcFlowMap["places"]; regions: TcFlowMap["regions"] }>();
const onViewChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-flow-map :places="places" :regions="regions" @tc-view-change="onViewChange"></tc-flow-map>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { FlowMap } from "@adamstavely/trenchcoat/angular/flow-map";
import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

@Component({
  selector: "app-flow-map-example",
  imports: [FlowMap],
  template: `<tc-flow-map [places]="places()" [regions]="regions()" (tc-view-change)="onViewChange($event)"></tc-flow-map>`,
})
export class FlowMapExample {
  readonly places = input.required<TcFlowMap["places"]>();
  readonly regions = input.required<TcFlowMap["regions"]>();
  onViewChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/flow-map";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

  let { places, regions }: { places: TcFlowMap["places"]; regions: TcFlowMap["regions"] } = $props();
  let el: TcFlowMap;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-flow-map bind:this={el} {places} {regions}></tc-flow-map>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `places` | – | `readonly FlowMapPlace[]` | `[]` | Where the places are: { id, name, lat, lon } each. A row's source or target matches a place's id or name |
| `regions` | – | `GeoInput \| null` | `null` | A basemap under the flows – a GeoJSON FeatureCollection or list of Features; a region's centre also places an id missing from `places` |
| `source` | – | `Accessor<T, string> \| undefined` | `undefined` | The field naming where a flow starts; by default "source" |
| `target` | – | `Accessor<T, string> \| undefined` | `undefined` | The field naming where a flow ends; by default "target" |
| `value` | – | `Accessor<T, number> \| undefined` | `undefined` | The flow's amount field; by default "value" |
| `idField` | `id-field` | `string` | `"id"` | The feature property holding a region's id; without it, the feature's own `id` |
| `nameField` | `name-field` | `string` | `"name"` | The feature property holding a region's name |
| `projection` | `projection` | `ProjectionName` | `"mercator"` | How longitude and latitude become the plane: "mercator" or "equirectangular" |
| `maxWidth` | `max-width` | `number` | `14` | The widest arrow, in px |
| `minWidth` | `min-width` | `number` | `1.5` | The narrowest arrow, in px, so small flows stay visible |
| `curvature` | `curvature` | `number` | `0.22` | How far arcs bow out, as a share of their length: 0 draws straight lines (and flows both ways overlap) |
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
| `tc-mark-hover` | – | No | The pointer or keyboard moved to a flow, or off them ({ event }: ChartMarkHover) |
| `tc-mark-click` | – | No | A flow was clicked, or picked with Enter or Space ({ event }: ChartMarkClick) |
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
| `places` | `el.places = …;` | `<… places={…} />` | `<tc-flow-map :places="…">` | `<tc-flow-map [places]="…">` | `<tc-flow-map {places}>` |
| `regions` | `el.regions = …;` | `<… regions={…} />` | `<tc-flow-map :regions="…">` | `<tc-flow-map [regions]="…">` | `<tc-flow-map {regions}>` |
| `source` | `el.source = …;` | `<… source={…} />` | `<tc-flow-map :source="…">` | `<tc-flow-map [source]="…">` | `<tc-flow-map {source}>` |
| `target` | `el.target = …;` | `<… target={…} />` | `<tc-flow-map :target="…">` | `<tc-flow-map [target]="…">` | `<tc-flow-map {target}>` |
| `value` | `el.value = …;` | `<… value={…} />` | `<tc-flow-map :value="…">` | `<tc-flow-map [value]="…">` | `<tc-flow-map {value}>` |
| `data` | `el.data = …;` | `<… data={…} />` | `<tc-flow-map :data="…">` | `<tc-flow-map [data]="…">` | `<tc-flow-map {data}>` |
| `highlight` | `el.highlight = …;` | `<… highlight={…} />` | `<tc-flow-map :highlight="…">` | `<tc-flow-map [highlight]="…">` | `<tc-flow-map {highlight}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-flow-map :format="…">` | `<tc-flow-map [format]="…">` | `<tc-flow-map {format}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-flow-map :labels="…">` | `<tc-flow-map [labels]="…">` | `<tc-flow-map {labels}>` |
| `periodOptions` | `el.periodOptions = …;` | `<… periodOptions={…} />` | `<tc-flow-map :periodOptions="…">` | `<tc-flow-map [periodOptions]="…">` | `<tc-flow-map {periodOptions}>` |

*Also attributes: `id-field`, `name-field`, `projection`, `max-width`, `min-width`, `curvature`, `heading`, `description` and 16 more – see the API table.*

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
<tc-flow-map id="flow-map"></tc-flow-map>

<script type="module">
  import "@adamstavely/trenchcoat/flow-map";

  const el = document.querySelector("#flow-map");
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
import "@adamstavely/trenchcoat/flow-map";
import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

const props = defineProps<{ initial: TcFlowMap["view"] }>();
const view = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onViewChange = (e: CustomEvent<{ view: TcFlowMap["view"] }>) => {
  e.preventDefault();
  view.value = e.detail.view;
};
</script>

<template>
  <tc-flow-map :view="view" @tc-view-change="onViewChange"></tc-flow-map>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { FlowMap } from "@adamstavely/trenchcoat/angular/flow-map";
import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

@Component({
  selector: "app-controlled-flow-map",
  imports: [FlowMap],
  template: `<tc-flow-map [view]="view()" (tc-view-change)="onViewChange($event)"></tc-flow-map>`,
})
export class ControlledFlowMap {
  readonly initial = input.required<TcFlowMap["view"]>();
  readonly view = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onViewChange(e: CustomEvent<{ view: TcFlowMap["view"] }>) {
    e.preventDefault();
    this.view.set(e.detail.view);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/flow-map";
  import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";

  let { initial }: { initial: TcFlowMap["view"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let view = $derived(initial);
  let el: TcFlowMap;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      view = (e as CustomEvent<{ view: TcFlowMap["view"] }>).detail.view;
    };
    el.addEventListener("tc-view-change", on);
    return () => el.removeEventListener("tc-view-change", on);
  });
</script>

<tc-flow-map bind:this={el} {view}></tc-flow-map>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-flow-map")` returns a `TcFlowMap` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";`
- **React / Next.js:** Props: `import type { FlowMapProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof FlowMap>`. The element class, for refs: `import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcFlowMap["places"]` with `import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";`
- **Angular:** The directive types the template: `[places]` takes `TcFlowMap["places"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcFlowMap } from "@adamstavely/trenchcoat/flow-map";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the map's name |
| `view` | `ChartView` | The map or the table – controlled when given |
| `defaultView` | `ChartView` | The view on mount when `view` isn't controlled |
| `onViewChange` | `(view: ChartView) => void` | View table or View as chart was picked in the ⋮ menu |
| `onMarkHover` | `(event: ChartEvent \| null) => void` | The pointer or keyboard moved to a flow (null: off them) |
| `onMarkClick` | `(event: ChartEvent) => void` | A flow was clicked, or picked with Enter or Space |

*Renamed or hidden on the wrapper: `heading`, `view`, `currentPeriod`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map, then each place in turn |
| Arrow keys (on the map) | Move through every flow |
| Arrow keys (on a place) | Move through that place's flows, out then in |
| Home / End | The first or last flow |
| Enter / Space | Picks the flow (fires `tc-mark-click`) |
| Escape | Lets go of the flow – on a place, back to its list; pressed again, it's the page's |

### Screen readers

- The map is a group named by the heading, described in words: how many flows and places, and the three largest flows.
- A table of every flow – source, target, value – is always there; View table in the ⋮ menu shows it to everyone.
- Each place is a button named with its totals ("Harrow: 1 flow out, 420; 3 flows in, 270").
- Moving with the arrows announces each flow ("Harrow to Port Saltmere: 420, 1 of 4 for Harrow").
- The drawing is hidden; arrows' directions are also in the table and announcements.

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/chart/element, internal/flow-map-css, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/chart/element, internal/chart/period, internal/flow-map-css | Focus rings for keyboard users. |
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
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/chart/element, internal/popover, internal/flow-map-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 13.2 KB | 5.5 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.1 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/geo` · Shared Trenchcoat code | 2.5 KB | – |
| `internal/flow-map-css` · Shared Trenchcoat code | 2.2 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 1.0 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/map-kit` · Shared Trenchcoat code | 0.5 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/i18n` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 0.0 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **86.2 KB** | **28.6 KB** |
| With Lit – the first component on a page | 105.7 KB | 34.8 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.8 ms** | the gallery demo's data, 60 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of data replaced |
| First on the page | 10 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.8 ms | data: first render, 60 nodes; update 0.2 ms |
| 1,000 items | 1.0 ms | data: first render, 60 nodes; update 0.2 ms |

What it renders doesn't grow with data (tested to 1,000 items).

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

- One row per flow: `source`, `target` and `value`; rename the fields with the accessors. Sources and targets match a
  place's `id` or `name`. Rows naming an unknown place, or a place to itself, are left out and the summary says how
  many.
- Keep place names short – they sit beside the dots.

## Do and don't

### Do

- Keep to a few dozen flows; beyond that, show the largest and table the rest.
- Give `unit` and `format` so values read as amounts.

### Don't

- Straighten the arcs (`curvature="0"`) when flows go both ways.
- Draw flows between places that sit on top of each other – the arrows have nowhere to go.

## Related

- [Sankey Chart](sankey-chart.md) – How an amount flows between stages – nodes in columns by step, flows as bands as wide as their value, one node and its flows in the accent, a node's or flow's path lit on hover, and a table view
- [Chord Chart](chord-chart.md) – What a handful of groups exchange with each other – an arc per group sized by what it sends and receives, a ribbon per pair showing both directions, the largest group and its ribbons in the accent, and a table view
- [Symbol Map](symbol-map.md) – Symbols sized by value at places, shaped and coloured by category, with a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place.
- [Map Itinerary](map-itinerary.md) – A trip planned day by day – the days as tabs, each day's stops in order with times, kinds and travel between them, and the stops on a map drawn from their coordinates, the chosen day's route standing out and tiles loading only on request

## Changelog

- **New maps** on the chart base (⋮ menu, table view, CSV, SVG, alt text, locale), with a shared GeoJSON module (`internal/geo.ts`: projections, paths, centroids, neighbours for the arrow keys) – pages pass their own `regions`: - **[Choropleth Map](choropleth-map.md)** (`tc-choropleth-map`): regions shaded in steps by value (quantize, quantile or `thresholds`; sequential or diverging), a stepped legend, hatched no-data regions, the highest and lowest ranked beside the map, arrow keys between neighbouring regions and a selectable region (`tc-region-select`). - **[Symbol Map](symbol-map.md)** (`tc-symbol-map`): symbols sized by value at places, shaped and coloured by category, a size legend, overlapping symbols grouped into count bubbles, zoom and pan, and a detail card for the selected place (`tc-point-select`). - **[Flow Map](#)** (`tc-flow-map`): curved arrows between `places` as wide as their value, flows both ways side by side, and a place's flows listed with totals when it's pointed at or focused. - **[Tile Grid Map](tile-grid-map.md)** (`tc-tile-grid-map`): a value per region as equal-size square or hex tiles that keep the map's rough shape, a stepped scale, hatched no-data tiles, arrow keys by direction and a selectable region; `layout="us-states"` built in, or your own `{id, label, row, col}` grid.
- **New charts:** - **[Cohort Chart](cohort-chart.md)** (`tc-cohort-chart`): a retention grid – cohorts by periods since they started, shaded by the share still active (`metric="count"` for numbers), a size-weighted average row, ▲/▼ on the strongest and weakest cohorts and empty future cells. - **[Horizon Chart](horizon-chart.md)** (`tc-horizon-chart`): many time series as rows of folded bands above and below a baseline, a crosshair reading every row, sorting by latest or peak, and a canvas path for long data. - **[Box Plot](box-plot.md):** `variant="raincloud"` – half a density curve, a thin box and every value as a dot; `max-dots` thins large groups and says so. - Chart specs (`<tc-chart>`): `cohort`, `horizon`, `tilegrid`, `raincloud`, `choropleth`, `symbol-map` and `flow-map`.
