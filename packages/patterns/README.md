# @lumen/patterns

Composed enterprise-SaaS screen patterns built entirely from `@lumen/ui`:
`CrudListPage`, `SettingsPage`, `AuthForm`, `DashboardPage`,
`EnterpriseLoginPage`, `DataExtractionOnboardingPage`.

These are reference implementations meant to be imported and adapted with
your own data — not a component library. Every pattern is "call the prop,
don't fake a backend": data fetching, submission, and navigation are all
caller-supplied callbacks/props, not built-in network calls. See
`docs/enterprise-patterns.md` at the repo root for when to use each one and
the required loading/empty/error states for any list or detail screen.

## Installation

Set up `@lumen/ui` first by following the root README's "Use Lumen in a
product application" quick start, then add `@lumen/patterns` as a Git
dependency at the same tag or commit (`&path:packages/patterns`).
`@lumen/ui` and `@lumen/tokens` are peer dependencies. Add the patterns source
to your Tailwind `content`, as you did for `@lumen/ui`, so pattern classes are
generated:

```js
("./node_modules/@lumen/patterns/src/**/*.{ts,tsx}",
  "!./node_modules/@lumen/patterns/src/**/*.{test,stories}.{ts,tsx}");
```

```tsx
import { DashboardPage } from "@lumen/patterns";
```

React-only, like the rest of Lumen.

## AI-ready

Patterns are listed in `@lumen/ui/llms.txt`, the entry point AI coding agents
read before generating UI. Each pattern composes `@lumen/ui` components
whose props and token dependencies are in `@lumen/ui/component-registry.json`.
See the root README's "AI-ready design system" section.

## Storybook

`pnpm storybook` from the repo root includes MDX pages and stories for
every pattern in this package.
