# Lumen AI Design System

Lumen is the shared design language and implementation system for Lumen products, and an **AI-ready design system**: every release describes itself in machine-readable files that coding agents and design generators can read and apply, not just people. It provides design tokens, framework-agnostic component specifications, layout primitives, and reusable enterprise application patterns. Lumen is React-only: `@lumen/ui` and `@lumen/patterns` implement the framework-neutral component contracts.

[![CI](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml)
[![Storybook deployment](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml)

[View Storybook](https://iuixd.github.io/Lumen-AI-DS/) · [AI-ready](#ai-ready-design-system) · [Usage guide](docs/usage-guidelines.md) · [Figma synchronization](docs/figma-sync.md) · [Contributing](CONTRIBUTING.md) · [Changelog](docs/changelog.md)

> **Status:** Component families are Experimental until their documented Stable gates are evidenced. Package versions are independent release coordinates and do not imply component maturity; see the [support matrix](docs/component-support-matrix.md).

## Start here

Choose what you want to do:

| I want to…                             | Follow                                                                    | Clone this repository? |
| -------------------------------------- | ------------------------------------------------------------------------- | ---------------------- |
| **Build an app with Lumen**            | [Use Lumen in a product application](#use-lumen-in-a-product-application) | No                     |
| Change Lumen itself                    | [Work on Lumen-AI-Design-System](#work-on-lumen-ai-design-system)         | Yes                    |
| Build an app and change Lumen together | [Create a React application](#create-a-react-application)                 | Yes                    |

Most people need the first one. To look at the components before you install
anything, open [Storybook](https://iuixd.github.io/Lumen-AI-DS/). For guides by
role, see [Documentation](#documentation).

## Use Lumen in a product application

**How it works:** you install Lumen's packages in your app, Tailwind CSS
generates the styles, and you import components from `@lumen/ui`. You do not
need to clone this repository.

**You need:** Node.js 22 with Corepack, and React 18 or later. Lumen uses
Tailwind CSS 3.4. Tailwind CSS 4 is not supported yet.

### 1. Create a React app

Skip this step if you already have a React and Vite app.

```bash
corepack pnpm create vite@5 my-app --template react-ts
cd my-app
```

### 2. Install Lumen

Run both commands in your app's folder:

```bash
corepack pnpm add -D --allow-build=esbuild tailwindcss@3.4 postcss autoprefixer
corepack pnpm add https://github.com/iuixd/Lumen-AI-DS/releases/download/tokens-v1.2.0/lumen-tokens-1.2.0.tgz https://github.com/iuixd/Lumen-AI-DS/releases/download/ui-v1.2.0/lumen-ui-1.2.0.tgz
```

The links install version 1.2.0. For a newer version, copy the `.tgz` links from
the [releases page](https://github.com/iuixd/Lumen-AI-DS/releases). Do not run
`pnpm add @lumen/ui`, because Lumen is not on the npm registry.

### 3. Add two config files

Create both files next to `package.json`.

`postcss.config.cjs`:

```js
module.exports = {
  plugins: { tailwindcss: {}, autoprefixer: {} }
};
```

`tailwind.config.cjs`:

```js
module.exports = {
  presets: [require("@lumen/ui/tailwind-preset")],
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/@lumen/ui/src/**/*.{ts,tsx}",
    "!./node_modules/@lumen/ui/src/**/*.{test,stories}.{ts,tsx}"
  ]
};
```

### 4. Add the styles

Replace everything in `src/index.css` with these lines, in this order. In an
existing app, put them at the top of the file instead.

```css
@import "@lumen/ui/fonts.css";
@import "@lumen/tokens/css";
@import "@lumen/ui/shadcn.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

### 5. Show a component

Replace everything in `src/App.tsx`:

```tsx
import { Button, Card, CardContent, CardHeader, CardTitle } from "@lumen/ui";

export default function App() {
  return (
    <main className="min-h-screen bg-background p-6">
      <Card>
        <CardHeader>
          <CardTitle>Your first Lumen screen</CardTitle>
        </CardHeader>
        <CardContent>
          <Button>Get started</Button>
        </CardContent>
      </Card>
    </main>
  );
}
```

Start the app, then open the address it prints:

```bash
corepack pnpm dev
```

**You should now see** a card titled "Your first Lumen screen" with a red **Get
started** button. If it has no styling, check steps 3 and 4, then restart the
app.

### 6. Switch to the dark theme

In `index.html`, add `data-theme="dark"` to the `<html>` tag:

```html
<html lang="en" data-theme="dark"></html>
```

**You should now see** a dark page and card. Setup is complete.

### Next steps

- Find components and copy their code in
  [Storybook](https://iuixd.github.io/Lumen-AI-DS/).
- Read the [usage guide](docs/usage-guidelines.md) before you extend a component.
- Help AI coding agents use Lumen correctly: see
  [AI-ready design system](#ai-ready-design-system).

### Optional setup

You do not need any of these to get started.

- **Ready-made screens:** install `@lumen/patterns` from its own `.tgz` link on
  the releases page. Its version number differs from the other packages. Then add
  `"./node_modules/@lumen/patterns/src/**/*.{ts,tsx}"` and
  `"!./node_modules/@lumen/patterns/src/**/*.{test,stories}.{ts,tsx}"` to
  `content` in `tailwind.config.cjs`.
- **Forms:** to use `Form`, also install `react-hook-form`, in the range
  `@lumen/ui` depends on.
- **Next.js:** add `transpilePackages: ["@lumen/ui", "@lumen/patterns"]` to
  `next.config.js`. CI does not cover Next.js yet.
- **Unreleased changes:** install a Git commit with
  `"github:iuixd/Lumen-AI-DS#<commit>&path:packages/tokens"` and
  `&path:packages/ui`. This works only with pnpm. It installs TypeScript source,
  so also install `@types/node` and add `"node"` to `compilerOptions.types`.
- **Verify a download:** each release has a SHA-256 checksum and a build
  attestation. Run
  `gh attestation verify lumen-ui-1.2.0.tgz --repo iuixd/Lumen-AI-DS`.
- **Working example:** [`examples/react-vite`](examples/react-vite) uses the same
  configuration. CI installs and builds it on Linux and Windows.

## Explore the system

The deployed Storybook is the fastest way to inspect what Lumen provides and decide whether an existing component or pattern meets a product need.

[Open Lumen Storybook →](https://iuixd.github.io/Lumen-AI-DS/)

Use Storybook to:

- review component appearance and behavior
- explore supported props, variants, sizes, and states
- switch between Light and Dark themes
- inspect usage examples and generated JSX
- review accessibility guidance
- browse composed enterprise application patterns

## AI-ready design system

Lumen is built to be read by AI coding agents and design generators as
reliably as by people. Each release ships machine-readable descriptions of
itself, generated from source and checked in CI, so an agent applies the
installed version instead of guessing from examples.

| File                                                                                         | What an agent learns                                                                                                                                                               |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node_modules/@lumen/ui/llms.txt` ([web copy](https://iuixd.github.io/Lumen-AI-DS/llms.txt)) | Where to start: the rules for using Lumen, links to the files below, and every component with its Storybook page.                                                                  |
| `@lumen/ui/component-registry.json`                                                          | Every component family: its import, each export's props (types with allowed values, defaults, deprecations), the element it renders, and the design tokens its styles use.         |
| `@lumen/patterns/pattern-registry.json`                                                      | Every page pattern: its import, props, the component families it composes, the tokens its styles use, and its Storybook page.                                                      |
| `@lumen/tokens/token-map.json`                                                               | Every design token: its CSS variable, light and dark values, and the Tailwind classes that apply it, including which spacing classes are Lumen tokens and which are core Tailwind. |
| `@lumen/tokens/dtcg/lumen.resolver.json`                                                     | The same tokens in the DTCG 2025.10 format, for design tools and token pipelines, with light and dark themes and desktop, tablet, and mobile viewports.                            |
| [Storybook `index.json`](https://iuixd.github.io/Lumen-AI-DS/index.json)                     | Every story, for rendered examples.                                                                                                                                                |

These files are generated, never hand-written: props come from the TypeScript
source, token dependencies from the compiled styles. `corepack pnpm
conformance` fails when the registry is stale, a registered export is wrong,
a component references a token that does not exist, or the DTCG export
disagrees with the CSS. To point your agents
at them, copy the [Claude Code snippet](docs/claude-code-integration.md) into
your product's `CLAUDE.md`. [registry/README.md](registry/README.md) explains
how each field is produced.

Not yet machine-readable: written usage guidance and examples for most
components, and automated checks on AI-generated product code. Both are on
the [roadmap](docs/roadmap.md).

## What is included

| Package             | Contents                                                                                                                                                                                                       | Current delivery model                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `@lumen/tokens`     | Color, typography, spacing, radius, motion, and a partial shadow/elevation tier. Generated CSS variables, a Tailwind preset, and typed TypeScript exports.                                                     | Built output consumed from this repository      |
| `@lumen/ui`         | React, TypeScript, and Tailwind primitives, composite components, and layout primitives. Lumen's React framework package — see [Architecture](#architecture).                                                  | TypeScript source consumed from this repository |
| `@lumen/patterns`   | Composed enterprise screens built from `@lumen/ui`, including CRUD, settings, authentication, dashboard, enterprise-login, and data-extraction-onboarding patterns.                                            | TypeScript source consumed from this repository |
| `@lumen/create-app` | Private CLI scaffolder (`pnpm create:react`) generating a React + Vite app under `apps/<name>`, wired to the packages above via `workspace:*` — see [Create a React application](#create-a-react-application). | Private; never published                        |
| `@lumen/storybook`  | Interactive component and pattern documentation with controls, usage code, themes, and accessibility tooling.                                                                                                  | Private; deployed as static documentation       |

The generated [component support matrix](docs/component-support-matrix.md)
is the current source for package versions, maturity, and evidence status.
Angular and Web Components packages were removed on 2026-12-23 because no
product consumed them; see [docs/roadmap.md](docs/roadmap.md) for how another
framework would be added on demand.

Lumen's shadow/elevation token tier is partial — real, Figma-sourced component shadows (button, menu, toast) plus one generic `elevation.sm` step exist, but a full generic elevation scale doesn't yet. See [Figma synchronization](docs/figma-sync.md) for verified sources and provisional areas.

## Architecture

Lumen keeps a framework-neutral design-system core with React as its only framework package, so React components implement the contract rather than define it:

```text
Approved Figma source
        ↓
  @lumen/tokens                  (framework-agnostic: CSS variables,
        ↓                          Tailwind preset, typed exports)
Framework-agnostic foundations
  and component specifications   (docs/component-specifications.md —
        ↓                          the component contract itself)
React implementation             → @lumen/ui, @lumen/patterns
        ↓
Product applications

Tokens + React packages → Storybook
```

`@lumen/ui` and `@lumen/patterns` are Lumen's reference implementation, not the definition of a Lumen component — `docs/component-specifications.md` is. The standard Button contract is synchronized from the current Figma component set `1174:1349`; see [docs/component-specifications.md](docs/component-specifications.md) §5 and [docs/figma-sync.md](docs/figma-sync.md). See [docs/component-architecture.md](docs/component-architecture.md) §0 for the full layer diagram and rationale.

The canonical design foundation is **Lumen AI Design System**, page **Design Tokens**. Source identifiers and the authority hierarchy are maintained in [docs/figma-source.md](docs/figma-source.md).

## Work on Lumen-AI-Design-System

Follow this section only if you want to change Lumen's tokens, components, or
documentation. To build an app, see
[Use Lumen in a product application](#use-lumen-in-a-product-application).

### Prerequisites

- Node.js 22.16.0 (pinned in `.node-version`)
- pnpm 11.20.0, selected through Corepack

Confirm the repository package-manager version:

```bash
corepack pnpm --version
```

The result must be `11.20.0`. A global `pnpm` installation is neither required nor recommended.

This pin is checked weekly by Renovate (`renovate.json`, scoped only to the
`packageManager` field — it never touches `dependencies`/`devDependencies`)
and proposed as a PR when a new stable pnpm release has been out for a few
days; it's never bumped automatically without CI passing and a human
merging.

Dependency installation is explicit: `verifyDepsBeforeRun: false` prevents
`pnpm run` and `pnpm exec` from silently launching an install when workspace
state is stale. Run the frozen install below after cloning or changing
dependencies, then use root scripts through Corepack. Root scripts that invoke
pnpm recursively also route through Corepack.

### Set up the repository

Clone the repository and enter its root directory:

```bash
git clone https://github.com/iuixd/Lumen-AI-DS.git
cd Lumen-AI-DS
```

Install dependencies:

```bash
corepack pnpm install --frozen-lockfile
```

Check the toolchain:

```bash
corepack pnpm toolchain:verify
```

If verification fails, use the Node version from `.node-version`, confirm
Corepack is available, and rerun `corepack pnpm install --frozen-lockfile`.
Do not work around the failure by installing an unpinned global pnpm.

Run the repository quality checks:

```bash
corepack pnpm run lint
corepack pnpm run typecheck
corepack pnpm run test
corepack pnpm --filter @lumen/tokens build
corepack pnpm --filter @lumen/storybook build-storybook
```

`typecheck` and `test` are scoped to `./packages/**` (not a blanket recursive run) so that
generated apps under `apps/*` — see [Create a React application](#create-a-react-application)
below — never get silently picked up by the repository's own root commands.

Start Storybook locally:

```bash
corepack pnpm --filter @lumen/storybook storybook
```

Open `http://localhost:6006/?path=/docs/introduction--docs`.

## Create a React application

For developing a product application and the design system together in this monorepo, use the
**pnpm workspace integration model** instead: a generated app lives under `apps/<name>` as a real
member of this repository's pnpm workspace, consuming `@lumen/tokens`, `@lumen/ui`, and (optionally)
`@lumen/patterns` as `workspace:*` dependencies — no Git-dependency pinning, no publish step.

### Create the app

```bash
corepack pnpm install
corepack pnpm --filter @lumen/create-app build
corepack pnpm create:react
```

Answer the three prompts — project name (default `lumen-ai-saas`), whether to include
`@lumen/patterns`, and whether to install dependencies now — then run the generated app:

```bash
cd apps/<name>
corepack pnpm dev
```

### What you get

- The app is created under `apps/<name>` — never committed by default; generate a throwaway app
  locally whenever you need one.
- It uses local `workspace:*` dependencies, linked via pnpm symlinks, not copied.
- Changes to any package under `packages/` (tokens, ui, patterns) are available in the generated
  app immediately — no build or reinstall step.
- A working demo shell: a sign-in screen, then an AI workspace with mocked responses
  (`src/mock-ai.ts`), so the app runs with no backend or API key. With `@lumen/patterns` the
  sign-in is `EnterpriseLoginPage`; without it, a form built from `@lumen/ui`.
- Installation is always managed from the repository root, even when prompted from inside the
  generated app's directory.
- This setup is intended for developing the product and the design system together, side by side,
  in one repository — for consuming Lumen from a separate product repository, see
  [Use Lumen in a product application](#use-lumen-in-a-product-application) above instead.

<details>
<summary>Non-interactive / scripted usage</summary>

Skip the prompts with flags, e.g. for CI or scripting:

```bash
corepack pnpm create:react -- --name my-app --patterns --no-install
```

</details>

## Design and Figma workflow

Figma is the canonical design source for approved foundations and components. Code changes sourced from Figma must follow the scope recorded under `[Unreleased]` in [docs/changelog.md](docs/changelog.md).

Before changing tokens or components:

1. Confirm the exact source in [docs/figma-source.md](docs/figma-source.md).
2. Review known drift and provisional areas in [docs/figma-sync.md](docs/figma-sync.md).
3. Reuse or extend an existing component before proposing a new one.
4. Validate the result in Storybook and against the accessibility baseline.

## Accessibility and quality

Lumen targets WCAG 2.2 Level AA as documented in [docs/accessibility.md](docs/accessibility.md). This is a design and engineering target, not a blanket conformance claim: component-specific automated and manual evidence remains pending unless the registry explicitly marks it verified.

Pull requests are expected to pass:

- lint and TypeScript validation
- unit and interaction tests
- token and package builds
- production Storybook build
- affected accessibility checks
- Figma and visual review when the change is design-sourced

See the [quality checklist](docs/quality-checklist.md) for the complete release gate.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing tokens, components, patterns, or Storybook. Every component change must include its typed API, semantic-token styling, accessibility behavior, tests, Storybook documentation, and a Changeset when a published package is affected.

Use one logical change per pull request. Do not silently patch Figma drift or introduce a duplicate component.

## Releases and migration

Changesets record package release impact. The release workflow creates or updates a **Version Packages** pull request; merging that pull request updates versions and package changelogs. Product applications then adopt an approved tag or commit deliberately.

- [Versioning and releases](docs/versioning-and-releases.md)
- [Release process](docs/release-process.md)
- [Project changelog and Figma synchronization scope](docs/changelog.md)
- [Roadmap](docs/roadmap.md)

## Documentation

The `docs/` directory is the authoritative knowledge base. Key references include:

- [Project governance](docs/project-governance.md)
- [Design tokens](docs/design-tokens.md)
- [Component architecture](docs/component-architecture.md)
- [Component specifications](docs/component-specifications.md)
- [Enterprise patterns](docs/enterprise-patterns.md)
- [Storybook guidelines](docs/storybook-guidelines.md)
- [GitHub workflow](docs/github-workflow.md)
- [Claude Code integration](docs/claude-code-integration.md)

### Guides by role

| Audience                  | Recommended starting point                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product and delivery      | [Storybook](https://iuixd.github.io/Lumen-AI-DS/) and the [roadmap](docs/roadmap.md)                                                                          |
| Designers                 | [Figma source](docs/figma-source.md), [design tokens](docs/design-tokens.md), and [design review](docs/design-review.md)                                      |
| Engineers                 | [Usage guide](docs/usage-guidelines.md), Storybook Docs, and [Use Lumen in a product application](#use-lumen-in-a-product-application)                        |
| Architects                | [Component architecture](docs/component-architecture.md), [project governance](docs/project-governance.md), and [versioning](docs/versioning-and-releases.md) |
| Accessibility specialists | [Accessibility requirements](docs/accessibility.md) and Storybook accessibility checks                                                                        |
| Contributors              | [Contributing guide](CONTRIBUTING.md) and [development guidelines](docs/development-guidelines.md)                                                            |
| AI-assisted teams         | [AI-ready design system](#ai-ready-design-system) and [Claude Code integration](docs/claude-code-integration.md)                                              |

## Support and ownership

- Report implementation defects through [GitHub Issues](https://github.com/iuixd/Lumen-AI-DS/issues).
- Report design-to-code drift with the `figma-sync` label and include the exact Figma node.
- Use a pull request for reviewed code changes and follow the repository contribution checklist.
- Do not disclose credentials, private product information, or security-sensitive findings in public issues.

## License

Licensed under the [Apache License, Version 2.0](LICENSE). You may use, modify, and redistribute this repository's contents under the terms of that license, including its NOTICE and attribution requirements.
