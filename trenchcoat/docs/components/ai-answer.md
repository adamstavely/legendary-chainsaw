<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# AI Answer

**AI & chat**

Streamed answer with source cards, citation chips that preview their source, copy, regenerate, feedback and follow-ups

- **Element:** `<tc-ai-answer>`
- **Size:** 39.5 KB gzip · 163.8 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/ai-answer";` |
| React / Next.js | `import { AIAnswer } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/ai-answer";` · tags starting with tc- are custom elements |
| Angular | `import { AiAnswer } from "@adamstavely/trenchcoat/angular/ai-answer";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/ai-answer";` |

## Example

The live example is in the gallery at `#/ai-answer`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

An assistant's answer to one question, with the sources it drew on. The source cards pop in first while the
assistant “reads”, then the answer streams in word by word with citation chips in the text. Pointing at a chip
previews its source and lights up the matching card above it, and pointing at a card lights up its chips. When the
answer is finished, the library's `message-actions` bar under it lets people copy it with its sources, regenerate it
and rate it – a thumbs down asks why – and they can pick a follow-up question. The answer is plain text: blank lines
make paragraphs, a paragraph whose every line starts with “- ” is a list, `**bold**` is bold and `[1]` or `[1,3]` cite
sources. Or pass `segments` – sentences that name the `id`s of the sources they rely on – and the chips follow them.

Every citation is wired to its sentence: pointing at a chip lights up the sentence it ends, and pointing at a source
card lights up every sentence that cites it while the rest of the answer steps back. **Passages**: give a source the
`quote` the answer relies on and its chips unfold it in place under the answer, with the words that back the answer
marked (`highlight`, or the words the quote shares with the citing sentences), Open source and Copy quote. When the page
has the source's whole document – `documents`, or `loadDocument` – View in document opens it in a side sheet, scrolled
to the passage, with Previous and Next through every passage the answer cites from it. `pagesRead` says how wide the
search was, and `actionLabel` adds a button such as “Follow up” to the last row.

Two states cover what goes wrong. **Interrupted** (`interrupted`) is an answer that stopped part way – the reader
stopped it, the connection dropped, or it reached its length limit. The text written so far stays, a quiet notice says
why in words, and Continue and Retry are offered. **Unavailable** (`unavailable`) is a model that can't answer right
now – busy or down. The notice says so and when it will try again, as a countdown that keeps itself fresh, with Try
now and, when you name one, “Use <fallback>” to answer with another model.

### When to use

- Answers from a knowledge base, search or company documents, where people need to see and check the sources.
- One question and its answer as a unit – a help panel, a search results page, an “Ask” box.
- Streaming answers from your model: pass the text as it grows and set `streaming` until it's complete.
- Answers that can be cut off – a dropped connection, a token limit, a Stop – where people should keep what they
  have and carry on (`interrupted`).
- A model that's overloaded, rate-limited or down, where people should see when it will try again and what else they
  can do (`unavailable`).
- Answers built from search or retrieval, where people need to check what a sentence rests on: give the sources their
  `quote`, and their `documents` to read it in context.

### When not to use

- Checking an answer claim by claim – which are grounded, inferred or the model's own, and queuing them for
  verification – use [Claim Answer](claim-answer.md).
- Comparing two models' answers to the same prompt – use [Answer Arena](answer-arena.md).
- Messages in a running conversation, where each reply needs only copy, regenerate and feedback – use
  [Message Actions](message-actions.md) under the message.
- Showing the steps and searches while the model is still thinking – use [Thinking State](thinking-state.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

2. **Sources** `.ui-ans__sources` – numbered cards, each with its site, logo and title
3. **Label** `.ui-ans__label` – the assistant's mark and what it's doing: reading, writing, or done
4. **Answer** `.ui-ans__answer` – the streamed text, with paragraphs, lists and bold
5. **Citation** `.ui-ans__cite` – a chip naming its source; it previews the source and lights up its card
6. **Footer** `.ui-ans__foot` – Stop while writing; then the actions bar `.ui-ans__actions` (a `tc-message-actions`:
7. **Passage** `.ui-ans__pv` – a source's quote unfolded under the answer (`.ui-ans__pv-quote`, the backing words
8. **Source viewer** `.ui-ans__viewer` – the side sheet: the source's title and site, Previous / Next passage
9. **Notice** `.ui-ans__notice` – an interrupted answer (why, Continue and Retry) or an unavailable model (busy or

## Looks

Standard sets the question on a gray tray, the answer on a white card below it and the footer on the tray, and its assistant is
a small blue cloud whose eyes scan the sources and follow the text. Clean has no tray: one white card holds
everything, the question as its first row and the footer as its last, and the assistant is a blue sparkle; its icons are smaller and thinner. Both
stream, cite and preview the same way. The notice is a soft gray panel under the text in both looks, its first button
the primary one.

The passage is a gray well on Standard's card and a small raised card in Clean. The source viewer follows the look:
Standard puts the document in a white card on a gray sheet, Clean is one sheet with hairlines. It's 560px wide, or the
whole screen when that's narrower – set `--tc-ai-answer-viewer-w` on the element to change it.

## Usage

### HTML

```html
<tc-ai-answer id="answer" question="Can I work from abroad for a few weeks?"></tc-ai-answer>

<script type="module">
  import "@adamstavely/trenchcoat/ai-answer";
  import "@adamstavely/trenchcoat/tokens.css";

  const answer = document.querySelector("#answer");
  answer.sources = [
    {
      title: "Remote work policy (2026)",
      name: "Notion",
      href: "https://www.notion.so",
      snippet: "Up to 30 working days a year.",
    },
  ];
  answer.followUps = ["How do I request manager approval?"];
  answer.answer = "Yes – for **up to 30 working days a year**, with your manager's approval [1].";
  answer.addEventListener("tc-follow-up", (e) => console.log(e.detail.question));

  // The connection dropped: keep the text, say why, offer Continue and Retry
  answer.interrupted = { reason: "network" };
  answer.addEventListener("tc-continue", () => {
    // The element clears `interrupted`; stream the rest on after the text so far
    answer.streaming = true;
  });

  // Or: the model is busy – try again in 40 seconds, or answer with another model now
  // answer.unavailable = { model: "Atlas", reason: "busy", retryAt: Date.now() + 40_000, fallback: "Nova" };
  answer.addEventListener("tc-retry", (e) => console.log("Ask again with", e.detail.model ?? "the same model"));
</script>
```

### React / Next.js

```tsx
import { AIAnswer, type AnswerSource } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const sources: AnswerSource[] = [
  {
    title: "Remote work policy (2026)",
    name: "Notion",
    href: "https://www.notion.so",
    snippet: "Up to 30 working days a year.",
  },
];

export function Answer({
  text,
  streaming,
  cutOff,
  busyUntil,
  onAskAgain,
}: {
  text: string;
  streaming: boolean;
  cutOff: boolean;
  busyUntil?: number;
  onAskAgain: (model?: string, keepText?: boolean) => void;
}) {
  return (
    <AIAnswer
      question="Can I work from abroad for a few weeks?"
      sources={sources}
      answer={text}
      streaming={streaming}
      followUps={["How do I request manager approval?"]}
      onFeedback={(value, reason) => console.log(value, reason)}
      interrupted={cutOff ? { reason: "network" } : null}
      unavailable={busyUntil ? { model: "Atlas", reason: "busy", retryAt: busyUntil, fallback: "Nova" } : null}
      onContinue={() => onAskAgain(undefined, true)}
      onRetry={(retry) => onAskAgain(retry.model)}
    />
  );
}

const cited: AnswerSource[] = [
  {
    id: "edge",
    title: "Why edge caching cut our p95 latency in half",
    name: "Example Eng",
    href: "https://engineering.example.com/edge-caching",
    quote: "After moving product pages behind the edge cache, p95 latency dropped from 410 ms to 190 ms.",
    highlight: ["p95 latency dropped from 410 ms to 190 ms"],
  },
];

export function CitedAnswer({ documents }: { documents: Record<string, string> }) {
  return (
    <AIAnswer
      sources={cited}
      answer=""
      segments={[{ text: "The edge cache roughly halved p95 latency.", cite: ["edge"] }]}
      pagesRead={14}
      documents={documents}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/ai-answer";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

defineProps<{ sources: TcAiAnswer["sources"]; segments: TcAiAnswer["segments"] }>();
const onFeedbackChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-ai-answer :sources="sources" :segments="segments" @tc-feedback-change="onFeedbackChange"></tc-ai-answer>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { AiAnswer } from "@adamstavely/trenchcoat/angular/ai-answer";
import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

@Component({
  selector: "app-ai-answer-example",
  imports: [AiAnswer],
  template: `<tc-ai-answer [sources]="sources()" [segments]="segments()" (tc-feedback-change)="onFeedbackChange($event)"></tc-ai-answer>`,
})
export class AiAnswerExample {
  readonly sources = input.required<TcAiAnswer["sources"]>();
  readonly segments = input.required<TcAiAnswer["segments"]>();
  onFeedbackChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/ai-answer";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

  let { sources, segments }: { sources: TcAiAnswer["sources"]; segments: TcAiAnswer["segments"] } = $props();
  let el: TcAiAnswer;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-feedback-change", on);
    return () => el.removeEventListener("tc-feedback-change", on);
  });
</script>

<tc-ai-answer bind:this={el} {sources} {segments}></tc-ai-answer>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `question` | `question` | `string` | `""` | The question above the answer |
| `sources` | – | `AnswerSource[]` | `[]` | The sources the answer cites, numbered from 1 in the order given – [1] in the answer is the first |
| `answer` | `answer` | `string` | `""` | The answer text – may grow while `streaming` is set |
| `segments` | – | `AnswerSegment[]` | `[]` | The answer as sentences that name the sources they rely on (by `id`) – used instead of `answer` when given |
| `streaming` | `streaming` | `boolean` | `false` | More text is still coming from your model, keep the cursor going |
| `animated` | – | `boolean` | `true` | Stream the text in; false shows it at once |
| `speed` | `speed` | `number` | `38` | Words per second while streaming in |
| `followUps` | – | `string[]` | `[]` | Follow-up questions offered under the finished answer |
| `feedback` | – | `AnswerFeedback \| null` | `null` | The verdict shown (null: none) |
| `feedbackReasons` | – | `array` | `["Not accurate", "Wrong source", "Too long", "Out of date"]` | Reasons offered after a thumbs down |
| `hideActions` | `hide-actions` | `boolean` | `false` | Leave out the built-in actions under a finished answer (copy, regenerate, thumbs and the status beside them) – for an app that puts its own row there, such as `tc-message-actions`. Stop still shows while the answer is written |
| `onRegenerate` | – | `(() => void \| Promise<unknown>) \| undefined` | `undefined` | Regenerate: may return a promise – a rejection shows in the last row, and Regenerate can be tried again |
| `interrupted` | – | `AnswerInterruption \| null` | `null` | The answer stopped part way – the text so far stays, with why and Continue / Retry (null: it didn't) |
| `unavailable` | – | `AnswerUnavailable \| null` | `null` | The model can't answer right now – busy or down, when it tries again, Try now and a fallback (null: it can) |
| `now` | `now` | `number \| undefined` | `undefined` | The time for the retry countdown, epoch ms – the element keeps its own clock when unset |
| `pagesRead` | `pages-read` | `number \| undefined` | `undefined` | Pages the model read while searching – shown beside the source count once the answer is done |
| `preview` | – | `string \| null` | `null` | The source whose passage is unfolded (its `id`, else its number; null: closed) |
| `openHandled` | `open-handled` | `boolean` | `false` | The app opens sources itself (it listens to tc-open-source): links don't navigate, and passages without a link get Open source too |
| `actionLabel` | `action-label` | `string` | `""` | A button at the end of the last row that fires tc-action, e.g. "Follow up" |
| `documents` | – | `Record<string, string>` | `{}` | Full text of the sources' documents, by document id (a source's `document`, else its id) – turns on View in document |
| `loadDocument` | – | `AnswerDocumentLoader \| undefined` | `undefined` | Loads a document's full text when `documents` doesn't have it – turns on View in document for every source |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-feedback-change` | – | Yes | The verdict changes (a thumb, a reason, clearing it, a new answer starting over); detail `{ feedback: AnswerFeedback \| null }`. Cancelable: preventDefault() keeps `feedback` as it is (controlled use) |
| `tc-feedback` | – | No | A thumb up, or a thumbs down once its reason is sent; detail `{ value: "up" \| "down", reason?: string }` |
| `tc-follow-up` | – | No | A follow-up question was picked; detail `{ question: string }` |
| `tc-stop` | – | No | Stop was pressed while writing; detail: null |
| `tc-copy` | – | No | The answer is on the clipboard; detail `{ text: string }` |
| `tc-continue` | – | Yes | Continue on an interrupted answer; detail `{ reason }` (AnswerContinue). Cancelable – prevented, `interrupted` stays; otherwise it clears and the element waits for more text |
| `tc-retry` | – | Yes | Retry on an interrupted answer, or Try now / Use &lt;fallback> while unavailable; detail `{ model?, from }` (AnswerRetry). Cancelable – prevented, the state stays; otherwise it clears and the answer starts over |
| `tc-preview-change` | – | Yes | The unfolded passage changes; detail `{ preview: string \| null }` (AnswerPreviewChange, null: closed). Cancelable: preventDefault() keeps `preview` as it is |
| `tc-open-source` | – | No | Open source was pressed in a passage or the viewer, or a source card was clicked; detail `{ source: AnswerSource }` |
| `tc-source-open` | – | Yes | View in document was pressed; detail `{ sourceId }` (AnswerSourceOpen). Cancelable – prevented, the viewer doesn't open (the page shows the document its own way) |
| `tc-action` | – | No | The button named by `actionLabel` was pressed; detail: null |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-ai-answer-shimmer` | `light-dark(rgba(255, 255, 255, 0.82), #ffffff)` | standard, clean |
| `--tc-ai-answer-source-ring-lit` | `light-dark(#cfcfd3, #4a4a50)` | standard |

#### Design tokens it reads (104)

`--tc-accent`, `--tc-accent-highlight`, `--tc-accent-text`, `--tc-action-ghost-bg-hover`, `--tc-action-ghost-fg`, `--tc-action-primary-bg`, `--tc-action-primary-bg-hover`, `--tc-action-primary-fg`, `--tc-action-secondary-bg`, `--tc-action-secondary-fg`, `--tc-action-secondary-shadow`, `--tc-action-secondary-shadow-hover`, `--tc-ai-answer-mark-edge`, `--tc-ai-answer-mark-eye-shade`, `--tc-border-default`, `--tc-border-selected`, `--tc-caption-color`, `--tc-caption-font-size`, `--tc-caption-font-weight`, `--tc-caption-line-height`, `--tc-caption-tracking`, `--tc-caption-transform`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-control-font-size`, `--tc-control-font-weight`, `--tc-control-h-md`, `--tc-control-h-sm`, `--tc-control-px-md`, `--tc-control-px-sm`, `--tc-control-radius-md`, `--tc-control-radius-sm`, `--tc-divider`, `--tc-duration-base`, `--tc-duration-fast`, `--tc-duration-moderate`, `--tc-duration-reveal-slow`, `--tc-duration-shimmer`, `--tc-duration-slow`, `--tc-duration-slower`, `--tc-ease-move`, `--tc-ease-standard`, `--tc-fill-default`, `--tc-fill-hover`, `--tc-fill-selected`, `--tc-fill-strong`, `--tc-fill-subtle`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-focus-ring-width`, `--tc-font-sans`, `--tc-font-size-2xs`, `--tc-font-size-lg`, `--tc-font-size-lg-plus`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-size-xs`, `--tc-font-weight-medium`, `--tc-font-weight-regular`, `--tc-font-weight-semibold`, `--tc-hairline`, `--tc-icon-muted`, `--tc-line-height-normal`, `--tc-line-height-tight`, `--tc-menu-bg`, `--tc-menu-item-radius`, `--tc-menu-padding`, `--tc-menu-radius`, `--tc-menu-shadow`, `--tc-pill-font-size`, `--tc-pill-h`, `--tc-pill-px`, `--tc-pill-radius`, `--tc-radius-2xs`, `--tc-radius-md`, `--tc-radius-sm`, `--tc-radius-xl`, `--tc-radius-xs`, `--tc-shadow-raised`, `--tc-shadow-raised-hover`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-3-5`, `--tc-space-4`, `--tc-space-4-5`, `--tc-space-5`, `--tc-space-6`, `--tc-surface-inverse`, `--tc-surface-raised`, `--tc-surface-sunken`, `--tc-text-disabled`, `--tc-text-muted`, `--tc-text-on-inverse`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-text-strong`, `--tc-tracking-caps`, `--tc-tray-inset`, `--tc-tray-radius`, `--tc-z-dropdown`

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
| `sources` | `el.sources = …;` | `<… sources={…} />` | `<tc-ai-answer :sources="…">` | `<tc-ai-answer [sources]="…">` | `<tc-ai-answer {sources}>` |
| `segments` | `el.segments = …;` | `<… segments={…} />` | `<tc-ai-answer :segments="…">` | `<tc-ai-answer [segments]="…">` | `<tc-ai-answer {segments}>` |
| `animated` | `el.animated = …;` | `<… animated={…} />` | `<tc-ai-answer :animated="…">` | `<tc-ai-answer [animated]="…">` | `<tc-ai-answer {animated}>` |
| `followUps` | `el.followUps = …;` | `<… followUps={…} />` | `<tc-ai-answer :followUps="…">` | `<tc-ai-answer [followUps]="…">` | `<tc-ai-answer {followUps}>` |
| `feedback` | `el.feedback = …;` | `<… feedback={…} />` | `<tc-ai-answer :feedback="…">` | `<tc-ai-answer [feedback]="…">` | `<tc-ai-answer {feedback}>` |
| `feedbackReasons` | `el.feedbackReasons = …;` | `<… feedbackReasons={…} />` | `<tc-ai-answer :feedbackReasons="…">` | `<tc-ai-answer [feedbackReasons]="…">` | `<tc-ai-answer {feedbackReasons}>` |
| `onRegenerate` | `el.onRegenerate = …;` | `<… onRegenerate={…} />` | `<tc-ai-answer :onRegenerate="…">` | `<tc-ai-answer [onRegenerate]="…">` | `<tc-ai-answer {onRegenerate}>` |
| `interrupted` | `el.interrupted = …;` | `<… interrupted={…} />` | `<tc-ai-answer :interrupted="…">` | `<tc-ai-answer [interrupted]="…">` | `<tc-ai-answer {interrupted}>` |
| `unavailable` | `el.unavailable = …;` | `<… unavailable={…} />` | `<tc-ai-answer :unavailable="…">` | `<tc-ai-answer [unavailable]="…">` | `<tc-ai-answer {unavailable}>` |
| `preview` | `el.preview = …;` | `<… preview={…} />` | `<tc-ai-answer :preview="…">` | `<tc-ai-answer [preview]="…">` | `<tc-ai-answer {preview}>` |
| `documents` | `el.documents = …;` | `<… documents={…} />` | `<tc-ai-answer :documents="…">` | `<tc-ai-answer [documents]="…">` | `<tc-ai-answer {documents}>` |
| `loadDocument` | `el.loadDocument = …;` | `<… loadDocument={…} />` | `<tc-ai-answer :loadDocument="…">` | `<tc-ai-answer [loadDocument]="…">` | `<tc-ai-answer {loadDocument}>` |

*Also attributes: `question`, `answer`, `streaming`, `speed`, `hide-actions`, `now`, `pages-read`, `open-handled` and 2 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-feedback-change` | Yes | `el.addEventListener("tc-feedback-change", (e) => …)` | `onFeedbackChange={…}` | `@tc-feedback-change="…"` | `(tc-feedback-change)="…($event)"` | `el.addEventListener("tc-feedback-change", …)` |
| `tc-feedback` | No | `el.addEventListener("tc-feedback", (e) => …)` | `onFeedback={…}` | `@tc-feedback="…"` | `(tc-feedback)="…($event)"` | `el.addEventListener("tc-feedback", …)` |
| `tc-follow-up` | No | `el.addEventListener("tc-follow-up", (e) => …)` | `onFollowUp={…}` | `@tc-follow-up="…"` | `(tc-follow-up)="…($event)"` | `el.addEventListener("tc-follow-up", …)` |
| `tc-stop` | No | `el.addEventListener("tc-stop", (e) => …)` | `onStop={…}` | `@tc-stop="…"` | `(tc-stop)="…($event)"` | `el.addEventListener("tc-stop", …)` |
| `tc-copy` | No | `el.addEventListener("tc-copy", (e) => …)` | `onCopy={…}` | `@tc-copy="…"` | `(tc-copy)="…($event)"` | `el.addEventListener("tc-copy", …)` |
| `tc-continue` | Yes | `el.addEventListener("tc-continue", (e) => …)` | `onContinue={…}` | `@tc-continue="…"` | `(tc-continue)="…($event)"` | `el.addEventListener("tc-continue", …)` |
| `tc-retry` | Yes | `el.addEventListener("tc-retry", (e) => …)` | `onRetry={…}` | `@tc-retry="…"` | `(tc-retry)="…($event)"` | `el.addEventListener("tc-retry", …)` |
| `tc-preview-change` | Yes | `el.addEventListener("tc-preview-change", (e) => …)` | `ref.current.addEventListener("tc-preview-change", …)` | `@tc-preview-change="…"` | `(tc-preview-change)="…($event)"` | `el.addEventListener("tc-preview-change", …)` |
| `tc-open-source` | No | `el.addEventListener("tc-open-source", (e) => …)` | `onOpenSource={…}` | `@tc-open-source="…"` | `(tc-open-source)="…($event)"` | `el.addEventListener("tc-open-source", …)` |
| `tc-source-open` | Yes | `el.addEventListener("tc-source-open", (e) => …)` | `onSourceOpen={…}` | `@tc-source-open="…"` | `(tc-source-open)="…($event)"` | `el.addEventListener("tc-source-open", …)` |
| `tc-action` | No | `el.addEventListener("tc-action", (e) => …)` | `onClick={…}` | `@tc-action="…"` | `(tc-action)="…($event)"` | `el.addEventListener("tc-action", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `feedback` and `preview` itself unless a listener calls `preventDefault()` on `tc-feedback-change` or `tc-preview-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-ai-answer id="ai-answer"></tc-ai-answer>

<script type="module">
  import "@adamstavely/trenchcoat/ai-answer";

  const el = document.querySelector("#ai-answer");
  el.addEventListener("tc-feedback-change", (e) => {
    e.preventDefault(); // the element keeps its feedback…
    if (allowed(e.detail.feedback)) el.feedback = e.detail.feedback; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

```tsx
import { useState, type ComponentProps } from "react";
import { AIAnswer } from "@adamstavely/trenchcoat/react";

type Own = ComponentProps<typeof AIAnswer>;
type Props = Omit<Own, "feedback" | "onFeedbackChange"> & { initial: NonNullable<Own["feedback"]> };

// Controlled: passing feedback makes the wrapper prevent the element's own change; the app sets it
export function ControlledAiAnswer({ initial, ...props }: Props) {
  const [feedback, setFeedback] = useState<Own["feedback"]>(initial);
  return <AIAnswer {...props} feedback={feedback} onFeedbackChange={(next) => setFeedback(next)} />;
}
```

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/ai-answer";
import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

const props = defineProps<{ initial: TcAiAnswer["feedback"] }>();
const feedback = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onFeedbackChange = (e: CustomEvent<{ feedback: TcAiAnswer["feedback"] }>) => {
  e.preventDefault();
  feedback.value = e.detail.feedback;
};
</script>

<template>
  <tc-ai-answer :feedback="feedback" @tc-feedback-change="onFeedbackChange"></tc-ai-answer>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { AiAnswer } from "@adamstavely/trenchcoat/angular/ai-answer";
import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

@Component({
  selector: "app-controlled-ai-answer",
  imports: [AiAnswer],
  template: `<tc-ai-answer [feedback]="feedback()" (tc-feedback-change)="onFeedbackChange($event)"></tc-ai-answer>`,
})
export class ControlledAiAnswer {
  readonly initial = input.required<TcAiAnswer["feedback"]>();
  readonly feedback = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onFeedbackChange(e: CustomEvent<{ feedback: TcAiAnswer["feedback"] }>) {
    e.preventDefault();
    this.feedback.set(e.detail.feedback);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/ai-answer";
  import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";

  let { initial }: { initial: TcAiAnswer["feedback"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let feedback = $derived(initial);
  let el: TcAiAnswer;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      feedback = (e as CustomEvent<{ feedback: TcAiAnswer["feedback"] }>).detail.feedback;
    };
    el.addEventListener("tc-feedback-change", on);
    return () => el.removeEventListener("tc-feedback-change", on);
  });
</script>

<tc-ai-answer bind:this={el} {feedback}></tc-ai-answer>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-ai-answer")` returns a `TcAiAnswer` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";`
- **React / Next.js:** Props: `import type { AIAnswerProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof AIAnswer>`. The element class, for refs: `import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcAiAnswer["sources"]` with `import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";`
- **Angular:** The directive types the template: `[sources]` takes `TcAiAnswer["sources"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcAiAnswer } from "@adamstavely/trenchcoat/ai-answer";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `sources` | `AnswerSource[]` | The sources the answer cites, numbered from 1 in the order given – [1] in the answer is the first |
| `animate` | `boolean` | Stream the text in; false shows it at once |
| `answer` | `string` | The answer text – may grow while `streaming` is true |
| `onFollowUp` | `(question: string) => void` | Called with the follow-up question that was picked |
| `onStop` | `() => void` | Stop was pressed while the answer was being written |
| `onFeedback` | `(value: "up" \| "down", reason?: string) => void` | A thumb up, or a thumbs down once its reason is picked |
| `feedback` | `AnswerFeedback \| null` | The verdict shown – controlled when defined (null: none) |
| `defaultFeedback` | `AnswerFeedback \| null` | The verdict on mount when `feedback` isn't controlled |
| `onFeedbackChange` | `(feedback: AnswerFeedback \| null) => void` | Every change of the verdict, including clearing it and a new answer starting over |
| `onCopy` | `(text: string) => void` | Called with the copied text once the answer is on the clipboard |
| `onContinue` | `(reason: AnswerContinue["reason"]) => void` | Continue on an interrupted answer – carry on streaming and clear `interrupted` |
| `onRetry` | `(retry: AnswerRetry) => void` | Retry an interrupted answer, or Try now / Use &lt;fallback> while unavailable – clear the state and ask again |
| `preview` | `string \| null` | Id of the source whose passage is unfolded – controlled when defined (null: closed) |
| `defaultPreview` | `string \| null` | Id of the source whose passage is unfolded at first (uncontrolled) |
| `onPreviewChange` | `(id: string \| null) => void` | Called when the unfolded passage changes (null = closed) |
| `onOpenSource` | `(source: AnswerSource) => void` | Called by Open source. With it links don't navigate on their own – open the page yourself |
| `action` | `{ label: string; onClick: () => void }` | A button at the end of the last row, e.g. { label: "Follow up", onClick } |
| `onSourceOpen` | `(sourceId: string, event: CustomEvent<AnswerSourceOpen>) => void` | Called by View in document before the viewer opens; call `event.preventDefault()` to show the document your own way |

*Renamed or hidden on the wrapper: `sources`, `feedback`, `animated`, `onCopy`, `preview`, `openHandled`, `actionLabel`*

## Accessibility

### Keyboard

Everything is a link or a button; Tab moves through the source cards, the citation chips, Stop or the actions, the
reasons and the follow-up questions.

| Key | What it does |
|---|---|
| Tab | Moves to the next card, chip or button; focusing a citation chip opens its preview and lights its sentence |
| Enter / Space | On a citation chip: unfolds or folds its passage (a source without one: opens or closes the preview). On a button: presses it |
| Escape | Closes the source preview wherever focus is; inside an unfolded passage, folds it and returns focus to its chip |
| Tab / Shift+Tab in the source viewer | Moves through Close, Previous, Next, Open source and the text – focus stays in the viewer |
| Escape in the source viewer | Closes it and returns focus to View in document (the passage stays open) |

The notice's buttons – Continue and Retry, or Try now and Use <fallback> – are ordinary buttons in the Tab order. The
actions bar has the keys of `message-actions`.

### Screen readers

The question is a heading, and the sources a list named “Sources”. The label says what's happening (“Reading 3
sources”, “Writing”, “Answer”), and the answer is `aria-busy` until it's finished. Each citation chip reads its
source's name and title (“Notion – Remote work policy (2026)”); while its preview is open the chip is described by
it. A chip whose source has a passage also has `aria-expanded` and `aria-controls` pointing at the passage, a region
named “Source 1: Notion” that's inert while folded, with “Close source”, “Open source”, “View in document” and “Copy
quote” (then “Copied”). The actions bar is a group named “Answer actions” and announces its own copy and feedback; a
polite status says how the answer ended – “Answered in 3.2s”, “Stopped” – and “Quote copied” or “Couldn't copy the
quote”. A failed regenerate is an alert (“Couldn't regenerate: …”).

The source viewer is a modal dialog named by the source's title. The document text is a focusable region (busy while
it loads), the current passage starts with hidden “Cited passage:” text, and a status line says “Passage 2 of 3 in …”,
“Loading the document” or “Couldn't load the document”.

The notice is a group named by its sentence. When an answer is interrupted the status says why, once (“The
connection dropped before the answer finished.”), and the footer's status reads “Connection lost”, “Stopped before
it finished” or “Reached the length limit”. While the model is unavailable the label says “Waiting for Atlas” and the
status says “Atlas is busy right now.” once; the countdown in the notice updates silently, so it's read only when
people move to it.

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
| light-dark() | 123 | 120 | 17.5 | 17.5 | itself, internal/answer-passage, tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself, message-actions, internal/answer-passage | Components adapt to the width they're given, not the window's. |
| inert | 102 | 112 | 15.5 | 15.5 | itself, message-actions, internal/controllers | Closed and leaving parts are out of the tab order and hidden from screen readers. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, message-actions, internal/kit, internal/answer-passage | Focus rings for keyboard users. |
| &lt;dialog> and showModal() | 37 (Edge 79) | 98 | 15.4 | 15.4 | internal/answer-passage, internal/modal | Modals trap focus, close on Escape and sit in the top layer. |
| inset | 87 | 66 | 14.1 | 14.1 | itself | – |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, message-actions, internal/base, internal/answer-passage, tokens.css | Every rule is keyed on :where() so the page can override it. |
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | itself, message-actions | Copy buttons. |
| ResizeObserver | 64 (Edge 79) | 69 | 13.1 | 13.4 | itself, message-actions | – |
| IntersectionObserver | 51 (Edge 15) | 55 | 12.1 | 12.2 | internal/controllers | – |
| CSS masks (with the -webkit- prefix) | Any (Edge 79) | 53 | 4 | 3.2 | itself | – |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| scrollbar-width | 121 | 64 | 18.2 | 18.2 | itself | Scrollbars keep the browser's default width. |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | itself, message-actions, internal/card-head, internal/kit, internal/answer-passage, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |
| overscroll-behavior: contain | 63 (Edge 18) | 59 | 16 | 16 | internal/answer-passage | Scrolling past the end of a list carries on scrolling the page. |

## Performance

*Measured 2026-12-05 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 60.6 KB | 14.7 KB |
| Lit · the library every element is built on, the parts it uses | 21.6 KB | – |
| `internal/answer-passage` · Shared Trenchcoat code | 27.8 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/answer-mark` · Shared Trenchcoat code | 3.8 KB | – |
| `internal/answer-text` · Shared Trenchcoat code | 2.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 1.8 KB | – |
| `internal/modal` · Shared Trenchcoat code | 1.5 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/safe-url` · Shared Trenchcoat code | 0.3 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| [message-actions](message-actions.md) · Element it renders | 56.5 KB | – |
| `src/internal/reduced-motion.ts` · Dependency | 0.1 KB | – |
| **Added to a page that already has Lit** | **163.8 KB** | **39.7 KB** |
| With Lit – the first component on a page | 186.1 KB | 47.3 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.1 ms** | the gallery demo's data, 55 DOM nodes – to layout, median of 7 |
| Typical update | **0.4 ms** | one item of feedbackReasons replaced |
| First on the page | 9.4 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.7 ms | feedbackReasons: first render, 55 nodes; update 0.2 ms |
| 1,000 items | 0.7 ms | feedbackReasons: first render, 55 nodes; update 0.1 ms |

What it renders doesn't grow with feedbackReasons (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): 28 React commits (clean), 25 React commits (standard), with 30 % headroom. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **1 frames/s, 0 timer callbacks/s** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- Animation frames: `requestAnimationFrame, cancelled`.
- Timers: `setInterval, cleared`, `setTimeout`, `setTimeout` (message-actions).
- 11 infinite CSS animations.
- Stops or pauses off screen, in a hidden tab and under reduced motion.
- Observers: `ResizeObserver`, `ResizeObserver` (message-actions), `MutationObserver` (message-actions), `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController), `MutationObserver` (internal/controllers – FocusRescueController), `IntersectionObserver` (internal/controllers – OnScreenController).
- Listens on the page: `document keydown`, `document visibilitychange` (internal/controllers – OnScreenController).
- Reads the clock: `Date.now()`, `performance.now()`.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Put the person's question in `question`, as they asked it.
- Lead with the answer itself, then the details – the first sentence should stand on its own.
- Cite where a claim comes from, right after the claim; keep `[1]` out of the middle of a phrase.
- Leave a blank line before and after a list – a list item directly under a sentence is read as part of that
  paragraph.
- Give each source a short `name` people recognise (“Notion”, “Slack”) – it's the text on the chip – and a `snippet`
  with the passage the answer relies on.
- Offer follow-ups as full questions people would ask next, not topics.
- Leave the notice's sentence to the element unless you know more: a `message` such as “Your plan allows 4,000
  words per answer.” beats a generic one.
- Give `unavailable.retryAt` only when you'll really try again then, and name a `fallback` people would accept.
- Quote the passage the answer relies on, a sentence or two, and `highlight` the phrase that backs it. For the viewer
  the `quote` must appear in the document text as written (case and line breaks don't matter); sources quoting the same
  document share a `document` id.

## Do and don't

### Do

- Set `onRegenerate` and return a promise, so a failure shows in the footer and Regenerate can be tried again.
- Give sources an `id` when the answer comes as `segments`, or when the page keeps `preview` or loads documents.
- Set `open-handled` (React: `openHandled`) and listen to `tc-open-source` when sources open in a side panel or need
  checking first.
- Use `loadDocument` for documents that are large or fetched on demand; it gets an AbortSignal for when the viewer
  closes first.
- Use `feedbackReasons` to ask about the problems you can act on.
- Pass `animate={false}` (React) or `animated = false` for answers loaded from history.
- In a conversation that puts `message-actions` under every reply, set `hide-actions` (React: `hideActions`) so the
  answer doesn't show a second row of the same actions.
- After `tc-stop`, set `interrupted = { reason: "stopped" }` if people may want to carry on.
- In React, own `interrupted` and `unavailable`: Continue and Retry call `onContinue` and `onRetry`, and the page
  clears the state when it asks again.
- On Continue, keep the text and stream the rest on after it: an `answer` that starts with the old one is written on,
  not started over.

### Don't

- Don't cite numbers that have no source – `[4]` with three sources is left out of the text.
- Don't put links in the answer text; it's plain text, and sources belong in the cards.
- Don't hide the sources to save space – the answer is only as trustworthy as what people can check.
- Don't throw away a cut-off answer and start over without asking – `interrupted` keeps it.
- Don't leave `unavailable` set once the model answers again – clear it, and the answer starts over.
- Don't put the whole page in `quote` – the passage is for the lines the answer rests on, not the article.
- Don't pass HTML as a document's text – it's shown as plain text, with blank lines starting paragraphs.

## Related

- [Claim Answer](claim-answer.md) – An answer you can check claim by claim – where each came from (a source, the model's knowledge, an inference), how sure it is, and the strongest case against it
- [Answer Arena](answer-arena.md) – Two models answer the same prompt side by side, streaming together – then A is better, B is better or a tie, with a reason
- [Message Actions](message-actions.md) – The quiet bar under an AI message – copy turns into a check, regenerate spins and unfolds a version switcher, thumbs pop and ask why, read aloud becomes a tiny equalizer
- [Thinking State](thinking-state.md) – AI working panel with a live timer, searched sources and thinking steps that appear one by one
