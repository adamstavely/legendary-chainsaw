---
pattern: accordion
status: new
related: code-block, change-list, inline-diff, session-panel
---

## Overview

The changes to a set of files. The top gives the totals, and each file is a row with its status and the lines added and
removed, opening to a line diff with long unchanged runs folded. Give it each file's text before and after; any source
works, and it doesn't need to know about Git.

`steps` walks a run of edits one at a time instead – a document drafted over a week, or an agent's changes in the
order it made them. Previous, Play and Next sit beside a slider over the edits; each edit shows the files it changed,
what it did, and who made it when. Play shows the edits one after another and stops at the last.

## When to use

- A Changes view in a session or review panel: everything a branch, run or agent changed.
- Showing what a set of edits would do before someone accepts them.
- Replaying how something came to be, one edit at a time, with `steps`.

## When not to use

- A list of pull requests – use `change-list`.
- One block of code against its current file – use `code-block`.
- Edits to prose, word by word – use `inline-diff`.

## Anatomy

1. **Totals** `.ui-dfv__totals` – files, lines added and removed
2. **Expand all** `.ui-dfv__all` – opens or closes every file
3. **File** `.ui-dfv__file` – one changed file
4. **Row** `.ui-dfv__toggle` – opens the file's diff
5. **Status** `.ui-dfv__status` – Added, Modified, Deleted or Renamed; hidden when narrow
6. **Counts** `.ui-dfv__counts` – lines added and removed
7. **Diff** `.ui-dfv__body` – a `tc-code-block` in its diff view
8. **Edits** `.ui-dfv__steps` – with `steps`: Previous, Play, Next and the slider `.ui-dfv__range`, the edit's place
   (“2 / 4”), then what it did `.ui-dfv__step-label` and who and when `.ui-dfv__step-meta`

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first row.

## Keyboard

| Key | What it does |
|---|---|
| ↑ / ↓ | Move between file rows |
| Home / End | Go to the first or last row |
| Enter / Space | Open or close the file |
| Tab | Moves on to the file's diff, which scrolls with the arrow keys |
| ← / → | With `steps`, on Previous, Play, Next or the slider: the edit before or after |
| Home / End | With `steps`, on Previous, Play, Next or the slider: the first or last edit |

## Screen readers

Rows are buttons with `aria-expanded`, in a list named by the heading. Each names its path, status and counts. Every diff
is a region named after its changes, with added and removed lines marked as Code Block marks them. `role="status"` says
when a file opens or closes.

With `steps`, the controls are a group named “Edits”. Previous, Play (Pause while playing) and Next are buttons named
by their labels; the slider is named “Edit” and reads its place and the edit in words: “Edit 2 of 4: Made the aims
measurable, by Lin Park, May 2 · 14:05”. Each new edit is said through the status message. Play is left out for people
who ask for reduced motion – the edits stay a step away with the buttons, the slider and the arrows.

## Content

- Leave `before` out for a new file and `after` out for a deleted one, and the status follows.
- Set `previousPath` for a rename, and `binary` for a file with no text to compare.
- With `steps`, label each edit by what it did – “Made the aims measurable” – not by its number; the place is shown.

## Do

- Keep `autoExpand` small on a large change: only open files draw a diff.
- Give each step only the files that edit changed, so the totals say what that edit did. A file open in one edit stays
  open in the next.
- List files in an order that helps, such as the most important first.

## Don't

- Don't use it to apply or reject changes. It only shows them; put those actions beside it.

## Example

```html
<tc-diff-viewer id="changes"></tc-diff-viewer>

<script type="module">
  import "@adamstavely/trenchcoat/diff-viewer";
  import "@adamstavely/trenchcoat/tokens.css";

  document.querySelector("#changes").files = [
    { path: "src/limit.ts", before: "export const LIMIT = 1;\n", after: "export const LIMIT = 2;\n" },
    { path: "src/new.ts", after: "export {};\n" },
  ];
</script>
```

```tsx
import { DiffViewer, type DiffFile } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const files: DiffFile[] = [
  { path: "src/limit.ts", before: "export const LIMIT = 1;\n", after: "export const LIMIT = 2;\n" },
  { path: "src/new.ts", after: "export {};\n" },
];

export function Changes() {
  return <DiffViewer files={files} description="Compared with main" />;
}
```
