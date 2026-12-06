---
pattern: list
status: new
related: test-run-result, console-panel, sandbox-log, terminal
---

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

## When to use

- A failed job, request or agent step, where someone needs to find the line to fix.
- An error report in a log or incident view.
- A tool result when an agent's code threw.

## When not to use

- A test run's failures with expected and received – use `test-run-result`.
- A web page's console messages – use `console-panel`.
- Raw command output – use `sandbox-log` or `terminal`.

## Anatomy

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

## Keyboard

The frames' buttons and the library rows are one tab stop.

| Key | What it does |
|---|---|
| ↑ / ↓ | Move between frames and library rows, through the causes too |
| Home / End | The first or last one |
| → | Opens a library row |
| ← | Closes a library row; from a library frame, goes back to its row |
| Enter / Space | Opens the frame's file, or opens and closes a library row |

## Screen readers

The frames are an ordered list named "Stack, most recent call first", described by the keys. Each frame reads its
function and then its place as a button. A library row is a button with `aria-expanded` and `aria-controls`. In a
source snippet the failing line is read with "Failed here:" in front. Each cause is a section named "Caused by" and
its type. "Copied" is announced through `role="status"`.

## Content

- Pass the stack as printed; don't trim it – the element folds what's not yours.
- Set `project-root` to the folder your code runs from, so paths read short and outside frames fold.
- For Firefox and Safari stacks, which carry no message, pass `error` too.

## Do

- Open the file in the app's editor or source viewer on `tc-open`.
- Pass `source` lines for the frames you can read, so people see the line without leaving.

## Don't

- Don't show library frames open by default unless people are debugging a dependency – use `show-library` then.
- Don't put the stack inside a message string; the element can't parse it there.

## Example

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

```tsx
import { StackTrace } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function JobError({ stack, openFile }: { stack: string; openFile: (file: string, line?: number) => void }) {
  return <StackTrace stack={stack} projectRoot="/srv/pipeline" onOpenFrame={(frame) => openFile(frame.file, frame.line)} />;
}
```
