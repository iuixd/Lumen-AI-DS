# Lumen Design Tokens

> How Lumen's tokens are built, named, and used. Figma is the design source of truth.

**This document has rules, not values.** Look values up, because they change:

```bash
pnpm lookup --spacing-16   # one token: value, themes, Tailwind class
pnpm lookup 16px           # the tokens with this value
```

- All tokens: `packages/tokens/dist/token-map.json`. Search it; do not read it whole.
- With pictures: the Foundations pages in Storybook.
- Origin in Figma, and conflicting Variables: `docs/design-tokens-figma.md`.
- **Figma file:** [Lumen AI Design System](https://www.figma.com/design/GJBYRm6ySR7XIECFcHMgy2/Lumen-AI-Design-System?node-id=426-4395&m=dev), node `426:4395`.

# 1. Rules

1. Never write a raw color, size, radius, or shadow in a component when a token
   exists. `pnpm lint` names the matching token.
2. Use the most specific layer that fits: a component token, then a semantic
   token. Use a primitive only for a component token, or when no role fits.
3. Never invent a missing value. Report it.
4. Do not add a value to a scale without a design-system review.
5. Change only the tokens listed under `[Unreleased]` in `docs/changelog.md`.
   Never regenerate the whole system, or change unrelated files, for one change.
6. Published Figma Variables decide names, values, modes, and aliases.
7. Keep existing names. A removed or renamed token needs a migration note and a
   deprecation period.
8. Edit `packages/tokens/src/`, never `dist/`. `packages/tokens/README.md` lists
   the source files, the generated files, and the build command.

# 2. Layers

```text
Figma Variables → primitive → semantic → component → @lumen/ui → applications
```

| Layer         | What it is                                                  | Examples                                              |
| ------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| **Primitive** | A raw value. Its name says nothing about where it is used.  | `--color-neutral-300`, `--spacing-16`, `--radius-lg`  |
| **Semantic**  | A purpose. It changes with the theme.                       | `--color-background-default`, `--color-text-muted`    |
| **Component** | A value for one component. It aliases one of the two above. | `--color-button-primary-bg`, `--input-focus-width-md` |

`AppShell` remaps the `button.*`, `badge.*`, and `Input` roles at its root to
its own `app-shell.*` roles. Inside it, use those, not general dark theme colors.

# 3. Names and use

Figma uses `Color/Background/Default`. CSS uses `--color-background-default`,
with no `lumen` prefix.

- Name the purpose, not the look or place: not `blue-button` or `left-padding`.
- Use `background` or `bg`, `text`, `icon`, and `border` as the existing group does.
- End with the state: `hover`, `pressed`, `focus`, `disabled`, `selected`.
- Never put a value in a name. Do not use `light`, `dark`, or `normal` alone.
- Do not add a second name for a value unless its purpose differs.

```tsx
// Correct
className = "bg-[var(--color-button-primary-bg)] p-[var(--spacing-16)]";

// Incorrect: a fixed color, and 64px, because p-16 is Tailwind's own size
className = "bg-[#be003c] p-16";
```

**Tailwind sizes:** core numeric keys (`p-4`, `p-16`) keep Tailwind's meaning and
are not Lumen tokens. Use `p-[var(--spacing-16)]`, or a class the token map lists.

**Dark theme:** set `data-theme="dark"` on any ancestor. `ThemeToggle` does this.
There is no second stylesheet.

# 4. Spacing

An 8-point grid with 2px and 4px steps. Names are pixel values, such as
`--spacing-16`. `--spacing-layout-{xs,sm,md,lg,xl}` are for pages and sections.

| Range    | Use                                    |
| -------- | -------------------------------------- |
| 2–6px    | Optical alignment, tight inner spacing |
| 8–16px   | Inside components                      |
| 20–32px  | Groups and sections                    |
| 40–64px  | Page sections and layout gaps          |
| 80–128px | Large breaks between parts of a page   |

Sizes such as 13, 17, or 38 match one component's exact Figma size. Do not use
them for general layout.

# 5. Color, type, and radius

**Color**

- Text and interactive states meet WCAG 2.2 AA in both themes.
- Never show a status with color alone.
- Disabled states stay recognizable and do not look interactive.
- Dark values are chosen for their role, not inverted.
- Chart colors must also work for people with color-vision deficiencies.

**Type** — use a style, such as `text-body-md`, not a font size alone.

| Figma                         | Code                                        | Use                     |
| ----------------------------- | ------------------------------------------- | ----------------------- |
| `Heading/H1` to `H3`          | `display-lg`, `display-md`, `display-sm`    | Large page headings     |
| `Heading/H4` to `H6`          | `headline-lg`, `headline-md`, `headline-sm` | Page and section titles |
| none                          | `title-lg`, `title-md`, `title-sm`          | Titles in components    |
| `Body/Lg` to `Xs`             | `body-lg`, `body-md`, `body-sm`, `body-xs`  | Text                    |
| `Label/Lg` to `Sm`            | `label-lg`, `label-md`, `label-sm`          | Labels and controls     |
| `Utility/Overline`, `Caption` | `overline`, `caption`                       | Categories, metadata    |
| `Code/Md`, `Sm`               | `code-md`, `code-sm`                        | Code, in a mono font    |

Some styles change on tablets and phones; the token does this itself. Scaled
text must not be cut off, and every weight in use must be loaded in Storybook
and in products. The `standard-button-*` styles belong to `AIButton`,
not `Button`; the name is kept for compatibility.

**Radius**

| Token                   | Typical use                          |
| ----------------------- | ------------------------------------ |
| `none`                  | Tables, surfaces that reach the edge |
| `xs`, `sm`              | Indicators, compact controls         |
| `md`, `lg`              | Standard controls, menus             |
| `button`, `input`, `xl` | Buttons, fields, panels              |
| `xxl` to `3xl`          | Dialogs, large cards                 |
| `full`, `pill`          | Pills, avatars, tags                 |

# 6. Other categories

| Category    | Tokens                                                                 | Know this                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Shadow      | `--shadow-elevation-1` to `-5`, `--shadow-{button,menu,modal,toast}-*` | `--shadow-elevation-sm` comes from KPICard and is not step 1 of the scale                                                                  |
| Motion      | `--duration-*`, `--easing-*`                                           | Every use needs its own `prefers-reduced-motion` rule (`docs/accessibility.md` §3.6). `emphasized` is provisional: Figma has no such curve |
| Opacity     | `--opacity-0` to `--opacity-100`                                       | Generic steps                                                                                                                              |
| Breakpoints | `--breakpoint-{mobile,tablet,desktop}`                                 | In Tailwind, `tablet:` from 768px and `desktop:` from 1024px. CSS media queries cannot read a variable                                     |
| Sizes       | `--size-*`                                                             | Icons, avatars, header, navigation, and the smallest touch target                                                                          |
| Focus       | `--color-border-focus`, `--color-button-focus-ring`                    | Must stay visible against the colors around it                                                                                             |

There are no tokens for z-index or generic border widths and control heights.
Recorded gaps are in `docs/figma-sync.md`. Do not invent them.

## DTCG export

The tokens build also writes the token set in the Design Tokens Community
Group (DTCG) Format Module 2025.10, for design tools and token pipelines, in
`packages/tokens/dist/dtcg/` (`@lumen/tokens/dtcg/*`):

- `lumen.resolver.json`: a DTCG Resolver Module 2025.10 document. Its `theme`
  modifier (`light`, `dark`) matches `[data-theme]`, and its `viewport`
  modifier (`desktop`, `tablet`, `mobile`) matches the responsive
  breakpoints. Start here.
- `base.tokens.json`: every token that does not change with the theme.
- `theme-light.tokens.json`, `theme-dark.tokens.json`: semantic colors, as
  aliases of the color primitives, such as `{color.neutral.white}`.
- `viewport-*.tokens.json`: responsive typography overrides.

Token paths follow the CSS variable names (`--color-background-default` is
`color.background.default`), and every token records its CSS variable in
`$extensions["com.lumen"].cssVariable`. Values carry DTCG types and units:
sRGB color objects, `px` dimensions, `ms` durations, cubic Béziers, and
shadow objects. Two cases are not exact in DTCG:

- DTCG gradients have no angle and limit stops to 0–1, so
  `gradient.upload-header` keeps its exact CSS in `$extensions`.
- The primitive `badge.default-bg` shares its CSS variable with the semantic
  `badge.default-bg`. As in the CSS, the semantic token wins, so the export
  has no separate primitive; the light theme writes its value directly.

The JSON in `packages/tokens/src/` stays the source of truth; the export is
generated from it and committed. The `dtcg` conformance check parses the
export with `@terrazzo/parser`, an independent DTCG 2025.10 validator, and
checks that every theme and viewport resolves to exactly the values in
`@lumen/tokens/css`.

# 7. Changing a token

`docs/figma-sync.md` has the procedure. Before you finish, check that:

- [ ] Semantic tokens alias primitives, and component tokens alias either.
- [ ] Every theme resolves, and you looked at light and dark.
- [ ] Text, controls, and focus meet WCAG 2.2 AA.
- [ ] `pnpm build` ran and its output is committed.
- [ ] Storybook, `docs/changelog.md`, and a changeset are updated.

**Version:** patch for a corrected value, minor for a new token, major for a
renamed, removed, or differently behaving one.
