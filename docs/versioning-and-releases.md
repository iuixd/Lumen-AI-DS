# Versioning & Releases

`docs/release-process.md` is the authoritative release process (principles,
roles, release channels, quality gates, the Patch/Minor/Major stages). This
page is the concrete "how it actually works in this repo" reference beneath
it: the real commands, this repo's no-publish/git-dependency distribution
model, and its tag-naming convention — detail the process doc doesn't cover.

This repo uses [Changesets](https://github.com/changesets/changesets) so that
the three shipped packages — `@lumen/tokens`, `@lumen/ui`, and
`@lumen/patterns` — can be versioned independently but released together when they change together.
`@lumen/storybook` and `@lumen/create-app` are private packages. The generated
`docs/component-support-matrix.md` records current versions directly from
package manifests.

Package versions and component maturity are independent. A package at 1.0.0
may contain Experimental components; a component becomes Stable only after
the maturity gates in `docs/component-specifications.md` are evidenced.

## Making a change

```bash
pnpm changeset          # describe what changed and pick a semver bump
git add .changeset
git commit -m "feat(ui): add DatePicker"
```

- **patch** — bug fix, visual fix that doesn't change the API.
- **minor** — new component, new variant, new pattern, backward-compatible.
- **major** — removed/renamed prop, removed component, token renamed or
  removed, any change that requires consuming apps to touch their code.

## Releasing

There is no npm publish step — `@lumen/*` packages are consumed as a git
dependency (see root README "Consuming this repo"), not published to a
registry. CI (`.github/workflows/release.yml`) runs `changeset version` on
merges to `main` once changesets have accumulated, opening a "Version
Packages" PR that bumps `package.json` versions and changelogs. A maintainer
reviews and merges that PR, then tags the resulting commit (e.g.
`git tag ui-v0.2.0 && git push origin ui-v0.2.0`) so product repos have a
stable ref to pin.

The `version-packages` script also rebuilds `@lumen/tokens` (its
`dist/token-map.json` records the package version) and then regenerates
`packages/ui/component-registry.json`, both `llms.txt` files, and
`docs/component-support-matrix.md` after Changesets updates package versions.
Keep that generation in the script, tokens first: the registry build reads the
token output, and CI validates every generated file on every PR.

If enough product teams end up consuming this that git-dependency installs
become a bottleneck (slow installs, no lockfile integrity hashes, awkward
private-repo auth for CI), revisit publishing to a private registry (GitHub
Packages is the natural choice given the repo already lives on GitHub) — that
just means adding a publish step back into `release.yml` and an
`NPM_TOKEN`/`GITHUB_TOKEN`-scoped secret; the changesets flow itself doesn't
change.

## Package builds and packed output

Each shipped package has two shapes:

- **Source shape (Git and workspace installs).** `exports` points at
  `src/` for `@lumen/ui` and `@lumen/patterns`, so a product installing from
  Git, or a workspace package, needs no build step. pnpm applies each
  package's `files` list to Git installs, so tests, stories, MDX docs, and
  `@lumen/ui`'s `src/icons/svg` sources are not downloaded. `@lumen/tokens`
  always resolves to its committed `dist/`.
- **Packed shape (tarballs from `pnpm pack`, and any future registry
  publish).** `publishConfig` replaces `main`, `types`, and `exports` with
  `dist/` targets: ESM JavaScript, `.d.ts` declarations, declaration maps,
  and source maps, one file per source module. `src/` ships alongside so the
  maps resolve. Git installs ignore `publishConfig`.

| Command                        | What it does                                                                                                                                                                                                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corepack pnpm build:packages` | Builds `tokens` (its generator), then `ui` and `patterns` with `scripts/build-package.mjs` (`tsc -p tsconfig.build.json`, copies runtime CSS, the Tailwind preset, and SVG assets, and makes relative specifiers explicit, such as `./Button.js`).                                                                  |
| `corepack pnpm pack:check`     | Runs `build:packages`, packs each package, and checks the tarball: no `workspace:` ranges, every entry point present and compiled, no tests or stories, every import, asset, and source-map source present, publint clean, and attw (`esm-only` profile) clean for JavaScript entry points. CI runs it on every PR. |

`sideEffects` is `["**/*.css"]` for `@lumen/tokens` and `@lumen/ui`, so
bundlers keep CSS imports while tree-shaking JavaScript, and `false` for
`@lumen/patterns`. The packages are ESM only. `"use client"` directives are
not yet applied consistently. P1.03 adds them with a Next.js consumer test.

## Propagating updates to consuming products

1. A release lands on `main`, the Version Packages PR is merged, and the
   commit is tagged (see above).
2. Each product repo bumps its `@lumen/*` git dependency to the new tag —
   either manually, via a Renovate/Dependabot git-ref rule, or via a
   scheduled Claude Code task that opens a PR bumping the ref and running the
   product's test suite against it.
3. Breaking (major) changes must ship with a migration note in the
   changeset body; product teams should not discover a breaking change only
   from a failed build.

## Deprecating a component or token

Mark it `@deprecated` in a JSDoc comment with a pointer to its replacement at
least one minor version before removal, so `tsc`/editor tooling surfaces the
warning across every consuming repo.
