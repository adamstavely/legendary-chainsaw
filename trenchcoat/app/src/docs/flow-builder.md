---
pattern: none
status: new
related: workflow-canvas, step-picker, playbook-canvas, trigger-builder, agent-plan
---

## Overview

An automation drawn as a top-down flow you build in place. The trigger sits at the top and the steps run down a column
joined by lines. A + on every line opens a `step-picker` by it – a searchable, grouped list of steps to insert there, AI
step, Send message, Wait, If / else and Approval by default, or your own, with the ones added recently first. If / else forks into named paths side by side that join again below, each path a
column of its own with its own + buttons. Steps are renamed in place, moved up and down within their path and removed,
and Undo and Redo walk the edits back and forth. Test run asks the page to run the flow; while it does, a light runs down
the line into the step that's working, and each step shows its status in a mark and a word.

**Flow builder or workflow canvas?** Both edit a workflow of typed steps and show a run, with the same step kinds,
labels, icons and step picker. Use the flow builder for a simple, mostly linear automation – a trigger, steps in order
and If / else paths that join again – that people build top to bottom without arranging anything. Use
`workflow-canvas` when steps connect freely: several outputs, paths that loop back or never rejoin, or a graph people
lay out by hand and pan and zoom.

## When to use

- Automation and agent products where people put together what happens after a trigger – onboarding, routing,
  follow-ups.
- A flow that branches on a condition, built and tested in place, in a settings page, a side panel or a dialog.
- A linear automation with If / else paths that join again below – the flow builder lays it out for you.

## When not to use

- A free-form graph where any step connects to any other, paths loop back or never rejoin, or people arrange the steps
  themselves – use `workflow-canvas`.
- Reviewing an agent's own plan before it runs – use `agent-plan`.
- Choosing a step outside a flow – use `step-picker` on its own; the flow builder already opens one from every +.
- Setting when an automation starts – use `trigger-builder`.

## Anatomy

1. **Trigger** `.ui-flb__step[data-trigger]` – what starts the flow, at the top
2. **Step** `.ui-flb__step` – its kind's icon, the kind, the title (click to rename), a detail line and, in a run, its
   status
3. **Line** `.ui-flb__link` – joins two steps; lit while the step below it is running
4. **Add** `.ui-flb__add` – the + on a line, opening the step picker by it
5. **Paths** `.ui-flb__branches` – an If / else's paths, side by side
6. **Path name** `.ui-flb__path` – click to rename
7. **Step actions** `.ui-flb__actions` – move up, move down and remove, shown on hover
8. **Undo, Redo and Test run** `.ui-flb__tools`

## Looks

Standard is a white card on a gray tray, with the header on the tray. Clean is one white card with the header as its
first row. The step picker floats in the same look. Each kind's icon has its own colour – `--tc-flb-trigger`, `--tc-flb-llm`, `--tc-flb-tool`,
`--tc-flb-condition`, `--tc-flb-approval`, `--tc-flb-output` and `--tc-flb-wait` – and `--tc-flb-step-w`,
`--tc-flb-link-h` and `--tc-flb-line` size the cards and the lines. Narrower than 520 px, an If / else's paths stack.

## Keyboard

The steps, the path names and the + buttons are one tab stop.

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves between steps, path names and + buttons, in reading order |
| Home / End | Goes to the first or the last |
| Enter / Space on a + | Opens the step picker with focus in its search; type to filter, ↑ / ↓ move, Enter adds the step, Escape clears the search and then closes it, back on the + |
| Enter or F2 on a step or path name | Renames it; Enter keeps the new name, Escape leaves it as it was |
| Alt + ↑ / ↓ on a step | Moves it up or down within its path |
| Delete / Backspace on a step | Removes it, with the steps in its paths |
| ⌘Z / Ctrl+Z | Undoes the last edit |
| ⇧⌘Z / Ctrl+Y | Redoes it |

## Screen readers

The flow is a group named by the heading. Each step is a button named by its kind, title and, in a run, its status
(“AI step: Draft a correction, Running”), with a description of its keys. Each + is named by where it adds (“Add a step
after Sort the request”), says it opens a dialog and whether it's expanded, and opens the step picker: a non-modal
dialog headed “Add a step” and where (“After Sort the request”), with a combobox over a `listbox` of grouped options. An If / else's paths are a group, and each path's name is
a button (“Path: Factual error”). Adding, removing, moving, renaming, undoing and redoing are confirmed in a polite
status message.

## Content

- Name steps for what they do: “Draft a correction”, not “LLM call 2”.
- Name an If / else for its question (“Is it a factual error?”) and its paths for their answers.
- Pass `statuses` by step id while a test run goes, and clear them when it's done.

## Do

- Give each option a `group` (the picker's Triggers, AI, Tools, Logic, People, Output, or your own `groups`) and
  `keywords`, so search finds it; options without one are listed under “Other steps”.
- Let people undo; it makes removing a step safe.

## Don't

- Don't override the shared kind labels through `kinds` only to rename a step – name the step in its `title`.
- Don't nest more than two If / elses deep – the paths get too narrow to read.
- Don't run the real automation from Test run without saying so; test with sample data.

## Example

```html
<tc-flow-builder id="flow" heading="Correction requests"></tc-flow-builder>

<script type="module">
  import "@adamstavely/trenchcoat/flow-builder";
  import "@adamstavely/trenchcoat/tokens.css";

  const flow = document.querySelector("#flow");
  flow.trigger = { title: "Correction form submitted" };
  flow.flow = [
    { id: "classify", kind: "llm", title: "Sort the request" },
    {
      id: "factual",
      kind: "condition",
      title: "Is it a factual error?",
      branches: [
        { id: "yes", label: "Factual error", steps: [{ id: "draft", kind: "llm", title: "Draft a correction" }] },
        { id: "no", label: "Anything else", steps: [{ id: "reply", kind: "output", title: "Send the standard reply" }] },
      ],
    },
    { id: "log", kind: "output", title: "Log it in the corrections sheet" },
  ];
  flow.statuses = { classify: "done", factual: "done", draft: "running" };
  flow.addEventListener("tc-flow-change", (e) => console.log(e.detail.change, e.detail.flow));
</script>
```

```tsx
import { useState } from "react";
import { FlowBuilder, type FlowStep, type FlowStepStatus } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Corrections() {
  const [flow, setFlow] = useState<FlowStep[]>([{ id: "classify", kind: "llm", title: "Sort the request" }]);
  const [statuses, setStatuses] = useState<Record<string, FlowStepStatus>>({});
  return (
    <FlowBuilder
      title="Correction requests"
      trigger={{ title: "Correction form submitted" }}
      flow={flow}
      onFlowChange={setFlow}
      statuses={statuses}
      onTestRun={() => setStatuses({ classify: "running" })}
    />
  );
}
```
