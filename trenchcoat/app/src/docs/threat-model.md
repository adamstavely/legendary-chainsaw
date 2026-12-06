---
pattern: none
status: new
related: lineage-graph, risk-register, data-handling-policy, tool-permissions
---

## Overview

A data-flow diagram of an AI feature with its trust boundaries, and the threats found in it:
- **Elements** are the parts of the feature: actors, processes, data stores, external services and models. Each is a
  box whose shape and a word say its kind. They sit inside **trust boundaries**, dashed zones with a name, such as
  "Institute app" or "Third parties".
- **Flows** are arrows between elements, labelled with what moves. A flow that carries personal data or secrets is
  marked "Personal" or "Secret", and a flow that crosses a trust boundary gets a crossing mark and a heavier line.
- **Threats** are STRIDE findings – spoofing, tampering, repudiation, information disclosure, denial of service and
  elevation of privilege – each with a severity and a status (open, mitigated or accepted). They're numbered badges on
  what they threaten and a list beside the diagram.

Pick a threat in the list and its target lights up on the diagram, with the mitigation under it. Filter the list,
and the badges, by status. Press Enter on an element or a flow to list only its threats. The list is the accessible
primary view; the diagram says the same things in another form. In a narrow card the list comes first and the
diagram scrolls sideways under it.

## When to use

- Reviewing the security and privacy of an AI feature before launch: where its data goes, who it trusts and what can
  go wrong at each step.
- Tracking threats from a threat-modelling session through to mitigation.
- Showing an auditor or a data-protection officer where personal data leaves your boundary.

## When not to use

- Where one AI output came from – use `lineage-graph`.
- A list of risks with no system to draw – use `risk-register`.
- What a policy allows for each kind of data – use `data-handling-policy`.
- Which tools an agent may call – use `tool-permissions`.

## Anatomy

1. **Filters** `.ui-tmod__filters` – All, Open, Mitigated, Accepted, with counts
2. **Threat** `.ui-tmod__threat` – the number, the threat, its STRIDE category, severity, status and target
3. **Mitigation** `.ui-tmod__mitigation` – what's done about the picked threat, or why it's accepted
4. **Boundary** `.ui-tmod__zone` – a dashed trust boundary, named by `.ui-tmod__zone-label`
5. **Element** `.ui-tmod__node` – an actor, process, data store, external service or model
6. **Flow** `.ui-tmod__flow` – what moves, on its arrow `.ui-tmod__line`
7. **Mark** `.ui-tmod__mark` – Personal, Secret, or the boundary crossing
8. **Badge** `.ui-tmod__badge` – a threat's number on what it threatens
9. **Legend** `.ui-tmod__legend` – what the dashes and marks mean

## Looks

One look, Clean: a white card with the header as its first row. The diagram sits on a sunken panel, and the list is
beside it. Set these on the element to change the colours and the list's width: `--tc-threat-model-zone` (boundary
dashes), `--tc-threat-model-line` (arrows), `--tc-threat-model-lit` (the picked threat's target) and
`--tc-threat-model-list-w`.

## Keyboard

The diagram, the filters and the threat list are separate tab stops.

| Key | What it does |
|---|---|
| ← / → / ↑ / ↓ | In the diagram, moves to the previous or next element, then flow |
| ↑ / ↓ | In the list, moves between threats |
| Home / End | Moves to the first or last element, flow or threat |
| Enter / Space | On a threat, picks it and lights its target, or clears it; on an element or flow, lists only its threats |
| Escape | In the diagram, lists every threat again |

## Screen readers

The card is a region named by its heading. The list is a section named "Threats"; each threat is a toggle button
(`aria-pressed`) that reads its number, the threat, its category, severity, status and target: “1 Unpublished
manuscripts reach the model provider I Information disclosure Critical Open on Prompt”. The filters are toggle
buttons in a group named "Filter by status". The diagram is a group named "Data-flow diagram"; each element and flow
is a toggle button that reads its kind, name, boundary and threat count, and a flow also reads its marks, its ends and
what it carries: “Prompt, crosses a trust boundary Personal, from Upload & ask API to Hosted model. 1 threat, 1 open”. The boundary boxes, arrows
and badges are hidden; what they say is in the buttons. Picking a threat, filtering and narrowing are confirmed in a
polite status message.

## Content

- Name elements by what they are in your system: “PDF parser”, “Vector index”, not “Service 2”.
- Label flows with what moves, in a word or two: “Prompt”, “Embeddings”.
- Put "personal" and "secret" in a flow's `data` whenever it carries them; other entries are read out with it.
- Write threats as what could happen, not as a category: “A crafted PDF exploits the parser”.
- Give accepted threats a reason in `mitigation`.

## Do

- Draw every place data crosses a trust boundary – that's where most threats are.
- Keep the diagram to the feature under review, roughly a dozen elements.
- Set `x` and `y` when the automatic columns put arrows across boxes.

## Don't

- Don't model a whole platform in one diagram; split it by feature.
- Don't use the badges alone to report status – the list is the record.
- Don't mark every flow "Personal" to be safe; the mark only helps when it's true.

## Example

```html
<tc-threat-model id="model" heading="Threat model"></tc-threat-model>

<script type="module">
  import "@adamstavely/trenchcoat/threat-model";
  import "@adamstavely/trenchcoat/tokens.css";

  const model = document.querySelector("#model");
  model.boundaries = [{ id: "app", label: "Institute app" }, { id: "vendor", label: "Third parties" }];
  model.elements = [
    { id: "user", kind: "actor", label: "Researcher" },
    { id: "api", kind: "process", label: "Upload API", boundary: "app" },
    { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor" },
  ];
  model.flows = [
    { id: "f1", from: "user", to: "api", label: "Upload", data: ["personal"] },
    { id: "f2", from: "api", to: "llm", label: "Prompt", data: ["personal"] },
  ];
  model.threats = [
    { id: "t1", target: "f2", category: "I", title: "Manuscripts reach the provider", severity: "critical", status: "open" },
  ];
  model.addEventListener("tc-selected-change", (e) => console.log(e.detail.selected));
</script>
```

```tsx
import { useState } from "react";
import { ThreatModel, type Threat, type ThreatElement, type ThreatFlow } from "@adamstavely/trenchcoat/react";
import "@adamstavely/trenchcoat/tokens.css";

const elements: ThreatElement[] = [
  { id: "api", kind: "process", label: "Upload API", boundary: "app" },
  { id: "llm", kind: "model", label: "Hosted model", boundary: "vendor" },
];
const flows: ThreatFlow[] = [{ id: "f1", from: "api", to: "llm", label: "Prompt", data: ["personal"] }];
const threats: Threat[] = [{ id: "t1", target: "f1", category: "I", title: "Manuscripts reach the provider", severity: "critical", status: "open" }];

export function Model() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <ThreatModel
      title="Threat model"
      boundaries={[{ id: "app", label: "Institute app" }, { id: "vendor", label: "Third parties" }]}
      elements={elements}
      flows={flows}
      threats={threats}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}
```
