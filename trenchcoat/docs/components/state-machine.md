<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# State Machine

**Workflows & triggers** · New

states and labelled transitions laid out from the initial state: the current state, the path so far with visit counts, events to fire that say why when they can't, unreachable states flagged, and a transitions table

- **Element:** `<tc-state-machine>`
- **Size:** 12.8 KB gzip · 42.2 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/state-machine";` |
| React / Next.js | `import { StateMachine } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/state-machine";` · tags starting with tc- are custom elements |
| Angular | `import { StateMachine } from "@adamstavely/trenchcoat/angular/state-machine";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/state-machine";` |

## Example

The live example is in the gallery at `#/state-machine`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The states something can be in and the events that move it between them – a paper from Draft to Accepted, an order
from Placed to Delivered, a ticket through triage. States are boxes laid out in columns from the initial state; each
transition is an arrow labelled with its event, with its guard in brackets, and a transition that stays put is a loop
over the box. The initial state wears a dot, final states a ring and error states a cross, each with its word. The
current state is ringed in the accent and tagged “Current”, arrows that can fire from it are drawn in the accent,
and the path so far runs under the drawing with each state's visit count in its box and “×n” on every arrow taken.
Buttons under the path fire the events that leave the current state; one that can't fire says why. A state that
nothing reaches from the initial state is dashed and says “Unreachable”. Opening a state lists the transitions that
leave and arrive, and the Table view lists every transition as rows.

### When to use

- Lifecycles with named events: a submission's review, an order's fulfilment, an incident's status.
- Explaining which moves are allowed from where – and which aren't, and why.
- Stepping through a process by hand to test it, or showing where a live record stands in its lifecycle.

### When not to use

- A fixed sequence with no branches or loops – use [Status Tracker](status-tracker.md).
- Building or editing the graph itself – use [Workflow Canvas](workflow-canvas.md) or [Flow Builder](flow-builder.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **State** `.ui-stm__state` – a box with its kind mark, name, kind word, visit count and “Unreachable” when nothing leads to it
2. **Current tag** `.ui-stm__now` – “Current” on the state it's in
3. **Transition** `.tc-dg__line` – an arrow with its event, guard and “×n” when taken; a loop when it stays put
4. **Path** `.ui-stm__trail` – the states it has been in, latest last
5. **Events** `.ui-stm__next` – a button per event leaving the current state
6. **Transitions panel** `.ui-stm__detail` – an open state's ways out (with Fire buttons on the current one) and ways in
7. **View switch** `.tc-dg__switch` – Diagram or Table

## Looks

One look, Clean: a white card with the header as its first row and the drawing below it. The current state and the
arrows that can fire take the accent; error states take the danger tones; everything else is ink and borders, so it
works in light and dark. A drawing wider than the card scrolls sideways at its own size.

## Usage

### HTML

```html
<tc-state-machine id="paper" heading="Paper review lifecycle" current="review"></tc-state-machine>

<script type="module">
  import "@adamstavely/trenchcoat/state-machine";
  import "@adamstavely/trenchcoat/tokens.css";

  const paper = document.querySelector("#paper");
  paper.states = [
    { id: "draft", label: "Draft", kind: "initial" },
    { id: "review", label: "Under review" },
    { id: "accepted", label: "Accepted", kind: "final" },
    { id: "rejected", label: "Rejected", kind: "error" },
  ];
  paper.transitions = [
    { from: "draft", to: "review", event: "Submit" },
    { from: "review", to: "accepted", event: "Accept", guard: "2 approvals" },
    { from: "review", to: "rejected", event: "Reject" },
  ];
  paper.history = ["draft", "review"];
  paper.addEventListener("tc-transition", (e) => console.log(e.detail.event, e.detail.to));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { StateMachine, type StateMachineState, type StateMachineTransition } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const states: StateMachineState[] = [
  { id: "draft", label: "Draft", kind: "initial" },
  { id: "review", label: "Under review" },
  { id: "accepted", label: "Accepted", kind: "final" },
];
const transitions: StateMachineTransition[] = [
  { from: "draft", to: "review", event: "Submit" },
  { from: "review", to: "accepted", event: "Accept" },
];

export function Lifecycle() {
  const [current, setCurrent] = useState("draft");
  const [history, setHistory] = useState(["draft"]);
  return (
    <StateMachine
      title="Paper review lifecycle"
      states={states}
      transitions={transitions}
      current={current}
      history={history}
      onTransition={(t) => {
        setCurrent(t.to);
        setHistory((h) => [...h, t.to]);
      }}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/state-machine";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

defineProps<{ states: TcStateMachine["states"]; transitions: TcStateMachine["transitions"] }>();
const onTransition = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-state-machine :states="states" :transitions="transitions" @tc-transition="onTransition"></tc-state-machine>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { StateMachine } from "@adamstavely/trenchcoat/angular/state-machine";
import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

@Component({
  selector: "app-state-machine-example",
  imports: [StateMachine],
  template: `<tc-state-machine [states]="states()" [transitions]="transitions()" (tc-transition)="onTransition($event)"></tc-state-machine>`,
})
export class StateMachineExample {
  readonly states = input.required<TcStateMachine["states"]>();
  readonly transitions = input.required<TcStateMachine["transitions"]>();
  onTransition(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/state-machine";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

  let { states, transitions }: { states: TcStateMachine["states"]; transitions: TcStateMachine["transitions"] } = $props();
  let el: TcStateMachine;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-transition", on);
    return () => el.removeEventListener("tc-transition", on);
  });
</script>

<tc-state-machine bind:this={el} {states} {transitions}></tc-state-machine>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"State machine"` | The heading, and the drawing's name |
| `description` | `description` | `string \| undefined` | `undefined` | The line under the heading; by default how many states and transitions, and where it stands |
| `states` | – | `StateMachineState[]` | `[]` | The states; the first "initial" one is where the layout starts |
| `transitions` | – | `StateMachineTransition[]` | `[]` | The transitions between them; `from` equal to `to` draws a self-loop |
| `current` | `current` | `string \| null` | `null` | The state it's in; by default the initial state. Changed by firing an event unless a tc-transition listener calls preventDefault() |
| `history` | – | `string[]` | `[]` | The states it has been in, oldest first – the path shown and the visit counts. Grows as events fire |
| `selected` | – | `string \| null` | `null` | The state whose transitions are open. Changed by the user unless a tc-selected-change listener calls preventDefault() |
| `view` | `view` | `"diagram" \| "table"` | `"diagram"` | "diagram" (the default) or "table" – the transitions as rows |
| `readOnly` | `read-only` | `boolean` | `false` | Hides the buttons that fire events – a read-only picture of the machine |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-transition` | – | Yes | An event fired from the current state ({ event, from, to, current, transition }: StateMachineTransitionEvent); cancelable – prevented, `current` and `history` stay as they were |
| `tc-selected-change` | – | Yes | A state's transitions opened or closed ({ selected, state }: StateMachineSelectedChange); cancelable – prevented, `selected` stays as it was |
| `tc-view-change` | – | Yes | Diagram or Table chosen ({ view }: StateMachineViewChange); cancelable – prevented, `view` stays as it was |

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
| `states` | `el.states = …;` | `<… states={…} />` | `<tc-state-machine :states="…">` | `<tc-state-machine [states]="…">` | `<tc-state-machine {states}>` |
| `transitions` | `el.transitions = …;` | `<… transitions={…} />` | `<tc-state-machine :transitions="…">` | `<tc-state-machine [transitions]="…">` | `<tc-state-machine {transitions}>` |
| `history` | `el.history = …;` | `<… history={…} />` | `<tc-state-machine :history="…">` | `<tc-state-machine [history]="…">` | `<tc-state-machine {history}>` |
| `selected` | `el.selected = …;` | `<… selected={…} />` | `<tc-state-machine :selected="…">` | `<tc-state-machine [selected]="…">` | `<tc-state-machine {selected}>` |

*Also attributes: `heading`, `description`, `current`, `view`, `read-only`, `hide-icon` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-transition` | Yes | `el.addEventListener("tc-transition", (e) => …)` | `ref.current.addEventListener("tc-transition", …)` | `@tc-transition="…"` | `(tc-transition)="…($event)"` | `el.addEventListener("tc-transition", …)` |
| `tc-selected-change` | Yes | `el.addEventListener("tc-selected-change", (e) => …)` | `ref.current.addEventListener("tc-selected-change", …)` | `@tc-selected-change="…"` | `(tc-selected-change)="…($event)"` | `el.addEventListener("tc-selected-change", …)` |
| `tc-view-change` | Yes | `el.addEventListener("tc-view-change", (e) => …)` | `onTcViewChange={…}` | `@tc-view-change="…"` | `(tc-view-change)="…($event)"` | `el.addEventListener("tc-view-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `current`, `selected` and `view` itself unless a listener calls `preventDefault()` on `tc-transition`, `tc-selected-change` or `tc-view-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-state-machine id="state-machine"></tc-state-machine>

<script type="module">
  import "@adamstavely/trenchcoat/state-machine";

  const el = document.querySelector("#state-machine");
  el.addEventListener("tc-transition", (e) => {
    e.preventDefault(); // the element keeps its current…
    if (allowed(e.detail.current)) el.current = e.detail.current; // …until the app sets it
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
import "@adamstavely/trenchcoat/state-machine";
import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

const props = defineProps<{ initial: TcStateMachine["current"] }>();
const current = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onTransition = (e: CustomEvent<{ current: TcStateMachine["current"] }>) => {
  e.preventDefault();
  current.value = e.detail.current;
};
</script>

<template>
  <tc-state-machine :current="current" @tc-transition="onTransition"></tc-state-machine>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { StateMachine } from "@adamstavely/trenchcoat/angular/state-machine";
import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

@Component({
  selector: "app-controlled-state-machine",
  imports: [StateMachine],
  template: `<tc-state-machine [current]="current()" (tc-transition)="onTransition($event)"></tc-state-machine>`,
})
export class ControlledStateMachine {
  readonly initial = input.required<TcStateMachine["current"]>();
  readonly current = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onTransition(e: CustomEvent<{ current: TcStateMachine["current"] }>) {
    e.preventDefault();
    this.current.set(e.detail.current);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/state-machine";
  import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";

  let { initial }: { initial: TcStateMachine["current"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let current = $derived(initial);
  let el: TcStateMachine;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      current = (e as CustomEvent<{ current: TcStateMachine["current"] }>).detail.current;
    };
    el.addEventListener("tc-transition", on);
    return () => el.removeEventListener("tc-transition", on);
  });
</script>

<tc-state-machine bind:this={el} {current}></tc-state-machine>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-state-machine")` returns a `TcStateMachine` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";`
- **React / Next.js:** Props: `import type { StateMachineProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof StateMachine>`. The element class, for refs: `import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcStateMachine["states"]` with `import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";`
- **Angular:** The directive types the template: `[states]` takes `TcStateMachine["states"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcStateMachine } from "@adamstavely/trenchcoat/state-machine";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the drawing's name |
| `current` | `string \| null` | The state it's in – controlled when given: update it (and `history`) in onTransition |
| `defaultCurrent` | `string \| null` | The state on mount when `current` isn't controlled; by default the initial state |
| `onTransition` | `(transition: StateMachineTransitionEvent) => void` | An event fired from the current state |
| `selected` | `string \| null` | The state whose transitions are open – controlled when given (null for none) |
| `defaultSelected` | `string \| null` | The state open on mount when `selected` isn't controlled |
| `onSelectedChange` | `(selected: string \| null, state?: StateMachineState) => void` | A state's transitions opened or closed |

*Renamed or hidden on the wrapper: `heading`, `current`, `selected`, `children`*

## Accessibility

### Keyboard

The states are one tab stop.

| Key | What it does |
|---|---|
| ← / → / ↑ / ↓ | Moves to the nearest state that way |
| Home / End | Moves to the first or last state |
| Enter / Space | Opens the state's transitions, or closes them if open |
| Escape | Closes the open transitions |
| Tab | Leaves the states for the path's event buttons, then the open panel |

Close returns focus to the state. The view switch and each event button are ordinary buttons.

### Screen readers

The states are a list named by the heading. Each state is a button that reads its name, kind, visits and how many
transitions leave it: “Current, Under review, 2 visits, 5 outgoing”. The current state is `aria-current="true"`, and
a state says whether its transitions are expanded. The arrows are drawn in a hidden graphic – the Table view and the
open panel say the same in words. Event buttons read “Send out to Under review”; one that can't fire is
`aria-disabled` and adds why: “can't fire: only 1 of 2 referees has approved”. Firing is confirmed in a polite status
message: “Resubmit: Revisions requested to Under review. Now Under review”.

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
| inert | 102 | 112 | 15.5 | 15.5 | internal/controllers | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/diagram, internal/state-machine-css | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/diagram, internal/state-machine-css | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | internal/diagram | Scrollbars keep the browser's default width. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/diagram, internal/state-machine-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.7 KB | 6.0 KB |
| Lit · the library every element is built on, the parts it uses | 20.6 KB | – |
| `internal/state-machine-css` · Shared Trenchcoat code | 8.3 KB | – |
| `internal/diagram` · Shared Trenchcoat code | 6.9 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/layered-graph` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 1.1 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| **Added to a page that already has Lit** | **42.2 KB** | **12.8 KB** |
| With Lit – the first component on a page | 63.8 KB | 19.9 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.4 ms** | the gallery demo's data, 167 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of transitions replaced |
| First on the page | 8.4 ms | default properties; includes adding its CSS to the document |
| 100 items | 3.3 ms | transitions: first render, 716 nodes; update 0.7 ms |
| 1,000 items | 24 ms | transitions: first render, 6,206 nodes; update 7.6 ms |

1,000 items of transitions: 24 ms, 6,206 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- No timers.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `MutationObserver` (internal/controllers – FocusRescueController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Name states as conditions – “Under review”, “Revisions requested” – and events as verbs: “Submit”, “Resubmit”.
- Put the condition an event needs in `guard`, and when it isn't met now, say why in `blocked`.
- Mark ends with `kind: "final"` and failures with `kind: "error"`; mark exactly one state `initial`.
- Pass `history` – the states visited, oldest first – to show the path and counts for a live record.

## Do and don't

### Do

- Keep it to the states people talk about; a dozen boxes is about as many as reads at a glance.
- Listen for `tc-transition` and call `preventDefault()` when the server must confirm the move first.
- Point people who'd rather read rows to the Table view.

### Don't

- Don't use colour alone for kinds or the current state – the marks and words carry them.
- Don't hide unreachable states to tidy up – flagging them is the point.
- Don't put long sentences in event names; the arrow label has room for a few words.

## Related

- [Workflow Canvas](workflow-canvas.md) – An agent workflow as a node graph – step cards with their kind, status in a mark and a word, and curved labelled connectors; pan and zoom, drag steps and connect them from their ports or the keyboard (M moves, C connects, A adds), a flowing connector into the running step, and the same graph as a list
- [Flow Builder](flow-builder.md) – An automation built in place as a top-down flow – a + on every line opens a short step menu, If / else forks into named paths that join below, steps renamed, moved and removed with Undo and Redo, and a test run that sends a light down the line into the working step
- [Status Tracker](status-tracker.md) – Where work stands in a fixed sequence of steps – gates or stages on a line, each cleared, pending, blocked or not reached in words and marks, the line filling as they clear, the current step marked, a legend, and a step's evidence record on click
