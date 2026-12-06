<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Anomaly Card

**Data & charts** · New

One value outside its expected range – a cost spike or a quality drop – with the deviation in words, a chart of the expected band, the likely cause and the others, evidence, remedies, and Mark as expected with Undo

- **Element:** `<tc-anomaly-card>`
- **Size:** 47.5 KB gzip · 145.8 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/anomaly-card";` |
| React / Next.js | `import { AnomalyCard } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/anomaly-card";` · tags starting with tc- are custom elements |
| Angular | `import { AnomalyCard } from "@adamstavely/trenchcoat/angular/anomaly-card";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/anomaly-card";` |

## Example

The live example is in the gallery at `#/anomaly-card`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

One value that left its expected range, and what to do about it – a spend spike, a drop in a judge score, a latency
jump. A headline says how far off it went, in words – “$1,240 over expected on 14 Nov” – and a second line puts it in
numbers: “Spend was $1,640 against an expected $400 – 310% above”. Under it, a small line chart (a bare
`tc-line-chart`) with the normal range as a band and the expected value as a dashed line, summed up in a sentence and
switchable to a table. Then the likely cause and any others, the likeliest first – each with its share of the change,
how sure the link is, when it went live and a line on why; the evidence the page supplies (the costliest runs, quotes
from failing chats); where it clusters; and the actions: the page's remedies (“Roll back to v13”, “Set a limit”),
Investigate, and Mark as expected with Undo.

Nothing in it is about money or scores: `metric`, `format`, `unit` and `labels` give it the page's words.

### When to use

- An alert or admin page, when a metric jumps well outside its usual range – spend, quality, latency, error rate.
- A deviation someone has to look at and either act on or explain.

### When not to use

- A metric's trend over time with no single event to act on – use [Quality Trend](quality-trend.md) or [Line Chart](line-chart.md).
- Comparing before and after a change you made on purpose – use [Change Impact](change-impact.md).
- Capping a live run's spend – use [Budget Guard](budget-guard.md).
- Where one run's time and money went – use [Trace Waterfall](trace-waterfall.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Status** `.ui-anc__status` – Open, Expected or an action's status, as a mark and a word
2. **Headline** `.ui-anc__headline` – how far over or under expected, and when
3. **Chart** `.ui-anc__chart` – a bare line chart: the values, the normal band and the expected line
4. **Caption** `.ui-anc__caption` – the chart in a sentence, and Show as table
5. **Causes** `.ui-anc__causes` – what drove it, each with its share, confidence and note
6. **Evidence** `.ui-anc__evidence` – runs, requests or quotes, as buttons
7. **Where it clusters** `.ui-anc__chips` – topics or places with their share
8. **Actions** `.ui-anc__actions` – the remedies, Investigate and Mark as expected; a confirmation; or Undo

## Looks

Standard is a white card on a gray tray, with the header on the tray above it. Clean is one white card with the header
as its first row. The open status, the off-by percentage and the cause bars use the danger status colours; once the
card is marked as expected or an action has run, the pill goes quiet and the card folds to one line with Undo. The
first action is the primary button; an action with `tone: "danger"` has a red confirm button.

## Usage

### HTML

```html
<tc-anomaly-card id="spike" heading="Cost spike" metric="Spend" locale="en-US"></tc-anomaly-card>

<script type="module">
  import "@adamstavely/trenchcoat/anomaly-card";
  import "@adamstavely/trenchcoat/tokens.css";

  const spike = document.querySelector("#spike");
  const day = 86400000;
  const start = Date.UTC(2026, 10, 8);
  spike.format = { style: "currency", currency: "USD", maximumFractionDigits: 0 };
  spike.labels = { chart: "Daily spend", share: "of the extra cost" };
  spike.series = [410, 395, 420, 388, 402, 1640].map((value, i) => ({ at: start + i * day, value, expected: 400, low: 340, high: 460 }));
  spike.causes = [
    { id: "invoice", kind: "Agent", name: "Invoice matcher", share: 0.78, note: "Retried every invoice after a parser change" },
    { id: "large-1", kind: "Model", name: "large-1", share: 0.22 },
  ];
  spike.evidence = [{ id: "r1", label: "Run 8f2c · Invoice matcher", detail: "412k tokens · 6 retries", value: 38 }];
  spike.actions = [{ id: "limit", label: "Set a limit on Invoice matcher" }];
  spike.addEventListener("tc-action", (e) => console.log(e.detail.id, e.detail.target?.name));
</script>
```

### React / Next.js

```tsx
import { AnomalyCard, type AnomalyAction, type AnomalyCause, type AnomalyPoint } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const at = Date.UTC(2026, 10, 3);
const series: AnomalyPoint[] = Array.from({ length: 10 }, (_, i) => ({ at: at + (i - 5) * 86400000, value: i < 5 ? 4.4 : 3.8, expected: 4.4 }));
const causes: AnomalyCause[] = [{ id: "v14", kind: "Prompt", name: "Prompt v13 → v14", at, confidence: "high" }];
const actions: AnomalyAction[] = [
  { id: "rollback", label: "Roll back to v13", status: "rolled-back", done: "Live chats are back on v13.", confirm: { items: ["The instructions go back to v13"] } },
];

export function Drop() {
  return (
    <AnomalyCard
      title="Quality drop"
      metric="Correctness"
      at={at}
      series={series}
      causes={causes}
      actions={actions}
      statusLabels={{ "rolled-back": "Rolled back to v13" }}
      onAction={(id) => console.log(id)}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/anomaly-card";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

defineProps<{ series: TcAnomalyCard["series"]; format: TcAnomalyCard["format"] }>();
const onStatusChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-anomaly-card :series="series" :format="format" @tc-status-change="onStatusChange"></tc-anomaly-card>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { AnomalyCard } from "@adamstavely/trenchcoat/angular/anomaly-card";
import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

@Component({
  selector: "app-anomaly-card-example",
  imports: [AnomalyCard],
  template: `<tc-anomaly-card [series]="series()" [format]="format()" (tc-status-change)="onStatusChange($event)"></tc-anomaly-card>`,
})
export class AnomalyCardExample {
  readonly series = input.required<TcAnomalyCard["series"]>();
  readonly format = input.required<TcAnomalyCard["format"]>();
  onStatusChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/anomaly-card";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

  let { series, format }: { series: TcAnomalyCard["series"]; format: TcAnomalyCard["format"] } = $props();
  let el: TcAnomalyCard;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-status-change", on);
    return () => el.removeEventListener("tc-status-change", on);
  });
</script>

<tc-anomaly-card bind:this={el} {series} {format}></tc-anomaly-card>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Anomaly"` | The heading |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading – the workspace, "1,284 chats scored" |
| `metric` | `metric` | `string` | `"It"` | What's measured, starting the line under the headline – "Spend", "Correctness" |
| `series` | – | `AnomalyPoint[]` | `[]` | The values round the anomaly, oldest first |
| `at` | `at` | `number \| undefined` | `undefined` | The anomaly's point, epoch ms; by default the one furthest from what was expected |
| `format` | – | `Intl.NumberFormatOptions \| ((value: number) => string) \| undefined` | `undefined` | How values read: Intl.NumberFormat options ({ style: "currency", currency: "USD" }) or a function |
| `unit` | `unit` | `string` | `""` | Written after each value – " ms" |
| `causes` | – | `AnomalyCause[]` | `[]` | What drove it, the likeliest first |
| `evidence` | – | `AnomalyEvidence[]` | `[]` | Runs, requests or failing chats that point to the cause |
| `segments` | – | `AnomalySegment[]` | `[]` | Where it clusters – topics, regions – with their share |
| `actions` | – | `AnomalyAction[]` | `[]` | The remedies, the main one first – "Roll back to v13", "Set a limit" |
| `status` | `status` | `AnomalyStatus` | `"open"` | "open", "expected" or an action's status. Changed by the card unless a tc-status-change listener calls preventDefault() |
| `statusLabels` | – | `Record<string, string>` | `{}` | The words for each status, merged over defaultAnomalyStatusLabels |
| `labels` | – | `Partial<AnomalyLabels>` | `{}` | The card's words, merged over defaultAnomalyLabels |
| `locale` | `locale` | `string \| undefined` | `undefined` | The language for numbers and dates, e.g. "en-GB"; by default the browser's |
| `timeZone` | `time-zone` | `string` | `"UTC"` | The time zone dates are read in |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-status-change` | – | Yes | Marked as expected, moved by an action, or back to open ({ status }: AnomalyStatusChange); cancelable – prevented, `status` stays as it was |
| `tc-action` | – | Yes | An action was pressed, or confirmed when it asks first ({ id, action, target }: AnomalyActionEvent); cancelable – prevented, the confirmation stays and `status` doesn't move |
| `tc-investigate` | – | No | Investigate was pressed ({ target }: AnomalyTarget) |
| `tc-evidence-open` | – | No | An evidence row was opened ({ id, evidence }: AnomalyEvidenceOpen) |

#### Design tokens it reads (65)

`--tc-accent-text`, `--tc-action-danger-bg`, `--tc-action-danger-bg-hover`, `--tc-action-danger-fg`, `--tc-action-primary-bg`, `--tc-action-primary-bg-hover`, `--tc-action-primary-fg`, `--tc-action-primary-shadow`, `--tc-border-default`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-control-h-sm`, `--tc-divider`, `--tc-duration-fast`, `--tc-ease-standard`, `--tc-fill-subtle`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-sans`, `--tc-font-size-2xs`, `--tc-font-size-lg`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-font-weight-regular`, `--tc-font-weight-semibold`, `--tc-font-weight-strong`, `--tc-hairline`, `--tc-line-height-normal`, `--tc-line-height-snug`, `--tc-meter-h`, `--tc-meter-radius`, `--tc-meter-track`, `--tc-pill-font-size`, `--tc-pill-font-weight`, `--tc-pill-h`, `--tc-pill-px`, `--tc-pill-radius`, `--tc-radius-full`, `--tc-radius-md`, `--tc-radius-sm`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-4`, `--tc-space-6`, `--tc-status-danger-bg`, `--tc-status-danger-fg`, `--tc-status-danger-solid`, `--tc-status-warning-bg`, `--tc-status-warning-fg`, `--tc-surface-on-tray`, `--tc-surface-raised`, `--tc-surface-tray`, `--tc-text-muted`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-text-strong`, `--tc-tracking-caps`, `--tc-tray-inset`, `--tc-tray-radius`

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
| `series` | `el.series = …;` | `<… series={…} />` | `<tc-anomaly-card :series="…">` | `<tc-anomaly-card [series]="…">` | `<tc-anomaly-card {series}>` |
| `format` | `el.format = …;` | `<… format={…} />` | `<tc-anomaly-card :format="…">` | `<tc-anomaly-card [format]="…">` | `<tc-anomaly-card {format}>` |
| `causes` | `el.causes = …;` | `<… causes={…} />` | `<tc-anomaly-card :causes="…">` | `<tc-anomaly-card [causes]="…">` | `<tc-anomaly-card {causes}>` |
| `evidence` | `el.evidence = …;` | `<… evidence={…} />` | `<tc-anomaly-card :evidence="…">` | `<tc-anomaly-card [evidence]="…">` | `<tc-anomaly-card {evidence}>` |
| `segments` | `el.segments = …;` | `<… segments={…} />` | `<tc-anomaly-card :segments="…">` | `<tc-anomaly-card [segments]="…">` | `<tc-anomaly-card {segments}>` |
| `actions` | `el.actions = …;` | `<… actions={…} />` | `<tc-anomaly-card :actions="…">` | `<tc-anomaly-card [actions]="…">` | `<tc-anomaly-card {actions}>` |
| `statusLabels` | `el.statusLabels = …;` | `<… statusLabels={…} />` | `<tc-anomaly-card :statusLabels="…">` | `<tc-anomaly-card [statusLabels]="…">` | `<tc-anomaly-card {statusLabels}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-anomaly-card :labels="…">` | `<tc-anomaly-card [labels]="…">` | `<tc-anomaly-card {labels}>` |

*Also attributes: `heading`, `description`, `metric`, `at`, `unit`, `status`, `locale`, `time-zone` and 1 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-status-change` | Yes | `el.addEventListener("tc-status-change", (e) => …)` | `ref.current.addEventListener("tc-status-change", …)` | `@tc-status-change="…"` | `(tc-status-change)="…($event)"` | `el.addEventListener("tc-status-change", …)` |
| `tc-action` | Yes | `el.addEventListener("tc-action", (e) => …)` | `onAction={…}` | `@tc-action="…"` | `(tc-action)="…($event)"` | `el.addEventListener("tc-action", …)` |
| `tc-investigate` | No | `el.addEventListener("tc-investigate", (e) => …)` | `onInvestigate={…}` | `@tc-investigate="…"` | `(tc-investigate)="…($event)"` | `el.addEventListener("tc-investigate", …)` |
| `tc-evidence-open` | No | `el.addEventListener("tc-evidence-open", (e) => …)` | `onEvidenceOpen={…}` | `@tc-evidence-open="…"` | `(tc-evidence-open)="…($event)"` | `el.addEventListener("tc-evidence-open", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `status` itself unless a listener calls `preventDefault()` on `tc-status-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-anomaly-card id="anomaly-card"></tc-anomaly-card>

<script type="module">
  import "@adamstavely/trenchcoat/anomaly-card";

  const el = document.querySelector("#anomaly-card");
  el.addEventListener("tc-status-change", (e) => {
    e.preventDefault(); // the element keeps its status…
    if (allowed(e.detail.status)) el.status = e.detail.status; // …until the app sets it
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
import "@adamstavely/trenchcoat/anomaly-card";
import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

const props = defineProps<{ initial: TcAnomalyCard["status"] }>();
const status = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onStatusChange = (e: CustomEvent<{ status: TcAnomalyCard["status"] }>) => {
  e.preventDefault();
  status.value = e.detail.status;
};
</script>

<template>
  <tc-anomaly-card :status="status" @tc-status-change="onStatusChange"></tc-anomaly-card>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { AnomalyCard } from "@adamstavely/trenchcoat/angular/anomaly-card";
import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

@Component({
  selector: "app-controlled-anomaly-card",
  imports: [AnomalyCard],
  template: `<tc-anomaly-card [status]="status()" (tc-status-change)="onStatusChange($event)"></tc-anomaly-card>`,
})
export class ControlledAnomalyCard {
  readonly initial = input.required<TcAnomalyCard["status"]>();
  readonly status = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onStatusChange(e: CustomEvent<{ status: TcAnomalyCard["status"] }>) {
    e.preventDefault();
    this.status.set(e.detail.status);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/anomaly-card";
  import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";

  let { initial }: { initial: TcAnomalyCard["status"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let status = $derived(initial);
  let el: TcAnomalyCard;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      status = (e as CustomEvent<{ status: TcAnomalyCard["status"] }>).detail.status;
    };
    el.addEventListener("tc-status-change", on);
    return () => el.removeEventListener("tc-status-change", on);
  });
</script>

<tc-anomaly-card bind:this={el} {status}></tc-anomaly-card>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-anomaly-card")` returns a `TcAnomalyCard` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";`
- **React / Next.js:** Props: `import type { AnomalyCardProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof AnomalyCard>`. The element class, for refs: `import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcAnomalyCard["series"]` with `import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";`
- **Angular:** The directive types the template: `[series]` takes `TcAnomalyCard["series"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcAnomalyCard } from "@adamstavely/trenchcoat/anomaly-card";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading |
| `status` | `AnomalyStatus` | "open", "expected" or an action's status – controlled when given |
| `defaultStatus` | `AnomalyStatus` | The status on mount, when `status` isn't controlled |
| `onStatusChange` | `(status: AnomalyStatus) => void` | Marked as expected, moved by an action, or back to open |
| `onAction` | `(id: string, action: AnomalyAction, target: AnomalyCause \| null) => boolean \| void` | An action was pressed, or confirmed when it asks first, with the likely cause; return false to keep the card as it is |
| `onInvestigate` | `(target: AnomalyCause \| null) => void` | Investigate was pressed, for the likely cause |
| `onEvidenceOpen` | `(id: string, evidence: AnomalyEvidence) => void` | An evidence row was opened |

*Renamed or hidden on the wrapper: `heading`, `status`, `children`*

## Accessibility

Follows the WAI-ARIA [Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

### Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the chart, Show as table, the evidence rows and the actions |
| Arrow keys | On the chart: step along the values, each read aloud |
| Enter / Space | Presses the focused button |
| Escape | In a confirmation: cancels it, with focus back on its action |

An action that asks first moves focus to its confirm button. After Mark as expected or a confirmed action, focus moves
to Undo; after Undo, back to the button that closed the card.

### Screen readers

The chart is a group named by `labels.chart`, read point by point from the keyboard; its caption also says what it
shows: “Daily spend from 1 Nov to 14 Nov. Usually $340–$470; on 14 Nov it was $1,640.” Show as table is a toggle button
(`aria-pressed`) that puts a real table in the chart's place. Causes, evidence and where it clusters are lists under
their own headings; a segment's share is read with `labels.segmentShare` (“46% of failing chats”). A confirmation is a
group named by its question. A status change is confirmed politely with the status's label.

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/chart/element, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself, internal/chart/element | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/chart/element, internal/chart/period, internal/kit | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/chart/element, internal/chart/period | – |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/chart/accessor | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | internal/chart/element, internal/chart/png-export | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/chart/element, internal/chart/xy, internal/base, internal/chart/annotations, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/chart/element, internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/chart/element | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | internal/chart/element | Scrollbars keep the browser's default width. |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/chart/element, internal/card-head, internal/kit, internal/popover, internal/chart/brush, internal/chart/annotations, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 24.6 KB | 7.0 KB |
| Lit · the library every element is built on, the parts it uses | 18.8 KB | – |
| `internal/chart/element` · Shared Trenchcoat code | 29.3 KB | – |
| `internal/chart/xy` · Shared Trenchcoat code | 24.3 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/chart/annotations` · Shared Trenchcoat code | 7.6 KB | – |
| `internal/chart/motion` · Shared Trenchcoat code | 5.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/chart/brush` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/period` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/chart/svg-export` · Shared Trenchcoat code | 3.1 KB | – |
| `internal/chart/series` · Shared Trenchcoat code | 2.5 KB | – |
| `internal/chart/scale` · Shared Trenchcoat code | 2.4 KB | – |
| `internal/chart/format` · Shared Trenchcoat code | 2.4 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chart/motion-controller` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/chart/text` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/chart/png-export` · Shared Trenchcoat code | 1.6 KB | – |
| `internal/chart/axis` · Shared Trenchcoat code | 1.4 KB | – |
| `internal/chart/geometry` · Shared Trenchcoat code | 1.4 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/stack` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/chart/live` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/chart/accessor` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/anomaly` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/chart/reference` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/chart/parse` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/csv` · Shared Trenchcoat code | 0.7 KB | – |
| `internal/chart/highlight` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/chart/lazy` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.2 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| [line-chart](line-chart.md) · Element it renders | 2.2 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **145.8 KB** | **47.8 KB** |
| With Lit – the first component on a page | 164.9 KB | 53.9 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **2.6 ms** | the gallery demo's data, 129 DOM nodes – to layout, median of 7 |
| Typical update | **1.6 ms** | one item of series replaced |
| First on the page | 7.9 ms | default properties; includes adding its CSS to the document |
| 100 items | 3.4 ms | series: first render, 129 nodes; update 1.2 ms |
| 1,000 items | 2.5 ms | series: first render, 129 nodes; update 1.3 ms |

What it renders doesn't grow with series (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **60 frames/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (internal/chart/motion – subscribeTick), `requestAnimationFrame` (internal/chart/motion – loop), `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController), `setTimeout` (internal/chart/png-export – saveBlob), `setTimeout` (internal/csv – saveText), `setTimeout` (internal/chart/live – LiveVoice).
- 1 infinite CSS animation.
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver` (internal/chart/element – TcChartElement), `IntersectionObserver` (internal/chart/element – TcChartElement), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Listens on the page: `document pointerdown` (internal/chart/element – TcChartElement).
- Reads the clock: `performance.now()` (internal/chart/motion-controller – clock).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Give two weeks or so of `series` round the anomaly, each with `low` and `high` for the band, or `expected` alone.
- Set `metric`, `labels.chart` and `labels.share` in the page's words – “Spend”, “Daily spend”, “of the extra cost”.
- Put the likeliest cause first; shares are of the change, not the whole value.
- Write an action's `label` with its target – “Roll back to v13”, “Set a limit on Invoice matcher” – and give an
  irreversible one a `confirm` that lists what it does.

## Do and don't

### Do

- Say why in a cause's `note` – “Retried every invoice up to 6 times after Thursday's parser change”.
- Use `done` to say what an action left behind – “Live chats are back on v13.”

### Don't

- Don't show an anomaly without the normal range or an expected value – that's what makes it read as one.
- Don't use it for slow drift; it's for one point or a few.

## Related

- [Line Chart](line-chart.md) – Values over time as lines – one emphasised against quiet others or each in its own ink – with names at their ends, reference lines and the nearest point read across every series
- [Quality Trend](quality-trend.md) – Judge scores on live chats day by day – a line per criterion with a band from its sample size, the changes pinned on the time axis, a sentence saying what moved since the latest one, a 7 / 30 / 90-day switch, criterion toggles and a table view
- [Change Impact](change-impact.md) – Did a change make the agent better or worse – before against after per judge criterion as a dumbbell, the difference and a verdict in words (Better, likely · No clear change · Worse, likely) from the counts, cost and latency, sample sizes, a summing-up line and a segment switch
- [Budget Guard](budget-guard.md) – Spend and token limits for a live run – progress against the cap, a warning as it nears it, a hard stop at it, and raising the cap right from the warning
- [Trace Waterfall](trace-waterfall.md) – Where the time and money of an agent run go – every LLM call, tool call and sub-agent as a bar on a live timeline, with tokens and cost per step, the slowest call marked and branches that fold into their parent

## Changelog

- **[Anomaly Card](#)** (`tc-anomaly-card`) covers a cost spike and a quality drop: what moved against the expected band, the likely causes, evidence, a remedy and dismiss-as-expected with Undo.
