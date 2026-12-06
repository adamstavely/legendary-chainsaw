---
pattern: disclosure
status: new
related: line-chart, quality-trend, change-impact, budget-guard, trace-waterfall
---

## Overview

One value that left its expected range, and what to do about it – a spend spike, a drop in a judge score, a latency
jump. A headline says how far off it went, in words – “$1,240 over expected on 14 Nov” – and a second line puts it in
numbers: “Spend was $1,640 against an expected $400 – 310% above”. Under it, a small line chart (a bare
`tc-line-chart`) with the normal range as a band and the expected value as a dashed line, summed up in a sentence and
switchable to a table. Then the likely cause and any others, the likeliest first – each with its share of the change,
how sure the link is, when it went live and a line on why; the evidence the page supplies (the costliest runs, quotes
from failing chats); where it clusters; and the actions: the page's remedies (“Roll back to v13”, “Set a limit”),
Investigate, and Mark as expected with Undo.

Nothing in it is about money or scores: `metric`, `format`, `unit` and `labels` give it the page's words.

## When to use

- An alert or admin page, when a metric jumps well outside its usual range – spend, quality, latency, error rate.
- A deviation someone has to look at and either act on or explain.

## When not to use

- A metric's trend over time with no single event to act on – use `quality-trend` or `line-chart`.
- Comparing before and after a change you made on purpose – use `change-impact`.
- Capping a live run's spend – use `budget-guard`.
- Where one run's time and money went – use `trace-waterfall`.

## Anatomy

1. **Status** `.ui-anc__status` – Open, Expected or an action's status, as a mark and a word
2. **Headline** `.ui-anc__headline` – how far over or under expected, and when
3. **Chart** `.ui-anc__chart` – a bare line chart: the values, the normal band and the expected line
4. **Caption** `.ui-anc__caption` – the chart in a sentence, and Show as table
5. **Causes** `.ui-anc__causes` – what drove it, each with its share, confidence and note
6. **Evidence** `.ui-anc__evidence` – runs, requests or quotes, as buttons
7. **Where it clusters** `.ui-anc__chips` – topics or places with their share
8. **Actions** `.ui-anc__actions` – the remedies, Investigate and Mark as expected; a confirmation; or Undo

## Looks

Standard is a white card on a gray tray, with the header on the tray above it. Clean is one white card with the header
as its first row. The open status, the off-by percentage and the cause bars use the danger status colours; once the
card is marked as expected or an action has run, the pill goes quiet and the card folds to one line with Undo. The
first action is the primary button; an action with `tone: "danger"` has a red confirm button.

## Keyboard

| Key | What it does |
|---|---|
| Tab | Moves through the chart, Show as table, the evidence rows and the actions |
| Arrow keys | On the chart: step along the values, each read aloud |
| Enter / Space | Presses the focused button |
| Escape | In a confirmation: cancels it, with focus back on its action |

An action that asks first moves focus to its confirm button. After Mark as expected or a confirmed action, focus moves
to Undo; after Undo, back to the button that closed the card.

## Screen readers

The chart is a group named by `labels.chart`, read point by point from the keyboard; its caption also says what it
shows: “Daily spend from 1 Nov to 14 Nov. Usually $340–$470; on 14 Nov it was $1,640.” Show as table is a toggle button
(`aria-pressed`) that puts a real table in the chart's place. Causes, evidence and where it clusters are lists under
their own headings; a segment's share is read with `labels.segmentShare` (“46% of failing chats”). A confirmation is a
group named by its question. A status change is confirmed politely with the status's label.

## Content

- Give two weeks or so of `series` round the anomaly, each with `low` and `high` for the band, or `expected` alone.
- Set `metric`, `labels.chart` and `labels.share` in the page's words – “Spend”, “Daily spend”, “of the extra cost”.
- Put the likeliest cause first; shares are of the change, not the whole value.
- Write an action's `label` with its target – “Roll back to v13”, “Set a limit on Invoice matcher” – and give an
  irreversible one a `confirm` that lists what it does.

## Do

- Say why in a cause's `note` – “Retried every invoice up to 6 times after Thursday's parser change”.
- Use `done` to say what an action left behind – “Live chats are back on v13.”

## Don't

- Don't show an anomaly without the normal range or an expected value – that's what makes it read as one.
- Don't use it for slow drift; it's for one point or a few.

## Example

```html
<tc-anomaly-card id="spike" heading="Cost spike" metric="Spend" locale="en-US"></tc-anomaly-card>

<script type="module">
  import "@adamstavely/trenchcoat/anomaly-card";
  import "@adamstavely/trenchcoat/tokens.css";

  const spike = document.querySelector("#spike");
  const day = 86400000;
  const start = Date.UTC(2026, 10, 8);
  spike.format = { style: "currency", currency: "USD", maximumFractionDigits: 0 };
  spike.labels = { chart: "Daily spend", share: "of the extra cost" };
  spike.series = [410, 395, 420, 388, 402, 1640].map((value, i) => ({ at: start + i * day, value, expected: 400, low: 340, high: 460 }));
  spike.causes = [
    { id: "invoice", kind: "Agent", name: "Invoice matcher", share: 0.78, note: "Retried every invoice after a parser change" },
    { id: "large-1", kind: "Model", name: "large-1", share: 0.22 },
  ];
  spike.evidence = [{ id: "r1", label: "Run 8f2c · Invoice matcher", detail: "412k tokens · 6 retries", value: 38 }];
  spike.actions = [{ id: "limit", label: "Set a limit on Invoice matcher" }];
  spike.addEventListener("tc-action", (e) => console.log(e.detail.id, e.detail.target?.name));
</script>
```

```tsx
import { AnomalyCard, type AnomalyAction, type AnomalyCause, type AnomalyPoint } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const at = Date.UTC(2026, 10, 3);
const series: AnomalyPoint[] = Array.from({ length: 10 }, (_, i) => ({ at: at + (i - 5) * 86400000, value: i < 5 ? 4.4 : 3.8, expected: 4.4 }));
const causes: AnomalyCause[] = [{ id: "v14", kind: "Prompt", name: "Prompt v13 → v14", at, confidence: "high" }];
const actions: AnomalyAction[] = [
  { id: "rollback", label: "Roll back to v13", status: "rolled-back", done: "Live chats are back on v13.", confirm: { items: ["The instructions go back to v13"] } },
];

export function Drop() {
  return (
    <AnomalyCard
      title="Quality drop"
      metric="Correctness"
      at={at}
      series={series}
      causes={causes}
      actions={actions}
      statusLabels={{ "rolled-back": "Rolled back to v13" }}
      onAction={(id) => console.log(id)}
    />
  );
}
```
