# Lumen component registry

The registry is Lumen's canonical machine-readable component inventory. Its
records are framework-neutral; framework packages are implementations of those
records, not independent contracts.

- `schema/component-registry.v1.schema.json` defines the resolved record shape.
- `components/catalog.json` is the reviewed source inventory and contains one
  stable record per public component family.
- `packages/ui/component-registry.json` is the deterministic resolved bundle
  consumed by documentation, automation, and AI agents. It is generated into
  `@lumen/ui` so it ships with the package: an agent in a product repository
  reads `node_modules/@lumen/ui/component-registry.json`, which matches the
  version that product installed. Do not edit it directly.

## What is generated from source

The catalog holds reviewed, human-authored data: identity, kind, lifecycle,
guidance, Figma nodes, accessibility, and any authored contract. The build
adds facts read from source, so they cannot drift from the code:

| Field                                   | Source                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `implementations.react.api`             | `scripts/registry/react-api.mjs` reads every component the module exports with the TypeScript type checker: props with types (literal unions spelled out), required flags, defaults (destructuring and cva `defaultVariants`), JSDoc descriptions, deprecations, the declaring library (`origin`, such as `@radix-ui/react-dialog`), the rendered DOM `element`, and the native prop groups it inherits. |
| `implementations.react.helpers`         | Public exports of the module that are not components, such as `useToast`, with their type. Same script.                                                                                                                                                                                                                                                                                                  |
| `implementations.react.types`           | The Lumen types that the props and helpers name, such as `NavSection`, with their members, and the types those use. `public` says whether the package exports the type. Same script.                                                                                                                                                                                                                     |
| `implementations.react.import`          | The import statement for the family's exports.                                                                                                                                                                                                                                                                                                                                                           |
| `props`, `propsSource`                  | The authored contract when the catalog has one (`contract`; the build fails if a contract prop is not accepted by the React export), otherwise the primary export's generated props (`react-source`).                                                                                                                                                                                                    |
| `tokens.dependencies`, `tokens.aliases` | `scripts/registry/token-usage.mjs` compiles the family's files (with comments removed) using Lumen's Tailwind preset and collects every CSS variable in the output and source. shadcn bridge variables such as `--card` are listed in `aliases` and resolved to the Lumen tokens they forward to. `--prefix-*` means the family picks a token from that prefix at runtime, from a prop.                  |
| `tokenAliases` (top level)              | Every shadcn bridge variable, the tokens it forwards to, and its Tailwind classes.                                                                                                                                                                                                                                                                                                                       |

`generatedAt` is the date (UTC) on which the content of the component or pattern
registry last changed (`scripts/registry/generated-at.mjs`). A rebuild without
changes keeps it.

## Pattern registry

The same build writes `packages/patterns/pattern-registry.json`
(`@lumen/patterns/pattern-registry.json`, schema
`schema/pattern-registry.v1.schema.json`) with
`scripts/registry/patterns.mjs`. It ships in `@lumen/patterns`, so it matches
the installed patterns version. Every field is generated from source, for
each module `packages/patterns/src/index.ts` re-exports:

- `api`, `types`, and `import`: the page's props and the Lumen types they name,
  from `react-api.mjs`.
- `composes.components`: the component families (registry ids) of its
  `@lumen/ui` imports. `composes.otherExports` lists other `@lumen/ui`
  imports, such as icons and `cn`, and `composes.patterns` lists other
  patterns it renders.
- `tokens`: the tokens its own source uses, from `token-usage.mjs`.
- `storybook`: its story and Storybook docs id.

Written guidance is not generated; `guidance.status` stays `pending` until
P2.06. The `patterns` conformance check validates the file against its
schema and fails when it is stale, lists a pattern `@lumen/patterns` does not
export, records the wrong versions, names an unknown family, or a pattern
references a token that does not exist.

The same build writes `llms.txt` twice: `packages/ui/llms.txt` (shipped in the
package, with `node_modules` paths) and `packages/storybook/public/llms.txt`
(served at the Storybook site root, with web links). Both are the entry point
an agent reads first. The token map these files point to,
`@lumen/tokens/token-map.json`, is generated by the tokens build.

Run `corepack pnpm conformance` before committing. After changing the
catalog, run `corepack pnpm registry:build`, then run conformance again.
`corepack pnpm registry:validate` is a backward-compatible alias for the same
suite.

## Conformance checks

`scripts/conformance/run.mjs` runs eight static checks. None of them build
packages, start Storybook, or call Figma. Because the `registry` check
regenerates the registry to prove it is current, a run takes about 20 seconds.

| Check           | Fails when                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registry`      | The schema, ID uniqueness, referenced files, lifecycle rules, package manifests, React public modules, or generated outputs disagree with the registry.                         |
| `exports`       | A registered React export name is not a value its source module declares.                                                                                                       |
| `stories`       | A registered CSF story has no static title, reuses a title, sits outside Primitives, Composite, Layout, or AI Components, or targets a component from elsewhere.                |
| `figma`         | A mapping uses a file key other than `docs/figma-source.md`'s, a malformed node ID, or a status that contradicts its nodes.                                                     |
| `tokens`        | A family's styles or source reference a CSS variable that is not a Lumen token, a shadcn bridge alias, a variable the family defines, or an optional `var(--x, fallback)` hook. |
| `dtcg`          | The DTCG export fails `@terrazzo/parser` validation, or a resolved value disagrees with `dist/css/variables.css`.                                                               |
| `patterns`      | `packages/patterns/pattern-registry.json` fails its schema, is stale, or disagrees with the `@lumen/patterns` exports, versions, families, or tokens.                           |
| `accessibility` | A manual test record in `registry/accessibility/` breaks its schema or the test protocol, the automated results miss a check, or `docs/accessibility-conformance.md` is stale.  |

## Accessibility conformance evidence

Each component's `conformance` evidence is generated by
`scripts/registry/accessibility.mjs` from two sources:

- the axe baseline `packages/storybook/a11y-baseline.json`, which lists every
  scanned story and its known violations (P1.06; CI keeps it equal to the live
  scan). A component with scanned stories and no listed violation has a clean
  automated result;
- manual test records in `registry/accessibility/<component id>.json`, written
  by the people who ran the tests (schema:
  `schema/accessibility-evidence.v1.schema.json`; procedure:
  `docs/accessibility-testing.md`). These are the only hand-written evidence.

`verified` needs a clean automated result and passing latest runs for keyboard,
NVDA with Chrome or Firefox, and VoiceOver with Safari. The same build writes the
published report, `docs/accessibility-conformance.md`.

`automatedAccessibility` is a separate field and never changes `conformance`. It
combines the axe baseline with `packages/storybook/a11y-behavior.json`, the
keyboard and accessibility tree results from `pnpm test:a11y:behavior` (P1.09).
Its status is `pass`, `fail`, `incomplete` (clean scan, but the other checks do
not cover the component yet), `not-tested`, or `not-applicable` (the entry has no
user interface; the catalog's `noInterface` gives the reason, copied to `notes`). `notAutomated` lists the checks
that only a person with a screen reader can decide.

A component's
`accessibility.status` stays in the catalog; the `registry` check rejects
`verified` unless its conformance evidence is verified.

Findings have four levels: `error` fails the command; `warning` needs review
but does not fail; `unverifiable` means the evidence needed to decide does not
exist yet (for example, a family with no Figma mapping); `info` records
context only. Add `--verbose` to list unverifiable and info findings, or
`--json` for a machine-readable report (`reportVersion` `1.0.0`) on stdout.
`corepack pnpm conformance:test` runs the checks' own fixture tests.

Use `export` in a catalog record when the React export name differs from the
display `name`.

Lumen is React-only, so there is no cross-framework parity check. The
registry's `angular` and `webComponent` implementation fields stay in the
schema as `not-implemented`; if a framework is added on product demand, add a
parity check alongside it.

## Versioning

`schemaVersion` changes when the JSON contract changes. `registryVersion`
follows semantic versioning for the inventory. Each component has an
independent `contractVersion`; behavioral or API reconciliation increments that
version without requiring a schema change.

Stable component IDs are lowercase kebab-case and must never be reused.

Package metadata is read from each package manifest during generation. The
same build produces `docs/component-support-matrix.md`; both outputs are
validated for determinism. Package versions are release coordinates and do
not imply component maturity.
