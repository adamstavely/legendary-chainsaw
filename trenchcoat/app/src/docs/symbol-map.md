---
pattern: none
status: new
related: choropleth-map, flow-map, bubble-chart, geo-location
---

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

## When to use

- Amounts at places, where where they are matters: people per town, outages per site, sales per store.
- Places of a few kinds on one map, told apart by shape.

## When not to use

- A rate across regions that cover the whole map – use [Choropleth Map](#/choropleth-map).
- Movement between places – use [Flow Map](#/flow-map).
- Three measures with no geography – use [Bubble Chart](#/bubble-chart).
- One place and its coordinates – use [Geo Location](#/geo-location).

## Anatomy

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

## Keyboard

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

## Screen readers

- The map is a group named by the heading, described in words: how many places and categories, and the three largest.
- A table of every symbol with its category and value is always there; View table in the ⋮ menu shows it to everyone.
  Download as CSV adds latitude and longitude.
- Moving with the arrows announces the name, category and value; a symbol in a bubble says so ("in a group of 2 –
  Enter zooms in").
- The card is a labelled section; its close button is named for the place ("Close Kestrel").
- Shapes and names tell categories apart, never colour alone.

## Content

- One row per place: `name`, `lat`, `lon`, `value`, and optionally `category`, or `region` in place of lat and lon.
  Rename the fields with the accessors.
- Names are the keys `selected` uses – keep them unique, or the second "Harrow" is "Harrow (2)".
- Six categories at most; beyond that, shapes repeat.

## Do

- Size by amounts (people, incidents) – the area adds up the way the numbers do.
- Give a `unit` so the size legend reads as amounts.

## Don't

- Size by a rate; shade regions with a choropleth instead.
- Turn off clustering on a crowded map – overlapping symbols hide each other.

## Example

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
