<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Chat Message

**AI & chat** · New

one chat message: author and a live time, the text or rich children as bubbles, file chips, Sending…/Not sent with Retry, a streaming caret and a slot for message actions

- **Element:** `<tc-chat-message>`
- **Size:** 8.4 KB gzip · 25.8 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/chat-message";` |
| React / Next.js | `import { ChatBubble } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/chat-message";` · tags starting with tc- are custom elements |
| Angular | `import { ChatMessage } from "@adamstavely/trenchcoat/angular/chat-message";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/chat-message";` |

## Example

The live example is in the gallery at `#/chat-message`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

One message in a conversation: who sent it, when, and what it says. A person's message sits at the end of the line in
a filled bubble; the assistant's sits at the start as plain text beside its avatar; a system note is a quiet centred
line; a tool's output is a mono well. The header has the author and the time – "Just now", "5 min. ago", "14:05",
"Yesterday 14:05" – kept current by one clock shared by every message on the page, or by `now`.

The body is `text`, with its line breaks kept, or the element's children: each child element is drawn as its own
bubble, so a page can pass rendered Markdown or a rich card. Children with `slot="actions"` go under the message –
meant for `tc-message-actions`. Files sent with it show as chips. A message being sent says Sending…; a failed one
says Not sent with Retry. While a reply streams in, a caret blinks at the end.

### When to use

- Drawing a chat conversation your page lays out itself, one message at a time.
- Inside `tc-chat-thread`, which draws these for you from `messages` data.

### When not to use

- A whole conversation that should keep up with new messages: use [Chat Thread](chat-thread.md).
- An assistant's answer with its sources and citations: use [AI Answer](ai-answer.md).
- Comments on a document or a task: use [Comment Thread](comment-thread.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Avatar** `.ui-cmsg__avatar` – initials or a picture; agents get the agent shape
2. **Header** `.ui-cmsg__head` – the author `.ui-cmsg__author` and the time `.ui-cmsg__time`
3. **Bubble** `.ui-cmsg__bubble` – the text; each child element is drawn the same way
4. **Caret** `.ui-cmsg__caret` – while `streaming`
5. **Files** `.ui-cmsg__files` – one chip `.ui-cmsg__file` per attachment
6. **Status** `.ui-cmsg__foot` – Sending…, Sent, or Not sent with Retry `.ui-cmsg__retry`

## Looks

Both looks draw the same message. Standard's bubble is rounder (`--tc-radius-xl`) than Clean's (`--tc-radius-lg`).
A page can set `--tc-cmsg-bubble-bg` (the bubble), `--tc-cmsg-bubble-radius`, `--tc-cmsg-max` (the widest a bubble
grows, 85 % of the line), `--tc-cmsg-avatar` (the avatar's size) and `--tc-cmsg-gutter` (the space beside it). Inside
a Standard chat thread the bubble is white on the gray tray.

## Usage

### HTML

```html
<tc-chat-message sender="user" author="Dana Ortiz" text="Can I book the confocal for Thursday?" status="failed" message-id="m4"></tc-chat-message>
<tc-chat-message sender="assistant" author="Facilities Desk" text="Yes – Thursday 09:00–12:00 is free.">
  <tc-message-actions slot="actions" text="Yes – Thursday 09:00–12:00 is free."></tc-message-actions>
</tc-chat-message>

<script type="module">
  import "@adamstavely/trenchcoat/chat-message";
  import "@adamstavely/trenchcoat/message-actions";
  import "@adamstavely/trenchcoat/tokens.css";

  const now = Date.now();
  document.querySelectorAll("tc-chat-message").forEach((m) => (m.time = now - 120000));
  document.querySelector("tc-chat-message[status]").addEventListener("tc-retry", (e) => {
    console.log("Send again:", e.detail.messageId);
  });
</script>
```

### React / Next.js

```tsx
import { ChatBubble, MessageActions } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Reply({ text, time }: { text: string; time: number }) {
  return (
    <ChatBubble sender="assistant" author="Facilities Desk" text={text} time={time}>
      <MessageActions slot="actions" text={text} />
    </ChatBubble>
  );
}

export function Sent({ id, text, failed, resend }: { id: string; text: string; failed: boolean; resend: (id: string) => void }) {
  return <ChatBubble sender="user" author="Dana Ortiz" messageId={id} text={text} status={failed ? "failed" : "sent"} onRetry={resend} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/chat-message";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";

defineProps<{ attachments: TcChatMessage["attachments"]; labels: TcChatMessage["labels"] }>();
const onRetry = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-chat-message :attachments="attachments" :labels="labels" @tc-retry="onRetry"></tc-chat-message>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { ChatMessage } from "@adamstavely/trenchcoat/angular/chat-message";
import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";

@Component({
  selector: "app-chat-message-example",
  imports: [ChatMessage],
  template: `<tc-chat-message [attachments]="attachments()" [labels]="labels()" (tc-retry)="onRetry($event)"></tc-chat-message>`,
})
export class ChatMessageExample {
  readonly attachments = input.required<TcChatMessage["attachments"]>();
  readonly labels = input.required<TcChatMessage["labels"]>();
  onRetry(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/chat-message";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";

  let { attachments, labels }: { attachments: TcChatMessage["attachments"]; labels: TcChatMessage["labels"] } = $props();
  let el: TcChatMessage;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-retry", on);
    return () => el.removeEventListener("tc-retry", on);
  });
</script>

<tc-chat-message bind:this={el} {attachments} {labels}></tc-chat-message>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `sender` | `sender` | `ChatSender` | `"assistant"` | Who sent it: "user", "assistant" (default), "system" or "tool" |
| `author` | `author` | `string` | `""` | The author's name; leave it out and the sender's name is used ("You", "Assistant") |
| `avatar` | `avatar` | `string \| undefined` | `undefined` | The author's picture (an image URL); leave it out for their initials |
| `hideAvatar` | `hide-avatar` | `boolean` | `false` | No avatar beside the message |
| `time` | `time` | `number \| undefined` | `undefined` | When it was sent, in epoch ms |
| `now` | `now` | `number \| undefined` | `undefined` | The current time in epoch ms; leave it out and the message keeps its own clock |
| `messageId` | `message-id` | `string` | `""` | The message's id, passed back with tc-retry |
| `text` | `text` | `string \| undefined` | `undefined` | The message as plain text; line breaks are kept. Leave it out to show the element's children instead |
| `attachments` | – | `ChatAttachment[]` | `[]` | Files sent with it |
| `status` | `status` | `ChatMessageStatus \| undefined` | `undefined` | Where it is in getting sent: "sending", "sent" or "failed"; leave it out to show nothing |
| `grouped` | `grouped` | `boolean` | `false` | Follows a message from the same author: no header and no avatar |
| `align` | `align` | `"start" \| "end" \| undefined` | `undefined` | Which side it sits on: "start" or "end"; leave it out for the sender's side (people at the end) |
| `streaming` | `streaming` | `boolean` | `false` | Still arriving: a caret at the end, and busy for screen readers |
| `locale` | `locale` | `string \| undefined` | `undefined` | Formats the time and file sizes |
| `labels` | – | `Partial<ChatMessageLabels>` | `{}` | Rename the words |
| `side` | – | `"start" \| "end" \| "center"` | – | The side it sits on: "start", "end" or "center" (system notes) |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-retry` | – | Yes | Retry was pressed on a failed message ({ messageId }: ChatMessageRetry); cancelable – prevented, it stays "Not sent" |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `retry()` | `void` | Sends it again: fires tc-retry and, unless prevented, shows Sending… |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-cmsg-avatar` | `var(--tc-avatar-md)` | both |
| `--tc-cmsg-gutter` | `var(--tc-space-2-5)` | both |
| `--tc-cmsg-max` | `100%` | both |
| `--tc-cmsg-bubble-bg` | `var(--tc-fill-default)` | both |
| `--tc-cmsg-bubble-radius` | `var(--tc-radius-lg)` | both, clean |
| `--tc-cmsg-blink` | `1.1s` | both |

#### Design tokens it reads (49)

`--tc-action-ghost-bg-hover`, `--tc-action-ghost-fg`, `--tc-action-secondary-shadow-hover`, `--tc-avatar-font-size`, `--tc-avatar-font-weight`, `--tc-avatar-md`, `--tc-avatar-radius-agent`, `--tc-control-h-sm`, `--tc-control-px-sm`, `--tc-control-radius-sm`, `--tc-fill-default`, `--tc-fill-strong`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-mono`, `--tc-font-sans`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-font-weight-strong`, `--tc-icon-muted`, `--tc-line-height-none`, `--tc-line-height-normal`, `--tc-line-height-snug`, `--tc-line-height-tight`, `--tc-radius-2xs`, `--tc-radius-full`, `--tc-radius-lg`, `--tc-radius-md`, `--tc-radius-xl`, `--tc-shadow-control`, `--tc-shadow-sunken`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-3-5`, `--tc-status-danger-fg`, `--tc-surface-control`, `--tc-surface-inverse`, `--tc-surface-sunken`, `--tc-text-muted`, `--tc-text-on-inverse`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-text-strong`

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
| `attachments` | `el.attachments = …;` | `<… attachments={…} />` | `<tc-chat-message :attachments="…">` | `<tc-chat-message [attachments]="…">` | `<tc-chat-message {attachments}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-chat-message :labels="…">` | `<tc-chat-message [labels]="…">` | `<tc-chat-message {labels}>` |

*Also attributes: `sender`, `author`, `avatar`, `hide-avatar`, `time`, `now`, `message-id`, `text` and 5 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-retry` | Yes | `el.addEventListener("tc-retry", (e) => …)` | `onRetry={…}` | `@tc-retry="…"` | `(tc-retry)="…($event)"` | `el.addEventListener("tc-retry", …)` |

### Controlled

`tc-retry` is cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-chat-message")` returns a `TcChatMessage` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";`
- **React / Next.js:** Props: `import type { ChatBubbleProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof ChatBubble>`. The element class, for refs: `import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcChatMessage["attachments"]` with `import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";`
- **Angular:** The directive types the template: `[attachments]` takes `TcChatMessage["attachments"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcChatMessage } from "@adamstavely/trenchcoat/chat-message";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `onRetry` | `(messageId: string, event: CustomEvent<ChatMessageRetry>) => void` | Retry was pressed on a failed message; call `event.preventDefault()` to keep it "Not sent" |

## Accessibility

### Keyboard

| Key | What it does |
|---|---|
| Tab | Reaches Retry, file links and the actions under the message |
| Enter / Space | Retry sends the message again |

### Screen readers

Each message is an `article` named by its author and the full date and time – "Dana Ortiz, Thursday, 12 March 2026 at
15:31" – also when `grouped` hides the header. While `streaming` it's `aria-busy` and its name adds "still writing".
Sending… is a polite status; Not sent is read with the message, and Retry is a button named by its word. The
attachments are a list named Attachments. The avatar and the caret are hidden.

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
| Container size queries | 105 | 110 | 16 | 16 | itself | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/kit | Focus rings for keyboard users. |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Intl.RelativeTimeFormat | 71 (Edge 79) | 65 | 14 | 14 | internal/chat-clock | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.5 KB | 5.3 KB |
| Lit · the library every element is built on, the parts it uses | 18.7 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 3.6 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/chat-clock` · Shared Trenchcoat code | 1.7 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **25.8 KB** | **8.5 KB** |
| With Lit – the first component on a page | 45.5 KB | 14.9 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.4 ms** | the gallery demo's data, 10 DOM nodes – to layout, median of 7 |
| Typical update | **0.1 ms** | re-render with the same data |
| First on the page | 9.7 ms | default properties; includes adding its CSS to the document |

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- Timers: `setInterval, cleared` (internal/chat-clock – ChatClock).
- 1 infinite CSS animation.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Reads the clock: `Date.now()` (internal/chat-clock – ChatClock), `Date.now()` (internal/chat-clock – tick).

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Give `author` for people; leave it out for the assistant and it says Assistant (rename it through `labels`).
- Pass `time` in epoch ms and let the message write it; pass `now` when the page keeps its own clock.
- Set `grouped` on a message that follows one from the same author within a few minutes.
- Keep a system note to one short line: "Priya Shah joined the conversation".
- Rename every word through `labels`: the sender names, `sending`, `sent`, `failed`, `retry`, `attachments`,
  `writing`, `justNow`, `yesterday` and `today`.

## Do and don't

### Do

- Put `tc-message-actions` in `slot="actions"` under the assistant's replies.
- Set `status` back to "sending", "sent" or "failed" after a retry – the message shows Sending… until it changes.

### Don't

- Don't put several paragraphs as separate children unless you mean separate bubbles – wrap them in one element.
- Don't use `align` to tell people apart from the assistant; `sender` does that. Use it for a second person in a
  group chat.

## Related

- [Chat Thread](chat-thread.md) – the scrolling conversation: follows new and streaming messages while you're at the bottom, keeps your place and offers "Jump to latest · N new" when you're not, with date lines, grouping, an unread line and Load earlier
- [Message Actions](message-actions.md) – The quiet bar under an AI message – copy turns into a check, regenerate spins and unfolds a version switcher, thumbs pop and ask why, read aloud becomes a tiny equalizer
- [Chat Composer](chat-composer.md) – Prompt composer with model picker, voice input, app connections and approval request; an optional toolbar row switches the model, opens model settings and the prompt library, connects or disconnects the page context, and adds a disclaimer line – folding to fit a side pane
- [AI Answer](ai-answer.md) – Streamed answer with source cards, citation chips that preview their source, copy, regenerate, feedback and follow-ups
