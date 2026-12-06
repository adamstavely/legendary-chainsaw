<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

# Trenchcoat

A UI kit for AI-native products. Components, illustrations and motion are moving to Lit web components that any framework can use, packaged with one stylesheet, `tokens.css`. Blocks are single React files you can copy.

- [Components](components/README.md): 402
- [Blocks](blocks/README.md): 27
- [Illustrations](illustrations/README.md): 32
- [Motion](motion/README.md): 29

## What's inside

The libraries stack: **Motion** primitives add movement, **Components** are the interactive pieces, and **Blocks** combine components into sections. **Illustrations** sit alongside for empty states and marketing.

Motion → Components → Blocks, + Illustrations

### [Components](components/README.md)

402 items · 402 files

**Interactive building blocks for AI-native products**

Self-contained UI pieces – agent views, chat and answer UIs, charts, inputs and feedback. Each one ships in a Standard and a Clean style with the same props. Start here when you need a single control or widget.

Access Grants · Agent Create · Agent Face · Agent Fleet · Agent Inbox …

### [Blocks](blocks/README.md)

27 items · 27 files

**Ready-made sections built from components**

Larger compositions such as a KPI board, a pricing table, an AI workspace or a task board. They combine several components with layout and sample data – drop one in to get a whole section of a page.

Access Review · Agent Gallery · AI Side Pane · AI Workspace · App Directory …

### [Illustrations](illustrations/README.md)

32 items · 32 files

**Animated visuals for empty states and marketing**

Decorative, lightly interactive artwork – clouds, folders, orbits, integration diagrams, world maps. Use them in empty states, onboarding and landing pages.

Accessibility Principles · Agent Scene · Agent Team · Atomic Design · Content Hidden …

### [Motion](motion/README.md)

29 items · 29 files

**Low-level animation primitives**

Text and number effects, backgrounds, loaders and tilt – small wrappers that add motion to anything. Other libraries use the same techniques.

Attention Pulse · Badge Pop · Banner Stack · Blur Crossfade · Collapse …

## Using a file

1. Components need `tokens/tokens.css` on the page – it holds every value they use. While they're ported to Lit, copy `src/components/<name>.tsx` together with `src/internal/`.
2. Blocks, Illustrations and Motion are self-contained: copy the file into your project, e.g. `components/ui/`, and import it from there.
3. If it imports another piece as `@/components/ui/<name>`, copy that file alongside – Blocks build on components like Button and Kpi Chart.
4. The styles are injected by the file itself. Theme it by overriding `--tc-` tokens in `tokens/tokens.css` or on any ancestor. Dark mode: `data-tc-theme="dark"` (or `.dark`) on an ancestor, `data-tc-theme="system"` to follow the OS. Reduced motion is respected automatically.
5. Open any item here to see its file name, and use Replay to restart its animations.

## Foundations

- [Getting started](foundations/getting-started.md)
- [Themes](foundations/themes.md)
- [Tokens](foundations/tokens.md)
- [Patterns](foundations/patterns.md)
- [Accessibility](foundations/accessibility.md)
- [Frameworks](foundations/frameworks.md)
- [Generative UI](foundations/generative-ui.md)
- [Spot illustrations](foundations/spot-illustrations.md)
- [Browser support](foundations/browser-support.md)
- [Performance](foundations/performance.md)
- [Changelog](foundations/changelog.md)
