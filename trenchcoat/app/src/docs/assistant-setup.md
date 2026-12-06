---
pattern: form
status: new
related: stepper-form, prompt-starters, model-settings, tool-permissions, memory-panel
---

## Overview

The first thing people see in a new assistant, before they write anything. Three short steps: what they want help
with (a card per goal, plus "Something else" with a line of their own), who they are (a card per role), and a review
of what those answers set up – a persona, starter templates and tools to turn on. Every template and tool can be
switched off, and the persona swapped, before Start. "Skip for now" leaves it all for later.

The review's contents are the page's. Give `recommend(answers, { signal })` and the element runs it whenever the
review opens with new answers, showing a skeleton while it works and Try again if it fails. Or set `recommendation`
yourself – from the answers you hold, or in reply to `tc-recommend` (prevent that event to make the review wait for
it). With no roles the role step is left out.

## When to use

- First run of an assistant, a workspace or an agent, where a few answers pick sensible defaults.
- Re-running setup from settings, starting at the review with the answers people gave before (`step` and `answers`).

## When not to use

- A general multi-step form with fields and validation – use [Stepper Form](#/stepper-form).
- Suggesting what to ask once the chat is open – use [Prompt Starters](#/prompt-starters).
- Changing model settings or tool permissions later – use [Model Settings](#/model-settings) and
  [Tool Permissions](#/tool-permissions).

## Anatomy

1. **Progress** `.ui-asu__steps` – the steps by name; the current one is marked, finished ones get a check
2. **Question** `.ui-asu__q` – the step's question; focus lands here when a step opens
3. **Choices** `.ui-asu__choices` – the goal, role or persona cards, a radio group
4. **Own words** `.ui-asu__other` – the field "Something else" opens
5. **Review** `.ui-asu__review` – the persona, then the templates and tools as switches
6. **Message** `.ui-asu__msg` – what's missing, or why Start didn't work
7. **Footer** `.ui-asu__foot` – Skip for now, the step count, Back and Continue or Start
8. **Done** `.ui-asu__done` – after Start: "Your assistant is ready" and what was set up

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
The picked card takes the selected fill and a ring, with a check in its mark – never the colour alone. Narrow, the
cards stack, the step names but the current one fold away and Continue fills the row.

## Keyboard

| Key | Does |
| --- | --- |
| ↑ / ↓ / ← / → in a group of cards | Moves to and picks the previous or next card |
| Home / End in a group of cards | Picks the first or last card |
| Enter on a card or in the "Something else" field | Continue |
| Space on a template or tool | Switches it on or off |
| Tab | Moves between the group, the field, the switches and the buttons |

## Screen readers

- The progress is an ordered list named "Setup progress"; the current step has `aria-current="step"`.
- Each group of cards is a `radiogroup` named by the step's question, its cards `radio`s with `aria-checked`. A
  message about what's missing describes the group.
- Templates and tools are checkboxes inside a `fieldset` with a legend.
- A polite status line says "Putting your setup together…", "Setting up…" and "Your assistant is ready"; when a step
  opens, focus moves to its question.

## Content

- Write goals as what people want done ("Clean survey data"), with a short line under each saying what that covers.
- Keep roles to four or five that change what gets set up; leave the step out when they wouldn't.
- Recommend two or three templates and tools, not everything you have. Start the less certain ones switched off
  (`on: false`).

## Do

- Use the answers: the review should look different for different goals.
- Save the result in `onComplete` and reject the promise if it fails – the element says so and Start can be retried.

## Don't

- Ask for information you could find out later – three steps is the most this should take.
- Hide "Skip for now" unless the assistant can't work without the setup.

## Example

```html
<tc-assistant-setup description="A few questions before your first message"></tc-assistant-setup>
<script type="module">
  const setup = document.querySelector("tc-assistant-setup");
  setup.goals = [
    { id: "survey", label: "Clean survey data", description: "Spot gaps, duplicates and outliers" },
    { id: "grants", label: "Draft grant proposals" },
  ];
  setup.roles = [
    { id: "steward", label: "Data steward" },
    { id: "pi", label: "Principal investigator" },
  ];
  setup.recommend = async (answers) => ({
    personas: [{ id: "analyst", label: "Methodical analyst" }],
    templates: [{ id: "codebook", label: "Check against the codebook" }],
    tools: [{ id: "sheets", label: "Spreadsheet reader" }],
  });
  setup.addEventListener("tc-complete", (e) => console.log("Set up", e.detail));
</script>
```

```tsx
import { AssistantSetup, type SetupAnswers, type SetupRecommendation } from "@adamstavely/trenchcoat/react";

const goals = [
  { id: "survey", label: "Clean survey data" },
  { id: "grants", label: "Draft grant proposals" },
];
const roles = [{ id: "steward", label: "Data steward" }];

export function FirstRun({ save }: { save: (result: unknown) => Promise<void> }) {
  return (
    <AssistantSetup
      goals={goals}
      roles={roles}
      recommend={async (answers: SetupAnswers): Promise<SetupRecommendation> => ({
        templates: [{ id: "codebook", label: answers.goal === "survey" ? "Check against the codebook" : "Specific aims page" }],
        tools: [{ id: "sheets", label: "Spreadsheet reader" }],
      })}
      onComplete={(result) => save(result)}
      onSkip={() => console.log("Skipped")}
    />
  );
}
```
