<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Commit History

**Workspace & sessions** · New

the commits on a branch by day, with checks, refs and copyable hashes, merges that fold their commits, picking two to compare, and Load more

- **Element:** `<tc-commit-history>`
- **Size:** 10.4 KB gzip · 33.3 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/commit-history";` |
| React / Next.js | `import { CommitHistory } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/commit-history";` · tags starting with tc- are custom elements |
| Angular | `import { CommitHistory } from "@adamstavely/trenchcoat/angular/commit-history";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/commit-history";` |

## Example

The live example is in the gallery at `#/commit-history`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The commits on a branch, newest first, under date headings: Today, Yesterday, then dates. A row has the subject, the
author's initials and name, when it was made, how its checks went (passed, failed or running, with a mark and a word),
refs such as tags and remote branches, and the short hash with a copy button. A commit with a longer message has a
button that shows it. A merge commit folds the commits it brought in under "Merged 3 commits from feature/plot-maps".

Pick two commits with their checkboxes and press Compare: the element fires `tc-compare` with the older one as `from`.
Pressing a subject fires `tc-open`, and Load more at the end fires `tc-load-more` and shows it's loading until the page
clears `loading`.

### When to use

- The history of a branch beside a pull request, a deployment or a dataset's pipeline.
- Picking two points in history to compare.

### When not to use

- Which branch a session is on – use [Branch Switcher](branch-switcher.md).
- The changes in one pull request – use [Pull Request](pull-request.md) or [Change List](change-list.md).
- Saved versions of a document – use [Version History](version-history.md).
- The lines that changed – use [Diff Viewer](diff-viewer.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Compare bar** `.ui-cmth__bar` – `.ui-cmth__hint` and `.ui-cmth__compare`
2. **Day** `.ui-cmth__day` – Today, Yesterday or a date
3. **Row** `.ui-cmth__row` – one commit; `data-picked` when picked, `data-nested` inside a merge
4. **Checkbox** `.ui-cmth__select` – picks the commit for comparing
5. **Avatar** `.ui-cmth__avatar` – the author's initials
6. **Subject** `.ui-cmth__subject` – opens the commit; `.ui-cmth__ref` chips follow it
7. **Meta** `.ui-cmth__meta` – `.ui-cmth__author`, `.ui-cmth__time` and `.ui-cmth__checks`
9. **Hash** `.ui-cmth__hash` – the short hash; copies the full one
10. **Merge** `.ui-cmth__merge-toggle` – folds the merged commits
11. **Load more** `.ui-cmth__load`

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first row.
`bare` drops the tray and card. Below 26rem the author's name and the short hash drop; the initials and the copy button
stay. A page can set `--tc-cmth-check`, the checkbox's size.

## Usage

### HTML

```html
<tc-commit-history id="history" branch="main" has-more></tc-commit-history>

<script type="module">
  import "@adamstavely/trenchcoat/commit-history";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#history");
  el.commits = [
    { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate the moisture sensors", author: "Imani Okafor", time: Date.now() - 3_600_000, checks: "running" },
    { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: Date.now() - 86_400_000, checks: "passed", refs: ["v2.4.0"] },
  ];
  el.addEventListener("tc-compare", (e) => console.log("Compare", e.detail.from, e.detail.to));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { CommitHistory, type CommitItem } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const commits: CommitItem[] = [
  { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate the moisture sensors", author: "Imani Okafor", time: "2026-11-12T14:30:00Z", checks: "running" },
  { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: "2026-11-11T10:00:00Z", checks: "passed", refs: ["v2.4.0"] },
];

export function History() {
  const [selected, setSelected] = useState<string[]>([]);
  return <CommitHistory branch="main" commits={commits} selected={selected} onSelectedChange={setSelected} onTcCompare={(e) => console.log(e.detail.from, e.detail.to)} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/commit-history";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

defineProps<{ commits: TcCommitHistory["commits"]; selected: TcCommitHistory["selected"] }>();
const onSelectedChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-commit-history :commits="commits" :selected="selected" @tc-selected-change="onSelectedChange"></tc-commit-history>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { CommitHistory } from "@adamstavely/trenchcoat/angular/commit-history";
import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

@Component({
  selector: "app-commit-history-example",
  imports: [CommitHistory],
  template: `<tc-commit-history [commits]="commits()" [selected]="selected()" (tc-selected-change)="onSelectedChange($event)"></tc-commit-history>`,
})
export class CommitHistoryExample {
  readonly commits = input.required<TcCommitHistory["commits"]>();
  readonly selected = input.required<TcCommitHistory["selected"]>();
  onSelectedChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/commit-history";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

  let { commits, selected }: { commits: TcCommitHistory["commits"]; selected: TcCommitHistory["selected"] } = $props();
  let el: TcCommitHistory;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-selected-change", on);
    return () => el.removeEventListener("tc-selected-change", on);
  });
</script>

<tc-commit-history bind:this={el} {commits} {selected}></tc-commit-history>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Commits"` | The heading; empty draws no header |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading; by default the branch |
| `branch` | `branch` | `string` | `""` | The branch the commits are on |
| `commits` | – | `CommitItem[]` | `[]` | The commits, newest first |
| `selected` | – | `string[]` | `[]` | The hashes picked for comparing, at most two. Changed by the checkboxes unless a tc-selected-change listener calls preventDefault() |
| `expanded` | – | `string[]` | `[]` | The merge commits whose commits are shown. Changed by their toggles unless a tc-expanded-change listener calls preventDefault() |
| `hasMore` | `has-more` | `boolean` | `false` | Shows Load more at the end |
| `loading` | `loading` | `boolean` | `false` | More commits are on the way; set by Load more unless prevented – clear it when they arrive |
| `comparable` | `comparable` | `boolean` | `true` | Offers the checkboxes and Compare |
| `labels` | – | `Partial<CommitHistoryLabels>` | `{}` | Rename any of the words, over the defaults |
| `now` | `now` | `number \| undefined` | `undefined` | The time now, epoch ms; by default the element's own clock |
| `locale` | `locale` | `string \| undefined` | `undefined` | The language for times and dates, e.g. "en-GB"; by default the browser's |
| `bare` | `bare` | `boolean` | `false` | Drops the tray and card |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-selected-change` | – | Yes | A commit was picked or unpicked for comparing ({ selected }: CommitSelectedChange); cancelable – prevented, `selected` stays as it was |
| `tc-expanded-change` | – | Yes | A merge opened or closed ({ expanded }: CommitExpandedChange); cancelable – prevented, `expanded` stays as it was |
| `tc-compare` | – | No | Compare was pressed with two commits picked ({ from, to }: CommitCompare) |
| `tc-open` | – | Yes | A commit's subject was pressed ({ sha, commit }: CommitOpen); cancelable |
| `tc-copy` | – | Yes | A hash was copied ({ sha }: CommitCopy); cancelable – prevented, nothing is copied |
| `tc-load-more` | – | Yes | Load more was pressed ({ after }: CommitLoadMore); cancelable – prevented, `loading` isn't set |

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `defaultCommitHistoryLabels: CommitHistoryLabels` | The words used when the page gives none. `merged` takes {count} and {branch}; `compare` takes {from} and {to} |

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
| `commits` | `el.commits = …;` | `<… commits={…} />` | `<tc-commit-history :commits="…">` | `<tc-commit-history [commits]="…">` | `<tc-commit-history {commits}>` |
| `selected` | `el.selected = …;` | `<… selected={…} />` | `<tc-commit-history :selected="…">` | `<tc-commit-history [selected]="…">` | `<tc-commit-history {selected}>` |
| `expanded` | `el.expanded = …;` | `<… expanded={…} />` | `<tc-commit-history :expanded="…">` | `<tc-commit-history [expanded]="…">` | `<tc-commit-history {expanded}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-commit-history :labels="…">` | `<tc-commit-history [labels]="…">` | `<tc-commit-history {labels}>` |

*Also attributes: `heading`, `description`, `branch`, `has-more`, `loading`, `comparable`, `now`, `locale` and 2 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-selected-change` | Yes | `el.addEventListener("tc-selected-change", (e) => …)` | `ref.current.addEventListener("tc-selected-change", …)` | `@tc-selected-change="…"` | `(tc-selected-change)="…($event)"` | `el.addEventListener("tc-selected-change", …)` |
| `tc-expanded-change` | Yes | `el.addEventListener("tc-expanded-change", (e) => …)` | `ref.current.addEventListener("tc-expanded-change", …)` | `@tc-expanded-change="…"` | `(tc-expanded-change)="…($event)"` | `el.addEventListener("tc-expanded-change", …)` |
| `tc-compare` | No | `el.addEventListener("tc-compare", (e) => …)` | `onTcCompare={…}` | `@tc-compare="…"` | `(tc-compare)="…($event)"` | `el.addEventListener("tc-compare", …)` |
| `tc-open` | Yes | `el.addEventListener("tc-open", (e) => …)` | `onTcOpen={…}` | `@tc-open="…"` | `(tc-open)="…($event)"` | `el.addEventListener("tc-open", …)` |
| `tc-copy` | Yes | `el.addEventListener("tc-copy", (e) => …)` | `onTcCopy={…}` | `@tc-copy="…"` | `(tc-copy)="…($event)"` | `el.addEventListener("tc-copy", …)` |
| `tc-load-more` | Yes | `el.addEventListener("tc-load-more", (e) => …)` | `onTcLoadMore={…}` | `@tc-load-more="…"` | `(tc-load-more)="…($event)"` | `el.addEventListener("tc-load-more", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `selected` and `expanded` itself unless a listener calls `preventDefault()` on `tc-selected-change` or `tc-expanded-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-commit-history id="commit-history"></tc-commit-history>

<script type="module">
  import "@adamstavely/trenchcoat/commit-history";

  const el = document.querySelector("#commit-history");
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
import "@adamstavely/trenchcoat/commit-history";
import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

const props = defineProps<{ initial: TcCommitHistory["selected"] }>();
const selected = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onSelectedChange = (e: CustomEvent<{ selected: TcCommitHistory["selected"] }>) => {
  e.preventDefault();
  selected.value = e.detail.selected;
};
</script>

<template>
  <tc-commit-history :selected="selected" @tc-selected-change="onSelectedChange"></tc-commit-history>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { CommitHistory } from "@adamstavely/trenchcoat/angular/commit-history";
import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

@Component({
  selector: "app-controlled-commit-history",
  imports: [CommitHistory],
  template: `<tc-commit-history [selected]="selected()" (tc-selected-change)="onSelectedChange($event)"></tc-commit-history>`,
})
export class ControlledCommitHistory {
  readonly initial = input.required<TcCommitHistory["selected"]>();
  readonly selected = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onSelectedChange(e: CustomEvent<{ selected: TcCommitHistory["selected"] }>) {
    e.preventDefault();
    this.selected.set(e.detail.selected);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/commit-history";
  import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";

  let { initial }: { initial: TcCommitHistory["selected"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let selected = $derived(initial);
  let el: TcCommitHistory;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      selected = (e as CustomEvent<{ selected: TcCommitHistory["selected"] }>).detail.selected;
    };
    el.addEventListener("tc-selected-change", on);
    return () => el.removeEventListener("tc-selected-change", on);
  });
</script>

<tc-commit-history bind:this={el} {selected}></tc-commit-history>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-commit-history")` returns a `TcCommitHistory` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";`
- **React / Next.js:** Props: `import type { CommitHistoryProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof CommitHistory>`. The element class, for refs: `import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcCommitHistory["commits"]` with `import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";`
- **Angular:** The directive types the template: `[commits]` takes `TcCommitHistory["commits"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcCommitHistory } from "@adamstavely/trenchcoat/commit-history";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading; "" leaves the header out |
| `selected` | `string[]` | The hashes picked for comparing – controlled when given |
| `defaultSelected` | `string[]` | At first, when `selected` isn't controlled |
| `onSelectedChange` | `(selected: string[]) => void` | A commit was picked or unpicked |
| `expanded` | `string[]` | The open merges' hashes – controlled when given |
| `defaultExpanded` | `string[]` | At first, when `expanded` isn't controlled |
| `onExpandedChange` | `(expanded: string[]) => void` | A merge opened or closed |

*Renamed or hidden on the wrapper: `heading`, `selected`, `expanded`, `children`*

## Accessibility

Follows the WAI-ARIA [Grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).

### Keyboard

| Key | What it does |
|---|---|
| Tab | Moves into the list (one stop), then to Load more |
| ↑ / ↓ | Move to the commit or merge above or below |
| ← / → | Move between a row's checkbox, subject, message and hash |
| Home / End | First or last control in the row; with Ctrl or ⌘, the first or last row |
| Space | Picks or unpicks the commit on its checkbox |
| Enter | Opens the commit, shows the message, copies the hash or folds the merge |

### Screen readers

The list is a `grid`, named by the heading, with a hidden description of the keys. Day headings are row headers. A
commit's checkbox is named after its subject; the subject is followed by the time and the checks in words ("Checks
failed"). The message and merge toggles report `aria-expanded`. Copying, comparing and loading are announced through
`role="status"`.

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
| Container size queries | 105 | 110 | 16 | 16 | internal/commit-history-css | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/commit-history-css | Focus rings for keyboard users. |
| Object.hasOwn() | 93 | 92 | 15.4 | 15.4 | itself | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/commit-history-css, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Intl.RelativeTimeFormat | 71 (Edge 79) | 65 | 14 | 14 | itself | – |
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | internal/util | Copy buttons. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/commit-history-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.2 KB | 5.6 KB |
| Lit · the library every element is built on, the parts it uses | 19.5 KB | – |
| `internal/commit-history-css` · Shared Trenchcoat code | 8.0 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **33.3 KB** | **10.4 KB** |
| With Lit – the first component on a page | 54.0 KB | 17.1 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.4 ms** | the gallery demo's data, 136 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of commits replaced |
| First on the page | 8.7 ms | default properties; includes adding its CSS to the document |
| 100 items | 14 ms | commits: first render, 2,944 nodes; update 2.3 ms |
| 1,000 items | 131 ms | commits: first render, 29,269 nodes; update 15 ms |

1,000 items of commits: 131 ms. It renders every item, so a first render passes 50 ms (a long task) at about 380 items – page or filter longer lists.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- Timers: `setInterval, cleared`.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Reads the clock: `Date.now()`.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Pass `commits` newest first, with the full `sha`; the element shows seven characters.
- Use `refs` for tags and branch heads; keep them short.
- Give a merge's `commits` newest first too.
- Times are epoch ms or ISO strings; pass `now` for a stable page.

## Do and don't

### Do

- Append older commits after `tc-load-more` and clear `loading`.
- Let people copy the full hash – it's what they paste into a terminal.

### Don't

- Don't show checks as colour only – the element adds the word; keep it.
- Don't put the whole message in `subject`; the first line goes there, the rest in `body`.

## Related

- [Pull Request](pull-request.md) – one pull request at a glance: branches, review, checks, whether it can merge, and the button its state calls for.
- [Branch Switcher](branch-switcher.md) – the current branch with ahead/behind counts and a filterable list of worktrees, local and remote branches to switch to or create from.
- [Change List](change-list.md) – Proposed code changes as compact rows – state, title, where it is, lines added and removed, and its checks, with a menu per row and Show more.
- [Version History](version-history.md) – The versions of an agent, prompt or workflow – draft, active or deprecated, who and when, and what changed in behaviour
- [Diff Viewer](diff-viewer.md) – The changes to a set of files – totals, a row per file with its status and lines added and removed, opening to a line diff
