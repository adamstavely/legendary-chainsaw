<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Dry Run

**Agents** · New

what an action would do before it runs: simulated effects grouped by kind with diffs, field changes and receipts, warnings, totals, then Run for real

- **Element:** `<tc-dry-run>`
- **Size:** 10.6 KB gzip · 35.4 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/dry-run";` |
| React / Next.js | `import { DryRun } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/dry-run";` · tags starting with tc- are custom elements |
| Angular | `import { DryRun } from "@adamstavely/trenchcoat/angular/dry-run";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/dry-run";` |

## Example

The live example is in the gallery at `#/dry-run`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

What an action would do, shown before anything happens. The effects of a simulated run are grouped by kind –
creates, updates, deletes, sends, notifications and charges – each group with its count. An effect with more to show
opens: a text before and after as a small diff, the fields an update changes as a table, a charge as a receipt.
Warnings sit above the list ("2 of the owners are outside your organisation"), a totals line below it ("7 changes ·
4,437 records · $18.40 charged"), and then Cancel, Edit and Run for real.

`status` says where it stands: `simulating` shows a skeleton, `ready` the effects with "Dry run – nothing has changed
yet", `failed` the simulation's `error` with Re-run simulation, and `ran` the same effects as a record of what was
done. Run for real fires a cancelable `tc-run` and runs `onRun`; a promise shows "Running…", a rejection says nothing
changed and Run can be pressed again, and success turns the status to `ran`.

### When to use

- Before an agent or a bulk tool changes many things at once – archiving, migrating, sending, charging.
- As the preview step of an approval: show the dry run, then approve the real run.

### When not to use

- A single request to approve with a risk and a preview – use [Approval Card](approval-card.md).
- Testing whether a policy would allow an action, without running it – use [Policy Simulator](policy-simulator.md).
- Reviewing cell-by-cell edits to a table – use [Diff Table](diff-table.md).
- What already happened, after the fact – use [Agent Ledger](agent-ledger.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Status** `.ui-dry__pill` – Simulating, Dry run, Failed or Done, in the header
2. **Banner** `.ui-dry__banner` – "Dry run – nothing has changed yet", or "Done – these changes were made"
3. **Warnings** `.ui-dry__warnings` – things to know before running it
4. **Group** `.ui-dry__group` – one kind of effect, with its mark, name and count
5. **Effect** `.ui-dry__row` – what it acts on, a short line, and its records or amount; opens when it has more
6. **Detail** `.ui-dry__detail` – the diff, the field table or the receipt
7. **Totals** `.ui-dry__totals` – changes, records and the total charged
8. **Footer** `.ui-dry__foot` – when it was simulated, Re-run simulation, and Cancel, Edit and Run for real

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
Each kind has its own mark as well as a tone – a plus for creates, a pencil for updates, a bin for deletes – and the
diff's lines start with − and +, so nothing relies on colour. Narrow, the buttons fill the row and an effect's records
drop under its name.

`--tc-dry-spin` sets the speed of the Simulating spinner.

## Usage

### HTML

```html
<tc-dry-run heading="Archive the 2019 coastal survey" description="Requested by the data-stewardship agent"></tc-dry-run>
<script type="module">
  const run = document.querySelector("tc-dry-run");
  run.effects = [
    { id: "copy", kind: "create", target: "archive/2019/coastal-survey.tar.gz", summary: "A compressed copy, 2.4 GB" },
    { id: "rows", kind: "delete", target: "survey-2019-coastal.csv", summary: "Removed from the active catalogue", count: 4120 },
    { id: "cost", kind: "charge", target: "Cold storage for 25 years", amount: 18.4 },
  ];
  run.warnings = ["Archived datasets take up to 12 hours to restore."];
  run.onRun = () => fetch("/api/archive", { method: "POST" }).then((r) => { if (!r.ok) throw new Error(); });
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { DryRun, type DryRunEffect, type DryRunStatus } from "@adamstavely/trenchcoat/react";

export function ArchivePreview({ effects, archive }: { effects: DryRunEffect[]; archive: () => Promise<void> }) {
  const [status, setStatus] = useState<DryRunStatus>("ready");
  return (
    <DryRun
      title="Archive the 2019 coastal survey"
      effects={effects}
      status={status}
      onStatusChange={setStatus}
      onRun={() => archive()}
      onDismiss={() => console.log("Cancelled")}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/dry-run";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

defineProps<{ effects: TcDryRun["effects"]; warnings: TcDryRun["warnings"] }>();
const onRun = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-dry-run :effects="effects" :warnings="warnings" @tc-run="onRun"></tc-dry-run>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { DryRun } from "@adamstavely/trenchcoat/angular/dry-run";
import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

@Component({
  selector: "app-dry-run-example",
  imports: [DryRun],
  template: `<tc-dry-run [effects]="effects()" [warnings]="warnings()" (tc-run)="onRun($event)"></tc-dry-run>`,
})
export class DryRunExample {
  readonly effects = input.required<TcDryRun["effects"]>();
  readonly warnings = input.required<TcDryRun["warnings"]>();
  onRun(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/dry-run";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

  let { effects, warnings }: { effects: TcDryRun["effects"]; warnings: TcDryRun["warnings"] } = $props();
  let el: TcDryRun;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-run", on);
    return () => el.removeEventListener("tc-run", on);
  });
</script>

<tc-dry-run bind:this={el} {effects} {warnings}></tc-dry-run>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `` | – | The action, as the heading |
| `description` | `description` | `string` | `""` | A quiet line under the heading – who asked, or what for |
| `status` | `status` | `DryRunStatus` | `"ready"` | Where the dry run stands |
| `effects` | – | `DryRunEffect[]` | `[]` | The simulated effects |
| `warnings` | – | `string[]` | `[]` | Things to know before running it, one sentence each |
| `simulatedAt` | `simulated-at` | `number \| undefined` | `undefined` | When it was simulated, epoch ms |
| `error` | `error` | `string` | `""` | Why the simulation failed, shown with status "failed" |
| `currency` | `currency` | `string` | `"USD"` | The currency of charges (ISO 4217) |
| `locale` | `locale` | `string \| undefined` | `undefined` | Locale for numbers, amounts and times |
| `expanded` | – | `string[]` | `[]` | The ids of the effects that are open |
| `onRun` | – | `DryRunRunner \| undefined` | `undefined` | Runs it for real; a promise shows "Running…" until it settles, a rejection an error Run can retry |
| `noEdit` | `no-edit` | `boolean` | `false` | Hides Edit |
| `labels` | – | `Partial<DryRunLabels>` | `{}` | Any of the words, merged over the defaults |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-run` | – | Yes | Run for real was pressed ({ effects }: DryRunRunDetail); cancelable – prevented, `onRun` doesn't run and the page runs it |
| `tc-status-change` | – | Yes | The status changes – "ran" after a run, "simulating" on Re-run simulation ({ status }: DryRunStatusChange); cancelable – prevented, `status` stays |
| `tc-expanded-change` | – | Yes | An effect opened or closed ({ expanded }: DryRunExpandedChange); cancelable – prevented, `expanded` stays |
| `tc-resimulate` | – | Yes | Re-run simulation was pressed (detail: null); cancelable – prevented, the status stays as it is |
| `tc-edit` | – | No | Edit was pressed (detail: null) |
| `tc-cancel` | – | No | Cancel was pressed (detail: null) |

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
| `effects` | `el.effects = …;` | `<… effects={…} />` | `<tc-dry-run :effects="…">` | `<tc-dry-run [effects]="…">` | `<tc-dry-run {effects}>` |
| `warnings` | `el.warnings = …;` | `<… warnings={…} />` | `<tc-dry-run :warnings="…">` | `<tc-dry-run [warnings]="…">` | `<tc-dry-run {warnings}>` |
| `expanded` | `el.expanded = …;` | `<… expanded={…} />` | `<tc-dry-run :expanded="…">` | `<tc-dry-run [expanded]="…">` | `<tc-dry-run {expanded}>` |
| `onRun` | `el.onRun = …;` | `<… onRun={…} />` | `<tc-dry-run :onRun="…">` | `<tc-dry-run [onRun]="…">` | `<tc-dry-run {onRun}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-dry-run :labels="…">` | `<tc-dry-run [labels]="…">` | `<tc-dry-run {labels}>` |

*Also attributes: `heading`, `description`, `status`, `simulated-at`, `error`, `currency`, `locale`, `no-edit` and 1 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-run` | Yes | `el.addEventListener("tc-run", (e) => …)` | `onTcRun={…}` | `@tc-run="…"` | `(tc-run)="…($event)"` | `el.addEventListener("tc-run", …)` |
| `tc-status-change` | Yes | `el.addEventListener("tc-status-change", (e) => …)` | `ref.current.addEventListener("tc-status-change", …)` | `@tc-status-change="…"` | `(tc-status-change)="…($event)"` | `el.addEventListener("tc-status-change", …)` |
| `tc-expanded-change` | Yes | `el.addEventListener("tc-expanded-change", (e) => …)` | `ref.current.addEventListener("tc-expanded-change", …)` | `@tc-expanded-change="…"` | `(tc-expanded-change)="…($event)"` | `el.addEventListener("tc-expanded-change", …)` |
| `tc-resimulate` | Yes | `el.addEventListener("tc-resimulate", (e) => …)` | `onResimulate={…}` | `@tc-resimulate="…"` | `(tc-resimulate)="…($event)"` | `el.addEventListener("tc-resimulate", …)` |
| `tc-edit` | No | `el.addEventListener("tc-edit", (e) => …)` | `onEdit={…}` | `@tc-edit="…"` | `(tc-edit)="…($event)"` | `el.addEventListener("tc-edit", …)` |
| `tc-cancel` | No | `el.addEventListener("tc-cancel", (e) => …)` | `onDismiss={…}` | `@tc-cancel="…"` | `(tc-cancel)="…($event)"` | `el.addEventListener("tc-cancel", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `status` and `expanded` itself unless a listener calls `preventDefault()` on `tc-status-change` or `tc-expanded-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-dry-run id="dry-run"></tc-dry-run>

<script type="module">
  import "@adamstavely/trenchcoat/dry-run";

  const el = document.querySelector("#dry-run");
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
import "@adamstavely/trenchcoat/dry-run";
import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

const props = defineProps<{ initial: TcDryRun["status"] }>();
const status = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onStatusChange = (e: CustomEvent<{ status: TcDryRun["status"] }>) => {
  e.preventDefault();
  status.value = e.detail.status;
};
</script>

<template>
  <tc-dry-run :status="status" @tc-status-change="onStatusChange"></tc-dry-run>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { DryRun } from "@adamstavely/trenchcoat/angular/dry-run";
import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

@Component({
  selector: "app-controlled-dry-run",
  imports: [DryRun],
  template: `<tc-dry-run [status]="status()" (tc-status-change)="onStatusChange($event)"></tc-dry-run>`,
})
export class ControlledDryRun {
  readonly initial = input.required<TcDryRun["status"]>();
  readonly status = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onStatusChange(e: CustomEvent<{ status: TcDryRun["status"] }>) {
    e.preventDefault();
    this.status.set(e.detail.status);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/dry-run";
  import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";

  let { initial }: { initial: TcDryRun["status"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let status = $derived(initial);
  let el: TcDryRun;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      status = (e as CustomEvent<{ status: TcDryRun["status"] }>).detail.status;
    };
    el.addEventListener("tc-status-change", on);
    return () => el.removeEventListener("tc-status-change", on);
  });
</script>

<tc-dry-run bind:this={el} {status}></tc-dry-run>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-dry-run")` returns a `TcDryRun` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";`
- **React / Next.js:** Props: `import type { DryRunProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof DryRun>`. The element class, for refs: `import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcDryRun["effects"]` with `import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";`
- **Angular:** The directive types the template: `[effects]` takes `TcDryRun["effects"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcDryRun } from "@adamstavely/trenchcoat/dry-run";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The action, as the heading |
| `status` | `DryRunStatus` | Where the dry run stands – controlled when given |
| `defaultStatus` | `DryRunStatus` | The status on mount when `status` isn't controlled |
| `onStatusChange` | `(status: DryRunStatus) => void` | The status changed – "ran" after a run, "simulating" on Re-run simulation |
| `expanded` | `string[]` | The ids of the open effects – controlled when given |
| `defaultExpanded` | `string[]` | The open effects on mount when `expanded` isn't controlled |
| `onExpandedChange` | `(expanded: string[]) => void` | An effect opened or closed |
| `onResimulate` | `() => boolean \| void` | Re-run simulation was pressed; return false to keep the status as it is |
| `onEdit` | `() => void` | Edit was pressed |
| `onDismiss` | `() => void` | Cancel was pressed |

*Renamed or hidden on the wrapper: `heading`, `status`, `expanded`, `children`*

## Accessibility

Follows the WAI-ARIA [Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

### Keyboard

| Key | Does |
| --- | --- |
| ↑ / ↓ | Moves between the effects that open |
| Home / End | Goes to the first or last of them |
| Enter / Space | Opens or closes the effect |
| Tab | From the effects to Re-run simulation, Cancel, Edit and Run for real |

### Screen readers

- Each group is a `section` named by its heading ("Deletes 2"); the effects are a list.
- An effect that opens is a button with `aria-expanded`, controlling its detail. The diff's lines start with "Before:"
  and "After:"; the field table has column and row headers.
- Warnings start with "Warning:". The card is `aria-busy` while simulating, and a polite status line says "Running…",
  "Couldn't run it…" and "Done – these changes were made."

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
| Container size queries | 105 | 110 | 16 | 16 | internal/dry-run-css | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/dry-run-css | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/dry-run-css | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/dry-run-css, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/dry-run-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 13.7 KB | 5.4 KB |
| Lit · the library every element is built on, the parts it uses | 18.7 KB | – |
| `internal/dry-run-css` · Shared Trenchcoat code | 11.9 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.2 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **35.4 KB** | **10.7 KB** |
| With Lit – the first component on a page | 55.1 KB | 17.1 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.9 ms** | the gallery demo's data, 149 DOM nodes – to layout, median of 7 |
| Typical update | **0.5 ms** | one item of effects replaced |
| First on the page | 12 ms | default properties; includes adding its CSS to the document |
| 100 items | 4.4 ms | effects: first render, 786 nodes; update 1.1 ms |
| 1,000 items | 31 ms | effects: first render, 6,956 nodes; update 9.3 ms |

1,000 items of effects: 31 ms, 6,956 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- No timers.
- 2 infinite CSS animations.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Name the action in the heading the way people asked for it ("Archive the 2019 coastal survey").
- Make `target` the thing itself – a file, a record, a recipient – and `summary` what happens to it.
- Give `count` for effects on many records, so the totals say how much is affected.
- Write warnings as facts with a number in them, not as advice.

## Do and don't

### Do

- Run the real action from the same effects people saw – pass them to your runner from `tc-run`'s detail.
- Re-simulate when the inputs change, and set `simulatedAt` so people know how fresh it is.

### Don't

- Show a dry run that leaves effects out – people will read it as complete.
- Run anything before Run for real is pressed.

## Related

- [Approval Card](approval-card.md) – An agent asks before it acts – risk badge, preview with an optional diff or arguments, Approve and Deny with shortcuts, a pausing countdown, and a smooth morph into a resolved row
- [Policy Simulator](policy-simulator.md) – Try an action against the policy before it's real – allow, needs approval, deny or hard stop, the rule that decided it and why
- [Diff Table](diff-table.md) – An AI's proposed edits to a table, reviewed in place – old values struck and new ones marked, added and removed rows, accept or reject per edit, per row or all, undo, a popover with the reason, and edits that sweep in while streaming
- [Change Impact](change-impact.md) – Did a change make the agent better or worse – before against after per judge criterion as a dumbbell, the difference and a verdict in words (Better, likely · No clear change · Worse, likely) from the counts, cost and latency, sample sizes, a summing-up line and a segment switch
- [Agent Ledger](agent-ledger.md) – Everything an agent changed in your systems, each change with an undo – before and after per row, and pointing at Undo shows what builds on it: what would be undone too, and what can't be taken back
