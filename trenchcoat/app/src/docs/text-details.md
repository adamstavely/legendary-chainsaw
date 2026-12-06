---
pattern: disclosure
status: new
related: person-hovercard, person-links, geo-location, pr-link
---

## Overview

Text worth a second look – a hand-over note, an incident report, a reading list, a maintenance notice, a model's
answer – with everything a reader might want to know more about found, checked and marked. Hover one for a moment,
focus it or right-click it, and a card shows what it is, with Copy and whatever your app knows about it. One element
covers every kind, so a passage that mentions an address, a CVE, a place and a time is still one element.

| Kinds | Found | Its card |
|---|---|---|
| `email`, `phone`, `url`, `handle` | addresses; international ("+44 20 7946 0958") and national ten- or eleven-digit numbers; http(s) and bare "www." links; "@name" and "@name@server" | mailbox and domain with Write email; country and Call; site, path and an http warning with Open; a handle's server; the app's name, picture, summary, fields and links |
| `doi`, `ip`, `hash`, `cve`, `tracking` | DOIs; IPv4 and IPv6 (with a /prefix); MD5, SHA-1, SHA-256 and SHA-512 hashes; CVE ids; UPS "1Z…" numbers and numbers after a carrier's name | the normalised value with Copy; prefix and doi.org; version, range and size; algorithm; year and NVD links; carrier; the app's title, severity chip, status, owner and network |
| `coordinate` | decimal pairs, decimals with hemispheres, degrees-minutes-seconds | the app's place (name, kind, address, elevation, time zone, picture), decimal and DMS with Copy, "Open in" mapping links and a map behind Show map |
| `isbn` | valid ISBN-10s and ISBN-13s, compact or hyphenated, with or without "ISBN" | the app's book (cover, title, authors, publisher, year, pages) and both forms with Copy |
| `time` | times with a zone: "06:00 UTC", "9 am ET", "14:00 GMT+1", ISO stamps, ranges | a tooltip: the time in the reader's zone, and the day when it differs – nothing to look up |

Lookalikes stay plain text: dates, version numbers, prices, ids, card numbers, numbers that fail a check digit, times
without a zone.

## Using it in an app

- **Wrap the text you already show.** Pass plain text as `text`; the component finds everything itself.
- **Hand it what you know.** `resolve(kind, value, signal, match)` looks a match up – a staff directory, threat intel,
  a geocoder, a catalogue – and returns the details for its kind, or null. It's only asked when a card opens, and the
  answer is cached by kind and value. The value is the normalised form: an address with its domain in lower case, a
  number's digits, an IPv6 address compressed, a CVE in upper case, "latitude,longitude" for a place, the ISBN-13.
- **Or answer the event.** `tc-lookup` fires first with `{ kind, value, text, match, signal, respondWith }` and is
  cancelable: call `respondWith(details | promise)`, or prevent it without answering for "nothing more known".
- **Pick the kinds.** `kinds` limits what's marked – all of them by default; only links in a chat, only identifiers in
  a log, only `time` in a notice.

## When to use

- Notes, tickets and reports where readers want to know who an address belongs to, what an IP address is, where a
  position is or when a time falls for them, without leaving the page.
- Model answers that cite links, DOIs, places or books, so a reader can check them before opening anything.
- Anywhere people copy values out of text into another tool.

## When not to use

- A person's contact details as the main content – use `person-links` or `person-hovercard`.
- One known place to show on a map – use `geo-location`.
- A link to one pull request – use `pr-link`.

## Anatomy

1. **Text** `.ui-txd__text` – the passage, shown as written
2. **Marks** `.ui-txd__mark` – something found in the text, focusable; `data-kind` says which kind
3. **Card** `.ui-txd__pop` – opened by hover, focus or right-click; `data-kind` and `data-family` say what it's for,
   `data-status` whether it's loading, done, empty or failed. A time's is a small tooltip above the mark.

Inside the card, each kind draws its own parts – a header with the kind and value, facts that follow from the value,
what the app knows (or loading, an error with Retry, or "Nothing more known."), Copy, and links or actions.

## Looks

Standard tints each mark with a soft accent fill and a solid underline, and gives the kind a tinted icon. Clean marks
with a dotted underline only and frames the icon with a hairline. Identifiers are set in the monospace face; times
get a dotted underline in both looks. The card is the shared floating surface. A page can set `--tc-txd-map-h` for
the map's height.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Onto a mark: opens its card (unless `trigger` is "contextmenu"). On a mark with its card open: into the card; from the card's last control, on to the next mark |
| Shift + Tab | From the card's first control, back to its mark |
| Enter / Space | On a mark: opens its card and moves focus into it |
| Menu key / Shift + F10 | On a mark: opens its card and moves focus into it, in place of the browser's menu |
| Escape | Closes the card; focus goes back to its mark |

A time's tooltip opens on focus and hover whatever `trigger` says, and has nothing inside to reach.

## Screen readers

Each mark is a button named by the text as written and described by its kind – "Email address details. Tab moves into
them" – with `aria-haspopup="dialog"` and `aria-expanded`. The card is a non-modal `dialog` named by its kind and value
("CVE CVE-2026-0001"), by the place or book it found, or "Place details for …" / "Book details for ISBN …", and is
`aria-busy` while loading. A time is a focusable `<time datetime>` described by the words its tooltip shows ("Your
local time: 1:00 AM EST, Saturday, November 7, the day before"), so nothing has to open. A polite status region
announces what the app returned, "Nothing more known.", "Couldn't load the details." and "Copied …".

## Content

- `text` is plain text, shown as written with its line breaks.
- Answers depend on the kind: `{ name, summary, avatar, fields, links }` for contact details;
  `{ title, summary, severity, score, status, owner, asn, fields, links }` for identifiers; `{ name, kind, address,
  description, elevation, timezone, image }` for a place; `{ title, subtitle, authors, publisher, year, pages, cover }`
  for a book. Links must be http(s), mailto: or tel: (anything else is dropped).
- Rename kinds with `kindLabels`, the time tooltip's words with `timeLabels`, and the messages with `not-found-text`
  and `error-text`.
- Times without a date fall on `date` ("YYYY-MM-DD"), or on today in the zone they're written in; `time-zone` and
  `locale` set the reader's zone and language.
- Coordinates: `precision`, `zoom`, `providers` (the "Open in" links) and `embed` / `embed-src` (the map).

## Do

- Pass the `signal` on to your lookup, so it stops when the component leaves the page.
- Return null for things you know nothing about; throw only when the lookup itself failed, so people get Retry.
- Use `trigger="contextmenu"` in dense text, such as a log, where hover cards would get in the way.

## Don't

- Don't mark the text yourself – the component checks what it finds, so dates and ids aren't presented as numbers.
- Don't look everything up on load; the component asks only when a card opens, and caches the answer.
- Don't nest two of these over the same text – one element takes every kind; narrow it with `kinds`.

## Example

```html
<tc-text-details id="note"></tc-text-details>

<script type="module">
  import "@adamstavely/trenchcoat/text-details";
  import "@adamstavely/trenchcoat/tokens.css";

  const note = document.querySelector("#note");
  note.text = "Lead: priya.natarajan@example.org. CVE-2026-0001 hit 192.0.2.44 at 06:00 UTC, near 57.0412, -3.6127.";
  note.resolve = async (kind, value, signal) => {
    const res = await fetch(`/api/lookup?kind=${kind}&value=${encodeURIComponent(value)}`, { signal });
    return res.status === 404 ? null : res.json();
  };
  note.addEventListener("tc-copy", (e) => console.log("copied", e.detail.kind, e.detail.text));
</script>
```

```tsx
import { TextDetails, type TextDetailsInfo } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const known: Record<string, TextDetailsInfo> = {
  "email:priya.natarajan@example.org": { name: "Priya Natarajan", summary: "Security operations lead" },
  "cve:CVE-2026-0001": { title: "Heap overflow in the badge reader firmware", severity: "critical" },
};

export function HandOver() {
  return (
    <TextDetails
      text="Lead: priya.natarajan@example.org. CVE-2026-0001 was exploited at 06:00 UTC."
      date="2026-11-08"
      resolve={(kind, value) => known[`${kind}:${value}`] ?? null}
      onCopy={(text) => console.log("copied", text)}
    />
  );
}
```
