---
pattern: none
status: stable
related: chat-composer, prompt-starters, ghost-completion, inline-diff, ai-side-pane, voice-mode, email-draft, ai-answer
---

## Overview

A compact AI chat card for writing help. It opens on a welcome line with suggestions over a soft glow; people pick a
suggestion, type, or dictate, and replies stream in word by word. It gives a product a small, friendly place to ask
for a draft, a shorter version or a different tone, without a full chat screen. The card is its own – the glow, the
header, the greeting and the conversation – and it is built on the library's shared pieces: the suggestions are
`prompt-starters` and the message box is `chat-composer`, with its voice input, set up for a small card (one model, no
attachments, apps, project or approval).

## When to use

- A side panel or popover for help with writing – drafting, shortening, changing the tone – in a chat of its own.
  For an assistant docked beside the page that can see it, use `ai-side-pane`; for a full chat screen with history
  and projects, use `ai-workspace`. To help *inside* the text people are writing, use the inline aids:
  `ghost-completion` (suggests the next words as they type) and `inline-diff` (shows an edit to accept or reject).
- A focused assistant with a name and a few starting suggestions.
- Where dictation helps – on touch devices, or for people who'd rather speak than type.

## When not to use

- The message box of a full chat screen, with attachments and model choice – use `chat-composer`.
- A spoken conversation with the assistant talking back – use `voice-mode`.
- Reviewing an email an agent already wrote – use `email-draft`.
- One long answer with sources, not a conversation – use `ai-answer`.

## Anatomy

1. **Header** `.tc-head` – the icon, the assistant's name, its tagline and New chat
2. **Welcome** `.ui-wa__welcome` – the greeting and the suggestions, before the first message
3. **Suggestions** `tc-prompt-starters` – starting prompts; choosing one sends it, → puts it in the composer first
4. **Messages** `.ui-wa__messages` – the conversation; the newest reply streams in
5. **Composer** `tc-chat-composer` – the message box, its voice input and Send

## Looks

Standard puts the header on a gray tray above a white panel: a large greeting over a strong pink-violet-blue glow, the
suggestions on their own tray, the composer's card at the bottom, and three dots while a reply is on its way. Clean is
a quieter white card with a hairline under the header; the greeting is smaller, the glow fainter, and a shimmering
“Writing…” replaces the dots. The suggestions and the composer follow the card's look.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through New chat (once there are messages), the suggestions (one stop), and the composer |
| ↑ ↓ Home End | In the suggestions, moves between them |
| Enter | On a suggestion, sends it; in the composer, sends the message |
| → | On a suggestion, puts it in the composer to edit first |
| Shift Enter | In the composer, starts a new line |
| Escape | While dictating, discards the recording |

## Screen readers

The suggestions are a listbox named by their heading. The composer's field is named “Message”; Voice input starts a
recording, which Use recording puts in the field and Discard recording drops – the composer says each step. A
status region says “Writing…” while a reply is on its way, then the whole reply once, prefixed with the assistant's
name (“Quill: Hi team, …”) – never word by word. Errors are alerts: “Couldn't get a reply. Try again.” from the card,
“Dictation stopped working. Try again.” from the composer when the microphone is blocked or the browser has no speech
recognition. New chat moves focus to the field. A message sent while a reply is on its way stays in the composer
(read-only, “Sending…”) and goes once the reply is in.

## Content

- Give the assistant a short `name` and a `tagline` that says what it's for: “Your writing companion.”
- Make the `greeting` a question that invites a task: “What should we write?”
- Write three or four `suggestions` as things people would actually type, starting with a verb: “Polish my email”.
- Use the `placeholder` for an example of a good request: “Ask Quill to write or edit…”.

## Do

- Pass `respond` and use its `signal` – it aborts when people start a new chat or the card is removed.
- Use `history` in `respond` to keep the context of earlier messages.
- Leave `speech` on `"auto"` in production: it dictates with the browser's speech recognition and says so when there
  is none. `"simulate"` (or `demo`) plays the `dictation` sample take instead.
- Seed or restore a conversation through `messages`, and save it from `tc-messages-change`.

## Don't

- Don't ship without `respond`: a sample writer stands in and warns in the console.
- Don't send dictated text automatically – the recording goes into the field so people can check it first.
- Don't use more than four suggestions; they push the composer down.

## Example

```html
<tc-writing-assistant id="quill" name="Quill" greeting="What should we write?"></tc-writing-assistant>

<script type="module">
  import "@adamstavely/trenchcoat/writing-assistant";
  import "@adamstavely/trenchcoat/tokens.css";

  const quill = document.querySelector("#quill");
  quill.suggestions = ["Polish my email", "Make it shorter"];
  quill.respond = (message, { signal, history }) =>
    fetch("/api/write", { method: "POST", body: JSON.stringify({ message, history }), signal }).then((r) => r.text());
  quill.addEventListener("tc-messages-change", (e) => console.log(e.detail.messages.length));
</script>
```

```tsx
import { WritingAssistant } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Quill({ write }: { write: (message: string, signal: AbortSignal) => Promise<string> }) {
  return (
    <WritingAssistant
      name="Quill"
      greeting="What should we write?"
      suggestions={["Polish my email", "Make it shorter"]}
      respond={(message, { signal }) => write(message, signal)}
    />
  );
}
```
