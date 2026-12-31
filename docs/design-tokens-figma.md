# Lumen Design Tokens: Figma Record

> Where the values of `@lumen/tokens` come from in Figma, and how to handle Figma Variables. Read it for Figma and token work. For using tokens, `docs/design-tokens.md` is enough.

The sections below were moved word for word from `docs/design-tokens.md` on
2026-12-31. `docs/figma-sync.md` has the sync procedure, and
`docs/figma-sync-manifest.md` has the source node of each area. The comments in `packages/tokens/src/*.json` have the history of
each value.

# 1. Component collections

The Input, Radio, and Checkbox collections at Figma nodes `1262:1181`,
`1278:2153`, and `1278:2207` map these component roles in
`packages/tokens/src/semantic/color.json`. Exact component geometry lives in
`packages/tokens/src/input.json` and emits `--input-*` variables for field
border widths, control/indicator sizes, Radio dots, Checkbox radii and exact
exported checked/indeterminate glyph bounds, and focus geometry. The retained
`input-check-stroke-width-*` values document the source-vector strokes; the
component does not mutate those strokes at runtime. Size-specific
`input-{check,indeterminate}-offset-{x,y}-*` tokens preserve the Figma icon
frames' subpixel placement. `input-sm`, `input-md`, `input-lg`, and
`input-shortcut` preserve exact component typography instead of reusing body
styles with different line heights or weights. The standalone collections
publish only light mode. By direct user direction, the main Input's dark
default and search base roles reuse the exact canonical desktop dark AppShell
instances at node `1127:4197`: background `#0E0B0E`, border `#3D3039`, and
placeholder/search icon `#A8939F`. Input hover/focus/error and all Radio and
Checkbox dark aliases remain provisional until dedicated dark control states
are published.

The Badge collection at Figma node `1079:893` maps its exact light variables to
the `badge.*` group in `packages/tokens/src/semantic/color.json`. The only new
raw color is `badge.default-bg` (`#191919`); every other Badge color aliases an
existing ramp step. `badge-sm`, `badge-md`, and `badge-lg` preserve the exact
Instrument Sans medium typography, `radius.pill` (999px as of 2026-08-04,
matching the generic Radius primitive scale's authored value — see
`packages/tokens/src/radius.json`'s own comment; visually identical to the
Badge-sourced 100px it replaced, since CSS clamps border-radius to 50% of an
element's shortest side either way) provides the pill radius, and existing
`spacing.*` tokens provide the gap, padding, and dot sizes.
Dark Badge roles now use the exact values evidenced in the canonical AppShell
light/dark variants at Figma node `1007:3700`; Badge modes outside that
composition remain governed by the standalone Badge collection.

The canonical AppShell component set at Figma node `1174:1357` supplies exact
light and dark semantic roles for the application canvas, surfaces, borders,
text, icons, avatars, navigation, buttons, badges, assistant treatment, and
Theme Toggle. AppShell code consumes only the `app-shell.*` roles or the
component-scoped `button.*` and `badge.*` roles that AppShell remaps at its
root. This prevents generic dark-mode aliases from overriding the published
AppShell modes.

AppShell also scopes the shared `Input` component's primary and search roles
to its published `background`, `border-input`, and `text-placeholder` values.
In the dark mode this resolves both header search and AI Panel query fields to
`#0E0B0E`, `#3D3039`, and `#A8939F` respectively, while focus continues to use
the global semantic focus border. Geometry remains owned by `Input`: the
header uses the search anatomy with `md` typography/border/padding constrained
to 36px height, while the AI Panel uses the standard `sm` configuration.

The Figma `btn/nav/*` roles map to `app-shell.nav-{bg,on-action,active,
selected-on-action}`; the user-directed `app-shell.nav-hover` interaction role
uses the corresponding light/dark `nav-active` color at 50% alpha, without
changing the full-opacity selected state. `icon/default`, `icon/secondary`, and
`bg/avatar` map to their matching AppShell roles. Theme Toggle uses
`app-shell.toggle-{track,on-action,on-bg,off-action,off-bg}` and a fixed 54 x
24 two-cell layout. The Figma `brand/dark` role maps to
`app-shell.brand-dark` (`primary.600`) and is used for branded data indicators,
not the danger/error status role. Except for the explicitly directed
50%-opacity hover derivative, these AppShell roles are Figma-authored in both
modes; this does not change the provisional status of unrelated dark mappings.

# 2. Standard Button scale

The "Sizes" reference frame at Figma node `1034:4459` defines four
Instrument Sans SemiBold label tiers. **Despite the token names, this
scale's real, live consumer is `AIButton`** (`packages/ui/src/primitives/AIButton.tsx`),
not `Button` — the original hand-built `Button` primitive this scale was
named after was retired and replaced by a shadcn-sourced `Button` with an
unrelated size/type system (see `docs/shadcn-integration.md` §7.8). The
`standard-button-*` name is a historical relic kept for backward
compatibility.

Corrected 2026-07-29 via a fresh `get_variable_defs` pull — weight is
SemiBold/600 (was documented as Medium/500), letter-spacing is exactly 0
for every bound tier (was a positive per-size value), and line-height now
has exact bound px values (was unset/`normal`):

| Runtime token        | Font size | Line height | Weight | Letter spacing |
| -------------------- | --------: | ----------: | -----: | -------------: |
| `standard-button-sm` |      12px |        18px |    600 |            0px |
| `standard-button-md` |      14px |        22px |    600 |            0px |
| `standard-button-lg` |      18px |        28px |    600 |            0px |
| `standard-button-xl` |      18px |        28px |    600 |            0px |

`standard-button-lg` has no independent `Button/Large` Figma variable —
the Large instance's own label binds directly to the same `Button/XLarge`
variable as the X-Large instance, so `lg` is now identical to `xl`. This
was a direct user decision (confirmed, not inferred) after the ambiguity
was flagged.

This same frame also has the first real Figma evidence for a standalone
icon-only button (`Icon Only - light`, node `1035:4738`, 34px, secondary
Button coloring) — see `docs/component-specifications.md`'s IconButton
section and `packages/tokens/src/icon-button.json`.

The Split Button AI dropdown at node `1046:1875` uses
`typography.ai-menu-item`: Instrument Sans Regular, 14px size, and 16px
line height.

# 3. Published theme-aware button roles

The final standard Button collection at node `1027:3733` publishes semantic
roles for `primary`, `accent`, `secondary`, `outline`, `ghost`, and
`destructive`. Each variant exposes its evidenced default and hover surface,
content, and border roles through `--color-button-{variant}-*` variables.
Ghost retains its default foreground while its hover surface changes.
Shared interaction roles are:

| Role                    | CSS custom property                 | Light     | Dark      |
| ----------------------- | ----------------------------------- | --------- | --------- |
| Focus ring              | `--color-button-focus-ring`         | `#BE003C` | `#E599B1` |
| Disabled background     | `--color-button-disabled-bg`        | `#DFDFDF` | `#191919` |
| Disabled action content | `--color-button-disabled-on-action` | `#7F7F7F` | `#7F7F7F` |

The older `--color-button-disabled-background`,
`--color-button-disabled-border`, and `--color-button-disabled-text` roles
remain temporarily for `AIButton` and `SplitButton`; the final standard
Button does not consume them.

`text/brand`, `icon/brand`, and `stroke/brand` are also published as
`--color-text-brand`, `--color-icon-brand`, and `--color-border-brand`.
They are available for exact component bindings, but must not replace older
brand tokens globally until a component-specific Figma binding proves that
usage.

# 4. Elevation

**Corrected 2026-08-06**: this scale was previously documented as an
aspirational `Elevation/None-Sm-Md-Lg-Xl` naming, invented before any generic
elevation data existed in Figma. A live 'Scale / Elevation (Live)' frame
(node `1770:7`) was found with the real scale — Figma's own naming is
numeric (`Elevation/1`-`5`), not None/Sm/Md/Lg/Xl. Renamed here to match;
Figma is this repo's source of truth for naming as well as values.

**Now fully implemented.** `packages/tokens/src/shadow.json` is real and
Figma-sourced — it defines complete shadow values (not only blur radius), as
required below. It ships component-scoped shadows (`button`, `menu`,
`toast`, `modal`) plus the full generic `elevation.1`-`elevation.5` scale
(added 2026-08-06 from node `1770:7`) and a separate `elevation.sm` step —
sourced earlier from KPICard under the old aspirational naming, `elevation.sm`
does not byte-match any of the 5 real numbered steps, so it is NOT step 1 of
this scale despite the name; kept as its own real, distinct value rather than
folded in or renumbered. `elevation.4` is byte-identical to `modal.default`,
confirming that tier really is generic Elevation/4, not a one-off. The Split
Button AI dropdown binds `shadow.menu-default`
to the published two-layer menu shadow: `0 1px 4px rgb(0 0 0 / 6%)` plus
`0 4px 16px rgb(0 0 0 / 12%)`; `Toast`, `Button`, and several shadcn-sourced
components (`Card`, `Popover`, `DropdownMenu`, `Command`) bind their own
shadows the same way.

# 5. Motion

Implemented 2026-07-28 in `packages/tokens/src/motion.json` — this category
had been listed as required here (and in `docs/accessibility.md` §3.6) since
before any source file backed it, which is why most shadcn-sourced components
ship with their enter/exit transitions disabled. `Accordion` has had them since
2026-12-30 (`.lumen-expand`, from the token build, with its own reduced-motion
rule).

Read that file's own `_comment` before relying on any value. As of 2026-08-02,
`instant`/`fast`/`moderate`/`slow` above are Figma-evidenced (a fresh Variables
export publishes a real `Motion/Duration` primitive scale); `slow` was
corrected 400ms→300ms to match, and a `slower` (500ms) step was added.
`skeleton-pulse` remains separately Figma-sourced (exact keyframe data from
node `1174:1355` via `get_motion_context`). The `standard`, `enter`, and
`exit` easing curves are exact matches for Figma's `Motion/Easing/ease-in-out`,
`ease-out`, and `ease-in`. Only `emphasized` remains provisional, because no
matching Figma curve exists. The file also carries a `stagger` group and an `opacity` group
beyond the four-and-four listed above, and the token build emits the
`lumen-skeleton-pulse` keyframes plus its `prefers-reduced-motion` fallback
into `dist/css/variables.css` alongside the variables. These tokens carry no
reduced-motion behavior of their own — every consumer must pair them with a
`prefers-reduced-motion` branch per `docs/accessibility.md` §3.6.

# 6. Rules for Figma Variables

- Use Figma Variables for values that require theming, modes, or code synchronization.
- Use aliases to connect semantic and component tokens to primitives.
- Avoid assigning primitive colors directly to production components.
- Group variables by domain and semantic role.
- Add descriptions to every semantic and component token.
- Define scopes correctly so variables appear only in relevant Figma controls.
- Publish only reviewed collections.
- Keep deprecated tokens available for at least one migration cycle where feasible.
- Do not rename published tokens without documenting the change.

Also:

- Take values from the published Variables, never from canvas labels or
  screenshots.
- `docs/project-governance.md` §17 says when to read Variables, what to compare,
  and what never to infer.
- The three breakpoints come from the canonical AppShell variant set (node
  `1007:3700`).

# 7. Duplicate and conflicting Variables

## Purpose

This section defines how Claude Code should handle duplicate, ambiguous, or conflicting Figma Variables.

When multiple Variables have similar names, overlapping purposes, or conflicting values, Claude Code must recommend a resolution before making implementation changes.

## Conflict resolution policy

When multiple Figma Variables use the same or similar names but resolve to different values, Claude Code must not automatically select one.

Claude Code should:

1. Identify all conflicting Variables.
2. Record their collection, name, value, aliases, modes, and known consumers.
3. Classify each Variable as:
   - Primitive Token
   - Semantic Token
   - Component Token
   - Exact duplicate
   - Naming conflict
4. Recommend one canonical Variable for each purpose.
5. Provide a rename, merge, deprecation, and migration proposal.
6. Wait for user confirmation before changing Figma or the repository.

## Exact duplicates

Variables with identical values and the same intended purpose should be consolidated.

Keep one canonical Variable and deprecate the duplicate.

Example:

```text
Neutral Colors/Black = #141414
Neutral/Black 700 = #141414
```

## Same name, different values

Variables with similar names but different values must not be treated as duplicates automatically.

Example:

```text
Neutral/Black = #000000
Neutral Colors/Black = #141414
Brand Colors/Black = #212121
```

Claude Code should determine whether these represent:

- pure black
- neutral scale values
- semantic text colors
- brand-specific colors

The final names should describe purpose or scale position instead of using the generic name `Black`.

## Collection naming

Use one approved collection name for each token domain.

Preferred:

```text
Neutral
```

Avoid maintaining overlapping collections such as:

```text
Neutral
Neutral Colors
```

unless they have clearly documented purposes.

## Semantic text colors

Text-purpose Variables should use semantic names.

Preferred examples:

```text
Color/Text/Heading
Color/Text/Body
Color/Text/Secondary
Color/Text/Disabled
```

Avoid storing text-purpose Variables under `Brand Colors` unless they genuinely represent brand colors.

## Canonical selection criteria

Determine the canonical Variable using:

1. documented semantic purpose
2. existing aliases and consumers
3. token architecture
4. theme behavior
5. accessibility requirements
6. migration impact

Value alone is not sufficient.

## Required recommendation format

Before implementation, Claude Code should present:

| Current Variable | Value | Classification | Recommended action | Proposed canonical name |
| ---------------- | ----- | -------------- | ------------------ | ----------------------- |

Also include:

- affected aliases
- affected components
- affected Storybook documentation
- repository migration impact
- Figma migration impact
- deprecation requirements

No Variable should be renamed, merged, deleted, or tokenized until the user confirms the recommendation.
