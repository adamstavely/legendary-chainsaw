---
pattern: none
status: new
related: collaboration-stream, multiplayer-thread, chat-history, notifications
---

## Overview

The "New" line in a conversation: where the messages the reader hasn't seen begin, when they come back to a chat they
left. A line runs each side of the word New – wavy, zigzag, straight, dashed or dotted – with the count when the page knows it ("4 new").
When the thread opens, the line brings itself into view a little below the top of its scrolling thread, so the reader
starts at the first unread message rather than at the bottom, and a screen reader hears once how many messages are
new. While the line is scrolled out of view, a pill floats at that edge of the thread – "↑ 4 new messages" – that
jumps back to it, with Mark as read beside it.

The page keeps the last-read point and puts the divider just before the first message newer than it. The line stays
where it is while the reader is in the thread: it marks where "new" began on this visit.

## When to use

- In a chat, thread or comment stream that people leave and come back to, where more arrives while they're away.
- Where finding your place matters more than seeing the latest message first – a long agent run, an incident channel.

## When not to use

- While the reader is still in the thread and scrolled up: Collaboration Stream's "New messages" pill takes them down
  to what just arrived – use `collaboration-stream`.
- Showing which chats have something unread: use the unread dots in `chat-history` or `session-tabs`.
- A list of alerts with read state: use `notifications`.

## Anatomy

1. **Line** `.ui-unr__rule` – the separator: the two sides and the word
2. **Wave** `.ui-unr__wave` – each side, a repeating wave or zigzag (`variant="wavy"` or `"zigzag"`); `"line"`,
   `"dashed"` and `"dotted"` draw a rule `.ui-unr__line` instead
3. **Word** `.ui-unr__word` – New, or "4 new" with `count`
4. **Pill** `.ui-unr__pill` – at the thread's top or bottom edge while the line is out of view
5. **Jump** `.ui-unr__jump` – "↑ 4 new messages", back to the line
6. **Mark as read** `.ui-unr__mark` – clears the line

## Looks

Standard draws the line and the word in the accent, the word in medium weight. Clean keeps the line in the accent and
quietens the word to secondary text at normal weight. `variant` picks the line: `wavy` (the default), `zigzag`, `line`
(straight), `dashed` or `dotted`. A page can set `--tc-unr-color` (the line), `--tc-unr-word` (the word),
`--tc-unr-wave-h` (the height of a wave or zigzag), `--tc-unr-line-w` (a straight or dashed rule's weight) and
`--tc-unr-dot` (the dots' size).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Reaches the pill's buttons while it shows |
| Enter / Space | Jump goes back to the line and puts focus on it; Mark as read clears it |
| Escape | Puts the pill away until the line has been in view again |

## Screen readers

The line is a `separator` named by its word and "messages below" – "New messages below", or "4 new messages below".
When the thread opens, a polite status says "4 new messages since you were last here", once. The pill is a `toolbar`
named Unread messages; Jump is named by its visible words. After Jump, focus is on the line, so reading carries on
with the first unread message. The waves are hidden.

## Content

- Give `count` when you know it; leave it out and the line says New.
- Pick one `variant` for a product and keep it: the line's style is recognition, not meaning.
- Rename every word through `labels` – `new`, `newCount`, `below`, `jump`, `jumpNoCount`, `markRead`, `arrived`,
  `arrivedNoCount` and `pill`; `{count}` is replaced with the count.

## Do

- Record the new last-read point on `tc-seen` or when the reader leaves, and move the line on the next visit.
- Keep the line in place while the reader is in the thread, even after they've read past it.
- Put the line in the scrolling thread itself, so it can bring itself into view and place its pill at the thread's
  edges.

## Don't

- Don't move the line as each message is read: it marks where this visit's new messages began.
- Don't show it in a thread the reader has never opened – everything would be new.

## Example

```html
<div class="thread" style="height: 360px; overflow-y: auto">
  <p>Rowan: Is it the same files as last night?</p>
  <tc-unread-divider id="new" count="4"></tc-unread-divider>
  <p>Assistant: Shard 4 has hung for over an hour, so I've cancelled it and re-run only that job.</p>
</div>

<script type="module">
  import "@adamstavely/trenchcoat/unread-divider";
  import "@adamstavely/trenchcoat/tokens.css";

  const line = document.querySelector("#new");
  line.addEventListener("tc-seen", () => console.log("Record the last-read point"));
  line.addEventListener("tc-mark-read", () => console.log("Mark the thread read"));
</script>
```

```tsx
import { Fragment } from "react";
import { UnreadDivider } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Thread({ messages, lastRead, markRead }: { messages: { id: string; text: string }[]; lastRead: number; markRead: () => void }) {
  return (
    <div style={{ height: 360, overflowY: "auto" }}>
      {messages.map((m, i) => (
        <Fragment key={m.id}>
          {i === lastRead ? <UnreadDivider count={messages.length - lastRead} onMarkRead={markRead} /> : null}
          <p>{m.text}</p>
        </Fragment>
      ))}
    </div>
  );
}
```
