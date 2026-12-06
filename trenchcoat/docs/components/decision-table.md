<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Decision Table

**Trust & calibration** · New

a policy as rules, with hit policy and hit counts: test a case, see which rules match and why, and get warnings about overlaps, rules that never fire and gaps

- **Element:** `<tc-decision-table>`
- **Size:** 15.5 KB gzip · 51.6 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/decision-table";` |
| React / Next.js | `import { DecisionTable } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/decision-table";` · tags starting with tc- are custom elements |
| Angular | `import { DecisionTable } from "@adamstavely/trenchcoat/angular/decision-table";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/decision-table";` |

## Example

The live example is in the gallery at `#/decision-table`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A policy as rules. There's a column for each input, an outcome column, a hit policy and how often each rule fired. Fill in
a test case and the rules that match it light up, with each condition marked as met or not and a line that says why. The
table also reads its own rules. It warns about rules that overlap when only one may match, rules that can never fire, and
cases that no rule covers, with an example case.

### When to use

- Approval, routing or pricing policies that combine several inputs.
- Reviewing an agent's rules before they ship, with a case to try them on.
- Showing which rules do the work, with `hits` from your logs.

### When not to use

- Trying a policy change against past cases – use [Policy Simulator](policy-simulator.md).
- Plain data in rows – use [Data Table](data-table.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Table** `.ui-dtab__table` – a row per rule, in order
2. **Condition** `.ui-dtab__cond` – one input's test, or "any", marked met or not for the test case
3. **Outcome** `.ui-dtab__out` – the rule's outcome as a tag
4. **Hits** `.ui-dtab__hits` – how often the rule fired, with a bar
5. **Handle** `.ui-dtab__grip` – moves a rule, with `editable`
6. **Warnings** `.ui-dtab__warnings` – overlaps, dead rules and gaps
7. **Test** `.ui-dtab__test` – the test case's fields and the result

## Looks

One look, Clean: a single raised card with the header as its first row. The rule that wins is filled and has an accent
bar, and its met conditions have a check mark, so colour is never the only cue.

## Usage

### HTML

```html
<tc-decision-table id="rules" hit-policy="first"></tc-decision-table>

<script type="module">
  import "@adamstavely/trenchcoat/decision-table";
  import "@adamstavely/trenchcoat/tokens.css";

  const table = document.querySelector("#rules");
  table.inputs = [{ id: "amount", label: "Amount", type: "number", currency: "USD" }];
  table.rules = [
    { id: "small", when: { amount: { op: "<=", value: 500 } }, outcome: { label: "Approve", tone: "approve" } },
    { id: "large", when: { amount: { op: ">", value: 500 } }, outcome: { label: "PI sign-off", tone: "escalate" } },
  ];
  table.testCase = { amount: 820 };
</script>
```

### React / Next.js

```tsx
import { DecisionTable, type DecisionRule } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const rules: DecisionRule[] = [
  { id: "small", when: { amount: { op: "<=", value: 500 } }, outcome: { label: "Approve", tone: "approve" } },
  { id: "large", when: { amount: { op: ">", value: 500 } }, outcome: { label: "PI sign-off", tone: "escalate" } },
];

export function PaymentRules({ save }: { save: (rules: DecisionRule[]) => void }) {
  return <DecisionTable inputs={[{ id: "amount", label: "Amount", type: "number", currency: "USD" }]} defaultRules={rules} editable onRulesChange={save} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/decision-table";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

defineProps<{ inputs: TcDecisionTable["inputs"]; rules: TcDecisionTable["rules"] }>();
const onTestCaseChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-decision-table :inputs="inputs" :rules="rules" @tc-test-case-change="onTestCaseChange"></tc-decision-table>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { DecisionTable } from "@adamstavely/trenchcoat/angular/decision-table";
import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

@Component({
  selector: "app-decision-table-example",
  imports: [DecisionTable],
  template: `<tc-decision-table [inputs]="inputs()" [rules]="rules()" (tc-test-case-change)="onTestCaseChange($event)"></tc-decision-table>`,
})
export class DecisionTableExample {
  readonly inputs = input.required<TcDecisionTable["inputs"]>();
  readonly rules = input.required<TcDecisionTable["rules"]>();
  onTestCaseChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/decision-table";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

  let { inputs, rules }: { inputs: TcDecisionTable["inputs"]; rules: TcDecisionTable["rules"] } = $props();
  let el: TcDecisionTable;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-test-case-change", on);
    return () => el.removeEventListener("tc-test-case-change", on);
  });
</script>

<tc-decision-table bind:this={el} {inputs} {rules}></tc-decision-table>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Decision table"` | The heading; empty leaves the header out |
| `description` | `description` | `string` | `""` | Small text under the heading – the policy and its version |
| `inputs` | – | `DecisionField[]` | `[]` | The inputs a case has, one condition column each |
| `rules` | – | `DecisionRule[]` | `[]` | The rules, in order |
| `hitPolicy` | `hit-policy` | `DecisionHitPolicy` | `"first"` | "first": the first rule that matches wins; "unique": exactly one may match; "collect": every match counts |
| `testCase` | – | `DecisionCase \| null` | `null` | The case being tested: a value per input id; null tests nothing |
| `outputLabel` | `output-label` | `string` | `"Outcome"` | The outcome column's heading |
| `editable` | `editable` | `boolean` | `false` | Rules can be reordered |
| `hideTest` | `hide-test` | `boolean` | `false` | Leaves out the test fields |
| `locale` | `locale` | `string \| undefined` | `undefined` | Locale for numbers and money; the page's by default |
| `labels` | – | `Partial<DecisionTableLabels>` | `{}` | Renames the words it uses |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-test-case-change` | – | Yes | A test value was changed or cleared ({ testCase }: DecisionTableTestCaseChange); cancelable – prevented, `testCase` stays as it was |
| `tc-rules-change` | – | Yes | A rule was moved, with `editable` ({ rules, id, from, to }: DecisionTableRulesChange); cancelable – prevented, `rules` stays as it was |

#### Design tokens it reads (50)

`--tc-accent`, `--tc-border-strong`, `--tc-caption-color`, `--tc-caption-font-size`, `--tc-caption-font-weight`, `--tc-caption-line-height`, `--tc-caption-tracking`, `--tc-caption-transform`, `--tc-control-h-sm`, `--tc-control-radius-sm`, `--tc-divider`, `--tc-duration-fast`, `--tc-ease-standard`, `--tc-field-bg`, `--tc-field-font-size`, `--tc-field-shadow`, `--tc-field-shadow-focus`, `--tc-field-shadow-hover`, `--tc-fill-default`, `--tc-fill-selected`, `--tc-fill-subtle`, `--tc-focus-outline`, `--tc-focus-ring-width`, `--tc-font-size-sm`, `--tc-font-weight-medium`, `--tc-font-weight-strong`, `--tc-hairline`, `--tc-icon-muted`, `--tc-line-height-snug`, `--tc-meter-fill`, `--tc-meter-h`, `--tc-meter-radius`, `--tc-meter-track`, `--tc-pill-font-size`, `--tc-pill-font-weight`, `--tc-pill-h`, `--tc-pill-px`, `--tc-pill-radius`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-2`, `--tc-space-3`, `--tc-space-4`, `--tc-status-danger-fg`, `--tc-status-success-fg`, `--tc-status-warning-bg`, `--tc-status-warning-fg`, `--tc-text-muted`, `--tc-text-primary`, `--tc-text-secondary`

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `analyseDecisionTable(inputs: readonly DecisionField[], rules: readonly DecisionRule[], hitPolicy: DecisionHitPolicy): DecisionTableWarning[]` | Reads the rules: overlaps (unique), rules that can't fire (first), and a case no rule covers |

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
| `inputs` | `el.inputs = …;` | `<… inputs={…} />` | `<tc-decision-table :inputs="…">` | `<tc-decision-table [inputs]="…">` | `<tc-decision-table {inputs}>` |
| `rules` | `el.rules = …;` | `<… rules={…} />` | `<tc-decision-table :rules="…">` | `<tc-decision-table [rules]="…">` | `<tc-decision-table {rules}>` |
| `testCase` | `el.testCase = …;` | `<… testCase={…} />` | `<tc-decision-table :testCase="…">` | `<tc-decision-table [testCase]="…">` | `<tc-decision-table {testCase}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-decision-table :labels="…">` | `<tc-decision-table [labels]="…">` | `<tc-decision-table {labels}>` |

*Also attributes: `heading`, `description`, `hit-policy`, `output-label`, `editable`, `hide-test`, `locale`, `hide-icon` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-test-case-change` | Yes | `el.addEventListener("tc-test-case-change", (e) => …)` | `ref.current.addEventListener("tc-test-case-change", …)` | `@tc-test-case-change="…"` | `(tc-test-case-change)="…($event)"` | `el.addEventListener("tc-test-case-change", …)` |
| `tc-rules-change` | Yes | `el.addEventListener("tc-rules-change", (e) => …)` | `ref.current.addEventListener("tc-rules-change", …)` | `@tc-rules-change="…"` | `(tc-rules-change)="…($event)"` | `el.addEventListener("tc-rules-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `rules` and `testCase` itself unless a listener calls `preventDefault()` on `tc-rules-change` or `tc-test-case-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-decision-table id="decision-table"></tc-decision-table>

<script type="module">
  import "@adamstavely/trenchcoat/decision-table";

  const el = document.querySelector("#decision-table");
  el.addEventListener("tc-rules-change", (e) => {
    e.preventDefault(); // the element keeps its rules…
    if (allowed(e.detail.rules)) el.rules = e.detail.rules; // …until the app sets it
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
import "@adamstavely/trenchcoat/decision-table";
import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

const props = defineProps<{ initial: TcDecisionTable["rules"] }>();
const rules = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onRulesChange = (e: CustomEvent<{ rules: TcDecisionTable["rules"] }>) => {
  e.preventDefault();
  rules.value = e.detail.rules;
};
</script>

<template>
  <tc-decision-table :rules="rules" @tc-rules-change="onRulesChange"></tc-decision-table>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { DecisionTable } from "@adamstavely/trenchcoat/angular/decision-table";
import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

@Component({
  selector: "app-controlled-decision-table",
  imports: [DecisionTable],
  template: `<tc-decision-table [rules]="rules()" (tc-rules-change)="onRulesChange($event)"></tc-decision-table>`,
})
export class ControlledDecisionTable {
  readonly initial = input.required<TcDecisionTable["rules"]>();
  readonly rules = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onRulesChange(e: CustomEvent<{ rules: TcDecisionTable["rules"] }>) {
    e.preventDefault();
    this.rules.set(e.detail.rules);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/decision-table";
  import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";

  let { initial }: { initial: TcDecisionTable["rules"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let rules = $derived(initial);
  let el: TcDecisionTable;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      rules = (e as CustomEvent<{ rules: TcDecisionTable["rules"] }>).detail.rules;
    };
    el.addEventListener("tc-rules-change", on);
    return () => el.removeEventListener("tc-rules-change", on);
  });
</script>

<tc-decision-table bind:this={el} {rules}></tc-decision-table>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-decision-table")` returns a `TcDecisionTable` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";`
- **React / Next.js:** Props: `import type { DecisionTableProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof DecisionTable>`. The element class, for refs: `import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcDecisionTable["inputs"]` with `import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";`
- **Angular:** The directive types the template: `[inputs]` takes `TcDecisionTable["inputs"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcDecisionTable } from "@adamstavely/trenchcoat/decision-table";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading; "" leaves the header out |
| `rules` | `DecisionRule[]` | The rules, in order – controlled when given |
| `defaultRules` | `DecisionRule[]` | The rules at first, when `rules` isn't controlled |
| `onRulesChange` | `(rules: DecisionRule[]) => void` | A rule was moved, with `editable` |
| `testCase` | `DecisionCase \| null` | The case being tested – controlled when given |
| `defaultTestCase` | `DecisionCase \| null` | The case at first, when `testCase` isn't controlled |
| `onTestCaseChange` | `(testCase: DecisionCase \| null) => void` | A test value was changed or cleared |

*Renamed or hidden on the wrapper: `heading`, `rules`, `testCase`, `children`*

## Accessibility

Follows the WAI-ARIA [Table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/).

### Keyboard

The test fields are ordinary form fields. With `editable`, the rules' handles are one tab stop.

| Key | What it does |
|---|---|
| ↑ / ↓ on a handle | Move between rules |
| Home / End on a handle | Go to the first or last rule |
| Alt+↑ / Alt+↓ on a handle | Move the rule up or down |

### Screen readers

It's a `table` with a caption, column headers and a row header for each rule number. When a case is tested, each
condition is read with "met", "not met" or "no value", and a flagged rule has the word "Warnings" in its row header.
`role="status"` reads out the result when the case changes and the new position when a rule moves.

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
| inert | 102 | 112 | 15.5 | 15.5 | select | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, select, internal/kit | Focus rings for keyboard users. |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | select | – |
| :is() and :where() | 88 | 78 | 14 | 14 | select, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| @starting-style | 117 | 129 | 17.5 | 17.5 | select | Parts appear without their entry transition. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, select, internal/card-head, internal/kit, internal/decision-kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | itself, select | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 21.5 KB | 7.5 KB |
| Lit · the library every element is built on, the parts it uses | 20.3 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/decision-kit` · Shared Trenchcoat code | 3.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| [select](select.md) · Element it renders | 17.4 KB | – |
| **Added to a page that already has Lit** | **51.6 KB** | **15.5 KB** |
| With Lit – the first component on a page | 72.8 KB | 22.5 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **2.3 ms** | the gallery demo's data, 291 DOM nodes – to layout, median of 7 |
| Typical update | **0.8 ms** | one item of rules replaced |
| First on the page | 8.7 ms | default properties; includes adding its CSS to the document |
| 100 items | 21 ms | rules: first render, 4,965 nodes; update 8.6 ms |
| 1,000 items | 304 ms | rules: first render, 49,245 nodes; update 180 ms |

1,000 items of rules: 304 ms. It renders every item, so a first render passes 50 ms (a long task) at about 160 items – page or filter longer lists.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (select).
- No timers.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Listens on the page: `document pointerdown` (select), `window resize` (select).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- `inputs` defines each column: its words, its `type` (number, text, enum or boolean), its `options` and a `currency` or
  `unit`.
- A rule's `when` maps input ids to conditions such as `{ op: ">", value: 500 }`, `{ op: "in", value: ["Travel"] }` or
  `{ op: "between", value: [500, 5000] }`. Leave an input out to match anything.
- With hit policy `first`, the first match wins and later matches are shown as shadowed. With `unique`, more than one
  match is a warning. With `collect`, every match counts.
- The warnings come from trying every boundary and option the rules mention. A table with more than 5,000 combinations
  is not checked.

## Do and don't

### Do

- Put the most specific rules first when the hit policy is `first`.
- Close every gap with a rule, even if its outcome is "Escalate".

### Don't

- Don't use free-text inputs for things with a fixed set of values. Give `options` instead, so gaps can be found.
- Don't hide the warnings. A rule that can never fire is usually a mistake in its order.

## Related

- [Policy Simulator](policy-simulator.md) – Try an action against the policy before it's real – allow, needs approval, deny or hard stop, the rule that decided it and why
- [Gate Config](gate-config.md) – When a person decides – the conditions that pause a run, who reviews, what they see, and what they're allowed to do
- [Data Table](data-table.md) – Spreadsheet-style table: select cells and ranges, edit in place, copy and paste, undo and sort
