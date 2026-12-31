# Lumen Design Tokens Changelog

All notable changes to the **Lumen Design Tokens** are recorded in this file.

This changelog follows the principles of [Keep a Changelog](https://keepachangelog.com/) and uses semantic versioning.

## Source

- **Figma file:** Lumen AI Design System
- **Dev Mode node:** `426:4395`
- **Reference:** https://www.figma.com/design/GJBYRm6ySR7XIECFcHMgy2/Lumen-AI-Design-System?node-id=426-4395&m=dev
- **Related documents:**
  - `docs/figma-source.md`
  - `docs/design-tokens.md`
  - `docs/component-architecture.md`

## Purpose

This file is the primary scope-control document for Claude Code.

Claude Code must:

1. Read the latest unreleased section first.
2. Apply only the changes explicitly listed there.
3. Update only affected tokens, components, Storybook stories, tests, documentation, and generated files.
4. Preserve all unrelated design-system files.
5. Never regenerate the entire Lumen AI Design System for an incremental update.
6. Report unresolved Figma-to-code differences instead of inventing values.

---

## Changelog conventions

Use the following headings for every release:

```markdown
## [Unreleased]

### Added

### Changed

### Deprecated

### Removed

### Fixed

### Migration

### Validation
```

### Versioning rules

- **Patch**: token correction, documentation fix, alias correction, or non-breaking accessibility fix
- **Minor**: new token, new semantic role, new mode, or additive component token
- **Major**: removed token, renamed public token, changed semantic meaning, or incompatible theme behavior

### Change-entry format

Each change should identify:

- affected token group
- Figma source or node
- old value or behavior
- new value or behavior
- affected code files
- affected components
- migration requirement
- validation status

Example:

```markdown
- Updated `Color/Action/Primary/Hover`
  - Figma source: Button color variables
  - Previous: alias to `Color/Blue/600`
  - Current: alias to `Color/Blue/700`
  - Affects: Button, Icon Button
  - Migration: none
  - Validation: Storybook visual test passed
```

---

## [Unreleased]

### Added

- Moved the status table and the resolved findings out of the Figma source document (P2.08).
  - Source: direct user request on 2027-01-01. Not a Figma-sourced change.
  - Previous: `docs/figma-source.md` was about 10,600 tokens (at 4 characters per token). More than half was a status table that repeated the sync records and a list of limitations that were mostly resolved.
  - Current: `docs/figma-source.md` is about 5,000 tokens. §15 points to `docs/figma-sync-manifest.md`, and §18 lists only what is still open. The table and the findings moved there with the same words. The reading list for token work is about 37,000 tokens, below the goal of 40,000.
  - Corrected: §2.3 had the node IDs of the Radius and Typography frames swapped, and §2.5 had old radius values (`xl` 12px, now 10px; `pill` 9999px, now 999px; `xxl` and `xxxl` were missing). The tokens were already right.
  - Affects: `docs/{figma-source,figma-sync-manifest,remediation-tracker,changelog}.md`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Split the Figma sync document into its procedure and its records (P2.08).
  - Source: direct user request on 2027-01-01. Not a Figma-sourced change.
  - Previous: `docs/figma-sync.md` was about 91,000 tokens (at 4 characters per token). One table in §18 had 37 records, and about 70,500 of those tokens were spaces and dashes that align tables. Token work and design reviews read all of it.
  - Current: `docs/figma-sync.md` has the procedure and the open differences, about 7,200 tokens. `docs/figma-sync-manifest.md` (new) has one section for each foundation and component, with the same words, and a task reads only the sections it needs (about 270 tokens for a typical one). The reading list for design reviews is about 35,000 tokens, below the goal of 40,000. The list for token work is about 42,500, still above it. These are estimates: a model counts a long run of spaces as fewer tokens, so the real saving is smaller.
  - Affects: `docs/{figma-sync,figma-sync-manifest,figma-source,design-tokens-figma,component-architecture-figma,component-specifications,development-guidelines,project-governance,remediation-tracker,changelog}.md`, `CLAUDE.md`, and `.claude/skills/lumen-figma-sync/SKILL.md`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Made the sidebar check independent of the speed of the computer.
  - Source: direct user request on 2026-12-31, after the check failed once on `main` on a change that did not touch the sidebar.
  - Previous: the check looked for animations once in each frame. A closing group animates for 150 ms, so on a slow computer it could end between two frames, and the check reported that it was missing. Two steps also waited a fixed time.
  - Current: the check records each animation when it is created, steps through the opening bounce instead of watching it, and waits for a result instead of a fixed time. It checks the same things as before, and also passes with the processor slowed down 4 times.
  - Affects: `packages/storybook/scripts/sidebar.mjs` and `docs/changelog.md`. The sidebar, components, and tokens did not change.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Moved the Figma mapping, the Figma accessibility checks, and the weekly NVDA check out of the reading list for component work (P2.08).
  - Source: direct user request on 2026-12-31. Not a Figma-sourced change.
  - Previous: every component change also read `docs/component-architecture.md` §13 and `docs/accessibility.md` §4, §24, §26, and "Weekly NVDA check", which are needed only for work in Figma or on that check.
  - Current: the text moved word for word to `docs/component-architecture-figma.md` (new), `docs/accessibility-figma.md` (new), and `docs/accessibility-testing.md`. The old section numbers stay and point there. The reading lists for token work and design reviews, and the Figma sync skill, include the new files. The reading list for component work is about 2,700 tokens shorter. The two finished recommendations are gone from `kpi/reading-savings.json`.
  - Affects: `docs/{component-architecture,component-architecture-figma,accessibility,accessibility-figma,accessibility-testing,project-governance,design-review,roadmap,remediation-tracker,changelog}.md`, `CLAUDE.md`, `.claude/skills/lumen-figma-sync/SKILL.md`, `kpi/reading-savings.json`, and a comment in `.github/workflows/nvda.yml`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Made the keyboard check wait for pictures, so it no longer fails at random on a busy computer.
  - Source: direct user request on 2026-12-31, after `pnpm verify` failed once on a change that did not touch Avatar.
  - Previous: Avatar shows its initials until its picture has loaded. The check could read the page before that, and then reported that the picture was missing.
  - Current: for a story that should expose pictures, the check waits up to 10 seconds until the browser exposes them. It checks the same things as before, and a picture that never loads still fails. With a picture that came 1.5 seconds late, the check failed before this change and passes now.
  - Affects: `packages/storybook/scripts/{a11y-behavior.mjs,behavior/page.mjs}`, `packages/storybook/src/behavior-rules.test.mjs`, and `docs/changelog.md`. Avatar did not change.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Archived the released changelog entries, and corrected the figures on the `Use fewer AI tokens` page (P2.08).
  - Source: direct user request on 2026-12-31. Not a Figma-sourced change.
  - Previous: nine released entries were still in the reading list for component work. The page said that looking up a settings form takes 12,400 tokens from the files and 1,800 with the command. The six names behind each example were not recorded, so nobody could repeat the numbers, and the conformance page showed others.
  - Current: `pnpm changelog:archive` moved the nine entries to `docs/changelog-archive.md`, word for word. The names of the three examples are in `kpi/reading-savings.json`, and both pages calculate the numbers when Storybook is built.
  - Affects: `docs/{changelog,changelog-archive}.md`, `kpi/{README.md,reading-savings.json}` and its schema, `scripts/agent-reading.mjs` and its test, `packages/storybook/src/{TokenExamples.tsx,UseFewerAiTokens.mdx,ConformanceDashboard.stories.tsx,kpi-dashboard.ts,kpi-dashboard.test.mjs}`, and `packages/storybook/src/conformance/KpiDetail.tsx`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Redesigned the details of the weekly KPIs on the `Maturity and conformance` page (P2.08).
  - Source: direct user request on 2026-12-31, with a mockup in both themes. Not a Figma-sourced change.
  - Previous: the details were a list of facts with small tables. The KPI "Tokens an AI assistant reads for component work" showed only the last weekly record, and nothing said what to do about it.
  - Current: every KPI has two columns: the distance from its goal, the change over time, and "How this is measured", which is closed at first and keeps every earlier detail. Details open with the spring of Lumen's Accordion and close without a bounce; reduced motion turns this off. The AI reading KPI also shows its value when Storybook was built, with date and commit, where the tokens go, what could be skipped, and the lookup command for products. Records and downloads do not change. The recommendations are data, and each is hidden when it no longer applies. Section 21 of `docs/accessibility.md` is not recommended for skipping, because component work needs it.
  - Known gaps: Lumen has no color roles for charts or for accent text that is not a link. The bars use `icon.secondary`, the stripes `brand.default` and `brand.subtle`, and the accent numbers `text.link`.
  - Affects: `kpi/{README.md,reading-savings.json}` and its schema (new), `scripts/{agent-reading,kpi}.mjs`, `scripts/conformance/agent-reading.test.mjs`, `packages/storybook/.storybook/{agent-reading,main}.ts`, `packages/storybook/src/{kpi-dashboard.ts,kpi-dashboard.test.mjs,ConformanceDashboard.stories.tsx}`, `packages/storybook/src/conformance/`, `packages/storybook/src/foundations/FoundationPage.tsx`, `packages/storybook/a11y-baseline.json`, `.github/workflows/{ci,deploy-storybook}.yml` (full Git history, to know what is released), and `docs/{storybook-guidelines,changelog}.md`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Updated `glob`, a development package with a known security problem.
  - Source: direct user request on 2026-12-31, after GitHub reported one moderate security alert (GHSA-ph72-6qx5-m2gq). Not a Figma-sourced change.
  - Previous: the Storybook plugin that reads component props used `glob` 14.0.9. The packages that products install were not affected, and the plugin does not use the option that has the problem.
  - Current: `pnpm-workspace.yaml` asks for `glob` 15.0.5 or later, and the lockfile has 15.0.20. It finds the same component files as before.
  - Affects: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, and `docs/changelog.md`.
  - Migration: none.
  - Changeset: none; no published package changes.

---

## Pending Figma synchronization

The following items must be populated from the published Figma Variables export or verified node-specific Dev Mode data.

### Colors

- [ ] Confirm all primitive palette names.
- [ ] Confirm all color values.
- [ ] Confirm semantic aliases.
- [ ] Confirm Light mode mappings.
- [ ] Confirm Dark mode mappings.
- [ ] Confirm interactive state colors.
- [ ] Confirm focus-ring color.
- [ ] Confirm disabled-state mappings.
- [ ] Confirm status colors.
- [ ] Confirm data-visualization palettes.

### Typography

- [ ] Confirm primary font family.
- [ ] Confirm monospaced font family.
- [ ] Confirm font weights.
- [ ] Confirm letter spacing.
- [ ] Confirm text case.
- [ ] Confirm text decoration.
- [ ] Confirm Figma text-style names.

### Scale

- [ ] Confirm all scale-token names.
- [ ] Confirm all scale-token values.
- [ ] Confirm intended usage for each scale value.

### Additional enterprise tokens

- [ ] Border widths
- [ ] Elevation
- [ ] Opacity
- [ ] Motion duration
- [ ] Motion easing
- [ ] Z-index
- [ ] Breakpoints
- [ ] Control heights
- [ ] Icon sizes
- [ ] Focus ring width and offset

---

## Claude Code execution template

Copy this section into a Claude Code task after updating the latest `Unreleased` entries.

```markdown
Read:

- `AGENTS.md`
- `docs/figma-source.md`
- `docs/design-tokens.md`
- `docs/component-architecture.md`
- `docs/changelog.md`

Treat the published Lumen Figma library and exported token files as the source of truth.

Apply only the changes listed under `[Unreleased]`.

Update only affected:

- token source files
- generated token outputs
- theme files
- components
- Storybook stories
- tests
- documentation
- package exports

Do not regenerate the design system.
Do not modify unrelated files.
Do not rename or remove public tokens unless the changelog explicitly approves a breaking change.
Do not invent missing Figma values.

Run:

- token validation
- type checking
- unit tests
- accessibility tests
- Storybook build
- visual regression checks where available

Report:

1. files changed
2. token changes applied
3. components affected
4. validation results
5. unresolved Figma-to-code differences
```

---

## Release-entry template

```markdown
## [X.Y.Z] - YYYY-MM-DD

### Added

- Added `Token/Name`
  - Figma source:
  - Value or alias:
  - Affects:
  - Storybook:
  - Tests:

### Changed

- Changed `Token/Name`
  - Previous:
  - Current:
  - Reason:
  - Affects:

### Deprecated

- Deprecated `Token/Name`
  - Replacement:
  - Removal target:

### Removed

- Removed `Token/Name`
  - Replacement:
  - Breaking change:

### Fixed

- Fixed:
  - Root cause:
  - Validation:

### Migration

- Required migration steps:

### Validation

- Figma review:
- Token build:
- Type check:
- Unit tests:
- Accessibility:
- Storybook:
- Visual regression:
```
