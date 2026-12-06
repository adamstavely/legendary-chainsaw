---
pattern: none
status: new
related: heatmap, waffle-chart, bar-chart, box-plot
---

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

## When to use

- A value per state, district or region where every region matters equally: partner labs per state, field stations per
  district.
- Comparing regions at a glance when some are too small to see on a real map.

## When not to use

- Exact shapes, borders or distances matter – use a real map.
- Exact values matter more than where the regions are – use [Bar Chart](#/bar-chart).
- Values where two categories meet – use [Heatmap](#/heatmap).

## Anatomy

1. **Header** `.tc-head` – the icon, heading and description, the legend, and the ⋮ Chart options menu (View table,
   Download as CSV, Download as SVG)
2. **Legend** `.ui-tgm__legend` – the lowest value, a swatch for each step, the highest value, and No data when a region
   has none
3. **Tile** `.ui-tgm__tile` – one per region, shaded by its step; hatched with no data; outlined when selected
4. **Code** `.ui-tgm__code` – the region's id on its tile
5. **Value** `.ui-tgm__value` – under the code, when the tile is large enough
6. **Tooltip** `.tc-chart__tip` – the region's full name and value

## Looks

Clean: one white card with the header, legend included, as its first row; `bare` drops the card, for a map inside
another component. The shades mix `--tc-tgm-ink` (the first chart ink) into `--tc-tgm-track`; codes and values on the
darker steps switch to `--tc-text-on-accent`. `still` (or the system's reduced-motion setting) draws everything at once.

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map – one tab stop |
| Arrow keys | The first press starts on the first tile (← or ↑ on the last); after that, move to the nearest tile in that direction (nothing that way, they stay) |
| Home / End | The first or last tile, in reading order |
| Enter / Space | Selects the tile, or clears it if it was selected (fires `tc-region-select` and `tc-mark-click`) |
| Escape | Lets go of the tile; pressed again, it's the page's |

## Screen readers

- The map is a group named by the heading, described in words: how many regions, the highest and lowest, and how many
  have no data.
- A table of every region and its value is always there for screen readers; View table in the ⋮ menu shows it to
  everyone. No data is written out, not left blank.
- Moving with the arrows announces the region by its full name ("California: 42, 5 of 51"); selecting one announces
  "California, selected".
- The drawing itself is hidden, and the shades are never the only way to read a value.
- `altText` (`alt-text`) – your own sentence for the point the map makes, read before the summary.

## Content

- Use ids short enough to fit a tile – two or three letters.
- Keep a custom layout's rows and columns close to the real map, so people can find their region.
- Give `unit` rather than baking it into the values; rename the map's words through `mapLabels`.

## Do

- Say in the description what's counted and when.
- Leave regions with no data out of `data`, so they're hatched rather than shown as zero.

## Don't

- Use it for values that need a precise comparison – the steps group close values together.
- Give a custom layout two tiles at the same row and column.

## Example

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
