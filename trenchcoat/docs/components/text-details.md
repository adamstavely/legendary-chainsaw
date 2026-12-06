<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Text Details

**People & profiles** · New

Contact details, identifiers, coordinates, ISBNs and times in a passage, found, checked and marked: hover, focus or right-click one for its card – what it is, Copy, links, a map, the time in your zone, and what the app knows

- **Element:** `<tc-text-details>`
- **Size:** 33.7 KB gzip · 105.0 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/text-details";` |
| React / Next.js | `import { TextDetails } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/text-details";` · tags starting with tc- are custom elements |
| Angular | `import { TextDetails } from "@adamstavely/trenchcoat/angular/text-details";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/text-details";` |

## Example

The live example is in the gallery at `#/text-details`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Text worth a second look – a hand-over note, an incident report, a reading list, a maintenance notice, a model's
answer – with everything a reader might want to know more about found, checked and marked. Hover one for a moment,
focus it or right-click it, and a card shows what it is, with Copy and whatever your app knows about it. One element
covers every kind, so a passage that mentions an address, a CVE, a place and a time is still one element.

| Kinds | Found | Its card |
|---|---|---|
| `email`, `phone`, `url`, `handle` | addresses; international ("+44 20 7946 0958") and national ten- or eleven-digit numbers; http(s) and bare "www." links; "@name" and "@name@server" | mailbox and domain with Write email; country and Call; site, path and an http warning with Open; a handle's server; the app's name, picture, summary, fields and links |
| `doi`, `ip`, `hash`, `cve`, `tracking` | DOIs; IPv4 and IPv6 (with a /prefix); MD5, SHA-1, SHA-256 and SHA-512 hashes; CVE ids; UPS "1Z…" numbers and numbers after a carrier's name | the normalised value with Copy; prefix and doi.org; version, range and size; algorithm; year and NVD links; carrier; the app's title, severity chip, status, owner and network |
| `coordinate` | decimal pairs, decimals with hemispheres, degrees-minutes-seconds | the app's place (name, kind, address, elevation, time zone, picture), decimal and DMS with Copy, "Open in" mapping links and a map behind Show map |
| `isbn` | valid ISBN-10s and ISBN-13s, compact or hyphenated, with or without "ISBN" | the app's book (cover, title, authors, publisher, year, pages) and both forms with Copy |
| `time` | times with a zone: "06:00 UTC", "9 am ET", "14:00 GMT+1", ISO stamps, ranges | a tooltip: the time in the reader's zone, and the day when it differs – nothing to look up |

Lookalikes stay plain text: dates, version numbers, prices, ids, card numbers, numbers that fail a check digit, times
without a zone.

### When to use

- Notes, tickets and reports where readers want to know who an address belongs to, what an IP address is, where a
  position is or when a time falls for them, without leaving the page.
- Model answers that cite links, DOIs, places or books, so a reader can check them before opening anything.
- Anywhere people copy values out of text into another tool.

### When not to use

- A person's contact details as the main content – use [Person Links](person-links.md) or [Person Hovercard](person-hovercard.md).
- One known place to show on a map – use [Geo Location](geo-location.md).
- A link to one pull request – use [PR Link](pr-link.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Text** `.ui-txd__text` – the passage, shown as written
2. **Marks** `.ui-txd__mark` – something found in the text, focusable; `data-kind` says which kind
3. **Card** `.ui-txd__pop` – opened by hover, focus or right-click; `data-kind` and `data-family` say what it's for,

## Looks

Standard tints each mark with a soft accent fill and a solid underline, and gives the kind a tinted icon. Clean marks
with a dotted underline only and frames the icon with a hairline. Identifiers are set in the monospace face; times
get a dotted underline in both looks. The card is the shared floating surface. A page can set `--tc-txd-map-h` for
the map's height.

## Usage

### HTML

```html
<tc-text-details id="note"></tc-text-details>

<script type="module">
  import "@adamstavely/trenchcoat/text-details";
  import "@adamstavely/trenchcoat/tokens.css";

  const note = document.querySelector("#note");
  note.text = "Lead: priya.natarajan@example.org. CVE-2026-0001 hit 192.0.2.44 at 06:00 UTC, near 57.0412, -3.6127.";
  note.resolve = async (kind, value, signal) => {
    const res = await fetch(`/api/lookup?kind=${kind}&value=${encodeURIComponent(value)}`, { signal });
    return res.status === 404 ? null : res.json();
  };
  note.addEventListener("tc-copy", (e) => console.log("copied", e.detail.kind, e.detail.text));
</script>
```

### React / Next.js

```tsx
import { TextDetails, type TextDetailsInfo } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const known: Record<string, TextDetailsInfo> = {
  "email:priya.natarajan@example.org": { name: "Priya Natarajan", summary: "Security operations lead" },
  "cve:CVE-2026-0001": { title: "Heap overflow in the badge reader firmware", severity: "critical" },
};

export function HandOver() {
  return (
    <TextDetails
      text="Lead: priya.natarajan@example.org. CVE-2026-0001 was exploited at 06:00 UTC."
      date="2026-11-08"
      resolve={(kind, value) => known[`${kind}:${value}`] ?? null}
      onCopy={(text) => console.log("copied", text)}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/text-details";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";

defineProps<{ kinds: TcTextDetails["kinds"]; resolve: TcTextDetails["resolve"] }>();
const onLookup = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-text-details :kinds="kinds" :resolve="resolve" @tc-lookup="onLookup"></tc-text-details>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { TextDetails } from "@adamstavely/trenchcoat/angular/text-details";
import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";

@Component({
  selector: "app-text-details-example",
  imports: [TextDetails],
  template: `<tc-text-details [kinds]="kinds()" [resolve]="resolve()" (tc-lookup)="onLookup($event)"></tc-text-details>`,
})
export class TextDetailsExample {
  readonly kinds = input.required<TcTextDetails["kinds"]>();
  readonly resolve = input.required<TcTextDetails["resolve"]>();
  onLookup(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/text-details";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";

  let { kinds, resolve }: { kinds: TcTextDetails["kinds"]; resolve: TcTextDetails["resolve"] } = $props();
  let el: TcTextDetails;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-lookup", on);
    return () => el.removeEventListener("tc-lookup", on);
  });
</script>

<tc-text-details bind:this={el} {kinds} {resolve}></tc-text-details>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `text` | `string` | `""` | The text to find things in: plain text, shown as written (line breaks kept) |
| `kinds` | – | `TextDetailsKind[]` | `[...textDetailsKinds]` | Which kinds to find (all by default): "email", "phone", "url", "handle", "doi", "ip", "hash", "cve", "tracking", "coordinate", "time", "isbn" |
| `resolve` | – | `TextDetailsResolver \| undefined` | `undefined` | Supplies details for a match – details, null for none, or a promise; used when no tc-lookup listener responds |
| `trigger` | `trigger` | `TextDetailsTrigger` | `"both"` | What opens a card: "both" (hover, focus and right-click), "hover" (hover and focus) or "contextmenu" (right-click, Menu key, Enter) |
| `hoverDelay` | `hover-delay` | `number` | `300` | How long the pointer rests on a mark before its card opens, ms |
| `kindLabels` | – | `Partial<Record<TextDetailsKind, string>>` | `{}` | What each kind is called on its card, merged over the defaults |
| `notFoundText` | `not-found-text` | `string` | `"Nothing more known."` | What the card says when the app knows nothing more |
| `errorText` | `error-text` | `string` | `"Couldn't load the details."` | What the card says when the lookup failed |
| `precision` | `precision` | `number` | `5` | Coordinates: decimal places shown in decimal notation |
| `zoom` | `zoom` | `number` | `14` | Coordinates: the zoom for mapping links and the map, 1–19 |
| `providers` | – | `GeoProvider[]` | `defaultGeoProviders` | Coordinates: mapping tools for "Open in" – URL templates with {lat} {lng} {zoom} {label}; empty hides the links |
| `embed` | `embed` | `CoordinateEmbed` | `"click"` | Coordinates: the map – "click" waits behind Show map; "off" shows none |
| `embedSrc` | `embed-src` | `` | `defaultGeoEmbedSrc` | Coordinates: the map's address template – {lat} {lng} {zoom} {bbox} – OpenStreetMap's embed by default |
| `date` | `date` | `string \| undefined` | `undefined` | Times: the day times written without a date fall on, "YYYY-MM-DD"; by default today in the zone each is written in |
| `now` | `now` | `number \| undefined` | `undefined` | Times: the time now, epoch ms – today is taken from it when `date` isn't given; by default the element's own clock |
| `timeZone` | `time-zone` | `string \| undefined` | `undefined` | Times: the reader's time zone, an IANA name such as "Europe/Berlin"; by default the browser's |
| `locale` | `locale` | `string \| undefined` | `undefined` | Times: the language for times and dates, e.g. "en-GB"; by default the browser's |
| `timeLabels` | – | `Partial<TimeDetailsLabels>` | `{}` | Times: the words the tooltip uses, merged over the defaults |
| `detected` | – | `TextDetailsMatch[]` | – | What was found in `text`, in order |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-lookup` | – | Yes | A card needs details ({ kind, value, text, match, signal, respondWith }: TextDetailsLookupDetail); cancelable – call respondWith() with the details (or a promise), or prevent it without responding for "nothing more known" |
| `tc-copy` | – | Yes | Copy was pressed ({ text, kind, form }: TextDetailsCopyDetail); cancelable – prevent it to copy your own way |
| `tc-open` | – | Yes | A link in the card is about to open ({ kind, value, url, provider }: TextDetailsOpenDetail); cancelable – prevented, the link doesn't open |
| `tc-open-change` | – | No | A card opened or closed ({ open }: TextDetailsOpenChange; null when closed) |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `clearCache(match?: { kind: TextDetailsKind; value: string })` | `void` | Forgets cached details – one match's ({ kind, value }), or all of them – so the next card asks again |
| `openCard(index: unknown)` | `void` | Opens the card for the match at `index` in `detected`, pinned open; focus stays where it is |
| `closeCard()` | `void` | Closes the open card, if any |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-txd-map-h` | `160px` | both |

#### Design tokens it reads (17)

`--tc-accent-highlight`, `--tc-accent-subtle`, `--tc-accent-text`, `--tc-duration-fast`, `--tc-ease-standard`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-mono`, `--tc-font-sans`, `--tc-font-size-lg`, `--tc-font-size-md`, `--tc-line-height-relaxed`, `--tc-line-height-snug`, `--tc-radius-2xs`, `--tc-space-0-5`, `--tc-space-3`, `--tc-text-primary`

#### Functions

*Exported from the module next to the element.*

| Function | Description |
| --- | --- |
| `textDetailsKinds: readonly TextDetailsKind[]` | Every kind, in the order overlapping matches are settled |
| `defaultTextDetailsKindLabels: Record<TextDetailsKind, string>` | What each kind is called on its card and in its mark's description |
| `findTextDetails(text: string, kinds: readonly TextDetailsKind[], opts: FindTimesOptions): TextDetailsMatch[]` | Every match in `text`, in order: contact details, identifiers, coordinates, times with a zone and ISBNs. `kinds` limits which are returned; overlaps are settled with every kind in play first, the earlier in `textDetailsKinds` winning. `opts` says which day times without a date fall on. |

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
| `kinds` | `el.kinds = …;` | `<… kinds={…} />` | `<tc-text-details :kinds="…">` | `<tc-text-details [kinds]="…">` | `<tc-text-details {kinds}>` |
| `resolve` | `el.resolve = …;` | `<… resolve={…} />` | `<tc-text-details :resolve="…">` | `<tc-text-details [resolve]="…">` | `<tc-text-details {resolve}>` |
| `kindLabels` | `el.kindLabels = …;` | `<… kindLabels={…} />` | `<tc-text-details :kindLabels="…">` | `<tc-text-details [kindLabels]="…">` | `<tc-text-details {kindLabels}>` |
| `providers` | `el.providers = …;` | `<… providers={…} />` | `<tc-text-details :providers="…">` | `<tc-text-details [providers]="…">` | `<tc-text-details {providers}>` |
| `timeLabels` | `el.timeLabels = …;` | `<… timeLabels={…} />` | `<tc-text-details :timeLabels="…">` | `<tc-text-details [timeLabels]="…">` | `<tc-text-details {timeLabels}>` |

*Also attributes: `text`, `trigger`, `hover-delay`, `not-found-text`, `error-text`, `precision`, `zoom`, `embed` and 5 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-lookup` | Yes | `el.addEventListener("tc-lookup", (e) => …)` | `onLookup={…}` | `@tc-lookup="…"` | `(tc-lookup)="…($event)"` | `el.addEventListener("tc-lookup", …)` |
| `tc-copy` | Yes | `el.addEventListener("tc-copy", (e) => …)` | `onCopy={…}` | `@tc-copy="…"` | `(tc-copy)="…($event)"` | `el.addEventListener("tc-copy", …)` |
| `tc-open` | Yes | `el.addEventListener("tc-open", (e) => …)` | `onOpenLink={…}` | `@tc-open="…"` | `(tc-open)="…($event)"` | `el.addEventListener("tc-open", …)` |
| `tc-open-change` | No | `el.addEventListener("tc-open-change", (e) => …)` | `onOpenChange={…}` | `@tc-open-change="…"` | `(tc-open-change)="…($event)"` | `el.addEventListener("tc-open-change", …)` |

### Controlled

`tc-lookup`, `tc-copy`, `tc-open` are cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-text-details")` returns a `TcTextDetails` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";`
- **React / Next.js:** Props: `import type { TextDetailsProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof TextDetails>`. The element class, for refs: `import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcTextDetails["kinds"]` with `import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";`
- **Angular:** The directive types the template: `[kinds]` takes `TcTextDetails["kinds"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcTextDetails } from "@adamstavely/trenchcoat/text-details";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `onLookup` | `(detail: TextDetailsLookupDetail, event: CustomEvent<TextDetailsLookupDetail>) => void` | Called when a card needs details; call `detail.respondWith(details \| promise)` to answer, or use `resolve` instead |
| `onCopy` | `(text: string, kind: TextDetailsKind, form: string) => boolean \| void` | Called when Copy is pressed, with the text, its kind and form ("value", "decimal", "dms", "isbn13", "isbn10"); return false to stop the component writing to the clipboard itself |
| `onOpenLink` | `(detail: TextDetailsOpenDetail) => boolean \| void` | Called before a link in the card opens (Write email, Call, Open, doi.org, a map, the app's links); return false to handle it yourself |
| `onOpenChange` | `(open: TextDetailsMatch \| null) => void` | Called with what the open card is for, or null when it closed |

*Renamed or hidden on the wrapper: `onCopy`, `children`*

## Accessibility

Follows the WAI-ARIA [Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

### Keyboard

| Key | What it does |
|---|---|
| Tab | Onto a mark: opens its card (unless `trigger` is "contextmenu"). On a mark with its card open: into the card; from the card's last control, on to the next mark |
| Shift + Tab | From the card's first control, back to its mark |
| Enter / Space | On a mark: opens its card and moves focus into it |
| Menu key / Shift + F10 | On a mark: opens its card and moves focus into it, in place of the browser's menu |
| Escape | Closes the card; focus goes back to its mark |

A time's tooltip opens on focus and hover whatever `trigger` says, and has nothing inside to reach.

### Screen readers

Each mark is a button named by the text as written and described by its kind – "Email address details. Tab moves into
them" – with `aria-haspopup="dialog"` and `aria-expanded`. The card is a non-modal `dialog` named by its kind and value
("CVE CVE-2026-0001"), by the place or book it found, or "Place details for …" / "Book details for ISBN …", and is
`aria-busy` while loading. A time is a focusable `<time datetime>` described by the words its tooltip shows ("Your
local time: 1:00 AM EST, Saturday, November 7, the day before"), so nothing has to open. A polite status region
announces what the app returned, "Nothing more known.", "Couldn't load the details." and "Copied …".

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | itself, internal/text-details/time, tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | geo-location | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, geo-location, internal/kit | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | internal/text-details/coordinate | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| Array.prototype.at() | 92 | 90 | 15.4 | 15.4 | internal/inline-details | – |
| aspect-ratio | 88 | 89 | 15 | 15 | internal/text-details/isbn, internal/text-details/shared | – |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover, internal/text-details/shared | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/text-details/coordinate, geo-location, internal/base, internal/text-details/time, internal/text-details/isbn, internal/text-details/shared, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | internal/util | Copy buttons. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/popover | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/text-details/identifier, internal/text-details/coordinate, geo-location, internal/card-head, internal/kit, internal/text-details/time, internal/text-details/isbn, internal/popover, internal/text-details/shared, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 16.9 KB | 6.4 KB |
| Lit · the library every element is built on, the parts it uses | 20.7 KB | – |
| `internal/text-details/identifier` · Shared Trenchcoat code | 11.0 KB | – |
| `internal/text-details/coordinate` · Shared Trenchcoat code | 9.4 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/text-details/entity` · Shared Trenchcoat code | 8.4 KB | – |
| `internal/text-details/shared` · Shared Trenchcoat code | 6.6 KB | – |
| `internal/text-details/time` · Shared Trenchcoat code | 6.3 KB | – |
| `internal/text-details/isbn` · Shared Trenchcoat code | 5.5 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/inline-details` · Shared Trenchcoat code | 2.7 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/selection` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/safe-media` · Shared Trenchcoat code | 0.1 KB | – |
| [geo-location](geo-location.md) · Element it renders | 18.7 KB | – |
| **Added to a page that already has Lit** | **105.0 KB** | **33.9 KB** |
| With Lit – the first component on a page | 125.9 KB | 40.8 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.0 ms** | the gallery demo's data, 27 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of kinds replaced |
| First on the page | 3.1 ms | default properties; includes adding its CSS to the document |
| 100 items | 1.0 ms | kinds: first render, 27 nodes; update 0.2 ms |
| 1,000 items | 0.9 ms | kinds: first render, 27 nodes; update 0.3 ms |

What it renders doesn't grow with kinds (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout`, `setTimeout` (geo-location), `setTimeout` (internal/popover – PopoverController).
- 3 infinite CSS animations.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Reads the clock: `Date.now()`, `Date.now()` (internal/text-details/time).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- `text` is plain text, shown as written with its line breaks.
- Answers depend on the kind: `{ name, summary, avatar, fields, links }` for contact details;
  `{ title, summary, severity, score, status, owner, asn, fields, links }` for identifiers; `{ name, kind, address,
  description, elevation, timezone, image }` for a place; `{ title, subtitle, authors, publisher, year, pages, cover }`
  for a book. Links must be http(s), mailto: or tel: (anything else is dropped).
- Rename kinds with `kindLabels`, the time tooltip's words with `timeLabels`, and the messages with `not-found-text`
  and `error-text`.
- Times without a date fall on `date` ("YYYY-MM-DD"), or on today in the zone they're written in; `time-zone` and
  `locale` set the reader's zone and language.
- Coordinates: `precision`, `zoom`, `providers` (the "Open in" links) and `embed` / `embed-src` (the map).

## Do and don't

### Do

- Pass the `signal` on to your lookup, so it stops when the component leaves the page.
- Return null for things you know nothing about; throw only when the lookup itself failed, so people get Retry.
- Use `trigger="contextmenu"` in dense text, such as a log, where hover cards would get in the way.

### Don't

- Don't mark the text yourself – the component checks what it finds, so dates and ids aren't presented as numbers.
- Don't look everything up on load; the component asks only when a card opens, and caches the answer.
- Don't nest two of these over the same text – one element takes every kind; narrow it with `kinds`.

## Related

- [Person Hovercard](person-hovercard.md) – The profile card behind any name – picture, pronouns, title and team, status, local time and time difference, manager, Email, Message, View profile and links – on hover, focus or tap
- [Person Links](person-links.md) – The people linked to a person or an account – role, an ID or second line, and how strong each link is in words and bars, with a count, a "View network" action and "Show all"
- [Geo Location](geo-location.md) – Coordinates made useful – decimal or degrees-minutes-seconds, Copy, Open in Google Maps, Apple Maps, OpenStreetMap, Bing or your own tools, and an embedded map that loads nothing until Show map
- [PR Link](pr-link.md) – A pull request named in running text – its state's mark and owner/repo#number · title as a link, with a card of its state, author, lines changed and files on hover or focus; compact for just #number

## Changelog

- **[Text Details](#)** (`tc-text-details`) finds contact details, identifiers, coordinates, ISBNs and times in one passage. Before, each kind had its own element, and two of them couldn't mark the same text. `kinds` picks the kinds, and a single cancelable `tc-lookup` replaces the five `tc-*-lookup` events.
