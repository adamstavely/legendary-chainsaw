---
pattern: none
status: new
related: sankey-chart, chord-chart, symbol-map, map-itinerary
---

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

## When to use

- How much moves between places, where the places' positions matter: which towns feed the port, which depots supply
  which stores.
- Flows both ways between the same places, read side by side.

## When not to use

- Flows through stages, where position on a map doesn't matter – use [Sankey Chart](#/sankey-chart).
- Exchanges both ways between groups, with no geography – use [Chord Chart](#/chord-chart).
- Amounts at places, not between them – use [Symbol Map](#/symbol-map).
- One route through stops in order – use [Map Itinerary](#/map-itinerary).

## Anatomy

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

## Keyboard

| Key | Does |
| --- | --- |
| Tab | Reaches the map, then each place in turn |
| Arrow keys (on the map) | Move through every flow |
| Arrow keys (on a place) | Move through that place's flows, out then in |
| Home / End | The first or last flow |
| Enter / Space | Picks the flow (fires `tc-mark-click`) |
| Escape | Lets go of the flow – on a place, back to its list; pressed again, it's the page's |

## Screen readers

- The map is a group named by the heading, described in words: how many flows and places, and the three largest flows.
- A table of every flow – source, target, value – is always there; View table in the ⋮ menu shows it to everyone.
- Each place is a button named with its totals ("Harrow: 1 flow out, 420; 3 flows in, 270").
- Moving with the arrows announces each flow ("Harrow to Port Saltmere: 420, 1 of 4 for Harrow").
- The drawing is hidden; arrows' directions are also in the table and announcements.

## Content

- One row per flow: `source`, `target` and `value`; rename the fields with the accessors. Sources and targets match a
  place's `id` or `name`. Rows naming an unknown place, or a place to itself, are left out and the summary says how
  many.
- Keep place names short – they sit beside the dots.

## Do

- Keep to a few dozen flows; beyond that, show the largest and table the rest.
- Give `unit` and `format` so values read as amounts.

## Don't

- Straighten the arcs (`curvature="0"`) when flows go both ways.
- Draw flows between places that sit on top of each other – the arrows have nowhere to go.

## Example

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
