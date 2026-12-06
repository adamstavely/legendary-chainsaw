<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Stack Trace

**Workspace & sessions** · New

an error and its stack (V8, Firefox/Safari, Python, Java): the project's own frames with file:line buttons, library frames folded, source lines with the failing one marked, and the "Caused by" chain

- **Element:** `<tc-stack-trace>`
- **Size:** 10.7 KB gzip · 32.0 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/stack-trace";` |
| React / Next.js | `import { StackTrace } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/stack-trace";` · tags starting with tc- are custom elements |
| Angular | `import { StackTrace } from "@adamstavely/trenchcoat/angular/stack-trace";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/stack-trace";` |

## Example

The live example is in the gallery at `#/stack-trace`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

An error and its stack, made readable. The error's type is the heading and its message sits under it in the danger
colour; then the calls, most recent first. Calls into dependencies and the runtime – `node_modules`, `node:`,
`site-packages`, `java.*`, native code, or anything outside `project-root` – fold into rows like "4 library frames"
that open in place. The project's own frames stand out: the function in bold and its `file:line` as a button that asks
the page to open it. A frame with source lines shows them, its own line marked. The error that caused it follows as
"Caused by …", nested, as deep as the chain goes.

Pass `stack` as the runtime printed it – V8 (Chrome, Node, including `[cause]:`), Firefox and Safari, Python (with
chained exceptions and the source line under each frame) or Java ("Caused by:", "... 12 more") – or pass `error`,
`frames` and `cause` as data. Copy copies the trace as text.

### When to use

- A failed job, request or agent step, where someone needs to find the line to fix.
- An error report in a log or incident view.
- A tool result when an agent's code threw.

### When not to use

- A test run's failures with expected and received – use [Test Run Result](test-run-result.md).
- A web page's console messages – use [Console Panel](console-panel.md).
- Raw command output – use [Sandbox Log](sandbox-log.md) or [Terminal](terminal.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Heading** `.tc-head__title` – the error's type; Copy `.ui-strc__copy` beside it
2. **Message** `.ui-strc__message` – what went wrong
3. **Frames** `.ui-strc__frames` – the calls, most recent first
4. **Frame** `.ui-strc__frame` – its function `.ui-strc__fn` and place `.ui-strc__loc`, a button
5. **Source** `.ui-strc__src` – lines around the frame, the failing one marked
6. **Library run** `.ui-strc__fold` – "4 library frames", opening to `.ui-strc__frames--lib`
7. **Caused by** `.ui-strc__cause` – the error that caused this one, with its own frames

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first
row. Narrower than 480 px, each frame's place goes under its function.

## Usage

### HTML

```html
<tc-stack-trace id="trace" project-root="/srv/pipeline"></tc-stack-trace>

<script type="module">
  import "@adamstavely/trenchcoat/stack-trace";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#trace");
  el.stack = `TypeError: Cannot read properties of undefined (reading 'trim')
    at parseRow (/srv/pipeline/src/import/rows.ts:42:18)
    at Parser.__onRecord (/srv/pipeline/node_modules/csv-parse/dist/index.js:412:21)
    at importCsv (/srv/pipeline/src/import/csv.ts:88:11)`;
  el.addEventListener("tc-open", (e) => console.log("Open", e.detail.file, e.detail.line));
</script>
```

### React / Next.js

```tsx
import { StackTrace } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function JobError({ stack, openFile }: { stack: string; openFile: (file: string, line?: number) => void }) {
  return <StackTrace stack={stack} projectRoot="/srv/pipeline" onOpenFrame={(frame) => openFile(frame.file, frame.line)} />;
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/stack-trace";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";

defineProps<{ error: TcStackTrace["error"]; frames: TcStackTrace["frames"] }>();
const onOpen = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-stack-trace :error="error" :frames="frames" @tc-open="onOpen"></tc-stack-trace>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { StackTrace } from "@adamstavely/trenchcoat/angular/stack-trace";
import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";

@Component({
  selector: "app-stack-trace-example",
  imports: [StackTrace],
  template: `<tc-stack-trace [error]="error()" [frames]="frames()" (tc-open)="onOpen($event)"></tc-stack-trace>`,
})
export class StackTraceExample {
  readonly error = input.required<TcStackTrace["error"]>();
  readonly frames = input.required<TcStackTrace["frames"]>();
  onOpen(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/stack-trace";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";

  let { error, frames }: { error: TcStackTrace["error"]; frames: TcStackTrace["frames"] } = $props();
  let el: TcStackTrace;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-open", on);
    return () => el.removeEventListener("tc-open", on);
  });
</script>

<tc-stack-trace bind:this={el} {error} {frames}></tc-stack-trace>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `stack` | `stack` | `string` | `""` | The stack as printed (V8, Firefox / Safari, Python or Java); parsed for the error, frames and causes |
| `error` | – | `StackError \| undefined` | `undefined` | The error's type and message – overrides what `stack` says (a Firefox stack has no message line) |
| `frames` | – | `StackFrame[] \| undefined` | `undefined` | The frames as data, most recent first – used instead of `stack` |
| `cause` | – | `StackTraceCause \| undefined` | `undefined` | The error that caused this one, as data – used instead of the causes `stack` lists |
| `projectRoot` | `project-root` | `string` | `""` | The project's folder: frames outside it are library frames, and it's left off the paths shown |
| `showLibrary` | `show-library` | `boolean` | `false` | Shows every frame, with nothing folded |
| `labels` | – | `Partial<StackTraceLabels>` | `{}` | Words the element says itself, merged over defaultStackTraceLabels |
| `trace` | – | `StackTraceData` | – | The trace as shown: `stack` parsed, with `error`, `frames` and `cause` laid over it |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-open` | – | Yes | A frame's file:line was pressed ({ file, line, column, fn }: StackTraceOpen); cancelable |
| `tc-copy` | – | Yes | Copy was pressed ({ text }: StackTraceCopy); cancelable – prevented, nothing is copied |

#### Design tokens it reads (57)

`--tc-accent-text`, `--tc-action-secondary-bg`, `--tc-action-secondary-fg`, `--tc-action-secondary-shadow`, `--tc-action-secondary-shadow-hover`, `--tc-caption-color`, `--tc-caption-font-size`, `--tc-caption-font-weight`, `--tc-caption-line-height`, `--tc-caption-tracking`, `--tc-caption-transform`, `--tc-card-radius`, `--tc-card-shadow`, `--tc-control-font-size`, `--tc-control-font-weight`, `--tc-control-h-sm`, `--tc-control-radius-sm`, `--tc-divider`, `--tc-duration-fast`, `--tc-ease-move`, `--tc-fill-hover`, `--tc-focus-outline`, `--tc-focus-ring-width`, `--tc-font-mono`, `--tc-font-sans`, `--tc-font-size-md`, `--tc-font-size-sm`, `--tc-font-weight-regular`, `--tc-font-weight-semibold`, `--tc-font-weight-strong`, `--tc-hairline`, `--tc-icon-muted`, `--tc-line-height-normal`, `--tc-line-height-snug`, `--tc-radius-md`, `--tc-radius-sm`, `--tc-space-0-5`, `--tc-space-1`, `--tc-space-1-5`, `--tc-space-2`, `--tc-space-2-5`, `--tc-space-3`, `--tc-space-4`, `--tc-space-5`, `--tc-status-danger-bg`, `--tc-status-danger-fg`, `--tc-status-success-fg`, `--tc-surface-on-tray`, `--tc-surface-raised`, `--tc-surface-sunken`, `--tc-surface-tray`, `--tc-text-muted`, `--tc-text-primary`, `--tc-text-secondary`, `--tc-text-strong`, `--tc-tray-inset`, `--tc-tray-radius`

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
| `error` | `el.error = …;` | `<… error={…} />` | `<tc-stack-trace :error="…">` | `<tc-stack-trace [error]="…">` | `<tc-stack-trace {error}>` |
| `frames` | `el.frames = …;` | `<… frames={…} />` | `<tc-stack-trace :frames="…">` | `<tc-stack-trace [frames]="…">` | `<tc-stack-trace {frames}>` |
| `cause` | `el.cause = …;` | `<… cause={…} />` | `<tc-stack-trace :cause="…">` | `<tc-stack-trace [cause]="…">` | `<tc-stack-trace {cause}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-stack-trace :labels="…">` | `<tc-stack-trace [labels]="…">` | `<tc-stack-trace {labels}>` |

*Also attributes: `stack`, `project-root`, `show-library`, `hide-icon` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-open` | Yes | `el.addEventListener("tc-open", (e) => …)` | `onOpenFrame={…}` | `@tc-open="…"` | `(tc-open)="…($event)"` | `el.addEventListener("tc-open", …)` |
| `tc-copy` | Yes | `el.addEventListener("tc-copy", (e) => …)` | `onCopyTrace={…}` | `@tc-copy="…"` | `(tc-copy)="…($event)"` | `el.addEventListener("tc-copy", …)` |

### Controlled

`tc-open`, `tc-copy` are cancelable: call `preventDefault()` to stop what the element would do next.

### Slots and children

No slots: everything it shows comes from its properties.

### Server rendering

- **HTML:** Server-rendered HTML can contain the tag; it upgrades when the module loads in the browser. Set properties from script after that – there's no server rendering of the element's own content in this version.
- **React / Next.js:** No server rendering in this version. In Next.js, load the component with `dynamic(() => import("./…"), { ssr: false })` from a `"use client"` file, with a placeholder the size of the component so the page doesn't shift (`examples/next`).
- **Vue / Nuxt:** In Nuxt, import the module from a client-only plugin (`plugins/trenchcoat.client.ts`) and wrap the tag in `<ClientOnly>` (`examples/nuxt`).
- **Angular:** Angular SSR imports the directive as it is – every module loads in Node without a DOM. The server sends the tag and its attributes, and the element renders when it upgrades on the client; if hydration reports a mismatch inside it, add `ngSkipHydration` to the component that holds it. To keep its code out of the server bundle, put it in a `@defer` block. (`examples/angular` renders on the client.)
- **Svelte:** In SvelteKit, import the module in `onMount` or behind `browser` from `$app/environment`; the server sends the bare tag. (`examples/svelte` is client-only.)

### TypeScript

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-stack-trace")` returns a `TcStackTrace` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";`
- **React / Next.js:** Props: `import type { StackTraceProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof StackTrace>`. The element class, for refs: `import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcStackTrace["error"]` with `import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";`
- **Angular:** The directive types the template: `[error]` takes `TcStackTrace["error"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcStackTrace } from "@adamstavely/trenchcoat/stack-trace";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `onOpenFrame` | `(frame: StackTraceOpen) => void` | A frame's file:line was pressed: open it in the app's editor or source viewer |
| `onCopyTrace` | `(text: string) => void \| boolean` | Copy was pressed. Return false to copy it yourself (nothing is written to the clipboard) |

*Renamed or hidden on the wrapper: `children`*

## Accessibility

### Keyboard

The frames' buttons and the library rows are one tab stop.

| Key | What it does |
|---|---|
| ↑ / ↓ | Move between frames and library rows, through the causes too |
| Home / End | The first or last one |
| → | Opens a library row |
| ← | Closes a library row; from a library frame, goes back to its row |
| Enter / Space | Opens the frame's file, or opens and closes a library row |

### Screen readers

The frames are an ordered list named "Stack, most recent call first", described by the keys. Each frame reads its
function and then its place as a button. A library row is a button with `aria-expanded` and `aria-controls`. In a
source snippet the failing line is read with "Failed here:" in front. Each cause is a section named "Caused by" and
its type. "Copied" is announced through `role="status"`.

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
| Async Clipboard (writeText) | 66 (Edge 79) | 63 | 13.1 | 13.4 | itself | Copy buttons. |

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
| **This component alone** | 18.3 KB | 6.3 KB |
| Lit · the library every element is built on, the parts it uses | 18.7 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/stack-parse` · Shared Trenchcoat code | 4.3 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **32.0 KB** | **10.8 KB** |
| With Lit – the first component on a page | 51.8 KB | 17.1 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.3 ms** | the gallery demo's data, 74 DOM nodes – to layout, median of 7 |
| Typical update | **0.3 ms** | re-render with the same data |
| First on the page | 8.3 ms | default properties; includes adding its CSS to the document |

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

- Pass the stack as printed; don't trim it – the element folds what's not yours.
- Set `project-root` to the folder your code runs from, so paths read short and outside frames fold.
- For Firefox and Safari stacks, which carry no message, pass `error` too.

## Do and don't

### Do

- Open the file in the app's editor or source viewer on `tc-open`.
- Pass `source` lines for the frames you can read, so people see the line without leaving.

### Don't

- Don't show library frames open by default unless people are debugging a dependency – use `show-library` then.
- Don't put the stack inside a message string; the element can't parse it there.

## Related

- [Test Run Result](test-run-result.md) – A test run that shows only what failed – counts in words over a bar, each failure opening to its message, expected against received, the stack trimmed to the project's own frames and a link to the file and line, passed tests folded into one line, and Re-run failed
- [Console Panel](console-panel.md) – A web page's browser console: level chips with counts, a text filter, repeat badges, sources, and stacks that fold open.
- [Sandbox Log](sandbox-log.md) – Command output from the agent's sandbox – a block per step with the command, exit code and time, streaming text in colour, copy and search, fast with long logs
- [Terminal](terminal.md) – A command line for a panel – output in colour above a prompt with history, Ctrl+C and Ctrl+L; the page runs the commands
