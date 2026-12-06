---
pattern: list
status: new
related: data-table, text-details, verification-queue, world-map
---

## Overview

The records on file for a person, an account or a company, one row each – linked accounts, assets, identity
documents, ways to reach someone, places on record, a watchlist. Each row can show:
- an icon for its kind, or an avatar – a picture or initials, round for a person, square for an organisation;
- a title and a subtitle, such as “Banque Rhône · Lyon, France”;
- an identifier – a plate, an IBAN, an email, a phone number – masked until someone shows it;
- quiet meta (a type, a reference, a date) and a note;
- an amount, such as a balance or the volume flagged on it;
- a status pill – your own statuses, each a word, a mark and a tone;
- buttons: Show, Copy, your own actions and Open.

Around the rows, optionally:
- your groups, each with its own header and count;
- a strip of stats above the list;
- a total, or the counts by status, in the header;
- filter chips by status, a sort (by status or by title) and a limit with View all.

Showing an identifier works one row at a time and fires a cancelable event, so a page can ask for a reason or log it
first. With `selectable` the list becomes a single-select listbox instead: rows are picked, for example to show a place
on a map.

The domain lists it replaces – accounts, assets, documents, contact points, places and watchlists – are the same
element with different rows and options. The demo shows each as a preset.

## When to use

- The accounts, vehicles, devices or documents behind a case in a fraud or compliance review.
- The ways to reach someone, masked until needed, with Copy and a Call or Message action.
- Places on record, picked one at a time to show on a map such as `world-map`.
- A short watchlist of people or entities, most at risk first, with filters and View all.

## When not to use

- Hundreds of rows to sort by any column and filter freely – use `data-table`.
- The details of one entity, field by field – use `text-details`.
- A queue of items waiting for someone to check them – use `verification-queue`.

## Anatomy

1. **Stats** `.ui-rcl__stats` – the page's figures above the list
2. **Filters** `.ui-rcl__filters` – All and each status with rows, with counts
3. **Group** `.ui-rcl__group-head` – the group's name and how many rows it has
4. **Row** `.ui-rcl__row` – one record; an option when `selectable`
5. **Icon or avatar** `.ui-rcl__icon` `.ui-rcl__avatar` – what it is, or who
6. **Title** `.ui-rcl__title` – the title and subtitle
7. **Value** `.ui-rcl__value` – the identifier, masked until shown, with its label
8. **Note** `.ui-rcl__note` – one quiet line, tinted for a warning or danger status
9. **Amount** `.ui-rcl__amount` – a formatted amount and what it is
10. **Status** `.ui-rcl__pill` – the status as a tint, a mark and a word
11. **Show** `.ui-rcl__reveal` – shows or masks the value again
12. **Copy** `.ui-rcl__copy` – copies a shown value
13. **Action** `.ui-rcl__action` – one of your actions
14. **Open** `.ui-rcl__open` – opens the record
15. **View all** `.ui-rcl__all` – asks the page for the full list

## Looks

Standard is a white card on a gray tray, with the header on the tray above it and medium-weight titles. Clean is one
white card with the header as its first row. The pills, masking and buttons are the same in both. Below 520px of
width the amount and the status move under the title.

## Keyboard

By default the rows' buttons are one tab stop across every group; inside the list the arrows move between them.

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves to the same button in the previous or next row, across groups |
| ← / → | Moves between a row's buttons: Show, Copy, actions, Open |
| Home / End | Moves to the first or last row |
| Enter / Space | Presses the button |
| Tab | Leaves the list; the filter chips and View all are tab stops of their own |

With `selectable`, the rows themselves are one tab stop:

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves to the previous or next row |
| Home / End | Moves to the first or last row |
| Enter / Space | Picks the row, or clears it if it's picked |
| Escape | Clears the pick |

## Screen readers

The list is named by the heading; in groups, each group is a section named by its header, which reads its count,
“Vehicles, 2 assets”. A button list is described by “Up and down arrows move between rows, left and right between a
row's buttons”. A masked value reads its label and what's left, “Plate ending 1-KX, hidden” or “Email at example.com,
hidden”; a shown one reads in full. Show is a toggle button (`aria-pressed`) named with the value and the row, “Show
plate, Audi A6”; Copy, the actions and Open are named the same way, “Copy email, Primary”, “Open Audi A6”. With
`selectable` the list is a listbox of options with `aria-selected`; in groups, each group is its own listbox sharing
one tab stop and one pick. Showing, hiding, copying and picking are confirmed in a polite status message, “Audi A6
plate shown”, “Warehouse 7 selected”. Status pills read their word; marks, icons and avatars are hidden.

## Content

- Write the title the way people recognise the record: “Banque Rhône”, “iPhone 15 Pro”, “Passport”.
- Set `valueLabel` to what the value is – “Plate”, “IBAN”, “Email” – so a masked value still makes sense.
- Pick `mask` by the value: `iban` keeps the country and check digits, `email` the domain, `phone` the last two
  digits, `address` the town; `tail`, the default, keeps the last four characters.
- Keep meta short: a type, a reference, a date in words.
- Give your statuses in `statuses`, in the order `sort="status"` should use: `{ critical: { label: "Critical", tone:
  "danger" }, … }`.
- Set `noun` (and `nouns` when it isn't just an “s”) so the total reads “4 accounts”.

## Do

- Keep `masked` on wherever identifiers are personal data, and log reveals from `tc-revealed-change`.
- Keep each list to one kind of record, and each group short.
- Use `selectable` with a map or a detail panel that shows the pick.

## Don't

- Don't put a full identifier in `meta` or `note`; that defeats the masking.
- Don't use tones for anything but the record's status.
- Don't mix buttons and selection: a `selectable` list has no row buttons.

## Example

```html
<tc-record-list id="assets" heading="Assets" noun="asset"></tc-record-list>

<script type="module">
  import "@adamstavely/trenchcoat/record-list";
  import "@adamstavely/trenchcoat/tokens.css";

  const list = document.querySelector("#assets");
  list.groups = [{ id: "vehicles", label: "Vehicles" }, { id: "devices", label: "Devices" }];
  list.records = [
    { id: "v1", group: "vehicles", icon: "car", title: "Audi A6 Avant", value: "AB-441-KX", valueLabel: "Plate", status: "confirmed" },
    { id: "d1", group: "devices", icon: "laptop", title: "MacBook Pro 14", value: "C02FK3QXMD6T", valueLabel: "Serial", status: "flagged" },
  ];
  list.addEventListener("tc-revealed-change", (e) => console.log("revealed", e.detail.id));
  list.addEventListener("tc-open", (e) => console.log("open", e.detail.id));
</script>
```

```tsx
import { RecordList, type RecordItem } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const accounts: RecordItem[] = [
  { id: "a1", icon: "bank-card", title: "Banque Rhône", subtitle: "Lyon, France", value: "FR7630006000011234567890189", valueLabel: "IBAN", mask: "iban", amount: { value: 298000, label: "Flagged · 90 days" }, status: "flagged" },
  { id: "a2", icon: "bank-card", title: "Crédit Saône", value: "FR7614508000400556677881234", valueLabel: "IBAN", mask: "iban", status: "active" },
];

export function Accounts() {
  return (
    <RecordList
      title="Linked accounts"
      noun="account"
      openLabel="View"
      records={accounts}
      stats={[{ id: "vol", label: "Flagged volume", value: "€428K", detail: "last 90 days" }]}
      onOpen={(record) => console.log(record.id)}
      onRevealedChange={(ids) => console.log(ids)}
    />
  );
}
```
