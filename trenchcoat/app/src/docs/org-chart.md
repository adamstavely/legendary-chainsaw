---
pattern: tree
status: new
related: profile-header, person-links, org-unit-card, agent-tree
---

## Overview

Who reports to whom. Cards for people – a picture or initials, the name, title and team – joined by reporting lines,
top-down. Each manager's "6 reports" button folds their branch away or opens it again, and only open branches are
drawn, so a large organisation stays light. People without a manager start trees of their own, side by side.

Search by name, title or team: matches are marked, the branches above them open, the count shows, and Enter goes to
the next one. Pick a person and a strip under the chart shows their manager, them and their reports, each a button
that moves there. The drawing scrolls inside the card – drag empty space to pan, and zoom with − / + / Fit. In a
narrow container, or with `layout="list"`, it becomes an indented outline.

Agents can sit in the same tree as the people they work beside: `kind: "agent"` draws a rounded-square agent mark
instead of a picture, an "Agent" tag and who owns it (`owner`). `escalations` draw where a case goes when it's beyond
someone – a dashed arrow from one card to another, apart from the reporting lines – with a legend under the chart and
the paths in words.

## When to use

- Showing a team, a department or a whole organisation's reporting lines.
- Helping people find who someone works for, or who works for them.

## When not to use

- One unit's summary with its head and numbers – use [Org Unit Card](#/org-unit-card).
- A person's own page – use [Profile Header](#/profile-header).
- Agents starting sub-agents – use [Agent Tree](#/agent-tree).

## Anatomy

1. **Search** `.ui-org__search` – find a person, title or team, with the match count
2. **Zoom** `.ui-org__zoom` – zoom out, the scale, zoom in, Fit
3. **Card** `.ui-org__card` – picture or initials, name, title, team, and away or vacant
4. **Reports** `.ui-org__fold` – how many report to them; folds or opens the branch
5. **Lines** `.ui-org__group` – from a manager to a bar over their reports
6. **Strip** `.ui-org__strip` – the picked person's manager, them, and their reports
7. **Agent** `.ui-org__card[data-agent]` – the agent mark, `.ui-org__kind` ("Agent") and `.ui-org__owner`
8. **Escalations** `.ui-org__wire` – dashed arrows between cards; `.ui-org__legend` tells them from reporting lines, and
   `.ui-org__esc-list` says each in words

## Looks

Standard sets the header on a gray tray above a white card; Clean is one white card with the header as its first row.
People's cards are raised; a vacant role is a dashed outline with a plus where the picture would be; the picked person
is tinted; search matches get an amber ring. An agent's mark is a rounded square (people are circles) with a blue
"Agent" tag. Escalation arrows are dashed, in `--tc-org-escalation` (the warning colour), and are drawn only while both
ends show – in the outline, the paths are listed in words instead. A page can set `--tc-org-card-w` (196px), `--tc-org-gap` (the space a
reporting line crosses), `--tc-org-line` (its colour) and `--tc-org-view-h` (how tall the drawing grows before it
scrolls).

## Keyboard

| Key | Does |
| --- | --- |
| ↓ / ↑ | Next / previous person shown |
| → | Opens a folded branch, or moves to the first report |
| ← | Folds an open branch, or moves to the manager |
| Home / End | First / last person shown |
| * | Opens every sibling's branch |
| Enter or Space | Picks the person |
| Enter / Shift + Enter in the search | Next / previous match |
| Escape in the search | Clears it |

## Screen readers

- The chart is a `tree` named by the heading. Each person is a `treeitem` with their level, place among siblings,
  open or folded state and whether they're picked. Each is named by name and title, plus "vacant", "agent" or "away",
  and an agent's owner.
- One person is in the tab order at a time; the reports buttons are for the pointer, as → and ← do the same.
- The search's count is the field's description. Opening, folding, picking, matches and zoom are announced in a
  polite status line.
- The strip is a group named after the picked person, and its people are buttons.
- Escalations are a list named "Escalation paths" – "Grant intake escalates to Noah Fischer: Budgets over €250,000".
  The arrows and the legend are hidden from screen readers.

## Content

- List people in the order their manager would; reports are drawn in that order.
- Keep titles short ("Head of Data", not "Head of the Data and Analytics Function").
- Name vacant roles for the role ("Postdoctoral fellow"), with `status: "vacant"`.
- Name an agent for its job ("Grant intake"), give it a `title` for what it does and an `owner` – the person who
  answers for it.
- Give each escalation a short `reason`: when it happens ("Budgets over €250,000").

## Do

- Open the branches people came for with `expanded`, and pick the person with `selected`, when you link to the chart
  from someone's profile.
- Let the outline take over on phones – it reads better than a pinched tree.
- Open the branches at both ends of an escalation, so its arrow shows.

## Don't

- Put the whole company open at once – start folded and let search open the way.
- Use colour alone for status – away and vacant also say so in words.

## Example

```html
<tc-org-chart heading="Research"></tc-org-chart>
<script type="module">
  const chart = document.querySelector("tc-org-chart");
  chart.people = [
    { id: "res", name: "Tomás Reyes", title: "Head of Research" },
    { id: "r1", name: "Hana Sato", title: "Principal scientist", manager: "res" },
    { id: "r2", name: "Open role", title: "Postdoctoral fellow", manager: "r1", status: "vacant" },
  ];
  chart.addEventListener("tc-selected-change", (e) => console.log("picked", e.detail.person?.name));
</script>
```

```tsx
import { OrgChart, type OrgChartPerson } from "@adamstavely/trenchcoat/react";

export function Team({ people }: { people: OrgChartPerson[] }) {
  return <OrgChart title="Research" people={people} defaultSelected="r1" onSelectedChange={(id) => console.log(id)} />;
}
```
