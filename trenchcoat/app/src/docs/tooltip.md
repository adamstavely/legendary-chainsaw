---
pattern: form
status: beta
related: model-picker
---

## Overview

Keyboard, pointer and touch help text.

**Timing.** Hover waits `openDelay` (500 ms) before the text opens, so a pointer passing over doesn't flash it; focus and a tap open it at once. It closes as soon as the pointer leaves, or after `closeDelay` when set. Escape closes it at once.

**Groups.** Tooltips with the same `group` (all ungrouped ones form one group) share a warm-up: while one is open, or for `skipDelay` (300 ms) after it closes, the next opens with no delay and replaces it – moving along a row of help marks reads as one tooltip following the pointer. Only one tooltip in a group shows at a time.

## When to use

Use this component to keyboard, pointer and touch help text in an AI product's settings or setup workflow.

## When not to use

Use existing read-only run and output components when users only need to inspect results. Application callbacks are required for external operations.

## Keyboard

| Key | Does |
|---|---|
| Tab | Focuses the help trigger, which opens the text at once (no delay) |
| Escape | Closes the text at once |
| Enter / Space | Opens the text |

The trigger can also be activated by touch, which opens it at once.

## Screen readers

Visible labels name native controls. Form panels group their controls under a heading and announce action results through a status region. Standard and Clean use the same semantics.

## Content

Keep tooltip text to a sentence or two – it closes when the pointer leaves. Group the help marks of one toolbar or form so moving between them is quick. Give the control a visible label and a short description where the meaning needs explanation. Use name for form submission. A secret field masks display, but its value remains available to the host application.

## Do

Use one `group` per toolbar or form. Keep values application-owned with value/onChange, or use defaultValue for local editing. Use disabled while settings cannot be changed. For long operations, honor the provided AbortSignal and reject failed operations so the component offers a retry.

## Don't

Don't set `openDelay` to 0 for hover – tooltips then flash as the pointer crosses the page. Don't treat client-side validation or policy previews as backend enforcement. Don't store credentials in exported configuration; reference application-managed credentials instead.

## Example

```html
<tc-tooltip label="About sampling" text="Temperature changes sampling variability." group="model-help"></tc-tooltip>
<tc-tooltip label="About top-p" text="Top-p limits sampling to the likeliest tokens." group="model-help"></tc-tooltip>
<tc-tooltip label="About tokens" text="The most tokens a reply may use." open-delay="300" close-delay="100"></tc-tooltip>

<script type="module">
  import "@adamstavely/trenchcoat/tooltip";
  import "@adamstavely/trenchcoat/tokens.css";
</script>
```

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
