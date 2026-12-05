# AI configuration – category review

The 37 components in the gallery's "AI configuration" category ([catalog.ts:38](../app/src/catalog.ts)): are they shown,
are they needed, do any duplicate each other or components elsewhere, and do they belong here?

## Summary

- **All 37 are shown and complete.** Each has an element, React and docs wrappers, a gallery demo, a docs page and
  tests (6–26 tests each). All extend `TcElement` with a unique `ui` prefix. None still uses the old
  `TcSettingsElement` form from `ai-config-brief.md`.
- **"Shown" means the gallery only.** Screens were removed in #173, and no block uses any of the 37. Three are
  composed by other elements: `embed-configurator` embeds `embed-widget`, `chat-composer` embeds `model-settings`
  in a popover, and `workflow-canvas` fires `tc-add-request` for a page to open `step-picker`.
- **One real duplicate:** `workflow-canvas` and `flow-builder`.
- **Five overlaps to settle** (different jobs, shared vocabulary): data controls, spend and budgets, triggers, evals,
  and rate limits.
- **About 8 are filed in the wrong category.** At 37 entries this is the second-largest category, and it mixes
  configuration with runtime surfaces, monitoring and onboarding.
- `multimodal-input` is the only one missing from the generative catalog. That's on purpose: it's on the deny list in
  `scripts/gen-schemas.mjs` with `chat-composer` and `dropzone`. That list also shows it's a chat input, not config.

## Inventory

| # | Component | Prefix | Tests | Verdict |
|---|---|---|---|---|
| 1 | provider-connection | prv | 18 | Keep. Core |
| 2 | configuration-release-control | rls | 17 | Keep. Core |
| 3 | mcp-connection-manager | mcs | 13 | Keep. Core |
| 4 | data-handling-policy | dhp | 15 | Keep. Overlap B (org level) |
| 5 | conversation-annotation | cva | 21 | Keep. Move: review/eval, not config |
| 6 | multimodal-input | mmi | 13 | Keep. **Move to AI & chat** |
| 7 | model-settings | mset | 15 | Keep. Core (also used by chat-composer) |
| 8 | instruction-editor | ied | 15 | Keep. Core |
| 9 | output-schema-builder | osb | 17 | Keep. Core |
| 10 | tool-configuration | tdef | 16 | Keep. Core |
| 11 | knowledge-source-manager | ksm | 24 | Keep. Core |
| 12 | retrieval-settings | rset | 19 | Keep. Core |
| 13 | evaluation-dataset-editor | eds | 26 | Keep. Overlap D |
| 14 | model-routing | mrt | 18 | Keep. Core |
| 15 | workflow-canvas | wfc | 16 | **Duplicate A** |
| 16 | step-picker | stp | 6 | Keep. Companion to workflow-canvas (few tests) |
| 17 | step-inspector | sti | 8 | Keep. Companion to workflow-canvas |
| 18 | secrets-manager | sec | 8 | Keep. Distinct from api-keys (write-only, inbound) |
| 19 | trigger-list | trl | 10 | Keep. Overlap C |
| 20 | deploy-channels | dpc | 8 | Keep. Pair with channel-setup |
| 21 | channel-setup | chs | 10 | Keep. Pair with deploy-channels |
| 22 | embed-configurator | emc | 12 | Keep. Composes embed-widget |
| 23 | embed-widget | emw | 15 | Keep. **Move to AI & chat** (visitor-facing chat, not config) |
| 24 | quality-alerts | qal | 9 | Keep. Overlap D |
| 25 | judge-sampling | jsm | 7 | Keep. Overlap D (few tests) |
| 26 | ai-column-create | aic | 11 | Keep. **Move to Data & charts** (near enrichment-grid) |
| 27 | rate-limit-status | rlst | 8 | Keep. Overlap E; monitoring, not config |
| 28 | quickstart | qks | 9 | Keep. **Move to Feedback & onboarding** |
| 29 | skill-library | skl | 16 | Keep. Pair with skill-detail |
| 30 | skill-detail | skd | 12 | Keep. Pair with skill-library |
| 31 | spend-limits | spl | 9 | Keep. Overlap F |
| 32 | budget-alerts | bal | 9 | Keep. Overlap F |
| 33 | model-access | mac | 10 | Keep. Distinct from model-picker (governance vs per-chat choice) |
| 34 | data-region | drg | 7 | Keep. Workspace governance (few tests) |
| 35 | data-controls | dcl | 8 | Keep. Overlap B (personal level); account settings, not AI config |
| 36 | flow-builder | flb | 14 | **Duplicate A** |
| 37 | rate-limit-planner | rlp | 9 | Keep. Overlap E |

## Duplicate

### A. workflow-canvas ↔ flow-builder

Both edit an agent or automation workflow made of typed steps (trigger, AI, tool, condition, approval) with branches,
and both colour steps by status during a run.

- `workflow-canvas`: a free-form node graph with pan, zoom, ports and drag. It **also has a list view** of the same
  steps. Adding a step defers to `step-picker`, and settings to `step-inspector`.
- `flow-builder`: a top-down column with If / else paths, undo/redo and a test run. It has **its own private "+" step
  menu** (`flow-builder.ts:367`), which duplicates `step-picker`.

Two step models, two event shapes (`tc-nodes-change`/`tc-edges-change` vs `tc-flow-change`) and two step menus
for one job. Options:

1. **Keep both, and position them** (recommended if both are wanted): canvas for complex graphs, builder for simple
   linear automations. Make `flow-builder`'s "+" open `tc-step-picker`, share the step-kind labels and icons, and say
   in both docs pages when to use which.
2. **Merge**: make the top-down flow a third `view` of `workflow-canvas` (it already has `canvas | list`), then
   retire `flow-builder`.

## Overlaps (keep both, align them)

- **B. data-controls ↔ data-handling-policy.** The same settings (training on chats, history, memory, deletion) at two
  levels: a person's and the organization's. Share the wording and value types. Ideally `data-controls` shows when an
  organization policy locks a switch. `data-controls` is end-user account settings, so file it with the other
  account and profile components.
- **C. trigger-list ↔ trigger-builder (Agents).** List and editor for the same thing, in different categories. The
  Edit button on `trigger-list` should lead to `trigger-builder`. Put them in the same category, and cross-link the
  docs.
- **D. evaluation-dataset-editor, judge-sampling, quality-alerts ↔ eval-criteria-editor (Agents), eval-scorecard,
  quality-trend, quality-drop (Data & charts).** The evaluation workflow is split across three categories.
  `conversation-annotation` sends examples into the dataset. Group them.
- **E. rate-limit-status ↔ rate-limit-planner.** One watches, one plans. They're complementary, not duplicates.
  `rate-limit-status` is monitoring and could sit with usage-meter and seat-usage.
- **F. spend-limits ↔ budget-alerts ↔ budget-guard (Agents).** Caps per member, team or key; alerts on the monthly
  budget; caps on a single live run. Three different scopes, but the actions at the cap (Block / Warn / Notify vs
  warn / stop) and the meters should use the same words and tokens.

Checked and **not** duplicates: secrets-manager vs api-keys (write-only secrets agents use vs workspace keys shown
once); model-access vs model-picker vs model-routing (governance vs per-chat choice vs routing); tool-configuration
vs tool-permissions vs skill-detail (definition vs access matrix vs a skill's tool list); mcp-connection-manager vs
integration-settings (MCP servers vs one service's settings card).

## Categorization (done)

37 entries was too many for one sidebar group. "AI configuration" is now six groups, placed after Agents in
`catalog.ts`, each in alphabetical order:

| Group | Components |
|---|---|
| Models & providers | model-access, model-routing, model-settings, provider-connection, rate-limit-planner, rate-limit-status |
| Agent definition | instruction-editor, knowledge-source-manager, mcp-connection-manager, output-schema-builder, retrieval-settings, secrets-manager, skill-detail, skill-library, tool-configuration |
| Workflows & triggers | flow-builder, step-inspector, step-picker, trigger-builder (from Agents), trigger-list, workflow-canvas |
| Deploy & release | channel-setup, configuration-release-control, deploy-channels, embed-configurator |
| Evaluation & quality | conversation-annotation, eval-criteria-editor (from Agents), evaluation-dataset-editor, judge-sampling, quality-alerts |
| Governance & spend | budget-alerts, data-controls, data-handling-policy, data-region, spend-limits |
| Moved out | multimodal-input, embed-widget → AI & chat · ai-column-create → Data & charts · quickstart → Feedback & onboarding |

`data-controls` sits in Governance & spend beside `data-handling-policy` (overlap B), because there's no account
settings category. Tag names, docs slugs and the registry are unchanged. The docs pages were regenerated with
`npm run export:docs-md`. The new-component skill no longer names "AI configuration" as its example of a
deliberately ordered category, since every category is now alphabetical.

## Smaller findings

- Lowest test counts: step-picker (6), data-region (7), judge-sampling (7). Worth a look against new-component-brief.
- In ten files the first JSDoc is "Details of the events" (workflow-canvas, step-picker, step-inspector,
  deploy-channels, channel-setup, rate-limit-status, rate-limit-planner, quickstart, data-region, data-controls). Harmless, but the first comment is where a reader expects
  the summary.
