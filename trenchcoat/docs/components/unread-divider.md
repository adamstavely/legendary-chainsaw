<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Unread Divider

**AI & chat** · New

The "New" line where a conversation's unread messages begin when you come back to it – wavy, zigzag, straight, dashed or dotted, with a count; it brings itself into view, floats a pill back to it while it's out of view, offers Mark as read, and says what's new once

- **Element:** `<tc-unread-divider>`
- **Size:** 9.8 KB gzip · 28.6 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/unread-divider";` |
| React / Next.js | `import { UnreadDivider } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/unread-divider";` · tags starting with tc- are custom elements |
| Angular | `import { UnreadDivider } from "@adamstavely/trenchcoat/angular/unread-divider";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/unread-divider";` |

## Example

The live example is in the gallery at `#/unread-divider`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The "New" line in a conversation: where the messages the reader hasn't seen begin, when they come back to a chat they
left. A line runs each side of the word New – wavy, zigzag, straight, dashed or dotted – with the count when the page knows it ("4 new").
When the thread opens, the line brings itself into view a little below the top of its scrolling thread, so the reader
starts at the first unread message rather than at the bottom, and a screen reader hears once how many messages are
new. While the line is scrolled out of view, a pill floats at that edge of the thread – "↑ 4 new messages" – that
jumps back to it, with Mark as read beside it.

The page keeps the last-read point and puts the divider just before the first message newer than it. The line stays
where it is while the reader is in the thread: it marks where "new" began on this visit.

### When to use

- In a chat, thread or comment stream that people leave and come back to, where more arrives while they're away.
- Where finding your place matters more than seeing the latest message first – a long agent run, an incident channel.

### When not to use

- While the reader is still in the thread and scrolled up: Collaboration Stream's "New messages" pill takes them down
  to what just arrived – use [Collaboration Stream](collaboration-stream.md).
- Showing which chats have something unread: use the unread dots in [Session List](session-list.md) or [Session Tabs](session-tabs.md).
- A list of alerts with read state: use [Notifications](notifications.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Line** `.ui-unr__rule` – the separator: the two sides and the word
2. **Wave** `.ui-unr__wave` – each side, a repeating wave or zigzag (`variant="wavy"` or `"zigzag"`); `"line"`,
3. **Word** `.ui-unr__word` – New, or "4 new" with `count`
4. **Pill** `.ui-unr__pill` – at the thread's top or bottom edge while the line is out of view
5. **Jump** `.ui-unr__jump` – "↑ 4 new messages", back to the line
6. **Mark as read** `.ui-unr__mark` – clears the line

## Looks

Standard draws the line and the word in the accent, the word in medium weight. Clean keeps the line in the accent and
quietens the word to secondary text at normal weight. `variant` picks the line: `wavy` (the default), `zigzag`, `line`
(straight), `dashed` or `dotted`. A page can set `--tc-unr-color` (the line), `--tc-unr-word` (the word),
`--tc-unr-wave-h` (the height of a wave or zigzag), `--tc-unr-line-w` (a straight or dashed rule's weight) and
`--tc-unr-dot` (the dots' size).

## Usage

### HTML

```html
<div class="thread" style="height: 360px; overflow-y: auto">
  <p>Rowan: Is it the same files as last night?</p>
  <tc-unread-divider id="new" count="4"></tc-unread-divider>
  <p>Assistant: Shard 4 has hung for over an hour, so I've cancelled it and re-run only that job.</p>
</div>

<script type="module">
  import "@adamstavely/trenchcoat/unread-divider";
  import "@adamstavely/trenchcoat/tokens.css";

  const line = document.querySelector("#new");
  line.addEventListener("tc-seen", () => console.log("Record the last-read point"));
  line.addEventListener("tc-mark-read", () => console.log("Mark the thread read"));
</script>
```

### React / Next.js

```tsx
import { Fragment } from "react";
import { UnreadDivider } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Thread({ messages, lastRead, markRead }: { messages: { id: string; text: string }[]; lastRead: number; markRead: () => void }) {
  return (
    <div style={{ height: 360, overflowY: "auto" }}>
      {messages.map((m, i) => (
        <Fragment key={m.id}>
          {i === lastRead ? <UnreadDivider count={messages.length - lastRead} onMarkRead={markRead} /> : null}
          <p>{m.text}</p>
        </Fragment>
      ))}
    </div>
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/unread-divider";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";

defineProps<{ labels: TcUnreadDivider["labels"] }>();
const onSeen = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-unread-divider :labels="labels" @tc-seen="onSeen"></tc-unread-divider>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { UnreadDivider } from "@adamstavely/trenchcoat/angular/unread-divider";
import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";

@Component({
  selector: "app-unread-divider-example",
  imports: [UnreadDivider],
  template: `<tc-unread-divider [labels]="labels()" (tc-seen)="onSeen($event)"></tc-unread-divider>`,
})
export class UnreadDividerExample {
  readonly labels = input.required<TcUnreadDivider["labels"]>();
  onSeen(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/unread-divider";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";

  let { labels }: { labels: TcUnreadDivider["labels"] } = $props();
  let el: TcUnreadDivider;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-seen", on);
    return () => el.removeEventListener("tc-seen", on);
  });
</script>

<tc-unread-divider bind:this={el} {labels}></tc-unread-divider>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `count` | `count` | `number \| undefined` | `undefined` | How many messages are new; shown on the line and the pill, and said on arrival. Leave it out to say only "New" |
| `variant` | `variant` | `UnreadDividerVariant` | `"wavy"` | The line's style: "wavy" (default), "zigzag", "line" (straight), "dashed" or "dotted" |
| `read` | `read` | `boolean` | `false` | Everything is read: the line, the pill and the announcement go |
| `noScroll` | `no-scroll` | `boolean` | `false` | Leave the thread's scroll alone on arrival |
| `noJump` | `no-jump` | `boolean` | `false` | No pill while the line is out of view |
| `noMarkRead` | `no-mark-read` | `boolean` | `false` | No Mark as read on the pill |
| `labels` | – | `Partial<UnreadDividerLabels>` | `{}` | Rename the words |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-seen` | – | No | The line was on screen for the first time; detail `{}`. The page can move its last-read point. |
| `tc-jump` | – | Yes | The pill was pressed; detail `{ place }` (UnreadDividerJump). Cancelable – prevented, nothing scrolls. |
| `tc-mark-read` | – | Yes | Mark as read was pressed; detail `{}`. Cancelable – prevented, the line stays. |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `jumpToNew()` | `void` | Back to the line: scrolls it into view in its thread and puts focus on it |
| `markRead()` | `void` | Mark everything read: the line and the pill go |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-unr-color` | `var(--tc-accent)` | both |
| `--tc-unr-word` | `var(--tc-text-secondary)` | both, clean |
| `--tc-unr-wave-h` | `6px` | both |
| `--tc-unr-line-w` | `var(--tc-hairline)` | both |
| `--tc-unr-dot` | `2px` | both |

#### Design tokens it reads (25)

`--tc-accent`, `--tc-accent-text`, `--tc-control-h-sm`, `--tc-control-px-sm`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-sans`, `--tc-font-size-sm`, `--tc-font-weight-medium`, `--tc-font-weight-normal`, `--tc-hairline`, `--tc-line-height-normal`, `--tc-menu-item-hover`, `--tc-radius-full`, `--tc-radius-sm`, `--tc-space-0-5`, `--tc-space-1-5`, `--tc-space-3`, `--tc-space-4`, `--tc-surface-inverse`, `--tc-surface-inverse-active`, `--tc-surface-inverse-hover`, `--tc-text-on-inverse`, `--tc-text-primary`, `--tc-text-secondary`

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
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-unread-divider :labels="…">` | `<tc-unread-divider [labels]="…">` | `<tc-unread-divider {labels}>` |

*Also attributes: `count`, `variant`, `read`, `no-scroll`, `no-jump`, `no-mark-read` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-seen` | No | `el.addEventListener("tc-seen", (e) => …)` | `onSeen={…}` | `@tc-seen="…"` | `(tc-seen)="…($event)"` | `el.addEventListener("tc-seen", …)` |
| `tc-jump` | Yes | `el.addEventListener("tc-jump", (e) => …)` | `onJump={…}` | `@tc-jump="…"` | `(tc-jump)="…($event)"` | `el.addEventListener("tc-jump", …)` |
| `tc-mark-read` | Yes | `el.addEventListener("tc-mark-read", (e) => …)` | `onMarkRead={…}` | `@tc-mark-read="…"` | `(tc-mark-read)="…($event)"` | `el.addEventListener("tc-mark-read", …)` |

### Controlled

`tc-jump`, `tc-mark-read` are cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-unread-divider")` returns a `TcUnreadDivider` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";`
- **React / Next.js:** Props: `import type { UnreadDividerProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof UnreadDivider>`. The element class, for refs: `import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcUnreadDivider["labels"]` with `import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";`
- **Angular:** The directive types the template: `[labels]` takes `TcUnreadDivider["labels"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcUnreadDivider } from "@adamstavely/trenchcoat/unread-divider";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `onSeen` | `() => void` | The line was on screen for the first time – a good moment to move the last-read point |
| `onJump` | `(place: UnreadDividerJump["place"], event: CustomEvent<UnreadDividerJump>) => void` | The pill was pressed; call `event.preventDefault()` to scroll your own way |
| `onMarkRead` | `(event: CustomEvent<Record<string, never>>) => void` | Mark as read was pressed; record it, or call `event.preventDefault()` to keep the line |

*Renamed or hidden on the wrapper: `children`*

## Accessibility

### Keyboard

| Key | What it does |
|---|---|
| Tab | Reaches the pill's buttons while it shows |
| Enter / Space | Jump goes back to the line and puts focus on it; Mark as read clears it |
| Escape | Puts the pill away until the line has been in view again |

### Screen readers

The line is a `separator` named by its word and "messages below" – "New messages below", or "4 new messages below".
When the thread opens, a polite status says "4 new messages since you were last here", once. The pill is a `toolbar`
named Unread messages; Jump is named by its visible words. After Jump, focus is on the line, so reading carries on
with the first unread message. The waves are hidden.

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
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/kit | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | itself | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/card-head, internal/kit, internal/popover, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-05 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 10.8 KB | 4.3 KB |
| Lit · the library every element is built on, the parts it uses | 18.5 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 2.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 1.8 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **26.6 KB** | **9.3 KB** |
| With Lit – the first component on a page | 46.2 KB | 15.6 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.3 ms** | the gallery demo's data, 14 DOM nodes – to layout, median of 7 |
| Typical update | **0.1 ms** | re-render with the same data |
| First on the page | 13 ms | default properties; includes adding its CSS to the document |

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setTimeout` (internal/popover – PopoverController).
- Stops or pauses off screen and under reduced motion.
- Observers: `IntersectionObserver`, `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `ResizeObserver` (internal/popover – PopoverController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Give `count` when you know it; leave it out and the line says New.
- Pick one `variant` for a product and keep it: the line's style is recognition, not meaning.
- Rename every word through `labels` – `new`, `newCount`, `below`, `jump`, `jumpNoCount`, `markRead`, `arrived`,
  `arrivedNoCount` and `pill`; `{count}` is replaced with the count.

## Do and don't

### Do

- Record the new last-read point on `tc-seen` or when the reader leaves, and move the line on the next visit.
- Keep the line in place while the reader is in the thread, even after they've read past it.
- Put the line in the scrolling thread itself, so it can bring itself into view and place its pill at the thread's
  edges.

### Don't

- Don't move the line as each message is read: it marks where this visit's new messages began.
- Don't show it in a thread the reader has never opened – everything would be new.

## Related

- [Collaboration Stream](collaboration-stream.md) – What agents say to each other in a run, as a quiet chat – who to whom on every message, handoffs as slim rows, questions for you with an answer box, files that preview, details with tool calls, filter tabs and an @-composer
- [Multiplayer Thread](multiplayer-thread.md) – One chat thread shared by several people and one model – grouped messages with names, joins and leaves, who's here and typing, @-mentions, a switch for whether the model answers every message or only when mentioned, and "Replying to" on its answers
- [Session List](session-list.md) – sessions in a sidebar, pinned first and grouped by project or status, with status, unread dot, branch, time, Pin and Archive.
- [Notifications](notifications.md) – The notification center – a bell with an unread badge that opens a panel of notifications grouped by day, with tabs, read state, inline actions, Mark all as read and Load more

## Changelog

- **New: [Unread Divider](#)** (`tc-unread-divider`) – the "New" line where a conversation's unread messages begin when the reader comes back to it. The line is wavy, zigzag, straight, dashed or dotted (`variant`), with the count when given. On arrival it brings itself into view in its scrolling thread so the reader starts at the first unread message, and says once, politely, how many messages are new. While it's out of view a pill at that edge of the thread jumps back to it (focus too), with Mark as read beside it. `tc-seen` fires the first time it's on screen, `tc-jump` and `tc-mark-read` are cancelable. The page keeps the last-read point and places the line.
