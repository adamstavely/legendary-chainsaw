---
pattern: toolbar
status: new
related: run-compare, ai-answer, model-picker
---

## Overview

Two models answer the same prompt side by side, streaming together. Once both are done, people vote – A is better,
B is better, or a tie – and then pick a reason. In blind mode the model names stay hidden as “Model A” and “Model B”
until the vote, so people judge the answers, not the brands. It collects preferences for evaluating models, prompts
or settings without leaving the product.

Give it three to six answers and it compares them all: three or four sit side by side as columns, five or six in a
grid of three, while each has about 230 px – below that they become a pager, a tab per answer, or a swipe on touch.
The vote turns into “pick the best”: one “A is best” per answer, “All equally good” and “All bad”, then a reason. The
tc-value-change detail names the winning answer as `winnerId` – its `id`, or its model's name.

With `rank`, picking the best opens **Your ranking**: every answer in order, best first, which people reorder with
Alt + ↑ ↓ or the move buttons. Moving another answer to the top makes it the winner. The vote carries the order as
`ranking` (letters, best first) and the detail as `rankingIds` (each answer's `id`, or its model).

## When to use

- Collecting people's preferences between two models, two prompts or two settings on real tasks.
- Blind comparisons, where knowing the model would bias the vote.
- Showing two answers to the same question when the difference is the point.
- Picking the best of three to six models, prompts or settings on the same task – and, with `rank`, ordering them all.

## When not to use

- Comparing two whole runs – steps, cost and time, not only the final text – use `run-compare`.
- A single answer with its sources – use `ai-answer`.
- Letting people choose which model to use from now on – use `model-picker`.

## Anatomy

1. **Header** – the shared card header: a boxed icon and the prompt both models answered, as the title
2. **Answer** `.ui-arena__pane` – one side's answer, streaming with a caret, and a meta line once done
3. **Model** `.ui-arena__head` – the side's glyph and name – “Model A” in blind mode until the vote
4. **Vote** `.ui-arena__votes` – A is better, Tie, B is better; with three or more answers, one “X is best” each, All equally good and All bad
5. **Reasons** `.ui-arena__reasons` – why, offered once there's a vote
6. **Ranking** `.ui-arena__rank` – with `rank`, every answer in order once the best is picked: its place, a button with its letter and name, and move up / move down
7. **Tabs** `.ui-arena__tabs` – three or more answers on a narrow screen: one tab per answer, with its name once revealed

## Looks

Standard sets the prompt, then the two answers as white cards, then the vote, all on a gray tray. Clean is one white
card split by hairlines: the prompt as the header row on top, the answers side by side, the vote as the
last row. Both stack two answers in containers narrower than 560 px. Three or four answers stay columns, five or six
a grid of three, while each has about 230 px, then show one at a time behind the tabs; with them the arena may grow
to 1200 px wide. The ranking's first place takes the selected fill, like the vote it came from.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves into the vote once – to the chosen button, else A is better – and on to the reasons |
| ← / → | Moves between A is better, Tie and B is better, wrapping at the ends |
| Home / End | Moves to the first or last vote button |
| Enter / Space | Votes; on a reason, picks it or takes it back |

With three or more answers the vote is a radio group: ← → (and Home / End) move between the choices and choose as
they move, as radio buttons do. On the pager's tabs, ← → Home End switch answers and Tab moves on into the shown
answer.

The ranking is one Tab stop:

| Key | What it does |
|---|---|
| ↑ / ↓ | Moves between the answers in the ranking |
| Home / End | Moves to the first or last place |
| Alt + ↑ / Alt + ↓ | Moves the focused answer one place up or down – to the top makes it the winner |

The vote buttons stay `aria-disabled` until every answer is done.

## Screen readers

Each answer is a section named “Answer A” or “Answer B”, `aria-busy` while it streams – the words aren't read out as
they arrive. A status region says “Both answers are in.” once streaming ends, then the vote: “You voted: A is
better.” – in blind mode followed by the names (“A was Atlas, B was Nova.”) – and “Reason: More accurate.” The vote
buttons are a toolbar named by the question, each `aria-pressed`; the reasons are a group named “Why?” of
`aria-pressed` buttons. The winning side is marked “Preferred”.

With three or more answers the status says “All answers are in.”, the vote is a `radiogroup` of `radio` buttons
named by the question (“Which answer is best?”), and blind mode names every model after the vote (“A was Atlas, B
was Nova, C was Lumen.”). On narrow screens the answers are a `tablist` of tabs named “Answer A”… – “(preferred)” on
the winner, “(writing)” while one streams – each controlling its answer's `tabpanel`.

The ranking is an ordered list named “Your ranking”. Each answer's button says its letter, name and place (“B
Nova, 2nd of 4”) and is described by the keys that move it; moving says where it went (“B moved to 1st of 4.”). The
move buttons are named “Move B up” and “Move B down”, `aria-disabled` at the ends.

## Content

- Show the prompt as people wrote it; don't summarise it.
- Keep `question` neutral – “Which answer is better?” – rather than leading.
- Offer three to five `reasons`, each a short quality: “More accurate”, “Easier to follow”. Ties get their own `tieReasons`.
- With three or more answers, “All equally good” offers `allGoodReasons` and “All bad” offers `badReasons`.
- Give each answer an `id` when the model's name isn't what your records use – `winnerId` reports it.
- Use `meta` for facts people may weigh, e.g. “1.8s · 212 tokens” – leave it out in blind tests where it would give a model away.

## Do

- Use `blind` whenever the vote feeds an evaluation.
- Stream both answers at once, so neither side gets a head start.
- Store the reason with the vote – it says more than the winner alone.

## Don't

- Don't compare more than six answers here – past six, run an evaluation with `eval-scorecard`.
- Don't ask for a ranking with two answers – the vote already is one; `rank` only applies to three or more.
- Don't let people vote before both answers are complete – the component holds the vote until then.
- Don't format answers with HTML – they're plain text with paragraphs, `- ` lists and `**bold**`.

## Example

```html
<tc-answer-arena id="arena" prompt="Explain RAG to a product manager in under 80 words." blind></tc-answer-arena>

<script type="module">
  import "@adamstavely/trenchcoat/answer-arena";
  import "@adamstavely/trenchcoat/tokens.css";

  const arena = document.querySelector("#arena");
  arena.answers = [
    { model: "Atlas", answer: "**RAG** lets the model look things up before it answers.", meta: "1.8s · 212 tokens" },
    { model: "Nova", answer: "Think of it as an open-book exam.", meta: "2.1s · 188 tokens" },
  ];
  arena.addEventListener("tc-value-change", (e) => console.log(e.detail.value, e.detail.winnerId));
</script>
```

```tsx
import { useState } from "react";
import { AnswerArena, type ArenaVote } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

export function Compare({ a, b, streaming }: { a: string; b: string; streaming: boolean }) {
  const [vote, setVote] = useState<ArenaVote | null>(null);
  return (
    <AnswerArena
      prompt="Explain RAG to a product manager in under 80 words."
      blind
      answers={[
        { model: "Atlas", answer: a, streaming },
        { model: "Nova", answer: b, streaming },
      ]}
      value={vote}
      onChange={setVote}
    />
  );
}

export function PickTheBest({ answers }: { answers: { id: string; model: string; answer: string }[] }) {
  const [vote, setVote] = useState<ArenaVote | null>(null);
  return (
    <AnswerArena
      prompt="Summarise the audit finding in two sentences."
      blind
      answers={answers}
      value={vote}
      rank
      onChange={(next, winnerId, rankingIds) => {
        setVote(next);
        if (winnerId) console.log("Best:", winnerId);
        if (rankingIds) console.log("Ranking:", rankingIds.join(" › "));
      }}
    />
  );
}
```
