<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Components](README.md)

# Assistant Setup

**AI & chat** · New

first-run setup for an assistant: a goal, a role, then a review of the persona, templates and tools it sets up, each of which can be switched off before Start

- **Element:** `<tc-assistant-setup>`
- **Size:** 10.9 KB gzip · 36.5 KB min, on a page that has Lit · [Performance](#performance)
- **Works in:** Chrome / Edge 123+, Firefox 120+, Safari 17.5+ · [Browser support](#browser-support)

|  | Install and import |
| --- | --- |
| Install | `npm install @adamstavely/trenchcoat` [from GitHub Packages](../foundations/getting-started.md), then `import "@adamstavely/trenchcoat/tokens.css"` once |
| HTML | `import "@adamstavely/trenchcoat/assistant-setup";` |
| React / Next.js | `import { AssistantSetup } from "@adamstavely/trenchcoat/react";` · in a client component in Next.js |
| Vue / Nuxt | `import "@adamstavely/trenchcoat/assistant-setup";` · tags starting with tc- are custom elements |
| Angular | `import { AssistantSetup } from "@adamstavely/trenchcoat/angular/assistant-setup";` · standalone directives, no schema |
| Svelte | `import "@adamstavely/trenchcoat/assistant-setup";` |

## Example

The live example is in the gallery at `#/assistant-setup`, at 320 px, 480 px or full width, with “Show anatomy” to number its parts.

## Overview

The first thing people see in a new assistant, before they write anything. Three short steps: what they want help
with (a card per goal, plus "Something else" with a line of their own), who they are (a card per role), and a review
of what those answers set up – a persona, starter templates and tools to turn on. Every template and tool can be
switched off, and the persona swapped, before Start. "Skip for now" leaves it all for later.

The review's contents are the page's. Give `recommend(answers, { signal })` and the element runs it whenever the
review opens with new answers, showing a skeleton while it works and Try again if it fails. Or set `recommendation`
yourself – from the answers you hold, or in reply to `tc-recommend` (prevent that event to make the review wait for
it). With no roles the role step is left out.

### When to use

- First run of an assistant, a workspace or an agent, where a few answers pick sensible defaults.
- Re-running setup from settings, starting at the review with the answers people gave before (`step` and `answers`).

### When not to use

- A general multi-step form with fields and validation – use [Stepper Form](stepper-form.md).
- Suggesting what to ask once the chat is open – use [Prompt Starters](prompt-starters.md).
- Changing model settings or tool permissions later – use [Model Settings](model-settings.md) and
  [Tool Permissions](tool-permissions.md).

## Anatomy

*Turn on “Show anatomy” on the example to see each part numbered on the live component.*

1. **Progress** `.ui-asu__steps` – the steps by name; the current one is marked, finished ones get a check
2. **Question** `.ui-asu__q` – the step's question; focus lands here when a step opens
3. **Choices** `.ui-asu__choices` – the goal, role or persona cards, a radio group
4. **Own words** `.ui-asu__other` – the field "Something else" opens
5. **Review** `.ui-asu__review` – the persona, then the templates and tools as switches
6. **Message** `.ui-asu__msg` – what's missing, or why Start didn't work
7. **Footer** `.ui-asu__foot` – Skip for now, the step count, Back and Continue or Start
8. **Done** `.ui-asu__done` – after Start: "Your assistant is ready" and what was set up

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
The picked card takes the selected fill and a ring, with a check in its mark – never the colour alone. Narrow, the
cards stack, the step names but the current one fold away and Continue fills the row.

## Usage

### HTML

```html
<tc-assistant-setup description="A few questions before your first message"></tc-assistant-setup>
<script type="module">
  const setup = document.querySelector("tc-assistant-setup");
  setup.goals = [
    { id: "survey", label: "Clean survey data", description: "Spot gaps, duplicates and outliers" },
    { id: "grants", label: "Draft grant proposals" },
  ];
  setup.roles = [
    { id: "steward", label: "Data steward" },
    { id: "pi", label: "Principal investigator" },
  ];
  setup.recommend = async (answers) => ({
    personas: [{ id: "analyst", label: "Methodical analyst" }],
    templates: [{ id: "codebook", label: "Check against the codebook" }],
    tools: [{ id: "sheets", label: "Spreadsheet reader" }],
  });
  setup.addEventListener("tc-complete", (e) => console.log("Set up", e.detail));
</script>
```

### React / Next.js

```tsx
import { AssistantSetup, type SetupAnswers, type SetupRecommendation } from "@adamstavely/trenchcoat/react";

const goals = [
  { id: "survey", label: "Clean survey data" },
  { id: "grants", label: "Draft grant proposals" },
];
const roles = [{ id: "steward", label: "Data steward" }];

export function FirstRun({ save }: { save: (result: unknown) => Promise<void> }) {
  return (
    <AssistantSetup
      goals={goals}
      roles={roles}
      recommend={async (answers: SetupAnswers): Promise<SetupRecommendation> => ({
        templates: [{ id: "codebook", label: answers.goal === "survey" ? "Check against the codebook" : "Specific aims page" }],
        tools: [{ id: "sheets", label: "Spreadsheet reader" }],
      })}
      onComplete={(result) => save(result)}
      onSkip={() => console.log("Skipped")}
    />
  );
}
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import "@adamstavely/trenchcoat/assistant-setup";
import "@adamstavely/trenchcoat/tokens.css";
import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

defineProps<{ goals: TcAssistantSetup["goals"]; roles: TcAssistantSetup["roles"] }>();
const onStepChange = (e: CustomEvent) => console.log(e.detail);
</script>

<template>
  <tc-assistant-setup :goals="goals" :roles="roles" @tc-step-change="onStepChange"></tc-assistant-setup>
</template>
```

*Generated from the element's API and compiled in `examples/vue` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Angular

```ts
import { Component, input } from "@angular/core";
import { AssistantSetup } from "@adamstavely/trenchcoat/angular/assistant-setup";
import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

@Component({
  selector: "app-assistant-setup-example",
  imports: [AssistantSetup],
  template: `<tc-assistant-setup [goals]="goals()" [roles]="roles()" (tc-step-change)="onStepChange($event)"></tc-assistant-setup>`,
})
export class AssistantSetupExample {
  readonly goals = input.required<TcAssistantSetup["goals"]>();
  readonly roles = input.required<TcAssistantSetup["roles"]>();
  onStepChange(e: CustomEvent) {
    console.log(e.detail);
  }
}
```

*Generated from the element's API and compiled in `examples/angular` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/assistant-setup";
  import "@adamstavely/trenchcoat/tokens.css";
  import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

  let { goals, roles }: { goals: TcAssistantSetup["goals"]; roles: TcAssistantSetup["roles"] } = $props();
  let el: TcAssistantSetup;
  // Event names with dashes are listened to on the element
  $effect(() => {
    const on = (e: Event) => console.log((e as CustomEvent).detail);
    el.addEventListener("tc-step-change", on);
    return () => el.removeEventListener("tc-step-change", on);
  });
</script>

<tc-assistant-setup bind:this={el} {goals} {roles}></tc-assistant-setup>
```

*Generated from the element's API and compiled in `examples/svelte` by `npm run check:snippets`. The Frameworks section below covers events, control, slots, server rendering and types.*

## API

#### Properties and attributes

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `heading` | `heading` | `` | – | The heading |
| `description` | `description` | `string` | `""` | A quiet line under the heading |
| `goals` | – | `SetupChoice[]` | `[]` | The goals to pick from; "Something else" is added after them |
| `roles` | – | `SetupChoice[]` | `[]` | The roles to pick from; none leaves the role step out |
| `step` | `step` | `number` | `0` | The open step, from 0 |
| `answers` | – | `SetupAnswers` | `{}` | The answers so far |
| `recommendation` | – | `SetupRecommendation \| null` | `null` | What the answers set up – the page's recommendation, used when `recommend` isn't set |
| `recommend` | – | `SetupRecommender \| undefined` | `undefined` | Returns the recommendation for the answers; the review shows a spinner while it runs and Try again if it fails |
| `onComplete` | – | `SetupCompleter \| undefined` | `undefined` | Runs on Start with the result; a promise shows "Setting up…" until it settles, a rejection an error Start can retry |
| `noSkip` | `no-skip` | `boolean` | `false` | Hides "Skip for now" |
| `labels` | – | `Partial<AssistantSetupLabels>` | `{}` | Any of the words, merged over the defaults |
| `look` | `look` | `Look \| undefined` | `undefined` | Visual style: "standard" or "clean"; unset follows the nearest &lt;tc-look-provider> or Trenchcoat element around it, else "clean" |
| `hideIcon` | `hide-icon` | `boolean` | `false` | Hides the component's icon – the boxed icon in its card header. Elements without a header icon ignore it |

#### Events

| Event | Detail | Cancelable | Description |
| --- | --- | --- | --- |
| `tc-step-change` | – | Yes | Another step opens ({ step }: SetupStepChange); cancelable – prevented, `step` stays |
| `tc-answers-change` | – | Yes | A goal, its own words or a role was picked ({ answers }: SetupAnswersChange); cancelable – prevented, `answers` stay |
| `tc-recommend` | – | Yes | The review opened with new answers ({ answers }: SetupRecommend); cancelable – prevented, the review waits for `recommendation` |
| `tc-complete` | – | Yes | Start was pressed (detail: SetupResult); cancelable – prevented, `onComplete` doesn't run and the setup stays open |
| `tc-skip` | – | No | "Skip for now" was pressed (detail: null) |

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
| `goals` | `el.goals = …;` | `<… goals={…} />` | `<tc-assistant-setup :goals="…">` | `<tc-assistant-setup [goals]="…">` | `<tc-assistant-setup {goals}>` |
| `roles` | `el.roles = …;` | `<… roles={…} />` | `<tc-assistant-setup :roles="…">` | `<tc-assistant-setup [roles]="…">` | `<tc-assistant-setup {roles}>` |
| `answers` | `el.answers = …;` | `<… answers={…} />` | `<tc-assistant-setup :answers="…">` | `<tc-assistant-setup [answers]="…">` | `<tc-assistant-setup {answers}>` |
| `recommendation` | `el.recommendation = …;` | `<… recommendation={…} />` | `<tc-assistant-setup :recommendation="…">` | `<tc-assistant-setup [recommendation]="…">` | `<tc-assistant-setup {recommendation}>` |
| `recommend` | `el.recommend = …;` | `<… recommend={…} />` | `<tc-assistant-setup :recommend="…">` | `<tc-assistant-setup [recommend]="…">` | `<tc-assistant-setup {recommend}>` |
| `onComplete` | `el.onComplete = …;` | `<… onComplete={…} />` | `<tc-assistant-setup :onComplete="…">` | `<tc-assistant-setup [onComplete]="…">` | `<tc-assistant-setup {onComplete}>` |
| `labels` | `el.labels = …;` | `<… labels={…} />` | `<tc-assistant-setup :labels="…">` | `<tc-assistant-setup [labels]="…">` | `<tc-assistant-setup {labels}>` |

*Also attributes: `heading`, `description`, `step`, `no-skip`, `hide-icon` – see the API table.*

### Events

| Event | Cancelable | HTML | React / Next.js | Vue / Nuxt | Angular | Svelte |
| --- | --- | --- | --- | --- | --- | --- |
| `tc-step-change` | Yes | `el.addEventListener("tc-step-change", (e) => …)` | `ref.current.addEventListener("tc-step-change", …)` | `@tc-step-change="…"` | `(tc-step-change)="…($event)"` | `el.addEventListener("tc-step-change", …)` |
| `tc-answers-change` | Yes | `el.addEventListener("tc-answers-change", (e) => …)` | `ref.current.addEventListener("tc-answers-change", …)` | `@tc-answers-change="…"` | `(tc-answers-change)="…($event)"` | `el.addEventListener("tc-answers-change", …)` |
| `tc-recommend` | Yes | `el.addEventListener("tc-recommend", (e) => …)` | `onRecommendRequest={…}` | `@tc-recommend="…"` | `(tc-recommend)="…($event)"` | `el.addEventListener("tc-recommend", …)` |
| `tc-complete` | Yes | `el.addEventListener("tc-complete", (e) => …)` | `onTcComplete={…}` | `@tc-complete="…"` | `(tc-complete)="…($event)"` | `el.addEventListener("tc-complete", …)` |
| `tc-skip` | No | `el.addEventListener("tc-skip", (e) => …)` | `onSkip={…}` | `@tc-skip="…"` | `(tc-skip)="…($event)"` | `el.addEventListener("tc-skip", …)` |

*React: events without a prop are listened to on the element through a ref.*

### Controlled

The element changes `step` and `answers` itself unless a listener calls `preventDefault()` on `tc-step-change` or `tc-answers-change` – then the app decides and sets it. In React, the wrapper does that for you when you pass the value.

#### HTML

```html
<tc-assistant-setup id="assistant-setup"></tc-assistant-setup>

<script type="module">
  import "@adamstavely/trenchcoat/assistant-setup";

  const el = document.querySelector("#assistant-setup");
  el.addEventListener("tc-step-change", (e) => {
    e.preventDefault(); // the element keeps its step…
    if (allowed(e.detail.step)) el.step = e.detail.step; // …until the app sets it
  });
  const allowed = (next) => true; // your rule
</script>
```

#### React / Next.js

*The wrapper doesn't take this value with a callback of its own – see the props below, or use the element through a ref.*

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { shallowRef } from "vue";
import "@adamstavely/trenchcoat/assistant-setup";
import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

const props = defineProps<{ initial: TcAssistantSetup["step"] }>();
const step = shallowRef(props.initial);
// Controlled: the element proposes, the app decides
const onStepChange = (e: CustomEvent<{ step: TcAssistantSetup["step"] }>) => {
  e.preventDefault();
  step.value = e.detail.step;
};
</script>

<template>
  <tc-assistant-setup :step="step" @tc-step-change="onStepChange"></tc-assistant-setup>
</template>
```

#### Angular

```ts
import { Component, input, linkedSignal } from "@angular/core";
import { AssistantSetup } from "@adamstavely/trenchcoat/angular/assistant-setup";
import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

@Component({
  selector: "app-controlled-assistant-setup",
  imports: [AssistantSetup],
  template: `<tc-assistant-setup [step]="step()" (tc-step-change)="onStepChange($event)"></tc-assistant-setup>`,
})
export class ControlledAssistantSetup {
  readonly initial = input.required<TcAssistantSetup["step"]>();
  readonly step = linkedSignal(() => this.initial());
  // Controlled: the element proposes, the app decides
  onStepChange(e: CustomEvent<{ step: TcAssistantSetup["step"] }>) {
    e.preventDefault();
    this.step.set(e.detail.step);
  }
}
```

#### Svelte

```svelte
<script lang="ts">
  import "@adamstavely/trenchcoat/assistant-setup";
  import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";

  let { initial }: { initial: TcAssistantSetup["step"] } = $props();
  // A derived the handler can overwrite: it follows initial, and holds the app's value between changes
  let step = $derived(initial);
  let el: TcAssistantSetup;
  // Controlled: the element proposes, the app decides
  $effect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      step = (e as CustomEvent<{ step: TcAssistantSetup["step"] }>).detail.step;
    };
    el.addEventListener("tc-step-change", on);
    return () => el.removeEventListener("tc-step-change", on);
  });
</script>

<tc-assistant-setup bind:this={el} {step}></tc-assistant-setup>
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

- **HTML:** With TypeScript or `// @ts-check`, `document.querySelector("tc-assistant-setup")` returns a `TcAssistantSetup` (the module adds the tag to `HTMLElementTagNameMap`). The class: `import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";`
- **React / Next.js:** Props: `import type { AssistantSetupProps } from "@adamstavely/trenchcoat/react";` – or `ComponentProps<typeof AssistantSetup>`. The element class, for refs: `import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";`
- **Vue / Nuxt:** Add `import type {} from "@adamstavely/trenchcoat/vue";` to a `.d.ts` file: `vue-tsc` then checks the tag's props and `@tc-…` events in templates. A property's type: `TcAssistantSetup["goals"]` with `import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";`
- **Angular:** The directive types the template: `[goals]` takes `TcAssistantSetup["goals"]`, and `$event` is the event's `CustomEvent<…>`, so a misspelt input or a wrong type fails the build. For the element itself, `#ref` with `exportAs` gives the directive and its `element`. `import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";`
- **Svelte:** Add `import type {} from "@adamstavely/trenchcoat/svelte";` to a `.d.ts` file: `svelte-check` then knows the tag's props. Type `bind:this` with `import type { TcAssistantSetup } from "@adamstavely/trenchcoat/assistant-setup";`

### React props

*The wrapper takes every element property above under the same name, plus these. Values with a `default…` twin are controlled when given and kept by the element otherwise.*

| Prop | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading |
| `step` | `number` | The open step – controlled when given |
| `defaultStep` | `number` | The step on mount when `step` isn't controlled |
| `onStepChange` | `(step: number) => void` | Another step opened |
| `answers` | `SetupAnswers` | The answers – controlled when given |
| `defaultAnswers` | `SetupAnswers` | The answers on mount when `answers` isn't controlled |
| `onAnswersChange` | `(answers: SetupAnswers) => void` | A goal, its words or a role was picked |
| `onRecommendRequest` | `(answers: SetupAnswers) => boolean \| void` | The review opened with new answers; return true to make it wait for the `recommendation` you'll pass (else use `recommend`) |
| `onSkip` | `() => void` | "Skip for now" was pressed |

*Renamed or hidden on the wrapper: `heading`, `step`, `answers`, `children`*

## Accessibility

### Keyboard

| Key | Does |
| --- | --- |
| ↑ / ↓ / ← / → in a group of cards | Moves to and picks the previous or next card |
| Home / End in a group of cards | Picks the first or last card |
| Enter on a card or in the "Something else" field | Continue |
| Space on a template or tool | Switches it on or off |
| Tab | Moves between the group, the field, the switches and the buttons |

### Screen readers

- The progress is an ordered list named "Setup progress"; the current step has `aria-current="step"`.
- Each group of cards is a `radiogroup` named by the step's question, its cards `radio`s with `aria-checked`. A
  message about what's missing describes the group.
- Templates and tools are checkboxes inside a `fieldset` with a legend.
- A polite status line says "Putting your setup together…", "Setting up…" and "Your assistant is ready"; when a step
  opens, focus moves to its question.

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
| Container size queries | 105 | 110 | 16 | 16 | internal/assistant-setup-css | Components adapt to the width they're given, not the window's. |
| :focus-visible | 86 | 85 | 15.4 | 15.4 | internal/kit, internal/assistant-setup-css | Focus rings for keyboard users. |
| inset | 87 | 66 | 14.1 | 14.1 | internal/assistant-setup-css | – |
| :is() and :where() | 88 | 78 | 14 | 14 | internal/base, internal/assistant-setup-css, tokens.css | Every rule is keyed on :where() so the page can override it. |

### Progressive

*Used where the browser has them; without them it still works, with the difference described.*

| Feature | Chrome / Edge | Firefox | Safari | iOS | Used in | Without it |
| --- | --- | --- | --- | --- | --- | --- |
| adoptedStyleSheets | 73 (Edge 79) | 101 | 16.4 | 16.4 | internal/styles | Each element type's CSS goes into one &lt;style> element in &lt;head> instead – it looks and works the same. |
| forced-colors media query | 89 (Edge 79) | 89 | 16 | 16 | internal/card-head, internal/kit, internal/assistant-setup-css, tokens.css | In a forced-colours mode the browser's own adjustments apply, without the components' fixes. |

## Performance

*Measured 2026-12-06 in headless Chromium 156.0.8078.4 on Apple M4 Pro by `npm run measure:perf`. [What the numbers mean](../foundations/performance.md)*

### Bundle

| Part | Minified | Gzip |
| --- | --- | --- |
| **This component alone** | 15.9 KB | 5.8 KB |
| Lit · the library every element is built on, the parts it uses | 19.5 KB | – |
| `internal/assistant-setup-css` · Shared Trenchcoat code | 11.0 KB | – |
| `internal/card-head` · Shared Trenchcoat code | 4.5 KB | – |
| `internal/base` · Shared Trenchcoat code | 2.1 KB | – |
| `internal/kit` · Shared Trenchcoat code | 1.3 KB | – |
| `internal/look` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/styles` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/icons` · Shared Trenchcoat code | 0.4 KB | – |
| `internal/controllers` · Shared Trenchcoat code | 0.1 KB | – |
| **Added to a page that already has Lit** | **36.5 KB** | **10.9 KB** |
| With Lit – the first component on a page | 57.1 KB | 17.7 KB |

*Shared code counts once per page: a second component that uses the same `internal/*` modules or renders the same elements adds only its own code. Shared rows show their share of the minified bundle; gzip only exists for whole files.*

### Rendering

| Measure | Time | Details |
| --- | --- | --- |
| First render | **1.1 ms** | the gallery demo's data, 88 DOM nodes – to layout, median of 7 |
| Typical update | **0.2 ms** | one item of goals replaced |
| First on the page | 13 ms | default properties; includes adding its CSS to the document |
| 100 items | 0.9 ms | goals: first render, 88 nodes; update 0.1 ms |
| 1,000 items | 0.8 ms | goals: first render, 88 nodes; update 0.1 ms |

What it renders doesn't grow with goals (tested to 1,000 items).

*Render budget (smoke test, the gallery demo over 5 simulated seconds): none recorded – the default of 300 applies. It counts re-renders, so it catches a component that renders on every frame.*

### Runtime

- At rest with the demo's data: **nothing** on screen, **nothing** scrolled away, **nothing** under reduced motion (measured).
- No animation-frame loop.
- No timers.
- 1 infinite CSS animation.
- Stops or pauses under reduced motion.
- Observers: `MutationObserver` (internal/base – TcElement), `MutationObserver` (internal/controllers – AriaForwardController).
- Doesn't read the clock.

*Found in its source and the shared code it uses (gen-docs); “measured” rows come from `measure:perf`.*

## Content

- Write goals as what people want done ("Clean survey data"), with a short line under each saying what that covers.
- Keep roles to four or five that change what gets set up; leave the step out when they wouldn't.
- Recommend two or three templates and tools, not everything you have. Start the less certain ones switched off
  (`on: false`).

## Do and don't

### Do

- Use the answers: the review should look different for different goals.
- Save the result in `onComplete` and reject the promise if it fails – the element says so and Start can be retried.

### Don't

- Ask for information you could find out later – three steps is the most this should take.
- Hide "Skip for now" unless the assistant can't work without the setup.

## Related

- [Stepper Form](stepper-form.md) – A multi-step flow for onboarding and setup – steps that fill and check off, sliding steps, a card that morphs to each step, inline validation and a success state
- [Prompt Starters](prompt-starters.md) – Where to begin, and what to ask next – suggestions for an empty chat and follow-ups after an answer, from the conversation's context
- [Model Settings](model-settings.md) – The parameters a model supports, explained, with presets, a value signature, incompatible-setting feedback and what differs from the defaults
- [Tool Permissions](tool-permissions.md) – Which agent may use which tools – allow, ask or deny per cell, presets for the common setups, and a summary of what you changed
- [Memory Panel](memory-panel.md) – What the assistant remembers about you, grouped and editable – a master switch, category filters, and on every memory edit in place, pause or forget with Undo on the tray
