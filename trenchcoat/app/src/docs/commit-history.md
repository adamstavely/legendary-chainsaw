---
pattern: grid
status: new
related: pull-request, branch-switcher, change-list, version-history, diff-viewer
---

## Overview

The commits on a branch, newest first, under date headings: Today, Yesterday, then dates. A row has the subject, the
author's initials and name, when it was made, how its checks went (passed, failed or running, with a mark and a word),
refs such as tags and remote branches, and the short hash with a copy button. A commit with a longer message has a
button that shows it. A merge commit folds the commits it brought in under "Merged 3 commits from feature/plot-maps".

Pick two commits with their checkboxes and press Compare: the element fires `tc-compare` with the older one as `from`.
Pressing a subject fires `tc-open`, and Load more at the end fires `tc-load-more` and shows it's loading until the page
clears `loading`.

## When to use

- The history of a branch beside a pull request, a deployment or a dataset's pipeline.
- Picking two points in history to compare.

## When not to use

- Which branch a session is on – use `branch-switcher`.
- The changes in one pull request – use `pull-request` or `change-list`.
- Saved versions of a document – use `version-history`.
- The lines that changed – use `diff-viewer`.

## Anatomy

1. **Compare bar** `.ui-cmth__bar` – `.ui-cmth__hint` and `.ui-cmth__compare`
2. **Day** `.ui-cmth__day` – Today, Yesterday or a date
3. **Row** `.ui-cmth__row` – one commit; `data-picked` when picked, `data-nested` inside a merge
4. **Checkbox** `.ui-cmth__select` – picks the commit for comparing
5. **Avatar** `.ui-cmth__avatar` – the author's initials
6. **Subject** `.ui-cmth__subject` – opens the commit; `.ui-cmth__ref` chips follow it
7. **Meta** `.ui-cmth__meta` – `.ui-cmth__author`, `.ui-cmth__time` and `.ui-cmth__checks`
8. **Message** `.ui-cmth__body-toggle` shows `.ui-cmth__body`
9. **Hash** `.ui-cmth__hash` – the short hash; copies the full one
10. **Merge** `.ui-cmth__merge-toggle` – folds the merged commits
11. **Load more** `.ui-cmth__load`

## Looks

Standard puts the header on the gray tray above a white card; Clean is one white card with the header as its first row.
`bare` drops the tray and card. Below 26rem the author's name and the short hash drop; the initials and the copy button
stay. A page can set `--tc-cmth-check`, the checkbox's size.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves into the list (one stop), then to Load more |
| ↑ / ↓ | Move to the commit or merge above or below |
| ← / → | Move between a row's checkbox, subject, message and hash |
| Home / End | First or last control in the row; with Ctrl or ⌘, the first or last row |
| Space | Picks or unpicks the commit on its checkbox |
| Enter | Opens the commit, shows the message, copies the hash or folds the merge |

## Screen readers

The list is a `grid`, named by the heading, with a hidden description of the keys. Day headings are row headers. A
commit's checkbox is named after its subject; the subject is followed by the time and the checks in words ("Checks
failed"). The message and merge toggles report `aria-expanded`. Copying, comparing and loading are announced through
`role="status"`.

## Content

- Pass `commits` newest first, with the full `sha`; the element shows seven characters.
- Use `refs` for tags and branch heads; keep them short.
- Give a merge's `commits` newest first too.
- Times are epoch ms or ISO strings; pass `now` for a stable page.

## Do

- Append older commits after `tc-load-more` and clear `loading`.
- Let people copy the full hash – it's what they paste into a terminal.

## Don't

- Don't show checks as colour only – the element adds the word; keep it.
- Don't put the whole message in `subject`; the first line goes there, the rest in `body`.

## Example

```html
<tc-commit-history id="history" branch="main" has-more></tc-commit-history>

<script type="module">
  import "@adamstavely/trenchcoat/commit-history";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#history");
  el.commits = [
    { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate the moisture sensors", author: "Imani Okafor", time: Date.now() - 3_600_000, checks: "running" },
    { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: Date.now() - 86_400_000, checks: "passed", refs: ["v2.4.0"] },
  ];
  el.addEventListener("tc-compare", (e) => console.log("Compare", e.detail.from, e.detail.to));
</script>
```

```tsx
import { useState } from "react";
import { CommitHistory, type CommitItem } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const commits: CommitItem[] = [
  { sha: "9c41e07d2b6a5f18e3c0", subject: "Recalibrate the moisture sensors", author: "Imani Okafor", time: "2026-11-12T14:30:00Z", checks: "running" },
  { sha: "a2f9c6e3b18d0574e9c3", subject: "Release 2.4.0", author: "Imani Okafor", time: "2026-11-11T10:00:00Z", checks: "passed", refs: ["v2.4.0"] },
];

export function History() {
  const [selected, setSelected] = useState<string[]>([]);
  return <CommitHistory branch="main" commits={commits} selected={selected} onSelectedChange={setSelected} onTcCompare={(e) => console.log(e.detail.from, e.detail.to)} />;
}
```
