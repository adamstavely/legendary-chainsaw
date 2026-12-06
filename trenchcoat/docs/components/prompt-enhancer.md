<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Prompt Enhancer

**AI & chat** · New

a rough prompt made better: Enhance shows a rewrite against the draft with reasons; Use this, Edit or Keep mine, with Undo

- **Element:** `<tc-prompt-enhancer>`
- **Size:** 10.7 KB gzip · 33.2 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/prompt-enhancer";` |
| React / Next.js | `import { PromptEnhancer } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/prompt-enhancer";` · tags starting with tc- are custom elements |
| Angular | `import { PromptEnhancer } from "@adamstavely/trenchcoat/angular/prompt-enhancer";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/prompt-enhancer";` |

## Example

The live example is in the gallery at `#/prompt-enhancer`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

Turns a rough prompt into a better one without losing the draft. The draft sits in a field; **Enhance** (or ⌘E / Ctrl E
while focus is inside the card) asks for a rewrite. The rewrite comes back as a suggestion shown against the draft –
removed words struck through, new words underlined – with a short list of what changed and why ("Named the audience",
"Asked for a format").

- **Use this** replaces the draft and offers **Undo**; it also fires `tc-use` with the text, so the page can hand it to
  its composer.
- **Edit** puts the suggestion in the field to change it.
- **Keep mine** (or Esc) drops the suggestion.

The page writes the suggestion in one of two ways:

- set `enhancer`, an async function the element calls with the draft and an `AbortSignal`. The element shows
  Enhancing… with **Stop**, and if the promise rejects, an error with **Try again**;
- or answer `tc-enhance` yourself: call `preventDefault()`, set `pending` while you work, then set `suggestion` and
  `reasons`.

### When to use

- Above or beside a chat composer, when people write short, vague prompts and a model can add the audience, scope and
  format they left out.
- In a prompt editor or template builder, as a "make this better" step people can accept or ignore.

### When not to use

- Reviewing a model's edits to a long piece of prose, change by change – use [Inline Diff](inline-diff.md).
- Offering ready-made prompts to start from – use [Prompt Starters](prompt-starters.md) or
  [Prompt Library](prompt-library.md).
- Writing the message itself, with attachments and send – use [Chat Composer](chat-composer.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Draft** `.ui-pen__draft` – the person's prompt
2. **Enhance** `.ui-pen__enhance` – asks for a rewrite; while one is written it says Enhancing… and offers Stop
3. **Suggestion** `.ui-pen__suggestion` – the rewrite, labelled with how many changes it makes
4. **Changes** `.ui-pen__diff` – the rewrite against the draft: `.ui-pen__del` struck through, `.ui-pen__ins` underlined
5. **Reasons** `.ui-pen__reasons` – what changed and why, one line each
6. **Actions** `.ui-pen__actions` – Keep mine, Edit and Use this
7. **Undo line** `.ui-pen__used` – after Use this or Edit: "Using the suggestion · Undo"
8. **Error** `.ui-pen__error` – when the enhancer rejects, with Try again

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
The suggestion sits in a sunken well in both. Removed words are struck through on a soft red tint and new words
underlined on a soft green one, so the change reads without colour; the tints are `--tc-pen-del-bg` and
`--tc-pen-ins-bg`. Narrow, the buttons fill the width.

## Usage

### HTML

```html
<tc-prompt-enhancer heading="Ask the assistant" value="summarise the coastal grant applications"></tc-prompt-enhancer>
<script type="module">
  const enhancer = document.querySelector("tc-prompt-enhancer");
  enhancer.enhancer = async (draft, signal) => {
    const res = await fetch("/api/enhance", { method: "POST", body: draft, signal });
    return res.json(); // { suggestion, reasons }
  };
  enhancer.addEventListener("tc-use", (e) => console.log("Send to the composer:", e.detail.text));
</script>
```

### React / Next.js

```tsx
import { useState } from "react";
import { PromptEnhancer, type EnhancerFn } from "@adamstavely/trenchcoat/react";

const enhance: EnhancerFn = async (draft, signal) => {
  const res = await fetch("/api/enhance", { method: "POST", body: draft, signal });
  return (await res.json()) as { suggestion: string; reasons: string[] };
};

export function AskBox({ onSend }: { onSend: (text: string) => void }) {
  const [draft, setDraft] = useState("summarise the coastal grant applications");
  return <PromptEnhancer title="Ask the assistant" value={draft} onValueChange={setDraft} enhance={enhance} onUse={onSend} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/prompt-enhancer";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

defineProps<{ reasons: TcPromptEnhancer["reasons"]; enhancer: TcPromptEnhancer["enhancer"] }>();
const onValueChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-prompt-enhancer :reasons="reasons" :enhancer="enhancer" @tc-value-change="onValueChange"></tc-prompt-enhancer>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { PromptEnhancer } from "@adamstavely/trenchcoat/angular/prompt-enhancer";
import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

@Component({
  selector: "app-prompt-enhancer-example",
  imports: [PromptEnhancer],
  template: `<tc-prompt-enhancer [reasons]="reasons()" [enhancer]="enhancer()" (tc-value-change)="onValueChange($event)"></tc-prompt-enhancer>`,
})
export class PromptEnhancerExample {
  readonly reasons = input.required<TcPromptEnhancer["reasons"]>();
  readonly enhancer = input.required<TcPromptEnhancer["enhancer"]>();
  onValueChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/prompt-enhancer";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

  let { reasons, enhancer }: { reasons: TcPromptEnhancer["reasons"]; enhancer: TcPromptEnhancer["enhancer"] } = $props();
  let el: TcPromptEnhancer;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-value-change", on);
    return () => el.removeEventListener("tc-value-change", on);
  });
</script>

<tc-prompt-enhancer bind:this={el} {reasons} {enhancer}></tc-prompt-enhancer>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `string` | `"Prompt"` | The heading |
| `description` | `description` | `string \| undefined` | `undefined` | One line under the heading |
| `value` | `value` | `string` | `""` | The draft. Changed by the user unless tc-value-change is prevented |
| `suggestion` | `suggestion` | `string \| undefined` | `undefined` | The rewritten prompt to offer; cleared by Use this, Edit and Keep mine |
| `reasons` | – | `string[]` | `[]` | Why the suggestion reads better, one short line each |
| `enhancer` | – | `EnhancerFn \| undefined` | `undefined` | Writes the suggestion: called with the draft and an AbortSignal; without it, answer tc-enhance yourself |
| `pending` | `pending` | `boolean` | `false` | Shows Enhancing… – set it while your own tc-enhance handler works |
| `error` | `error` | `string` | `""` | An error to show under the field, with Try again; set "" to clear it |
| `disabled` | `disabled` | `boolean` | `false` | Turns the field and the buttons off |
| `hotkey` | – | `string \| false` | `"mod+e"` | The shortcut for Enhance while focus is inside, e.g. "mod+e" (⌘E on a Mac, Ctrl E elsewhere); false turns it off |
| `rows` | `rows` | `number` | `3` | Rows the field shows before it scrolls |
| `name` | `name` | `string \| undefined` | `undefined` | The form field name; a hidden input holds the draft |
| `labels` | – | `Partial<PromptEnhancerLabels>` | `{}` | Words to use instead of the defaults |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-value-change` | – | Yes | The draft changed – typing, Use this, Edit or Undo ({ value, reason }: EnhancerValueChange); cancelable – prevented, `value` stays as it was |
| `tc-enhance` | – | Yes | Enhance was asked for ({ value }: EnhancerRequest); cancelable – prevented, the page writes `suggestion` itself (set `pending` meanwhile) |
| `tc-use` | – | No | The suggestion was taken with Use this ({ text }: EnhancerUse) – hand it to your composer |
| `tc-dismiss` | – | Yes | Keep mine dropped the suggestion ({ suggestion }: EnhancerDismiss); cancelable – prevented, the suggestion stays |

#### Methods

| Method | Returns | Description |
| --- | --- | --- |
| `enhance()` | `void` | Asks for a suggestion for the draft – what Enhance does |
| `stop()` | `void` | Stops a suggestion the enhancer is still writing |

#### Component tokens

*Custom properties on the element – set them on the element or an ancestor to adjust it.*

| Custom property | Value | Look |
| --- | --- | --- |
| `--tc-pen-spin` | `var(--tc-duration-reveal-slow)` | clean |
| `--tc-pen-del-bg` | `light-dark(rgba(220, 38, 38, 0.1), rgba(248, 113, 113, 0.16))` | clean |
| `--tc-pen-ins-bg` | `light-dark(rgba(22, 163, 74, 0.12), rgba(74, 222, 128, 0.16))` | clean |

#### Design tokens it reads (76)

`--tc-accent-text`, `--tc-action-primary-bg`, `--tc-action-primary-bg-hover`, `--tc-action-primary-fg`, `--tc-action-primary-shadow`, `--tc-action-secondary-bg`, `--tc-action-secondary-fg`, `--tc-action-secondary-shadow`, `--tc-action-secondary-shadow-hover`, `--tc-caption-color`, `--tc-caption-font-size`, `--tc-caption-font-weight`, `--tc-caption-tracking`, `--tc-caption-transform`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-control-font-size`, `--tc-control-font-weight`, `--tc-control-h-sm`, `--tc-control-px-sm`, `--tc-control-radius-sm`, `--tc-divider`, `--tc-duration-fast`, `--tc-duration-moderate`, `--tc-duration-reveal-slow`, `--tc-ease-move`, `--tc-ease-standard`, `--tc-field-bg`, `--tc-field-px`, `--tc-field-radius`, `--tc-field-shadow`, `--tc-field-shadow-focus`, `--tc-field-shadow-hover`, `--tc-fill-default`, `--tc-focus-outline`, `--tc-focus-ring-offset`, `--tc-font-sans`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-weight-medium`, `--tc-font-weight-regular`, `--tc-font-weight-strong`, `--tc-hairline`, `--tc-kbd-bg`, `--tc-kbd-fg`, `--tc-kbd-font-size`, `--tc-kbd-font-weight`, `--tc-kbd-h`, `--tc-kbd-px`, `--tc-kbd-radius`, `--tc-kbd-shadow`, `--tc-line-height-normal`, `--tc-radius-2xs`, `--tc-radius-md`, `--tc-shadow-sunken`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-6`, `--tc-status-danger-bg`, `--tc-status-danger-fg`, `--tc-status-success-fg`, `--tc-surface-on-tray`, `--tc-surface-raised`, `--tc-surface-sunken`, `--tc-surface-tray`, `--tc-text-disabled`, `--tc-text-muted`, `--tc-text-placeholder`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-tray-inset`, `--tc-tray-radius`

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
| `reasons` | `el.reasons = …;` | `<… reasons={…} />` | `<tc-prompt-enhancer :reasons="…">` | `<tc-prompt-enhancer [reasons]="…">` | `<tc-prompt-enhancer {reasons}>` |
| `enhancer` | `el.enhancer = …;` | `<… enhancer={…} />` | `<tc-prompt-enhancer :enhancer="…">` | `<tc-prompt-enhancer [enhancer]="…">` | `<tc-prompt-enhancer {enhancer}>` |
| `hotkey` | `el.hotkey = …;` | `<… hotkey={…} />` | `<tc-prompt-enhancer :hotkey="…">` | `<tc-prompt-enhancer [hotkey]="…">` | `<tc-prompt-enhancer {hotkey}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-prompt-enhancer :labels="…">` | `<tc-prompt-enhancer [labels]="…">` | `<tc-prompt-enhancer {labels}>` |

*Also attributes: `heading`, `description`, `value`, `suggestion`, `pending`, `error`, `disabled`, `rows` and 2 more – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-value-change` | Yes | `el.addEventListener("tc-value-change", (e) => …)` | `onValueChange={…}` | `@tc-value-change="…"` | `(tc-value-change)="…($event)"` | `el.addEventListener("tc-value-change", …)` |
| `tc-enhance` | Yes | `el.addEventListener("tc-enhance", (e) => …)` | `onEnhance={…}` | `@tc-enhance="…"` | `(tc-enhance)="…($event)"` | `el.addEventListener("tc-enhance", …)` |
| `tc-use` | No | `el.addEventListener("tc-use", (e) => …)` | `onUse={…}` | `@tc-use="…"` | `(tc-use)="…($event)"` | `el.addEventListener("tc-use", …)` |
| `tc-dismiss` | Yes | `el.addEventListener("tc-dismiss", (e) => …)` | `onDismiss={…}` | `@tc-dismiss="…"` | `(tc-dismiss)="…($event)"` | `el.addEventListener("tc-dismiss", …)` |

### Controlled

The element changes `value` itself unless a listener calls `preventDefault()` on `tc-value-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-prompt-enhancer id="prompt-enhancer"></tc-prompt-enhancer>

<script type="module">
  import "@adamstavely/trenchcoat/prompt-enhancer";

  const el = document.querySelector("#prompt-enhancer");
  el.addEventListener("tc-value-change", (e) => {
    e.preventDefault(); // the element keeps its value…
    if (allowed(e.detail.value)) el.value = e.detail.value; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

```tsx
import { useState, type ComponentProps } from "react";
import { PromptEnhancer } from "@adamstavely/trenchcoat/react";

type Own = ComponentProps<typeof PromptEnhancer>;
type Props = Omit<Own, "value" | "onValueChange"> & { initial: NonNullable<Own["value"]> };

// Controlled: passing value makes the wrapper prevent the element's own change; the app sets it
export function ControlledPromptEnhancer({ initial, ...props }: Props) {
  const [value, setValue] = useState<Own["value"]>(initial);
  return <PromptEnhancer {...props} value={value} onValueChange={(next) => setValue(next)} />;
}
```

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/prompt-enhancer";
import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

const props = defineProps<{ initial: TcPromptEnhancer["value"] }>();
const value = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onValueChange = (e: CustomEvent<{ value: TcPromptEnhancer["value"] }>) => {
  e.preventDefault();
  value.value = e.detail.value;
};
</script>

<template>
  <tc-prompt-enhancer :value="value" @tc-value-change="onValueChange"></tc-prompt-enhancer>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { PromptEnhancer } from "@adamstavely/trenchcoat/angular/prompt-enhancer";
import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

@Component({
  selector: "app-controlled-prompt-enhancer",
  imports: [PromptEnhancer],
  template: `<tc-prompt-enhancer [value]="value()" (tc-value-change)="onValueChange($event)"></tc-prompt-enhancer>`,
})
export class ControlledPromptEnhancer {
  readonly initial = input.required<TcPromptEnhancer["value"]>();
  readonly value = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onValueChange(e: CustomEvent<{ value: TcPromptEnhancer["value"] }>) {
    e.preventDefault();
    this.value.set(e.detail.value);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/prompt-enhancer";
  import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";

  let { initial }: { initial: TcPromptEnhancer["value"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let value = $derived(initial);
  let el: TcPromptEnhancer;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      value = (e as CustomEvent<{ value: TcPromptEnhancer["value"] }>).detail.value;
    };
    el.addEventListener("tc-value-change", on);
    return () => el.removeEventListener("tc-value-change", on);
  });
</script>

<tc-prompt-enhancer bind:this={el} {value}></tc-prompt-enhancer>
```

### Two-way binding

#### HTML

Listen for the change and keep your copy; set the property when your copy changes.

```html
el.addEventListener("tc-value-change", (e) => (state.value = e.detail.value));
el.value = state.value;
```

#### React / Next.js

Pass the value and its callback. Leave the value out to let the element keep it, starting at the `default…` prop.

```tsx
const [value, setValue] = useState(…);
<… value={value} onValueChange={setValue} />
```

#### Vue / Nuxt

`v-model` doesn't apply: on an element it listens for `input` and reads `value`, while Trenchcoat reports changes with `tc-value-change`. Bind the value and take it back from the event:

```vue
<tc-prompt-enhancer :value="value" @tc-value-change="value = $event.detail.value"></tc-prompt-enhancer>
```

#### Angular

With Angular forms, an element that holds a `value` takes `[(ngModel)]`, `[formControl]` or `formControlName` through its accessor in `@adamstavely/trenchcoat/angular/forms`. Without forms, bind the value and take it back from the event:

```html
<tc-prompt-enhancer [value]="value()" (tc-value-change)="value.set($any($event).detail.value)"></tc-prompt-enhancer>
```

#### Svelte

`bind:value` doesn't apply to a custom element's events. Pass the value and take it back from the event:

```svelte
$effect(() => {
  const on = (e) => (value = e.detail.value);
  el.addEventListener("tc-value-change", on);
  return () => el.removeEventListener("tc-value-change", on);
});
<tc-prompt-enhancer bind:this={el} {value}></tc-prompt-enhancer>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-prompt-enhancer")` returns a `TcPromptEnhancer` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";`
- **React / Next.js:** Props: `import type { PromptEnhancerProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof PromptEnhancer>`. The element class, for refs: `import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcPromptEnhancer["reasons"]` with `import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";`
- **Angular:** The directive types the template: `[reasons]` takes `TcPromptEnhancer["reasons"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcPromptEnhancer } from "@adamstavely/trenchcoat/prompt-enhancer";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading |
| `value` | `string` | The draft – controlled when given: every change reports the next text through onValueChange |
| `defaultValue` | `string` | The draft on mount when `value` isn't controlled |
| `onValueChange` | `(value: string, reason: EnhancerValueChange["reason"]) => void` | The draft changed – typing, Use this, Edit or Undo |
| `suggestion` | `string` | A suggestion to offer. The element clears it on Use this, Edit and Keep mine – clear yours in those callbacks too. Left out (undefined), the element keeps the one `enhance` wrote |
| `reasons` | `string[]` | Why the suggestion reads better; like `suggestion`, left out when undefined |
| `enhance` | `EnhancerFn` | Writes the suggestion from the draft; Stop or a new draft aborts `signal`. Reject to show the error |
| `onEnhance` | `(value: string) => boolean \| void` | Enhance was asked for; return false to write `suggestion` yourself (set `pending` meanwhile) |
| `onUse` | `(text: string) => void` | The suggestion was taken with Use this – hand it to your composer |
| `onDismiss` | `(suggestion: string) => boolean \| void` | Keep mine dropped the suggestion; return false to keep it |

*Renamed or hidden on the wrapper: `enhance`, `stop`, `heading`, `value`, `suggestion`, `reasons`, `enhancer`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| ⌘E / Ctrl E (inside the card) | Enhance – or Stop while the enhancer is writing. Change it or turn it off with `hotkey` |
| Esc | Keep mine – drops the suggestion |
| Tab | Draft, Enhance, then the suggestion's Keep mine, Edit and Use this |

### Screen readers

- The draft is a labelled text area ("Your prompt"); the suggestion is a section named "Suggested · 3 changes".
- The struck-through and underlined view is hidden from screen readers; they hear the suggestion as plain text,
  followed by the list of reasons.
- A polite status line announces "Enhancing…", "Suggestion ready: 3 changes", "Using the suggestion" and "Back to
  your draft". While a rewrite is written the field is `aria-busy`.
- After Use this, Edit or Undo, focus returns to the draft; after Keep mine, to Enhance.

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
| light-dark() | 123 | 120 | 17.5 | 17.5 | itself, tokens.css | Every colour token is a light / dark pair; without it no colour token resolves. |
| color-mix() | 111 | 113 | 16.2 | 16.2 | tokens.css | Tints and washes mixed from the tokens. |
| Container size queries | 105 | 110 | 16 | 16 | itself | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | itself, internal/kit | Focus rings for keyboard users. |
| :is() and :where() | 88 | 78 | 14 | 14 | itself, internal/base, tokens.css | Every rule is keyed on :where() so the page can override it. |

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
| **This component alone** | 20.2 KB | 6.6 KB |
| Lit · the library every element is built on, the parts it uses | 19.5 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 1.8 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/word-diff` · Shared Trenchcoat code | 0.9 KB | – |
| `internal/text-diff` · Shared Trenchcoat code | 0.8 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/util` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **33.2 KB** | **10.8 KB** |
| With Lit – the first component on a page | 53.7 KB | 17.4 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.7 ms** | the gallery demo's data, 62 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | one item of reasons replaced |
| First on the page | 12 ms | default properties; includes adding its CSS to the document |
| 100 items | 5.5 ms | reasons: first render, 450 nodes; update 0.6 ms |
| 1,000 items | 26 ms | reasons: first render, 4,050 nodes; update 2.5 ms |

1,000 items of reasons: 26 ms, 4,050 nodes. It renders every item – past a few thousand, page through them or use a windowed list.

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- No timers.
- 1 infinite CSS animation.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Listens on the page: `window keydown` (internal/controllers – HotkeyController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Keep reasons short and concrete: what was added or narrowed ("Named the audience – the review panel"), not
  "Improved clarity".
- Return the whole rewritten prompt, not only the added parts – the element shows the difference.
- If the draft is already good, return it unchanged: the card says "No changes – your prompt already reads well."

## Do and don't

### Do

- Pass an `enhancer` that honours its `AbortSignal`, so Stop and a new draft really cancel the call.
- Hand the text from `tc-use` (or `onUse`) to your composer.

### Don't

- Replace the draft without the person choosing Use this or Edit.
- Run Enhance on every keystroke – it's a step people choose.

## Related

- [Chat Composer](chat-composer.md) – Prompt composer with model picker, voice input, app connections and approval request; an optional toolbar row switches the model, opens model settings and the prompt library, connects or disconnects the page context, and adds a disclaimer line – folding to fit a side pane
- [Inline Diff](inline-diff.md) – AI edits to prose shown inline – struck and added words you accept or reject one by one, with keys, a popover and undo
- [Prompt Library](prompt-library.md) – Saved prompt templates with variables – type straight into the sentence, watch the finished prompt assemble below, and use it once every variable is filled
- [Prompt Starters](prompt-starters.md) – Where to begin, and what to ask next – suggestions for an empty chat and follow-ups after an answer, from the conversation's context
- [Writing Assistant](writing-assistant.md) – AI chat card with a soft gradient glow, suggestions, streaming replies and live voice dictation
