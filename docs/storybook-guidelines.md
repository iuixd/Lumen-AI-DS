# Storybook Source

## Local Development

Primary Storybook URL

http://localhost:6006/?path=/docs/introduction--docs

This local Storybook is the implementation reference for the Lumen AI Design System.

It should always reflect the latest state of:

- Design Tokens
- Components
- Component APIs
- Accessibility
- Documentation
- Examples
- Enterprise Patterns

### AI-ready index

`packages/storybook/public/llms.txt` is served at the site root
(`https://iuixd.github.io/Lumen-AI-DS/llms.txt`): the web entry point AI coding
agents and design generators read to find Lumen's components, rules, component
registry, and token map. `pnpm registry:build` generates it from the registry,
with a Storybook link for every component; never edit it by hand. The
`registry` conformance check fails when it is stale.

### Governance dashboard

The `Maturity and conformance` page is generated from
`packages/ui/component-registry.json`, the same deterministic bundle used by
validation and the supported-component matrix. It must not maintain a parallel
list of components or readiness claims.

The dashboard distinguishes React implementation presence, documented
contracts, and verified evidence. A `pending` value is unknown evidence, not a
passing result. Package versions and story or test file presence must never be
presented as proof of maturity or accessibility conformance.

When the registry contract changes, update the dashboard's typed projection and
aggregation tests in the same change. Validate the dashboard in light and dark
themes and at desktop and mobile viewport widths.

Its "Weekly KPIs" section reads `kpi/definitions.json` and every file in
`kpi/records/`, so a new record appears without a change to the page. It never
shows a missing value as zero, draws a line over a gap, or compares values with
different definition versions. Its stories use the first record and a fixed day,
so a new record does not change them. A KPI's details open and close with
the same motion as Lumen's Accordion. The value of `agent-reading` is measured
when Storybook starts or is built (`.storybook/agent-reading.ts`), so restart
Storybook to see it change. Stripes mean "could be skipped" and nothing else.
The picture check skips this page, because
its numbers change without a design change; look at it yourself after an edit.

The page is a Docs page and not a story, because it reports on Lumen and is not
part of it. It has no addon panel. Its test states are stories that the sidebar
does not show and the accessibility scan covers. To open one, use
`?path=/story/governance-conformance-dashboard--<state>` with `overview`,
`expanded-row`, `filtered`, `no-results`, `loading`, `registry-error`,
`missing-data`, `failing-evidence`, `all-clear`, `kpi-details`, `kpi-history`,
`kpi-reading-goal-met`, `kpi-reading-open-and-close`, `kpi-reading-goal-not-met`,
`kpi-reading-no-goal`, `kpi-reading-unavailable`, `kpi-reading-right-to-left`,
`no-kpi-record`, `kpi-error`, or `right-to-left`.

Foundations works the same way: each token view is a page in
`packages/storybook/src/foundations/`, and its story is not in the sidebar.

Every page title uses the same font as Introduction. A page that fills the whole
area (`FULL_PAGES` in `.storybook/PreviewThemeSync.tsx`) gets it from the
`lumen-page-title` class.

Every component page has the same order: one line that says what the component is
for, an example, Props, Examples, and Notes. The line comes from
`packages/storybook/.storybook/intro-lines.ts`, and a test fails when a component
has none. A page written in MDX follows the same order by hand. Docs is always
the first item below a component.

An example uses the full width of its card and becomes as tall as it needs to be
(`.storybook/PreviewThemeSync.tsx`). Do not set a height for it on the page.

Every example has the page background of a product (`--color-background-app`) in both
themes. Do not set a background on a story to imitate a page. The color comes from
`packages/storybook/.storybook/tailwind.css`; pages with text stay white.

The filter beside the search shows the stories of one kind in every component,
such as Error, Empty, or Disabled. A story gets these tags from its name
(`packages/storybook/.storybook/filter-tags.ts`), so name a new story after the
state it shows.

The sidebar opens one group and one component at a time, and follows the open
page. Rows open with the `slow` duration and `spring` easing tokens, and close
without a bounce. With reduced motion, nothing animates. Storybook has no
setting for this, so `packages/storybook/.storybook/sidebar-accordion.ts` reads
and presses Storybook's own sidebar rows. A Storybook upgrade can break it: run
`pnpm test:sidebar` after every upgrade. To turn it off, remove its import from
`packages/storybook/.storybook/manager.ts`.

`keep-page.ts`, in the same folder, stops Storybook from going back to the page
before when a link in a page is followed and its settings arrive late.

The home address opens Introduction, because Storybook opens the first page in
the list, including pages that the sidebar does not show. Add a new sidebar group
to the list in `packages/storybook/.storybook/preview.tsx`; a group that is not
there goes last.

---

## Source of Truth Hierarchy

Lumen uses the following order of authority:

Published Figma Library
↓
Approved Figma Variables
↓
Design Token Export
↓
Lumen Storybook
↓
Production Components
↓
Application Implementations

Storybook represents the verified implementation of the approved Figma library.

---

## Storybook Responsibilities

Storybook must document every production-ready item including:

### Foundations

- Colors
- Typography
- Scale
- Spacing
- Radius
- Elevation
- Motion
- Borders
- Opacity
- Breakpoints

### Components

Every published component

Every supported variant

Every supported state

Every supported size

Accessibility guidance

Token usage

Implementation examples

---

## Storybook Branding

Unlike the default Storybook installation, the Lumen Storybook has been intentionally customized.

Do not replace or revert these customizations.

Maintain:

- Lumen branding
- Custom dark theme
- Navigation structure
- Typography hierarchy
- Background styling
- Component previews
- Documentation layout
- Information architecture

Any Storybook upgrade must preserve the customized user experience.

---

## Storybook Synchronization

Whenever Figma changes:

1. Update Design Tokens
2. Update Components
3. Update Stories
4. Update Documentation
5. Update Accessibility Notes
6. Run Storybook
7. Compare against Figma
8. Commit changes

Storybook must never lag behind the published Design System.

---

## Storybook Validation Checklist

Before merging changes:

✓ Storybook builds successfully

✓ No broken stories

✓ No console errors

✓ Accessibility tests pass (`pnpm test:a11y`, light and dark; see docs/accessibility.md §21)

✓ Keyboard and accessibility tree check passes (`pnpm test:a11y:behavior`; all 79 components with a user interface)

✓ Sidebar check passes (`pnpm test:sidebar`)

✓ Dark mode verified

✓ Mobile responsive

✓ Component APIs documented

✓ Design tokens synchronized

✓ Visual regression check passes, or its changes are approved (`pnpm test:visual`)

✓ Visual comparison with Figma completed

✓ Navigation still matches Lumen branding

---

## Visual regression check

`pnpm test:visual` builds Storybook from `origin/main` and from your files,
takes a picture of every story in both, and compares them. Both sets are taken
on the same machine, so no reference pictures are stored in Git. The first run
needs `pnpm --filter @lumen/storybook exec playwright install chromium`.

| Covered                                       | Not covered                                          |
| --------------------------------------------- | ---------------------------------------------------- |
| Light and dark themes                         | Firefox and Safari                                   |
| 1280 px wide, all stories                     | Tablet width                                         |
| 390 px wide, Layout and Patterns stories      | 390 px wide, all other stories                       |
| Each story as it first renders                | Hover, focus, and open states that have no story     |
| Component, layout, pattern, and token stories | Governance stories, MDX pages, Storybook's own menus |

The check fails when a picture changed, a story was removed, or a story did not
render. Open `packages/storybook/visual-results/report/index.html` to see each
change before, after, and with the differences marked. New stories are listed
but do not fail the check.

To run it faster while you work, add `--filter button` to compare only stories
whose id contains "button". If you have already built Storybook from your files,
add `--after storybook-static` to use that build.

On a pull request, the `Visual regression` workflow runs the same check and
uploads the report as the `visual-report` artifact. When it fails, the pull
request page names each story that changed. To accept the changes:

1. Download the report and look at every change.
2. Add the `visual-change-approved` label. The check runs again and passes.

The label counts only when it is added. After a new push, or after any other
label is added or removed, remove it and add it again. Approval never covers a
story that did not render.

---

## Claude Code Instructions

Before modifying Storybook:

Read:

- docs/figma-source.md
- docs/design-tokens.md
- docs/component-architecture.md
- docs/component-specifications.md
- docs/accessibility.md
- docs/storybook-guidelines.md
- docs/changelog.md

Open the local Storybook:

http://localhost:6006/?path=/docs/introduction--docs

Treat the local Storybook as the implementation reference.

Update only affected stories, documentation, controls, tests, and examples.

Never regenerate the complete Storybook.

Never remove Lumen branding or custom Storybook UI.

Preserve navigation, documentation structure, and developer experience.

After every update:

- Run Storybook
- Verify all changed stories
- Compare against Figma
- Report modified stories and validation results
