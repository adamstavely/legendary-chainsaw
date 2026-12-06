---
pattern: form
status: beta
related: model-picker
---

## Overview

A synchronized slider and numeric input.

**Ticks.** `ticks` draws marks under the track: `true` one per `step`, a number one every that many units (`ticks="0.5"`), or a list of stops `[{ value, label }]` with their words under them. Marks at or below the value are drawn in the accent colour. Past 101 marks none are drawn – they'd merge into a bar.

**Snap.** With `snap`, letting go of the slider lands on the nearest mark with a short settle (instant with reduced motion), and the arrow keys move from mark to mark. Stops that aren't on the `step` grid are still valid values. The number box still takes any value in range.

## When to use

Use this component to a synchronized slider and numeric input in an AI product's settings or setup workflow.

## When not to use

Use existing read-only run and output components when users only need to inspect results. Application callbacks are required for external operations.

## Keyboard

| Key | Does |
|---|---|
| ← ↓ / → ↑ | Change the slider by one step; with `snap` and marks, move to the previous or next mark |
| Home / End | Go to the lowest or highest value (with `snap`, the first or last mark) |
| Page Up / Page Down | Change the slider by a larger amount (native) |

The numeric field supports typing and native increment/decrement controls.

## Screen readers

Visible labels name native controls. The marks are drawn for the eye only (`aria-hidden`); when the value sits on a labelled stop the slider says its word as `aria-valuetext` ("Balanced"). Form panels group their controls under a heading and announce action results through a status region. Standard and Clean use the same semantics.

## Content

Give the control a visible label and a short description where the meaning needs explanation. Label stops with one short word each ("Precise", "Balanced", "Creative"); three to five is plenty. Use name for form submission. A secret field masks display, but its value remains available to the host application.

## Do

Use `snap` when only some values make sense, and label the stops. Keep values application-owned with value/onChange, or use defaultValue for local editing. Use disabled while settings cannot be changed. For long operations, honor the provided AbortSignal and reject failed operations so the component offers a retry.

## Don't

Don't draw a mark per step on a fine scale – pick `ticks` at a round interval. Don't treat client-side validation or policy previews as backend enforcement. Don't store credentials in exported configuration; reference application-managed credentials instead.

## Example

```html
<tc-slider-field id="temperature" label="Temperature" min="0" max="2" step="0.01" ticks="0.5" snap></tc-slider-field>

<script type="module">
  import "@adamstavely/trenchcoat/slider-field";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#temperature");
  el.value = 0.7;
  el.addEventListener("tc-value-change", (e) => console.log(e.detail.value));
</script>
```

```tsx
import { SliderField } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";
export function Example() { return <SliderField label="Temperature" defaultValue={0.7} min={0} max={2} step={0.01} ticks={0.5} snap />; }

export function Creativity() {
  return (
    <SliderField
      label="Creativity"
      defaultValue={1}
      min={0}
      max={2}
      step={1}
      snap
      ticks={[{ value: 0, label: "Precise" }, { value: 1, label: "Balanced" }, { value: 2, label: "Creative" }]}
    />
  );
}
```
