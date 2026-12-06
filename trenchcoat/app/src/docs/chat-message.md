---
pattern: none
status: new
related: chat-thread, message-actions, chat-composer, ai-answer
---

## Overview

One message in a conversation: who sent it, when, and what it says. A person's message sits at the end of the line in
a filled bubble; the assistant's sits at the start as plain text beside its avatar; a system note is a quiet centred
line; a tool's output is a mono well. The header has the author and the time – "Just now", "5 min. ago", "14:05",
"Yesterday 14:05" – kept current by one clock shared by every message on the page, or by `now`.

The body is `text`, with its line breaks kept, or the element's children: each child element is drawn as its own
bubble, so a page can pass rendered Markdown or a rich card. Children with `slot="actions"` go under the message –
meant for `tc-message-actions`. Files sent with it show as chips. A message being sent says Sending…; a failed one
says Not sent with Retry. While a reply streams in, a caret blinks at the end.

## When to use

- Drawing a chat conversation your page lays out itself, one message at a time.
- Inside `tc-chat-thread`, which draws these for you from `messages` data.

## When not to use

- A whole conversation that should keep up with new messages: use `chat-thread`.
- An assistant's answer with its sources and citations: use `ai-answer`.
- Comments on a document or a task: use `comment-thread`.

## Anatomy

1. **Avatar** `.ui-cmsg__avatar` – initials or a picture; agents get the agent shape
2. **Header** `.ui-cmsg__head` – the author `.ui-cmsg__author` and the time `.ui-cmsg__time`
3. **Bubble** `.ui-cmsg__bubble` – the text; each child element is drawn the same way
4. **Caret** `.ui-cmsg__caret` – while `streaming`
5. **Files** `.ui-cmsg__files` – one chip `.ui-cmsg__file` per attachment
6. **Status** `.ui-cmsg__foot` – Sending…, Sent, or Not sent with Retry `.ui-cmsg__retry`

## Looks

Both looks draw the same message. Standard's bubble is rounder (`--tc-radius-xl`) than Clean's (`--tc-radius-lg`).
A page can set `--tc-cmsg-bubble-bg` (the bubble), `--tc-cmsg-bubble-radius`, `--tc-cmsg-max` (the widest a bubble
grows, 85 % of the line), `--tc-cmsg-avatar` (the avatar's size) and `--tc-cmsg-gutter` (the space beside it). Inside
a Standard chat thread the bubble is white on the gray tray.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Reaches Retry, file links and the actions under the message |
| Enter / Space | Retry sends the message again |

## Screen readers

Each message is an `article` named by its author and the full date and time – "Dana Ortiz, Thursday, 12 March 2026 at
15:31" – also when `grouped` hides the header. While `streaming` it's `aria-busy` and its name adds "still writing".
Sending… is a polite status; Not sent is read with the message, and Retry is a button named by its word. The
attachments are a list named Attachments. The avatar and the caret are hidden.

## Content

- Give `author` for people; leave it out for the assistant and it says Assistant (rename it through `labels`).
- Pass `time` in epoch ms and let the message write it; pass `now` when the page keeps its own clock.
- Set `grouped` on a message that follows one from the same author within a few minutes.
- Keep a system note to one short line: "Priya Shah joined the conversation".
- Rename every word through `labels`: the sender names, `sending`, `sent`, `failed`, `retry`, `attachments`,
  `writing`, `justNow`, `yesterday` and `today`.

## Do

- Put `tc-message-actions` in `slot="actions"` under the assistant's replies.
- Set `status` back to "sending", "sent" or "failed" after a retry – the message shows Sending… until it changes.

## Don't

- Don't put several paragraphs as separate children unless you mean separate bubbles – wrap them in one element.
- Don't use `align` to tell people apart from the assistant; `sender` does that. Use it for a second person in a
  group chat.

## Example

```html
<tc-chat-message sender="user" author="Dana Ortiz" text="Can I book the confocal for Thursday?" status="failed" message-id="m4"></tc-chat-message>
<tc-chat-message sender="assistant" author="Facilities Desk" text="Yes – Thursday 09:00–12:00 is free.">
  <tc-message-actions slot="actions" text="Yes – Thursday 09:00–12:00 is free."></tc-message-actions>
</tc-chat-message>

<script type="module">
  import "@adamstavely/trenchcoat/chat-message";
  import "@adamstavely/trenchcoat/message-actions";
  import "@adamstavely/trenchcoat/tokens.css";

  const now = Date.now();
  document.querySelectorAll("tc-chat-message").forEach((m) => (m.time = now - 120000));
  document.querySelector("tc-chat-message[status]").addEventListener("tc-retry", (e) => {
    console.log("Send again:", e.detail.messageId);
  });
</script>
```

```tsx
import { ChatBubble, MessageActions } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Reply({ text, time }: { text: string; time: number }) {
  return (
    <ChatBubble sender="assistant" author="Facilities Desk" text={text} time={time}>
      <MessageActions slot="actions" text={text} />
    </ChatBubble>
  );
}

export function Sent({ id, text, failed, resend }: { id: string; text: string; failed: boolean; resend: (id: string) => void }) {
  return <ChatBubble sender="user" author="Dana Ortiz" messageId={id} text={text} status={failed ? "failed" : "sent"} onRetry={resend} />;
}
```
