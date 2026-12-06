---
pattern: form
status: new
related: chat-composer, inline-diff, prompt-library, prompt-starters, writing-assistant
---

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

## When to use

- Above or beside a chat composer, when people write short, vague prompts and a model can add the audience, scope and
  format they left out.
- In a prompt editor or template builder, as a "make this better" step people can accept or ignore.

## When not to use

- Reviewing a model's edits to a long piece of prose, change by change – use [Inline Diff](#/inline-diff).
- Offering ready-made prompts to start from – use [Prompt Starters](#/prompt-starters) or
  [Prompt Library](#/prompt-library).
- Writing the message itself, with attachments and send – use [Chat Composer](#/chat-composer).

## Anatomy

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

## Keyboard

| Key | Does |
| --- | --- |
| ⌘E / Ctrl E (inside the card) | Enhance – or Stop while the enhancer is writing. Change it or turn it off with `hotkey` |
| Esc | Keep mine – drops the suggestion |
| Tab | Draft, Enhance, then the suggestion's Keep mine, Edit and Use this |

## Screen readers

- The draft is a labelled text area ("Your prompt"); the suggestion is a section named "Suggested · 3 changes".
- The struck-through and underlined view is hidden from screen readers; they hear the suggestion as plain text,
  followed by the list of reasons.
- A polite status line announces "Enhancing…", "Suggestion ready: 3 changes", "Using the suggestion" and "Back to
  your draft". While a rewrite is written the field is `aria-busy`.
- After Use this, Edit or Undo, focus returns to the draft; after Keep mine, to Enhance.

## Content

- Keep reasons short and concrete: what was added or narrowed ("Named the audience – the review panel"), not
  "Improved clarity".
- Return the whole rewritten prompt, not only the added parts – the element shows the difference.
- If the draft is already good, return it unchanged: the card says "No changes – your prompt already reads well."

## Do

- Pass an `enhancer` that honours its `AbortSignal`, so Stop and a new draft really cancel the call.
- Hand the text from `tc-use` (or `onUse`) to your composer.

## Don't

- Replace the draft without the person choosing Use this or Edit.
- Run Enhance on every keystroke – it's a step people choose.

## Example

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
