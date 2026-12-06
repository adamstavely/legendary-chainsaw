---
pattern: none
status: new
related: segmented-bar, reliance-gauge, usage-meter, slider-field
---

## Overview

One value against its range: a 270° dial, a half dial, a straight bar, or a 270° ring of tick marks lit up to the
value (`variant="ticks"`). The value is in big type in the middle, with
the band it falls in under it – “Warning”, in the band's colour with a mark. The bands themselves (normal, warning,
critical …) run round the outside with a tick between each, a target is a line across the dial, and `previous` adds
the change under it, coloured by whether it went the good way. A new value sweeps to its place; on the ticks ring the
marks light (or go out) one after another from the old value to the new. With `editable` it's a slider the user can
drag or move with the arrow keys – on every shape, the ticks ring included.

`variant="segments"` is one score made of weighted parts: a full ring cut into a segment per part (`parts`), each as
long as its weight and filled as far as its own value, with the parts' weighted average in the middle (and its band
word, and a `caption` such as “out of 100”). A row per part sits under the ring – its swatch, name, share of the whole
and value; pointing at a segment or its row, or focusing the row, isolates it, the other segments going quiet and the
middle reading that part. Enter or a click selects the part (`selected`, with a cancelable `tc-selected-change`); again, or
Escape, clears it.

`metrics` adds rows of plain facts under the dial – a label, a value and its change, coloured by whether it's good
news – and the element's children (the default slot) sit at the foot of the card. A share of a whole with a breakdown
beneath is a gauge with a `caption` and a split bar inside it:

```html
<tc-gauge label="Gap coverage" unit="%" value="61" caption="covered" tone="success">
  <tc-segmented-bar bare variant="thin" heading="Topics by coverage" sort="false" color-mode="categorical"></tc-segmented-bar>
</tc-gauge>
```

## When to use

- A reading against limits: a temperature, a pressure, a load, a fill level.
- A single figure on a dashboard where the band it's in matters more than the exact number.
- Setting a threshold by feel, with `editable`, where the bands give context.
- A progress-like reading on a dashboard tile, where the ticks ring reads at a glance and looks quieter than a solid
  arc.
- An overall score made of weighted parts – data quality, readiness, health – with `variant="segments"`.
- A share of a whole with its breakdown beneath – a gauge with a `caption` and a `tc-segmented-bar` in its default slot.

## When not to use

- A share of a whole on its own, where the parts matter more than the total – use `segmented-bar`.
- Whether trust in a model matches how it performs – use `reliance-gauge`.
- Usage against a quota or plan, with what's left – use `usage-meter`.
- Entering an exact number in a form – use `slider-field`.

## Anatomy

1. **Label** `.ui-gau__label` – what it measures, naming the meter
2. **Dial** `.ui-gau__svg` – the track and the fill to the value, for `arc` and `semicircle`
3. **Bands** `.ui-gau__band` – the bands round the outside, with `.ui-gau__tick` between them
4. **Target** `.ui-gau__target` – a line across the dial at `target`
5. **Value** `.ui-gau__value` – the value in big type
6. **Band** `.ui-gau__band-label` – the band the value is in, with a mark in its colour
7. **Ticks** `.ui-gau__ticks` – for `ticks`, the ring of `.ui-gau__mark`s, those up to the value lit (`data-on`)
8. **Bar** `.ui-gau__rail` – the track, fill, bands and target for `bar`
9. **Change** `.ui-gau__change` – the change since `previous`
10. **Target text** `.ui-gau__target-text` – the target's name and value
11. **Parts** `.ui-gau__part` – for `segments`, a segment per part: its track `.ui-gau__part-track` and its fill
    `.ui-gau__part-fill`
12. **Part rows** `.ui-gau__parts` – a `.ui-gau__row` per part: swatch, name, share of the whole and value
13. **Caption** `.ui-gau__caption` – the line under the reading
14. **Metrics** `.ui-gau__metrics` – a `.ui-gau__metric` per fact: label, value, unit and change

## Looks

Standard is a white card on a gray tray; Clean is one white card. The dial is the same in both. The fill takes the
current band's solid status colour (`--tc-gau-ink` without bands, from `tone`), and `size` sets the dial to 112, 168 or
216 px through `--tc-gau-dial`, which a page can also set directly. On the ticks ring the lit marks take the same
colour and the unlit ones the meter's track; `ticks` sets how many marks there are (2–120), and by default the count
fits `size` – about one per 8 px of ring, 25 at `sm`, 38 at `md` and 48 at `lg`. With reduced motion the marks change
at once.

The segments take the chart palette in turn (`--tc-chart-1` to `-6`), or each part's `color`; the parts not in focus
mix most of the way into the track. The default slot's content is padded to the card's inset and, in Standard, sits on
the card's colour at its foot.

## Keyboard

Only when `editable`, where it's one tab stop.

| Key | What it does |
|---|---|
| ← / ↓ | Lowers the value by `step` |
| → / ↑ | Raises the value by `step` |
| Page Down / Page Up | Lowers or raises it by ten steps |
| Home / End | Goes to `min` or `max` |

Pressing or dragging along the dial, the ticks ring or the bar sets the value too.

With `variant="segments"` the part rows are one tab stop (`editable` doesn't apply):

| Key | What it does |
|---|---|
| ↑ / ↓ / ← / → | Moves to the previous or next part, isolating it |
| Home / End | Moves to the first or last part |
| Enter / Space | Selects the part, or clears it if it's selected |
| Escape | Clears the selection |

## Screen readers

It's a `meter` – a `slider` when editable – named by its label, with `aria-valuemin`, `aria-valuemax` and
`aria-valuenow`, and the value read with its band: “72%, Warning”. The drawing and the big number repeat that, so
they're hidden; the change (“Up 4% from last time”) and the target (“Target 80%”) are plain text after it.
With `segments` the meter reads the weighted average (“81.3, Good”); the part rows are a group named “Parts”, each a
toggle button read with its name, share of the whole and value (“Accuracy 25% of the whole 80”), and selecting is
confirmed politely (“Selected Accuracy”). The metrics are a list of terms and values.

## Content

- Give each band a word that says what it means for the reader – “In range”, “Too warm” – not just a colour name.
- List bands from `min` upwards; each runs to its `to`, and the last one to `max`.
- Set `unit` – “%”, “°C”, “GB” – or `format` for anything else.
- Name when `previous` was with `previous-label`: “the last reading”, “last month”.
- Give parts short names and values in the gauge's range (0–100 by default); `weight` is how much each counts – the
  overall is their average weighted the same way, so `value` isn't set for segments.
- Keep `caption` to a word or two under the number: “covered”, “out of 100”.

## Do

- Set `good` when a change has a direction that's welcome, so the change is coloured.
- Use the bar for narrow spaces and lists; the dial where there's room for it to be the focus.
- Leave `ticks` unset unless the count means something (say, one mark per rack); the default keeps the marks evenly
  spaced at every size.
- Show the target when the reading is being held to one.

## Don't

- Don't use a gauge for a value without a meaningful range – a plain number reads better.
- Don't put several gauges in a row for things people need to compare – use a bar chart.
- Don't use colour alone for the band – keep the band's word.
- Don't set so many ticks on a small dial that they run together; the count is capped at 120.

## Example

```html
<tc-gauge id="freezer" label="Freezer B-3" unit="°C" min="-90" max="-60" value="-78" previous-label="the last reading" good="down"></tc-gauge>

<script type="module">
  import "@adamstavely/trenchcoat/gauge";
  import "@adamstavely/trenchcoat/tokens.css";

  const gauge = document.querySelector("#freezer");
  gauge.bands = [
    { to: -75, tone: "success", label: "In range" },
    { to: -68, tone: "warning", label: "Warming" },
    { to: -60, tone: "danger", label: "Too warm" },
  ];
  gauge.previous = -80;
  gauge.target = -70;
</script>
```

```tsx
import { useState } from "react";
import { Gauge, SegmentedBar } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function AlarmLevel() {
  const [value, setValue] = useState(-70);
  return <Gauge label="Alarm level" variant="bar" unit="°C" min={-90} max={-60} step={0.5} editable value={value} onValueChange={setValue} />;
}

export function DataQuality() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Gauge
      label="Data quality"
      variant="segments"
      caption="out of 100"
      parts={[
        { id: "complete", label: "Completeness", value: 91, weight: 4 },
        { id: "accurate", label: "Accuracy", value: 84, weight: 3 },
        { id: "fresh", label: "Freshness", value: 62, weight: 2 },
      ]}
      metrics={[{ label: "Records checked", value: 48210, change: "+2,140" }]}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}

export function GapCoverage() {
  return (
    <Gauge label="Gap coverage" unit="%" value={61} caption="covered" tone="success">
      <SegmentedBar bare variant="thin" title="Topics by coverage" sort={false} colorMode="categorical" data={[{ label: "Well covered", value: 5 }, { label: "Thin", value: 2 }]} />
    </Gauge>
  );
}

export function SequencerRun() {
  return <Gauge label="Sequencer run" description="Flow cell 2" variant="ticks" unit="%" value={64} target={80} targetLabel="Today's goal" />;
}
```
