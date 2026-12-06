---
pattern: listbox
status: stable
related: parallel-attempts
---

## Overview

One agent hands a big job to many workers, and every task is a cell on a grid that fills in as they get through
it. Cells are tinted by state – queued, running with a sweeping shine, retrying, done, failed – and the bar on top
counts what is done, what it cost and the time left. Pointing at a cell, or moving to it with the arrow keys, shows
the task's details; the counts under the grid filter it to one state, and failed tasks can be sent again together.
Once the job ends with tasks that didn't finish, it says so in words – "34 of 40 finished · 6 didn't" – and lists the
failed and skipped tasks grouped by reason, biggest group first, each failed one with its own Retry. With `findings`, a
feed under the grid shows what the workers found along the way, newest first, with severity in words and a mark.
People see the shape of a large run at once and can still find the one task that went wrong.

## When to use

- Batch jobs an agent splits into dozens to thousands of similar tasks: enriching leads, tagging documents,
  checking pages.
- Showing progress, failures and cost of a run while it goes on, and what to retry when it ends.
- A bulk run that partly finished: what can be used now, and why the rest didn't finish.
- Several workers checking something – a document, a dataset, a change – with what they find as it arrives.

## When not to use

- A few attempts at the same task, compared side by side – use `parallel-attempts`.

## Anatomy

1. **Header** `.tc-head` – the icon, the title, the job, done of total, the cost and the time left
2. **Grid** `.ui-fog__grid` – every task as a cell, tinted by its state
3. **Cell** `.ui-fog__cell` – one task; hover, focus or click shows its details
4. **Details** `.ui-fog__tip` – the task's label and state, worker, time, cost, attempts, and its result or error
5. **Counts** `.ui-fog__legend` – done, running, retrying and failed; each one filters the grid
6. **Retry failed** `.ui-fog__retry` – sends the failed tasks again, while some have failed
7. **Outcome** `.ui-fog__outcome` – once the job has ended with tasks that didn't finish: the `.ui-fog__headline`, then
   a `.ui-fog__group-toggle` per `.ui-fog__reason`, each with its `.ui-fog__item`s and their `.ui-fog__item-retry`
8. **Findings** `.ui-fog__findings` – `.ui-fog__totals` by severity, and the `.ui-fog__feed` of `.ui-fog__finding`s,
   each with its `.ui-fog__severity` and, opened, its `.ui-fog__finding-detail`

## Looks

Standard puts the header on the gray tray above the grid's white card, with the counts and Retry on the tray under it.
Clean has no tray: one white card, the header as its first row, then the grid with the counts as a quiet line under
it. The cells, states and keys are the same in both. The outcome and the findings sit in the card under the grid –
in Standard each behind a hairline. Skipped tasks are faint cells with a dash.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves into the grid – on the kept task, or the first – and on to the counts and Retry failed |
| ← / → / ↑ / ↓ | Moves from cell to cell, row by row; the details follow |
| Home / End | Moves to the first or last task |
| Enter / Space | Keeps the task's details open, or lets them go |
| Escape | Closes the details and lets go of the kept task; with the pointer on a cell, hides its details |

The findings are one tab stop: ↑ ↓ move between them, Home / End go to the ends, Enter or Space opens or closes one, and
Escape closes it. The outcome's reason groups are buttons in the tab order; Enter or Space opens or closes one.

## Screen readers

The grid is a listbox named with the number of tasks and how to use it (“140 tasks – arrow keys move, Enter keeps the
details”), with the active cell given by `aria-activedescendant` and the details as its description. Each cell is an
option named with its label and state (“northwind.io, failed”); the kept task is `aria-selected`. The counts are
toggle buttons in a group named “Show only”. A polite live region reports progress in steps of ten percent (“40% of
140 tasks done.”) and then the result (“Finished: 132 done, 8 failed, $1.84.”). If Retry failed fails, an alert says
“Couldn't retry the failed tasks.”

The outcome is a section named by its headline; each reason group is a button with `aria-expanded`, and each task's
Retry is named with the task (“Retry Case 4”). Each finding is a button with `aria-expanded`; its severity is a word as
well as a shape and a colour. The totals are a list named “Found so far”. A polite `role="status"` announces findings
that arrive – one by its title and severity, several as a count – never the ones there at the start.

## Content

- Label tasks with the thing they work on, as short as it can be: a domain, a file name, an id people recognise.
- Write `error` as what went wrong, in a few words – “Site blocked the crawler”, not a stack trace.
- Write `result` as one line of what came out: “Found 3 contacts”.
- Name `job` with a verb and the number: “Enrich 240 leads”.
- Give `reason` in a few plain words – “Timed out”, “Couldn't open the file” – and reuse the same words for the same
  cause, since the outcome groups by it. Without it, tasks group by `error`. With both, the error shows under the task.
- Mark tasks that were left out on purpose `skipped` (a duplicate, already done); they count as settled, and Retry
  failed leaves them out.
- Write a finding's `title` as what's wrong, in a line, and keep the evidence for `detail`. Give `task` so keeping that
  task's cell scopes the feed to it, and `at` on the tasks' clock so the newest come first with how long ago.

## Do

- Pass `workers` so the time left counts what really runs at once.
- Set `onRetry` when failed tasks can be run again; return a promise so the button waits while it runs.
- Pass `elapsed` from the job's own clock, so the grid and the job agree.
- Replace a task when its retry ends, finished or failed again, so it stops showing as retrying.
- Keep finding ids stable between updates, so only new ones are announced.

## Don't

- Don't use it for fewer than about twenty tasks – a list says more.
- Don't change task ids as they are retried – the cell would jump and lose its place.
- Don't hide failures behind a filter by default; let people choose to look away.
- Don't treat a partial run as a failure and throw away what finished.
- Don't treat an empty feed as all clear until every task has settled.

## Example

```html
<tc-fan-out-grid id="job" heading="Lead enrichment" job="Enrich 3 leads"></tc-fan-out-grid>

<script type="module">
  import "@adamstavely/trenchcoat/fan-out-grid";
  import "@adamstavely/trenchcoat/tokens.css";

  const grid = document.querySelector("#job");
  grid.tasks = [
    { id: "t1", label: "northwind.io", status: "done", start: 0, end: 4200, cost: 0.012, result: "Found 3 contacts" },
    { id: "t2", label: "acme.dev", status: "failed", start: 0, end: 3100, error: "403 from the homepage", reason: "Site blocked the crawler" },
    { id: "t3", label: "globex.com", status: "running", start: 3100, worker: "Researcher 2" },
  ];
  grid.findings = [{ id: "f1", task: "t1", severity: "high", title: "Contact email bounces", at: 4200 }];
  grid.elapsed = 5000;
  grid.onRetry = (ids) => console.log("retry", ids);
  grid.addEventListener("tc-select", (e) => console.log(e.detail.task));
  grid.addEventListener("tc-open-finding-change", (e) => console.log(e.detail.finding));
</script>
```

```tsx
import { FanoutGrid, type FanoutFinding, type FanoutTask } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

type Props = { tasks: FanoutTask[]; findings: FanoutFinding[]; elapsed: number; retry: (ids: string[]) => Promise<void> };

export function Enrichment({ tasks, findings, elapsed, retry }: Props) {
  return <FanoutGrid title="Lead enrichment" job={`Enrich ${tasks.length} leads`} tasks={tasks} findings={findings} elapsed={elapsed} workers={8} onRetry={retry} />;
}
```
