---
pattern: none
status: new
related: ai-answer, code-block, chat-composer, ai-summary
---

## Overview

Markdown an assistant writes, rendered as prose while it streams in. It covers what models actually produce:
headings, paragraphs, **strong**, *emphasis*, ~~strikethrough~~, inline `code`, links, images, ordered, unordered and
task lists (nested by indent), blockquotes, tables with column alignment, rules and fenced code – drawn by
[Code Block](#/code-block), with its language, colours and Copy.

`content` can grow every frame. Only the last block is parsed and rendered again; every block before it has settled
and is kept as it is. Nothing half-typed flashes: an unclosed `**` stays the two characters it is until its closer
arrives, and a fence that isn't closed yet is an open code block with its caret. While `streaming`, a caret blinks at
the end of the text. Raw HTML is never injected – `<b>` shows as the text "<b>".

## When to use

- An assistant's answer or a model's output that's written in Markdown.
- A README, a changelog entry or a note an agent wrote, shown inside the page's own card.
- Any Markdown that streams in and has to stay readable while it does.

## When not to use

- An answer with numbered citations and a source list – use `ai-answer`.
- Code on its own – use `code-block`.
- Text people edit – this renders; it isn't an editor.

## Anatomy

1. **Body** `.ui-md__body` – the rendered blocks; `aria-busy` while streaming
2. **Heading** `.ui-md__h` – `#` to `######`, moved down by `heading-offset`
3. **Paragraph** `.ui-md__p`
4. **List** `.ui-md__list` – ordered, unordered or tasks; each `.ui-md__item`
5. **Task checkbox** `.ui-md__check` – read-only, with "Done" or "Not done" read before the item
6. **Quote** `.ui-md__quote`
7. **Table** `.ui-md__table` inside `.ui-md__table-wrap`, which scrolls sideways when it's wider than the text
8. **Code** `.ui-md__code` – a `tc-code-block`; inline code is `.ui-md__code-inline`
9. **Link** `.ui-md__link`
10. **Caret** `.ui-md__caret` – while streaming

## Looks

Frameless in both looks – it's prose for the page's own card or chat bubble. Standard sets headings in the semibold
weight, Clean in the look's strong weight. Component tokens: `--tc-md-quote-bar` (the quote's bar, 3 px) and
`--tc-md-check` (the task checkbox, 14 px).

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the links, the code blocks' buttons and any table that scrolls |
| ← / → | Scroll a focused table that's wider than the text |
| Enter | Follows the focused link |

## Screen readers

Headings, lists, quotes and tables are the real HTML elements, so their structure is read as it is. Links that open in
a new tab say so ("(opens in a new tab)"). A task item's checkbox is disabled and read with "Done:" or "Not done:"
and the item's text. A table that scrolls becomes a region named "Table" that takes focus. While `streaming`, the body
is `aria-busy`, so screen readers wait for the answer to settle before reading it.

## Content

- Pass the Markdown as the model wrote it; don't pre-render it to HTML.
- Use `heading-offset="1"` (or 2) when the Markdown sits under the page's own headings, so `#` doesn't become a second h1.
- Turn on `breaks` for chat, where a single newline means a new line.
- Images need alt text in the Markdown (`![Sites by region](map.png)`); without it the image is treated as decoration.

## Do

- Set `streaming` while text arrives and clear it when the answer is done.
- Handle `tc-link-click` to route internal links inside the app.

## Don't

- Don't pass HTML and expect it to render – it shows as text, by design.
- Don't re-create the element per token; set `content` to the longer string.

## Example

```html
<tc-markdown id="answer" heading-offset="1"></tc-markdown>

<script type="module">
  import "@adamstavely/trenchcoat/markdown";
  import "@adamstavely/trenchcoat/tokens.css";

  const el = document.querySelector("#answer");
  el.content = "## Why the import stopped\n\nRow **1,204** has nine columns.\n\n- [x] Found the row\n- [ ] Re-ran the import";
  el.addEventListener("tc-link-click", (e) => console.log("Link", e.detail.href));
</script>
```

```tsx
import { Markdown } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Answer({ text, done, navigate }: { text: string; done: boolean; navigate: (href: string) => void }) {
  return (
    <Markdown
      content={text}
      streaming={!done}
      headingOffset={1}
      onLinkClick={(link) => {
        if (link.external) return;
        navigate(link.href);
        return false;
      }}
    />
  );
}
```
