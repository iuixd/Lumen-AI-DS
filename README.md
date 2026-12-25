# Lumen AI Design System

Lumen is the shared design language and implementation system for Lumen products, and an **AI-ready design system**: every release describes itself in machine-readable files that coding agents and design generators can read and apply, not just people. It provides design tokens, framework-agnostic component specifications, layout primitives, and reusable enterprise application patterns. Lumen is React-only: `@lumen/ui` and `@lumen/patterns` implement the framework-neutral component contracts.

[![CI](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/ci.yml)
[![Storybook deployment](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml/badge.svg)](https://github.com/iuixd/Lumen-AI-DS/actions/workflows/deploy-storybook.yml)

[View Storybook](https://iuixd.github.io/Lumen-AI-DS/) · [AI-ready](#ai-ready-design-system) · [Usage guide](docs/usage-guidelines.md) · [Figma synchronization](docs/figma-sync.md) · [Contributing](CONTRIBUTING.md) · [Changelog](docs/changelog.md)

> **Status:** Component families are Experimental until their documented Stable gates are evidenced. Package versions are independent release coordinates and do not imply component maturity; see the [support matrix](docs/component-support-matrix.md).

## What do you want to do?

**🟢 Build an app with Lumen**<br>
You add Lumen to your own project. You do not clone this repository.<br>
→ **[Start here: 6 steps](#build-an-app-with-lumen)**

**🛠️ Change Lumen itself**<br>
You edit Lumen's tokens, components, or documentation. You clone this repository.<br>
→ [Go to the contributing guide](CONTRIBUTING.md)

Only looking? Open [Storybook](https://iuixd.github.io/Lumen-AI-DS/) to see every
component, or find [guides by role](#guides-by-role).

<!-- Keeps older links to this section working. -->

<a id="use-lumen-in-a-product-application"></a>

## Build an app with Lumen

**How it works:** you install Lumen's packages in your app, Tailwind CSS
generates the styles, and you import components from `@lumen/ui`.

**You need:** Node.js 22 with Corepack, and React 18 or later. Lumen uses
Tailwind CSS 3.4. Tailwind CSS 4 is not supported yet.

### 1. Create a React app

If you already have a React and Vite app, open its folder and go to step 2. Use
Vite 6. Vite 5 has known security problems with no fix available, and Lumen does
not build with Vite 8 yet.

```bash
corepack pnpm create vite@6 my-app --template react-ts
cd my-app
```

Then **open the `my-app` folder in your editor**, not the folder above it. Every
file in the next steps goes inside `my-app`.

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

Create both files inside `my-app`, in the same folder as `package.json`:

```text
my-app/
├── index.html
├── package.json
├── postcss.config.cjs     ← new
├── tailwind.config.cjs    ← new
└── src/
    ├── App.tsx
    └── index.css
```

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

**If you later see** `Cannot find module 'tailwindcss'`, these files are probably in
the folder above `my-app`. Move them into `my-app` and start the app again.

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

| Package             | Contents                                                                                                                                                                                                                      | Current delivery model                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `@lumen/tokens`     | Color, typography, spacing, radius, motion, and a partial shadow/elevation tier. Generated CSS variables, a Tailwind preset, and typed TypeScript exports.                                                                    | Built output consumed from this repository      |
| `@lumen/ui`         | React, TypeScript, and Tailwind primitives, composite components, and layout primitives. Lumen's React framework package — see [Architecture](#architecture).                                                                 | TypeScript source consumed from this repository |
| `@lumen/patterns`   | Composed enterprise screens built from `@lumen/ui`, including CRUD, settings, authentication, dashboard, enterprise-login, and data-extraction-onboarding patterns.                                                           | TypeScript source consumed from this repository |
| `@lumen/create-app` | Private CLI scaffolder (`pnpm create:react`) generating a React + Vite app under `apps/<name>`, wired to the packages above via `workspace:*` — see [Create a React application](CONTRIBUTING.md#create-a-react-application). | Private; never published                        |
| `@lumen/storybook`  | Interactive component and pattern documentation with controls, usage code, themes, and accessibility tooling.                                                                                                                 | Private; deployed as static documentation       |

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

Read [CONTRIBUTING.md](CONTRIBUTING.md) to set up the repository and before changing tokens, components, patterns, or Storybook. Every component change must include its typed API, semantic-token styling, accessibility behavior, tests, Storybook documentation, and a Changeset when a published package is affected.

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
| Engineers                 | [Usage guide](docs/usage-guidelines.md), Storybook Docs, and [Build an app with Lumen](#build-an-app-with-lumen)                                              |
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
