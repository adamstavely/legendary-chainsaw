<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Markdown

**AI & chat** · New

Markdown an assistant writes, rendered as prose while it streams: settled blocks are kept and only the last one re-parsed, nothing half-typed flashes, raw HTML stays text, links are checked and code is drawn by Code Block

- **Element:** `<tc-markdown>`
- **Size:** 28.9 KB gzip · 104.6 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 121+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/markdown";` |
| React / Next.js | `import { Markdown } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/markdown";` · tags starting with tc- are custom elements |
| Angular | `import { Markdown } from "@adamstavely/trenchcoat/angular/markdown";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/markdown";` |

## Example

The live example is in the gallery at `#/markdown`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Markdown an assistant writes, rendered as prose while it streams in. It covers what models actually produce:
headings, paragraphs, **strong**, *emphasis*, ~~strikethrough~~, inline `code`, links, images, ordered, unordered and
task lists (nested by indent), blockquotes, tables with column alignment, rules and fenced code – drawn by
[Code Block](code-block.md), with its language, colours and Copy.

`content` can grow every frame. Only the last block is parsed and rendered again; every block before it has settled
and is kept as it is. Nothing half-typed flashes: an unclosed `**` stays the two characters it is until its closer
arrives, and a fence that isn't closed yet is an open code block with its caret. While `streaming`, a caret blinks at
the end of the text. Raw HTML is never injected – `<b>` shows as the text "<b>".

### When to use

- An assistant's answer or a model's output that's written in Markdown.
- A README, a changelog entry or a note an agent wrote, shown inside the page's own card.
- Any Markdown that streams in and has to stay readable while it does.

### When not to use

- An answer with numbered citations and a source list – use [AI Answer](ai-answer.md).
- Code on its own – use [Code Block](code-block.md).
- Text people edit – this renders; it isn't an editor.

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Body** `.ui-md__body` – the rendered blocks; `aria-busy` while streaming
2. **Heading** `.ui-md__h` – `#` to `######`, moved down by `heading-offset`
3. **Paragraph** `.ui-md__p`
4. **List** `.ui-md__list` – ordered, unordered or tasks; each `.ui-md__item`
5. **Task checkbox** `.ui-md__check` – read-only, with "Done" or "Not done" read before the item
6. **Quote** `.ui-md__quote`
8. **Code** `.ui-md__code` – a `tc-code-block`; inline code is `.ui-md__code-inline`
9. **Link** `.ui-md__link`
10. **Caret** `.ui-md__caret` – while streaming

## Looks

Frameless in both looks – it's prose for the page's own card or chat bubble. Standard sets headings in the semibold
weight, Clean in the look's strong weight. Component tokens: `--tc-md-quote-bar` (the quote's bar, 3 px) and
`--tc-md-check` (the task checkbox, 14 px).

## Usage

### HTML

```html
<tc-markdown id="answer" heading-offset="1"></tc-markdown>

<script type="module">
  import "@adamstavely/trenchcoat/markdown";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#answer");
  el.content = "## Why the import stopped\n\nRow **1,204** has nine columns.\n\n- [x] Found the row\n- [ ] Re-ran the import";
  el.addEventListener("tc-link-click", (e) => console.log("Link", e.detail.href));
</script>
```

### React / Next.js

```tsx
import { Markdown } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Answer({ text, done, navigate }: { text: string; done: boolean; navigate: (href: string) => void }) {
  return (
    <Markdown
      content={text}
      streaming={!done}
      headingOffset={1}
      onLinkClick={(link) => {
        if (link.external) return;
        navigate(link.href);
        return false;
      }}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/markdown";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";

defineProps<{ labels: TcMarkdown["labels"] }>();
const onLinkClick = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-markdown :labels="labels" @tc-link-click="onLinkClick"></tc-markdown>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { Markdown } from "@adamstavely/trenchcoat/angular/markdown";
import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";

@Component({
  selector: "app-markdown-example",
  imports: [Markdown],
  template: `<tc-markdown [labels]="labels()" (tc-link-click)="onLinkClick($event)"></tc-markdown>`,
})
export class MarkdownExample {
  readonly labels = input.required<TcMarkdown["labels"]>();
  onLinkClick(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/markdown";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";

  let { labels }: { labels: TcMarkdown["labels"] } = $props();
  let el: TcMarkdown;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-link-click", on);
    return () => el.removeEventListener("tc-link-click", on);
  });
</script>

<tc-markdown bind:this={el} {labels}></tc-markdown>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `content` | `string` | `""` | The Markdown to render; may grow every frame while it streams |
| `streaming` | `streaming` | `boolean` | `false` | More is coming: a caret blinks at the end and an open fence's code streams |
| `breaks` | `breaks` | `boolean` | `false` | A single newline is a line break, as in chat; off, it's a space (CommonMark) |
| `headingOffset` | `heading-offset` | `number` | `0` | Added to every heading level: 1 makes `#` an h2, for Markdown inside a page that has its own h1 |
| `codeLineNumbers` | `code-line-numbers` | `boolean` | `false` | Line numbers in fenced code |
| `labels` | – | `Partial<MarkdownLabels>` | `{}` | Words the element says itself, merged over defaultMarkdownLabels |
| `parsedLength` | – | `` | – | How many characters the last update parsed – an append parses only the last block |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-link-click` | – | Yes | A link was clicked ({ href, text, external }: MarkdownLinkClick); cancelable – prevented, the browser doesn't follow it |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-md-quote-bar` | `3px` | both |
| `--tc-md-check` | `14px` | both |

#### Design tokens it reads (38)

`--tc-accent`, `--tc-accent-text`, `--tc-border-default`, `--tc-divider`, `--tc-duration-shimmer`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-mono`, `--tc-font-sans`, `--tc-font-size-2xl`, `--tc-font-size-lg`, `--tc-font-size-lg-plus`, `--tc-font-size-md`, `--tc-font-size-xl`, `--tc-font-weight-semibold`, `--tc-font-weight-strong`, `--tc-hairline`, `--tc-line-height-display-sm`, `--tc-line-height-loose`, `--tc-line-height-normal`, `--tc-line-height-relaxed`, `--tc-radius-2xs`, `--tc-radius-md`, `--tc-radius-xs`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-4`, `--tc-space-5`, `--tc-space-6`, `--tc-surface-sunken`, `--tc-text-muted`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-text-strong`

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
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-markdown :labels="…">` | `<tc-markdown [labels]="…">` | `<tc-markdown {labels}>` |

*Also attributes: `content`, `streaming`, `breaks`, `heading-offset`, `code-line-numbers` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-link-click` | Yes | `el.addEventListener("tc-link-click", (e) => …)` | `onLinkClick={…}` | `@tc-link-click="…"` | `(tc-link-click)="…($event)"` | `el.addEventListener("tc-link-click", …)` |

### Controlled

`tc-link-click` is cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-markdown")` returns a `TcMarkdown` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";`
- **React / Next.js:** Props: `import type { MarkdownProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof Markdown>`. The element class, for refs: `import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcMarkdown["labels"]` with `import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";`
- **Angular:** The directive types the template: `[labels]` takes `TcMarkdown["labels"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcMarkdown } from "@adamstavely/trenchcoat/markdown";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `content` | `string` | The Markdown to render; may grow every render while it streams |
| `onLinkClick` | `(link: MarkdownLinkClick) => void \| boolean` | A link was clicked. Return false to stop the browser following it (and route it yourself) |

*Renamed or hidden on the wrapper: `children`*

## Accessibility

### Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the links, the code blocks' buttons and any table that scrolls |
| ← / → | Scroll a focused table that's wider than the text |
| Enter | Follows the focused link |

### Screen readers

Headings, lists, quotes and tables are the real HTML elements, so their structure is read as it is. Links that open in
a new tab say so ("(opens in a new tab)"). A task item's checkbox is disabled and read with "Done:" or "Not done:"
and the item's text. A table that scrolls becomes a region named "Table" that takes focus. While `streaming`, the body
is `aria-busy`, so screen readers wait for the answer to settle before reading it.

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
| light-dark() | 123 | 120 | 17.5 | 17.5 | inline-diff, tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself, code-block, inline-diff | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | inline-diff | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, code-block, internal/kit, inline-diff | Focus rings for keyboard users. |
| :has() | 105 | 121 | 15.4 | 15.4 | inline-diff | Layout and state that depend on what's inside a part (an icon present, a focused field). |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, code-block, internal/base, inline-diff, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | code-block | Copy buttons. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | itself, inline-diff | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/controllers | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | code-block | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 14.1 KB | 5.1 KB |
| Lit · the library every element is built on, the parts it uses | 21.8 KB | – |
| `internal/markdown-parse` · Shared Trenchcoat code | 6.3 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 3.6 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/text-diff` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.6 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/safe-media` · Shared Trenchcoat code | 0.1 KB | – |
| [inline-diff](inline-diff.md) · Element it renders | 41.6 KB | – |
| [code-block](code-block.md) · Element it renders | 32.3 KB | – |
| **Added to a page that already has Lit** | **104.6 KB** | **29.1 KB** |
| With Lit – the first component on a page | 127.0 KB | 36.6 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.9 ms** | the gallery demo's data, 85 DOM nodes – to layout, median of 7 |
| Typical update | **0.1 ms** | re-render with the same data |
| First on the page | 2.4 ms | default properties; includes adding its CSS to the document |

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- Timers: `setTimeout` (code-block), `setTimeout` (inline-diff).
- 3 infinite CSS animations.
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver`, `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `IntersectionObserver` (internal/controllers – OffScreenController), `ResizeObserver` (inline-diff).
- Listens on the page: `document keydown` (inline-diff), `document pointerdown` (inline-diff).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Pass the Markdown as the model wrote it; don't pre-render it to HTML.
- Use `heading-offset="1"` (or 2) when the Markdown sits under the page's own headings, so `#` doesn't become a second h1.
- Turn on `breaks` for chat, where a single newline means a new line.
- Images need alt text in the Markdown (`![Sites by region](map.png)`); without it the image is treated as decoration.

## Do and don't

### Do

- Set `streaming` while text arrives and clear it when the answer is done.
- Handle `tc-link-click` to route internal links inside the app.

### Don't

- Don't pass HTML and expect it to render – it shows as text, by design.
- Don't re-create the element per token; set `content` to the longer string.

## Related

- [AI Answer](ai-answer.md) – Streamed answer with source cards, citation chips that preview their source, copy, regenerate, feedback and follow-ups
- [Code Block](code-block.md) – Code that streams in with syntax colours from the theme – Copy, Apply, and a diff against the current file before you apply it
- [Chat Composer](chat-composer.md) – Prompt composer with model picker, voice input, app connections and approval request; an optional toolbar row switches the model, opens model settings and the prompt library, connects or disconnects the page context, and adds a disclaimer line – folding to fit a side pane
- [AI Summary](ai-summary.md) – The gist of a thread, meeting or set of documents – a TL;DR, a summary that streams in, key points citing their sources as numbered chips, open questions, a note when the sources have moved on, and feedback, Sources, Copy and Regenerate
