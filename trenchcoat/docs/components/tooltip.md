<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Tooltip

**Inputs & controls**

Keyboard, pointer and touch help text

- **Element:** `<tc-tooltip>`
- **Size:** 8.0 KB gzip · 28.3 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/tooltip";` |
| React / Next.js | `import "@adamstavely/trenchcoat/tooltip";` · no wrapper: use the tag |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/tooltip";` · tags starting with tc- are custom elements |
| Angular | `import { Tooltip } from "@adamstavely/trenchcoat/angular/tooltip";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/tooltip";` |

## Example

The live example is in the gallery at `#/tooltip`, at 320 px, 480 px or full width.

## Overview

Keyboard, pointer and touch help text.

**Timing.** Hover waits `openDelay` (500 ms) before the text opens, so a pointer passing over doesn't flash it; focus and a tap open it at once. It closes as soon as the pointer leaves, or after `closeDelay` when set. Escape closes it at once.

**Groups.** Tooltips with the same `group` (all ungrouped ones form one group) share a warm-up: while one is open, or for `skipDelay` (300 ms) after it closes, the next opens with no delay and replaces it – moving along a row of help marks reads as one tooltip following the pointer. Only one tooltip in a group shows at a time.

### When to use

Use this component to keyboard, pointer and touch help text in an AI product's settings or setup workflow.

### When not to use

Use existing read-only run and output components when users only need to inspect results. Application callbacks are required for external operations.

## Usage

### HTML

```html
<tc-tooltip label="About sampling" text="Temperature changes sampling variability." group="model-help"></tc-tooltip>
<tc-tooltip label="About top-p" text="Top-p limits sampling to the likeliest tokens." group="model-help"></tc-tooltip>
<tc-tooltip label="About tokens" text="The most tokens a reply may use." open-delay="300" close-delay="100"></tc-tooltip>

<script type="module">
  import "@adamstavely/trenchcoat/tooltip";
  import "@adamstavely/trenchcoat/tokens.css";
</script>
```

### React / Next.js

```tsx
import { Tooltip } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";
export function Example() {
  return (
    <>
      <Tooltip label="About sampling" text="Temperature changes sampling variability." group="model-help" />
      <Tooltip label="About top-p" text="Top-p limits sampling to the likeliest tokens." group="model-help" openDelay={400} skipDelay={300} />
    </>
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/tooltip";
import "@adamstavely/trenchcoat/tokens.css";

</script>

<template>
  <tc-tooltip></tc-tooltip>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component } from "@angular/core";
import { Tooltip } from "@adamstavely/trenchcoat/angular/tooltip";

@Component({
  selector: "app-tooltip-example",
  imports: [Tooltip],
  template: `<tc-tooltip></tc-tooltip>`,
})
export class TooltipExample {
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/tooltip";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";

  let el: TcTooltip;
</script>

<tc-tooltip bind:this={el}></tc-tooltip>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `"More information"` | Accessible name of the help trigger. |
| `text` | `text` | `string` | `""` | Plain-text help content. |
| `openDelay` | `open-delay` | `number` | `500` | Milliseconds the pointer rests on the trigger before the text opens; focus and taps open it at once |
| `closeDelay` | `close-delay` | `number` | `0` | Milliseconds the text stays after the pointer leaves; 0 closes it at once |
| `skipDelay` | `skip-delay` | `number` | `300` | Milliseconds after a tooltip in the group closes during which the next opens with no delay |
| `group` | `group` | `string` | `""` | Tooltips with the same group share a warm-up and show one at a time; unset, every ungrouped tooltip is one group |
| `isOpen` | – | `boolean` | – | Whether the text is showing |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |

## Frameworks

*The site shows these one framework at a time, behind tabs; here they're all written out. [Set-up for each framework](../foundations/frameworks.md)*

### Set-up

- **HTML:** Import the module once – it registers the tag – and load `@adamstavely/trenchcoat/tokens.css`. Nothing else to set up.
- **React / Next.js:** The wrappers in `@adamstavely/trenchcoat/react` take React props and callbacks. In Next.js (App Router) they render on the client only: use them from a `"use client"` file.
- **Vue / Nuxt:** Tell the template compiler that `tc-` tags are custom elements: `compilerOptions.isCustomElement` in the Vue plugin, or `vue.compilerOptions` in `nuxt.config.ts`.
- **Angular:** Import the element's directive from its own entry point, `@adamstavely/trenchcoat/angular/<name>` (it loads that element only, so a lazy route keeps it), into the component's `imports` – no `CUSTOM_ELEMENTS_SCHEMA`. The directive registers the tag, and strict templates check every binding and event.
- **Svelte:** Import the module in the component's script. Svelte sets a property when the element has one, so lists and objects pass as they are.

### Data properties

*Everything it takes is a string, number or boolean, so attributes work too.*

*Also attributes: `label`, `text`, `open-delay`, `close-delay`, `skip-delay`, `group` – see the API table.*

### Events

*No `tc-` events of its own: listen for the native ones (`click`, `focus`…) as usual.*

### Controlled

Nothing to control: it keeps no value the user changes.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-tooltip")` returns a `TcTooltip` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";`
- **React / Next.js:** The element class: `import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcTooltip["label"]` with `import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";`
- **Angular:** The directive types the template: `[label]` takes `TcTooltip["label"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcTooltip } from "@adamstavely/trenchcoat/tooltip";`

## Accessibility

### Keyboard

| Key | Does |
|---|---|
| Tab | Focuses the help trigger, which opens the text at once (no delay) |
| Escape | Closes the text at once |
| Enter / Space | Opens the text |

The trigger can also be activated by touch, which opens it at once.

### Screen readers

Visible labels name native controls. Form panels group their controls under a heading and announce action results through a status region. Standard and Clean use the same semantics.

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
| color-mix() | 111 | 113 | 16.2 | 16.2 | internal/settings, tokens.css | Tints and washes mixed from the tokens. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/settings | Focus rings for keyboard users. |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/settings, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 5.4 KB | 2.5 KB |
| Lit · the library every element is built on, the parts it uses | 18.7 KB | – |
| `internal/settings` · Shared Trenchcoat code | 14.5 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 3.6 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **28.3 KB** | **8.0 KB** |
| With Lit – the first component on a page | 48.0 KB | 14.3 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **0.2 ms** | the gallery demo's data, 3 DOM nodes – to layout, median of 7 |
| Typical update | **0.1 ms** | re-render with the same data |
| First on the page | 8.8 ms | default properties; includes adding its CSS to the document |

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

Keep tooltip text to a sentence or two – it closes when the pointer leaves. Group the help marks of one toolbar or form so moving between them is quick. Give the control a visible label and a short description where the meaning needs explanation. Use name for form submission. A secret field masks display, but its value remains available to the host application.

## Do and don't

### Do

Use one `group` per toolbar or form. Keep values application-owned with value/onChange, or use defaultValue for local editing. Use disabled while settings cannot be changed. For long operations, honor the provided AbortSignal and reject failed operations so the component offers a retry.

### Don't

Don't set `openDelay` to 0 for hover – tooltips then flash as the pointer crosses the page. Don't treat client-side validation or policy previews as backend enforcement. Don't store credentials in exported configuration; reference application-managed credentials instead.

## Related

- [Model Picker](model-picker.md) – The model menu of an AI chat – point at a model and its speed, quality and cost bars fill, switch on extended thinking and its effort unfolds, while the tray rolls the first-token time and price
