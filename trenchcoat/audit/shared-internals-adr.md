# ADR: shared internals behind stable tags

**Status:** accepted · **Date:** 2026-12-05

## Context

Trenchcoat has 514 elements. Many of them implement the same behaviour separately: the approve / deny bar with its
keyboard, ARIA and reason capture is written about eleven times, two elements compute text diffs separately, and three
reviews each lay out their own split pane. 216 element modules are over 30 KB, and six are over 100 KB.

An earlier plan was to merge elements into fewer tags with a `mode` or `view` attribute. Checking it against the code
ruled that out:

- **The merged elements would be monoliths.** The candidate merges add up to 155–345 KB per tag, every mode's code
  loaded for any one of them.
- **The candidates mostly don't share a data model.** `citation-badge`, `citation-sections`, `footnotes` and
  `bibliography` share a word, not a pattern. The five diff elements import nothing in common.
  `approval-chain` (people signing off in order) and `approval-gates` (an agent run's requests) have different statuses
  and events.
- **A merged tag makes the generated surfaces worse.** A `mode` prop unions every mode's props, so the React, Angular
  and generative-UI schemas allow props that do nothing in the current mode.
- **The elements render in light DOM (decisions L4 and L6),** so slot-based composition isn't available, and the CSS is
  already adopted once per element type, not once per instance.

## Decision

Converge the behaviour, not the tags.

1. **No tag changes.** Every element keeps its tag, props, events and markup. Nothing is deprecated, so the React
   wrappers, the Angular directives, the generative schemas and `registry.json` don't change.
2. **Shared behaviour lives in `src/elements/internal/<name>.ts`.** A shared module follows the `summary-shell.ts`
   pattern:
   - the element passes its own class prefix (its `static ui`), so the markup the module renders, and the CSS keyed on
     it, stay the element's own;
   - it exports render helpers and, where there is state, a `ReactiveController`;
   - it holds no copy, styles or element-specific words; labels are passed in.
3. **A module's API stays open until a third element uses it.** Extract it from two elements, then adjust it while
   converting the third, then treat it as settled.
4. **Promote to `./headless` only when it's stable and useful outside the library.** Anything there is public API under
   semver.

## Definition of done for each extraction

- The element's browser tests pass without being changed.
- `node scripts/gen-elements.mjs --check`, `npm run check:angular` and `npm run check:generative` report no differences.
- The element's module gets smaller, and `scripts/ratchet-baseline.json` records it (`check:ratchet --update`).

## Size budget

`scripts/check-ratchet.mjs` counts the KB each `src/elements/` module is over 30 KB. A new element over budget fails CI.
An existing one can shrink but not grow; a shrink is locked in with `--update`.

## Shared modules

| Module | Covers | Used by |
|---|---|---|
| `summary-shell.ts` | Summary lifecycle: idle and error blocks, skeleton, streaming caret, Copy, Regenerate | `ai-summary`, `file-summary` |
| `decision-bar.ts` | ⌘ / Ctrl + Enter to confirm and Escape to cancel (`decisionKey`), the ⌘↵ / Ctrl ↵ hint, the platform's modifier, the optional reason field | `approval-card`, `decision-card`, `approval-gates` (`decisionKey`), `review-center` (`isConfirmKey`, `CONFIRM_KEYS`) |
| `text-diff.ts` | Myers' diff: `commonEnds`, `editDistance` (counts only), `editScript` | `inline-diff` (and `code-block` through it), `diff-viewer` |
| `icons.ts` | `lucide` / `lucideLight`: a Lucide icon at a size, stroke 2 or 1.9 | 42 elements |
| `util.ts` | Adds `plural`, `clamp` and `prefersReducedMotion` beside `initials`, `isMac`, `copyText` | `plural` 16, `clamp` 13, `prefersReducedMotion` 33 elements |
| `chart/reference.ts` | Dashed reference lines with labels across a plot | `bar-chart`, every XY chart |
| `agent-status.ts` | An agent's status mark and word (running, waiting, idle, done, failed) | `chat-history` (and `session-tabs` next) |
| `rolling-number.ts` | A headline number that rolls to a new value | `segmented-bar` |

New modules are added to this table as they land. Only copies with the same text move into a shared module (the one
exception: reduced-motion checks without a `typeof window` guard, which behave the same in a browser); a helper with a
different body (`initials` in several agent elements, `plural` with locale formatting) stays where it is.

### Checked and left alone

Candidates that looked shared but aren't; converting them would change what users see or what the generated surfaces say:

- `permission-request`: confirms on plain Enter; its justification is required and validated.
- `access-request`, `approval-chain`: no confirm / cancel keys; their justification or note is required and validated.
- `extraction-review`: saves a correction on plain Enter.
- `redaction-review`, `agent-trail`: no confirm / cancel keys.
- `agent-inbox`: Escape collapses a card without preventing the default, and there's nothing to confirm.
- A split-pane helper for `review-center`, `case-review` and `extraction-review`: there's no splitter to share, only
  each element's own CSS grid.
- A Citation contract shared by `cited-answer` and `claim-answer`: a base type changes the generative schemas'
  descriptions to the shared, vaguer wording and removes no runtime code.

## The large elements

The six largest elements (`chat-composer` 197 KB, `review-center` 128 KB, `agent-queue` 115 KB, `agent-graph` 110 KB,
`multi-calendar` 110 KB, `stepper-form` 100 KB) share almost nothing with the rest of the library: measured on
2026-12-05, each has 0.2–1.7 KB of long lines (80 characters or more) that also appear in another element. They're large
because of what they do, not because of copies.

- `chat-composer` is already built from other elements: `mention-picker` (slash commands and skills), `model-picker`,
  `model-settings`, `prompt-library` and `context-tray`. Its own dictation isn't repeated elsewhere: `ai-side-pane`
  embeds the composer, and `writing-assistant` uses the browser's speech recognition. What's left is about 29 KB of
  icons and model logos, 82 KB of behaviour and 75 KB of CSS, all its own.
- The brand logos the composer draws (Gmail, Slack, ChatGPT) also appear in `command-menu`, `lead-sourcing`,
  `outreach-branches`, `pricing-plans` and `model-wheel`, but as differently shaped markup with their own fills and
  classes – sharing the path data would mean rebuilding each element's markup.

**Decision:** no split for its own sake. Moving an element's private code into `internal/` would shrink the file the
budget counts without making the element smaller, and would take its CSS out of reach of `check:tokens`,
`check:prefixes` and the ratchet, which scan the element files. The budget's job for these six is to stop them growing;
they shrink when a feature they carry turns out to be shared, or when a feature is removed.

## Consequences

- The number of tags stays the same. If a smaller public surface is the goal, that needs a separate decision about
  which elements to remove.
- Accessibility fixes to shared behaviour land once instead of in every element.
- Feature work on an element already over 30 KB has to make room by extracting first.
