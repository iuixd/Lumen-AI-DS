# Usage Guidelines

## Installing the design system in a product repo

```bash
pnpm add @lumen/tokens @lumen/ui @lumen/patterns
```

Lumen is consumed as pnpm Git dependencies until it is published to a
registry. The root README's "Use Lumen in a product application" quick start
is the single, CI-verified setup; `examples/react-vite` is a working copy of
it. The essentials:

## Wiring up Tailwind

```js
// tailwind.config.cjs in the consuming app
module.exports = {
  presets: [require("@lumen/ui/tailwind-preset")],
  content: [
    "./src/**/*.{ts,tsx}",
    "./node_modules/@lumen/ui/src/**/*.{ts,tsx}",
    "!./node_modules/@lumen/ui/src/**/*.{test,stories}.{ts,tsx}"
  ]
};
```

Import Lumen's styles once, in the CSS entry, before the Tailwind directives:

```css
@import "@lumen/ui/fonts.css";
@import "@lumen/tokens/css";
@import "@lumen/ui/shadcn.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

Use `@lumen/ui/tailwind-preset`, not `@lumen/tokens/tailwind-preset` alone:
the token preset lacks the theme keys shadcn-sourced components such as Card
and Input use, so they would render unstyled.

## The one rule

**If a component, token, or pattern already exists in this design system,
use it. Do not create a parallel implementation in the product repo.**
This applies to Claude Code, human engineers, and any other tool generating
UI for a Lumen product. See `/CLAUDE.md` for the machine-readable version of
this rule.

## AI coding agents

Lumen is an AI-ready design system. An agent in a product repository reads
`node_modules/@lumen/ui/llms.txt` first, then looks up each component's
props in `@lumen/ui/component-registry.json` and each token in
`@lumen/tokens/token-map.json`. These files match the installed version and
are generated from source. Add the snippet in `docs/claude-code-integration.md`
to the product's `CLAUDE.md`, and see the root README's "AI-ready design system" section.

## Choosing what to reach for

- Need a button, input, badge, avatar, tab, tooltip? → `@lumen/ui` primitive.
- Need a card, modal, table, pagination, form field, toast, empty state? →
  `@lumen/ui` composite.
- Need page structure (max-width container, flex/grid rhythm, the app
  sidebar shell)? → `@lumen/ui` layout primitive.
- Need a whole screen shape (CRUD list, settings, auth, dashboard)? →
  `@lumen/patterns`, adapted with your data.
- None of the above fit? Propose a new component (see CONTRIBUTING.md)
  instead of writing one-off markup in the product repo.

## Theming

All color usage in components goes through semantic CSS variables
(`--color-background-default`, `--color-text-title`, `--color-brand-default`,
etc.), never raw hex or primitive scale values directly in component code.
Dark mode is enabled by setting `data-theme="dark"` on `<html>` or any
ancestor element — no component code changes required.

## Versioning

This repo is released with [Changesets](https://github.com/changesets/changesets).
See `docs/versioning-and-releases.md`.
