---
pattern: disclosure
status: new
related: agent-queue, notification-stack, progress-tracker, toaster
---

## Overview

The person's own long-running jobs – an export, an upload, an agent run, a reindex – at a glance, while they carry
on with something else. An icon button in the app's header shows how many are active and a ring with their overall
progress; once nothing is running it turns to a check when everything finished, or an alert when something failed,
until the person opens it. It opens a panel that lists the tasks under Running, Queued, Done and Failed, each with
its progress, the time left and elapsed as the app reports them, and Cancel, Retry or Open. The app owns the tasks:
every action is a cancelable event.

With `notifiable`, each task that's running or queued gets a bell: “Notify me when Export Q3 revenue finishes”. Pressed, the
element fires `tc-notify` once the app moves that task to done or failed, so the app can send the notice, and the
usual announcement says it finished. `notify` holds the watched tasks. Give `notifyChannels` – “In app”, “Email”,
“Push” – and the bell opens a short list of checkboxes under the task instead; `notifyVia` keeps each task's channels.

Agent work. A task can name the `agent` doing it, which leads its status line (“Records agent · 42% · 6m 00s
elapsed”), and two statuses sort to the top in the attention tone: `needs-you` – the agent waits on the person, with
Review – and `paused`, with Resume. With `pausable`, a running task gets a Pause button too. An agent's running or
paused task offers Stop instead of Cancel. Review, Stop, Pause and Resume fire one cancelable `tc-task-action`
(`{ id, action, task, tasks }`); unless it's prevented, Pause and Resume change the task's status in `tasks`, and
Review closes the panel. While anything needs the person, the indicator turns to the attention tone. A task with a
`started` time and no `elapsed` counts its own elapsed time from `now`, or from the element's own clock while the
list is showing.

| Property | Type | What it does |
|---|---|---|
| `agent` (task) | `string` | The agent doing it; shown first on the status line |
| `started` / `ended` (task) | epoch ms | The elapsed time when `elapsed` isn't given; `ended` stops it |
| `status` (task) | `"needs-you"` / `"paused"` | Sorted first under Needs you and Paused, in the attention tone |
| `pausable` | `boolean` | Offer Pause on running tasks |
| `now` | epoch ms | The time for `started`; unset, the element keeps its own clock while the list shows |

## When to use

- Exports, uploads, imports and reindexes that take more than a few seconds and shouldn't block the page.
- Agent runs the person started and wants to come back to when they're done – and agents that are waiting on the
  person (`needs-you`) or held (`paused`).
- Anywhere people need to find a finished file again, or retry what failed, without a notification for every job.
- People who start long work and want to step away until it's done (`notifiable`).

## When not to use

- Watching a pool of agent workers and their throughput – use `agent-queue`.
- A one-off message that something happened – use `toaster`; a stack of notices to read – use `notification-stack`.
- Steps the person ticks off themselves – use `progress-tracker`.

## Anatomy

1. **Indicator** `.ui-bgt__trigger` – the header button: a ring with the overall progress, a check or an alert
2. **Badge** `.ui-bgt__badge` – how many tasks are running or queued
3. **Section** `.ui-bgt__label` – Needs you, Paused, Running, Queued, Done or Failed, with its count
4. **Task** `.ui-bgt__row` – the kind's icon, the label and detail, and the status line
5. **Progress** `.ui-bgt__bar` – how far a running task is, or a sliding bar while it's working
6. **Actions** `.ui-bgt__acts` – Cancel, Retry or Open; Review, Stop or Resume for agent work, and Pause
   `.ui-bgt__pause` with `pausable`
7. **Clear finished** `.ui-bgt__clear` – removes the done and failed tasks
8. **Bell** `.ui-bgt__bell` – notify me when this task finishes (`notifiable`); highlighted while it's on
9. **Channels** `.ui-bgt__channels` – how to be told, with `notifyChannels`

## Looks

Standard sets the panel's header on the gray tray, the list on a white card and Clear finished on the tray below it;
its progress ring and bars are ink. Clean is one white card with the header as its first row, section labels as
small capitals, quieter task labels, accent-coloured bars and thinner icons. Opened from the indicator, both looks
use the menu surface with a plain title row, since a popover carries no card header.

## Keyboard

| Key | What it does |
|---|---|
| Enter / Space | On the indicator: opens or closes the panel; focus goes to the first task |
| ↓ / ↑ | In the list: the next or previous task |
| Home / End | In the list: the first or last task |
| Tab | From a task to its actions, then Clear finished (the list is one tab stop) |
| Enter / Space | On a bell: watches the task or stops watching it – or, with channels, opens or closes its list |
| Escape | In a channel list: closes it and returns focus to its bell (the panel stays open) |
| Escape | Closes the panel and returns focus to the indicator |

## Screen readers

The indicator is a button with `aria-haspopup="dialog"` and `aria-expanded`, named with the counts: “Background tasks,
3 active (2 running, 1 queued), 1 failed”, or “4 active (1 needs you, 1 paused, 2 running)”. The panel is a non-modal `dialog` named by its title. Each section is a
`group` named by its label, such as “Running 2”. A task is named by its label and described by its detail and its
status line – “40% · 1m 05s left · 12s elapsed”, “Waiting to start”, “Done · took 42s”, or the error. A running
task's bar is a `progressbar` named by the label, with its percentage, or “Working” when the app doesn't know it. The
actions are named with the task: “Cancel Export Q3 revenue”, “Retry Upload assets”, “Open invoices.zip”. A polite
status region says “Export Q3 revenue ready” or “Upload assets failed” when a task finishes or fails – never each
progress tick – “… needs you” when a task comes to wait on the person, and “… cancelled”, “… queued again”,
“… paused”, “… resumed” and “Cleared 2 finished tasks” after an action. Review, Stop and Resume are named with the
task (“Review Draft the audit report”), and Pause's hidden text says “Pause <task>”.

A bell is a toggle button (`aria-pressed`) named “Notify me when <task> finishes”; with channels it's a disclosure
(`aria-expanded`) whose name adds the chosen channels, and the list is a `fieldset` of checkboxes named “Tell me about
<task> by”. Switching it is announced – “You'll be told when … finishes”, “No longer watching …”.

## Content

- Label a task with what it does to what, in a few words: “Export Q3 revenue”, “Upload brand-assets.zip”.
- Put the size, the count or the source in `detail`: “CSV · 48,210 rows”.
- Give `remaining` and `elapsed` only when you have them – a missing time is better than a guessed one. For agent
  work, `started` is enough: the component counts from it (pass `now` to drive the clock yourself, as in tests). Leave `progress` out when you can't measure it – the task shows “Working…”.
- Write `error` as what happened, not a code: “Connection lost at 62%”.
- Give a done task a `result` with the file's name, so Open says what it opens.
- Use `announce` to word the announcements your own way (“Your export is ready”).
- Word channels as people know them – “In app”, “Email”, “Push” – and offer only the ones that work for them.

## Do

- Keep the tasks in your own state and pass them back after each action; prevent the event when the action really
  happens on your server.
- Mark jobs that can't be stopped with `cancelable: false` and ones that can't be repeated with `retryable: false`.
- Put the indicator where people look for status – at the end of the app's header.
- Send the notice when `tc-notify` fires, on the channels in its detail; the element doesn't send anything.

## Don't

- Don't push a notification for every progress step as well – the ring and the panel already show it.
- Don't list other people's jobs or system work here; it's the person's own tasks and the agents working for them.
- Don't use `needs-you` for a task that merely finished – it's for an agent that can't go on without the person.
- Don't remove a failed task on your own: leave it until the person retries or clears it.

## Example

```html
<tc-background-tasks id="jobs"></tc-background-tasks>

<script type="module">
  import "@adamstavely/trenchcoat/background-tasks";
  import "@adamstavely/trenchcoat/tokens.css";

  const jobs = document.querySelector("#jobs");
  jobs.tasks = [
    { id: "e1", label: "Export Q3 revenue", kind: "export", status: "running", progress: 0.4, remaining: 65000 },
    { id: "u1", label: "Upload brand-assets.zip", kind: "upload", status: "failed", error: "Connection lost" },
  ];
  jobs.addEventListener("tc-task-retry", (e) => {
    e.preventDefault(); // the app restarts the upload and updates the list
    console.log("retry", e.detail.task.id);
  });
</script>
```

```tsx
import { useState } from "react";
import { BackgroundTasks, type BackgroundTask } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Header() {
  const [tasks, setTasks] = useState<BackgroundTask[]>([
    { id: "e1", label: "Export Q3 revenue", kind: "export", status: "done", elapsed: 42000, result: { label: "q3-revenue.csv", href: "/files/q3-revenue.csv" } },
  ]);
  return <BackgroundTasks tasks={tasks} onTasksChange={(next) => setTasks(next)} onOpen={(task) => console.log("open", task.id)} />;
}
```
