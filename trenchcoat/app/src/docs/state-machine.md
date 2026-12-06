---
pattern: list
status: new
related: workflow-canvas, flow-builder, status-tracker
---

## Overview

The states something can be in and the events that move it between them – a paper from Draft to Accepted, an order
from Placed to Delivered, a ticket through triage. States are boxes laid out in columns from the initial state; each
transition is an arrow labelled with its event, with its guard in brackets, and a transition that stays put is a loop
over the box. The initial state wears a dot, final states a ring and error states a cross, each with its word. The
current state is ringed in the accent and tagged “Current”, arrows that can fire from it are drawn in the accent,
and the path so far runs under the drawing with each state's visit count in its box and “×n” on every arrow taken.
Buttons under the path fire the events that leave the current state; one that can't fire says why. A state that
nothing reaches from the initial state is dashed and says “Unreachable”. Opening a state lists the transitions that
leave and arrive, and the Table view lists every transition as rows.

## When to use

- Lifecycles with named events: a submission's review, an order's fulfilment, an incident's status.
- Explaining which moves are allowed from where – and which aren't, and why.
- Stepping through a process by hand to test it, or showing where a live record stands in its lifecycle.

## When not to use

- A fixed sequence with no branches or loops – use `status-tracker`.
- Building or editing the graph itself – use `workflow-canvas` or `flow-builder`.

## Anatomy

1. **State** `.ui-stm__state` – a box with its kind mark, name, kind word, visit count and “Unreachable” when nothing leads to it
2. **Current tag** `.ui-stm__now` – “Current” on the state it's in
3. **Transition** `.tc-dg__line` – an arrow with its event, guard and “×n” when taken; a loop when it stays put
4. **Path** `.ui-stm__trail` – the states it has been in, latest last
5. **Events** `.ui-stm__next` – a button per event leaving the current state
6. **Transitions panel** `.ui-stm__detail` – an open state's ways out (with Fire buttons on the current one) and ways in
7. **View switch** `.tc-dg__switch` – Diagram or Table

## Looks

One look, Clean: a white card with the header as its first row and the drawing below it. The current state and the
arrows that can fire take the accent; error states take the danger tones; everything else is ink and borders, so it
works in light and dark. A drawing wider than the card scrolls sideways at its own size.

## Keyboard

The states are one tab stop.

| Key | What it does |
|---|---|
| ← / → / ↑ / ↓ | Moves to the nearest state that way |
| Home / End | Moves to the first or last state |
| Enter / Space | Opens the state's transitions, or closes them if open |
| Escape | Closes the open transitions |
| Tab | Leaves the states for the path's event buttons, then the open panel |

Close returns focus to the state. The view switch and each event button are ordinary buttons.

## Screen readers

The states are a list named by the heading. Each state is a button that reads its name, kind, visits and how many
transitions leave it: “Current, Under review, 2 visits, 5 outgoing”. The current state is `aria-current="true"`, and
a state says whether its transitions are expanded. The arrows are drawn in a hidden graphic – the Table view and the
open panel say the same in words. Event buttons read “Send out to Under review”; one that can't fire is
`aria-disabled` and adds why: “can't fire: only 1 of 2 referees has approved”. Firing is confirmed in a polite status
message: “Resubmit: Revisions requested to Under review. Now Under review”.

## Content

- Name states as conditions – “Under review”, “Revisions requested” – and events as verbs: “Submit”, “Resubmit”.
- Put the condition an event needs in `guard`, and when it isn't met now, say why in `blocked`.
- Mark ends with `kind: "final"` and failures with `kind: "error"`; mark exactly one state `initial`.
- Pass `history` – the states visited, oldest first – to show the path and counts for a live record.

## Do

- Keep it to the states people talk about; a dozen boxes is about as many as reads at a glance.
- Listen for `tc-transition` and call `preventDefault()` when the server must confirm the move first.
- Point people who'd rather read rows to the Table view.

## Don't

- Don't use colour alone for kinds or the current state – the marks and words carry them.
- Don't hide unreachable states to tidy up – flagging them is the point.
- Don't put long sentences in event names; the arrow label has room for a few words.

## Example

```html
<tc-state-machine id="paper" heading="Paper review lifecycle" current="review"></tc-state-machine>

<script type="module">
  import "@adamstavely/trenchcoat/state-machine";
  import "@adamstavely/trenchcoat/tokens.css";

  const paper = document.querySelector("#paper");
  paper.states = [
    { id: "draft", label: "Draft", kind: "initial" },
    { id: "review", label: "Under review" },
    { id: "accepted", label: "Accepted", kind: "final" },
    { id: "rejected", label: "Rejected", kind: "error" },
  ];
  paper.transitions = [
    { from: "draft", to: "review", event: "Submit" },
    { from: "review", to: "accepted", event: "Accept", guard: "2 approvals" },
    { from: "review", to: "rejected", event: "Reject" },
  ];
  paper.history = ["draft", "review"];
  paper.addEventListener("tc-transition", (e) => console.log(e.detail.event, e.detail.to));
</script>
```

```tsx
import { useState } from "react";
import { StateMachine, type StateMachineState, type StateMachineTransition } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const states: StateMachineState[] = [
  { id: "draft", label: "Draft", kind: "initial" },
  { id: "review", label: "Under review" },
  { id: "accepted", label: "Accepted", kind: "final" },
];
const transitions: StateMachineTransition[] = [
  { from: "draft", to: "review", event: "Submit" },
  { from: "review", to: "accepted", event: "Accept" },
];

export function Lifecycle() {
  const [current, setCurrent] = useState("draft");
  const [history, setHistory] = useState(["draft"]);
  return (
    <StateMachine
      title="Paper review lifecycle"
      states={states}
      transitions={transitions}
      current={current}
      history={history}
      onTransition={(t) => {
        setCurrent(t.to);
        setHistory((h) => [...h, t.to]);
      }}
    />
  );
}
```
