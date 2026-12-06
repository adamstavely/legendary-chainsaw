---
pattern: none
status: new
related: symbol-map, flow-map, heatmap, world-map
---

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

## When to use

- A rate or share that differs from place to place, where the pattern across the map matters: which side of the
  province lags, which districts cluster.
- Change from a baseline across regions, with a diverging scale round zero.

## When not to use

- Counts or amounts at places – big regions look important whatever their value; use [Symbol Map](#/symbol-map).
- Movement between places – use [Flow Map](#/flow-map).
- Values where two categories meet, with no geography – use [Heatmap](#/heatmap).
- Pointing out a continent, with no data – use [World Map](#/world-map).

## Anatomy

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

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map – one tab stop |
| Arrow keys | The first press picks the first (or last) region; then each moves to the neighbouring region that way |
| Home / End | The first or last region |
| Enter / Space | Selects the region, or clears it if it's selected (fires `tc-region-select` and `tc-mark-click`) |
| Escape | Lets go; pressed again, it's the page's |

## Screen readers

- The map is a group named by the heading, described in words: how many regions and steps, and the three highest and
  lowest.
- A table of every region with its step and value is always there for screen readers; View table in the ⋮ menu shows
  it to everyone. Regions with no value read "No data".
- Moving with the arrows announces the region, its value and its step ("Northmoor: 42% (37.6%–51.2%), 1 of 12").
- The drawing is hidden; nothing is said by colour alone – the legend writes each range, and no data is hatched as
  well as named.
- `altText` (`alt-text`) – your own sentence for the point the map makes. It's read before the summary.

## Content

- One row per region: `region` (a feature's id or name) and `value`; rename the fields with the accessors, and the
  features' id and name properties with `id-field` and `name-field`.
- Use rates and shares, not raw counts: a large region with a big count reads as more than it is.
- Pick 4 to 6 steps; with `thresholds`, round breaks people recognise (10, 25, 50).

## Do

- Say the unit (`unit`, `format`) so the legend's ranges read as amounts.
- Use a diverging scale only when the midpoint means something – zero change, the national average.

## Don't

- Shade a map whose regions differ hugely in size without the ranked list or table beside it.
- Leave missing regions out of `regions` – hatched "No data" says more than a hole.

## Example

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
