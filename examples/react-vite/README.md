# Lumen React + Vite example

A minimal product application that consumes Lumen exactly as a separate
repository would: `@lumen/tokens` and `@lumen/ui` as pnpm Git dependencies,
`@lumen/ui/tailwind-preset`, and Lumen's styles imported from `src/index.css`.
It is the working copy of the root README's "Use Lumen in a product
application" quick start.

## AI-ready

After `pnpm install`, `node_modules/@lumen/ui/llms.txt` describes the
installed Lumen version for AI coding agents: rules, every component, and
links to the component registry and token map. Point your agent at it with
the snippet in the repository's `docs/claude-code-integration.md`.

## Use it

Copy this folder **outside** the Lumen repository (inside it, pnpm treats the
folder as part of Lumen's own workspace), then:

```bash
# Replace `main` in package.json with a tag or commit SHA for real use.
corepack pnpm install
corepack pnpm dev
```

`pnpm-workspace.yaml` only approves esbuild's install script, which pnpm 11
blocks by default and Vite needs.

## How it is verified

`scripts/react-consumer-smoke.mjs` copies this folder to a temporary
directory, points the `@lumen/*` dependencies at one commit, then installs,
type-checks, builds, server-renders `App`, and checks that the built CSS
contains the token variables, bridge variables, and component classes the
rendered markup uses. `.github/workflows/react-consumer.yml` runs it on Linux
and Windows for every change to the tokens, UI, or this example:

```bash
node scripts/react-consumer-smoke.mjs                 # committed HEAD of this checkout
node scripts/react-consumer-smoke.mjs --source github:iuixd/Lumen-AI-DS#<sha>
```

The server render proves the components render without errors and emit the
expected markup; it is not a visual check. Browser and visual-regression
coverage is planned in P1.08.
