<!-- Generated from the Trenchcoat gallery by npm run export:docs-md – edit the gallery's sources, not this file. -->

[← Overview](../README.md)

# Blocks

**Ready-made sections built from components**

Larger compositions such as a KPI board, a pricing table, an AI workspace or a task board. They combine several components with layout and sample data – drop one in to get a whole section of a page.

17 items · 17 files

- [AI Side Pane](ai-side-pane.md) – An assistant docked beside a page with a chat about what's on it – resizable, collapses to a rail, opens with ⌘. and becomes a sheet on narrow screens; model, settings, prompts and page context in the composer (uses `chat-composer`, `ai-answer`, `claim-answer`, `message-actions`, `prompt-starters`, `chat-history`, `reflection-gate`, `button`)
- [AI Workspace](ai-workspace.md) – Complete assistant app – sidebar, welcome, streaming chat and projects, built on the Chat Composer (uses `chat-composer`, `button`)
- [Audit Trail](audit-trail.md) – Who did what and when, for the record – grouped by day, with search, a filter by outcome, details on demand and a safe CSV export
- [Case Review](case-review.md) – One case ready for a person to decide – evidence, a timeline, the assistant's labelled suggestion, and a decision that needs a written reason (uses `fact-sheet`, `entity-timeline`, `agent-face`)
- [Evidence Gallery](evidence-gallery.md) – The images behind a set of claims – filter by attestation, compare and download in the image grid, and each item's attestation and linked-claim count in a sortable table beside it (uses `@adamstavely/trenchcoat/react`: `segmented-control`, `image-grid`, `data-table`)
- [File Details](file-details.md) – One file in one place – what it is, the team's flag on it, what's in it, its versions, and who it's shared with after their entitlements are checked (uses `team-flag-picker`, `file-summary`, `version-history`, `share-panel`)
- [Header Nav](header-nav.md) – The right end of an app header – notifications bell, app picker and the person's avatar, which opens their account card; one popover at a time, the three as one set of round buttons, and it fits a 320 px header (uses `@adamstavely/trenchcoat/react`: `notifications`, `app-picker`, `profile-menu`)
- [Live Session](live-session.md) – Work with a team of agents while they work – their conversation with a composer in the middle, the team's plan ticking off beside it, the shared context under it; picking an agent points at its steps and its messages (uses `collaboration-stream`, `meter-row`, `segmented-control`)
- [Logo Marquee](logo-marquee.md) – The endless “Trusted by” strip – a seamless loop that eases to a stop on hover, scrubs with inertia and lifts the hovered logo to colour, with a Pause / Play button (uses `button`)
- [Mission Control](mission-control.md) – The home of an agent product – what happened since you looked as a small chart and a line in words, who runs under whom as a tree, or every agent on its own lane of a live timeline (`view="lanes"`), and what needs you on the side, with one status filter (All, Running, Waiting, Failed) for all three; narrow, what needs you comes first (uses `agent-tree`, `agent-lanes`, `decision-inbox`, `segmented-control`)
- [Oversight Home](oversight-home.md) – A role's home dashboard – the headline that needs doing, the one thing first, KPI charts against last week and the service posture table with a state filter; switch roles at the top (uses `@adamstavely/trenchcoat/react`: `segmented-control`, `kpi-chart`, `data-table`, `button`)
- [Publish Readiness](publish-readiness.md) – What must pass before something is released – a summary card that opens a dialog with the checks as a progress tracker, sign-offs to give, and each blocker linked (uses `@adamstavely/trenchcoat/react`: `dialog`, `progress-tracker`, `button`)
- [Red-team Finding](red-team-finding.md) – What an adversarial test broke – a findings list, then the picked one's severity, failed invariants, scenario, evidence and a response timeline with undo (uses `@adamstavely/trenchcoat/react`: `agent-ledger`, `button`)
- [Session Panel](session-panel.md) – The side panel of a working session – tools, where it runs, how full its context is, its connectors, outputs, subagents and background tasks, and the changes it has made (uses `tc-panel-card`, `tc-subagent-list`).
- [Task Board](task-board.md) – Kanban board with drag and drop, quick add, a detail panel, search, label filters and a compact view (uses `button`)
- [Testimonial Wall](testimonial-wall.md) – The landing-page wall of quotes – columns that scroll endlessly in opposite directions, ease to a stop on hover and scrub with inertia, with a Pause / Play button (uses `button`)
- [Uncertainty Mix](uncertainty-mix.md) – Where an answer's uncertainty comes from – the overall mix with what each kind means and a short reading of what to do, and the same mix per part in a breakdown chart (uses `@adamstavely/trenchcoat/react`: `breakdown-chart`)
