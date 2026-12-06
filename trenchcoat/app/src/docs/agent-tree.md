---
pattern: none
status: stable
related: agent-lanes, agent-steering, trace-waterfall, fan-out-grid
---

## Overview

Who started whom in a run of agents. An orchestrator splits a job and hands parts to sub-agents, which may start
their own; the tree shows each one as a card – name, model, status, what it was asked, its tools, its cost and how
long it has taken – joined by connectors to the agent that started it. A branch's cost includes everything below
it, and any branch folds to “+3”. The header sums up the run and opens a window to answer agents that need you or
retry ones that failed, without hunting for them in the tree.

A card can carry three more things. With `context` it shows how full the agent's context window is – a thin meter
that says “filling up” from 80 % and “nearly full” from 95 %. With `lastHandoff`, when one agent passes work to
another a light runs along the connectors from one to the other, and the receiving card says “Handed off from
Researcher · 14 sources, ranked”. With `steerable`, every agent that isn't done gets a Steer button: a small window
to pause, resume, approve or retry it, or send it a message – each a cancelable `tc-steer`.

## When to use

- Multi-agent runs where it matters who delegated what – for cost, for blame when something fails, or to see what
  a branch is still waiting on.
- Watching a run live: new agents grow in, cards glide when the tree changes and running times tick.
- Answering approvals and retrying failures across a whole run from one place.
- Seeing which agents are running out of context, and how work passes between them.
- Steering a single agent of a run – pause it, unblock it, or tell it something – without leaving the tree.

## When not to use

- When each agent was busy over time – use `agent-lanes`.
- Where the time and money of one run went, call by call – use `trace-waterfall`.
- Many identical workers on one job – use `fan-out-grid`.
- Steering one agent in depth – its plan step by step, notes and queued messages – use `agent-steering`.

## Anatomy

1. **Header** `.ui-agt__bar` – the shared card header: a boxed icon, the run’s name and, on the right, its summary
2. **Summary** `.ui-agt__sum` – agents, how many are running, “needs you”, “failed” and the total cost
3. **Agent** `.ui-agt__node` – one agent's card
4. **Status** `.ui-agt__status` – Queued, Running, Needs you, Done, Failed or Stopped
5. **Cost and time** `.ui-agt__cost` – the branch's cost and how long the agent took
6. **Fold** `.ui-agt__fold` – how many sub-agents an agent started; folds the branch to “+3”
7. **Context** `.ui-agt__ctx` – with `context`: a thin meter and “62% context”, “84% context · filling up” or “97% context · nearly full”, with a warning mark from 80 %
8. **Handoff** `.ui-agt__handoff` – on the card that received the latest handoff: “Handed off from …” and its summary; the card gets a selected ring
9. **Light** `.ui-agt__beams` – the light that runs along the connectors from the agent that handed off to the one that received it
10. **Steer** `.ui-agt__steer-btn` and `.ui-agt__steer` – with `steerable`: the card's button and its window – the status actions, a message field and Send

## Looks

Standard sets each card's name, status and task on white, inside a gray tray that carries the cost, the time and
the fold button. Clean is one white card per agent with a hairline shadow, the cost and fold in its last row. Both
draw the same connectors and lay the first level side by side when the tree is at least 560 px wide, indenting every
level when it's narrower.

The context meter is the library's meter (`--tc-meter-*`): the accent while there's room, the warning tone with a
mark from 80 %, the danger tone from 95 %. The light is the accent, a short dash that runs up from the agent that
handed off to the nearest shared parent and down to the one that received it, each connector after the one before.
With reduced motion there's no light: the receiving card's ring and note say it. The Steer window is the shared
popover surface (`--tc-menu-*`) with the library's field and buttons.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the “needs you” and “failed” buttons, the agents' names (with `selectable`) and the fold buttons |
| Enter / Space | On a fold button: folds or unfolds the branch. On a name: fires `tc-select`. On “needs you” or “failed”: opens or closes its window, with the first answer focused |
| Escape | In the window: closes it and returns focus to the button that opened it |
| Enter / Space | On Steer: opens the agent's Steer window with the message field focused |
| ⌘ / Ctrl + Enter | In the message field: sends the message |
| Escape | In the Steer window: closes it and returns focus to Steer |

## Screen readers

The tree is a set of nested lists: the whole tree named by `heading`, and each agent's sub-agents a list named
“Started by Backend”. Fold buttons have `aria-expanded` and say what they hold – “3 sub-agents of Backend”, or “+5
sub-agents of Backend” when folded. “Needs you” and “failed” are buttons with `aria-haspopup="dialog"` and
`aria-expanded`; the window is a dialog named “Agents that need you” or “Agents that failed”, with Reject and
Approve, or Dismiss and Retry, for each agent. The visible summary isn't live; a polite status region says only what
needs attention – “1 agent needs you, 1 failed”, or “No agent running”. An answer whose promise rejects shows an alert,
“Didn't go through – try again”. Connectors, avatars and tool marks are hidden.

The context meter is a `meter` named “Context of Backend”, its value said in words: “84% of the context used, filling
up”. A second status region says each new handoff once: “Spec writer handed off to Backend: spec and 6 edge cases.”
Steer buttons are named “Steer Backend”, with `aria-haspopup="dialog"` and `aria-expanded`; the window is a dialog
named “Steer Backend” whose message field is labelled “Message”. Send is `aria-disabled` until there's a message.

## Content

- Name agents by their role in the run (“Backend”, “Spec writer”), not by a model or an id – the model goes in
  `model`.
- Write `task` as the instruction the agent was given: “Add annual prices and proration”.
- Write `ask` as a question someone can answer with Approve or Reject: “Create 3 live prices in Stripe?”.
- Write `error` as what went wrong and why: “Couldn't fetch the brand voice guide (403)”.
- Pass `context` in tokens – `{ used: 168000, limit: 200000 }` – the card shows the share.
- Write a handoff's `summary` as what was passed on, short: “spec and 6 edge cases”.

## Do

- Set `started` and `ended` so the cards show how long each agent took; pass `now` to drive the clock yourself.
- Return a promise from `resolver` (`onResolve` in React) so the buttons wait and a failure is shown.
- Set `selectable` (`onSelect` in React) when a card can open the agent's log.
- Use `steerable` (`onSteer` in React) for quick actions on one agent; prevent `tc-steer` (return false) to keep the
  window open, e.g. while a request is on its way.
- To steer one agent in depth, pair the tree with `agent-steering`: on `tc-select`, show an Agent Steering for that
  agent beside or under the tree – its plan, a note box, and Pause and Resume (`pausable`, `resumable`).
- Give each handoff a fresh `at` – the light runs again only when it changes.

## Don't

- Don't flatten the run into one level – the tree is there to show who started whom.
- Don't put the result of an agent's work in `task`; keep the card to what it was asked.
- Don't use it for a single agent's plan – use `agent-plan`.
- Don't send a handoff for every message between agents – keep `lastHandoff` for work that changed hands.

## Example

```html
<tc-agent-tree id="run" heading="Annual billing run" selectable steerable></tc-agent-tree>

<script type="module">
  import "@adamstavely/trenchcoat/agent-tree";
  import "@adamstavely/trenchcoat/tokens.css";

  const tree = document.querySelector("#run");
  tree.root = {
    id: "root", name: "Orchestrator", model: "Opus 5.5", task: "Ship annual billing", status: "running", cost: 0.12,
    children: [
      { id: "api", name: "Backend", task: "Add annual prices", status: "running", cost: 0.31, context: { used: 168000, limit: 200000 } },
      { id: "prices", name: "Stripe setup", task: "Create prices", status: "waiting", ask: "Create 3 live prices in Stripe?" },
    ],
  };
  tree.lastHandoff = { from: "prices", to: "api", at: Date.now(), summary: "3 price ids" };
  tree.resolver = (agent, action) => console.log(agent.id, action);
  tree.addEventListener("tc-select", (e) => console.log(e.detail.agent.id));
  tree.addEventListener("tc-steer", (e) => console.log(e.detail.agentId, e.detail.action, e.detail.message));
</script>
```

```tsx
import { AgentTree, type TreeAgent } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const root: TreeAgent = {
  id: "root",
  name: "Orchestrator",
  model: "Opus 5.5",
  task: "Ship annual billing",
  status: "running",
  cost: 0.12,
  children: [
    { id: "api", name: "Backend", task: "Add annual prices", status: "running", cost: 0.31, context: { used: 168000, limit: 200000 } },
    { id: "prices", name: "Stripe setup", task: "Create prices", status: "waiting", ask: "Create 3 live prices in Stripe?" },
  ],
};

export function Run({ handedOffAt }: { handedOffAt: number }) {
  return (
    <AgentTree
      title="Annual billing run"
      root={root}
      lastHandoff={{ from: "prices", to: "api", at: handedOffAt, summary: "3 price ids" }}
      onResolve={(agent, action) => console.log(agent.id, action)}
      onSteer={(agent, action, message) => console.log(agent.id, action, message)}
    />
  );
}
```
