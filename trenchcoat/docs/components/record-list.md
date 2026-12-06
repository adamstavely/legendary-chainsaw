<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Record List

**People & profiles** · New

The records on file for a person or a company – accounts, assets, documents, contact points, places or a watchlist – with identifiers masked until shown one at a time, statuses in words, groups, stats, filters and selection

- **Element:** `<tc-record-list>`
- **Size:** 14.0 KB gzip · 46.4 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/record-list";` |
| React / Next.js | `import { RecordList } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/record-list";` · tags starting with tc- are custom elements |
| Angular | `import { RecordList } from "@adamstavely/trenchcoat/angular/record-list";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/record-list";` |

## Example

The live example is in the gallery at `#/record-list`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The records on file for a person, an account or a company, one row each – linked accounts, assets, identity
documents, ways to reach someone, places on record, a watchlist. Each row can show:
- an icon for its kind, or an avatar – a picture or initials, round for a person, square for an organisation;
- a title and a subtitle, such as “Banque Rhône · Lyon, France”;
- an identifier – a plate, an IBAN, an email, a phone number – masked until someone shows it;
- quiet meta (a type, a reference, a date) and a note;
- an amount, such as a balance or the volume flagged on it;
- a status pill – your own statuses, each a word, a mark and a tone;
- buttons: Show, Copy, your own actions and Open.

Around the rows, optionally:
- your groups, each with its own header and count;
- a strip of stats above the list;
- a total, or the counts by status, in the header;
- filter chips by status, a sort (by status or by title) and a limit with View all.

Showing an identifier works one row at a time and fires a cancelable event, so a page can ask for a reason or log it
first. With `selectable` the list becomes a single-select listbox instead: rows are picked, for example to show a place
on a map.

The domain lists it replaces – accounts, assets, documents, contact points, places and watchlists – are the same
element with different rows and options. The demo shows each as a preset.

### When to use

- The accounts, vehicles, devices or documents behind a case in a fraud or compliance review.
- The ways to reach someone, masked until needed, with Copy and a Call or Message action.
- Places on record, picked one at a time to show on a map such as `world-map`.
- A short watchlist of people or entities, most at risk first, with filters and View all.

### When not to use

- Hundreds of rows to sort by any column and filter freely – use [Data Table](data-table.md).
- The details of one entity, field by field – use [Text Details](text-details.md).
- A queue of items waiting for someone to check them – use [Verification Queue](verification-queue.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Stats** `.ui-rcl__stats` – the page's figures above the list
2. **Filters** `.ui-rcl__filters` – All and each status with rows, with counts
3. **Group** `.ui-rcl__group-head` – the group's name and how many rows it has
4. **Row** `.ui-rcl__row` – one record; an option when `selectable`
6. **Title** `.ui-rcl__title` – the title and subtitle
7. **Value** `.ui-rcl__value` – the identifier, masked until shown, with its label
8. **Note** `.ui-rcl__note` – one quiet line, tinted for a warning or danger status
9. **Amount** `.ui-rcl__amount` – a formatted amount and what it is
10. **Status** `.ui-rcl__pill` – the status as a tint, a mark and a word
11. **Show** `.ui-rcl__reveal` – shows or masks the value again
12. **Copy** `.ui-rcl__copy` – copies a shown value
13. **Action** `.ui-rcl__action` – one of your actions
14. **Open** `.ui-rcl__open` – opens the record
15. **View all** `.ui-rcl__all` – asks the page for the full list

## Looks

Standard is a white card on a gray tray, with the header on the tray above it and medium-weight titles. Clean is one
white card with the header as its first row. The pills, masking and buttons are the same in both. Below 520px of
width the amount and the status move under the title.

## Usage

### HTML

```html
<tc-record-list id="assets" heading="Assets" noun="asset"></tc-record-list>

<script type="module">
  import "@adamstavely/trenchcoat/record-list";
  import "@adamstavely/trenchcoat/tokens.css";

  const list = document.querySelector("#assets");
  list.groups = [{ id: "vehicles", label: "Vehicles" }, { id: "devices", label: "Devices" }];
  list.records = [
    { id: "v1", group: "vehicles", icon: "car", title: "Audi A6 Avant", value: "AB-441-KX", valueLabel: "Plate", status: "confirmed" },
    { id: "d1", group: "devices", icon: "laptop", title: "MacBook Pro 14", value: "C02FK3QXMD6T", valueLabel: "Serial", status: "flagged" },
  ];
  list.addEventListener("tc-revealed-change", (e) => console.log("revealed", e.detail.id));
  list.addEventListener("tc-open", (e) => console.log("open", e.detail.id));
</script>
```

### React / Next.js

```tsx
import { RecordList, type RecordItem } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const accounts: RecordItem[] = [
  { id: "a1", icon: "bank-card", title: "Banque Rhône", subtitle: "Lyon, France", value: "FR7630006000011234567890189", valueLabel: "IBAN", mask: "iban", amount: { value: 298000, label: "Flagged · 90 days" }, status: "flagged" },
  { id: "a2", icon: "bank-card", title: "Crédit Saône", value: "FR7614508000400556677881234", valueLabel: "IBAN", mask: "iban", status: "active" },
];

export function Accounts() {
  return (
    <RecordList
      title="Linked accounts"
      noun="account"
      openLabel="View"
      records={accounts}
      stats={[{ id: "vol", label: "Flagged volume", value: "€428K", detail: "last 90 days" }]}
      onOpen={(record) => console.log(record.id)}
      onRevealedChange={(ids) => console.log(ids)}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/record-list";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

defineProps<{ records: TcRecordList["records"]; groups: TcRecordList["groups"] }>();
const onOpen = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-record-list :records="records" :groups="groups" @tc-open="onOpen"></tc-record-list>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { RecordList } from "@adamstavely/trenchcoat/angular/record-list";
import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

@Component({
  selector: "app-record-list-example",
  imports: [RecordList],
  template: `<tc-record-list [records]="records()" [groups]="groups()" (tc-open)="onOpen($event)"></tc-record-list>`,
})
export class RecordListExample {
  readonly records = input.required<TcRecordList["records"]>();
  readonly groups = input.required<TcRecordList["groups"]>();
  onOpen(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/record-list";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

  let { records, groups }: { records: TcRecordList["records"]; groups: TcRecordList["groups"] } = $props();
  let el: TcRecordList;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-open", on);
    return () => el.removeEventListener("tc-open", on);
  });
</script>

<tc-record-list bind:this={el} {records} {groups}></tc-record-list>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Records"` | The heading, and the list's name |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading |
| `records` | – | `RecordItem[]` | `[]` | The records, in order |
| `groups` | – | `RecordGroup[]` | `[]` | The groups' names and order; rows name theirs with `group`. An empty group is left out; none for one flat list |
| `stats` | – | `RecordStat[]` | `[]` | Stats shown in a strip above the list: { id, label, value, detail? } |
| `statuses` | – | `Record<string, RecordStatus>` | `{}` | Statuses' names and tones, merged over the defaults; their order is the order `sort="status"` uses |
| `masked` | `masked` | `boolean` | `true` | Masks values until revealed; set false to show them in full |
| `revealed` | – | `string[]` | `[]` | The ids whose values are shown. Changed by the user unless a tc-revealed-change listener calls preventDefault() |
| `copyable` | `copyable` | `boolean` | `false` | Adds Copy to every row whose value is shown |
| `actions` | – | `RecordAction[]` | `[]` | Actions added to every row, e.g. [{ id: "message", label: "Message" }]; they fire tc-action |
| `openLabel` | `open-label` | `string` | `"Open"` | The label of each row's Open button ("View", "Open"); empty for none |
| `selectable` | `selectable` | `boolean` | `false` | Makes the list a single-select listbox: rows are picked rather than holding buttons |
| `selected` | – | `string \| null` | `null` | The picked row, when `selectable`. Changed by the user unless a tc-selected-change listener calls preventDefault() |
| `sort` | `sort` | `RecordSort` | `"none"` | "none": as given (default) · "status": in the statuses' order, then by title · "title": by title |
| `filters` | `filters` | `boolean` | `false` | Shows filter chips: All and each status that has rows, with counts |
| `filter` | `filter` | `string` | `"all"` | The status shown, or "all". Changed by the user unless a tc-filter-change listener calls preventDefault() |
| `limit` | `limit` | `number \| undefined` | `undefined` | Shows only the first this many rows; all when unset |
| `viewAll` | `view-all` | `string` | `""` | A View all button's text under the list (fires tc-action { action: "view-all" }); empty for none |
| `statusCounts` | `status-counts` | `boolean` | `false` | Counts the rows by status in the header, instead of a total |
| `noun` | `noun` | `string` | `"record"` | What one row is, for the total: "account", "asset" |
| `nouns` | `nouns` | `string \| undefined` | `undefined` | The plural of `noun`; by default `noun` + "s" |
| `currency` | `currency` | `string` | `"EUR"` | The currency for amounts that don't name their own, e.g. "EUR" |
| `locale` | `locale` | `string \| undefined` | `undefined` | The language for amounts, e.g. "fr-FR"; by default the browser's |
| `empty` | `empty` | `string` | `"Nothing on record."` | Shown when there are no records |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-open` | – | No | Open was pressed on a row ({ id, record }: RecordOpen) |
| `tc-revealed-change` | – | Yes | A value was shown or masked again ({ revealed, id, shown }: RecordRevealedChange); cancelable – prevented, it stays as it was |
| `tc-selected-change` | – | Yes | A row was picked or cleared, when `selectable` ({ selected, record }: RecordSelectedChange); cancelable – prevented, `selected` stays as it was |
| `tc-filter-change` | – | Yes | A status filter was chosen ({ filter }: RecordFilterChange); cancelable – prevented, `filter` stays as it was |
| `tc-copy` | – | Yes | Copy was pressed ({ record, text }: RecordCopy); cancelable – prevented, nothing is copied |
| `tc-action` | – | No | A row action ({ action, record }) or View all ({ action: "view-all" }) was pressed (RecordActionEvent) |

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `defaultRecordStatuses: Record<string, RecordStatus>` | The statuses' names and tones used when the page gives none |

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
| `records` | `el.records = …;` | `<… records={…} />` | `<tc-record-list :records="…">` | `<tc-record-list [records]="…">` | `<tc-record-list {records}>` |
| `groups` | `el.groups = …;` | `<… groups={…} />` | `<tc-record-list :groups="…">` | `<tc-record-list [groups]="…">` | `<tc-record-list {groups}>` |
| `stats` | `el.stats = …;` | `<… stats={…} />` | `<tc-record-list :stats="…">` | `<tc-record-list [stats]="…">` | `<tc-record-list {stats}>` |
| `statuses` | `el.statuses = …;` | `<… statuses={…} />` | `<tc-record-list :statuses="…">` | `<tc-record-list [statuses]="…">` | `<tc-record-list {statuses}>` |
| `revealed` | `el.revealed = …;` | `<… revealed={…} />` | `<tc-record-list :revealed="…">` | `<tc-record-list [revealed]="…">` | `<tc-record-list {revealed}>` |
| `actions` | `el.actions = …;` | `<… actions={…} />` | `<tc-record-list :actions="…">` | `<tc-record-list [actions]="…">` | `<tc-record-list {actions}>` |
| `selected` | `el.selected = …;` | `<… selected={…} />` | `<tc-record-list :selected="…">` | `<tc-record-list [selected]="…">` | `<tc-record-list {selected}>` |

*Also attributes: `heading`, `description`, `masked`, `copyable`, `open-label`, `selectable`, `sort`, `filters` and 10 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-open` | No | `el.addEventListener("tc-open", (e) => …)` | `onOpen={…}` | `@tc-open="…"` | `(tc-open)="…($event)"` | `el.addEventListener("tc-open", …)` |
| `tc-revealed-change` | Yes | `el.addEventListener("tc-revealed-change", (e) => …)` | `ref.current.addEventListener("tc-revealed-change", …)` | `@tc-revealed-change="…"` | `(tc-revealed-change)="…($event)"` | `el.addEventListener("tc-revealed-change", …)` |
| `tc-selected-change` | Yes | `el.addEventListener("tc-selected-change", (e) => …)` | `ref.current.addEventListener("tc-selected-change", …)` | `@tc-selected-change="…"` | `(tc-selected-change)="…($event)"` | `el.addEventListener("tc-selected-change", …)` |
| `tc-filter-change` | Yes | `el.addEventListener("tc-filter-change", (e) => …)` | `ref.current.addEventListener("tc-filter-change", …)` | `@tc-filter-change="…"` | `(tc-filter-change)="…($event)"` | `el.addEventListener("tc-filter-change", …)` |
| `tc-copy` | Yes | `el.addEventListener("tc-copy", (e) => …)` | `onCopyValue={…}` | `@tc-copy="…"` | `(tc-copy)="…($event)"` | `el.addEventListener("tc-copy", …)` |
| `tc-action` | No | `el.addEventListener("tc-action", (e) => …)` | `onViewAll={…}` | `@tc-action="…"` | `(tc-action)="…($event)"` | `el.addEventListener("tc-action", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `revealed`, `selected` and `filter` itself unless a listener calls `preventDefault()` on `tc-revealed-change`, `tc-selected-change` or `tc-filter-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-record-list id="record-list"></tc-record-list>

<script type="module">
  import "@adamstavely/trenchcoat/record-list";

  const el = document.querySelector("#record-list");
  el.addEventListener("tc-revealed-change", (e) => {
    e.preventDefault(); // the element keeps its revealed…
    if (allowed(e.detail.revealed)) el.revealed = e.detail.revealed; // …until the app sets it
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
import "@adamstavely/trenchcoat/record-list";
import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

const props = defineProps<{ initial: TcRecordList["revealed"] }>();
const revealed = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onRevealedChange = (e: CustomEvent<{ revealed: TcRecordList["revealed"] }>) => {
  e.preventDefault();
  revealed.value = e.detail.revealed;
};
</script>

<template>
  <tc-record-list :revealed="revealed" @tc-revealed-change="onRevealedChange"></tc-record-list>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { RecordList } from "@adamstavely/trenchcoat/angular/record-list";
import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

@Component({
  selector: "app-controlled-record-list",
  imports: [RecordList],
  template: `<tc-record-list [revealed]="revealed()" (tc-revealed-change)="onRevealedChange($event)"></tc-record-list>`,
})
export class ControlledRecordList {
  readonly initial = input.required<TcRecordList["revealed"]>();
  readonly revealed = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onRevealedChange(e: CustomEvent<{ revealed: TcRecordList["revealed"] }>) {
    e.preventDefault();
    this.revealed.set(e.detail.revealed);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/record-list";
  import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";

  let { initial }: { initial: TcRecordList["revealed"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let revealed = $derived(initial);
  let el: TcRecordList;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      revealed = (e as CustomEvent<{ revealed: TcRecordList["revealed"] }>).detail.revealed;
    };
    el.addEventListener("tc-revealed-change", on);
    return () => el.removeEventListener("tc-revealed-change", on);
  });
</script>

<tc-record-list bind:this={el} {revealed}></tc-record-list>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-record-list")` returns a `TcRecordList` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";`
- **React / Next.js:** Props: `import type { RecordListProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof RecordList>`. The element class, for refs: `import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcRecordList["records"]` with `import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";`
- **Angular:** The directive types the template: `[records]` takes `TcRecordList["records"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcRecordList } from "@adamstavely/trenchcoat/record-list";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading, and the list's name |
| `revealed` | `string[]` | The ids whose values are shown – controlled when given |
| `defaultRevealed` | `string[]` | The ids shown on mount when `revealed` isn't controlled |
| `onRevealedChange` | `(revealed: string[]) => void` | A value was shown or masked again; `revealed` is the new list |
| `selected` | `string \| null` | The picked row, when `selectable` – controlled when given (null for none) |
| `defaultSelected` | `string \| null` | The row picked on mount when `selected` isn't controlled |
| `onSelectedChange` | `(selected: string \| null, record?: RecordItem) => void` | A row was picked or cleared; `record` is the picked one |
| `filter` | `string` | The status shown, or "all" – controlled when given |
| `defaultFilter` | `string` | The status shown on mount when `filter` isn't controlled |
| `onFilterChange` | `(filter: string) => void` | A status filter was chosen |
| `onOpen` | `(record: RecordItem) => void` | Open was pressed on a row |
| `onCopyValue` | `(record: RecordItem, text: string) => boolean \| void` | Copy was pressed; return false to stop the copy |
| `onAction` | `(action: string, record: RecordItem) => void` | One of the page's row actions was pressed |
| `onViewAll` | `() => void` | View all was pressed |

*Renamed or hidden on the wrapper: `heading`, `revealed`, `selected`, `filter`, `onCopy`, `children`*

## Accessibility

### Keyboard

By default the rows' buttons are one tab stop across every group; inside the list the arrows move between them.

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves to the same button in the previous or next row, across groups |
| ← / → | Moves between a row's buttons: Show, Copy, actions, Open |
| Home / End | Moves to the first or last row |
| Enter / Space | Presses the button |
| Tab | Leaves the list; the filter chips and View all are tab stops of their own |

With `selectable`, the rows themselves are one tab stop:

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves to the previous or next row |
| Home / End | Moves to the first or last row |
| Enter / Space | Picks the row, or clears it if it's picked |
| Escape | Clears the pick |

### Screen readers

The list is named by the heading; in groups, each group is a section named by its header, which reads its count,
“Vehicles, 2 assets”. A button list is described by “Up and down arrows move between rows, left and right between a
row's buttons”. A masked value reads its label and what's left, “Plate ending 1-KX, hidden” or “Email at example.com,
hidden”; a shown one reads in full. Show is a toggle button (`aria-pressed`) named with the value and the row, “Show
plate, Audi A6”; Copy, the actions and Open are named the same way, “Copy email, Primary”, “Open Audi A6”. With
`selectable` the list is a listbox of options with `aria-selected`; in groups, each group is its own listbox sharing
one tab stop and one pick. Showing, hiding, copying and picking are confirmed in a polite status message, “Audi A6
plate shown”, “Warehouse 7 selected”. Status pills read their word; marks, icons and avatars are hidden.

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
| Container size queries | 105 | 110 | 16 | 16 | internal/record-list | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/record-list, internal/kit | Focus rings for keyboard users. |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | internal/util | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/record-list, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | itself | Copy buttons. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/record-list, internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-05 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.1 KB | 5.8 KB |
| Lit · the library every element is built on, the parts it uses | 20.6 KB | – |
| `internal/record-list` · Shared Trenchcoat code | 19.7 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/masked-rows` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.2 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/safe-media` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **46.4 KB** | **14.1 KB** |
| With Lit – the first component on a page | 67.9 KB | 21.3 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.5 ms** | the gallery demo's data, 159 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of records replaced |
| First on the page | 8.0 ms | default properties; includes adding its CSS to the document |
| 100 items | 14 ms | records: first render, 3,183 nodes; update 3.1 ms |
| 1,000 items | 147 ms | records: first render, 31,533 nodes; update 21 ms |

1,000 items of records: 147 ms. It renders every item, so a first render passes 50 ms (a long task) at about 340 items – page or filter longer lists.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- Timers: `setTimeout`.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Write the title the way people recognise the record: “Banque Rhône”, “iPhone 15 Pro”, “Passport”.
- Set `valueLabel` to what the value is – “Plate”, “IBAN”, “Email” – so a masked value still makes sense.
- Pick `mask` by the value: `iban` keeps the country and check digits, `email` the domain, `phone` the last two
  digits, `address` the town; `tail`, the default, keeps the last four characters.
- Keep meta short: a type, a reference, a date in words.
- Give your statuses in `statuses`, in the order `sort="status"` should use: `{ critical: { label: "Critical", tone:
  "danger" }, … }`.
- Set `noun` (and `nouns` when it isn't just an “s”) so the total reads “4 accounts”.

## Do and don't

### Do

- Keep `masked` on wherever identifiers are personal data, and log reveals from `tc-revealed-change`.
- Keep each list to one kind of record, and each group short.
- Use `selectable` with a map or a detail panel that shows the pick.

### Don't

- Don't put a full identifier in `meta` or `note`; that defeats the masking.
- Don't use tones for anything but the record's status.
- Don't mix buttons and selection: a `selectable` list has no row buttons.

## Related

- [Data Table](data-table.md) – Spreadsheet-style table: select cells and ranges, edit in place, copy and paste, undo and sort
- [Text Details](text-details.md) – Contact details, identifiers, coordinates, ISBNs and times in a passage, found, checked and marked: hover, focus or right-click one for its card – what it is, Copy, links, a map, the time in your zone, and what the app knows
- [Verification Queue](verification-queue.md) – Every claim worth checking from a session in one queue – verified, can't verify, incorrect or dismissed, with its source, before anything is exported
- [World Map Continental](../illustrations/world-map.md) – World map with one highlighted continent and a pastel band along its coastline, switchable between all six

## Changelog

- **[Record List](#)** (`tc-record-list`) covers accounts, assets, documents, contact points, places and a watchlist: masked identifiers shown one at a time, statuses, groups, stats, filters and selection.
