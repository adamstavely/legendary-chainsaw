# Trenchcoat – spot illustrations

260 small illustrations for page headers, cards, empty states and docs, in Trenchcoat's soft style: a tile,
one pastel blue mark with a darker edge and ink, and a soft glow beneath. Each is one self-contained SVG on a 200 × 200
viewBox, with nothing to install and no stylesheet to load.

## Using them

- **As an image** – `<img src=".../laws/fitts-law.svg" alt="">`. It follows the system's light or dark setting.
- **Inline** – paste the file's markup into the page. It follows the page's theme: a `.dark` or `.light` class,
  `data-theme` or `data-tc-theme` on an ancestor, or else the page's `color-scheme`. Add `aria-hidden="true"` when
  it's decorative, or keep its `<title>` and give it `role="img"` when it says something.
- **From the package** – `import url from "@adamstavely/trenchcoat/illustrations/spot/laws/fitts-law.svg"`, with your bundler's
  asset handling.
- **In design tools** – every shape also carries its light colours as plain attributes, so Figma, Illustrator and
  anything else that ignores CSS shows the light version.

Each file scopes its styles to its own root class (`tcs-<folder>-<name>`), so any number can share a page. Dark
colours use `light-dark()` (Chrome 123, Firefox 120, Safari 17.5); older browsers show the light version.

Size them with CSS; they read well from 48px to 320px. Keep them square, and keep the words beside them, not in them.
The gallery's Foundations → Spot illustrations page shows them all, with search.

## Index

### Foundations and components – `foundations/` (43)

- Accessibility – `foundations/accessibility.svg`
- Capability Logos – `foundations/capability-logos.svg`
- Color Palettes – `foundations/color-palettes.svg`
- Colors – `foundations/colors.svg`
- Company Logos – `foundations/company-logos.svg`
- Component Button – `foundations/component-button.svg`
- Component Color Picker – `foundations/component-color-picker.svg`
- Component Composition – `foundations/component-composition.svg`
- Component Dependency Graph – `foundations/component-dependency-graph.svg`
- Component Scaffolding Wizard – `foundations/component-scaffolding-wizard.svg`
- Component Testing – `foundations/component-testing.svg`
- Components – `foundations/components.svg`
- Country Flags – `foundations/country-flags.svg`
- Dashboard Design Process – `foundations/dashboard-process.svg`
- Dashboard Design Tradeoffs – `foundations/dashboard-tradeoffs.svg`
- Dashboard Patterns – `foundations/dashboard-patterns.svg`
- Dashboard Types – `foundations/dashboard-types.svg`
- Data Viz – `foundations/data-viz.svg`
- Design Assets – `foundations/design-assets.svg`
- Design Themes – `foundations/design-themes.svg`
- Font Library – `foundations/font-library.svg`
- Font Stack – `foundations/font-stack.svg`
- Fonts – `foundations/fonts.svg`
- Icon Library – `foundations/icon-library.svg`
- Illustrations – `foundations/illustrations.svg`
- Interactives – `foundations/interactives.svg`
- Internal Seals – `foundations/internal-seals.svg`
- Pattern Code Snippet – `foundations/pattern-code-snippet.svg`
- Pattern Navigation – `foundations/pattern-navigation.svg`
- Pattern Notifications – `foundations/pattern-notifications.svg`
- Patterns – `foundations/patterns.svg`
- Shadows – `foundations/shadows.svg`
- Spacing – `foundations/spacing.svg`
- Theme Builder – `foundations/theme-builder.svg`
- Token Migration – `foundations/token-migration.svg`
- Token Playground – `foundations/token-playground.svg`
- Token Relationships – `foundations/token-relationships.svg`
- Token Studio – `foundations/token-studio.svg`
- Token Sync – `foundations/token-sync.svg`
- Tokens – `foundations/tokens.svg`
- TUI Guidance – `foundations/tui-guidance.svg`
- Typography – `foundations/typography.svg`
- USG Seals – `foundations/usg-seals.svg`

### Accessibility and content guidelines – `guidelines/` (13)

- Color Contrast – `guidelines/color-contrast.svg`
- Content Organization Navigation – `guidelines/content-organization-navigation.svg`
- CSS Grid Layout – `guidelines/css-grid-layout.svg`
- Flashing – `guidelines/flashing.svg`
- Focus – `guidelines/focus.svg`
- Iconography – `guidelines/iconography.svg`
- Information Architecture – `guidelines/information-architecture.svg`
- Keyboard Gestures – `guidelines/keyboard-gestures.svg`
- Metadata SEO – `guidelines/metadata-seo.svg`
- Multimedia Animation – `guidelines/multimedia-animation.svg`
- Text Graphics – `guidelines/text-graphics.svg`
- Time – `guidelines/time.svg`
- Typography – `guidelines/typography.svg`

### Interaction patterns – `patterns/` (11)

- Agent Oriented Onboarding – `patterns/agent-oriented-onboarding.svg`
- AI Disengagement Timeout Error – `patterns/ai-disengagement-timeout-error.svg`
- AI Thinking States – `patterns/ai-thinking-states.svg`
- Data Visualization – `patterns/data-visualization.svg`
- Empty Loading States – `patterns/empty-loading-states.svg`
- Error Handling – `patterns/error-handling.svg`
- Multi Agent Orchestration – `patterns/multi-agent-orchestration.svg`
- New Features Experiences – `patterns/new-features-experiences.svg`
- Pattern Navigation Overview – `patterns/pattern-navigation-overview.svg`
- Pattern Notifications Overview – `patterns/pattern-notifications-overview.svg`
- Pattern Overview – `patterns/pattern-overview.svg`

### Design principles – `principles/` (6)

- Consistent and Integrated – `principles/consistent-and-integrated.svg`
- Data Informed – `principles/data-informed.svg`
- Design for All – `principles/design-for-all.svg`
- Design Principles – `principles/design-principles.svg`
- Raise Expectations – `principles/raise-expectations.svg`
- User Centric – `principles/user-centric.svg`

### Laws of UX – `laws/` (30)

- Aesthetic Usability Effect – `laws/aesthetic-usability-effect.svg`
- Choice Overload – `laws/choice-overload.svg`
- Chunking – `laws/chunking.svg`
- Cognitive Bias – `laws/cognitive-bias.svg`
- Cognitive Load – `laws/cognitive-load.svg`
- Doherty Threshold – `laws/doherty-threshold.svg`
- Fitts's Law – `laws/fitts-law.svg`
- Flow – `laws/flow.svg`
- Goal Gradient Effect – `laws/goal-gradient-effect.svg`
- Hick's Law – `laws/hicks-law.svg`
- Jakob's Law – `laws/jakobs-law.svg`
- Law of Common Region – `laws/law-of-common-region.svg`
- Law of Proximity – `laws/law-of-proximity.svg`
- Law of Prägnanz – `laws/law-of-pragnanz.svg`
- Law of Similarity – `laws/law-of-similarity.svg`
- Law of Uniform Connectedness – `laws/law-of-uniform-connectedness.svg`
- Mental Model – `laws/mental-model.svg`
- Miller's Law – `laws/millers-law.svg`
- Occam's Razor – `laws/occams-razor.svg`
- Paradox of the Active User – `laws/paradox-of-the-active-user.svg`
- Pareto Principle – `laws/pareto-principle.svg`
- Parkinson's Law – `laws/parkinsons-law.svg`
- Peak-End Rule – `laws/peak-end-rule.svg`
- Postel's Law – `laws/postels-law.svg`
- Selective Attention – `laws/selective-attention.svg`
- Serial Position Effect – `laws/serial-position-effect.svg`
- Tesler's Law – `laws/teslers-law.svg`
- Von Restorff Effect – `laws/von-restorff-effect.svg`
- Working Memory – `laws/working-memory.svg`
- Zeigarnik Effect – `laws/zeigarnik-effect.svg`

### Research and human-centred design – `research/` (22)

- Conducting Interviews – `research/conducting-interviews.svg`
- For Researchers – `research/for-researchers.svg`
- HCD Accessibility – `research/hcd-accessibility.svg`
- HCD Council – `research/hcd-council.svg`
- HCD Principles – `research/hcd-principles.svg`
- HCD Process – `research/hcd-process.svg`
- HCD Reports – `research/hcd-reports.svg`
- HCD Research – `research/hcd-research.svg`
- Heuristic Evaluation – `research/heuristic-evaluation.svg`
- Improving UX Through Acquisition – `research/improving-ux-through-acquisition.svg`
- Journey Maps – `research/journey-maps.svg`
- NASA TLX – `research/nasa-tlx.svg`
- Recruiting Users – `research/recruiting-users.svg`
- Research Artifacts – `research/research-artifacts.svg`
- Research Insights – `research/research-insights.svg`
- Research Methods – `research/research-methods.svg`
- Research Repo – `research/research-repo.svg`
- Research Reports – `research/research-reports.svg`
- System Usability Scale – `research/system-usability-scale.svg`
- Usability – `research/usability.svg`
- User Persona Generator – `research/user-persona-generator.svg`
- User Studies – `research/user-studies.svg`

### AI and agents – `ai/` (15)

- Agent Roles Mental Models – `ai/agent-roles-mental-models.svg`
- AI Components – `ai/ai-components.svg`
- AI Patterns – `ai/ai-patterns.svg`
- AI Token Builder – `ai/ai-token-builder.svg`
- Artificial Intelligence – `ai/artificial-intelligence.svg`
- Content Microcopy – `ai/content-microcopy.svg`
- Designing for Agentic Experiences – `ai/designing-for-agentic-experiences.svg`
- Designing for Generative AI – `ai/designing-for-generative-ai.svg`
- Designing for MCP UI – `ai/designing-for-mcp-ui.svg`
- Fallback Error States – `ai/fallback-error-states.svg`
- Feedback Observability – `ai/feedback-observability.svg`
- Human Machine Teaming – `ai/human-machine-teaming.svg`
- Identity Persona – `ai/identity-persona.svg`
- Memory Personalization – `ai/memory-personalization.svg`
- Safe Exploration – `ai/safe-exploration.svg`

### Tools and generators – `tools/` (64)

- Alt Text Generator – `tools/alt-text-generator.svg`
- APCA Calculator – `tools/apca-calculator.svg`
- ASCII – `tools/ascii.svg`
- Aura Carousel – `tools/aura-carousel.svg`
- Badge Generator – `tools/badge-generator.svg`
- Border Radius Generator – `tools/border-radius-generator.svg`
- Box Shadow Generator – `tools/box-shadow-generator.svg`
- Brick Mosaic – `tools/brick-mosaic.svg`
- Bricks – `tools/bricks.svg`
- Chart Builder – `tools/chart-builder.svg`
- Color Contrast Checker – `tools/color-contrast-checker.svg`
- Color Converter – `tools/color-converter.svg`
- Color Scale Generator – `tools/color-scale-generator.svg`
- CSS Animation Generator – `tools/css-animation-generator.svg`
- CSS Converter – `tools/css-converter.svg`
- Design Extractor – `tools/design-extractor.svg`
- Dither Lab – `tools/dither-lab.svg`
- Documentation Generator – `tools/documentation-generator.svg`
- Donut Studio – `tools/donut-studio.svg`
- Dot Ring Studio – `tools/dot-ring-studio.svg`
- Draw Tool – `tools/draw-tool.svg`
- Editorial Pattern Studio – `tools/editorial-pattern-studio.svg`
- Energy Studio – `tools/energy-studio.svg`
- Fine Details – `tools/fine-details.svg`
- Font Scale – `tools/font-scale.svg`
- Font Subsetting – `tools/font-subsetting.svg`
- Frozen – `tools/frozen.svg`
- Frozen Matter – `tools/frozen-matter.svg`
- Glass – `tools/glass.svg`
- Gradient Generator – `tools/gradient-generator.svg`
- Grass World – `tools/grass-world.svg`
- Hero – `tools/hero.svg`
- HTML Escaper – `tools/html-escaper.svg`
- HTML Viewer – `tools/html-viewer.svg`
- Icon Composer – `tools/icon-composer.svg`
- Image Compressor – `tools/image-compressor.svg`
- Kinetic Circle – `tools/kinetic-circle.svg`
- Liquid Glass – `tools/liquid-glass.svg`
- Liquid Metal – `tools/liquid-metal.svg`
- Loading Spinner Generator – `tools/loading-spinner-generator.svg`
- Logo Sphere – `tools/logo-sphere.svg`
- Lorem Ipsum Generator – `tools/lorem-ipsum-generator.svg`
- Loupe Tool – `tools/loupe-tool.svg`
- Map Maker – `tools/map-maker.svg`
- Mesh FX – `tools/mesh-fx.svg`
- Mesh Gradient – `tools/mesh-gradient.svg`
- Micrographics – `tools/micrographics.svg`
- Neon Globe – `tools/neon-globe.svg`
- Neon Iceberg – `tools/neon-iceberg.svg`
- Particle Typography – `tools/particle-typography.svg`
- PNG to ICO – `tools/png-to-ico.svg`
- Polar Signals – `tools/polar-signals.svg`
- Prism Flow – `tools/prism-flow.svg`
- Progress Generator – `tools/progress-generator.svg`
- PX Converter – `tools/px-converter.svg`
- SEO Tagging Generator – `tools/seo-tagging-generator.svg`
- Spacing Scale Generator – `tools/spacing-scale-generator.svg`
- Spatial Gallery – `tools/spatial-gallery.svg`
- Studio Room – `tools/studio-room.svg`
- Suminagashi Studio – `tools/suminagashi-studio.svg`
- Table Generator – `tools/table-generator.svg`
- Timeline Generator – `tools/timeline-generator.svg`
- Vesta Split Flap – `tools/vesta-split-flap.svg`
- Work with Masks – `tools/work-with-masks.svg`

### Admin and governance – `admin/` (16)

- Admin – `admin/admin.svg`
- Admin Dashboard – `admin/admin-dashboard.svg`
- Application Management – `admin/application-management.svg`
- Application Registration – `admin/application-registration.svg`
- Audit Logs – `admin/audit-logs.svg`
- Component Status – `admin/component-status.svg`
- Content Management – `admin/content-management.svg`
- Deprecation Manager – `admin/deprecation-manager.svg`
- Feature Flags – `admin/feature-flags.svg`
- Governance – `admin/governance.svg`
- Pattern Status – `admin/pattern-status.svg`
- Performance Analysis – `admin/performance-analysis.svg`
- Photosensitivity Analysis – `admin/photosensitivity-analysis.svg`
- User Management – `admin/user-management.svg`
- Visual Regression – `admin/visual-regression.svg`
- Workspace Management – `admin/workspace-management.svg`

### Site and guides – `site/` (37)

- Accessibility Reports – `site/accessibility-reports.svg`
- Adopt – `site/adopt.svg`
- Atomic Design – `site/atomic-design.svg`
- Best Practices – `site/best-practices.svg`
- Building Trust – `site/building-trust.svg`
- Compass rose – `site/compass-rose.svg`
- Contribute – `site/contribute.svg`
- Design Sync – `site/design-sync.svg`
- Design System API – `site/design-system-api.svg`
- For Designers – `site/for-designers.svg`
- For Developers – `site/for-developers.svg`
- Get in Touch – `site/get-in-touch.svg`
- Getting Started – `site/getting-started.svg`
- Guidelines – `site/guidelines.svg`
- Handoff Tools – `site/handoff-tools.svg`
- Home – `site/home.svg`
- Installation – `site/installation.svg`
- Laws of UX – `site/laws-of-ux.svg`
- Not Found – `site/not-found.svg`
- Purpose and Benefits – `site/purpose-and-benefits.svg`
- Quick Start – `site/quick-start.svg`
- Resources – `site/resources.svg`
- Responsiveness – `site/responsiveness.svg`
- Review – `site/review.svg`
- Review Kanban – `site/review-kanban.svg`
- Roadmap Feedback – `site/roadmap-feedback.svg`
- Role Management – `site/role-management.svg`
- Session Replay – `site/session-replay.svg`
- Stock Photos – `site/stock-photos.svg`
- Style Library – `site/style-library.svg`
- Support – `site/support.svg`
- System Health – `site/system-health.svg`
- Tools – `site/tools.svg`
- Voice and Tone – `site/voice-and-tone.svg`
- Why Design System – `site/why-design-system.svg`
- Wizard – `site/wizard.svg`
- Writing Content – `site/writing-content.svg`

### References – `references/` (3)

- JAWS Commands – `references/jaws-commands.svg`
- Penpot for Beginners – `references/penpot-for-beginners.svg`
- Units of Measure – `references/units-of-measure.svg`
