---
pattern: toolbar
status: new
related: query-builder, ai-search, data-table, facet-sidebar, saved-views
---

## Overview

Filtering by describing what you want. Type "open coastal grants over $50,000 about dunes" and press Enter: the page
reads the words into filters, shown as chips – "Status is Open", "Programme is Coastal resilience", "Amount > $50,000",
"contains “dunes”". A line says what the words were read as, with **Search as text instead** to go back to a plain
search.

- Each chip opens an editor below the row – field, condition and value, from the page's `fields` – with Apply, Remove
  and Cancel.
- × or Delete removes a chip, **Clear all** removes them all, **Add filter** starts a new one by hand.
- Words the reader couldn't place stay as a free-text chip, so nothing typed is lost.

The page reads the words in one of two ways:

- set `parser`, an async function given the words, an `AbortSignal` and the current filters to build on. The element
  shows Reading… and, if the promise rejects, an error with **Try again**;
- or answer `tc-parse` yourself: call `preventDefault()`, set `pending` while you work, then set `filters` (and
  `interpreted`).

With neither, the words become one free-text chip.

## When to use

- Above a table or list where people know what they want but not the field names – a model turns their words into
  structured filters they can check and adjust.
- Where filters should stay visible and editable after a natural-language search.

## When not to use

- Building nested AND/OR conditions by hand – use [Query Builder](#/query-builder).
- A search box that answers with results and AI summaries – use [AI Search](#/ai-search).
- Fixed facets with counts down the side of a results page – use [Facet Sidebar](#/facet-sidebar).

## Anatomy

1. **Words** `.ui-nlf__input` – the description, read on Enter
2. **Filter** `.ui-nlf__go` – reads the words; says Reading… while the parser works
3. **Interpreted line** `.ui-nlf__interp` – the words the chips came from, with Search as text instead
4. **Chips** `.ui-nlf__toolbar` – one `.ui-nlf__chip` per filter, then Add filter and Clear all
5. **Free-text chip** `.ui-nlf__chip[data-free]` – words that didn't become a field: "contains “dunes”"
6. **Editor** `.ui-nlf__editor` – field, condition and value for one chip, with Apply, Remove and Cancel
7. **Error** `.ui-nlf__error` – when the parser rejects, with Try again

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
Field chips use the accent tint; free-text chips are neutral, so people see which words became structure. The editor
opens in a sunken well under the chips, its three controls in a row – stacked when narrow.

## Keyboard

| Key | Does |
| --- | --- |
| Enter (in the words) | Reads them into filters |
| Tab | Words, Filter, then the chips – one tab stop – then the editor when it's open |
| ← / → / Home / End (on the chips) | Moves between chips, Add filter and Clear all |
| Enter / Space (on a chip) | Opens its editor; again closes it |
| Delete / Backspace (on a chip) | Removes it |
| Enter (in the value) | Applies the editor |
| Esc (in the editor) | Cancels and returns to the chip |

## Screen readers

- The words are a labelled search field in a `search` landmark; it's `aria-busy` while the parser works.
- The chips are a `toolbar` named with the count ("Grant applications: 5 filters"). Each chip is a button named by its
  words, with `aria-expanded` and `aria-controls` pointing at the editor; its × is named "Remove Status is Open".
- The editor is a group named "Edit filter: Amount > $50,000"; its field and condition are labelled selects.
- A polite status line announces "Reading…", "5 filters", "Removed: Status is Open" and "Filters cleared".

## Content

- Name fields as people say them: "Lead researcher", not `lead_pi_id`.
- Give number fields a `prefix` or `suffix` ($, %, pages) so chips read naturally.
- Keep words the reader can't place as a free-text chip rather than dropping them.

## Do

- Pass the current filters to your parser so "only the funded ones" can refine what's there.
- Show the results' count next to the chips, so people see what each filter does.

## Don't

- Apply filters the person can't see or undo – every filter is a chip.
- Hide the words that were interpreted: the line lets people check the reading and go back to text.

## Example

```html
<tc-nl-filter heading="Grant applications"></tc-nl-filter>
<script type="module">
  const filter = document.querySelector("tc-nl-filter");
  filter.fields = [
    { id: "status", label: "Status", type: "enum", options: [{ value: "open", label: "Open" }, { value: "funded", label: "Funded" }] },
    { id: "amount", label: "Amount", type: "number", prefix: "$" },
    { id: "updated", label: "Updated", type: "date" },
  ];
  filter.parser = async (words, signal, current) => {
    const res = await fetch("/api/parse-filters", { method: "POST", body: JSON.stringify({ words, current }), signal });
    return res.json(); // [{ id, field, op, value }]
  };
  filter.addEventListener("tc-filters-change", (e) => console.log(e.detail.reason, e.detail.filters));
</script>
```

```tsx
import { useState } from "react";
import { NlFilter, type NlFilterField, type NlFilterItem, type NlFilterParser } from "@adamstavely/trenchcoat/react";

const fields: NlFilterField[] = [
  { id: "status", label: "Status", type: "enum", options: [{ value: "open", label: "Open" }, { value: "funded", label: "Funded" }] },
  { id: "amount", label: "Amount", type: "number", prefix: "$" },
];

const parse: NlFilterParser = async (words, signal, current) => {
  const res = await fetch("/api/parse-filters", { method: "POST", body: JSON.stringify({ words, current }), signal });
  return (await res.json()) as NlFilterItem[];
};

export function GrantFilter() {
  const [filters, setFilters] = useState<NlFilterItem[]>([]);
  return <NlFilter title="Grant applications" fields={fields} filters={filters} onFiltersChange={setFilters} parse={parse} />;
}
```
