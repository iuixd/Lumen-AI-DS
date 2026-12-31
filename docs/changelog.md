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

- Fixed five component gaps that a design trial found.
  - Source: direct user request on 2026-12-31, after three versions of a support dashboard were built from the released packages. Not a Figma-sourced change.
  - Previous: `DashboardPage` kept its metrics side by side on a phone, too narrow for their numbers, and `Grid` could not change its columns. The `AppShell` assistant panel was outside every landmark. `AlertTitle` was always a level 5 heading and `CardTitle` could not be one. `text.danger` had 4.35:1 contrast on `background.subtle` in the light theme. `LmAiIcon` shows a shield.
  - Current: `Grid` takes columns for each screen width, and `DashboardPage` uses it. The assistant is in a landmark named "Assistant". Both titles take `headingLevel`; the defaults did not change. `light.text.danger` is `red.600` (was `red.500`), an intentional difference from Figma like the corrections of 2026-12-24; `status.error` for icons and borders did not change. `LmAiIcon` is deprecated and still works.
  - Still open: the handle that resizes the assistant is outside every landmark, because the library needs it directly between the panels. It has a name and works with a keyboard.
  - Affects: `packages/tokens/src/semantic/color.json`, `packages/ui/src/{layout/{AppShell,Grid}.tsx,components/internal/{alert,card}.tsx,lib/headingTag.ts,icons/generated/LmAiIcon.tsx}`, `packages/ui/scripts/icons-import.mjs`, `packages/patterns/{package.json,src/DashboardPage.tsx}`, their tests and stories, and `docs/{component-specifications,changelog}.md`.
  - Migration: products that wrapped the `assistant` panel in their own `aside` should remove it. Replace `LmAiIcon`.
  - Changeset: `@lumen/ui` and `@lumen/patterns` minor, `@lumen/tokens` patch.

- Made the lookup command find hooks, types, and icons (P2.08).
  - Source: direct user request on 2026-12-31, after the same trial. Not a Figma-sourced change.
  - Previous: an agent had to open the source to learn what a `NavSection` holds, that `useToast` exists, or what an icon is called.
  - Current: the registries list the public exports that are not components (`helpers`) and the Lumen types that props name (`types`). `lookup.mjs` prints them with the component and finds them by name. It also finds icons by name or by a part of the name, and says when an icon is deprecated.
  - Affects: `packages/ui/{bin/lookup.mjs,README.md}`, `scripts/{lookup.mjs,build-component-registry.mjs,registry/*.mjs}`, both registry schemas (component 1.5.0, pattern 1.1.0), the generated registries and `llms.txt`, `scripts/{conformance/lookup.test.mjs,consumer-contract/contract-check.mjs}`, `packages/storybook/src/UseFewerAiTokens.mdx`, `registry/README.md`, `CLAUDE.md`, `AGENTS.md`, and `docs/{ai-ready,claude-code-integration,usage-guidelines,changelog}.md`. The new fields are not evidence, so the conformance dashboard did not change.
  - Migration: none.
  - Changeset: `@lumen/ui` minor, `@lumen/patterns` patch.

- Stopped Storybook from going back to the page before when its settings arrive late.
  - Source: direct user request on 2026-12-31, after CI run 596 failed. Not a Figma-sourced change.
  - Previous: when the preview announced its toolbar settings just after a link in a page opened another page, Storybook wrote the old page to the address and showed it again. It was rare, and very likely why `pnpm test:sidebar` failed now and then in CI. That exact failure was not caught in the act.
  - Current: a guard keeps the page that was opened, and the settings. A new sidebar test forces the timing; it fails without the guard.
  - Affects: `packages/storybook/.storybook/{keep-page.ts,manager.ts}`, `packages/storybook/scripts/sidebar.mjs`, and `docs/{storybook-guidelines,changelog}.md`.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Added a lookup command for products, and a page about using fewer AI tokens (P2.08).
  - Source: direct user request on 2026-12-31. Not a Figma-sourced change.
  - Previous: `pnpm lookup` worked only in this repository. Products were told to look in the component registry and the token map, about 229,000 and 95,000 tokens.
  - Current: `node node_modules/@lumen/ui/bin/lookup.mjs <name>` prints one component, page pattern, or token from the installed packages. `llms.txt` and the Claude Code snippet point to it. `pnpm lookup` uses the same code. For three example screens with six names each, the answers are 1,500 to 1,800 tokens, against 10,800 to 12,400 for the same entries in the files. These are estimates of text size; no session with an agent was measured. The Storybook page `Use fewer AI tokens` has the command and other habits that save tokens.
  - Affects: `packages/ui/{bin/lookup.mjs,package.json,README.md,llms.txt}`, `scripts/{lookup.mjs,registry/llms.mjs}`, `scripts/conformance/lookup.test.mjs`, `scripts/consumer-contract/contract-check.mjs`, `packages/storybook/{src/UseFewerAiTokens.mdx,public/llms.txt,.storybook/preview.tsx}`, and `docs/{ai-ready,claude-code-integration,usage-guidelines,remediation-tracker,changelog}.md`. No component or token changed.
  - Migration: none. Products can copy the new snippet from `docs/claude-code-integration.md`.
  - Changeset: `@lumen/ui` minor.

- Added written guidance for ten components that are easy to confuse.
  - Source: direct user request on 2026-12-31. No Figma source; written from the code and `docs/component-specifications.md`.
  - Previous: only `Button` had guidance. The registry and `pnpm lookup` had placeholder text for the other 79.
  - Current: `Modal`, `Dialog`, `Sheet`, `Drawer`, `Popover`, `Tooltip`, `DropdownMenu`, `Select`, `Alert`, and `Toast` have a description, when to use them, when not to, and which component to use instead. It describes what the components do today: `Modal` has no place for a form, `Drawer` opens only from the bottom, and `Toast` has no action button. The other 69 are open.
  - Affects: `registry/components/catalog.json`, the generated `packages/ui/component-registry.json`, and `docs/changelog.md`. No component or token changed.
  - Migration: none.
  - Changeset: `@lumen/ui` patch, because the registry ships in the package.

- Added the size of each document to the KPI "Tokens an AI assistant reads for component work" (P2.08).
  - Source: direct user request on 2026-12-31. Not a Figma-sourced change.
  - Previous: a weekly record had only the total, so nobody could see which document to shorten.
  - Current: new records list each document with its tokens. The KPI's details on the `Maturity and conformance` page show them largest first, with their share and the change since the previous record, and name documents that are new or no longer counted. `pnpm kpi` prints them too. The first record has no breakdown, and the page says so; records are never changed. The calculation is the same, so totals stay comparable.
  - Affects: `scripts/kpi.mjs`, `kpi/{definitions.json,README.md}`, both KPI schemas (definitions 1.2.0 with `breakdown`, records 1.1.0 with `parts`), `packages/storybook/src/{kpi-dashboard.ts,kpi-dashboard.test.mjs,ConformanceDashboard.stories.tsx}`, `packages/storybook/src/conformance/KpiSection.tsx`, `scripts/conformance/kpi.test.mjs`, and `docs/changelog.md`. No component or token changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Shortened `docs/design-tokens.md`, corrected it, and archived released changelog entries (P2.08).
  - Source: direct user request on 2026-12-31. No Figma source.
  - Previous: an agent read about 9,600 tokens in that document before component work. Much of it was Figma history or lists of tokens that Lumen does not have. Its examples used a `--lumen-` prefix that does not exist, and it gave `Radius/Xl` as 12px; the correct value is 10px.
  - Current: the document has the rules for using tokens, with names that exist, and points to `pnpm lookup` for values. The Figma history and the rules for Figma Variables are in `docs/design-tokens-figma.md`, which only Figma and token work needs.
  - Affects: `docs/{design-tokens,design-tokens-figma,project-governance,remediation-tracker,changelog,changelog-archive}.md`, `CLAUDE.md`, and `.claude/skills/lumen-figma-sync/SKILL.md`. No token, component, or value changed.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Made the sidebar check wait for what it reads, so it no longer fails at random on a slow computer.
  - Source: direct user request on 2026-12-30, after two failures on GitHub that did not come from the change under test.
  - Previous: four steps depended on timing. The tag filter step read the list while Storybook still showed every story. The step that changes the page looked for the preview before it was there. The search step could match a hidden row. The home address step did not wait for the preview, which chooses the page.
  - Current: each step waits for the right moment and checks the same things as before. When a page does not change, the message now says whether Storybook or the sidebar did not follow. The failure on `main`, where the sidebar stayed on the old page, could not be repeated, so its cause is not proven.
  - Affects: `packages/storybook/scripts/sidebar.mjs` and `docs/changelog.md`. The sidebar itself did not change.
  - Migration: none.
  - Changeset: none, because no published package changed.

- Added weekly KPIs to the `Maturity and conformance` page (P2.08c).
  - Source: direct user request on 2026-12-30. Not a Figma-sourced change.
  - Previous: the KPIs were only in `kpi/` and the output of `pnpm kpi`. A definition named its source in a sentence, so nothing could link to it.
  - Current: the page lists each KPI with its latest value, change, and target. The details add the calculation, limits, first and previous values, owner, trend, and a link to the evidence at the commit that was measured. Everything can be downloaded as CSV or JSON. Missing data is never zero, a gap in the trend stays open, and values with different definition versions are not compared. The page says when the last record is more than 7 days old. With one record, there is no change or trend yet. In high contrast mode, the check marks and the focus outline of the evidence table are now fully visible too.
  - Affects: `packages/storybook/src/{kpi-dashboard.ts,kpi-dashboard.test.mjs}` and `packages/storybook/src/conformance/{KpiSection,table-parts}.tsx` and `kpi-data.ts` (new), `packages/storybook/src/ConformanceDashboard.tsx` and its stories, `packages/storybook/src/conformance/EvidenceTable.tsx` (its row parts moved), `packages/storybook/src/conformance/status.tsx`, `packages/storybook/a11y-baseline.json`, `kpi/{definitions.json,README.md}` and the definitions schema (1.1.0: `evidence` is new, and a target for a KPI with a total is a percentage), `scripts/kpi.mjs`, and `docs/{storybook-guidelines,remediation-tracker,changelog}.md`. No component or token changed. Component registry evidence did not change.
  - Migration: none.
  - Changeset: none, because no published package changed.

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
