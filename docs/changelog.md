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

- Showed what is selected, and the edge of filled buttons, in high contrast mode.
  - Source: direct user request on 2026-12-30, after a check of the Storybook examples in high contrast mode. No Figma source.
  - Previous: that mode removes background colors, so an on and an off `Switch` looked the same, and nothing marked the selected item of `Radio`, `RadioGroup`, `SegmentedControl`, `Tabs`, `Toggle`, `ToggleGroup`, `Calendar`, `SideNav`, and `TableRow`, or the first recent workspace of `EnterpriseLoginPage`. The bars of `Progress`, `Slider`, and `FileUploadProgressList` were not visible. Filled `Button` and `SplitButton` styles looked like plain text.
  - Current: knobs and dots use a system color, selected items have a 2px border in the system's highlight color, and filled buttons have a border. Bars use the highlight color. `Calendar` also underlines today, and `SplitButton` shows the line between its halves. Nothing changes outside high contrast mode.
  - Affects: `packages/ui/src/components/internal/{button,calendar,progress,radio-group,slider,switch,table,tabs,toggle}.tsx`, `packages/ui/src/primitives/{Radio,SegmentedControl}.tsx`, `packages/ui/src/layout/SideNav.tsx`, `packages/ui/src/composite/{AIPanel,FileUploadProgressList,SplitButton}.tsx`, `packages/patterns/src/EnterpriseLoginPage.tsx`, `packages/ui/src/high-contrast.test.tsx` (new), and `docs/{accessibility,changelog}.md`. No token changed.
  - Migration: none.
  - Changeset: `.changeset/high-contrast-selection.md` (`@lumen/ui` and `@lumen/patterns` patch).

- Raised the minimum `@lumen/tokens` version of `@lumen/ui` to 1.4.0.
  - Source: direct user request on 2026-12-30, following `docs/versioning-and-releases.md` ("Keep the peer ranges current").
  - Previous: `^1.2.0`. With older tokens the package installed without a warning, but `Accordion` sections opened and closed at once.
  - Current: `^1.4.0`, the release that added the Accordion animation. `@lumen/patterns` does not change, because it uses nothing newer than 1.2.0 itself.
  - Affects: `packages/ui/package.json` and `docs/changelog.md`. No component or token changed.
  - Migration: update `@lumen/tokens` and `@lumen/ui` together.
  - Changeset: `.changeset/tokens-minimum.md` (`@lumen/ui` patch).

- Added KPI definitions, a command that collects them, and the first weekly record (P2.08b).
  - Source: direct user request on 2026-12-30. Not a Figma-sourced change.
  - Previous: the values were spread over the registry, two baselines, and GitHub, with no history.
  - Current: `kpi/definitions.json` defines nine KPIs. `pnpm kpi` prints them, and `pnpm kpi --record` saves one record a week that is never changed. A value that cannot be read is saved as missing, never as zero. Targets and owners are not set, except two targets that Lumen already had.
  - Affects: `kpi/` (new), `scripts/kpi.mjs` and `scripts/conformance/kpi.test.mjs` (new), `scripts/lookup.mjs` (one more export), root `package.json`, `CLAUDE.md`, and `docs/{remediation-tracker,changelog}.md`. Component registry evidence did not change, so the Conformance Dashboard did not either.
  - Migration: none.
  - Changeset: none; no published package changes.

- Showed focus correctly in high contrast mode in `Popover`, `HoverCard`, `InputGroup`, `Item`, and `SplitButton`.
  - Source: direct user request on 2026-12-30.
  - Previous: in high contrast mode these had an outline all the time, as if they had focus.
  - Current: the outline appears only with focus. `HoverCard` never takes focus, so it has none. `SplitButton` also shows which half has focus, and `InputGroup` has one outline around the group, not a second one around its field. Outside high contrast mode nothing changes. A test fails when a component uses `outline-none` without a focus variant.
  - Affects: `packages/ui/src/components/internal/{popover,hover-card,input-group,item}.tsx`, `packages/ui/src/composite/{SplitButton,SplitButton.stories}.tsx`, `packages/ui/src/focus-outline.test.ts`, and `docs/{accessibility,changelog}.md`. No token changed.
  - Migration: none.
  - Changeset: `.changeset/focus-high-contrast.md` (`@lumen/ui` patch).

- Made the focused item visible in high contrast mode in menus, `Select`, and `Command`, kept the `AIButton` menu on the screen, and corrected the Accordion page in Storybook.
  - Source: direct user request on 2026-12-30.
  - Previous: in high contrast mode every item had an outline, so the focused one could not be told apart. The `AIButton` menu ran off the screen when its button was near the left edge of the page. The Accordion page still said that sections open at once.
  - Current: only the focused item has an outline, and in `Command` only the selected result. Outside high contrast mode nothing changes. The `AIButton` menu still opens from the right edge of its button, and moves right when it would not fit. The Accordion page describes its motion.
  - Affects: `packages/ui/src/components/internal/{menubar,dropdown-menu,context-menu,select,command}.tsx`, `packages/ui/src/primitives/AIButton.tsx`, `packages/ui/src/components/accordion/Accordion.stories.tsx`, and `docs/{component-specifications,changelog}.md`. No token changed.
  - Migration: none.
  - Changeset: `.changeset/menu-high-contrast.md` (`@lumen/ui` patch).

- Made the selected item of a radio menu visible, and lined up `DropdownMenu` with its button.
  - Source: direct user request on 2026-12-30, from the menu pictures. No Figma source for these menus.
  - Previous: the dot beside the selected radio item was under 2px wide. `DropdownMenu` was centered on its button, so a menu wider than its button stuck out on both sides.
  - Current: the dot has the size of `Radio`'s dot, `--input-radio-dot-size-md`, in `Menubar`, `DropdownMenu`, and `ContextMenu`. `DropdownMenuContent` has `align="start"` by default.
  - Affects: `packages/ui/src/components/internal/{menu-radio-dot,menubar,dropdown-menu,context-menu}.tsx`, the AI-ready registry, and `docs/{component-specifications,changelog}.md`. No token changed.
  - Migration: to center a `DropdownMenu` as before, set `align="center"` on `DropdownMenuContent`.
  - Changeset: `.changeset/menu-radio-alignment.md` (`@lumen/ui` minor).

- Gave every Storybook example the page background of a product, and fixed how examples show menus and overlays.
  - Source: direct user requests on 2026-12-30, from the light preview of `AuthForm` and four bugs seen while reviewing it. Not a Figma-sourced change.
  - Previous: most examples were on plain white in the light theme and on `#1e2021` in the dark theme. An open menu was cut off, the overlay of a dialog had a margin, and the sidebar highlighted the component that had just closed.
  - Current: every example uses `--color-background-app` in both themes. It fills its card, so an overlay or a full page reaches the edges, and the card grows for an open menu. The sidebar highlights only the open page. Docs pages, Foundations, and the conformance page keep their own background.
  - Affects: `packages/storybook/.storybook/{tailwind.css,preview-head.html,PreviewThemeSync.tsx,sidebar-accordion.ts}`, `packages/storybook/scripts/sidebar.mjs`, and `docs/{storybook-guidelines,changelog}.md`. No token or component changed.
  - Migration: none.
  - Changeset: none; no published package changes.

- Raised the contrast of unselected `ChoiceChip` and `FilterChip` text in the dark theme.
  - Source: direct user request on 2026-12-30, after the accessibility scan reported it on the page background. A deliberate difference from Figma's `brand.default` in the dark theme; the light theme has the same value.
  - Previous: `--color-brand-default`, 4.46:1 on `--color-background-app` in the dark theme. Text needs 4.5:1.
  - Current: `--color-button-outline-on-action`, 6.86:1. The light theme does not change.
  - Affects: `packages/ui/src/primitives/{ChoiceChip,FilterChip}.tsx` and `docs/{component-specifications,changelog}.md`. No token changed.
  - Migration: none.
  - Changeset: `.changeset/chip-contrast.md` (`@lumen/ui` patch).

- Gave `Accordion` a smooth, elastic open and close.
  - Source: direct user request on 2026-12-30. No Figma motion source for the component; the duration and easing tokens are Figma's.
  - Previous: sections opened and closed at once.
  - Current: a section opens in 300ms with the spring easing and closes in 200ms without a bounce, and its arrow turns with it. Reduced motion turns this off.
  - Affects: `packages/tokens/scripts/build.mjs`, `packages/ui/src/components/internal/accordion.tsx`, and `docs/{design-tokens,component-specifications,shadcn-integration,changelog}.md`. No token changed.
  - Migration: update `@lumen/tokens` and `@lumen/ui` together; without the new CSS the sections open and close at once, as before.
  - Changeset: `.changeset/accordion-motion.md` (`@lumen/tokens` and `@lumen/ui` minor).

- Gave menu items more space, and lined up `Menubar` menus with their buttons.
  - Source: direct user report on 2026-12-30, from Storybook. No Figma source for these menus.
  - Previous: 6px above and below, 8px beside. The text of a `Menubar` menu began 3px to the left of its button's text.
  - Current: 8px above and below, 12px beside, in `Menubar`, `DropdownMenu`, and `ContextMenu`. Each row is 4px taller.
  - Affects: `packages/ui/src/components/internal/{menubar,dropdown-menu,context-menu}.tsx` and `docs/{component-specifications,changelog}.md`. No token changed.
  - Migration: none.
  - Changeset: `.changeset/menu-padding.md` (`@lumen/ui` patch).

- Made the card of `AuthForm` visible in the dark theme.
  - Source: direct user request on 2026-12-30, after a review of the Sign Up story. No Figma source.
  - Previous: the page used `--color-background-subtle`, which is `#393939` in the dark theme, the same as the card.
  - Current: the page uses `--color-background-app`, like `EnterpriseLoginPage`. In the light theme the page is slightly paler (`#F6F8F8`, was `#EFEFEF`).
  - Affects: `packages/patterns/src/AuthForm.tsx`, the generated pattern registry, and `docs/changelog.md`.
  - Migration: none.
  - Changeset: `.changeset/auth-form-background.md` (`@lumen/patterns` patch).

- Made the shadows of 11 components and `EnterpriseLoginPage` visible.
  - Source: direct user request on 2026-12-30, after before and after pictures. The shadow tokens did not change.
  - Previous: `shadow-[var(--shadow-...)]` drew nothing in either theme, because Tailwind reads the bare variable as a color. Only `Toast` had been corrected. The advice of the hardcoded-value rule also named this form.
  - Current: they use `shadow-[shadow:var(--shadow-...)]`, which also keeps the focus ring of `Tabs`. The change is clear in the light theme and hardly visible in the dark theme. `cn` lets a later `shadow-none` remove these shadows. The new lint rule `@lumen/no-invisible-shadow` reports and fixes the old form.
  - Affects: `packages/ui/src/components/internal/{card,chart,context-menu,dropdown-menu,hover-card,menubar,navigation-menu,popover,select,sheet,tabs}.tsx`, `packages/ui/src/components/command/Command.stories.tsx`, `packages/ui/src/lib/cn.ts`, `packages/ui/src/composite/Toast.tsx` (comment), `packages/patterns/src/EnterpriseLoginPage.tsx`, `packages/eslint-plugin/`, `.eslintrc.cjs`, and `docs/{component-specifications,development-guidelines,figma-sync,shadcn-integration,changelog}.md`.
  - Migration: none. Pass `shadow-none` to a component that should stay flat.
  - Changeset: `.changeset/visible-shadows.md` (`@lumen/ui` and `@lumen/patterns` patch).

- Added a lookup command for agents, and an archive for released changelog entries (P2.08a).
  - Source: direct user request on 2026-12-30. Not a Figma-sourced change.
  - Previous: agents had to open a registry of about 228,000 tokens to find one component. `[Unreleased]` held every change since July, about 164,000 tokens. Newer entries were inside the template's code block, so there were two `[Unreleased]` sections.
  - Current: `pnpm lookup <name>` prints one component, page pattern, or token from the generated files and stores nothing. `pnpm changelog:archive` moves released entries word for word to `docs/changelog-archive.md`; everything up to the last release is moved. The template is an example again, and a test keeps entries out of it.
  - Affects: `scripts/{lookup,archive-changelog}.mjs` and `scripts/conformance/{lookup,archive-changelog}.test.mjs` (new), `docs/changelog-archive.md` (new), root `package.json`, `CLAUDE.md`, `AGENTS.md`, `.claude/skills/lumen-figma-sync/SKILL.md`, and `docs/{project-governance,component-architecture,roadmap,remediation-tracker,changelog}.md`.
  - Migration: search `docs/changelog-archive.md` for older changes. Run `pnpm changelog:archive` after a release.
  - Validation: every line of the old changelog is in one of the two files; 14 tests.
  - Changeset: none; no published package changes.

- Gave `Sheet` and `Drawer` the same overlay as `Modal`.
  - Source: direct user request on 2026-12-30, after before and after pictures. Uses Modal's Figma source ("Modal Mask" `1737:4154`); Sheet and Drawer have none of their own.
  - Previous: `bg-black/40` in both themes, without a blur.
  - Current: `--color-modal-overlay` with a 5px blur. The page behind looks lighter and slightly purple in the light theme, darker in the dark theme, and is blurred in both. No token changed.
  - Affects: `packages/ui/src/components/internal/{sheet,drawer,dialog}.tsx` (only comments in `dialog.tsx`), `scripts/lint-baseline.json` (two values removed), the generated registry, and `docs/{figma-sync,changelog}.md`.
  - Migration: none. To keep a page readable behind an open Sheet or Drawer, there is no option yet.
  - Validation: `pnpm verify`; the picture check does not see this change, because every Sheet and Drawer story starts closed. The user approved separate before and after pictures of both, open, in both themes.
  - Changeset: `.changeset/sheet-drawer-overlay.md` (`@lumen/ui` patch).

- Recorded the values that components use and no token covers.
  - Source: direct user request on 2026-12-30, from the findings of the lint rule below. Not a Figma-sourced change.
  - Previous: the gaps were visible only as entries in the lint baseline, without a decision to make.
  - Current: `docs/figma-sync.md` §18 lists each gap with its value, where it is used, the closest tokens, and the decision needed: chart colors, the overlay of Sheet and Drawer, the 1.5px border, five shadows, and the values used in one place. No token, component, or style changed.
  - Affects: `docs/{figma-sync,changelog}.md`.
  - Migration: none.
  - Changeset: none; no published package changes.

- Added a lint rule that reports hardcoded design values and names the matching token (P2.07, first step).
  - Source: direct user request on 2026-12-30. Not a Figma-sourced change.
  - Previous: nothing failed when hard rule 1 in `CLAUDE.md` was broken. The conformance check only found variables that do not exist.
  - Current: `pnpm lint` fails on a new hardcoded color, font size, line height, letter spacing, spacing, inset, radius, shadow, duration, or easing, in classes, class helpers, and style objects. The message names the tokens with exactly the same value from `token-map.json`, or says that there is none. The 69 existing values are in a baseline that can only shrink. A disable needs a reason. No component, token, or style changed.
  - Affects: `packages/eslint-plugin/` (new, private), `scripts/{lint,lint-baseline}.mjs` and `scripts/lint-baseline.json` (new), `scripts/conformance/lint-baseline.test.mjs` (new), `.eslintrc.cjs`, root `package.json`, `pnpm-lock.yaml`, `CLAUDE.md`, and `docs/{development-guidelines,remediation-tracker,changelog}.md`.
  - Migration: none. `eslint` on its own does not know the baseline; use `pnpm lint`.
  - Validation: see `docs/remediation-tracker.md` P2.07.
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
