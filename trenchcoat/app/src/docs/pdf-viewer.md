---
pattern: toolbar
status: new
related: extraction-review, citation-sections, evidence-list, claim-answer
---

## Overview

A document with the passages an answer cites highlighted on its pages, so people can read a claim in its context
rather than take the answer's word for it. Pages are images (a rendered PDF page, a scan) or plain text, shown one at
a time or as one continuous scroll. A toolbar turns pages ("Page 4 of 12", Previous, Next and a field to jump to a
page) and zooms (fit to width, 100 %, in and out); a rail of thumbnails shows every page and how many passages it
holds. The cited passages are listed beside the page ("3 cited passages"): picking one goes to its page and scrolls
it into view, boxed on an image page and marked on a text page.

## When to use

- Showing the source behind a cited answer – the report, contract or paper the citation points at.
- When people need to see the words around a quote to judge it, not only the quote.
- Reviewing several passages in one long document, one after another.

## When not to use

- Checking values a model pulled out of a document, field by field – use `extraction-review`.
- Listing sources without opening them – use `evidence-list` or `citation-sections`.
- An answer with its claims and their support side by side – use `claim-answer`, and open this from a claim.

## Anatomy

1. **Thumbnails** `.ui-pdfv__thumbs` – every page, the current one outlined, with a count of the passages on it; hidden below 640 px
2. **Toolbar** `.ui-pdfv__bar` – Previous, the page field and "of 12", Next, then Zoom out, Fit / the zoom level, Zoom in
3. **Page view** `.ui-pdfv__view` – the page (or every page, in scroll mode) in a scrolling well
4. **Passage box** `.ui-pdfv__box` – a passage on an image page, numbered; the picked one is filled and labelled
5. **Passage mark** `.ui-pdfv__mark` – a passage on a text page, marked in its tone
6. **Passages list** `.ui-pdfv__list` – "3 cited passages": number, label, page and the quote; below the page at narrow widths

## Looks

Standard puts the heading on the gray tray above a white card holding the thumbnails, the page and the list. Clean
is one white card with hairline dividers between the rail, the page and the list, and a quieter page well.

## Keyboard

| Key | What it does |
|---|---|
| Page Down / Page Up | Next or previous page, from anywhere in the viewer |
| + / − | Zooms in or out a step (50 % to 200 %) |
| ↑ / ↓ | Moves between passages in the list, or pages in the thumbnails |
| Home / End | First or last passage, or first or last page |
| Enter or Space | Picks the passage or page |
| Enter (in the page field) | Goes to the page typed |
| Arrow keys (in the page view) | Scroll the page |

The thumbnails and the list are one tab stop each; the page view is its own tab stop so it can be scrolled.

## Screen readers

The toolbar is a `toolbar` named "Page and zoom". The page field is labelled "Page" and described by "of 12"; the
Fit button is a toggle (`aria-pressed`) that reads "Fit to width, now 125%". The thumbnails are a `nav` named
"Pages", the current page's button has `aria-current="page"` and reads its passage count ("4, 2 cited"). The page
view is a region named "Annual Report 2025, page 4 of 12"; each page image takes its `alt` and a text page is a
`document`. A marked passage starts with "Passage 2:", so it's found when reading the page; the boxes on image pages
are hidden, since the list carries the same passages. The list is a heading and an ordered list of buttons, the
picked one with `aria-current`. A status region says what changed: "Page 5 of 12", "Zoom 150%", "Passage 2 of 3:
Grant income, page 3".

## Content

- Give each passage a short `label` – "Grant income", "Carbon storage" – and the `quote`, so the list reads without the page.
- Write `alt` for image pages that says what's on them; the default is only "Page 3 of <source>".
- Set `source` to the file name, so people know which document they're in.
- Use tones to mean something across the list – supports, contradicts, context – and say so nearby.

## Do

- Open the viewer at the passage that was clicked: set `active-highlight` and the page follows.
- Keep `highlights` in step with the answer – a passage that's no longer cited shouldn't stay marked.
- Use scroll mode for short documents people read through; page mode for long ones they jump around.

## Don't

- Don't render whole PDFs into the element up front – pass page images as they're needed, or a few pages around the passage.
- Don't put the quote in `quote` with different spacing or punctuation from the page text – it's matched exactly as written.
- Don't show passages without a page – a citation people can't open isn't one.

## Example

```html
<tc-pdf-viewer id="report" heading="Annual Report 2025" source="annual-report-2025.pdf"></tc-pdf-viewer>

<script type="module">
  import "@adamstavely/trenchcoat/pdf-viewer";
  import "@adamstavely/trenchcoat/tokens.css";

  const viewer = document.querySelector("#report");
  viewer.pages = [
    { src: "/reports/2025/p1.png", width: 1240, height: 1754, alt: "Cover" },
    { text: "Director's review\n\nRestored salt marsh stored 41% more carbon per hectare.", width: 1240, height: 1754 },
  ];
  viewer.highlights = [
    { id: "carbon", page: 2, label: "Carbon storage", quote: "41% more carbon per hectare" },
    { id: "cover", page: 1, label: "Title", rects: [{ x: 100, y: 600, w: 700, h: 120 }] },
  ];
  viewer.activeHighlight = "carbon";
  viewer.addEventListener("tc-page-change", (e) => console.log("page", e.detail.page));
</script>
```

```tsx
import { useState } from "react";
import { PdfViewer, type PdfHighlight, type PdfPage } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function CitedSource({ pages, highlights, cited }: { pages: PdfPage[]; highlights: PdfHighlight[]; cited: string }) {
  const [active, setActive] = useState<string | null>(cited);
  return (
    <PdfViewer
      title="Annual Report 2025"
      source="annual-report-2025.pdf"
      pages={pages}
      highlights={highlights}
      activeHighlight={active}
      onActiveHighlightChange={setActive}
    />
  );
}
```
