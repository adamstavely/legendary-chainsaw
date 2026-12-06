<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Threat Model

**Trust & calibration** · New

a data-flow diagram of an AI feature with trust boundaries, personal-data and secret marks, and STRIDE threats as numbered badges and a filterable list

- **Element:** `<tc-threat-model>`
- **Size:** 10.8 KB gzip · 37.1 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/threat-model";` |
| React / Next.js | `import { ThreatModel } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/threat-model";` · tags starting with tc- are custom elements |
| Angular | `import { ThreatModel } from "@adamstavely/trenchcoat/angular/threat-model";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/threat-model";` |

## Example

The live example is in the gallery at `#/threat-model`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A data-flow diagram of an AI feature with its trust boundaries, and the threats found in it:
- **Elements** are the parts of the feature: actors, processes, data stores, external services and models. Each is a
  box whose shape and a word say its kind. They sit inside **trust boundaries**, dashed zones with a name, such as
  "Institute app" or "Third parties".
- **Flows** are arrows between elements, labelled with what moves. A flow that carries personal data or secrets is
  marked "Personal" or "Secret", and a flow that crosses a trust boundary gets a crossing mark and a heavier line.
- **Threats** are STRIDE findings – spoofing, tampering, repudiation, information disclosure, denial of service and
  elevation of privilege – each with a severity and a status (open, mitigated or accepted). They're numbered badges on
  what they threaten and a list beside the diagram.

Pick a threat in the list and its target lights up on the diagram, with the mitigation under it. Filter the list,
and the badges, by status. Press Enter on an element or a flow to list only its threats. The list is the accessible
primary view; the diagram says the same things in another form. In a narrow card the list comes first and the
diagram scrolls sideways under it.

### When to use

- Reviewing the security and privacy of an AI feature before launch: where its data goes, who it trusts and what can
  go wrong at each step.
- Tracking threats from a threat-modelling session through to mitigation.
- Showing an auditor or a data-protection officer where personal data leaves your boundary.

### When not to use

- Where one AI output came from – use [Lineage Graph](lineage-graph.md).
- A list of risks with no system to draw – use [Risk Register](risk-register.md).
- What a policy allows for each kind of data – use [Data handling policy](data-handling-policy.md).
- Which tools an agent may call – use [Tool Permissions](tool-permissions.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Filters** `.ui-tmod__filters` – All, Open, Mitigated, Accepted, with counts
2. **Threat** `.ui-tmod__threat` – the number, the threat, its STRIDE category, severity, status and target
3. **Mitigation** `.ui-tmod__mitigation` – what's done about the picked threat, or why it's accepted
4. **Boundary** `.ui-tmod__zone` – a dashed trust boundary, named by `.ui-tmod__zone-label`
5. **Element** `.ui-tmod__node` – an actor, process, data store, external service or model
6. **Flow** `.ui-tmod__flow` – what moves, on its arrow `.ui-tmod__line`
7. **Mark** `.ui-tmod__mark` – Personal, Secret, or the boundary crossing
8. **Badge** `.ui-tmod__badge` – a threat's number on what it threatens
9. **Legend** `.ui-tmod__legend` – what the dashes and marks mean

## Looks

One look, Clean: a white card with the header as its first row. The diagram sits on a sunken panel, and the list is
beside it. Set these on the element to change the colours and the list's width: `--tc-threat-model-zone` (boundary
dashes), `--tc-threat-model-line` (arrows), `--tc-threat-model-lit` (the picked threat's target) and
`--tc-threat-model-list-w`.

## Usage

### HTML

```html
<tc-threat-model id="model" heading="Threat model"></tc-threat-model>

<script type="module">
  import "@adamstavely/trenchcoat/threat-model";
  import "@adamstavely/trenchcoat/tokens.css";

  const model = document.querySelector("#model");
  model.boundaries = [{ id: "app", label: "Institute app" }, { id: "vendor", label: "Third parties" }];
  model.elements = [
    { id: "user", kind: "actor", label: "Researcher" },
    { id: "api", kind: "process", label: "Upload API", boundary: "app" },
    { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor" },
  ];
  model.flows = [
    { id: "f1", from: "user", to: "api", label: "Upload", data: ["personal"] },
    { id: "f2", from: "api", to: "llm", label: "Prompt", data: ["personal"] },
  ];
  model.threats = [
    { id: "t1", target: "f2", category: "I", title: "Manuscripts reach the provider", severity: "critical", status: "open" },
  ];
  model.addEventListener("tc-selected-change", (e) => console.log(e.detail.selected));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { ThreatModel, type Threat, type ThreatElement, type ThreatFlow } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const elements: ThreatElement[] = [
  { id: "api", kind: "process", label: "Upload API", boundary: "app" },
  { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor" },
];
const flows: ThreatFlow[] = [{ id: "f1", from: "api", to: "llm", label: "Prompt", data: ["personal"] }];
const threats: Threat[] = [{ id: "t1", target: "f1", category: "I", title: "Manuscripts reach the provider", severity: "critical", status: "open" }];

export function Model() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <ThreatModel
      title="Threat model"
      boundaries={[{ id: "app", label: "Institute app" }, { id: "vendor", label: "Third parties" }]}
      elements={elements}
      flows={flows}
      threats={threats}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/threat-model";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

defineProps<{ elements: TcThreatModel["elements"]; boundaries: TcThreatModel["boundaries"] }>();
const onSelectedChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-threat-model :elements="elements" :boundaries="boundaries" @tc-selected-change="onSelectedChange"></tc-threat-model>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { ThreatModel } from "@adamstavely/trenchcoat/angular/threat-model";
import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

@Component({
  selector: "app-threat-model-example",
  imports: [ThreatModel],
  template: `<tc-threat-model [elements]="elements()" [boundaries]="boundaries()" (tc-selected-change)="onSelectedChange($event)"></tc-threat-model>`,
})
export class ThreatModelExample {
  readonly elements = input.required<TcThreatModel["elements"]>();
  readonly boundaries = input.required<TcThreatModel["boundaries"]>();
  onSelectedChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/threat-model";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

  let { elements, boundaries }: { elements: TcThreatModel["elements"]; boundaries: TcThreatModel["boundaries"] } = $props();
  let el: TcThreatModel;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-selected-change", on);
    return () => el.removeEventListener("tc-selected-change", on);
  });
</script>

<tc-threat-model bind:this={el} {elements} {boundaries}></tc-threat-model>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Threat model"` | The card's title |
| `description` | `description` | `string` | `""` | A quiet line under the title – what's modelled |
| `elements` | – | `ThreatElement[]` | `[]` | The diagram's elements – actors, processes, data stores, external services and models |
| `boundaries` | – | `ThreatBoundary[]` | `[]` | The trust boundaries, drawn as dashed zones round their elements |
| `flows` | – | `ThreatFlow[]` | `[]` | The data flows between elements |
| `threats` | – | `Threat[]` | `[]` | The threats, numbered in this order |
| `selected` | `selected` | `string \| null` | `null` | The picked threat's id: its target lights up on the diagram |
| `statusFilter` | `status-filter` | `ThreatStatusFilter` | `"all"` | Which threats the list and the badges show, by status |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-selected-change` | – | Yes | – a threat was picked or cleared; detail ThreatSelectedChangeDetail `{ selected, threat }`; cancelable |
| `tc-status-filter-change` | – | Yes | – the status filter changed; detail ThreatStatusFilterChangeDetail `{ statusFilter }`; cancelable |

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
| `elements` | `el.elements = …;` | `<… elements={…} />` | `<tc-threat-model :elements="…">` | `<tc-threat-model [elements]="…">` | `<tc-threat-model {elements}>` |
| `boundaries` | `el.boundaries = …;` | `<… boundaries={…} />` | `<tc-threat-model :boundaries="…">` | `<tc-threat-model [boundaries]="…">` | `<tc-threat-model {boundaries}>` |
| `flows` | `el.flows = …;` | `<… flows={…} />` | `<tc-threat-model :flows="…">` | `<tc-threat-model [flows]="…">` | `<tc-threat-model {flows}>` |
| `threats` | `el.threats = …;` | `<… threats={…} />` | `<tc-threat-model :threats="…">` | `<tc-threat-model [threats]="…">` | `<tc-threat-model {threats}>` |

*Also attributes: `heading`, `description`, `selected`, `status-filter`, `hide-icon` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-selected-change` | Yes | `el.addEventListener("tc-selected-change", (e) => …)` | `ref.current.addEventListener("tc-selected-change", …)` | `@tc-selected-change="…"` | `(tc-selected-change)="…($event)"` | `el.addEventListener("tc-selected-change", …)` |
| `tc-status-filter-change` | Yes | `el.addEventListener("tc-status-filter-change", (e) => …)` | `ref.current.addEventListener("tc-status-filter-change", …)` | `@tc-status-filter-change="…"` | `(tc-status-filter-change)="…($event)"` | `el.addEventListener("tc-status-filter-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `selected` and `statusFilter` itself unless a listener calls `preventDefault()` on `tc-selected-change` or `tc-status-filter-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-threat-model id="threat-model"></tc-threat-model>

<script type="module">
  import "@adamstavely/trenchcoat/threat-model";

  const el = document.querySelector("#threat-model");
  el.addEventListener("tc-selected-change", (e) => {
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
import "@adamstavely/trenchcoat/threat-model";
import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

const props = defineProps<{ initial: TcThreatModel["selected"] }>();
const selected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onSelectedChange = (e: CustomEvent<{ selected: TcThreatModel["selected"] }>) => {
  e.preventDefault();
  selected.value = e.detail.selected;
};
</script>

<template>
  <tc-threat-model :selected="selected" @tc-selected-change="onSelectedChange"></tc-threat-model>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { ThreatModel } from "@adamstavely/trenchcoat/angular/threat-model";
import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

@Component({
  selector: "app-controlled-threat-model",
  imports: [ThreatModel],
  template: `<tc-threat-model [selected]="selected()" (tc-selected-change)="onSelectedChange($event)"></tc-threat-model>`,
})
export class ControlledThreatModel {
  readonly initial = input.required<TcThreatModel["selected"]>();
  readonly selected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onSelectedChange(e: CustomEvent<{ selected: TcThreatModel["selected"] }>) {
    e.preventDefault();
    this.selected.set(e.detail.selected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/threat-model";
  import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";

  let { initial }: { initial: TcThreatModel["selected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let selected = $derived(initial);
  let el: TcThreatModel;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      selected = (e as CustomEvent<{ selected: TcThreatModel["selected"] }>).detail.selected;
    };
    el.addEventListener("tc-selected-change", on);
    return () => el.removeEventListener("tc-selected-change", on);
  });
</script>

<tc-threat-model bind:this={el} {selected}></tc-threat-model>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-threat-model")` returns a `TcThreatModel` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";`
- **React / Next.js:** Props: `import type { ThreatModelProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof ThreatModel>`. The element class, for refs: `import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcThreatModel["elements"]` with `import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";`
- **Angular:** The directive types the template: `[elements]` takes `TcThreatModel["elements"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcThreatModel } from "@adamstavely/trenchcoat/threat-model";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The card's title (default "Threat model") |
| `selected` | `string \| null` | The picked threat's id, controlled – pair with onSelectedChange |
| `defaultSelected` | `string \| null` | The threat picked at first, uncontrolled |
| `onSelectedChange` | `(selected: string \| null) => void` | A threat was picked or cleared |
| `statusFilter` | `ThreatStatusFilter` | Which threats show, by status, controlled |
| `defaultStatusFilter` | `ThreatStatusFilter` | The status filter at first, uncontrolled (default "all") |
| `onStatusFilterChange` | `(statusFilter: ThreatStatusFilter) => void` | The status filter changed |

*Renamed or hidden on the wrapper: `heading`, `selected`, `statusFilter`*

## Accessibility

### Keyboard

The diagram, the filters and the threat list are separate tab stops.

| Key | What it does |
|---|---|
| ← / → / ↑ / ↓ | In the diagram, moves to the previous or next element, then flow |
| ↑ / ↓ | In the list, moves between threats |
| Home / End | Moves to the first or last element, flow or threat |
| Enter / Space | On a threat, picks it and lights its target, or clears it; on an element or flow, lists only its threats |
| Escape | In the diagram, lists every threat again |

### Screen readers

The card is a region named by its heading. The list is a section named "Threats"; each threat is a toggle button
(`aria-pressed`) that reads its number, the threat, its category, severity, status and target: “1 Unpublished
manuscripts reach the model provider I Information disclosure Critical Open on Prompt”. The filters are toggle
buttons in a group named "Filter by status". The diagram is a group named "Data-flow diagram"; each element and flow
is a toggle button that reads its kind, name, boundary and threat count, and a flow also reads its marks, its ends and
what it carries: “Prompt, crosses a trust boundary Personal, from Upload & ask API to Hosted model. 1 threat, 1 open”. The boundary boxes, arrows
and badges are hidden; what they say is in the buttons. Picking a threat, filtering and narrowing are confirmed in a
polite status message.

### Every component

- Passes axe (WCAG 2.2 A and AA) in both looks, light and dark, in Chromium, Firefox and WebKit.
- Forced colours (Windows High Contrast): controls keep a system-colour border, selection is Highlight, focus shows an outline.
- Reduced motion: animations stop or shorten under `prefers-reduced-motion`.
- Not yet tested with a screen reader by a person (VoiceOver, NVDA).

## Browser support

| Browser | Works fully from | Set by |
| --- | --- | --- |
| Chrome / Edge | **123** | light-dark() |
| Firefox | **120** | light-dark() |
| Safari (macOS) | **17.5** | light-dark() |
| Safari (iOS, iPadOS) | **17.5** | light-dark() |

*Tested in Chromium 156, Firefox 157 and WebKit 27.2 – the engines behind Chrome and Edge, Firefox, and Safari – where every element's tests and axe checks run (Playwright 1.64.0). The versions come from the platform features the component uses, from MDN's browser-compat-data; [how they're worked out](../foundations/browser-support.md).*

### Features it needs

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Why |
| --- | --- | --- | --- | --- | --- | --- |
| light-dark() | 123 | 120 | 17.5 | 17.5 | tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/threat-model-css | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/threat-model-css | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/threat-model-css | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/threat-model-css, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/threat-model-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 16.1 KB | 5.8 KB |
| Lit · the library every element is built on, the parts it uses | 20.6 KB | – |
| `internal/threat-model-css` · Shared Trenchcoat code | 11.8 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **37.1 KB** | **10.8 KB** |
| With Lit – the first component on a page | 58.8 KB | 18.1 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **3.1 ms** | the gallery demo's data, 218 DOM nodes – to layout, median of 7 |
| Typical update | **0.5 ms** | one item of elements replaced |
| First on the page | 32 ms | default properties; includes adding its CSS to the document |
| 100 items | 5.4 ms | elements: first render, 586 nodes; update 0.8 ms |
| 1,000 items | 24 ms | elements: first render, 4,186 nodes; update 3.8 ms |

1,000 items of elements: 24 ms, 4,186 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- No timers.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Name elements by what they are in your system: “PDF parser”, “Vector index”, not “Service 2”.
- Label flows with what moves, in a word or two: “Prompt”, “Embeddings”.
- Put "personal" and "secret" in a flow's `data` whenever it carries them; other entries are read out with it.
- Write threats as what could happen, not as a category: “A crafted PDF exploits the parser”.
- Give accepted threats a reason in `mitigation`.

## Do and don't

### Do

- Draw every place data crosses a trust boundary – that's where most threats are.
- Keep the diagram to the feature under review, roughly a dozen elements.
- Set `x` and `y` when the automatic columns put arrows across boxes.

### Don't

- Don't model a whole platform in one diagram; split it by feature.
- Don't use the badges alone to report status – the list is the record.
- Don't mark every flow "Personal" to be safe; the mark only helps when it's true.

## Related

- [Lineage Graph](lineage-graph.md) – Where an output came from – run, turns, queries and tools, source chunks, claims and artifacts in columns, every node's record a click away
- [Risk Register](risk-register.md) – A 5 × 5 likelihood × impact heat grid with counts and moves since the last review, beside a sortable register whose risks open with their mitigation and can be rescored
- [Data handling policy](data-handling-policy.md) – Organization data handling as a lifecycle – retention, logs and redaction, memory, training, deletion – led by the effective policy, with locked stages and deletion requests
- [Tool Permissions](tool-permissions.md) – Which agent may use which tools – allow, ask or deny per cell, presets for the common setups, and a summary of what you changed
