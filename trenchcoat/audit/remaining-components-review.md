# Remaining components and blocks – consolidation review

Covers every gallery category not already reviewed (Agents, AI configuration and AI & chat had their own passes): Charts,
Data & charts, Inputs & controls, Utilities, Trust & calibration, People & profiles, Research & portfolio, Workspace &
sessions, Search, Feedback & onboarding – 265 components – plus all 27 blocks. Each verdict was made from the element
source (`src/elements/<slug>.ts`), not the name. Verdicts: **Keep**, **Duplicate**, **For show**, **Fold in** (becomes a
prop or variant of another component), **Move** (wrong category).

> **Status, 2026-12-05.** The 14 "clearest merges" are done, apart from `claim-answer`/`cited-answer`, which the AI & chat review is handling: 34 tags folded into their survivors, with 3 new tags (`text-details`, `record-list`, `anomaly-card`). Also removed: the blocks `pricing-plans`, `agent-gallery`, `metrics-dashboard`, `client-context` and `invoice-credit`, and the components `project-card`, `element-inspector`, `network-log`, `route-map`, `web-vitals`, `fine-tune-card`, `stories` and `subprocessor-list`. See CHANGELOG.md.

## Headline

- **About 85 of the 265 components could go**: roughly 25 duplicates, 30 fold-ins and 30 for-show. Charts is in the
  best shape; most of the cuts are in People & profiles, Research & portfolio and Trust & calibration, where the
  components are one scenario (an intel case file, an academic portfolio, enterprise compliance) presented as generic.
- **Blocks: 13 of 27 compose no components.** They are monolithic components filed as blocks. 7 are for show.
- **The biggest problem isn't extra tags but primitives built again.** No element composes `select`, `tooltip`,
  `checkbox`, `radio-group`, `number-field`, `slider-field` or `sparkline`. 51 elements build their own listbox, 28 their
  own switch, and about 13 draw their own SVG charts beside the shared chart engine.
- **Categories need restructuring.** Proposed new groups: *Navigation & shell*, *Developer platform*, *Governance &
  compliance*, *Billing & usage*. `gauge`, `heatmap`, `radar-chart` and `sparkline` move into Charts.

## Top consolidations (by lines saved and how clear the case is)

| # | Cluster | Survivor | Goes away |
|---|---|---|---|
| 1 | Inline text scanners: same props, events and `internal/inline-details.ts` | one `text-details` with `kinds` | coordinate-, entity-, identifier-, time-, isbn-details |
| 2 | Masked record lists: copy-pasted `render()` on `internal/masked-rows.ts` | `asset-list` → `record-list` | account-list, document-list, contact-channels, place-list, watchlist |
| 3 | Answer with claims | `cited-answer` name, `claim-answer` code | claim-answer (+ reasoning-flags as `flags`) |
| 4 | Anomaly card | `anomaly-card` | quality-drop, cost-anomaly |
| 5 | Pie family (same `PieBase`) | `pie-chart inner-radius` | donut-chart |
| 6 | Line family | `line-chart fill/stack` | area-chart, stream-graph |
| 7 | Bars | `bar-chart mark/reference-lines`, `funnel-chart layout="list"` | lollipop-chart, week-bars, stage-bars |
| 8 | Activity views | `calendar-heatmap` (+ `layout="month"`), `heatmap layout="clock"` | activity-calendar, active-days, activity-clock |
| 9 | Breakdowns | `breakdown-chart` (+ `view="ranked"`), `segmented-bar` | spend-breakdown, top-spenders, compact-breakdown |
| 10 | Rings | `gauge variant="segments"` | score-ring, coverage-ring |
| 11 | Checklists | `progress-tracker` (+ groups, step action) | setup-guide, tips-panel |
| 12 | Background work | `background-tasks` | running-now (Agents) |
| 13 | Sessions | `chat-history group-by` | session-list |
| 14 | Lineage | `lineage-graph` | traceability-spine |
| 15 | Facets | `facet-sidebar` (+ `name`, windowing) | filter-menu |
| 16 | Mission views (same `TcMissionBase`) | `mission-control view="tree|lanes"` | mission-timeline |
| 17 | Reliance | `reliance-gauge` (rebuilt on `tc-gauge`) | engagement-quality |
| 18 | Workflow editors | `flow-builder` | playbook-canvas (4th workflow editor) |

## Cross-cutting fixes (shared internals, not merges)

- Make the big inputs compose the basic controls (`select`, `switch`, `tooltip`, `dropzone`); `stepper-form` holds its
  own tag-input and radio copies.
- Move hand-drawn charts onto the chart engine: kpi-chart, quality-trend, change-impact, cost-waterfall, money-flow
  (→ sankey), budget-burn/capacity-bars (→ bullet), grade-distribution/provenance-summary (→ segmented-bar),
  citation-sections (→ donut), reliance-gauge (→ gauge).
- Tables built by hand → `data-table`: enrichment-grid, import-review, subprocessor-list, reliance-gauge.
- One notice shell for capability-notice, ai-disclosure, guardrail-notice.
- `internal/schedule` for trigger-builder, routine-form, saved-search-alerts.
- PR state icons pasted three times (pr-link, pull-request, change-list); `pull-request` should use `tc-check-status compact`.
- `internal/` for `factBand` (exported from public `fact-sheet.ts`), presence/local time (person-hovercard, team-roster),
  Gantt layout (roadmap-timeline, plan-vs-actual), HTTP method colours (api-reference-nav, endpoint-bar).
- **Bug:** `ai-search` and `command-menu` both bind `mod+k` by default (`ai-search.ts:101`, `command-menu.ts:195`).

## For show (remove, or move to examples)

- **Components:** stories, fine-tune-card, network-log, element-inspector, route-map, web-vitals, integration-settings,
  todo-list, reaction-bar, year-list, biometric-status, fingerprint-card, travel-itinerary, evidence-list,
  citation-badge, publication-impact, gap-exposure, priority-list, investment-balance, agreement-tracker,
  confidence-brief, knowledge-promotion, project-card, experiment-card, change-summary, billing-schedule (sample
  catalog by default).
- **Blocks:** logo-marquee, testimonial-wall, pricing-plans, agent-gallery (KPIs hashed from the id), metrics-dashboard
  (seeded random data only), client-context, invoice-credit.

## Blocks

- **Compose components (keep):** ai-side-pane, session-panel, file-details, evidence-gallery, case-review, header-nav,
  oversight-home, mission-control, live-session, publish-readiness, red-team-finding, uncertainty-mix, run-inspector.
- **Duplicate a component:** app-directory → `integration-picker layout="directory"`; run-inspector →
  `trace-waterfall view="cards"`; access-review → `access-grants mode="certify"`; kpi-board → rebuild on `kpi-chart`
  or drop (oversight-home covers it).
- **Rebuild on components:** ai-workspace (chat-history, ai-answer, message-actions); live-session should use
  `tc-agent-plan`; uncertainty-mix should use `tc-segmented-bar`.
- **Should be components:** task-board (or drop, since delegate-board covers it), audit-trail.

The per-category inventories follow: every slug, its size, what uses it, the verdict and code evidence.


---

## Charts – consolidation review (39 slugs)

Paths below are relative to the worktree root. "Used by" counts only other elements, blocks or app code, not a slug's
own demo, docs, perf or schema files. Almost every chart is "used by" `internal/chart/spec.ts` + `loaders.ts`, which
means `<tc-chart>` and `<tc-small-multiples>` can draw it from a JSON spec. That is the generative-UI path, so it counts
as real use. Three slugs have no consumer at all: `stage-bars`, `week-bars`, `small-multiples`. `small-multiples` is
itself a spec consumer, so it is fine.

### Summary

- **Charts is already the healthiest category.** 33 of the 39 slugs sit on one shared engine,
  `src/elements/internal/chart/` (`TcChartElement`, `XYChart`, `PieBase`, plus stats, scale, stack, kde, hierarchy and
  more; about 280 KB shared). They are also registered as spec types in `internal/chart/spec.ts:108-148`. The
  shared-internals work the ADR asks for is done here. What remains is tag count, not duplicated code.
- **Two exact twins.** `stage-bars` duplicates `funnel-chart` (stages, value, share of the first stage). `week-bars` is
  `bar-chart` plus a goal line and a week pager. Neither uses the chart engine: both extend `TcElement` with hand-drawn
  bars and their own table. Neither is in the spec registry, and nothing composes them. **Remove both.** Fold the one
  real idea in each into the host.
- **Variants that are only a prop.** These could be removed as tags:
  - `donut-chart` = `pie-chart inner-radius`. Both are ~3 KB subclasses of `PieBase`.
  - `area-chart` = `line-chart` with fill and stack. Both are ~3 KB subclasses of `XYChart`, and `line-chart` already
    has an `area` flag.
  - `lollipop-chart` = `bar-chart mark="lollipop"`.
  - `stream-graph` = an area `stack="stream"` mode.
  - `ridgeline-chart` = `box-plot variant="ridgeline"`. It uses the same `kde()` as box-plot's violin.

  Keep `"donut"`, `"area"`, `"stream"`, `"lollipop"` and `"ridgeline"` as spec aliases in `spec.ts`, so `<tc-chart>`
  specs and generative prompts don't break.
- **Keep the rest.** Each has its own encoding, data model or computation: dumbbell, slope, bump, bullet, segmented-bar,
  waterfall, pareto, combo, funnel, histogram, box-plot, beeswarm, bubble, hexbin, candlestick, sankey, chord, network,
  treemap, sunburst, marimekko, waffle, venn, parallel, rose, radial-bar, calendar-heatmap, chart, small-multiples.
- **The duplication sits outside this category.** These are left to other reviewers, but flagged here. These elements
  redraw charts by hand instead of composing the chart engine:
  - `compact-breakdown` (≈ `segmented-bar`)
  - `activity-calendar` (≈ `calendar-heatmap`)
  - `cost-waterfall` (≈ `waterfall-chart`)
  - `money-flow` (≈ `sankey-chart`)
  - `kpi-chart`, `quality-trend` (≈ `line-chart`)
  - `breakdown-chart`, `spend-breakdown` (≈ `bar-chart` stacked)
  - `grade-distribution`, `audience-mix`
  - `radial-bar-chart variant="rings"` overlaps `score-ring` and `coverage-ring`.
- **Move into Charts.** `gauge`, `heatmap`, `radar-chart` and `sparkline` are chart-engine spec types
  (`spec.ts:145-148`), but they are filed under "Data & charts".

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| area-chart | 2.9 | spec, small-multiples | Fold in → line-chart | `XYChart` subclass that differs only by `isArea=true` + `stack` (area-chart.ts:34,38); line-chart already has `area` (line-chart.ts:34) |
| bar-chart | 20.2 | spec, small-multiples | Keep (host) | Grouped/stacked/percent, both orientations, sort; the bar survivor |
| beeswarm-chart | 14.5 | spec | Keep | Point-level distribution with labels and a canvas path; nothing else lays out non-overlapping dots |
| box-plot | 13.4 | spec | Keep (host) | Quartiles/whiskers/outliers and already `variant="violin"` (box-plot.ts:79); host for ridgeline |
| bubble-chart | 31.4 | spec | Keep | x/y/size scatter with trend line + band; also the scatter plot |
| bullet-chart | 12.2 | spec | Keep | Value against target and qualitative ranges; a distinct encoding |
| bump-chart | 11.7 | spec | Keep | Computes ranks from values over many periods; not a line-chart option |
| calendar-heatmap | 27.5 | spec | Keep (survivor vs activity-calendar) | Date accessor, multi-year rows, canvas above 4k days, chart-engine events/table |
| candlestick-chart | 29.2 | spec | Keep | OHLC + volume + moving averages + brush; niche but real |
| chart | 5.4 | is the spec router (uses every chart) | Keep | The JSON-spec entry point: validates, then mounts the named chart (chart.ts:58-80) |
| chord-chart | 12.5 | spec | Keep | Two-way flows between groups; uses `internal/chart/chord.ts` |
| combo-chart | 20.0 | spec | Keep | Bars + lines on a shared x with a second axis |
| donut-chart | 3.9 | spec | Fold in → pie-chart | `PieBase` subclass; the only differences are `inner()` and the centre/legend props (donut-chart.ts:35-55 vs pie-chart.ts:32-41) |
| dumbbell-chart | 11.7 | spec | Keep | The gap between two values per item (start/end); different read from slope |
| funnel-chart | 10.3 | spec | Keep (survivor vs stage-bars) | Steps with rates from previous or first step |
| hexbin-chart | 15.7 | spec | Keep | Density binning for dense scatters; count/sum/mean aggregate |
| histogram | 15.5 | spec | Keep | Bins raw values (Freedman–Diaconis), cumulative, density; bar-chart can't do this |
| line-chart | 2.7 | spec, small-multiples | Keep (host) | Base XY line; absorbs area-chart |
| lollipop-chart | 11.4 | spec | Fold in → bar-chart | Same label/value + orientation + sort as bar-chart, a stem+dot mark instead of a rect; single series only |
| marimekko-chart | 10.0 | spec | Keep | Two-dimensional shares (column width × stack); niche, first cut if trimming |
| network-graph | 27.3 | spec | Keep | Generic force graph; relationship-graph is ego-centred, so this is not a dupe |
| parallel-chart | 16.3 | spec | Keep | Parallel coordinates, multi-axis |
| pareto-chart | 11.9 | spec | Keep | Sorts and computes the running share + threshold; combo-chart would need precomputed data |
| pie-chart | 2.4 | spec | Keep (host) | Absorbs donut |
| radial-bar-chart | 18.4 | spec | Keep | Progress-to-max rings; its `variant="rings"` overlaps score-ring/coverage-ring (other reviewer) |
| ridgeline-chart | 12.1 | spec | Fold in → box-plot | Same group/value channels and the same `kde()` from `internal/chart/stats` as box-plot's violin |
| rose-chart | 13.4 | spec | Keep | Equal-angle wedges sized by area (√value) + series rings; not pie geometry |
| sankey-chart | 12.9 | spec | Keep (survivor vs money-flow's drawing) | Generic staged flow |
| segmented-bar | 10.2 | spec | Keep (survivor vs compact-breakdown) | One whole split into a bar + list, on the chart engine |
| slope-chart | 12.2 | spec | Keep | Two-moment change with labels at both ends; could be line-chart + 2 x values, but the labelling earns it |
| small-multiples | 23.7 | none (consumer itself) | Keep | Faceting over any spec type, shared y, linked hover (`sync`) |
| stage-bars | 29.8 | **none** | Duplicate → funnel-chart | Stages with values and share of the first stage = funnel; own `TcElement` rendering (stage-bars.ts:101) |
| stream-graph | 12.8 | spec | Fold in → area (line-chart) | A stacked area with `offset` wiggle/silhouette + reorder (stream-graph.ts:55-57) |
| sunburst-chart | 14.0 | spec | Keep | Hierarchy in rings; shares `hierarchy.ts` with treemap |
| treemap | 11.8 | spec | Keep | Hierarchy as area |
| venn-diagram | 20.3 | spec | Keep | 2–3 set overlaps; nothing else does this |
| waffle-chart | 13.4 | spec | Keep | Share as a count out of 100 with a big figure; distinct reading from pie |
| waterfall-chart | 13.5 | spec | Keep (survivor vs cost-waterfall's drawing) | Start → steps → end totals |
| week-bars | 25.5 | **none** | For show / fold into bar-chart | A 7-bar chart + goal line + week pager on its own `TcElement` (week-bars.ts:105-127); not in the spec |

### Duplicates & merges

#### stage-bars → funnel-chart (remove stage-bars)
- **Same data.** `funnel-chart` takes `label`/`value` per step, with rates against the previous or the first step
  (funnel-chart.ts:43-51). `stage-bars` takes `stages: {label, value}[]` and shows each stage's "share of the first
  stage" (stage-bars.ts:12-23, 109).
- **No engine, no consumers.** `stage-bars` extends `TcElement` (stage-bars.ts:101) and redraws bars, a table view
  (stage-bars.ts:341), motion and keyboard handling. It is not in `spec.ts`, and nothing composes it.
- **funnel-chart survives.** Add `layout="list"`: horizontal pills left-aligned in rows instead of centred bars, which
  is all stage-bars draws.
- **Period switcher and headline.** The `ranges`/`range` switch and the rolling headline with `delta` are card chrome.
  `compact-breakdown` and `week-bars` repeat them too. Do not copy them into the funnel. Extract a shared internal
  `period-switch` (switcher + rolling headline + delta chip) that any chart card can opt into. This is the
  "extract a shared internal" case.

#### week-bars → bar-chart (remove week-bars)
- **What it is.** One series of 7 values with a dashed goal line. Bars at or over the goal are emphasised, and a week
  pager moves between weeks (week-bars.ts:11-21, 113-119). Own `TcElement`, own table (week-bars.ts:275), no engine,
  no consumers.
- **bar-chart survives and needs:**
  - `reference-lines`: `XYChart` already has this (xy.ts:80). Lift it to `TcChartElement` or copy it to bar-chart.
  - Threshold highlight: `highlight` already accepts a predicate (`Highlight<T>`, element.ts:121), so "≥ goal" is
    `.highlight=${(r) => r.value >= goal}`.
- **Leave the week pager out.** It is a narrow scenario; a page swaps `data`.

#### pie-chart + donut-chart → pie-chart
- **Same base.** Both extend `PieBase`. Pie returns `inner() = 0` (pie-chart.ts:39). Donut returns its `innerRadius`
  and adds `centerValue`, `centerLabel` and `legend` (donut-chart.ts:35-55). The hooks for those (`legendAt`,
  `centerNumber`) already live in `PieBase` (internal/chart/pie.ts:44-52).
- **Merge.** Move donut's five props onto pie-chart. Set `inner-radius` default 0; when it is > 0, centre and legend
  default to "total" and "auto". The spec type `"donut"` becomes an alias for `pie` with `innerRadius: 0.62`.
- **What it saves.** About 4 KB and one tag. Nothing in the engine changes.

#### line-chart + area-chart (+ stream-graph) → line-chart
- **Same base.** line-chart and area-chart are both `XYChart` subclasses (2.7 KB and 2.9 KB). They differ only by the
  `isArea` flag, line's `dots`/`area` and area's `stack` (line-chart.ts:32-38, area-chart.ts:34-38). `line-chart area`
  already draws a filled single series.
- **Merge.** Replace the constant `isArea` with `fill="none|under|area"` plus `stack="none|stacked|percent"` on
  line-chart.
- **stream-graph.** It is the same stacked-area idea with `offset="wiggle|silhouette"` and `reorder`
  (stream-graph.ts:55-57), but it has its own 12.8 KB renderer instead of `XYChart`. Fold it in as `stack="stream"`
  (wiggle offset) once `XYChart`'s stacker takes an offset.
- **Spec aliases.** Keep `area` and `stream` as aliases.
- **Lower priority than the pie merge.** The code is already shared, so this only reduces tag count.

#### bar-chart + lollipop-chart → bar-chart
- **Same imports and props.** Both use `axisXBand`, `scaleBand`, `fitDomain` and `resolveHighlight`
  (bar-chart.ts:3-14 vs lollipop-chart.ts:3-10). Lollipop's props (`label`, `value`, `orientation`, `sort`;
  lollipop-chart.ts:44-50) are a subset of bar-chart's (`x`, `y`, `orientation`, `sort`; bar-chart.ts:46-56).
- **The only difference is the mark.** It is a stem plus a dot instead of a rounded rect.
- **Merge.** Add `mark="bar|lollipop"` to bar-chart; with lollipop, only `layout="grouped"` applies.

#### box-plot + ridgeline-chart → box-plot
- **Same channels and maths.** Both take `group` + `value` and both call `kde()` from `internal/chart/stats`
  (box-plot.ts:10, ridgeline-chart.ts:10). box-plot already switches its mark with
  `variant: "box" | "violin" | "both"` (box-plot.ts:28, 79).
- **Merge.** Add `variant="ridgeline"`, which brings `overlap`, `bandwidth` and `sort` across
  (ridgeline-chart.ts:66-70).
- **Weakest of the merges.** The layout differs: overlapping horizontal rows vs side-by-side columns. If the merge
  makes box-plot too large, keeping ridgeline as-is is defensible.

#### Cross-category clusters (verdicts belong to the Data & charts / other reviewers)

**Mine:** these clusters are mapped below for the other reviewers. My only verdict in them is which chart-engine
element should survive.

- **calendar-heatmap vs activity-calendar.** Same picture: a column per week, a row per weekday, a shaded day.
  - activity-calendar (25.5 KB, `TcElement`, own scale in `internal/activity-scale`) has stepped `levels`, null-day
    outlines and selection. It is only "used" by `generative-ui.md`.
  - calendar-heatmap has the engine: spec support, table view, canvas, multi-year.
  - **calendar-heatmap survives.** It needs `levels` (stepped shading), an outline for null days, and selected-day
    state.
- **heatmap vs calendar-heatmap.** Not duplicates. heatmap is a generic rows × columns matrix with diverging scales;
  calendar-heatmap lays dates out as weeks. Keep both.
- **segmented-bar vs compact-breakdown.** Same job: one total → a thin stacked bar + a ranked list (segmented-bar.ts:12;
  compact-breakdown.ts header). compact-breakdown (34.8 KB, no engine) adds a period switch and a big rolling number.
  **segmented-bar survives**, plus the shared `period-switch` internal above.
- **waterfall-chart vs cost-waterfall** (Agents). cost-waterfall (26.3 KB) draws its own waterfall. It should compose
  `tc-waterfall-chart` (or use its internals) for the bars and keep its run-specific rows.
- **sankey-chart vs money-flow** (People). money-flow draws its own flow bands; it could reuse `internal/chart/sankey.ts`
  layout.
- **line-chart vs kpi-chart / quality-trend.** Both draw multi-line charts by hand with no `internal/chart` import. Each
  should compose `tc-line-chart bare`, which has `lower`/`upper` bands (xy.ts:84-86) and `referenceLines` for
  quality-trend's band and change pins.
- **bar-chart vs breakdown-chart (50.8 KB) / spend-breakdown.** Both draw their own stacked bars.
- **radial-bar-chart `variant="rings"` vs score-ring / coverage-ring / gauge.** These overlap on "progress as a ring".
- **gauge, heatmap, radar-chart, sparkline.** Already chart-engine spec types (spec.ts:145-148) → see Moves.

### Fold-ins

| Fold | Host | Proposed prop / variant | Spec alias kept |
|---|---|---|---|
| donut-chart | pie-chart | `inner-radius` (0 = pie), `center-value`, `center-label`, `legend` | `donut` |
| area-chart | line-chart | `fill="none\|under\|area"`, `stack="none\|stacked\|percent"` | `area` |
| stream-graph | line-chart (area mode) | `stack="stream"` + `offset="wiggle\|silhouette"`, `reorder` | `stream` |
| lollipop-chart | bar-chart | `mark="bar\|lollipop"` | `lollipop` |
| ridgeline-chart | box-plot | `variant="ridgeline"` + `overlap`, `bandwidth` | `ridgeline` |
| week-bars | bar-chart | `reference-lines` (goal) + predicate `highlight`; drop the week pager | – (wasn't a spec type) |
| stage-bars | funnel-chart | `layout="list"` (pill rows); period switch via a shared internal | – |

Considered and rejected:
- **dumbbell → slope.** Same before/after data, but one shows the gap and the other the rank change.
- **pareto → combo.** Pareto does its own sort and running-share computation.
- **hexbin → bubble.** Binning is a different computation.
- **rose → pie.** Different geometry (r ∝ √value, equal angles).
- **sunburst → donut.** A hierarchy vs a flat list.
- **small-multiples → `chart facet=`.** Possible, but small-multiples' grid, shared axes and linked hover are a real
  layout layer.

### For show

- **week-bars.** A single-scenario dashboard card: "documents reviewed this week vs goal", with a hardcoded 7-day shape,
  `today` marker and week pager. No consumer; not reachable from a spec. Remove it and use bar-chart + reference line.
- **stage-bars.** The same pattern for a pipeline. No consumer; not in the spec; it reimplements the funnel. Remove.

None of the engine-backed charts are demo-ware. They take arbitrary rows via accessors, emit `tc-mark-*` events,
have a table view, and are reachable from `<tc-chart>`.

**If the user wants a smaller catalogue anyway**, these are the "advanced", least-used types to cut first. They work;
they are just rarely composed: marimekko-chart, chord-chart, parallel-chart, rose-chart, candlestick-chart.

### Moves

Nothing in this slice is in the wrong category. Into Charts, from "Data & charts":
- `gauge`, `heatmap`, `radar-chart`, `sparkline`. All four are registered chart-engine types (spec.ts:145-148), and
  `<tc-chart>` draws them.

### Generic primitives reimplemented

- **stage-bars, week-bars.** Hand-built bars, a table view, keyboard handling and motion, outside
  `TcChartElement`. The engine provides all of that, with the `tc-view-change` and `tc-mark-*` events.
- **Outside the slice:** kpi-chart, quality-trend, breakdown-chart, compact-breakdown, spend-breakdown, cost-waterfall,
  money-flow, grade-distribution, audience-mix, capacity-bars. Each draws charts without importing `internal/chart`.
  Each should compose a `tc-*-chart bare` (or the internals) for its plot.

---

## Data & charts – consolidation review (37 slugs)

### Summary

- **This category is a grab bag.** Five items here are plain charts and belong in Charts: `gauge`, `heatmap`, `radar-chart`, `sparkline` and `kpi-chart`'s line part. Ten more are AI-ops or billing cards that need their own homes (see Moves). Only `data-table`, `kpi-chart`, `breakdown-chart`, `gauge`, `heatmap`, `sparkline` and `radar-chart` are used by anything outside their own demo, docs and perf entries. 30 of the 37 are used by nothing else.
- **Activity visualisations: 4 → 1 plus a variant.** `activity-calendar` is a weaker copy of Charts' `calendar-heatmap`, so remove it. `activity-clock` is a 24-hour heatmap drawn in polar form, so fold it into `heatmap layout="clock"`. `active-days` is a month calendar with a goal, so fold it into `calendar-heatmap` (`goal` + `layout="month"`). `day-rhythm` is different (time blocks, not amounts): keep it and move it to People & profiles.
- **Anomaly cards: merge `quality-drop` and `cost-anomaly`.** They have the same shape: one deviation, a small chart around it, the likely cause(s), evidence rows, Investigate and Dismiss/Expected with Undo, and `status` with `tc-status-change`. Make one metric-agnostic `anomaly-card`. `quality-trend` stays, but it should be built on `tc-line-chart`.
- **Breakdowns: `breakdown-chart` survives.** `spend-breakdown` is `breakdown-chart` with measure = cost, slice = day and segment = dimension. `top-spenders` is its ranked view. `compact-breakdown` is Charts' `segmented-bar variant="thin"` with a headline total.
- **Rings and meters:** fold `score-ring` (and `coverage-ring` from Research) into `gauge` as a segmented variant. `usage-meter` stays as the plan-usage card, but it should compose `tc-meter-row` and `tc-sparkline`. Agents' `budget-guard` copies its layout (its own header says "as in usage-meter").
- **For show:** `project-card` (a duplicate of Research's `work-item`, with hover-to-unfold as a party trick) and `experiment-card` (a 51 KB React-port A/B card whose comparison job `change-impact` does properly). `change-summary` is a 12 KB list of pre-written strings; `ops-overview` already does it better.
- **Reimplemented primitives are everywhere.** No element anywhere composes `tc-sparkline`. Hand-rolled sparklines are in `top-spenders.ts:169`, `ops-overview.ts:64`, `usage-meter.ts:604`, `sla-status.ts:211` and `score-summary`. The XY chart base already has bands, reference lines and `bare` (`internal/chart/xy.ts:80-86`, `internal/chart/element.ts:141`). Even so, `kpi-chart`, `quality-trend`, `quality-drop`, `cost-anomaly` and `change-impact` each draw their own line, bar or dumbbell SVG. `enrichment-grid` and `import-review` each build their own `role="grid"` instead of building on `data-table`.
- **Import flow:** keep all three steps (`file-import` → `column-mapper` → `import-review`). `file-import` should compose the drop area and preview table rather than rebuild them. `dropzone` is a different job (upload progress, form-associated) and is not a duplicate.

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| active-days | 28.1 | – | Fold in | Month calendar of goal rings = `calendar-heatmap` + `goal` + `layout="month"`; niche fitness-style view |
| activity-calendar | 25.5 | – (docs mention only) | Duplicate | GitHub-style year grid, the same as Charts' `calendar-heatmap`, which does more (multi-year, categories, canvas, table) |
| activity-clock | 23.4 | – | Fold in | days × 24h matrix in polar form → `heatmap layout="clock"`; shares `internal/activity-scale` with activity-calendar |
| billing-schedule | 59.5 | – | Move | A form (hidden JSON input, phases, line items), not data viz → Inputs & controls / Billing; ships hard-coded sample catalog |
| breakdown-chart | 50.8 | block uncertainty-mix | Keep | Pivot chart (measure/slice/segment pickers): survivor of the spend cluster; should compose `bar-chart layout="stacked"` |
| cell-inspector | 36.2 | – | Move | Real (why an AI cell says X) → AI configuration, with ai-column-create / enrichment-grid |
| change-impact | 25.8 | – | Move | Before/after significance per judge criterion is real eval work → AI configuration; draws its own dumbbell |
| change-summary | 12.0 | – | Duplicate | Metric + pre-written "Up 6.1%" string per row; `ops-overview` tiles do this with real numbers, good-direction and trend |
| column-mapper | 24.0 | – | Keep | Import step 2: AI-suggested column→field mapping with confidence; nothing else does it |
| compact-breakdown | 34.8 | – | Duplicate | Total + thin stacked bar + ranked list = `segmented-bar variant="thin"` + headline |
| cost-anomaly | 24.8 | – | Duplicate | Same card as quality-drop (deviation, cause, evidence, actions, status); merge into `anomaly-card` |
| data-table | 69.0 | blocks generated-ui, oversight-home, evidence-gallery | Keep | Core spreadsheet-like table primitive; should be the base for the other grids |
| day-rhythm | 19.7 | – | Move | Typical-day time-block strip (Home/Work/Transit) → People & profiles (pattern of life, beside time-details / geo-location) |
| enrichment-grid | 33.1 | – | Move | Real (AI-filled columns) → AI configuration; but reimplements a virtualised grid (`enrichment-grid.ts:499`) |
| eval-scorecard | 63.3 | – | Move | Case × version pass/fail grid + run history → AI configuration (beside evaluation-dataset-editor) |
| experiment-card | 51.3 | – | For show | React-port hover-to-unfold A/B card with its own mini column chart; the comparison logic belongs in change-impact |
| export-dialog | 29.5 | – | Keep | Real export flow (format, rows, columns, status lifecycle) on ModalController |
| file-import | 37.0 | – | Keep | Import step 1: CSV parsing, type sniffing, problems; but rebuilds the drop area and preview table |
| footnotes | 7.1 | – | Keep | Small, generic caveats card under charts |
| gauge | 28.7 | loaders/spec (chart registry) | Move | Generic single-value dial with arc/semi/bar/ticks → Charts; survivor of the ring family |
| heatmap | 43.5 | loaders/spec | Move | Generic matrix heatmap → Charts; host for the activity-clock variant |
| import-review | 40.9 | – | Keep | Import step 3 (validation, duplicates, merge); but its own grid (`:581`) and own tabs (`:603`) |
| kpi-chart | 35.0 | blocks generated-ui, oversight-home | Keep | Metric card + multi-line chart with forecast band; rebuild as a header over `tc-line-chart bare` (`lower`/`upper`) |
| ops-overview | 16.0 | – | Keep | Stat-tile strip (value, change, goodWhen, trend, actionable): survivor for change-summary; rename to `stat-strip` |
| project-card | 41.6 | – | For show | Duplicate of Research `work-item` (status, progress, due, people) plus hover-unfold; hard-coded DEFAULT_STATUSES |
| quality-drop | 26.9 | – | Duplicate | Merge with cost-anomaly into one `anomaly-card` |
| quality-trend | 33.5 | – | Move | Judge scores over time with change pins → AI configuration; rebuild on `line-chart` bands + reference lines |
| radar-chart | 21.7 | loaders/spec | Move | Plain chart → Charts (doesn't extend TcChartElement, though it should) |
| run-estimate | 35.8 | – | Move | Pre-flight cost of a bulk AI run (sample, cap, budget) → AI configuration, enrichment family |
| score-ring | 23.8 | – | Fold in | Weighted sub-score ring → `gauge variant="segments"` with `parts`; same family as coverage-ring |
| score-summary | 28.8 | – | Move | NPS/CSAT results (imports `score-survey.ts`) → Feedback & onboarding beside score-survey; hand-rolled sparkline |
| seat-usage | 25.2 | – | Keep | Real seat reclaim flow (idle list, confirm, tc-reclaim); move to the billing group; stacked bar should be segmented-bar |
| sla-status | 20.5 | – | Keep | Met/At-risk/Breached split with per-type rows; composes segmented-control; trend sparkline hand-rolled |
| sparkline | 21.9 | loaders/spec | Move | Inline chart → Charts; zero elements compose it while 5+ copy it |
| spend-breakdown | 28.1 | – | Duplicate | `breakdown-chart` with measure = cost, slice = day, segment = dimension, plus a ranked view |
| top-spenders | 19.8 | – | Fold in | Ranked share bars + change + sparkline + long-tail fold → `breakdown-chart view="ranked"` |
| usage-meter | 60.9 | – | Keep | Plan-usage card; survivor of the plan-meter family; compose meter-row and sparkline; budget-guard duplicates its layout |

(KB = `wc -c src/elements/<slug>.ts` / 1000. "Used by" excludes the component's own demo/docs and the `perf.json`/test JSON fixtures, which list everything.)

### Duplicates & merges

#### 1. Activity calendars: `activity-calendar` → `calendar-heatmap` (Charts)
- `activity-calendar.ts:64-86`: `days[{date,value}]`, `end`, `weeks`, `week-start`, `max`, `levels`, `unit`, `format`, `selected`, `tc-selected-change`. It is a column per week, a row per weekday and shaded squares.
- `calendar-heatmap.ts:114-128`: `date`/`value` accessors, `week-start`, `gap`, `canvas-threshold`, `category`, `color-by`, `categories`, plus chart-base `view` (table), `tc-mark-click`. Same grid; it also does multi-year rows, categories and canvas rendering, and gets the shared chart base.
- **Survivor: `calendar-heatmap`.** It needs to add `levels` (stepped rather than continuous shading), a null day drawn as an outline ("no data" as opposed to zero), and a cancelable `selected` with `tc-selected-change`. Its keyboard also needs to become the full WAI-ARIA grid (Page Up/Down, ⌘Home/End) that activity-calendar has. The 95th-percentile scaling is already better.
- `internal/activity-scale` (shared by activity-calendar and activity-clock) should move into `internal/chart/scale` so heatmap and calendar-heatmap use it.

#### 2. Anomaly cards: `quality-drop` + `cost-anomaly` → one `anomaly-card`
- `quality-drop.ts:86-114`: criterion, from→to, `at`, `series`, `cause`, `evidence`, `segments`, `rollback-to`, `reverts`, `status` (open/rolled-back/dismissed); fires `tc-rollback`, `tc-status-change`, `tc-investigate`, `tc-chat-open`.
- `cost-anomaly.ts:99-119`: `days` (spend, expected, low, high), `spike`, `causes` (with share), `evidence`, `status` (open/expected); fires `tc-status-change`, `tc-set-limit`, `tc-investigate`, `tc-evidence-open`.
- The layout matches line for line: a headline deviation in words, a small chart around it with an expected band, the likely cause plus others, evidence rows that open, Investigate, dismiss-as-expected with Undo, and a controllable `status`.
- **Survivor: a generic `anomaly-card`.** Start from cost-anomaly, which already has a list of causes and an expected band. Props: `series` (value, expected, low, high), `at`, `format`/`unit`, `causes[]`, `evidence[]`, `segments[]`, `actions[]` (the primary remedy: "Roll back to v13" or "Set a limit"; confirm-first optional), `status` with its own label map. The page sets the cost or quality wording via `heading` and labels.
- Its chart should be `tc-bar-chart`/`tc-line-chart bare` with `lower`/`upper` and `referenceLines` (`internal/chart/xy.ts:80-86`), not hand-drawn SVG.

#### 3. Spend and breakdown: `breakdown-chart` survives `spend-breakdown`, `top-spenders` and `compact-breakdown`
- `breakdown-chart.ts:155-167`: `records`, `dimensions`, `measures`, `measure`, `slice`, `segment`, `hiddenSegments`; events `tc-measure-change`/`tc-slice-change`/`tc-segment-change`/`tc-hidden-change`. It renders stacked bars plus a linked table (`:494`).
- `spend-breakdown.ts:23, 86-110`: `entries[{date,cost,by:{model,team…}}]`, `dimension` switch, `period`, `view: "ranked" | "daily" | "table"`, `selected`/`tc-slice-select`, `currency`, `previous`. The "daily" view is breakdown-chart with slice = date, segment = dimension and measure = cost. Its dimension switch is breakdown-chart's segment picker.
- `top-spenders.ts:74-90`: a ranked row per entity (rank, share bar, amount, change in words, top model, sparkline `:169`), a kind filter, `limit` with long-tail fold, and `tc-spender-open`. This is spend-breakdown's "ranked" view with a few extra columns.
- **Survivor: `breakdown-chart`.** It needs: `view="ranked"` (share bars, change vs `previous`, optional per-row sparkline via `tc-sparkline`, `limit` with the "and N others" fold, and row open/select events); `format`/`currency` on measures; and a `tc-slice-select` filter event. The stacked bars should become `tc-bar-chart layout="stacked" bare`.
- `compact-breakdown.ts:77-91` (`items`, `periods`, `period`, `delta`, `total-label`, `footer`) is `segmented-bar` (`segmented-bar.ts:51-61`: `label`/`value`, `variant`, `sort`, `list`, `color-mode`) with a big total that rolls on hover. **Survivor: `segmented-bar`.** Add `total` (headline, rolls to the hovered part) and an optional `delta`. The period switch belongs to the page (a `tc-segmented-control`).

#### 4. Stat changes: `change-summary` → `ops-overview`
- `change-summary.ts:45-51`: `heading`, `period`, `icon`, `changes[{label, change: "Up 6.1%", tone}]`. The numbers come in as pre-written strings.
- `ops-overview.ts:82-96`: `tiles[{label, value, change, goodWhen, trend, tone}]`, `change-label`, `actionable`/`tc-action`, plus optional `status` and `health`.
- **Survivor: `ops-overview`, renamed to something like `stat-strip`.** Add `layout="list"` for the one-row-per-metric look. The hand-rolled spark path (`:64`) should become `tc-sparkline`. Agents' `away-summary` and Workspace's `web-vitals` tiles are worth checking against this too.

#### 5. Single-value rings: `score-ring` (+ Research `coverage-ring`) → `gauge`
- `gauge.ts:77-115`: value, min/max, `bands`, `target`, `previous`, `variant` (arc/semi/bar/ticks), `tone`, `editable`.
- `score-ring.ts:98-116`: `score`, `bands` (band words), `caption`, `subscores[{label, score, weight}]` drawn as ring segments sized by weight, `metrics` rows, `subscore` selection.
- `coverage-ring` (Research, 13 KB): a ring filled to one share with a caption and an optional split bar under it, which is `gauge` + `segmented-bar`.
- **Survivor: `gauge`.** Add `variant="segments"` with `parts[{label, value, weight}]` (each segment as long as its weight, filled to its own value), selectable parts (`tc-part-change`), and a default slot for the rows/metrics under it. score-ring's arc maths already comes from the same `internal/chart/geometry`.

#### 6. Plan meters: `usage-meter` vs `meter-row` (Workspace) vs Agents `budget-guard`
- `usage-meter.ts:148-178`: one big split meter, `limits[]` drawn as thin meters, `daily` sparkline, `periods`, `warn-at`, `tc-upgrade`. Its limit rows are `meter-row` (`meter-row.ts:38-56`: label, value, max, `warn-at`, `danger-at`, `compact`, `bare`). Both already share `internal/meter` (`meterBar`, `meterTone`).
- `budget-guard`'s header says "The first limit is the big meter … the others thin meters below it, as in usage-meter".
- **Verdict:** keep `usage-meter` and `meter-row`, but `usage-meter` should render its limits as `<tc-meter-row bare>` and its daily bars as `tc-sparkline type="bar"`. Extracting a shared "big meter + limits" internal is the right fix for budget-guard (which adds caps and a hard stop), not a tag merge. `seat-usage` and `gauge` do different jobs (reclaiming seats; a dial), so they are not part of this merge.

#### 7. Project/work cards: `project-card` → Research `work-item`
- `project-card.ts:108-126`: heading, `tasks`, `statuses` (hard-coded `DEFAULT_STATUSES` at `:45`), `status`, `due`, `members`, `action-label`, `trigger="hover"`, `open`.
- `work-item`: title, status in words and a mark, note, progress %, due (with overdue), people, budget bar, `tc-open`.
- **Survivor: `work-item`.** If wanted, add an optional `tasks` list (a subtask checklist) and a status picker. The hover-to-unfold behaviour is demo-ware.

#### Not duplicates (checked)
- `heatmap` vs `calendar-heatmap`: they lay out data differently (any matrix vs a weekday-by-week calendar). Keep both.
- `dropzone` vs `file-import`: dropzone uploads files with progress and retry and is form-associated. file-import reads a spreadsheet locally and previews it. They should share a drop-area internal (drag counting, the `<input type=file>` trigger, accept checks), but neither replaces the other.
- `change-impact` vs Agents `run-compare` and AI & chat `before-after`: change-impact compares aggregated scores with statistical significance, while the others diff outputs. Keep it.
- `kpi-chart` vs the `kpi-board` and `metrics-dashboard` blocks: those blocks hand-roll the same small line charts again. That is outside this slice but the same problem.

### Fold-ins

| Guest | Host | Proposed prop/variant |
|---|---|---|
| activity-clock | `heatmap` | `layout="clock"` (rows = days, 24 columns = hours, AM/PM rings); keeps the levels, keyboard grid and selection the heatmap already has |
| active-days | `calendar-heatmap` | `layout="month"` (scrolling month blocks) + `goal` (ring fill to goal, a check when met, streak/best-weekday stats) |
| score-ring | `gauge` | `variant="segments"` + `parts[{label,value,weight}]` + selectable part + default slot for rows |
| top-spenders | `breakdown-chart` | `view="ranked"` with `limit` (long-tail fold), per-row `tc-sparkline`, change vs `previous`, `tc-row-open` |
| spend-breakdown | `breakdown-chart` | the same `view="ranked"`, plus `currency`/`format` on measures and `tc-slice-select` |
| compact-breakdown | `segmented-bar` | `total` headline (rolls to the hovered part) + `delta` |
| change-summary | `ops-overview` | `layout="list"` |
| quality-drop | `anomaly-card` (from cost-anomaly) | `actions[]` with optional confirm (rollback), `segments[]`, `reverts[]` |

Primitives that should be composed rather than rebuilt:
- `tc-sparkline` instead of the hand-rolled versions in `top-spenders.ts:169`, `ops-overview.ts:64-155`, `usage-meter.ts:604-627`, `sla-status.ts:211-220` and `score-summary` (and `rate-limit-status`, `web-vitals` outside this slice).
- `tc-line-chart bare` (`lower`, `upper`, `series`, `referenceLines`) instead of the custom SVG in `kpi-chart` (forecast band), `quality-trend` (confidence band per criterion, change pins), `quality-drop` and `cost-anomaly`.
- `tc-dumbbell-chart bare` (`start`/`end`, `start-label`/`end-label`) instead of change-impact's own dumbbells.
- `tc-segmented-bar variant="thin"` for the split bars in `seat-usage`, `sla-status`, `score-summary` and `usage-meter`.
- `tc-bar-chart layout="stacked"` for `breakdown-chart`.
- `data-table` (it has `renderCell` and `RowWindowController`) or a grid internal extracted from it, instead of the separate `role="grid"` builds in `enrichment-grid.ts:499` and `import-review.ts:581`. Also instead of `file-import.ts:510`'s preview `<table>`. import-review's tab filter (`:603`) should be `tc-segmented-control`. Extracting a shared grid internal is a better fix here than merging tags: the cell states differ (AI fill vs validation).

### For show

- **project-card**: a React-port demo card that duplicates `work-item`. It unfolds on hover, ships hard-coded `DEFAULT_STATUSES` (`project-card.ts:45`), and is used by nothing. Remove it.
- **experiment-card**: a 51 KB hover-unfold A/B card with its own tiny column chart and number roll-ups, used by nothing. Its real content (variants, metric, confidence, winner) is `change-impact`'s before-vs-after significance with N arms. Remove it, or fold `variants` into change-impact.
- **change-summary**: 12 KB of pre-written change strings with tone; nothing is computed. Covered by `ops-overview` (see Duplicates).
- **activity-calendar / activity-clock / active-days**: three bespoke activity visuals, none used, two of them on a shared private scale. One is a duplicate and two are variants (see above).
- **billing-schedule**: real form behaviour, but it defaults to a sample catalog and seed lines (`billing-schedule.ts:57-65`, used as property defaults at `:115-117`). An empty element renders a fake set-up fee. The defaults should be empty, and the element moved (see below).

### Moves

| Slug | → Category | Reason |
|---|---|---|
| gauge, heatmap, radar-chart, sparkline | Charts | Generic charts with no domain; heatmap/radar should also extend `TcChartElement` |
| enrichment-grid, cell-inspector, run-estimate | AI configuration | The AI-column / enrichment family, with `ai-column-create` |
| eval-scorecard, quality-trend, change-impact, (anomaly-card for quality) | AI configuration | Evals and live quality, with `evaluation-dataset-editor`, `quality-alerts`, `judge-sampling` |
| usage-meter, seat-usage, spend-breakdown → breakdown-chart preset, top-spenders, cost-anomaly, billing-schedule | new "Billing & usage" category (or AI configuration with spend-limits / budget-alerts) | Admin and billing surfaces, not general data display |
| billing-schedule (if no billing category) | Inputs & controls | It is a form (hidden JSON input, `disabled`) |
| score-summary | Feedback & onboarding | Results view of `score-survey`, which it imports (`score-summary.ts:6`) |
| day-rhythm | People & profiles | Pattern-of-life strip; sits with `time-details`, `geo-location`, `travel-itinerary` |

What stays in Data & charts: data-table, export-dialog, footnotes, file-import, column-mapper, import-review, breakdown-chart, kpi-chart, ops-overview (stat-strip), sla-status. That is a coherent "data handling and dashboards" category.

---

## Inputs & controls (45) + Utilities (8) – consolidation review

Paths are relative to `src/elements/` unless stated. "Used by" = other elements/blocks/app files that render `<tc-slug>` or import `./slug` (strict grep; CSS custom-property names like `--tc-switch-w` excluded; `index` = the barrel only).

### Summary

- **The primitives are unused by the rest of the library.** `tc-select`, `tc-tooltip`, `tc-checkbox`, `tc-radio-group`, `tc-number-field`, `tc-slider-field` have **zero** composers; `tc-switch` has 2 (environment-list, pull-request). Meanwhile 51 elements hand-roll `role="listbox"`, 28 hand-roll `role="switch"` (e.g. `webhooks.ts:552-556`, `integration-settings.ts:616-641`), 8 roll their own `role="tooltip"`. The biggest consolidation win in this slice is not deleting tags but making the big inputs compose these.
- **Duplicates:** `filter-menu` is a checkbox-only `facet-sidebar` (Search) – merge, facet-sidebar survives. `breakpoint-overlay` is self-described as "Loupe's breakpoint ruler on its own" (`breakpoint-overlay.ts:16`) – fold into `loupe`. `isbn-details` is one more kind for the `*-details` text-marker family (fold into `identifier-details` / the proposed `text-details`).
- **Presets that should sit on the generic control:** `team-flag-picker` and `sensitivity-label-picker` are `tc-select` plus a leading mark per option (select already has `label` + `description`, `select.ts:27-35`). `assignee-picker` is a single-select `tc-combobox` with grouped rows and a meter. Keep the tags only as thin presets; delete their private listbox/popover code.
- **For show:** `integration-settings` (a fixed 4-field Shopify-style form, `integration-settings.ts:24`), `integration-picker` (hardcoded brand sample data as default, `integration-picker.ts:54,202`; a "page of a command menu"), `todo-list` (TodoMVC), `reaction-bar` (fixed like/comment/repost/share, `reaction-bar.ts:21`), `year-list` (one-off GitHub-contributions sidebar).
- **Filed wrong:** Inputs is a grab-bag. Split out **Navigation & shell** (app-picker, breadcrumbs, command-menu, header-brand, profile-menu, side-nav, + icon-rail from Workspace) and **Developer platform** (api-keys, webhooks, hal-form, plus all of Utilities' API-docs kit). `share-panel`, `sensitivity-label-picker`, `team-flag-*` go to Trust/Governance next to share-link-manager and file-details.
- **Utilities:** the four API-reference pieces (api-reference-nav, endpoint-bar, schema-fields, response-examples) + copy-page-menu are a coherent docs-site kit that **nothing in the repo composes** – keep as a kit, but they disagree on HTTP-method colours (`api-reference-nav.ts:76-77` vs `endpoint-bar.ts:64`); extract an `internal/http-method.ts`. `look-provider` is not a component (42-line context in `internal/look.ts`) – take it out of the gallery and document it under Foundations.
- **Generic primitives reimplemented inside components:** `stepper-form` defines its own `tc-stepper-tags` (= tag-input, `stepper-form.ts:1374`) and `tc-stepper-choices` (`:1581`); `hal-form` renders raw `<input type=…>` instead of tc-number-field/checkbox/radio-group (only combobox is composed, `hal-form.ts:704`); `team-flag-editor` uses `<input type="color">` (`:345`) not tc-color-picker; endpoint-bar and response-examples use native `<select>` (`endpoint-bar.ts:177`, `response-examples.ts:223`) not tc-select.

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| api-keys | 37.7 | – | Keep · Move → Developer platform | Issue/reveal-once/revoke keys you hand out; opposite direction to secrets-manager (write-only store). Share a "credential row" internal with share-link-manager (status-in-words, revoke-confirm, expiry) |
| app-picker | 48.4 | header-nav | Keep · Move → Navigation & shell | Suite launcher grid with pins/sections, not a combobox preset; real composer (header-nav) |
| assignee-picker | 23.7 | – | Fold in → combobox (preset) | Searchable grouped single-pick (People/Teams) + per-row load bar; own listbox/popover (`assignee-picker.ts:4-5`) duplicates combobox |
| breadcrumbs | 17.9 | – | Keep · Move → Navigation & shell | Distinct; nav, not an input |
| bulk-action-bar | 12.7 | – | Keep | Row-selection actions with confirm/undo; not the same job as selection-toolbar (text formatting) |
| button | 16.5 | 18 elements/blocks | Keep | The one primitive that is actually composed |
| checkbox | 7.5 | – | Keep | Primitive; but nothing composes it (filter-menu/facet-sidebar/tree-select/todo-list roll their own) |
| color-picker | 41.1 | embed-configurator | Keep | Real colour control; team-flag-editor should use it |
| combobox | 56.6 | hal-form, trigger-builder | Keep (survivor for pickers) | Grouped, searchable, chips, creatable, form-associated – the base the pickers should sit on |
| command-menu | 57.3 | – | Keep · Move → Navigation & shell | ⌘K palette; real behaviour (default `groups` is sample data – make default `[]`) |
| date-range-picker | 68.3 | trigger-builder | Keep | Distinct; composed |
| dialog | 7.2 | publish-readiness | Keep | Primitive |
| dropzone | 62.5 | – | Keep | Generic drop+upload rows; file-import, multimodal-input, knowledge-source-manager, attestation-check each hand-roll drag/drop – extract a shared drop-target internal |
| filter-menu | 41.5 | – | Duplicate → facet-sidebar | Checkbox-only facets with chips + Clear (`filter-menu.ts:31-42`) = facet-sidebar's checkbox type (`facet-sidebar.ts:24-30`) |
| hal-form | 40.7 | – | Keep · Move → Developer platform | Server-described form (HAL-FORMS) is real and unique; but reimplements every field type instead of composing primitives |
| header-brand | 4.6 | – | Keep · Move → Navigation & shell | Tiny but the right shared piece – side-nav duplicates it (`side-nav.ts:93-97`) and should compose it |
| integration-picker | 59.9 | – | For show (or fold into command-menu as a detail-pane page) | Brand sample data as the default (`integration-picker.ts:54,202`), "three capabilities and a switch"; self-described as "the integrations page of a command menu" (`:12-13`) |
| integration-settings | 51.6 | – | For show | Hard-wired schema `{ enabled, siteUrl, timeZone, apiKey }` (`integration-settings.ts:24`), "Your store's primary domain" default hint (`:100`); not reusable for any other integration |
| isbn-details | 28.7 | – | Fold in → identifier-details (`kind: "isbn"`) · Move out of Inputs | Same marker+hover-card family on `internal/inline-details.ts`; identifier-details already does DOI/IP/hash/CVE/parcel |
| number-field | 2.6 | – | Keep | Primitive on `TcSettingsElement`; unused – hal-form/stepper-form should compose it. Doc string "for AI product settings" + default label "Number Field" are placeholder copy |
| otp-input | 48.9 | – | Keep | Distinct (single native input under boxes, SMS autofill) |
| profile-menu | 24.6 | header-nav | Keep · Move → Navigation & shell | Composed by header-nav |
| radio-group | 1.9 | – | Keep | Primitive; unused (stepper-form's `tc-stepper-choices`, hal-form, facet-sidebar radios should use it) |
| reaction-bar | 15.2 | – | For show | Fixed social keys `like|comment|repost|share` (`reaction-bar.ts:21`); rolling-digit pill is decoration; message-actions covers AI feedback |
| saved-views | 38.1 | – | Keep · Move → Search (or Data & charts beside data-table) | Saved filter tabs over a list (dirty/save-as/share/default); distinct from search-history and facet-sidebar |
| secret-field | 2.0 | secrets-manager | Keep | Primitive; api-keys and integration-settings each re-roll masked-secret/copy UI instead |
| segmented-control | 43.0 | 22 elements | Keep | Heavily composed |
| select | 25.8 | – | Keep (survivor for label pickers) | Zero composers today; needs option `icon`/`mark` + footer action to absorb team-flag/sensitivity pickers |
| selection-toolbar | 39.1 | – | Keep | Editor formatting bar; but it does **not** use `internal/selection-toolbar.ts` that text-annotator/response-selection/selection-translate share – rebuild on it |
| sensitivity-label-picker | 15.2 | – | Fold in → select (preset) · Move → Trust/Governance | select + level mark + inline "why are you lowering it" step; keep the tag as a ~3 KB preset |
| share-panel | 37.1 | file-details | Keep · Move → Trust/Governance | Entitlement-checked sharing; survivor for share-link-manager (per trust.md) |
| side-nav | 20.0 | – | Keep · Move → Navigation & shell | Real; should compose header-brand instead of its own `brand`/`brand-href`/`brandIcon` |
| signature-pad | 28.3 | – | Keep | Distinct form control |
| slider-field | 2.9 | – | Keep | Primitive; unused (facet-sidebar range rolls its own) |
| stepper-form | 100.1 | generated-ui | Keep (slim) | Real wizard; but ships 5 private sub-elements incl. a tag-input clone (`tc-stepper-tags`, `stepper-form.ts:1374`) and a radio clone (`tc-stepper-choices`, `:1581`) |
| switch | 4.0 | environment-list, pull-request | Keep | Primitive; 28 elements hand-roll `role="switch"` |
| tag-input | 24.6 | embed-configurator | Keep (shrink) | Free-text chips with paste-split/validate/max; overlaps combobox `creatable` – share chip-field internals, and stepper-form must use it |
| team-flag-editor | 23.5 | – | Keep · Move → Trust/Governance (with file-details) | Admin for the flags (colour/name/meaning/order); should use tc-color-picker |
| team-flag-picker | 11.5 | file-details | Fold in → select (preset) · Move → Trust/Governance | select + colour glyph + "Manage" footer + removed-value state (`team-flag-picker.ts:64-74`) |
| text-annotator | 54.8 | – | Keep · Move → AI & chat | Highlight+comment over text; same family (internal/selection-toolbar) as response-selection/selection-translate already in AI & chat |
| todo-list | 28.5 | – | For show | TodoMVC (All/To do/Done tabs, Clear done); no product composes it; task-board block covers real task UIs |
| tooltip | 2.3 | – | Keep | Primitive; zero composers – app-picker/endpoint-bar/header-nav roll their own `role="tooltip"` |
| tree-select | 36.7 | – | Keep | Hierarchy with cascade checkboxes, fold/unfold – genuinely beyond combobox |
| webhooks | 35.4 | – | Keep · Move → Developer platform | Endpoints + delivery log + retry; distinct. Uses a private switch (`webhooks.ts:552-556`) |
| year-list | 11.2 | – | For show (fold into activity-calendar as a year nav if wanted) | Single-select listbox of years with counts – a GitHub-profile one-off; a vertical segmented-control/select does it |
| api-reference-nav | 27.7 | – | Keep · Move → Developer platform | API docs sidebar (tree nav, method badges); nothing composes it |
| breakpoint-overlay | 24.2 | – | Fold in → loupe | "It's Loupe's breakpoint ruler on its own" (`breakpoint-overlay.ts:16`); both import the same `internal/breakpoints` |
| copy-page-menu | 22.9 | – | Keep · Move → Developer platform | Docs "Copy page for LLM" split button; real, small, docs-only |
| endpoint-bar | 17.8 | – | Keep · Move → Developer platform | Method + env + path params + Try it; method tones disagree with api-reference-nav |
| look-provider | 0 (internal/look.ts, 42 lines) | registry litPorts | Move → Foundations docs (out of gallery) | A Standard/Clean context provider, not a UI component |
| loupe | 48.8 | – | Keep · Move → Developer platform (or a "Dev tools" group) | DS inspector overlay; survivor for breakpoint-overlay |
| response-examples | 19.9 | – | Keep · Move → Developer platform | Status tabs + code-block; composes tc-code-block properly; native `<select>` for media type |
| schema-fields | 30.9 | – | Keep · Move → Developer platform | JSON-Schema field table; distinct from output-schema-builder (editor) |

### Duplicates & merges

#### 1. filter-menu → facet-sidebar (Search)
- **Evidence.** `FilterGroup = { id, label, options: {id,label}[], chipPrefix }`, `FilterValue = Record<groupId, string[]>` (`filter-menu.ts:31-42`); facet-sidebar `Facet = { id, label, type: "checkbox"|"radio"|"range"|"date", options: {value,label,count}[] … }` (`facet-sidebar.ts:24-37`). Both: folding groups, active filters as removable chips, Clear all, cancelable `tc-value-change` with a per-group value map, open/collapsed state event (`tc-open-change` vs `tc-collapsed-change`). filter-menu is facet-sidebar restricted to `type: "checkbox"` without counts.
- **Survivor:** facet-sidebar (superset: radio/range/date, counts, show-more, in-facet search).
- **Survivor needs:** `name` form submission (`name[groupId]` hidden inputs), `RowWindowController` windowing for long groups, Clean's one-line chips with "+N", optional key hints row, `chipPrefix`.

#### 2. breakpoint-overlay → loupe
- **Evidence.** Self-declared subset (`breakpoint-overlay.ts:16`). Both import `breakpointApplies/Range/Tone/currentBreakpoint/defaultBreakpoints` from `internal/breakpoints` (`loupe.ts:9`, `breakpoint-overlay.ts:7`), both have `hotkey`, `floating`, `show-ruler`, `breakpoints`, card head.
- **Survivor:** loupe. Needs `target` (follow an element's width instead of the window), `corner`, and a way to show only the breakpoints panel (`show-components=false show-layouts=false` already exists; add a compact badge mode). Then `breakpoint-overlay` = documented loupe configuration.

#### 3. isbn-details → identifier-details (and the people-research `text-details` merge)
- **Evidence.** Same pattern – find/validate tokens in `text`, mark them, hover/focus card, Copy, app `resolve`, `hover-delay`, `not-found-text`, `error-text` (`isbn-details.ts:228-236`) – on the shared `internal/inline-details.ts` used by coordinate/entity/identifier/time-details. identifier-details already handles DOI/IP/hash/CVE/parcel with check-digit-style validation.
- **Survivor:** identifier-details (or `text-details` if the people-research merge lands). Needs `kind: "isbn"` with `parseIsbn` (ISBN-10↔13) as the validator and a book card layout (cover, authors, publisher, year, pages). Keep `parseIsbn/isValidIsbn/findIsbns` exports.

#### 4. Label pickers → select (+ combobox)
- **team-flag-picker** (`team-flag-picker.ts:64-74`): `flags`, `value`, `file-name`, `manageable`, `disabled`, `labels`; button + popover listbox via `PopoverController`; `tc-value-change` cancelable + `tc-manage`.
- **sensitivity-label-picker** (`sensitivity-label-picker.ts:83-91`): `options`, `value`, `file-name`, `disabled`, `labels`; same button + listbox + keys (↑↓ Home End, Enter/Space, Esc); `tc-value-change` cancelable.
- **select** (`select.ts:27-35, 61-81`): options `{value,label,description,disabled}`, same keys, same cancelable `tc-value-change`, plus typeahead, edge-flipping and scroll-clipping that the two pickers re-solve.
- **Survivor:** select. Needs: option `mark` (a colour swatch or a small template/Element before the label), a `footer` action slot ("Manage team flags"), "value not in options" rendering ("removed flag"), and a `before-change` hook or cancelable event used to insert an inline confirm step (sensitivity's downgrade reason). Then both pickers become ~2-3 KB presets (or just documented select recipes). `file-name` only feeds the accessible name – fold into `label`.
- **assignee-picker** → combobox `single` + groups (People/Teams) + option `meta` (trailing "7 open" + meter) + pinned rows ("Assign to me" first, "Unassign" last). Its chip trigger is the only bespoke part. Keep the tag as a preset over combobox.

#### 5. side-nav ⊃ header-brand
- side-nav has `brand`, `brand-href`, `brandIcon` and its own brand click → `tc-navigate {brand:true}` (`side-nav.ts:93-97`, `:12-13`); header-brand is exactly `name`, `href`, `icon`, `inverse` with cancelable `tc-navigate` (`header-brand.ts:32-38`). Keep both tags; side-nav renders `<tc-header-brand>` inside (extract-shared-internal is fine too). Not a tag merge.

#### 6. tag-input ⇄ combobox creatable ⇄ stepper-form's tc-stepper-tags
- Three chip fields: combobox (`creatable`, chips, Backspace-twice-removes, `max-visible-tags`), tag-input (free text, paste-split, `validate`, `max`, `unique`), and stepper-form's private `tc-stepper-tags` (email chips with `validate`, `max`, paste – `stepper-form.ts:1372-1396`). The stepper copy is a straight duplicate: delete it, compose tc-tag-input. tag-input vs combobox: keep both tags, extract a shared chip-field internal (chip rendering, Backspace selection, ← → over chips).

### Fold-ins

| Fold | Host | Proposed prop / variant |
|---|---|---|
| filter-menu | facet-sidebar | `name` (form), windowing, `hints`, `chipPrefix` on facets – filter-menu = all-checkbox facets |
| breakpoint-overlay | loupe | `target`, `corner`, badge-only mode; overlay = `show-components=false show-layouts=false` |
| isbn-details | identifier-details / text-details | `kinds` includes `"isbn"` with book card |
| team-flag-picker | select | option `mark` (swatch), `footer` action, unknown-value state |
| sensitivity-label-picker | select | option `mark` (level bars), confirm-step hook for downgrades |
| assignee-picker | combobox | option `meta`/meter, pinned top/bottom action rows |
| integration-picker | command-menu | a `detail` pane layout (list left, details right) – or drop it |
| year-list | activity-calendar (if anything) | `years` + `counts` year switcher; otherwise drop – `select`/`segmented-control` already do it |
| tc-stepper-tags / tc-stepper-choices | tag-input / radio-group | compose instead of private sub-elements |
| HTTP method badge (api-reference-nav, endpoint-bar) | new `internal/http-method.ts` | one method→tone map; today PUT/PATCH/DELETE tones differ between the two (`api-reference-nav.ts:76-77`, `endpoint-bar.ts:64`) |

Shared internals worth extracting (better than merges): a **drop target** (dropzone, file-import, multimodal-input, knowledge-source-manager, attestation-check all hand-roll dragenter/dragover); a **credential row** (api-keys, share-link-manager, secrets-manager: status in words, expiry from `now`, revoke-asks-first, copy). And the cheap global fix: make components compose `tc-switch`, `tc-select`, `tc-tooltip`, `tc-checkbox`, `tc-radio-group` instead of re-rolling them (webhooks, integration-settings, integration-picker, hal-form, facet-sidebar, filter-menu, endpoint-bar, response-examples, team-flag-editor).

### For show

- **integration-settings** – fixed fields `enabled/siteUrl/timeZone/apiKey` (`integration-settings.ts:24`), e-commerce copy ("Your store's primary domain", `:100`), `demo` flag. A product would need a configurable field list; at that point it is hal-form or a generic settings card. Remove.
- **integration-picker** – default `integrations` is a hardcoded set of real brand marks (`integration-picker.ts:53-54, 202`), fixed "three capabilities and a switch" detail pane, `appName = "Trenchcoat"` default. Remove, or fold into command-menu as a detail layout.
- **todo-list** – TodoMVC; no composer, task-board covers real work items.
- **reaction-bar** – social-feed like/comment/repost/share with a fixed key set (`reaction-bar.ts:21`); the rolling counter is decoration.
- **year-list** – a single GitHub-profile sidebar scenario; no new behaviour beyond a listbox.
- (Borderline) **command-menu** and **dropzone** ship sample data / simulated uploads by default (`defaultCommandGroups`, dropzone `demo`) – keep the components, but make the defaults empty so they aren't demo-ware out of the box.

### Moves

| Slug | → Category |
|---|---|
| app-picker, breadcrumbs, command-menu, header-brand, profile-menu, side-nav (+ icon-rail from Workspace, header-nav block cross-link) | **new "Navigation & shell"** |
| api-keys, webhooks, hal-form | **new "Developer platform"** |
| api-reference-nav, endpoint-bar, schema-fields, response-examples, copy-page-menu | **Developer platform** (the API-docs kit) |
| loupe (+ breakpoint-overlay folded in) | Developer platform (or a "Dev tools" sub-group) |
| look-provider | out of the gallery → Foundations docs (Looks) |
| share-panel, sensitivity-label-picker, team-flag-picker, team-flag-editor | Trust & calibration / the proposed "Governance & compliance" (with share-link-manager, file-details) |
| text-annotator | AI & chat (with response-selection, selection-translate – same internal toolbar) |
| saved-views | Search (beside facet-sidebar, search-history) |
| isbn-details | People & profiles, inside the details family (then merged) |

What stays in **Inputs & controls** after this: button, checkbox, radio-group, switch, number-field, slider-field, secret-field, select, combobox, tree-select, tag-input, color-picker, date-range-picker, otp-input, signature-pad, segmented-control, dropzone, dialog, tooltip, stepper-form, bulk-action-bar, selection-toolbar (+ the picker presets if kept as tags) – an actual controls category.

---

## Trust & calibration – consolidation review (41 slugs)

Evidence base: header doc block, `@property` / `@fires` lines and imports of every `src/elements/<slug>.ts`, compared with the suspected twins (review-queue, review-center, decision-inbox, approval-gates, approval-card, autonomy-dial, budget-guard, run-receipt, cited-answer, guardrail-notice, permission-request, access-grants, handoff, agent-handoff, share-panel, diff-timeline, session-state, inline-diff, run-compare, flow-builder, workflow-canvas, todo-list, gauge, segmented-bar, heatmap, data-table, doc-status). "Used by" counts only real composition in `src/elements` / `blocks` (index.ts, react.ts and docs/api see-also lists excluded – the docs JSON cross-links every slug in the category, so it is noise).

Only 6 of the 41 are composed by anything else: claim-answer, validity-badge, verification-queue, reflection-gate, gate-config, version-history (plus session-context-bar / access-request mentioned only in comments). Nothing in `blocks/` uses any of them.

### Summary

- **Category is two categories glued together.** Half is AI calibration (reliance, claims, reflection, disagreement); the other half is enterprise governance (legal holds, subprocessors, trust center, share links, malware scan, redaction, access requests). Split out a **Governance & compliance** category, move trust-center and subprocessor-list to **Blocks**, and move the agent-ops pieces (kill-switch, gate-config, policy-simulator, version-history, playbook-canvas) to Agents / AI configuration.
- **claim-answer and cited-answer are the same component**: an answer whose spans are tied to sources, with a pointer line, a per-span preview and source events. Merge them into one tag. reasoning-flags should become a `flags` overlay on that tag.
- **reliance-gauge and engagement-quality share one skeleton**: a 0–1 index, a band, a trend, and signals drawn as thin meters against thresholds. They even have matching private methods (`value`, `bandOf`, `idx`, `renderTrend`, `renderSignals`). Keep one. reliance-gauge also draws its own dial in place of `tc-gauge`.
- **session-context-bar duplicates session-state** (AI & chat): both show chips with values and meters, using the same 0.75 / 0.9 warn and danger defaults. Merge into session-state with `layout="bar"`.
- **moderation-queue duplicates review-center**: one item at a time, a decision verb on each key, notes required on some decisions, undo, then the next item. review-center survives with a configurable `decisions` list. **playbook-canvas** is the fourth workflow editor (after flow-builder, workflow-canvas and agent-plan) and should merge into flow-builder.
- **Fold-ins:** disagreement-banner into `inline-diff layout="split"` (it already imports `diffWords`, like run-compare). provenance-summary into segmented-bar (multi-row). run-manifest into run-receipt as a single run record. share-link-manager into share-panel as a Links section. synthesis-notes into todo-list (`sections`, `checkable=false`).
- **For show:** agreement-tracker, confidence-brief, knowledge-promotion, subprocessor-list (which also rebuilds data-table).
- **Keep as real:** validity-badge, verification-queue, reflection-gate, gate-config, lineage-graph, evidence-coverage, coverage-matrix, correction-propagation, kill-switch, policy-simulator, approval-chain, access-request, ai-disclosure, content-shield, redaction-review, review-conflict, transcript-review, version-history, handoff-brief, legal-hold-manager, attestation-check.

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| access-request | 40.0 | – (handoff-brief only reuses the event name) | Keep → Move (Governance) | Person-side request form (level, duration, justification, lifecycle). permission-request is the agent asking and access-grants is the standing list, so neither duplicates it |
| agreement-tracker | 27.1 | – | For show | Sycophancy counter: a dot strip plus a run length. The app does all classification. Narrow research concept |
| ai-disclosure | 22.7 | – | Keep | The `mark` badge with popover is unique. Its `notice` variant should share a notice shell with capability-notice / guardrail-notice |
| approval-chain | 20.1 | – | Keep | Sequential human sign-offs with delegate. approval-gates is a stack of agent requests, not a chain. configuration-release-control's `approvals` should compose this |
| attestation-check | 35.8 | – | Keep (flag) | Distinct (local hash or package verify), but draws its own drop area instead of composing `tc-dropzone` |
| capability-notice | 20.9 | – | Keep (extract shared notice shell) | Partial/unproven band plus a distance meter. Same toned-band shell as guardrail-notice and the ai-disclosure notice |
| claim-answer | 48.3 | ai-side-pane, verification-queue (types), source-line | Duplicate → merge with cited-answer | Same job as cited-answer (spans tied to sources, a pointer line, an open preview). Adds source type, confidence and verify |
| confidence-brief | 25.9 | – | For show (→ Blocks if kept) | Static printable report: text sections, a dot record, copy. The only events are copy and a provenance link |
| content-shield | 7.5 | – | Keep → Move (Governance) | Real behaviour: lazy `<template>` reveal. Composes content-hidden |
| correction-propagation | 29.6 | – | Keep | Distinct triage of the downstream items that cite a corrected claim |
| coverage-matrix | 30.6 | – | Keep (flag) | Categorical checks-by-parts grid with totals. Rebuilds a grid (`coverage-matrix.ts:268`) where heatmap could take a categorical scale |
| disagreement-banner | 25.0 | – | Fold in → inline-diff `layout="split"` | Side-by-side `diffWords` (`disagreement-banner.ts:4,150`), the same as run-compare's Output tab (`run-compare.ts:7`) |
| engagement-quality | 32.1 | – | Duplicate → reliance-gauge | Index, band, trend and signal meters: the same skeleton as reliance-gauge |
| evidence-coverage | 22.5 | – | Keep | Current, stale or missing per source category, with request coverage. Its inline variant goes under answers |
| friction-profile | 32.2 | – | Duplicate (with autonomy-dial) – survivor friction-profile | Pick a mode, preview what changes per item, then apply. autonomy-dial is a preset of it |
| gate-config | 32.3 | playbook-canvas | Keep → Move (AI configuration) | Config for when a review gate fires. Composed, form-associated |
| handoff-brief | 43.8 | – | Keep (trim) | Person-to-person handoff with per-section acknowledgement. Its `run` in-flight mode overlaps handoff / agent-handoff; cut it or move it to handoff |
| kill-switch | 32.3 | – | Keep → Move (Agents) | Posture, a list of running work, confirmed stop and resume. It is run control, next to budget-guard |
| knowledge-promotion | 34.2 | – | For show | Narrow one-off: a fact, a requirement checklist that gates Promote, and a dispute. The gate-checklist pattern also lives in configuration-release-control |
| legal-hold-manager | 20.6 | – | Keep → Move (Governance) | Distinct record of holds with release-with-reason |
| lineage-graph | 52.2 | – | Keep | The only user of `internal/layered-graph`. Column DAG plus an event-chain view; real provenance |
| moderation-queue | 27.1 | – | Duplicate → review-center | One item at a time: K/R/U/E decision verbs, a required note, undo, next |
| playbook-canvas | 65.2 | – | Duplicate → flow-builder | A fourth workflow-step editor. Its phases, step config, versions and dry run all exist elsewhere |
| policy-simulator | 40.6 | – | Keep → Move (AI configuration) | Distinct: an action passed to `evaluate()`, a decision and a rule trace |
| provenance-summary | 24.2 | – | Fold in → segmented-bar | A stacked bar per section with clickable segments. That is segmented-bar with rows and selection |
| reasoning-flags | 22.4 | – | Fold in → merged cited-answer `flags` | Answer text with flagged spans and popovers. The answer element already owns span rendering and popovers |
| redaction-review | 17.4 | – | Keep → Move (Governance) | Approve or reject each redaction; Share stays blocked until done |
| reflection-gate | 48.8 | ai-side-pane | Keep | Composed. Distinct pause-before-reliance modes |
| reliance-gauge | 57.3 | – | Keep (survivor; slim) | Absorbs engagement-quality. Should compose `tc-gauge` instead of its own arc (`reliance-gauge.ts:388`), and drop or slot its domains table (`:533`) and agents ranking |
| review-conflict | 29.7 | – | Keep | Two-reviewer adjudication with blind mode; no twin |
| run-manifest | 30.5 | – | Fold in → run-receipt | Same "record of one run" card (run id with copy, export). Reproducibility plus cost is one run record |
| scan-status | 11.1 | – | Keep → Move (Workspace & sessions) | File AV status pill plus a doc-status card. File plumbing, not AI trust |
| session-context-bar | 27.6 | – (session-state mentions it in a comment only) | Duplicate → session-state | Chips with value, tone and meter, using the same 0.75/0.9 thresholds as session-state |
| share-link-manager | 18.2 | – | Fold in → share-panel | Existing links next to the share-with-people panel. Products show both in one share dialog (file-details already composes share-panel) |
| subprocessor-list | 27.4 | – | For show → Blocks | A vendor's legal web page. Hand-rolls a table (`subprocessor-list.ts:355`) instead of data-table |
| synthesis-notes | 33.5 | – | Fold in → todo-list | Three editable lists (add, edit, reorder, undo, export). That is todo-list with sections and no tick-off |
| transcript-review | 72.6 | – | Keep → Move (AI & chat) | A media player with a synced transcript and confidence; sits beside extraction-review |
| trust-center | 27.5 | – | Move → Blocks | A whole vendor page (certs, documents, DPA, FAQs), not a component |
| validity-badge | 28.2 | claim-answer, verification-queue, retrieval-inspector | Keep | A real primitive used three times |
| verification-queue | 45.8 | claim-answer | Keep (extract queue shell) | Closes the claim-answer verify loop. Same list-detail-mark-gate shape as extraction-review and review-center |
| version-history | 48.7 | file-details | Keep → Move (AI configuration or Workspace) | Composed. Not diff-timeline (that one shows PR edits over time). Behaviour-level versions with compare, restore and activate |

Verdict tally: Keep 21 (several with Move), Duplicate 6, Fold in 6, For show 4, Move-only 1 (trust-center), plus scan-status Keep+Move.

### Duplicates & merges

#### 1. Answer with provenance: claim-answer + cited-answer (+ reasoning-flags)
- **claim-answer** (`claim-answer.ts:167–204`): `claims`, `sources`, `open` + `tc-open-change`, a pointer line under the answer, a per-claim panel of passages, `tc-verify` and `queued`.
- **cited-answer** (AI & chat): `segments` that name sources, `sources`, `preview` + `tc-preview-change`, a pointer line on the tray, a per-marker preview, and a document viewer.
- Both take an answer split into spans, link each span to sources, open one span's evidence in place and keep a status line saying what you are pointing at. claim-answer adds source type (sourced, model, inferred), confidence, uncertainty, the counter-case and send-to-verification. cited-answer adds numbered markers, chips and a document viewer.
- **Survivor:** one tag. Use cited-answer's name, since that is the familiar pattern. claim-answer's code is the better base: it is composed by ai-side-pane and verification-queue, and is 48 KB against 79 KB.
- **What the survivor needs:** each segment takes optional `type`, `confidence` and `uncertainty`. Add a `counter` slot or prop, `verifiable` with `tc-verify`, `markers="numbers|underline"`, and the document viewer from cited-answer.
- **reasoning-flags** (`reasoning-flags.ts:75–89`: `text`, `flags[{start,end,kind,explanation}]`, a popover card, `tc-reconsider`) becomes a `flags` overlay on the same span renderer.

#### 2. Calibration scorecard: reliance-gauge + engagement-quality
- **engagement-quality** (`engagement-quality.ts:127–147`): `index`, `signals`, `trend`, `strongAt` / `mixedAt` band thresholds and `browsable`. Private methods: `value`, `bandOf`, `idx`, `renderTrend` (276) and `renderSignals` (298).
- **reliance-gauge** (`reliance-gauge.ts:142–186`): `index`, `trend`, `calibratedAt` / `driftAt`, `signals` with `spotCheckAt` / `mandatoryAt`, and `browsable`. Private methods: `value`, `bandOf`, `idx`, `renderTrend` (416) and `renderSignals` (492).
- **Survivor:** reliance-gauge, renamed or generalised as a calibration scorecard.
- **What it needs:** configurable band names and thresholds (already half there), and optional sections for episodes and recommendation. It should compose `tc-gauge` for the dial in place of its own `ui-rlg__arc` SVG (`:388`). The domains table (`:533`) and agents ranking should become slots or separate components; they are bolt-ons.

#### 3. Session header: session-context-bar → session-state
- session-context-bar (`session-context-bar.ts:86–104`): `terms[{id,label,value,tone,meter,editable}]`, `meterWarn=0.75` and `meterDanger=0.9`, sticky, overflow "+N more", `tc-term-edit`.
- session-state (AI & chat): `chips[{id,label,tone,action}]`, tiles with meters, `warnAt=0.75` and `dangerAt=0.9`, `tc-action`.
- Same data shape and thresholds; the session-state header comment even says they "sit beside" each other.
- **Survivor:** session-state. Add `layout="bar"` (sticky strip, overflow menu) and let chips carry `value`, `meter` and `editable` → `tc-term-edit`.

#### 4. One-at-a-time decision queue: moderation-queue → review-center
- moderation-queue (`moderation-queue.ts:82–105`): `items`, `index`, `decisions`, `decisionLabels` (keep, remove, restrict, escalate; `:62`), key shortcuts, a required note on some verbs, `tc-decide`, `tc-undo`, `tc-index-change`.
- review-center (Agents): `items`, `reasons`, Approve/Edit/Reject/Skip with shortcuts, undo, auto-advance, and `onDecide` returning a promise.
- review-queue (Agents) is the same shell with grades instead of verbs.
- **Survivor:** review-center.
- **What it needs:** a `decisions: {id,label,key,needsNote,tone}[]` prop in place of its fixed verbs and `REASONS` (`review-center.ts:120`), and an item body kind `conversation` (thread with the flagged message marked).
- If a tag merge is refused, at minimum extract an internal `decision-queue` controller (index, decisions map, undo stack, shortcuts) shared by review-center, review-queue and moderation-queue. verification-queue and extraction-review use the same list-mark-gate shape and should share it too.

#### 5. Workflow editor: playbook-canvas → flow-builder
- playbook-canvas (`playbook-canvas.ts:165–187`): `value.steps` grouped by `phases`, add/remove/reorder (drag, Alt+arrows), a step config panel, `versions` + `tc-version-open`, dry run, embedded gate-config.
- flow-builder (AI configuration) does insert/rename/move/remove with undo and a test run. workflow-canvas does the node graph, and agent-plan the editable step list.
- **Survivor:** flow-builder.
- **What it needs:** `groups` / phases (labelled sections in the column), selection that hands the step to `tc-step-inspector` (already in AI configuration), a gate step type that embeds gate-config, and versions via version-history. playbook-canvas's dry run equals flow-builder's test run.

#### 6. Mode → per-item consequences: friction-profile vs autonomy-dial
- friction-profile (`friction-profile.ts:103–119`): `modes` (data), `mode`, `safeguards` with a state per mode, preview diff, Apply with `tc-mode-change`.
- autonomy-dial (Agents): three fixed `level`s, and `actions` that move between "runs on its own" and "asks you first", with pins.
- Same interaction: pick a level on a segmented control and every row shows what it does under that level.
- **Survivor:** friction-profile, which is data-driven and has preview and apply. autonomy-dial becomes a preset of it: modes = Always ask / If risky / Full auto, states = runs / asks, and `locked` per row standing in for pins. If Agents keeps autonomy-dial for its gliding animation, extract the shared mode-matrix logic.

#### 7. Run record: run-manifest → run-receipt
- run-manifest: `runId`, `timestamp`, `model` / `modelId`, `settings`, `instructionHash`, `sources`, `intent`, `verification`, `tc-copy`, `tc-export`.
- run-receipt: `runId`, `at`, `duration`, `status`, `models`, `tools`, `tc-copy` (run id), `tc-download`.
- Two cards with the same header and the same copy-run-id behaviour, describing one run.
- **Survivor:** run-receipt, generalised into a run record with optional sections: cost (now), reproducibility (model id, settings, hash, sources, intent) and verification summary.

### Fold-ins

| Folded | Host | Proposed prop / variant |
|---|---|---|
| disagreement-banner | inline-diff | `layout="split"` (two columns, linked hover) + `context` (collapse unchanged runs) + read-only mode. The banner heading, Dismiss and Open session go to the page or banner-stack. run-compare's Output tab should use the same split view |
| provenance-summary | segmented-bar | `rows: {label, parts}[]` (one bar per row, shared legend), selectable segments → `tc-segment-select`, cross-row highlight of a kind. provenance-summary becomes a demo preset (kinds = sourced / synthesis / original) |
| reasoning-flags | merged cited-answer | `flags: {start,end,kind,explanation}[]` + `kinds` + `reconsider` → `tc-reconsider` |
| run-manifest | run-receipt | `manifest` section (see cluster 7) |
| share-link-manager | share-panel | `links` + `now` + `creatable`: a "Links" section under the people list, with `tc-links-change` / `tc-copy` / `tc-create` carried over |
| synthesis-notes | todo-list | `sections: {id,label}[]` (grouped lists), `checkable=false` (notes, not to-dos), `tc-export` with Markdown. Add, in-place edit, reorder, undo and `tc-items-change` already exist |
| moderation-queue | review-center | `decisions` prop + `conversation` item kind (cluster 4) |
| session-context-bar | session-state | `layout="bar"`, chip `value` / `meter` / `editable` (cluster 3) |
| engagement-quality | reliance-gauge | configurable bands and sections (cluster 2) |
| capability-notice / ai-disclosure notice / guardrail-notice banner | shared internal (not a tag merge) | Extract `internal/notice-shell` (tone band, icon, heading, body, links, dismiss). Each tag keeps its unique body: distance meter, disclosure facts, before/after diff. Here a shared internal is better than a merge |

### For show

- **agreement-tracker** – a counter of consecutive "agreed" turns that the app has already classified. The only behaviour is a threshold and one button. A narrow sycophancy-research demo that no product composes.
- **confidence-brief** – a static, printable document: text lists, a dot strip and copy-as-text. Markdown or a doc renderer does this. If kept, it belongs in Blocks as a composed brief.
- **knowledge-promotion** – a single-scenario screen ("promote a fact to team knowledge"). The reusable idea, a requirement checklist that gates an action, is already in configuration-release-control and the publish-readiness block. Extract that as an internal and drop the tag.
- **subprocessor-list** – a vendor's public legal page with a hand-built table (`subprocessor-list.ts:355`), search and filters. It should be data-table with column config. At most a Block.

Primitives reimplemented inside components (fix even where kept):
- reliance-gauge: its own dial arc instead of `tc-gauge`, and its own table.
- coverage-matrix: its own categorical grid. heatmap could take `scale="categorical"`.
- provenance-summary: its own stacked bars (`.ui-pvs__seg`, `provenance-summary.ts:406`) instead of segmented-bar.
- subprocessor-list: its own table instead of data-table.
- attestation-check: its own drop area instead of dropzone.
- disagreement-banner: its own split diff, though it imports `diffWords`.

### Moves

| Slug | To |
|---|---|
| legal-hold-manager, access-request, share-link-manager (if not folded), redaction-review, content-shield, approval-chain | **new "Governance & compliance"** category, split out of Trust & calibration |
| trust-center | Blocks |
| subprocessor-list (if kept) | Blocks |
| confidence-brief (if kept) | Blocks |
| kill-switch | Agents (run control, beside budget-guard / running-now) |
| gate-config, policy-simulator | AI configuration (gate and policy setup) |
| playbook-canvas (until merged) | AI configuration (beside flow-builder / workflow-canvas) |
| version-history | AI configuration (beside configuration-release-control). It also serves file-details, so Workspace & sessions is acceptable |
| scan-status | Workspace & sessions (file status) |
| transcript-review | AI & chat (beside extraction-review) |

What then remains in **Trust & calibration**: claim-answer (merged), validity-badge, verification-queue, evidence-coverage, coverage-matrix, lineage-graph, correction-propagation, reflection-gate, reliance-gauge (merged), friction-profile, review-conflict, ai-disclosure, capability-notice, attestation-check, handoff-brief. That is a coherent set of about 15.

---

## People & profiles + Research & portfolio: consolidation review

Scope: 27 slugs in "People & profiles" and 19 in "Research & portfolio" (`app/src/catalog.ts:43-44`). Paths are relative to the repo root. "Used by" counts only real composition: imports or `tc-<slug>` in `src/elements`, `blocks` or other demos. Mentions in `app/src/docs/api/*.json` and `perf.json` are "see also" lists, so they don't count.

### Summary

- **Two scenarios are dressed up as generic components.** People & profiles is mostly an intel/AML/OSINT case file: Admiralty grades, masked IBANs, ten-print cards, chain of custody, "Layering" transfers. Research & portfolio is mostly one academic-portfolio dashboard: "Neuromorphic Computing", gaps, coverage, FTE, papers. That dashboard has been cut into 10+ cards that share vocabulary (priority tier, coverage, gaps, FTE, momentum) but share no code.
- **Merge the masked-record lists into one `tc-record-list`.** `account-list`, `asset-list`, `document-list`, `contact-channels`, `place-list` and `watchlist` are the same element: card head, optional stats strip, rows of icon + title + detail + masked identifier + status pill + row buttons, and `tc-revealed-change`. They already share `internal/masked-rows.ts`. The rest is copy-pasted render code and about 10 KB of near-identical CSS each. Six tags become one.
- **Merge the four `*-details` elements (plus `isbn-details` from Inputs) into one `tc-text-details` with `kinds`.** Their props are identical, and they share `internal/inline-details.ts`. Each one takes the whole `text`, so today an app cannot mark emails, coordinates and times in the same passage. A merge fixes a real bug, not just tidiness. `fact-sheet` and `geo-location` are not part of this family: they are cards, not text scanners, and both are kept.
- **`traceability-spine` duplicates `lineage-graph`** (Trust). Both are data-defined columns of linked cards where picking one lights its upstream and downstream path. `lineage-graph` survives.
- **Most Research "charts" are single-chart wrappers that redraw primitives by hand.** None of them composes a chart element:
  - `citation-sections` → `donut-chart`
  - `coverage-ring` → `gauge` + `segmented-bar`
  - `grade-distribution` → `segmented-bar selectable`
  - `budget-burn` → `bullet-chart`
  - `audience-mix` → three `segmented-bar`s
  - `capacity-bars` → stacked `bullet-chart`
  - `investment-balance` → grouped `bar-chart`
- **The graph cluster:**
  - `relationship-graph` → `network-graph layout="ego"`.
  - `person-links` + `co-occurrence` → one ranked linked-entities list (survivor `person-links`).
  - `org-chart`: keep.
- **Keep the real, distinct pieces:** `multi-calendar` (move it), `org-chart`, `person-hovercard`, `profile-header`, `team-roster`, `fact-sheet`, `entity-timeline` (generalise it), `geo-location`, `alert-feed`, `bibliography`, `risk-register`, `roadmap-timeline`, `prioritisation-matrix`, `status-tracker`, `work-item`.
- **For show:** `biometric-status`, `fingerprint-card`, `travel-itinerary`, `evidence-list`, `citation-badge`, `publication-impact`, `gap-exposure`, `priority-list`, `org-unit-card` (move to blocks), `money-flow` (fold into `sankey-chart`).

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| account-list | 21 | – | Duplicate → `record-list` | Masked IBAN + status pill rows on `masked-rows` (`account-list.ts:6,97-113`); same skeleton as document-list |
| alert-feed | 25 | – | Keep | Severity-led live ops feed with pause/hold-new and ack (`alert-feed.ts:8-22`); `notifications` is a personal inbox, not a SOC queue |
| asset-list | 20 | – | Duplicate → `record-list` (base) | Same as account-list plus groups (`asset-list.ts:95-107`) |
| biometric-status | 20 | – | For show | Narrow enrolment checklist (face/iris/DNA); a generic status list with a meter |
| co-occurrence | 29 | – | Merge → `person-links` | Ranked linked entities with strength bars, like person-links; adds score/share/per-source counts |
| contact-channels | 22 | – | Duplicate → `record-list` | Masked values + verify state + groups + copy/actions on `masked-rows` (`contact-channels.ts:7,125-141`) |
| coordinate-details | 39 | – | Merge → `text-details` | Same props as entity/identifier-details (`coordinate-details.ts:297-317`) |
| document-list | 18 | – | Duplicate → `record-list` | Masked number + status pill + View (`document-list.ts:86-98`); render is line-for-line account-list |
| entity-details | 37 | – | Merge → `text-details` (survivor's core) | text/kinds/resolve/trigger/hoverDelay/kindLabels (`entity-details.ts:329-343`) |
| entity-timeline | 24 | case-review block | Keep (generalise) | The library's only generic categorised event timeline; make the Admiralty grade optional and rename `event-timeline` |
| evidence-list | 30 | – | For show | Chain-of-custody exhibits with hashes; forensic one-off, only used in its own demo |
| fact-sheet | 21 | case-review, entity-timeline, evidence-list, travel-itinerary | Keep | The key/value "details" sheet with source grades; move `factBand` into `internal/` |
| fingerprint-card | 27 | – | For show | ANSI/NIST ten-print card; no real product composes this |
| geo-location | 27 | (exports reused by coordinate-details) | Keep | Standalone coordinate card; it is the card `text-details` shows for a coordinate |
| identifier-details | 42 | – | Merge → `text-details` | Identical prop set (`identifier-details.ts:390-404`) |
| money-flow | 38 | – | Fold into `sankey-chart` | A sankey with per-transfer bands, currency separation, flag chips and a table view; AML scenario |
| multi-calendar | 110 | – | Keep, Move | A real calendar app (`calendar-layout.ts` internal); not a "profile" |
| org-chart | 49 | – | Keep | Collapsible reporting tree, outline fallback, escalations; distinct |
| person-hovercard | 28 | – | Keep | Hovercard primitive; shares local-time/presence logic with team-roster → shared internal |
| person-links | 19 | – | Keep (survivor; absorbs co-occurrence) | Generic ranked "linked people" list with strength bars |
| place-list | 17 | – | Duplicate → `record-list` | Type icon + status + address + listbox select (`place-list.ts:96-110`); no masking needed |
| profile-header | 23 | – | Keep | Generic entity page header with tabs/actions |
| relationship-graph | 34 | – | Fold into `network-graph` | Ego-ring layout of nodes/edges; `network-graph.ts` header already defines itself against it |
| team-roster | 40 | – | Keep | Time-zone-aware directory with best-meeting-hour strip; distinct |
| time-details | 20 | – | Merge → `text-details` | Same inline-mark pattern; tooltip-only card (`time-details.ts:264-276`) |
| travel-itinerary | 25 | – | For show | Travel-audit legs with confidence + Admiralty grade; one intel scenario |
| watchlist | 17 | – | Duplicate → `record-list` | Avatar + ref + group tag + risk pill + filter chips (`watchlist.ts:66-84`) |
| audience-mix | 15 | publication-impact | For show (internal to publication-impact) | Three hand-drawn share bars; `segmented-bar` ×3 |
| bibliography | 47 | – | Keep | Real APA/MLA/Chicago/Harvard/IEEE formatter + BibTeX/RIS export; not `footnotes` |
| budget-burn | 20 | generated-ui (AI & chat) | Fold into `bullet-chart` | Spent vs budget bar + pace marker = value vs target |
| capacity-bars | 21 | – | Fold into `bullet-chart` | Stacked allocation vs capacity line, per person |
| citation-badge | 14 | – | For show | A scite-style badge (Supporting/Mentioning/Contrasting); one vendor's widget |
| citation-sections | 14 | – | Duplicate → `donut-chart` | Hand-drawn donut + legend (`citation-sections.ts:46,141`) |
| coverage-ring | 13 | – | Duplicate → `gauge` + `segmented-bar` | One-value ring + segmented bar |
| gap-exposure | 27 | – | For show | Portfolio-scenario list (gaps × priority × FTE invested) |
| grade-distribution | 11 | – | Fold into `segmented-bar` | Counts per grade + proportional bar + pick-as-filter |
| investment-balance | 20 | – | For show / fold into `bar-chart` | Three shares per tier, over/under-invested flag; one dashboard's question baked into the default description (`investment-balance.ts:58`) |
| org-unit-card | 32 | – | For show → Move to Blocks | A whole dashboard section (lead, health, stats, teams, items) |
| prioritisation-matrix | 24 | – | Keep | Draggable value/effort 2×2 with cancelable `tc-items-change` |
| priority-list | 38 | – | For show | Portfolio table with hand-made sparkline/coverage bar; `data-table` with cell types |
| publication-impact | 27 | – | For show | One paper's altmetric card; academic scenario |
| risk-register | 40 | – | Keep | 5×5 L×I grid + register + rescoring; real GRC component (own grid rather than `heatmap`, which is acceptable for the keyboard grid) |
| roadmap-timeline | 40 | – | Keep | Gantt with lanes, milestones and dependency arrows; share a Gantt internal with `plan-vs-actual` (Agents) |
| status-tracker | 29 | – | Keep | Gate/stage stepper with per-step records; distinct from `progress-tracker` (checklist) and `approval-chain` (sign-off actions) |
| traceability-spine | 27 | – | Duplicate → `lineage-graph` | Columns of linked cards, trace path on pick |
| work-item | 18 | – | Keep | Simple work card (status, progress, due, budget, sync source); `project-card` is the expanding subtask card, so overlap is partial |

### Duplicates & merges

#### 1. Masked record lists → `tc-record-list`
**Members:** `account-list`, `asset-list`, `document-list`, `contact-channels`, `place-list`, `watchlist`.

**Evidence:**
- **Shared internal and event.** Account, asset, document and contact all import `arrowIcon, eyeIcon, eyeOffIcon, lucideIcon, requestReveal, RowButtonGrid` from `internal/masked-rows.ts` (`account-list.ts:6`, `asset-list.ts:6`, `document-list.ts:6`, `contact-channels.ts:7`). All four fire the same cancelable `tc-revealed-change`.
- **Shared prop set.** Each has `heading, description, <rows>, statuses: Record<string,{label,tone}>, masked = true, revealed: string[], locale` (`account-list.ts:97-113`, `asset-list.ts:95-107`, `document-list.ts:86-98`, `contact-channels.ts:125-141`).
- **Copy-pasted render.** `render()` is the same in both files: `cardHead` + count aside + `<ul … @keydown=${this.onKey}>` + `repeat(..., renderRow)` (`account-list.ts:219-250`, `document-list.ts:192-220`).
- **Copy-pasted CSS.** The CSS blocks match apart from the BEM prefix (`ui-acl__` vs `ui-dlst__`).
- **The two unmasked members have the same shape.** `place-list` and `watchlist` are the same row shape with a single-select listbox or `tc-open` and status/risk pills (`place-list.ts:96-110`, `watchlist.ts:66-84`).

**Survivor:** `asset-list`'s engine, renamed to `tc-record-list`. It already supports groups.

**What the survivor needs:**
- `stats` strip (from account-list)
- `amount` cell (from account-list)
- `statusCounts` in the header (from document-list)
- `copyable` + `actions` per row (from contact-channels)
- `selectable` listbox mode (from place-list)
- `sort="status"`, `filters` chips and `limit` / View all (from watchlist)
- per-row `icon` / `avatar`

The domain wrappers (account / asset / document / contact) can survive as row-preset functions or demos, not as tags.

#### 2. Inline text annotators → `tc-text-details`
**Members:** `entity-details`, `identifier-details`, `coordinate-details`, `time-details`, plus `isbn-details` (filed in Inputs & controls).

**Evidence:**
- **Shared internal.** All import `InlineCard` (+ `InlineLookups`, `firstOfOverlaps`, `sayAgain`) from `internal/inline-details.ts` (`entity-details.ts:5`, `identifier-details.ts:5`, `coordinate-details.ts:5`, `time-details.ts:4`).
- **Identical props.** The prop lists match across `text, kinds, resolve(kind, value, signal), trigger: "both"|"hover"|"contextmenu", hoverDelay, kindLabels, notFoundText, errorText` (`entity-details.ts:329-343` vs `identifier-details.ts:390-404`; coordinate adds map providers at `coordinate-details.ts:309-313`).
- **Identical events and keyboard text.** All fire `tc-open-change` and a cancelable `tc-*-lookup` with `respondWith`, and their header comments repeat the keyboard paragraph word for word.
- **They cannot be combined.** Each element owns `text`, so you cannot run two over one passage.

**Survivor:** a new `tc-text-details` built on entity-details. It takes `kinds` from the union `email | phone | url | handle | doi | ip | hash | cve | tracking | coordinate | isbn | time`, and `resolve(kind, value, signal)`. Each kind contributes a detector (keep `findEntities` / `findIdentifiers` / `findCoordinates` / `findTimes` exported) and a card template. `time` renders the tooltip-only card. `coordinate` reuses `geo-location`'s providers and embed.

**Delete:** the five per-kind tags.

#### 3. `traceability-spine` → `lineage-graph`
Both define columns as data (`SpineStage{id,label}` at `traceability-spine.ts:26` vs `LineageColumn{id,label,tone}` at `lineage-graph.ts:32`). Both place nodes by column/stage with links, and both light the full upstream and downstream path on pick (`traceability-spine.ts:10-16`; `lineage-graph.ts` header "its whole lineage lights up").

**Survivor:** `lineage-graph`. It needs a per-node `status` pill and a per-column `more` ("+N more") footer.

#### 4. Linked entities: `person-links` + `co-occurrence`
Both are ranked lists of entities around a subject with strength in words and bars and a select event: person-links strong/medium/weak (`person-links.ts:11-16`) vs co-occurrence Always/Frequent/Occasional (`co-occurrence.ts:9-17`).

**Survivor:** `person-links`, renamed `linked-entities` if you like. It gains optional `score`, `share` ("14 of 17 events"), `bySource` breakdown on expand, `sort`, and `thresholds`.

#### 5. `relationship-graph` → `network-graph layout="ego"`
`network-graph.ts` header defines itself as "Unlike Relationship Graph (one person in the middle, rings round them)". It is the same nodes/edges data with a different layout. Move the ego/depth/kinds props and the accessible node list into `network-graph` as `layout="ego"`.

If the layout code is too different, the fallback is a shared `internal/graph-shell` (legend, node list, selection panel) with two layouts. Either way, one tag.

#### 6. Single-chart wrappers that should compose Charts

| Member | Survivor | Needs |
|---|---|---|
| `citation-sections` (own `arc()` at `:46`) | `donut-chart` | `source`/`logo` header slot; ordinal one-ink shading (`color-mode="sequential"`) |
| `coverage-ring` | `gauge variant="ring"` + `segmented-bar` below | Nothing new; a demo composes them |
| `grade-distribution` | `segmented-bar` | `selectable` (toggle a part as filter), `layout="counts"` (big count over label) |
| `budget-burn` | `bullet-chart` | `target` = `period × budget`, pace words, row meta slot (people / priority badge) |
| `capacity-bars` | `bullet-chart` | Stacked actual (`series`), shared scale (`independent=false` already exists), over-target word |
| `investment-balance` | `bar-chart` grouped horizontal | Per-group deviation annotation; or drop it as scenario |
| `audience-mix` | 3× `segmented-bar` inside `publication-impact` | – |

### Fold-ins

| Host | Proposed prop / variant | From |
|---|---|---|
| `sankey-chart` | `view="table"`, per-flow `label`/`flag` chip, multi-flows per pair, `currency` partitioning | `money-flow` |
| `network-graph` | `layout="ego"`, `ego`, `depth: 1\|2`, `kinds` toggle legend | `relationship-graph` |
| `bullet-chart` | `pace`/`period` target, stacked actual, row meta slot | `budget-burn`, `capacity-bars` |
| `segmented-bar` | `selectable`, `layout="counts"` | `grade-distribution` |
| `donut-chart` | `source`/`logo`, sequential single-ink shading | `citation-sections` |
| `lineage-graph` | node `status`, column `more` | `traceability-spine` |
| `record-list` (new; from asset-list) | `stats`, `amount`, `copyable`, `actions`, `selectable`, `filters`, `limit` | account / document / contact / place / watchlist |
| `text-details` (new; from entity-details) | `kinds` union incl. `coordinate`, `time`, `isbn`, identifier kinds | coordinate / identifier / time / isbn-details |
| `entity-timeline` | rename `event-timeline`; make `source.grade` optional and generic (any badge) | – |
| `notifications` (optional) | `severity` edge on items | so low-stakes alert uses don't need `alert-feed` |

**Shared internals to extract.** These are the better fix than a merge:
- `factBand`/`gradeWords` is exported from a public element (`fact-sheet.ts`) and imported by `entity-timeline.ts:5`, `travel-itinerary.ts:4` and evidence-list. Move it to `internal/source-grade.ts`.
- Presence and local-time-offset logic is duplicated in `person-hovercard` and `team-roster`. Extract an internal.
- `roadmap-timeline` and `plan-vs-actual` (Agents) are both Gantt implementations. Share a Gantt layout internal.

### For show

- **biometric-status:** enrolment by modality (iris, DNA, gait). Narrow intel/identity scenario. As a generic thing it is a status list with meters (`record-list` + meter cell).
- **fingerprint-card:** ANSI/NIST ten-print grid with NFIQ quality. Hyper-specific; nobody composes it.
- **travel-itinerary:** travel-audit legs with Admiralty grades and "Identity mismatch" flags. An intel scenario. Not the same job as `map-itinerary` (AI & chat trip planner), which stays.
- **evidence-list:** chain-of-custody exhibits with hash agreement. A forensic one-off; even the `evidence-gallery` block doesn't use it. If kept, it should be `record-list` with an expandable row rendering `entity-timeline`.
- **money-flow:** AML layering demo. Fold its genuine extras into `sankey-chart` (above).
- **co-occurrence:** as a standalone tag; its behaviour survives in `person-links`.
- **citation-badge:** a clone of one vendor's (scite) citation badge kinds. Thin, and too specific to one product.
- **publication-impact:** one paper's altmetric card (downloads, mentions, audience, reviewer quotes). Academic scenario; hand-draws its own sparkline (`publication-impact.ts:192`) rather than using `sparkline`.
- **audience-mix:** exists only to be embedded in publication-impact (`embedded` prop, `audience-mix.ts:12`).
- **gap-exposure, priority-list, org-unit-card, investment-balance:** the "research portfolio" dashboard cut into tags.
  - They share the same demo data ("Neuromorphic Computing" appears in budget-burn, capacity-bars, gap-exposure, priority-list, org-unit-card and traceability-spine demos) and vocabulary (priority tiers, coverage, gaps, FTE) but share no code.
  - `priority-list` is a `data-table` with sparkline/bar cell types.
  - `org-unit-card` is a block.
  - `gap-exposure` is `record-list` grouped by severity plus a callout.

### Moves

- `multi-calendar` → Workspace & sessions (or a new "Scheduling" group with `schedule-card`/`date-range-picker`). It isn't a profile.
- `text-details` (the merged `*-details` + `isbn-details`) → Utilities, or AI & chat beside `point-and-ask` / `selection-translate`. It doesn't belong in People, and `isbn-details` doesn't belong in Inputs & controls.
- `geo-location` → Data & charts (a coordinate card, no person involved).
- `org-unit-card` → Blocks.
- `prioritisation-matrix`, `risk-register`, `roadmap-timeline`, `status-tracker`, `work-item` → fine as a "Planning & portfolio" group. Rename the category and drop "Research" once the academic one-offs go.
- `bibliography` stays with research/citations. With citation-badge and citation-sections gone it's the only citation piece, so it could go to Data & charts next to `footnotes`.
- `profile-header`, `person-hovercard`, `org-chart`, `team-roster`, `person-links`, `record-list`, `entity-timeline`, `fact-sheet`, `alert-feed` → a slimmed "People & records" category.

---

## Workspace & sessions · Search · Feedback & onboarding — consolidation review

All paths are relative to the trenchcoat repo root. "Used by" counts only real composition (other elements or blocks). Gallery demos, docs and manifest JSON don't count.

### Summary

- **Onboarding checklists come in three copies.** `setup-guide` is `progress-tracker` split into groups. `tips-panel` is `progress-tracker` where each step has an action button. Keep **progress-tracker**, which is the only one anything composes (`publish-readiness.ts:196`). Add `groups` + `sequential` and a per-step `action`, then delete setup-guide and tips-panel.
- **Background tasks exist twice.** `background-tasks` (Feedback) and `running-now` (Agents) are both a header indicator with a progress ring, a popover task list, and notify-when-done through the same `internal/task-notify`. running-now's own doc comment (`running-now.ts:13-15`) has to explain how it differs. Keep **background-tasks**, add a `needs-you`/`paused` status and an `agent` field, and drop running-now.
- **Session lists exist twice.** `session-list` (Workspace) and `chat-history` (AI & chat) are both a sidebar list of conversations with pin, a filter, relative times, grouping and a "new" button. Keep **chat-history** (66 KB, has folders, rename and undo). Give it `group-by="date|project|status"`, plus `status`, `branch` and `unread` fields. Drop session-list.
- **The PR trio is real, but the code is copy-pasted.** The same draft/open/merged/closed icon SVGs appear three times (`pr-link.ts:60`, `pull-request.ts:150`, `change-list.ts:67`). `pull-request` draws its own checks bar (`pull-request.ts:376`) when it could compose `tc-check-status compact`, which `change-list` already does. Keep all four. Extract `internal/pr-state`, and make pull-request compose check-status.
- **Two small merges:** `help-guide` goes into `help-video` (same icon button, read/seen check, updated-on dot, duplicated `newDays` logic at `help-guide.ts:74-95` and `help-video.ts:178-297`), and `notification-stack` goes into `toaster` as a persistent stacked mode. `collection-card` goes into `preview-card`.
- **Scheduling logic exists twice.** `routine-form` has its own frequency type and next-run calculator (`routine-form.ts:28`, `nextRoutineRun`). These duplicate `trigger-builder` (`trigger-builder.ts:38`, `nextTriggerRuns` at :135). Extract `internal/schedule`. routine-form becomes trigger-builder's schedule kind with an instructions field.
- **Devtools clones:** keep `terminal`, `problem-list`, `process-list` and `console-panel` (a coding-agent workspace really composes these, and `preview-frame` already fires `tc-console`). `network-log`, `element-inspector`, `route-map` and `web-vitals` are for show: browser DevTools/Lighthouse reimplementations with no data source in an AI product, and nothing composes them.
- **Misfiled:** `role-editor` goes to Trust & calibration, `thread-header` to AI & chat, `stories` out of onboarding (it's for show), `fine-tune-card` is for show, and `web-vitals` goes to Data & charts if it is kept at all.

### Inventory

| Component | KB | Used by | Verdict | Why (one line) |
|---|---|---|---|---|
| branch-switcher | 27.8 | – | Keep | Real git branch/worktree combobox with create/sync. Nothing else does this. |
| change-list | 19.4 | session-panel | Keep | The list of PRs. Composes check-status. Should share PR state marks with pr-link/pull-request. |
| check-status | 16.1 | change-list | Keep | The CI checks primitive (full + `compact`). pull-request should use it. |
| collection-card | 13.5 | – | Fold in → preview-card | A gallery tile with 1–3 previews, counts and item names. Same job as preview-card. Docs-site furniture. |
| console-panel | 25.0 | – | Keep | Browser console log. preview-frame's `tc-console` badge is its natural host. Shares severity/filter vocab with problem-list. |
| diff-viewer | 25.9 | – | Keep (trim) | Multi-file code diff on top of code-block. Its `steps` replay mode duplicates diff-timeline. |
| element-inspector | 21.6 | – | For show | DOM tree + box model, a DevTools clone. No product feeds it a real DOM. |
| environment-list | 9.9 | session-panel | Keep | Rows for where a session runs. Composed by session-panel. |
| file-tree | 25.4 | – | Keep | Core primitive: virtualised tree with filter and git status. |
| fine-tune-card | 30.0 | – | For show | A design inspector where the agent tunes the values, with a hardcoded box preview (`fine-tune-card.ts:40,55`). One-off scenario. |
| icon-rail | 13.4 | session-panel | Keep | Icon toolbar/tab rail. Composed by session-panel. |
| meter-row | 8.5 | session-panel, live-session | Keep | One-line meter on `internal/meter`. Composed twice. |
| network-log | 26.4 | – | For show | Chrome Network tab clone with a waterfall. No product data source. |
| panel-card | 8.6 | session-panel | Keep | A collapsible side-panel section. Composed. |
| panel-dock | 28.6 | – | Keep | Tabbed, resizable side panel beside chat. A real layout primitive. |
| pr-link | 17.5 | – | Keep | A PR mention inside running text, with a hovercard. Distinct use. Copies the state icons. |
| preview-card | 13.2 | – | Keep (survivor), Move → Utilities | Gallery/index tile. Absorbs collection-card. It's docs-site furniture, not AI product UI. |
| preview-frame | 49.2 | – | Keep | Browser pane + sandboxed srcdoc runner with error capture. Substantial. |
| problem-list | 31.1 | – | Keep | Build/lint problems grouped by file, with Fix. Real for coding agents. |
| process-list | 28.7 | – | Keep | Dev servers/jobs with start/stop/logs. Draws its own CPU/memory bars instead of `internal/meter`. |
| pull-request | 33.0 | – | Keep | One PR with merge/ready/update actions. Should compose check-status (`pull-request.ts:376`). |
| role-editor | 39.2 | – | Move → Trust & calibration | Role × permission matrix with dependencies. Admin/governance, not workspace. |
| route-map | 19.9 | – | For show | App routes with load times. A narrow dev-tool scenario, nothing composes it. |
| search-results | 35.0 | – | Keep | Find-in-files with replace (IDE). Not the same job as results-list. |
| session-list | 26.7 | – | Duplicate → chat-history | A sidebar list of conversations with pin/filter/group. Same job as chat-history. |
| session-tabs | 28.6 | – | Keep, Move → AI & chat | Chat tabs with status, reorder and overflow. Fine, but it's chat chrome. |
| terminal | 19.4 | – | Keep | Interactive line terminal. Shares `internal/ansi` with sandbox-log, which is the right level of sharing. |
| thread-header | 21.5 | – | Move → AI & chat | The chat thread's title bar. Belongs with chat. |
| web-vitals | 16.8 | – | For show (or Move → Data & charts) | Lighthouse tiles with their own sparkline (`web-vitals.ts:161`). A KPI-tile variant. |
| ai-search | 33.8 | – | Keep | Search box with an AI prompt mode. Defaults to the same `mod+k` hotkey as command-menu (`ai-search.ts:101`, `command-menu.ts:195`). |
| facet-sidebar | 35.3 | – | Keep | Faceted filters. Distinct. |
| query-builder | 33.5 | – | Keep | Condition-tree query builder. Distinct. |
| results-list | 26.8 | – | Keep | General search results grouped by kind. Distinct from search-results (code). |
| routine-form | 33.7 | – | Fold in → trigger-builder | Schedule + instructions form. Reimplements trigger-builder's schedule and next-run math. |
| saved-search-alerts | 27.1 | – | Keep | Saved queries with frequency/channels/new-match counts. Should share the schedule/channel internals. |
| search-history | 30.3 | – | Keep | Recent/saved searches. The `schedulable` hook makes it the entry point to alerts. |
| background-tasks | 46.7 | session-panel | Keep (survivor) | Header indicator + task popover. Absorbs running-now (Agents). |
| help-guide | 13.1 | – | Fold in → help-video | The same help icon-link, just pointing at an article instead of a video. |
| help-video | 35.5 | – | Keep (survivor) | Help icon + modal player. Gains `kind="guide"` with `href`. |
| notification-stack | 21.9 | – | Fold in → toaster | Stacked dismissible notices with peek. A persistent toast stack with decorative line art. |
| notifications | 62.3 | header-nav | Keep | The notification center (bell + panel). Composed by header-nav. |
| progress-tracker | 28.0 | publish-readiness | Keep (survivor) | Checklist + bar. Absorbs setup-guide and tips-panel. |
| score-survey | 25.5 | – | Keep | NPS/CSAT. Distinct from feedback-rubric. |
| setup-guide | 32.8 | – | Duplicate → progress-tracker | Grouped checklist with a progress bar and sequential unlock. |
| stories | 54.2 | – | For show | An Instagram-stories metaphor over a "what changed" brief. Overlaps digest/away-summary, and isn't onboarding. |
| terms-dialog | 52.8 | – | Keep | ToS acceptance modal with consents and versioning. Shares the modal internals with dialog. Fine. |
| tips-panel | 16.8 | – | Fold in → progress-tracker | A list of tips, each with one action that marks it done. That's a checklist with a per-step action. |
| toaster | 49.0 | – | Keep (survivor) | Imperative toasts. Absorbs notification-stack. |

### Duplicates & merges

#### 1. Onboarding checklist: progress-tracker ← setup-guide, tips-panel
- **What overlaps in the code:** `SetupTask { id, label, done }` inside `SetupGroup { id, title, tasks }` (`setup-guide.ts:22-32`) and `ProgressStep { id, label, done, icon, state, disabled, readonly }` (`progress-tracker.ts:32`). Both fire `tc-done-change { done: string[] }`. Both draw a progress bar over a ticked list. `TipsPanelTip { id, title, description, action, doneLabel }` (`tips-panel.ts:21`) also fires `tc-done-change { done }`. It is a checklist whose tick is a button.
- **Survivor:** `progress-tracker`, the only one composed (`publish-readiness.ts:196`), with the richest step model.
- **What the survivor needs:**
  - `groups` (collapsible sections, each with its own count)
  - `sequential` (unlock in order, auto-fold the finished group)
  - `closable`/`minimizable` (from setup-guide)
  - per-step `description` + `action` + `doneLabel`, firing `tc-step-action` (from tips-panel)
- **Also covered elsewhere:** `quickstart` (AI config) is a numbered API walkthrough, not a checklist. It stays separate. `help-guide` is covered in cluster 5.

#### 2. Background work indicator: background-tasks ← running-now (Agents)
- **What overlaps in the code:** both use `PopoverController` + `TaskNotify` (`running-now.ts:8-10`, background-tasks imports `internal/task-notify` and `internal/popover`). Both are a header pill/button with a progress ring, and open a panel listing tasks by status with one action per row. Both have notify-when-done with channels (`RunningNowNotifyChange` `running-now.ts:64` vs background-tasks `notifyChannels`/`notifyVia`). `BackgroundTaskKind` already includes `"agent"` (`background-tasks.ts:50`).
- **Survivor:** `background-tasks`, which is composed by session-panel.
- **What the survivor needs:** statuses `needs-you` and `paused` (sorted first, in the attention tone), an optional `agent` field, a `started` time with an own-clock elapsed time, and the `review`/`stop`/`pause`/`resume` actions.

#### 3. Conversation list: chat-history ← session-list
- **What overlaps in the code:** `SessionItem { id, title, status, project, branch, updated, unread, pinned, detail }` (`session-list.ts:26-44`) and `ChatConversation { id, title, updatedAt, pinned, folder, summary }` (`chat-history.ts:35-46`). Both have a pin event, a text filter, grouped sections, a pinned-first group, relative times against `now`, and a create button (`tc-create` vs `tc-new-chat`). The rest is the same thing done twice.
- **Survivor:** `chat-history`, which has the richer behaviour.
- **What the survivor needs:** `group-by: "date" | "project" | "status" | "folder"`, item fields `status`/`branch`/`unread`/`detail`, and an `archive` row action. `session-tabs` stays, because it is the tab-strip form of the same data. Extract the status mark and word into an internal both use, and the agent-status vocabulary too (running/waiting/idle/done/failed recurs in session-list, session-tabs and running-now).

#### 4. Pull request family: change-list / pull-request / pr-link / check-status (keep all, share internals)
- These are not duplicates: a list, a detail panel, an inline mention, and a checks primitive. But:
  - the state icon SVGs and labels are copy-pasted in `pr-link.ts:60`, `pull-request.ts:150` and `change-list.ts:67`. Three separate identical state types: `PrLinkState`, `PullRequestState` and `ChangeState`. Extract `internal/pr-state` (type, labels, marks).
  - `pull-request` imports only the `CheckCounts` type from check-status and draws its own segmented bar (`pull-request.ts:376-383`). Replace that with `<tc-check-status compact .counts>`, which change-list already does.

#### 5. Inline help icon: help-video ← help-guide
- **What overlaps in the code:** identical `updatedOn`/`newDays`/`updateSeen`/`now` props and new-dot logic (`help-guide.ts:74-95` vs `help-video.ts:178-297`), the same `size` sm/md/lg, `label`, a read/watched check on the corner, and `tc-update-seen-change`. help-guide's own doc calls itself "Help Video's sibling".
- **Survivor:** `help-video`, renamed `tc-help-link` if you want. Add `kind="video|guide"`: a guide is a link (`href`, `same-tab`, cancelable `tc-guide-open`) and a video opens the player.

#### 6. Toasts: toaster ← notification-stack
- notification-stack is a front-card-only stack where the cards behind peek out and you dismiss one at a time (`notification-stack.ts:24-37`, its only prop is `notices`). toaster already does stacking with peek, fan-out, and actions that persist until dismissed.
- **Survivor:** `toaster`. Add a declarative `.toasts`/persistent mode, with an optional `pattern` decoration, or drop the decoration entirely.

#### 7. Gallery tiles: preview-card ← collection-card
- Both are a whole-card link tile with a preview on top, a heading at `heading-level`, a description, and `tc-open`. collection-card adds 1–3 previews, counts and an item-name list.
- **Survivor:** `preview-card`, with `previews[]`, `count`/`files` and `items`. Both are this design system's own gallery furniture, not product UI. Move them to Utilities.

#### 8. Schedules: trigger-builder (Agents) ← routine-form; share with saved-search-alerts
- **What overlaps in the code:** `RoutineFrequency = hourly|daily|weekdays|weekly|monthly` + `RoutineSchedule { frequency, time, weekday, dayOfMonth }` (`routine-form.ts:28-40`) and `nextRoutineRun()`. The same appears in `TriggerFrequency`/`TriggerSchedule` + `nextTriggerRuns()` (`trigger-builder.ts:38-47,135`).
- **Recommendation:** extract `internal/schedule` (types, next-run math, the schedule fieldset). Then routine-form is a trigger-builder schedule plus name, an instructions textarea, an email toggle and first-run. Either fold it in as trigger-builder `kind="routine"`, or keep routine-form as a thin form over the shared fieldset. The shared internal is the better fix here, because trigger-builder is agent-scoped.
- **Related:** `saved-search-alerts` uses a different frequency enum (`instant|daily|weekly|off`, `saved-search-alerts.ts:24`) and its own channel toggles. These duplicate background-tasks' `notifyChannels`. Keep it, but move it to the shared schedule/channel vocabulary.

#### 9. Code diffs: diff-viewer `steps` vs diff-timeline (Agents)
- diff-viewer's `steps` mode is a scrubber that replays edits one at a time, with play, `step` and `play-ms`. diff-timeline (Agents) is exactly that: an edit-by-edit replay of a PR with a scrubber and play.
- **Fix:** remove `steps`/`step`/`play-ms` from diff-viewer, and have diff-timeline compose `tc-diff-viewer` for its per-edit diff.
- diff-viewer vs `inline-diff` (prose, word level) vs `diff-table` (table cells): different media. Not duplicates.

#### 10. Search surfaces (no merge)
- `search-results` is find-in-files with match case, word and regex options and replace, a file → line tree. `results-list` is heterogeneous search hits (documents, people, email) with kind groups, sort, and "did you mean". `ai-search` is the input. These are distinct.
- **Real conflict:** both ai-search and command-menu (Inputs) default `hotkey = "mod+k"`. Put both on the page and they fight. Default ai-search to `"/"` or `false`.
- Recent searches appear both as ai-search `suggestions` of kind `recent` and in search-history. Fine, because the data is the page's own.

### Fold-ins

| Folded | Host | Prop / variant |
|---|---|---|
| setup-guide | progress-tracker | `groups`, `sequential`, `closable`, `minimizable` |
| tips-panel | progress-tracker | step `description`, `action`, `doneLabel`, plus a `tc-step-action` event |
| running-now (Agents) | background-tasks | statuses `needs-you`/`paused`, task `agent`, `started`, actions `review`/`stop`/`pause`/`resume` |
| session-list | chat-history | `group-by="date\|project\|status\|folder"`, items `status`/`branch`/`unread`/`detail`, `archive` action |
| help-guide | help-video | `kind="guide"` with `href`/`same-tab`, and a `read` state |
| notification-stack | toaster | a declarative persistent `.toasts`, and/or `variant="notice"` |
| collection-card | preview-card | `previews[]`, `count`, `files`, `items` |
| routine-form | trigger-builder (via `internal/schedule`) | `kind="routine"`: instructions, email-on, first-run now/scheduled |
| diff-viewer `steps` | diff-timeline | diff-timeline composes diff-viewer; diff-viewer loses steps mode |
| web-vitals (if kept) | kpi tiles / gauge (Data & charts) | it's a rated-metric tile row with a sparkline. Use `tc-sparkline` and not its own `spark()` at `web-vitals.ts:161` |
| process-list CPU/memory bars | `internal/meter` | use `meterBar`/`meterTone` like meter-row, rate-limit-status and usage-meter |

**Shared internals worth extracting instead of a merge:**
- `internal/pr-state`: pr-link, pull-request, change-list.
- `internal/severity` (mark + word, level chips with counts, text filter): console-panel and problem-list. `ConsoleLevel` (`console-panel.ts:23`) and `ProblemSeverity` (`problem-list.ts:23`) are near the same.
- `internal/schedule`: routine-form, trigger-builder, saved-search-alerts.
- A session-status mark: session-list/chat-history, session-tabs, running-now.

### For show

- **network-log:** a Chrome Network panel reimplementation with a waterfall and a header/response viewer. An AI product has no network stream to feed it, and nothing composes it.
- **element-inspector:** a DOM tree + box model + styles DevTools clone. Its own doc says "nothing here reads a real page". No composer.
- **route-map:** an app route list with load times and last-visited. A narrow dev-tool demo, nothing composes it.
- **web-vitals:** Lighthouse LCP/INP/CLS tiles. Marginal for an AI-native system. At best a preset of a KPI tile (Data & charts).
- **fine-tune-card:** a design-property inspector where the "agent" twiddles W/H/radius/opacity, with a preview hardwired to those keys (`fine-tune-card.ts:40,55`). A one-scenario demo.
- **stories:** the Instagram-stories avatar row is a novelty frame around a "what changed" brief. digest and away-summary already cover that brief. 54 KB for a metaphor. It's not onboarding either.
- **notification-stack:** decorative line-art patterns (`orbit`/`grid`/`rays`) on a one-at-a-time notice stack, with no behaviour toaster lacks. It is folded into toaster above.
- **collection-card / preview-card:** this gallery's own homepage tiles (the example is `heading="Components" count=273`). Keep only the merged preview-card, and file it in Utilities.

### Moves

| Slug | To | Why |
|---|---|---|
| role-editor | Trust & calibration (beside access-request, gate-config) | Governance/permissions admin |
| thread-header | AI & chat | The chat thread's title bar |
| session-tabs | AI & chat | Open-chat tabs above a thread, next to chat-history |
| web-vitals (if kept) | Data & charts | Metric tiles |
| preview-card (post-merge) | Utilities | Docs/gallery furniture |
| stories (if kept) | AI & chat (beside digest) | An update brief, not onboarding |
| fine-tune-card (if kept) | AI & chat (beside edit-region/generated-ui) | Agent-edits-a-design interaction |
| background-tasks | Workspace & sessions, or stay | It's an app-chrome status indicator, closer to notifications. Leaving it in Feedback is acceptable |

---

## Blocks review (27 blocks)

Scope: `blocks/<slug>.tsx` (thin React wrappers) and the real implementations in `src/elements/<slug>.ts`. "Composes" below means the element renders other library tags (`<tc-…>`) beyond `tc-button` / `tc-segmented-control` / `tc-collapse`, which every component uses as plumbing. "Used by" = other elements/blocks/app code that render the block; it is **nothing** for all 27 apart from CSS hooks for `tc-header-nav[inverse]` in `app-picker.ts:731` / `notifications.ts:838`. Hits in `app/src/docs/api/*.json` and `perf.json` are generated docs, not usage.

The catalog says blocks are "built from components" (`app/src/catalog.ts:53-57`). That is true for 14 of 27. The other 13 (about 520 KB, roughly two-thirds of all block code) compose nothing beyond a button. They are monolithic components filed as blocks, and most of them hand-roll a chart, table, list or sidebar that the library already ships.

### Summary

- **14 blocks really compose** (ai-side-pane, session-panel, file-details, evidence-gallery, case-review, header-nav, oversight-home, mission-control, mission-timeline, live-session, publish-readiness, red-team-finding, uncertainty-mix, run-inspector). **13 compose nothing**: access-review, agent-gallery, ai-workspace (only `chat-composer`), app-directory, audit-trail, client-context, invoice-credit, kpi-board, logo-marquee, metrics-dashboard, pricing-plans, task-board, testimonial-wall.
- **Marketing and demo-ware: remove 7.** logo-marquee, testimonial-wall, pricing-plans, agent-gallery, metrics-dashboard, invoice-credit and client-context are landing-page or SaaS-template sections. They are not part of an AI-product library. metrics-dashboard has **no data input**: its numbers come from a seeded PRNG and hardcoded product names (`metrics-dashboard.ts:61-95`). agent-gallery makes up its KPIs from a hash of the id and hardcodes "Lena Hart" (`agent-gallery.ts:609-631`).
- **Dashboard cluster:** oversight-home survives because it composes `kpi-chart` + `data-table`. **kpi-board** hand-draws the same trend cards (`kpi-board.ts:402,452,521`): rebuild it on `tc-kpi-chart` or drop it. metrics-dashboard: drop.
- **mission-control and mission-timeline are one block.** Both are 4 KB subclasses of `TcMissionBase` (`internal/mission.ts`) and differ only in the middle (`agent-tree` vs `agent-lanes`). Merge them into `tc-mission-control view="tree|lanes"`.
- **Duplicates of components:** **app-directory** duplicates `integration-picker` (search, Connected/Available, `onToggle`, `tc-connected-change`). **run-inspector** duplicates `trace-waterfall` and takes the same `TraceSpan` tree (`run-inspector.ts:8`). **access-review** duplicates `access-grants` (a review/revoke access list).
- **ai-workspace** hand-rolls the chat-history sidebar (`ai-workspace.ts:529-536`) and the message rendering (`:603-638`) next to ai-side-pane, which composes `chat-history`, `ai-answer` and `message-actions` properly. Rebuild it on those, sharing the conversation core with ai-side-pane.
- **Should be components, not blocks:** task-board (as a generic `tc-kanban`) and audit-trail (a monolithic governance list).
- **Assistant cluster is not a duplicate set.** ai-side-pane, session-panel and live-session do different jobs and all compose. Only ai-workspace is the problem.

### Inventory

| Component | KB | Composes (beyond button/segmented/collapse) | Used by | Verdict | Why (one line) |
|---|---|---|---|---|---|
| access-review | 18 | – | – | Duplicate (fold into `access-grants`) | Hand-rolled keep/remove access list with a reason and submit. `access-grants` already reviews and revokes access |
| agent-gallery | 34 | – | – | For show | Carousel of gradient panels with fake product screens (seeded KPIs, hardcoded "Lena Hart", `agent-gallery.ts:609-631`) |
| ai-side-pane | 54 | ai-answer, claim-answer, chat-composer, chat-history, message-actions, prompt-starters, reflection-gate | – | Keep | The model block: real composition, docked assistant |
| ai-workspace | 61 | chat-composer | – | Rebuild on components | Own history sidebar and message bubbles. Should use chat-history, ai-answer and message-actions, sharing the core with ai-side-pane. Ships sample conversations and `userName="Lena"` (`:60,:144`) |
| app-directory | 63 | – | – | Duplicate of `integration-picker` | Same job: browse, search, connect integrations, `onToggle`, `tc-connected-change`. Ships `defaultDirectoryApps` |
| audit-trail | 25 | (collapse) | – | Should be a component | Distinct and useful (who did what, filters, safe CSV), but a monolithic list. Move to a governance group |
| case-review | 16 | fact-sheet, entity-timeline, agent-face | – | Keep | Real block: evidence, timeline, labelled AI suggestion, decision with reason |
| client-context | 77 | – | – | For show | Agency CRM page with sample clients, own sparkline (`:1062`) and own timeline (`:860`). Not an AI concern |
| evidence-gallery | 10 | image-grid, data-table | – | Keep | Thin, real composition |
| file-details | 10 | file-summary, team-flag-picker, version-history, share-panel | – | Keep | Real composition. Not a file-summary duplicate: it hosts it |
| header-nav | 23 | notifications, app-picker, profile-menu | CSS hooks in app-picker/notifications | Keep | Real composition. Complements header-brand and side-nav |
| invoice-credit | 31 | – | – | For show | Billing "stacked paper" invoice/credit note with an own table and `defaultInvoiceLines`. Off-domain |
| kpi-board | 43 | – | – | Duplicate → rebuild on `kpi-chart`, or drop | Hand-drawn trend and overview SVG charts (`:402,:452,:521`) that duplicate `tc-kpi-chart` |
| live-session | 15 | collaboration-stream, meter-row | – | Keep (fix plan) | Real block, but the plan is hand-rolled. Only a type import of agent-plan (`live-session.ts:4`) |
| logo-marquee | 22 | – | – | For show | "Trusted by" landing strip |
| metrics-dashboard | 46 | – | – | For show (remove) | No data prop. PRNG sample data and hardcoded products and channels (`:61-95`). Own chart (`:468`) |
| mission-control | 4 | agent-tree, decision-inbox (via internal/mission) | – | Keep (merge target) | Survivor of the mission merge |
| mission-timeline | 4 | agent-lanes, decision-inbox | – | Duplicate of mission-control | Same base class, filter and inbox. Only the middle view differs |
| oversight-home | 16 | kpi-chart, data-table | – | Keep | The dashboard block that composes. Survivor of the KPI cluster |
| pricing-plans | 28 | – | – | For show | Marketing pricing section |
| publish-readiness | 21 | dialog, progress-tracker | – | Keep | Real composition. Release gate with sign-offs |
| red-team-finding | 23 | agent-ledger | – | Keep | AI-safety specific. Composes agent-ledger. The findings listbox is its own |
| run-inspector | 21 | tool-call-card | – | Duplicate of `trace-waterfall` | Same `TraceSpan` input, same job (where a run's time and cost went). Card layout instead of bars |
| session-panel | 11 | icon-rail, panel-card, environment-list, meter-row, subagent-list, change-list | – | Keep | Best-composed block alongside ai-side-pane |
| task-board | 44 | – | – | Should be a component | Generic kanban (drag, quick add, detail). Not a block. Rename `tc-kanban` or drop |
| testimonial-wall | 25 | – | – | For show | Landing-page scrolling quotes |
| uncertainty-mix | 14 | breakdown-chart | – | Keep (minor fix) | AI-specific. Its hand-drawn share bar (`:153`) should be `tc-segmented-bar` |

### Duplicates & merges

#### 1. Dashboards: kpi-board / metrics-dashboard / oversight-home (+ mission-control)
- **oversight-home** (`oversight-home.ts`) composes `tc-kpi-chart` per metric, "this week vs last", and `tc-data-table`. It takes real data (`roles`) and is AI-oversight specific. **Survives.**
- **kpi-board** draws its own trend cards and overview chart as raw SVG paths (`kpi-board.ts:402`, `:452`, `:521`). That is exactly what `tc-kpi-chart` does: a metric card with a multi-line chart, a hover tooltip and a "this vs previous" legend. It does take `data`/`ranges`, so it is not pure demo-ware. Verdict: drop it, or rebuild it as `kpi-chart` × N + one large `kpi-chart`/`line-chart` under a shared range control. If kept, `kpi-chart` needs a `compact` size, which is the only thing kpi-board's small cards add.
- **metrics-dashboard** has no data prop at all. Its data is `sampleDays()` from a seeded PRNG (`metrics-dashboard.ts:80-95`) plus hardcoded `PRODUCTS` / `CHANNELS` (`:61-74`), so it cannot show a real store's numbers. It also has its own chart (`:468`). Remove it.
- **mission-control** is not in this cluster. It is an agent-ops home, not a KPI board.

#### 2. Mission: mission-control / mission-timeline
- Both extend `TcMissionBase` + `missionCss` from `src/elements/internal/mission.ts` (13 KB, which holds the filter, the "Since you looked" chart and the decision inbox). They have the same events, the same filter (All/Running/Waiting/Failed) and the same `events` / `decisions` props. mission-control renders `tc-agent-tree` (needs `root`) and mission-timeline renders `tc-agent-lanes` (needs `agents` + `tasks`).
- **Survivor: `tc-mission-control`** with `view="tree" | "lanes"`, accepting `root` or `agents`+`tasks`. This costs about 4 KB of code and one tag fewer.
- Side note: the "Since you looked" bar chart in `internal/mission.ts:161` re-draws `agent-recap`'s chart from `recapBins`. That is acceptable as a shared internal. Do not merge it with agent-recap.

#### 3. Assistant: ai-side-pane / ai-workspace / session-panel / live-session
- **Not a duplicate set as a whole.** session-panel is a session's side panel (tools, environment, context, subagents, changes). live-session is a multi-agent conversation plus plan. ai-side-pane is an assistant docked to a page.
- **ai-workspace vs ai-side-pane** is the real overlap: both are a single-user assistant conversation with history. ai-side-pane composes `chat-history`, `ai-answer`, `message-actions` and `prompt-starters`. ai-workspace re-implements the history sidebar with search and pins (`ai-workspace.ts:529-536`) and the user/AI message bubbles (`:603-638`), and ships sample conversations and projects (`:60`, `:100`) plus `userName="Lena"` (`:144`). **Verdict:** rebuild ai-workspace as a full-page layout over the same parts. The better fix is to extract a shared conversation internal used by both, not a tag merge, because "docked pane" and "whole app" are different layouts.
- **live-session**: keep, but its plan column is hand-rolled while `tc-agent-plan` exists. It only imports `AgentPlanStepStatus` as a type (`live-session.ts:4`). Compose `tc-agent-plan` in its running state, or `agent-sequence`.

#### 4. Record/timeline: audit-trail vs mission-timeline
- **Not duplicates.** mission-timeline is live agent lanes. audit-trail is a historical, filterable, exportable record of human and system actions. Nearest component twins are `run-log` (agent runs), `request-log` (model calls) and `agent-ledger` (an agent's changes, with undo). None of them is a generic "who did what" record. **Keep audit-trail as a component.**

#### 5. Human-decision screens: case-review / access-review / red-team-finding / publish-readiness
- These are different domains (case adjudication, access certification, red-team response, release gate) and should not be merged with each other.
- Shared pattern: case-review and access-review both implement "a decision needs a written reason that goes in the record". Extract that as a shared internal; don't merge.
- **access-review is the outlier.** It composes nothing and does the job of **`access-grants`**: a list of who/what can reach what, flagged ones first, review and revoke. access-grants' events are `tc-revoke`, `tc-renew`, `tc-drift-review` and `tc-filter-change`. access-review's are `tc-decisions-change`, `tc-review-submit` and `tc-filter-change`. **Survivor: `access-grants`**, with a certification mode (`mode="certify"`: a Keep/Remove decision per row, a required reason for keeping flagged rows, "Keep all authorized", and submit gated on every row decided). That mode also covers human principals, not just agents.
- publish-readiness: keep. Consider rendering automated checks with `tc-check-status` instead of read-only progress-tracker rows.
- red-team-finding: keep. Its findings listbox overlaps loosely with `agent-findings` (a severity feed), but the detail view (invariants, scenario, evidence, agent-ledger response) is the value.

#### 6. Blocks that duplicate a component
- **run-inspector vs trace-waterfall**: run-inspector's input *is* a Trace Waterfall span tree (`import type { TraceSpan } from "./trace-waterfall"`, `run-inspector.ts:8`, and its doc says "The data is a Trace Waterfall span tree"). It shows the same run as agent cards with per-call mini-bars and opens a `tool-call-card` under the picked call. **Survivor: `trace-waterfall`.** Add `view="cards"` (agents as cards, calls as rows with bars on the agent's own span), a run summary strip (status, duration, cost, tokens, calls, errors), and `tool-call-card` as the opened-span detail. Or keep run-inspector only as a thin composition of `trace-waterfall` + `run-receipt`/summary + `tool-call-card`, with no own call-row renderer.
- **file-details vs file-summary**: not a duplicate. file-details hosts `tc-file-summary` along with flag, version and share components. Keep.
- **header-nav vs side-nav / header-brand**: not a duplicate. header-brand is the left of the header, side-nav is the left rail, and header-nav is the right cluster composing notifications, app-picker and profile-menu. Keep.
- **app-directory vs integration-picker**: both are integration browsers. integration-picker has `integrations`, `query`, `connected`, `onToggle`, `tc-connected-change` and grouping into Connected/Available. app-directory has `apps`, `categories`, `query`, `connected`, `onToggle` (promise-aware), `tc-connected-change` and a filter menu. **Survivor: `integration-picker`**, with `layout="directory"` (category rail + card grid) and its promise-aware `onToggle` error/retry. Then delete app-directory and its `defaultDirectoryApps` sample data.

### Fold-ins

| Block | Host | Proposed prop/variant |
|---|---|---|
| mission-timeline | mission-control | `view="tree" \| "lanes"` |
| run-inspector | trace-waterfall | `view="cards"` + summary strip + `tool-call-card` detail |
| app-directory | integration-picker | `layout="directory"` (categories rail, card grid, connected filter) |
| access-review | access-grants | `mode="certify"` (per-row keep/remove, required reason, submit) |
| kpi-board | kpi-chart (+ oversight-home pattern) | `kpi-chart size="compact"`. The board becomes N `kpi-chart` under one range control, or is dropped |
| uncertainty-mix's share bar | segmented-bar | Compose `tc-segmented-bar` instead of `ui-umix__bar` (`uncertainty-mix.ts:153`) |
| live-session's plan | agent-plan | Compose `tc-agent-plan` (running state) instead of the inline step list |
| ai-workspace sidebar/messages | chat-history, ai-answer, message-actions | Shared conversation internal with ai-side-pane |

### For show

Remove from the library, or move to a separate "marketing/templates" pack outside the AI component set:

- **logo-marquee**: "Trusted by" strip for a landing page.
- **testimonial-wall**: landing-page quote wall. If both marquees stay, they each carry their own rAF velocity/inertia loop (`logo-marquee.ts:13-15`, `testimonial-wall.ts:153,211`). Extract `internal/marquee`.
- **pricing-plans**: marketing pricing section.
- **agent-gallery**: a decorative carousel whose "product screen" is fabricated. KPIs are derived from a hash of the id, and the avatar and "+ New agent" are hardcoded (`agent-gallery.ts:609-631`).
- **metrics-dashboard**: e-commerce sample dashboard with no data input (`metrics-dashboard.ts:61-95`).
- **client-context**: agency client CRM page with sample clients by default (`client-context.ts:251`). It has its own sparkline and timeline, and nothing about it is AI-specific.
- **invoice-credit**: billing invoice/credit-note sheets with sample lines by default (`invoice-credit.ts:64`). Off-domain. `line-items` already covers the AI angle (model-read invoice rows).

Also noted: ai-workspace and app-directory default to sample data (`defaultAiWorkspaceConversations`, `defaultDirectoryApps`). Even where kept, defaults should be empty, not demo content.

### Moves

- **task-board** → Components / "Workspace & sessions" (or a new "Productivity" group) as `tc-kanban`. If AI-relevance is the bar, drop it: `delegate-board` already covers assigning work to agents.
- **audit-trail** → Components / "Trust & calibration" (or a governance group next to `access-grants`, `legal-hold-manager`, `data-handling-policy`).
- **access-review** → folds into `access-grants` (Agents). If not folded, move it next to access-grants.
- Everything else that stays (ai-side-pane, ai-workspace (rebuilt), session-panel, live-session, file-details, evidence-gallery, case-review, header-nav, oversight-home, mission-control, publish-readiness, red-team-finding, uncertainty-mix) remains in Blocks.
- Fix the Blocks catalog blurb (`app/src/catalog.ts:55`). It advertises "a KPI board, a pricing table, an AI workspace or a task board" and "sample data", which are the weakest members.
