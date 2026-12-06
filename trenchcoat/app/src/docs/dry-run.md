---
pattern: disclosure
status: new
related: approval-card, policy-simulator, diff-table, change-impact, agent-ledger
---

## Overview

What an action would do, shown before anything happens. The effects of a simulated run are grouped by kind –
creates, updates, deletes, sends, notifications and charges – each group with its count. An effect with more to show
opens: a text before and after as a small diff, the fields an update changes as a table, a charge as a receipt.
Warnings sit above the list ("2 of the owners are outside your organisation"), a totals line below it ("7 changes ·
4,437 records · $18.40 charged"), and then Cancel, Edit and Run for real.

`status` says where it stands: `simulating` shows a skeleton, `ready` the effects with "Dry run – nothing has changed
yet", `failed` the simulation's `error` with Re-run simulation, and `ran` the same effects as a record of what was
done. Run for real fires a cancelable `tc-run` and runs `onRun`; a promise shows "Running…", a rejection says nothing
changed and Run can be pressed again, and success turns the status to `ran`.

## When to use

- Before an agent or a bulk tool changes many things at once – archiving, migrating, sending, charging.
- As the preview step of an approval: show the dry run, then approve the real run.

## When not to use

- A single request to approve with a risk and a preview – use [Approval Card](#/approval-card).
- Testing whether a policy would allow an action, without running it – use [Policy Simulator](#/policy-simulator).
- Reviewing cell-by-cell edits to a table – use [Diff Table](#/diff-table).
- What already happened, after the fact – use [Agent Ledger](#/agent-ledger).

## Anatomy

1. **Status** `.ui-dry__pill` – Simulating, Dry run, Failed or Done, in the header
2. **Banner** `.ui-dry__banner` – "Dry run – nothing has changed yet", or "Done – these changes were made"
3. **Warnings** `.ui-dry__warnings` – things to know before running it
4. **Group** `.ui-dry__group` – one kind of effect, with its mark, name and count
5. **Effect** `.ui-dry__row` – what it acts on, a short line, and its records or amount; opens when it has more
6. **Detail** `.ui-dry__detail` – the diff, the field table or the receipt
7. **Totals** `.ui-dry__totals` – changes, records and the total charged
8. **Footer** `.ui-dry__foot` – when it was simulated, Re-run simulation, and Cancel, Edit and Run for real

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
Each kind has its own mark as well as a tone – a plus for creates, a pencil for updates, a bin for deletes – and the
diff's lines start with − and +, so nothing relies on colour. Narrow, the buttons fill the row and an effect's records
drop under its name.

`--tc-dry-spin` sets the speed of the Simulating spinner.

## Keyboard

| Key | Does |
| --- | --- |
| ↑ / ↓ | Moves between the effects that open |
| Home / End | Goes to the first or last of them |
| Enter / Space | Opens or closes the effect |
| Tab | From the effects to Re-run simulation, Cancel, Edit and Run for real |

## Screen readers

- Each group is a `section` named by its heading ("Deletes 2"); the effects are a list.
- An effect that opens is a button with `aria-expanded`, controlling its detail. The diff's lines start with "Before:"
  and "After:"; the field table has column and row headers.
- Warnings start with "Warning:". The card is `aria-busy` while simulating, and a polite status line says "Running…",
  "Couldn't run it…" and "Done – these changes were made."

## Content

- Name the action in the heading the way people asked for it ("Archive the 2019 coastal survey").
- Make `target` the thing itself – a file, a record, a recipient – and `summary` what happens to it.
- Give `count` for effects on many records, so the totals say how much is affected.
- Write warnings as facts with a number in them, not as advice.

## Do

- Run the real action from the same effects people saw – pass them to your runner from `tc-run`'s detail.
- Re-simulate when the inputs change, and set `simulatedAt` so people know how fresh it is.

## Don't

- Show a dry run that leaves effects out – people will read it as complete.
- Run anything before Run for real is pressed.

## Example

```html
<tc-dry-run heading="Archive the 2019 coastal survey" description="Requested by the data-stewardship agent"></tc-dry-run>
<script type="module">
  const run = document.querySelector("tc-dry-run");
  run.effects = [
    { id: "copy", kind: "create", target: "archive/2019/coastal-survey.tar.gz", summary: "A compressed copy, 2.4 GB" },
    { id: "rows", kind: "delete", target: "survey-2019-coastal.csv", summary: "Removed from the active catalogue", count: 4120 },
    { id: "cost", kind: "charge", target: "Cold storage for 25 years", amount: 18.4 },
  ];
  run.warnings = ["Archived datasets take up to 12 hours to restore."];
  run.onRun = () => fetch("/api/archive", { method: "POST" }).then((r) => { if (!r.ok) throw new Error(); });
</script>
```

```tsx
import { useState } from "react";
import { DryRun, type DryRunEffect, type DryRunStatus } from "@adamstavely/trenchcoat/react";

export function ArchivePreview({ effects, archive }: { effects: DryRunEffect[]; archive: () => Promise<void> }) {
  const [status, setStatus] = useState<DryRunStatus>("ready");
  return (
    <DryRun
      title="Archive the 2019 coastal survey"
      effects={effects}
      status={status}
      onStatusChange={setStatus}
      onRun={() => archive()}
      onDismiss={() => console.log("Cancelled")}
    />
  );
}
```
