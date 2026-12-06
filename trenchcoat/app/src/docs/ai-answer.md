---
pattern: none
status: stable
related: claim-answer, answer-arena, message-actions, thinking-state
---

## Overview

An assistant's answer to one question, with the sources it drew on. The source cards pop in first while the
assistant “reads”, then the answer streams in word by word with citation chips in the text. Pointing at a chip
previews its source and lights up the matching card above it, and pointing at a card lights up its chips. When the
answer is finished, the library's `message-actions` bar under it lets people copy it with its sources, regenerate it
and rate it – a thumbs down asks why – and they can pick a follow-up question. The answer is plain text: blank lines
make paragraphs, a paragraph whose every line starts with “- ” is a list, `**bold**` is bold and `[1]` or `[1,3]` cite
sources. Or pass `segments` – sentences that name the `id`s of the sources they rely on – and the chips follow them.

Every citation is wired to its sentence: pointing at a chip lights up the sentence it ends, and pointing at a source
card lights up every sentence that cites it while the rest of the answer steps back. **Passages**: give a source the
`quote` the answer relies on and its chips unfold it in place under the answer, with the words that back the answer
marked (`highlight`, or the words the quote shares with the citing sentences), Open source and Copy quote. When the page
has the source's whole document – `documents`, or `loadDocument` – View in document opens it in a side sheet, scrolled
to the passage, with Previous and Next through every passage the answer cites from it. `pagesRead` says how wide the
search was, and `actionLabel` adds a button such as “Follow up” to the last row.

Two states cover what goes wrong. **Interrupted** (`interrupted`) is an answer that stopped part way – the reader
stopped it, the connection dropped, or it reached its length limit. The text written so far stays, a quiet notice says
why in words, and Continue and Retry are offered. **Unavailable** (`unavailable`) is a model that can't answer right
now – busy or down. The notice says so and when it will try again, as a countdown that keeps itself fresh, with Try
now and, when you name one, “Use <fallback>” to answer with another model.

## When to use

- Answers from a knowledge base, search or company documents, where people need to see and check the sources.
- One question and its answer as a unit – a help panel, a search results page, an “Ask” box.
- Streaming answers from your model: pass the text as it grows and set `streaming` until it's complete.
- Answers that can be cut off – a dropped connection, a token limit, a Stop – where people should keep what they
  have and carry on (`interrupted`).
- A model that's overloaded, rate-limited or down, where people should see when it will try again and what else they
  can do (`unavailable`).
- Answers built from search or retrieval, where people need to check what a sentence rests on: give the sources their
  `quote`, and their `documents` to read it in context.

## When not to use

- Checking an answer claim by claim – which are grounded, inferred or the model's own, and queuing them for
  verification – use `claim-answer`.
- Comparing two models' answers to the same prompt – use `answer-arena`.
- Messages in a running conversation, where each reply needs only copy, regenerate and feedback – use
  `message-actions` under the message.
- Showing the steps and searches while the model is still thinking – use `thinking-state`.

## Anatomy

1. **Header** – the shared card header: a boxed icon and the question that was asked (none when there is no question)
2. **Sources** `.ui-ans__sources` – numbered cards, each with its site, logo and title
3. **Label** `.ui-ans__label` – the assistant's mark and what it's doing: reading, writing, or done
4. **Answer** `.ui-ans__answer` – the streamed text, with paragraphs, lists and bold
5. **Citation** `.ui-ans__cite` – a chip naming its source; it previews the source and lights up its card
6. **Footer** `.ui-ans__foot` – Stop while writing; then the actions bar `.ui-ans__actions` (a `tc-message-actions`:
   Copy, Regenerate, Good response, Bad response and its feedback row), the status `.ui-ans__status` and the
   `actionLabel` button `.ui-ans__cta`. `hide-actions` leaves the bar and the status out, for an app that puts its own
   `message-actions` there instead
7. **Passage** `.ui-ans__pv` – a source's quote unfolded under the answer (`.ui-ans__pv-quote`, the backing words
   marked), with Open source, View in document `.ui-ans__pv-view` and Copy quote
8. **Source viewer** `.ui-ans__viewer` – the side sheet: the source's title and site, Previous / Next passage
   (`.ui-ans__vw-step`), Open source, and the document `.ui-ans__vw-doc` with the cited passages marked
   (`.ui-ans__passage`)
9. **Notice** `.ui-ans__notice` – an interrupted answer (why, Continue and Retry) or an unavailable model (busy or
   down, the countdown `.ui-ans__notice-when`, Try now and Use <fallback>)

## Looks

Standard sets the question on a gray tray, the answer on a white card below it and the footer on the tray, and its assistant is
a small blue cloud whose eyes scan the sources and follow the text. Clean has no tray: one white card holds
everything, the question as its first row and the footer as its last, and the assistant is a blue sparkle; its icons are smaller and thinner. Both
stream, cite and preview the same way. The notice is a soft gray panel under the text in both looks, its first button
the primary one.

The passage is a gray well on Standard's card and a small raised card in Clean. The source viewer follows the look:
Standard puts the document in a white card on a gray sheet, Clean is one sheet with hairlines. It's 560px wide, or the
whole screen when that's narrower – set `--tc-ai-answer-viewer-w` on the element to change it.

## Keyboard

Everything is a link or a button; Tab moves through the source cards, the citation chips, Stop or the actions, the
reasons and the follow-up questions.

| Key | What it does |
|---|---|
| Tab | Moves to the next card, chip or button; focusing a citation chip opens its preview and lights its sentence |
| Enter / Space | On a citation chip: unfolds or folds its passage (a source without one: opens or closes the preview). On a button: presses it |
| Escape | Closes the source preview wherever focus is; inside an unfolded passage, folds it and returns focus to its chip |
| Tab / Shift+Tab in the source viewer | Moves through Close, Previous, Next, Open source and the text – focus stays in the viewer |
| Escape in the source viewer | Closes it and returns focus to View in document (the passage stays open) |

The notice's buttons – Continue and Retry, or Try now and Use <fallback> – are ordinary buttons in the Tab order. The
actions bar has the keys of `message-actions`.

## Screen readers

The question is a heading, and the sources a list named “Sources”. The label says what's happening (“Reading 3
sources”, “Writing”, “Answer”), and the answer is `aria-busy` until it's finished. Each citation chip reads its
source's name and title (“Notion – Remote work policy (2026)”); while its preview is open the chip is described by
it. A chip whose source has a passage also has `aria-expanded` and `aria-controls` pointing at the passage, a region
named “Source 1: Notion” that's inert while folded, with “Close source”, “Open source”, “View in document” and “Copy
quote” (then “Copied”). The actions bar is a group named “Answer actions” and announces its own copy and feedback; a
polite status says how the answer ended – “Answered in 3.2s”, “Stopped” – and “Quote copied” or “Couldn't copy the
quote”. A failed regenerate is an alert (“Couldn't regenerate: …”).

The source viewer is a modal dialog named by the source's title. The document text is a focusable region (busy while
it loads), the current passage starts with hidden “Cited passage:” text, and a status line says “Passage 2 of 3 in …”,
“Loading the document” or “Couldn't load the document”.

The notice is a group named by its sentence. When an answer is interrupted the status says why, once (“The
connection dropped before the answer finished.”), and the footer's status reads “Connection lost”, “Stopped before
it finished” or “Reached the length limit”. While the model is unavailable the label says “Waiting for Atlas” and the
status says “Atlas is busy right now.” once; the countdown in the notice updates silently, so it's read only when
people move to it.

## Content

- Put the person's question in `question`, as they asked it.
- Lead with the answer itself, then the details – the first sentence should stand on its own.
- Cite where a claim comes from, right after the claim; keep `[1]` out of the middle of a phrase.
- Leave a blank line before and after a list – a list item directly under a sentence is read as part of that
  paragraph.
- Give each source a short `name` people recognise (“Notion”, “Slack”) – it's the text on the chip – and a `snippet`
  with the passage the answer relies on.
- Offer follow-ups as full questions people would ask next, not topics.
- Leave the notice's sentence to the element unless you know more: a `message` such as “Your plan allows 4,000
  words per answer.” beats a generic one.
- Give `unavailable.retryAt` only when you'll really try again then, and name a `fallback` people would accept.
- Quote the passage the answer relies on, a sentence or two, and `highlight` the phrase that backs it. For the viewer
  the `quote` must appear in the document text as written (case and line breaks don't matter); sources quoting the same
  document share a `document` id.

## Do

- Set `onRegenerate` and return a promise, so a failure shows in the footer and Regenerate can be tried again.
- Give sources an `id` when the answer comes as `segments`, or when the page keeps `preview` or loads documents.
- Set `open-handled` (React: `openHandled`) and listen to `tc-open-source` when sources open in a side panel or need
  checking first.
- Use `loadDocument` for documents that are large or fetched on demand; it gets an AbortSignal for when the viewer
  closes first.
- Use `feedbackReasons` to ask about the problems you can act on.
- Pass `animate={false}` (React) or `animated = false` for answers loaded from history.
- In a conversation that puts `message-actions` under every reply, set `hide-actions` (React: `hideActions`) so the
  answer doesn't show a second row of the same actions.
- After `tc-stop`, set `interrupted = { reason: "stopped" }` if people may want to carry on.
- In React, own `interrupted` and `unavailable`: Continue and Retry call `onContinue` and `onRetry`, and the page
  clears the state when it asks again.
- On Continue, keep the text and stream the rest on after it: an `answer` that starts with the old one is written on,
  not started over.

## Don't

- Don't cite numbers that have no source – `[4]` with three sources is left out of the text.
- Don't put links in the answer text; it's plain text, and sources belong in the cards.
- Don't hide the sources to save space – the answer is only as trustworthy as what people can check.
- Don't throw away a cut-off answer and start over without asking – `interrupted` keeps it.
- Don't leave `unavailable` set once the model answers again – clear it, and the answer starts over.
- Don't put the whole page in `quote` – the passage is for the lines the answer rests on, not the article.
- Don't pass HTML as a document's text – it's shown as plain text, with blank lines starting paragraphs.

## Properties and events for passages

| Property / attribute | What it does |
|---|---|
| `segments` | The answer as sentences – `{ text, cite?: string[], paragraph?: boolean }` – used instead of `answer` |
| `sources[].id`, `.quote`, `.highlight`, `.date`, `.document` | Name a source; its passage, the words to mark, its date, the document it comes from |
| `preview` | The source whose passage is unfolded (its `id`, else its number; null: none) |
| `pagesRead` / `pages-read` | Pages read while searching, shown beside the source count |
| `openHandled` / `open-handled` | Open source fires `tc-open-source` and doesn't navigate |
| `actionLabel` / `action-label` | A button at the end of the last row that fires `tc-action` |
| `documents` | Each document's full text, by document id – turns on View in document |
| `loadDocument` | `(sourceId, signal) => Promise<string>` for documents fetched on demand |

| Event | Detail |
|---|---|
| `tc-preview-change` | `{ preview: string \| null }` – cancelable; prevented, `preview` stays |
| `tc-open-source` | `{ source }` – Open source, or a source card clicked |
| `tc-source-open` | `{ sourceId }` – View in document; cancelable, prevented the viewer stays closed |
| `tc-action` | null – the `actionLabel` button |

## Example

```html
<tc-ai-answer id="answer" question="Can I work from abroad for a few weeks?"></tc-ai-answer>

<script type="module">
  import "@adamstavely/trenchcoat/ai-answer";
  import "@adamstavely/trenchcoat/tokens.css";

  const answer = document.querySelector("#answer");
  answer.sources = [
    {
      title: "Remote work policy (2026)",
      name: "Notion",
      href: "https://www.notion.so",
      snippet: "Up to 30 working days a year.",
    },
  ];
  answer.followUps = ["How do I request manager approval?"];
  answer.answer = "Yes – for **up to 30 working days a year**, with your manager's approval [1].";
  answer.addEventListener("tc-follow-up", (e) => console.log(e.detail.question));

  // The connection dropped: keep the text, say why, offer Continue and Retry
  answer.interrupted = { reason: "network" };
  answer.addEventListener("tc-continue", () => {
    // The element clears `interrupted`; stream the rest on after the text so far
    answer.streaming = true;
  });

  // Or: the model is busy – try again in 40 seconds, or answer with another model now
  // answer.unavailable = { model: "Atlas", reason: "busy", retryAt: Date.now() + 40_000, fallback: "Nova" };
  answer.addEventListener("tc-retry", (e) => console.log("Ask again with", e.detail.model ?? "the same model"));
</script>
```

Passages – each sentence names its sources, a chip unfolds the quote, View in document opens the whole text:

```html
<tc-ai-answer id="cited" pages-read="14" action-label="Follow up"></tc-ai-answer>

<script type="module">
  const cited = document.querySelector("#cited");
  cited.sources = [
    {
      id: "edge",
      title: "Why edge caching cut our p95 latency in half",
      name: "Example Eng",
      href: "https://engineering.example.com/edge-caching",
      quote: "After moving product pages behind the edge cache, p95 latency dropped from 410 ms to 190 ms.",
      highlight: ["p95 latency dropped from 410 ms to 190 ms"],
    },
  ];
  cited.segments = [{ text: "The edge cache roughly halved p95 latency.", cite: ["edge"] }];
  // View in document: the full text, by document id (a source's `document`, else its id)
  cited.loadDocument = (sourceId, signal) => fetch(`/documents/${sourceId}.txt`, { signal }).then((r) => r.text());
  cited.addEventListener("tc-preview-change", (e) => console.log(e.detail.preview));
  cited.addEventListener("tc-source-open", (e) => console.log("viewing", e.detail.sourceId));
</script>
```

```tsx
import { AIAnswer, type AnswerSource } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const sources: AnswerSource[] = [
  {
    title: "Remote work policy (2026)",
    name: "Notion",
    href: "https://www.notion.so",
    snippet: "Up to 30 working days a year.",
  },
];

export function Answer({
  text,
  streaming,
  cutOff,
  busyUntil,
  onAskAgain,
}: {
  text: string;
  streaming: boolean;
  cutOff: boolean;
  busyUntil?: number;
  onAskAgain: (model?: string, keepText?: boolean) => void;
}) {
  return (
    <AIAnswer
      question="Can I work from abroad for a few weeks?"
      sources={sources}
      answer={text}
      streaming={streaming}
      followUps={["How do I request manager approval?"]}
      onFeedback={(value, reason) => console.log(value, reason)}
      interrupted={cutOff ? { reason: "network" } : null}
      unavailable={busyUntil ? { model: "Atlas", reason: "busy", retryAt: busyUntil, fallback: "Nova" } : null}
      onContinue={() => onAskAgain(undefined, true)}
      onRetry={(retry) => onAskAgain(retry.model)}
    />
  );
}

const cited: AnswerSource[] = [
  {
    id: "edge",
    title: "Why edge caching cut our p95 latency in half",
    name: "Example Eng",
    href: "https://engineering.example.com/edge-caching",
    quote: "After moving product pages behind the edge cache, p95 latency dropped from 410 ms to 190 ms.",
    highlight: ["p95 latency dropped from 410 ms to 190 ms"],
  },
];

export function CitedAnswer({ documents }: { documents: Record<string, string> }) {
  return (
    <AIAnswer
      sources={cited}
      answer=""
      segments={[{ text: "The edge cache roughly halved p95 latency.", cite: ["edge"] }]}
      pagesRead={14}
      documents={documents}
    />
  );
}
```
