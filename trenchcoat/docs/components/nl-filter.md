<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# NL Filter

**Search** · New

filtering by description: words become editable filter chips, with the reading shown and Search as text instead

- **Element:** `<tc-nl-filter>`
- **Size:** 15.0 KB gzip · 53.2 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/nl-filter";` |
| React / Next.js | `import { NlFilter } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/nl-filter";` · tags starting with tc- are custom elements |
| Angular | `import { NlFilter } from "@adamstavely/trenchcoat/angular/nl-filter";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/nl-filter";` |

## Example

The live example is in the gallery at `#/nl-filter`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Filtering by describing what you want. Type "open coastal grants over $50,000 about dunes" and press Enter: the page
reads the words into filters, shown as chips – "Status is Open", "Programme is Coastal resilience", "Amount > $50,000",
"contains “dunes”". A line says what the words were read as, with **Search as text instead** to go back to a plain
search.

- Each chip opens an editor below the row – field, condition and value, from the page's `fields` – with Apply, Remove
  and Cancel.
- × or Delete removes a chip, **Clear all** removes them all, **Add filter** starts a new one by hand.
- Words the reader couldn't place stay as a free-text chip, so nothing typed is lost.

The page reads the words in one of two ways:

- set `parser`, an async function given the words, an `AbortSignal` and the current filters to build on. The element
  shows Reading… and, if the promise rejects, an error with **Try again**;
- or answer `tc-parse` yourself: call `preventDefault()`, set `pending` while you work, then set `filters` (and
  `interpreted`).

With neither, the words become one free-text chip.

### When to use

- Above a table or list where people know what they want but not the field names – a model turns their words into
  structured filters they can check and adjust.
- Where filters should stay visible and editable after a natural-language search.

### When not to use

- Building nested AND/OR conditions by hand – use [Query Builder](query-builder.md).
- A search box that answers with results and AI summaries – use [AI Search](ai-search.md).
- Fixed facets with counts down the side of a results page – use [Facet Sidebar](facet-sidebar.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Words** `.ui-nlf__input` – the description, read on Enter
2. **Filter** `.ui-nlf__go` – reads the words; says Reading… while the parser works
3. **Interpreted line** `.ui-nlf__interp` – the words the chips came from, with Search as text instead
4. **Chips** `.ui-nlf__toolbar` – one `.ui-nlf__chip` per filter, then Add filter and Clear all
5. **Free-text chip** `.ui-nlf__chip[data-free]` – words that didn't become a field: "contains “dunes”"
6. **Editor** `.ui-nlf__editor` – field, condition and value for one chip, with Apply, Remove and Cancel
7. **Error** `.ui-nlf__error` – when the parser rejects, with Try again

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
Field chips use the accent tint; free-text chips are neutral, so people see which words became structure. The editor
opens in a sunken well under the chips, its three controls in a row – stacked when narrow.

## Usage

### HTML

```html
<tc-nl-filter heading="Grant applications"></tc-nl-filter>
<script type="module">
  const filter = document.querySelector("tc-nl-filter");
  filter.fields = [
    { id: "status", label: "Status", type: "enum", options: [{ value: "open", label: "Open" }, { value: "funded", label: "Funded" }] },
    { id: "amount", label: "Amount", type: "number", prefix: "$" },
    { id: "updated", label: "Updated", type: "date" },
  ];
  filter.parser = async (words, signal, current) => {
    const res = await fetch("/api/parse-filters", { method: "POST", body: JSON.stringify({ words, current }), signal });
    return res.json(); // [{ id, field, op, value }]
  };
  filter.addEventListener("tc-filters-change", (e) => console.log(e.detail.reason, e.detail.filters));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { NlFilter, type NlFilterField, type NlFilterItem, type NlFilterParser } from "@adamstavely/trenchcoat/react";

const fields: NlFilterField[] = [
  { id: "status", label: "Status", type: "enum", options: [{ value: "open", label: "Open" }, { value: "funded", label: "Funded" }] },
  { id: "amount", label: "Amount", type: "number", prefix: "$" },
];

const parse: NlFilterParser = async (words, signal, current) => {
  const res = await fetch("/api/parse-filters", { method: "POST", body: JSON.stringify({ words, current }), signal });
  return (await res.json()) as NlFilterItem[];
};

export function GrantFilter() {
  const [filters, setFilters] = useState<NlFilterItem[]>([]);
  return <NlFilter title="Grant applications" fields={fields} filters={filters} onFiltersChange={setFilters} parse={parse} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/nl-filter";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

defineProps<{ fields: TcNlFilter["fields"]; filters: TcNlFilter["filters"] }>();
const onFiltersChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-nl-filter :fields="fields" :filters="filters" @tc-filters-change="onFiltersChange"></tc-nl-filter>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { NlFilter } from "@adamstavely/trenchcoat/angular/nl-filter";
import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

@Component({
  selector: "app-nl-filter-example",
  imports: [NlFilter],
  template: `<tc-nl-filter [fields]="fields()" [filters]="filters()" (tc-filters-change)="onFiltersChange($event)"></tc-nl-filter>`,
})
export class NlFilterExample {
  readonly fields = input.required<TcNlFilter["fields"]>();
  readonly filters = input.required<TcNlFilter["filters"]>();
  onFiltersChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/nl-filter";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

  let { fields, filters }: { fields: TcNlFilter["fields"]; filters: TcNlFilter["filters"] } = $props();
  let el: TcNlFilter;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-filters-change", on);
    return () => el.removeEventListener("tc-filters-change", on);
  });
</script>

<tc-nl-filter bind:this={el} {fields} {filters}></tc-nl-filter>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Filter"` | The heading |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading |
| `fields` | – | `NlFilterField[]` | `[]` | The fields a filter can test |
| `filters` | – | `NlFilterItem[]` | `[]` | The filters. Changed by the user unless tc-filters-change is prevented |
| `query` | `query` | `string` | `""` | The words in the field |
| `interpreted` | `interpreted` | `string \| undefined` | `undefined` | The words the filters were read from – shown as "Interpreted “…”"; set by a parse, cleared once the filters are edited |
| `parser` | – | `NlFilterParser \| undefined` | `undefined` | Reads the words into filters; without it, answer tc-parse yourself or get one free-text chip |
| `pending` | `pending` | `boolean` | `false` | Shows Reading… – set it while your own tc-parse handler works |
| `error` | `error` | `string` | `""` | An error to show under the field, with Try again; set "" to clear it |
| `disabled` | `disabled` | `boolean` | `false` | Turns the field and the chips off |
| `locale` | `locale` | `string \| undefined` | `undefined` | The language for numbers and dates, e.g. "en-GB"; by default the browser's |
| `name` | `name` | `string \| undefined` | `undefined` | The form field name; a hidden input holds the filters as JSON |
| `labels` | – | `Partial<NlFilterLabels>` | `{}` | Words to use instead of the defaults, the conditions' names included |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-filters-change` | – | Yes | The filters changed – read from words, edited, added, removed or cleared ({ filters, reason }: NlFiltersChange); cancelable – prevented, `filters` stays as it was (set it from the detail to control it) |
| `tc-parse` | – | Yes | Enter was pressed on the words ({ query }: NlFilterParse); cancelable – prevented, the page reads them and sets `filters` itself |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `describe(f: NlFilterItem \| Omit<NlFilterItem, "id">)` | `string` | A filter in words: "Amount > $500", "contains “coastal”" |
| `submit()` | `void` | Reads the words in the field into filters – what Enter does |

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `nlFilterOps: Record<NlFilterFieldType, NlFilterOp[]>` | The conditions each type offers, in order |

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
| `fields` | `el.fields = …;` | `<… fields={…} />` | `<tc-nl-filter :fields="…">` | `<tc-nl-filter [fields]="…">` | `<tc-nl-filter {fields}>` |
| `filters` | `el.filters = …;` | `<… filters={…} />` | `<tc-nl-filter :filters="…">` | `<tc-nl-filter [filters]="…">` | `<tc-nl-filter {filters}>` |
| `parser` | `el.parser = …;` | `<… parser={…} />` | `<tc-nl-filter :parser="…">` | `<tc-nl-filter [parser]="…">` | `<tc-nl-filter {parser}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-nl-filter :labels="…">` | `<tc-nl-filter [labels]="…">` | `<tc-nl-filter {labels}>` |

*Also attributes: `heading`, `description`, `query`, `interpreted`, `pending`, `error`, `disabled`, `locale` and 2 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-filters-change` | Yes | `el.addEventListener("tc-filters-change", (e) => …)` | `onFiltersChange={…}` | `@tc-filters-change="…"` | `(tc-filters-change)="…($event)"` | `el.addEventListener("tc-filters-change", …)` |
| `tc-parse` | Yes | `el.addEventListener("tc-parse", (e) => …)` | `onParse={…}` | `@tc-parse="…"` | `(tc-parse)="…($event)"` | `el.addEventListener("tc-parse", …)` |

### Controlled

The element changes `filters` itself unless a listener calls `preventDefault()` on `tc-filters-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-nl-filter id="nl-filter"></tc-nl-filter>

<script type="module">
  import "@adamstavely/trenchcoat/nl-filter";

  const el = document.querySelector("#nl-filter");
  el.addEventListener("tc-filters-change", (e) => {
    e.preventDefault(); // the element keeps its filters…
    if (allowed(e.detail.filters)) el.filters = e.detail.filters; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

```tsx
import { useState, type ComponentProps } from "react";
import { NlFilter } from "@adamstavely/trenchcoat/react";

type Own = ComponentProps<typeof NlFilter>;
type Props = Omit<Own, "filters" | "onFiltersChange"> & { initial: NonNullable<Own["filters"]> };

// Controlled: passing filters makes the wrapper prevent the element's own change; the app sets it
export function ControlledNlFilter({ initial, ...props }: Props) {
  const [filters, setFilters] = useState<Own["filters"]>(initial);
  return <NlFilter {...props} filters={filters} onFiltersChange={(next) => setFilters(next)} />;
}
```

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/nl-filter";
import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

const props = defineProps<{ initial: TcNlFilter["filters"] }>();
const filters = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onFiltersChange = (e: CustomEvent<{ filters: TcNlFilter["filters"] }>) => {
  e.preventDefault();
  filters.value = e.detail.filters;
};
</script>

<template>
  <tc-nl-filter :filters="filters" @tc-filters-change="onFiltersChange"></tc-nl-filter>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { NlFilter } from "@adamstavely/trenchcoat/angular/nl-filter";
import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

@Component({
  selector: "app-controlled-nl-filter",
  imports: [NlFilter],
  template: `<tc-nl-filter [filters]="filters()" (tc-filters-change)="onFiltersChange($event)"></tc-nl-filter>`,
})
export class ControlledNlFilter {
  readonly initial = input.required<TcNlFilter["filters"]>();
  readonly filters = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onFiltersChange(e: CustomEvent<{ filters: TcNlFilter["filters"] }>) {
    e.preventDefault();
    this.filters.set(e.detail.filters);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/nl-filter";
  import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";

  let { initial }: { initial: TcNlFilter["filters"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let filters = $derived(initial);
  let el: TcNlFilter;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      filters = (e as CustomEvent<{ filters: TcNlFilter["filters"] }>).detail.filters;
    };
    el.addEventListener("tc-filters-change", on);
    return () => el.removeEventListener("tc-filters-change", on);
  });
</script>

<tc-nl-filter bind:this={el} {filters}></tc-nl-filter>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-nl-filter")` returns a `TcNlFilter` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";`
- **React / Next.js:** Props: `import type { NlFilterProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof NlFilter>`. The element class, for refs: `import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcNlFilter["fields"]` with `import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";`
- **Angular:** The directive types the template: `[fields]` takes `TcNlFilter["fields"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcNlFilter } from "@adamstavely/trenchcoat/nl-filter";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading |
| `filters` | `NlFilterItem[]` | The filters – controlled when given: every change reports the next list through onFiltersChange |
| `defaultFilters` | `NlFilterItem[]` | The filters on mount when `filters` isn't controlled |
| `onFiltersChange` | `(filters: NlFilterItem[], reason: NlFiltersChange["reason"]) => void` | The filters changed – read from words, edited, added, removed or cleared |
| `query` | `string` | The words in the field. Left out (undefined), the element keeps what's typed |
| `interpreted` | `string` | The words the filters were read from. Left out (undefined), the element keeps the line a parse wrote |
| `parse` | `NlFilterParser` | Reads the words into filters; Enter again (or unmounting) aborts `signal`. Reject to show the error |
| `onParse` | `(query: string) => boolean \| void` | Enter was pressed on the words; return false to read them yourself and set `filters` |

*Renamed or hidden on the wrapper: `submit`, `describe`, `heading`, `filters`, `parser`, `query`, `interpreted`, `children`*

## Accessibility

Follows the WAI-ARIA [Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/).

### Keyboard

| Key | Does |
| --- | --- |
| Enter (in the words) | Reads them into filters |
| Tab | Words, Filter, then the chips – one tab stop – then the editor when it's open |
| ← / → / Home / End (on the chips) | Moves between chips, Add filter and Clear all |
| Enter / Space (on a chip) | Opens its editor; again closes it |
| Delete / Backspace (on a chip) | Removes it |
| Enter (in the value) | Applies the editor |
| Esc (in the editor) | Cancels and returns to the chip |

### Screen readers

- The words are a labelled search field in a `search` landmark; it's `aria-busy` while the parser works.
- The chips are a `toolbar` named with the count ("Grant applications: 5 filters"). Each chip is a button named by its
  words, with `aria-expanded` and `aria-controls` pointing at the editor; its × is named "Remove Status is Open".
- The editor is a group named "Edit filter: Amount > $50,000"; its field and condition are labelled selects.
- A polite status line announces "Reading…", "5 filters", "Removed: Status is Open" and "Filters cleared".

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
| Container size queries | 105 | 110 | 16 | 16 | internal/nl-filter-css | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | select | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | select, internal/kit, internal/nl-filter-css | Focus rings for keyboard users. |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | select | – |
| :is() and :where() | 88 | 78 | 14 | 14 | select, internal/base, internal/nl-filter-css, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| @starting-style | 117 | 129 | 17.5 | 17.5 | select | Parts appear without their entry transition. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | select, internal/card-head, internal/kit, internal/nl-filter-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | select | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 16.7 KB | 6.0 KB |
| Lit · the library every element is built on, the parts it uses | 22.0 KB | – |
| `internal/nl-filter-css` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.2 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| [select](select.md) · Element it renders | 17.4 KB | – |
| **Added to a page that already has Lit** | **53.2 KB** | **15.1 KB** |
| With Lit – the first component on a page | 76.0 KB | 22.7 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.0 ms** | the gallery demo's data, 62 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of fields replaced |
| First on the page | 8.8 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.9 ms | fields: first render, 62 nodes; update 0.1 ms |
| 1,000 items | 0.6 ms | fields: first render, 62 nodes; update 0.1 ms |

What it renders doesn't grow with fields (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame` (select).
- No timers.
- 1 infinite CSS animation.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Listens on the page: `document pointerdown` (select), `window resize` (select).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Name fields as people say them: "Lead researcher", not `lead_pi_id`.
- Give number fields a `prefix` or `suffix` ($, %, pages) so chips read naturally.
- Keep words the reader can't place as a free-text chip rather than dropping them.

## Do and don't

### Do

- Pass the current filters to your parser so "only the funded ones" can refine what's there.
- Show the results' count next to the chips, so people see what each filter does.

### Don't

- Apply filters the person can't see or undo – every filter is a chip.
- Hide the words that were interpreted: the line lets people check the reading and go back to text.

## Related

- [Query Builder](query-builder.md) – A search query built from conditions – a field, an operator that fits its type and a value per condition, AND / OR per group with one level of nesting, and the query read back in words and as a query string with Copy and Run
- [AI Search](ai-search.md) – One search box with an AI mode – recent and suggested searches as you type, a multi-line prompt with example prompts in AI mode, Search within file contents, removable scope chips, Clear and ⌘K
- [Data Table](data-table.md) – Spreadsheet-style table: select cells and ranges, edit in place, copy and paste, undo and sort
- [Facet Sidebar](facet-sidebar.md) – Filters beside search results, with counts – checkbox, radio, range and date facets that fold, the filters in use as removable chips with Clear all, Show more and a search box in long facets
- [Saved Views](saved-views.md) – Saved views as tabs above a list or table – counts, shared and default marks, rename in place, duplicate, share, set as default and delete with a confirmation, and Save changes, Save as new view and Reset when the view on screen has been edited
