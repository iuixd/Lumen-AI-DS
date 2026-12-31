# Lumen Component Architecture: Figma Mapping

> Which Figma component each Lumen component comes from. Read it when you sync from Figma. For building or changing a component, `docs/component-architecture.md` is enough.

The section below was moved word for word from `docs/component-architecture.md`
§13 on 2026-12-31. A section number without a file name (§1.3) refers to that
file. `docs/figma-sync.md` has the sync procedure, and `docs/figma-sync-manifest.md`
has the current source nodes.

# 1. Figma-to-code mapping

The generated `docs/component-support-matrix.md` is the current inventory of
package versions, React implementations, maturity, Storybook coverage, and
evidence status. The mappings below retain detailed architectural and
historical context. Rows for `@lumen/web-components` and `@lumen/angular`
were removed with those packages on 2026-12-23; see git history for them.

Each published Figma component should map to one component-specification entry, which in turn maps to its React implementation.

Recommended mapping record:

| Field             | Description                                                 |
| ----------------- | ----------------------------------------------------------- |
| Figma component   | Published component or component-set name                   |
| Node ID           | Stable Figma node identifier                                |
| Framework         | React (the only framework package)                          |
| Code component    | Export name or custom-element tag in that framework package |
| Source            | Repository path                                             |
| Storybook         | Story path                                                  |
| Status            | Mapped, partial, pending, deprecated                        |
| Last synchronized | Date or release                                             |

Use Figma Code Connect for approved production mappings.

Example:

```text
Figma: Button
Framework: React
Code: Button
Source: packages/ui/src/components/button/Button.tsx (public wrapper) /
        packages/ui/src/components/internal/button.tsx (shadcn-sourced implementation)
Storybook: Actions/Button
```

P0.02 reconciled Button against Figma component set `1174:1349`: the
preferred seven variants, sm/md/lg/xl scale with `md` default, native
disabled semantics, radius, border, and focus treatment. Previously shipped `default`, `accent`, `link`, and `icon` values remain
documented compatibility extensions rather than preferred variants.

As of 2026-07-14, `SplitButton`, `FilterChip`, `ChoiceChip`, and `AIButton`
were mapped the same way as Button:

```text
Figma: Split Button          Node: 555:300
React: SplitButton                    packages/ui/src/composite/SplitButton.tsx

Figma: Filter Chip            Node: 581:409
React: FilterChip                     packages/ui/src/primitives/FilterChip.tsx

Figma: Choice Chip            Node: 581:485
React: ChoiceChip                     packages/ui/src/primitives/ChoiceChip.tsx

Figma: AI Button              Node: 760:1965
React: AIButton                       packages/ui/src/primitives/AIButton.tsx
```

As of 2026-07-20, sourced from the "appshell-desktop-closed-light"
reference screen (node `1197:1652`), `KPICard`, `Theme Toggle`, and
`Footer` were mapped the same way as Button, along with `Page Header`:

```text
Figma: KPICard                 Node: 1197:1652 (1102:6521-23)
React: KPICard                         packages/ui/src/primitives/KPICard.tsx

Figma: Theme Toggle             Node: 1197:1652 (Header instance)
React: ThemeToggle                     packages/ui/src/primitives/ThemeToggle.tsx

Figma: Footer                   Node: 1197:1652 (1102:6529)
React: Footer                          packages/ui/src/layout/Footer.tsx
```

`SegmentedControl` had never been added to this table — a documentation gap
found during an August 2026 doc-accuracy audit, not a missing implementation:

```text
Figma: Segmented Control Group   Node: 958:5058 ("AI ButtonGroup Component Library" section)
React: SegmentedControl                        packages/ui/src/primitives/SegmentedControl.tsx

Figma: Page Header               Node: 1197:1652 (1102:6519)
React: PageHeader                      packages/ui/src/composite/PageHeader.tsx
```

`AppShell` gained an additive `variant="rail"` (the sourced 64px collapsed
NavigationRail) alongside the unchanged default `"sidebar"`; `Avatar`
gained an additive `tone="neutral"`. Neither is a new component — both
keep their existing `packages/ui/src/{layout/AppShell,primitives/Avatar}.tsx`
mapping. The Header's notification bell and the table's status pills
reuse `Button`/`Badge`/`DataTable` with no new component, per §1.3
"Composition before duplication."

As of 2026-07-20 (same day, later audit), the `1197:1652`
"appshell-desktop-closed-light" frame used above turned out to be one
example instance living inside a larger canonical "AppShell" canvas (node
`1007:3700`) — not the canonical source itself. Re-auditing against that
canvas's real `SideNav/Expanded` (`1079:2427`), `NavigationRail` (`1079:2686`,
confirmed to already match the shipped `rail` variant exactly, no changes
needed), `AIPanel` (`1079:3141`), and `Breakpoint=Desktop/Theme=Light`
composition (`1127:4196`) instances surfaced a real, larger gap:

- `AppShell`'s `sidebar` variant was rebuilt (**breaking**: `nav` changed
  from `NavItem[]` to `NavSection[]` — migrate `nav={items}` to
  `nav={[{ items }]}`) to match `SideNav/Expanded`: a `WorkspaceSwitcher`
  header (new `workspace` prop), nav-item unread badges (new `NavItem.badge`),
  a neutral (not brand) active fill, an "ADMIN"-style section grouping (new
  `NavSection.label`), and a "Collapse" control (new `onCollapse` prop). The
  prior flat-list sidebar didn't match any sourced Figma evidence — it
  predated this repo's Figma-sync discipline.
- `AIPanel` (new composite, `packages/ui/src/composite/AIPanel.tsx`) — see
  `docs/component-specifications.md` §51. Entirely new; no prior
  implementation.
- `Button` gained an `accent` variant (near-black, `neutral.800`) — see
  `docs/component-specifications.md` §5 "Accent" (mirrored to the since-
  removed Web Components and Angular packages the same day).
- `PageHeader`'s and `Footer`'s inline/breadcrumb link colors were corrected
  from `text.secondary`/`text.muted` (gray, sourced from the non-canonical
  example instance) to the new `text.link-subtle` (blue) token, sourced
  from the canonical instance.
- `KPICard`'s `shadow.elevation.sm` opacity was corrected from 0.04 to 0.08
  — the canonical instance disagrees with the example instance it was
  first sourced from; the canonical value wins per this repo's Figma
  authority order.

As of 2026-07-29: Figma itself later consolidated what this section
sourced as two disconnected instances — `SideNav/Expanded` (`1079:2427`)
and the separately-confirmed `NavigationRail` (`1079:2686`) — into one
proper component with explicit `State=Expanded`/`State=collapsed`
variants, published as node `1498:2877` ("SideNav"; `1079:2427` is now
that component's `Expanded` child, reused verbatim). Code followed the
same consolidation, at direct user request: `AppShell`'s previous private
`Sidebar`/`NavigationRail` pair (two structurally different, hard-swapped
components — the reason `onCollapse`/`onExpand` never animated anything)
was replaced by one new, independently exported `SideNav` component
(`packages/ui/src/layout/SideNav.tsx`) with a real animated width
transition between the same two states. See
`docs/component-specifications.md` §57 and `docs/figma-sync-manifest.md`
for the full sync record.

```text
Figma: AI Panel                Node: 1007:3700 (1079:3141)
React: AIPanel                         packages/ui/src/composite/AIPanel.tsx
```
