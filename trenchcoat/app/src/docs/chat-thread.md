---
pattern: none
status: new
related: chat-message, unread-divider, chat-composer, collaboration-stream
---

## Overview

The scrolling conversation: the box the messages sit in, which keeps up with them. Pass `messages` as data and it
draws each as a `tc-chat-message`, with a date line between days ("Yesterday", "Today") and consecutive messages from
one author grouped under one header – or put your own elements inside it.

While the reader is at the bottom, the thread stays there as messages arrive and replies stream in. Once they scroll
up, it leaves them where they are – what they were reading doesn't move – and a "Jump to latest · 2 new" pill floats at
the bottom until they're back. With `unread-from`, an unread line goes before that message and brings itself into
view when the thread opens. With `has-earlier`, "Load earlier messages" at the top asks for more history; when it
arrives above, the messages on screen stay put.

## When to use

- The message list of a chat, an assistant panel or a support conversation.
- Anywhere replies stream in and the reader may scroll back while they do.

## When not to use

- A live feed of many people's messages and events side by side: use `collaboration-stream`.
- A comment thread on a document or a task: use `comment-thread`.
- A list of past conversations: use `chat-history`.

## Anatomy

1. **Thread** – the element itself, the scrolling `log`
2. **Load earlier** `.ui-cthd__top` – the button `.ui-cthd__more`, or the error with Try again
3. **Date line** `.ui-cthd__day` – between days
4. **Message** – a `tc-chat-message` per item in `messages`
5. **Unread line** – a `tc-unread-divider` before `unread-from`
6. **Jump to latest** `.ui-cthd__jump` – the pill, in its dock `.ui-cthd__dock`
7. **Empty** `.ui-cthd__empty` – when there's nothing to show

## Looks

Standard sets the messages on a gray tray, with people's bubbles white. Clean is one white card. Give the thread a
height (or a `max-height`) – it scrolls inside it; `--tc-cthd-max-h` (32rem) caps it when you don't, and
`--tc-cthd-pad` sets the space around the messages. Narrower than 420 px, bubbles may fill the line.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Focuses the thread, then the buttons in it (Load earlier, Retry, message actions, the pill) |
| Page Up / Page Down | Scrolls the thread by about a screen |
| Home / End | To the oldest loaded message / to the latest, following new ones again |
| Enter / Space | On the pill: jumps to the latest message and puts focus on the thread |

## Screen readers

The thread is a `log` named "Conversation" (or `label`): new messages are read politely as they arrive. Each message is
an `article` named by its author and time. The pill is a button named by its words, "Jump to latest · 2 new", and its
changes aren't announced. While earlier messages load, the thread is `aria-busy` and the button says "Loading earlier
messages…".

## Content

- Pass `messages` oldest first, each with a stable `id`; a streaming reply is one message whose `text` grows, with
  `streaming` until it's done.
- Set `unread-from` to the first message newer than the reader's last-read point, on arrival only.
- Rename the words through `labels` (`log`, `jump`, `newCount`, `loadEarlier`, `loadingEarlier`, `earlierFailed`,
  `tryAgain`, `empty`, `today`, `yesterday`) and the messages' through `messageLabels`.

## Do

- Keep the thread's height fixed by its layout, so it scrolls rather than grows with the conversation.
- Prepend earlier messages to `messages` when they arrive; the thread clears Loading… and keeps the reader's place.
- Set `earlier-failed` when loading fails, so the reader can try again.

## Don't

- Don't scroll the thread to the bottom yourself on every message: it does that while the reader is there, and
  leaves them alone when they aren't.
- Don't mix `messages` with your own children.

## Example

```html
<tc-chat-thread id="chat" style="height: 420px" has-earlier label="Facilities Desk chat"></tc-chat-thread>

<script type="module">
  import "@adamstavely/trenchcoat/chat-thread";
  import "@adamstavely/trenchcoat/tokens.css";

  const chat = document.querySelector("#chat");
  const now = Date.now();
  chat.messages = [
    { id: "m1", sender: "user", author: "Dana Ortiz", time: now - 300000, text: "Is the confocal free on Thursday?" },
    { id: "m2", sender: "assistant", author: "Facilities Desk", time: now - 240000, text: "Yes – 09:00 to 12:00." },
  ];
  chat.addEventListener("tc-load-earlier", (e) => {
    console.log("Load messages before", e.detail.before);
  });
</script>
```

```tsx
import { ChatThread, type ChatThreadMessage } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Conversation({ messages, lastRead, loadOlder }: { messages: ChatThreadMessage[]; lastRead?: string; loadOlder: (before?: string) => Promise<void> }) {
  return <ChatThread style={{ height: 420 }} label="Facilities Desk chat" messages={messages} unreadFrom={lastRead} hasEarlier onLoadEarlier={(before) => loadOlder(before)} />;
}
```
