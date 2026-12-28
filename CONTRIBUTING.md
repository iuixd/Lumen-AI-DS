# Contributing

This guide is for people who change Lumen itself. To use Lumen in your own app,
see [Build an app with Lumen](README.md#build-an-app-with-lumen) in the README.

## Work on Lumen-AI-Design-System

Set up a local copy of the repository to change Lumen's tokens, components, or
documentation.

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

Open `http://localhost:6006/?path=/docs/introduction--docs`. Check that your component renders and its
controls work.

## Create a React application

For developing a product application and the design system together in this monorepo, use the
**pnpm workspace integration model**: a generated app lives under `apps/<name>` as a real
member of this repository's pnpm workspace, consuming `@lumen/tokens`, `@lumen/ui`, and (optionally)
`@lumen/patterns` as `workspace:*` dependencies — no Git-dependency pinning, no publish step.

### Create the app

From the root of your local copy of Lumen:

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
  [Build an app with Lumen](README.md#build-an-app-with-lumen) instead.

<details>
<summary>Non-interactive / scripted usage</summary>

Skip the prompts with flags, e.g. for CI or scripting:

```bash
corepack pnpm create:react -- --name my-app --patterns --no-install
```

</details>

## Before adding a new component

1. Search `packages/ui/src/{primitives,composite,layout}` and
   `packages/patterns/src` — extend an existing component with a variant or
   prop before adding a new one.
2. Confirm it maps to something in the Figma library (`docs/figma-sync.md`).
   If it's net-new in Figma too, get design sign-off before coding it.
3. Open an issue or discussion describing the API you're proposing
   (props, variants) before implementing, for anything non-trivial.

## Component checklist

- [ ] Named to match its Figma component set (see `docs/figma-sync.md`)
- [ ] Styled only with semantic tokens / `@lumen/tokens` Tailwind classes —
      no hardcoded hex, px, or arbitrary shadow values
- [ ] TypeScript props interface exported alongside the component
- [ ] Keyboard-operable; focus-visible states use `--color-border-focus`
- [ ] Passes the accessibility baseline in `docs/accessibility.md`
- [ ] Exported from the package's `src/index.ts`
- [ ] Added to the relevant `docs/` page if it introduces a new pattern
- [ ] Unit test covering its variants and key interaction states
      (colocated as `Component.test.tsx`; see existing tests for the pattern)
- [ ] Storybook story with controls for every variant/prop, `tags: ["autodocs"]`
      (colocated as `Component.stories.tsx`; see existing stories for the pattern —
      patterns in `packages/patterns` also get a paired `Component.mdx` doc page)
- [ ] AI-ready files regenerated (`pnpm build`, then `pnpm registry:build`)
      and `pnpm conformance` passing, so the component registry, `llms.txt`,
      and token map describe the change (see `CLAUDE.md` "Keeping Lumen
      AI-ready")
- [ ] Changeset added (`pnpm changeset`)

## Commit / PR conventions

- One logical change per PR; include the Changeset in the same PR.
- PR description should state: what Figma component/token this maps to (if
  any), and what's a deliberate engineering decision vs. a value pulled
  directly from Figma (see the "Known gaps" pattern used in `docs/figma-sync.md`).
- Run `pnpm verify` before you push. It runs the main CI checks on your
  computer (see `docs/development-guidelines.md` §25).
- CI (`.github/workflows/ci.yml`) must pass: build, typecheck, test, lint.

## Reporting a design/code mismatch

If you notice this repo's tokens or components have drifted from the live
Figma file, open an issue tagged `figma-sync` rather than silently patching
values — token changes ripple through every consuming product.
