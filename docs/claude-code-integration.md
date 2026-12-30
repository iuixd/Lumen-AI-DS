# Using this Design System with Claude Code in a product repo

This page is for **product teams** building a SaaS application on top of the
Lumen AI Design System with Claude Code. Copy the block below into your
product repo's own `CLAUDE.md` (create one if it doesn't exist). This is
what makes Claude Code reuse Lumen components/tokens automatically instead
of generating new ones for every screen.

Lumen is an AI-ready design system: each release ships `llms.txt`, a
component registry, and a token map in `node_modules`, generated from source
for the installed version. Rule 0 of the snippet below points Claude Code at
those files. See the root README's "AI-ready design system" section.

## 1. Add the dependency

Follow the root README's "Build an app with Lumen" quick start:
it is the single, CI-verified setup (`.github/workflows/react-consumer.yml`
runs it against `examples/react-vite`). In short:

- Add each `@lumen/*` package as a pnpm Git dependency pinned to one tag or
  commit (`github:iuixd/Lumen-AI-DS#<ref>&path:packages/ui`). Do not run
  `pnpm add @lumen/ui`; the name is not on the public npm registry.
- Allow esbuild's install script in `pnpm-workspace.yaml` (`allowBuilds`).

## 2. Wire up Tailwind + tokens once at app root

```js
// tailwind.config.cjs
module.exports = {
  presets: [require("@lumen/ui/tailwind-preset")],
  content: [
    "./src/**/*.{ts,tsx}",
    "./node_modules/@lumen/ui/src/**/*.{ts,tsx}",
    "!./node_modules/@lumen/ui/src/**/*.{test,stories}.{ts,tsx}"
  ]
};
```

```css
/* src/index.css — Lumen imports must precede the Tailwind directives */
@import "@lumen/ui/fonts.css";
@import "@lumen/tokens/css";
@import "@lumen/ui/shadcn.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

Add `"node"` to `compilerOptions.types` and install `@types/node`.

## 3. Paste this block into your product repo's CLAUDE.md

```md
## Design system

This product is built on the Lumen AI Design System (`@lumen/tokens`,
`@lumen/ui`, `@lumen/patterns`). When generating or editing any UI:

0. First read `node_modules/@lumen/ui/llms.txt`. Before using a component,
   hook, type, icon, page pattern, or token, look it up by name:
   `node node_modules/@lumen/ui/bin/lookup.mjs DataTable --color-text-muted`.
   Pass only the props it lists for that export, with the listed values;
   skip props marked as deprecated. For a full screen, look for a page
   pattern first. Without a name, the command lists everything. Do not open
   `component-registry.json`, `pattern-registry.json`, or `token-map.json`
   to find one thing: they are far larger than the answer.
1. Do not create a new button, input, card, modal, table, badge, avatar,
   tab, tooltip, or form field component. Import it from `@lumen/ui`.
2. Do not hardcode colors, font sizes, spacing, radii, or shadows. Use
   `@lumen/ui` components (which already consume tokens) or, for custom
   layout, the semantic CSS variables / Tailwind classes exposed by
   `@lumen/tokens` (e.g. `bg-[var(--color-background-default)]`,
   `text-title-md`, `p-[var(--spacing-16)]`). Spacing classes are mixed:
   core Tailwind keys such as `p-4` or `p-16` keep Tailwind's 4px-per-unit
   meaning and are not Lumen tokens; the token map lists the Lumen ones.
3. For a full screen (a list of records, a settings page, an auth flow, a
   metrics dashboard), start from the matching pattern in `@lumen/patterns`
   and adapt its props — don't rebuild the page shape from scratch.
4. If a screen needs something that doesn't exist in `@lumen/ui` or
   `@lumen/patterns`, say so explicitly rather than silently inventing a
   one-off component, and suggest it be added upstream to the design system
   repo instead.
5. Never restyle a Lumen component with ad-hoc classes that override its
   token-based colors/spacing — pass a documented variant/prop instead, or
   flag that the variant is missing.
```

The command is in `@lumen/ui` 1.6.0 and later. With an older version, tell the
agent to search `node_modules/@lumen/ui/component-registry.json` and
`node_modules/@lumen/tokens/dist/token-map.json` for one name, and not to open
them whole. More ways to spend less are on the
[Use fewer AI tokens](https://iuixd.github.io/Lumen-AI-DS/?path=/docs/use-fewer-ai-tokens--docs)
page.

## 4. Keep it current

When `@lumen/*` releases a new version (see the design system repo's
`docs/versioning-and-releases.md`), bump the dependency in this repo and
skim the changeset notes for breaking changes before re-running Claude Code
against affected screens.
