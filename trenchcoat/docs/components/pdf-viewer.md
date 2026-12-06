<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# PDF Viewer

**AI & chat** · New

a document with the passages an answer cites highlighted on its pages; page through, zoom, use the thumbnails and jump to each passage from the list

- **Element:** `<tc-pdf-viewer>`
- **Size:** 11.1 KB gzip · 36.7 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/pdf-viewer";` |
| React / Next.js | `import { PdfViewer } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/pdf-viewer";` · tags starting with tc- are custom elements |
| Angular | `import { PdfViewer } from "@adamstavely/trenchcoat/angular/pdf-viewer";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/pdf-viewer";` |

## Example

The live example is in the gallery at `#/pdf-viewer`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

A document with the passages an answer cites highlighted on its pages, so people can read a claim in its context
rather than take the answer's word for it. Pages are images (a rendered PDF page, a scan) or plain text, shown one at
a time or as one continuous scroll. A toolbar turns pages ("Page 4 of 12", Previous, Next and a field to jump to a
page) and zooms (fit to width, 100 %, in and out); a rail of thumbnails shows every page and how many passages it
holds. The cited passages are listed beside the page ("3 cited passages"): picking one goes to its page and scrolls
it into view, boxed on an image page and marked on a text page.

### When to use

- Showing the source behind a cited answer – the report, contract or paper the citation points at.
- When people need to see the words around a quote to judge it, not only the quote.
- Reviewing several passages in one long document, one after another.

### When not to use

- Checking values a model pulled out of a document, field by field – use [Extraction Review](extraction-review.md).
- Listing sources without opening them – use [Evidence List](evidence-list.md) or [Citation Sections](citation-sections.md).
- An answer with its claims and their support side by side – use [Claim Answer](claim-answer.md), and open this from a claim.

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Thumbnails** `.ui-pdfv__thumbs` – every page, the current one outlined, with a count of the passages on it; hidden below 640 px
2. **Toolbar** `.ui-pdfv__bar` – Previous, the page field and "of 12", Next, then Zoom out, Fit / the zoom level, Zoom in
3. **Page view** `.ui-pdfv__view` – the page (or every page, in scroll mode) in a scrolling well
4. **Passage box** `.ui-pdfv__box` – a passage on an image page, numbered; the picked one is filled and labelled
5. **Passage mark** `.ui-pdfv__mark` – a passage on a text page, marked in its tone
6. **Passages list** `.ui-pdfv__list` – "3 cited passages": number, label, page and the quote; below the page at narrow widths

## Looks

Standard puts the heading on the gray tray above a white card holding the thumbnails, the page and the list. Clean
is one white card with hairline dividers between the rail, the page and the list, and a quieter page well.

## Usage

### HTML

```html
<tc-pdf-viewer id="report" heading="Annual Report 2025" source="annual-report-2025.pdf"></tc-pdf-viewer>

<script type="module">
  import "@adamstavely/trenchcoat/pdf-viewer";
  import "@adamstavely/trenchcoat/tokens.css";

  const viewer = document.querySelector("#report");
  viewer.pages = [
    { src: "/reports/2025/p1.png", width: 1240, height: 1754, alt: "Cover" },
    { text: "Director's review\n\nRestored salt marsh stored 41% more carbon per hectare.", width: 1240, height: 1754 },
  ];
  viewer.highlights = [
    { id: "carbon", page: 2, label: "Carbon storage", quote: "41% more carbon per hectare" },
    { id: "cover", page: 1, label: "Title", rects: [{ x: 100, y: 600, w: 700, h: 120 }] },
  ];
  viewer.activeHighlight = "carbon";
  viewer.addEventListener("tc-page-change", (e) => console.log("page", e.detail.page));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { PdfViewer, type PdfHighlight, type PdfPage } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function CitedSource({ pages, highlights, cited }: { pages: PdfPage[]; highlights: PdfHighlight[]; cited: string }) {
  const [active, setActive] = useState<string | null>(cited);
  return (
    <PdfViewer
      title="Annual Report 2025"
      source="annual-report-2025.pdf"
      pages={pages}
      highlights={highlights}
      activeHighlight={active}
      onActiveHighlightChange={setActive}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/pdf-viewer";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

defineProps<{ pages: TcPdfViewer["pages"]; highlights: TcPdfViewer["highlights"] }>();
const onPageChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-pdf-viewer :pages="pages" :highlights="highlights" @tc-page-change="onPageChange"></tc-pdf-viewer>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { PdfViewer } from "@adamstavely/trenchcoat/angular/pdf-viewer";
import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

@Component({
  selector: "app-pdf-viewer-example",
  imports: [PdfViewer],
  template: `<tc-pdf-viewer [pages]="pages()" [highlights]="highlights()" (tc-page-change)="onPageChange($event)"></tc-pdf-viewer>`,
})
export class PdfViewerExample {
  readonly pages = input.required<TcPdfViewer["pages"]>();
  readonly highlights = input.required<TcPdfViewer["highlights"]>();
  onPageChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/pdf-viewer";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

  let { pages, highlights }: { pages: TcPdfViewer["pages"]; highlights: TcPdfViewer["highlights"] } = $props();
  let el: TcPdfViewer;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-page-change", on);
    return () => el.removeEventListener("tc-page-change", on);
  });
</script>

<tc-pdf-viewer bind:this={el} {pages} {highlights}></tc-pdf-viewer>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Document"` | Names the document |
| `source` | `source` | `string \| undefined` | `undefined` | The file it came from, e.g. "annual-report-2025.pdf" – the quiet line under the heading |
| `pages` | – | `PdfPage[]` | `[]` | The pages, in order |
| `highlights` | – | `PdfHighlight[]` | `[]` | The cited passages |
| `page` | `page` | `number` | `1` | The page shown, from 1 (tc-page-change) |
| `activeHighlight` | `active-highlight` | `string \| null` | `null` | The passage picked, by id (tc-active-highlight-change) |
| `mode` | `mode` | `"page" \| "scroll"` | `"page"` | "page": one page at a time; "scroll": every page in one scroll |
| `zoom` | `zoom` | `"fit" \| number` | `"fit"` | "fit": the page fills the width; a number: its scale, 1 being 100 % |
| `hideThumbnails` | `hide-thumbnails` | `boolean` | `false` | Leaves out the thumbnails rail |
| `passagesLabel` | `passages-label` | `string` | `"{n} cited passages"` | The passages list's heading; {n} is the count |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-page-change` | – | Yes | The page changed (`PdfPageChange`: `{ page }`); cancelable – prevented, `page` stays as it was |
| `tc-active-highlight-change` | – | Yes | A passage was picked (`PdfActiveHighlightChange`: `{ activeHighlight, highlight }`); cancelable – prevented, `activeHighlight` stays as it was |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `go(p: number)` | `void` | Goes to page p (from 1); true when it changed |
| `pick(id: string \| null)` | `void` | Picks a passage (tc-active-highlight-change); it's then shown: its page, the passage scrolled into view |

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
| `pages` | `el.pages = …;` | `<… pages={…} />` | `<tc-pdf-viewer :pages="…">` | `<tc-pdf-viewer [pages]="…">` | `<tc-pdf-viewer {pages}>` |
| `highlights` | `el.highlights = …;` | `<… highlights={…} />` | `<tc-pdf-viewer :highlights="…">` | `<tc-pdf-viewer [highlights]="…">` | `<tc-pdf-viewer {highlights}>` |

*Also attributes: `heading`, `source`, `page`, `active-highlight`, `mode`, `zoom`, `hide-thumbnails`, `passages-label` and 1 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-page-change` | Yes | `el.addEventListener("tc-page-change", (e) => …)` | `onPageChange={…}` | `@tc-page-change="…"` | `(tc-page-change)="…($event)"` | `el.addEventListener("tc-page-change", …)` |
| `tc-active-highlight-change` | Yes | `el.addEventListener("tc-active-highlight-change", (e) => …)` | `ref.current.addEventListener("tc-active-highlight-change", …)` | `@tc-active-highlight-change="…"` | `(tc-active-highlight-change)="…($event)"` | `el.addEventListener("tc-active-highlight-change", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `page` and `activeHighlight` itself unless a listener calls `preventDefault()` on `tc-page-change` or `tc-active-highlight-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-pdf-viewer id="pdf-viewer"></tc-pdf-viewer>

<script type="module">
  import "@adamstavely/trenchcoat/pdf-viewer";

  const el = document.querySelector("#pdf-viewer");
  el.addEventListener("tc-page-change", (e) => {
    e.preventDefault(); // the element keeps its page…
    if (allowed(e.detail.page)) el.page = e.detail.page; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

```tsx
import { useState, type ComponentProps } from "react";
import { PdfViewer } from "@adamstavely/trenchcoat/react";

type Own = ComponentProps<typeof PdfViewer>;
type Props = Omit<Own, "page" | "onPageChange"> & { initial: NonNullable<Own["page"]> };

// Controlled: passing page makes the wrapper prevent the element's own change; the app sets it
export function ControlledPdfViewer({ initial, ...props }: Props) {
  const [page, setPage] = useState<Own["page"]>(initial);
  return <PdfViewer {...props} page={page} onPageChange={(next) => setPage(next)} />;
}
```

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/pdf-viewer";
import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

const props = defineProps<{ initial: TcPdfViewer["page"] }>();
const page = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onPageChange = (e: CustomEvent<{ page: TcPdfViewer["page"] }>) => {
  e.preventDefault();
  page.value = e.detail.page;
};
</script>

<template>
  <tc-pdf-viewer :page="page" @tc-page-change="onPageChange"></tc-pdf-viewer>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { PdfViewer } from "@adamstavely/trenchcoat/angular/pdf-viewer";
import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

@Component({
  selector: "app-controlled-pdf-viewer",
  imports: [PdfViewer],
  template: `<tc-pdf-viewer [page]="page()" (tc-page-change)="onPageChange($event)"></tc-pdf-viewer>`,
})
export class ControlledPdfViewer {
  readonly initial = input.required<TcPdfViewer["page"]>();
  readonly page = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onPageChange(e: CustomEvent<{ page: TcPdfViewer["page"] }>) {
    e.preventDefault();
    this.page.set(e.detail.page);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/pdf-viewer";
  import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";

  let { initial }: { initial: TcPdfViewer["page"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let page = $derived(initial);
  let el: TcPdfViewer;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      page = (e as CustomEvent<{ page: TcPdfViewer["page"] }>).detail.page;
    };
    el.addEventListener("tc-page-change", on);
    return () => el.removeEventListener("tc-page-change", on);
  });
</script>

<tc-pdf-viewer bind:this={el} {page}></tc-pdf-viewer>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-pdf-viewer")` returns a `TcPdfViewer` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";`
- **React / Next.js:** Props: `import type { PdfViewerProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof PdfViewer>`. The element class, for refs: `import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcPdfViewer["pages"]` with `import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";`
- **Angular:** The directive types the template: `[pages]` takes `TcPdfViewer["pages"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcPdfViewer } from "@adamstavely/trenchcoat/pdf-viewer";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | Names the document |
| `page` | `number` | The page shown, from 1. Controlled when defined – pass back what onPageChange reports |
| `defaultPage` | `number` | The first page shown when uncontrolled |
| `onPageChange` | `(page: number) => void` | The page changed – Previous / Next, the page field, a thumbnail, a passage on another page, or scrolling |
| `activeHighlight` | `string \| null` | The passage picked, by id. Controlled when defined |
| `defaultActiveHighlight` | `string \| null` | The passage picked at first when uncontrolled |
| `onActiveHighlightChange` | `(activeHighlight: string \| null, highlight: PdfHighlight \| null) => void` | A passage was picked in the list or on the page |

*Renamed or hidden on the wrapper: `heading`*

## Accessibility

Follows the WAI-ARIA [Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/).

### Keyboard

| Key | What it does |
|---|---|
| Page Down / Page Up | Next or previous page, from anywhere in the viewer |
| + / − | Zooms in or out a step (50 % to 200 %) |
| ↑ / ↓ | Moves between passages in the list, or pages in the thumbnails |
| Home / End | First or last passage, or first or last page |
| Enter or Space | Picks the passage or page |
| Enter (in the page field) | Goes to the page typed |
| Arrow keys (in the page view) | Scroll the page |

The thumbnails and the list are one tab stop each; the page view is its own tab stop so it can be scrolled.

### Screen readers

The toolbar is a `toolbar` named "Page and zoom". The page field is labelled "Page" and described by "of 12"; the
Fit button is a toggle (`aria-pressed`) that reads "Fit to width, now 125%". The thumbnails are a `nav` named
"Pages", the current page's button has `aria-current="page"` and reads its passage count ("4, 2 cited"). The page
view is a region named "Annual Report 2025, page 4 of 12"; each page image takes its `alt` and a text page is a
`document`. A marked passage starts with "Passage 2:", so it's found when reading the page; the boxes on image pages
are hidden, since the list carries the same passages. The list is a heading and an ordered list of buttons, the
picked one with `aria-current`. A status region says what changed: "Page 5 of 12", "Zoom 150%", "Passage 2 of 3:
Grant income, page 3".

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/pdf-viewer-parts, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | internal/pdf-viewer-parts | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/pdf-viewer-parts | Focus rings for keyboard users. |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/pdf-viewer-parts, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/pdf-viewer-parts, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | internal/pdf-viewer-parts | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 14.4 KB | 5.5 KB |
| Lit · the library every element is built on, the parts it uses | 22.0 KB | – |
| `internal/pdf-viewer-parts` · Shared Trenchcoat code | 12.6 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/safe-media` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **36.7 KB** | **11.2 KB** |
| With Lit – the first component on a page | 59.7 KB | 18.8 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.5 ms** | the gallery demo's data, 92 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of pages replaced |
| First on the page | 14 ms | default properties; includes adding its CSS to the document |
| 100 items | 5.6 ms | pages: first render, 476 nodes; update 0.6 ms |
| 1,000 items | 31 ms | pages: first render, 4,076 nodes; update 2.8 ms |

1,000 items of pages: 31 ms, 4,076 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled`.
- Timers: `setTimeout`.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Give each passage a short `label` – "Grant income", "Carbon storage" – and the `quote`, so the list reads without the page.
- Write `alt` for image pages that says what's on them; the default is only "Page 3 of <source>".
- Set `source` to the file name, so people know which document they're in.
- Use tones to mean something across the list – supports, contradicts, context – and say so nearby.

## Do and don't

### Do

- Open the viewer at the passage that was clicked: set `active-highlight` and the page follows.
- Keep `highlights` in step with the answer – a passage that's no longer cited shouldn't stay marked.
- Use scroll mode for short documents people read through; page mode for long ones they jump around.

### Don't

- Don't render whole PDFs into the element up front – pass page images as they're needed, or a few pages around the passage.
- Don't put the quote in `quote` with different spacing or punctuation from the page text – it's matched exactly as written.
- Don't show passages without a page – a citation people can't open isn't one.

## Related

- [Extraction Review](extraction-review.md) – Fields pulled from a document, each linked to its place on the page – confidence per field, accept, correct or reject, field by field from the keyboard
- [Citation Sections](citation-sections.md) – Where a work is cited – a donut of citing sections (Intro, Methods, Results, Discussion, Other) shaded darkest first, a legend with letter chips and counts, and the section under the pointer or focus with its share
- [Evidence List](evidence-list.md) – The exhibits behind a matter – reference, title, type, source with its grade, date, holder and a status in words, each opening onto its chain of custody with every step's hash, copyable, and whether the hashes agree
- [Claim Answer](claim-answer.md) – An answer you can check claim by claim – where each came from (a source, the model's knowledge, an inference), how sure it is, and the strongest case against it
