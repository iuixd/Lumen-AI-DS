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

### Keep the peer ranges current

`@lumen/ui` declares `@lumen/tokens` as a peer dependency, and
`@lumen/patterns` declares both. When a change makes one package use something
new in another, such as a new token, component, or prop, raise the minimum
version in `peerDependencies` to the release that adds it. Otherwise a product
can update one package alone and lose styles without a warning. Raise it before
merging the Version Packages PR that releases that version, so both go out
together.

## Releasing

There is no npm publish step: the `@lumen` scope is not published to a
registry. Each released version is a GitHub Release with a tarball instead
(see root README "Build an app with Lumen"). CI
(`.github/workflows/release.yml`) runs `changeset version` on merges to `main`
once changesets have accumulated, opening a "Version Packages" PR that bumps
`package.json` versions and changelogs. A maintainer reviews and merges that
PR; the same workflow then releases it. Nobody tags or uploads by hand.

When no changesets are pending, the workflow runs
`scripts/release-packages.mjs`:

1. `pack` finds every published package (`tokens`, `ui`, `patterns`) whose
   tag `<package directory>-v<version>` (for example `ui-v1.1.0`) does not
   exist yet. It runs `build:packages` and the tarball checks from
   `pack:check`, then packs each of those packages into `release/` with a
   SHA-256 checksum file and release notes taken from that version's section
   of the package `CHANGELOG.md`.
2. `actions/attest-build-provenance` signs a build-provenance attestation for
   each tarball.
3. `publish` creates one release per package, in dependency order (`tokens`,
   `ui`, `patterns`). Each release starts as a draft, gets its tarball and
   checksum, and is then published, which creates its tag on the released
   commit. `@lumen/ui` is marked Latest. A draft left by a failed run is
   replaced on the next run; a published release is never changed.

Run `node scripts/release-packages.mjs plan` to list what the next release
would contain, or `pack` to build the tarballs locally in `release/`
(gitignored) without publishing. `node scripts/react-consumer-smoke.mjs
--tarballs` installs the example app from freshly packed tarballs and runs
the consumer contract (`scripts/consumer-contract/`) against them; CI runs it
on Ubuntu and Windows.

Repository settings protect published releases (one-time setup, by a
repository admin): **Settings → General → Releases → Enable release
immutability**, so a published release's tag and assets cannot change; and a
tag ruleset (**Settings → Rules → Rulesets → New ruleset → New tag ruleset**,
target `*-v*`, restrict deletions and updates) so a release tag cannot be
deleted or moved.

The `version-packages` script also rebuilds `@lumen/tokens` (its
`dist/token-map.json` records the package version) and then regenerates
`packages/ui/component-registry.json`, both `llms.txt` files, and
`docs/component-support-matrix.md` after Changesets updates package versions.
Keep that generation in the script, tokens first: the registry build reads the
token output, and CI validates every generated file on every PR.

Last, `scripts/readme-versions.mjs` puts the new `@lumen/tokens` and `@lumen/ui`
versions and the date in the root README's install steps. Do not update them by
hand: `pnpm conformance:test` fails when they differ from the packages. The new
links work once the release is published, a few minutes after the merge.

You can leave the Version Packages PR open. It collects every later changeset,
so merge it once, when you want a release.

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
   release workflow publishes a GitHub Release per changed package (see
   above).
2. Each product repo bumps its `@lumen/*` dependency to the new release
   tarball URL (or Git tag) — either manually, or via a
   scheduled Claude Code task that opens a PR bumping the ref and running the
   product's test suite against it.
3. Breaking (major) changes must ship with a migration note in the
   changeset body; product teams should not discover a breaking change only
   from a failed build.

## Deprecating a component or token

Mark it `@deprecated` in a JSDoc comment with a pointer to its replacement at
least one minor version before removal, so `tsc`/editor tooling surfaces the
warning across every consuming repo.
