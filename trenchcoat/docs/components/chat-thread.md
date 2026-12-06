<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Chat Thread

**AI & chat** · New

the scrolling conversation: follows new and streaming messages while you're at the bottom, keeps your place and offers "Jump to latest · N new" when you're not, with date lines, grouping, an unread line and Load earlier

- **Element:** `<tc-chat-thread>`
- **Size:** 17.1 KB gzip · 57.4 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/chat-thread";` |
| React / Next.js | `import { ChatThread } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/chat-thread";` · tags starting with tc- are custom elements |
| Angular | `import { ChatThread } from "@adamstavely/trenchcoat/angular/chat-thread";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/chat-thread";` |

## Example

The live example is in the gallery at `#/chat-thread`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The scrolling conversation: the box the messages sit in, which keeps up with them. Pass `messages` as data and it
draws each as a `tc-chat-message`, with a date line between days ("Yesterday", "Today") and consecutive messages from
one author grouped under one header – or put your own elements inside it.

While the reader is at the bottom, the thread stays there as messages arrive and replies stream in. Once they scroll
up, it leaves them where they are – what they were reading doesn't move – and a "Jump to latest · 2 new" pill floats at
the bottom until they're back. With `unread-from`, an unread line goes before that message and brings itself into
view when the thread opens. With `has-earlier`, "Load earlier messages" at the top asks for more history; when it
arrives above, the messages on screen stay put.

### When to use

- The message list of a chat, an assistant panel or a support conversation.
- Anywhere replies stream in and the reader may scroll back while they do.

### When not to use

- A live feed of many people's messages and events side by side: use [Collaboration Stream](collaboration-stream.md).
- A comment thread on a document or a task: use [Comment Thread](comment-thread.md).
- A list of past conversations: use [Chat History](chat-history.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

2. **Load earlier** `.ui-cthd__top` – the button `.ui-cthd__more`, or the error with Try again
3. **Date line** `.ui-cthd__day` – between days
6. **Jump to latest** `.ui-cthd__jump` – the pill, in its dock `.ui-cthd__dock`
7. **Empty** `.ui-cthd__empty` – when there's nothing to show

## Looks

Standard sets the messages on a gray tray, with people's bubbles white. Clean is one white card. Give the thread a
height (or a `max-height`) – it scrolls inside it; `--tc-cthd-max-h` (32rem) caps it when you don't, and
`--tc-cthd-pad` sets the space around the messages. Narrower than 420 px, bubbles may fill the line.

## Usage

### HTML

```html
<tc-chat-thread id="chat" style="height: 420px" has-earlier label="Facilities Desk chat"></tc-chat-thread>

<script type="module">
  import "@adamstavely/trenchcoat/chat-thread";
  import "@adamstavely/trenchcoat/tokens.css";

  const chat = document.querySelector("#chat");
  const now = Date.now();
  chat.messages = [
    { id: "m1", sender: "user", author: "Dana Ortiz", time: now - 300000, text: "Is the confocal free on Thursday?" },
    { id: "m2", sender: "assistant", author: "Facilities Desk", time: now - 240000, text: "Yes – 09:00 to 12:00." },
  ];
  chat.addEventListener("tc-load-earlier", (e) => {
    console.log("Load messages before", e.detail.before);
  });
</script>
```

### React / Next.js

```tsx
import { ChatThread, type ChatThreadMessage } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Conversation({ messages, lastRead, loadOlder }: { messages: ChatThreadMessage[]; lastRead?: string; loadOlder: (before?: string) => Promise<void> }) {
  return <ChatThread style={{ height: 420 }} label="Facilities Desk chat" messages={messages} unreadFrom={lastRead} hasEarlier onLoadEarlier={(before) => loadOlder(before)} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/chat-thread";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";

defineProps<{ messages: TcChatThread["messages"]; labels: TcChatThread["labels"] }>();
const onLoadEarlier = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-chat-thread :messages="messages" :labels="labels" @tc-load-earlier="onLoadEarlier"></tc-chat-thread>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { ChatThread } from "@adamstavely/trenchcoat/angular/chat-thread";
import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";

@Component({
  selector: "app-chat-thread-example",
  imports: [ChatThread],
  template: `<tc-chat-thread [messages]="messages()" [labels]="labels()" (tc-load-earlier)="onLoadEarlier($event)"></tc-chat-thread>`,
})
export class ChatThreadExample {
  readonly messages = input.required<TcChatThread["messages"]>();
  readonly labels = input.required<TcChatThread["labels"]>();
  onLoadEarlier(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/chat-thread";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";

  let { messages, labels }: { messages: TcChatThread["messages"]; labels: TcChatThread["labels"] } = $props();
  let el: TcChatThread;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-load-earlier", on);
    return () => el.removeEventListener("tc-load-earlier", on);
  });
</script>

<tc-chat-thread bind:this={el} {messages} {labels}></tc-chat-thread>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `messages` | – | `ChatThreadMessage[]` | `[]` | The messages, oldest first, drawn as chat messages; leave it empty to show the element's children instead |
| `unreadFrom` | `unread-from` | `string \| undefined` | `undefined` | The id of the first unread message: an unread line goes before it |
| `hasEarlier` | `has-earlier` | `boolean` | `false` | There are earlier messages to load: shows Load earlier messages at the top |
| `loadingEarlier` | `loading-earlier` | `boolean` | `false` | Earlier messages are loading |
| `earlierFailed` | `earlier-failed` | `boolean` | `false` | Loading earlier messages failed: says so, with Try again |
| `now` | `now` | `number \| undefined` | `undefined` | The current time in epoch ms; leave it out and the thread keeps its own clock |
| `locale` | `locale` | `string \| undefined` | `undefined` | Formats times and dates |
| `label` | `label` | `string \| undefined` | `undefined` | The thread's name for screen readers; "Conversation" by default |
| `labels` | – | `Partial<ChatThreadLabels>` | `{}` | Rename the thread's words |
| `messageLabels` | – | `Partial<ChatMessageLabels>` | `{}` | Rename the messages' words |
| `atLatest` | – | `` | – | At the latest message, following new ones |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-load-earlier` | – | Yes | Load earlier messages was pressed ({ before }: ChatThreadLoadEarlier); cancelable – prevented, the element doesn't show Loading… itself |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `scrollToLatest(focus: unknown)` | `void` | Scrolls to the latest message and follows new ones again; `focus` (default) puts focus on the thread |
| `loadEarlier()` | `void` | Asks for earlier messages: fires tc-load-earlier and, unless prevented, shows Loading… |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-cthd-max-h` | `32rem` | both |
| `--tc-cthd-pad` | `var(--tc-space-3) var(--tc-space-4)` | both, standard |

#### Design tokens it reads (46)

`--tc-action-secondary-bg`, `--tc-action-secondary-fg`, `--tc-action-secondary-shadow`, `--tc-action-secondary-shadow-hover`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-control-h-sm`, `--tc-control-px-md`, `--tc-control-px-sm`, `--tc-control-radius-sm`, `--tc-divider`, `--tc-duration-base`, `--tc-duration-shimmer`, `--tc-ease-move`, `--tc-fill-strong`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-focus-ring-width`, `--tc-font-sans`, `--tc-font-size-sm`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-hairline`, `--tc-line-height-normal`, `--tc-line-height-tight`, `--tc-radius-full`, `--tc-shadow-overlay`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-16`, `--tc-space-2`, `--tc-space-3`, `--tc-space-4`, `--tc-space-6`, `--tc-status-danger-fg`, `--tc-surface-inverse`, `--tc-surface-inverse-active`, `--tc-surface-inverse-hover`, `--tc-surface-on-tray`, `--tc-surface-raised`, `--tc-surface-tray`, `--tc-text-muted`, `--tc-text-on-inverse`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-tray-radius`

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
| `messages` | `el.messages = …;` | `<… messages={…} />` | `<tc-chat-thread :messages="…">` | `<tc-chat-thread [messages]="…">` | `<tc-chat-thread {messages}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-chat-thread :labels="…">` | `<tc-chat-thread [labels]="…">` | `<tc-chat-thread {labels}>` |
| `messageLabels` | `el.messageLabels = …;` | `<… messageLabels={…} />` | `<tc-chat-thread :messageLabels="…">` | `<tc-chat-thread [messageLabels]="…">` | `<tc-chat-thread {messageLabels}>` |

*Also attributes: `unread-from`, `has-earlier`, `loading-earlier`, `earlier-failed`, `now`, `locale`, `label` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-load-earlier` | Yes | `el.addEventListener("tc-load-earlier", (e) => …)` | `ref.current.addEventListener("tc-load-earlier", …)` | `@tc-load-earlier="…"` | `(tc-load-earlier)="…($event)"` | `el.addEventListener("tc-load-earlier", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

`tc-load-earlier` is cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-chat-thread")` returns a `TcChatThread` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";`
- **React / Next.js:** Props: `import type { ChatThreadProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof ChatThread>`. The element class, for refs: `import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcChatThread["messages"]` with `import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";`
- **Angular:** The directive types the template: `[messages]` takes `TcChatThread["messages"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcChatThread } from "@adamstavely/trenchcoat/chat-thread";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `onLoadEarlier` | `(before: string \| undefined, event: CustomEvent<ChatThreadLoadEarlier>) => void \| Promise<unknown>` | Load earlier messages was pressed, with the id of the earliest message shown. Return a promise and the thread shows Loading… until it settles – and "Couldn't load earlier messages" with Try again if it rejects. Return nothing and it shows Loading… until earlier messages arrive (or you set `loadingEarlier`). |

## Accessibility

### Keyboard

| Key | What it does |
|---|---|
| Tab | Focuses the thread, then the buttons in it (Load earlier, Retry, message actions, the pill) |
| Page Up / Page Down | Scrolls the thread by about a screen |
| Home / End | To the oldest loaded message / to the latest, following new ones again |
| Enter / Space | On the pill: jumps to the latest message and puts focus on the thread |

### Screen readers

The thread is a `log` named "Conversation" (or `label`): new messages are read politely as they arrive. Each message is
an `article` named by its author and time. The pill is a button named by its words, "Jump to latest · 2 new", and its
changes aren't announced. While earlier messages load, the thread is `aria-busy` and the button says "Loading earlier
messages…".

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
| Container size queries | 105 | 110 | 16 | 16 | itself, chat-message | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | internal/popover | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, chat-message, internal/kit, unread-divider | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/popover | – |
| translate, scale and rotate properties | 104 | 72 | 14.1 | 14.1 | itself | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, chat-message, internal/base, unread-divider, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Intl.RelativeTimeFormat | 71 (Edge 79) | 65 | 14 | 14 | internal/chat-clock | – |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | itself, internal/popover | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | unread-divider | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| Popover API | 114 | 125 | 17 | 18.3 | internal/popover | Lists open fixed to the window instead of in the top layer, so a clipping ancestor or a modal can cover them. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, chat-message, internal/card-head, internal/kit, unread-divider, internal/popover, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | itself | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.3 KB | 5.5 KB |
| Lit · the library every element is built on, the parts it uses | 20.6 KB | – |
| `internal/popover` · Shared Trenchcoat code | 9.1 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 3.6 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chat-clock` · Shared Trenchcoat code | 1.9 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| [chat-message](chat-message.md) · Element it renders | 13.1 KB | – |
| [unread-divider](unread-divider.md) · Element it renders | 9.0 KB | – |
| **Added to a page that already has Lit** | **57.4 KB** | **17.2 KB** |
| With Lit – the first component on a page | 78.9 KB | 24.2 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **2.7 ms** | the gallery demo's data, 63 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of messages replaced |
| First on the page | 7.6 ms | default properties; includes adding its CSS to the document |
| 100 items | 24 ms | messages: first render, 860 nodes; update 1.6 ms |
| 1,000 items | 419 ms | messages: first render, 8,575 nodes; update 8.9 ms |

1,000 items of messages: 419 ms. It renders every item, so a first render passes 50 ms (a long task) at about 120 items – page or filter longer lists.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled` (internal/popover – PopoverController).
- Timers: `setInterval, cleared` (internal/chat-clock – ChatClock), `setTimeout` (internal/popover – PopoverController).
- 2 infinite CSS animations.
- Stops or pauses off screen and under reduced motion.
- Observers: `ResizeObserver`, `MutationObserver`, `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `IntersectionObserver` (unread-divider), `ResizeObserver` (internal/popover – PopoverController).
- Reads the clock: `Date.now()` (internal/chat-clock – ChatClock), `Date.now()` (internal/chat-clock – tick).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Pass `messages` oldest first, each with a stable `id`; a streaming reply is one message whose `text` grows, with
  `streaming` until it's done.
- Set `unread-from` to the first message newer than the reader's last-read point, on arrival only.
- Rename the words through `labels` (`log`, `jump`, `newCount`, `loadEarlier`, `loadingEarlier`, `earlierFailed`,
  `tryAgain`, `empty`, `today`, `yesterday`) and the messages' through `messageLabels`.

## Do and don't

### Do

- Keep the thread's height fixed by its layout, so it scrolls rather than grows with the conversation.
- Prepend earlier messages to `messages` when they arrive; the thread clears Loading… and keeps the reader's place.
- Set `earlier-failed` when loading fails, so the reader can try again.

### Don't

- Don't scroll the thread to the bottom yourself on every message: it does that while the reader is there, and
  leaves them alone when they aren't.
- Don't mix `messages` with your own children.

## Related

- [Chat Message](chat-message.md) – one chat message: author and a live time, the text or rich children as bubbles, file chips, Sending…/Not sent with Retry, a streaming caret and a slot for message actions
- [Unread Divider](unread-divider.md) – The "New" line where a conversation's unread messages begin when you come back to it – wavy, zigzag, straight, dashed or dotted, with a count; it brings itself into view, floats a pill back to it while it's out of view, offers Mark as read, and says what's new once
- [Chat Composer](chat-composer.md) – Prompt composer with model picker, voice input, app connections and approval request; an optional toolbar row switches the model, opens model settings and the prompt library, connects or disconnects the page context, and adds a disclaimer line – folding to fit a side pane
- [Collaboration Stream](collaboration-stream.md) – What agents say to each other in a run, as a quiet chat – who to whom on every message, handoffs as slim rows, questions for you with an answer box, files that preview, details with tool calls, filter tabs and an @-composer
