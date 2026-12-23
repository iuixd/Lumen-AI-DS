# Lumen component registry

The registry is Lumen's canonical machine-readable component inventory. Its
records are framework-neutral; framework packages are implementations of those
records, not independent contracts.

- `schema/component-registry.v1.schema.json` defines the resolved record shape.
- `components/catalog.json` is the reviewed source inventory and contains one
  stable record per public component family.
- `component-registry.json` is the deterministic resolved bundle consumed by
  documentation, automation, and AI agents. Do not edit it directly.

Run `corepack pnpm conformance` before committing. After changing the
catalog, run `corepack pnpm registry:build`, then run conformance again.
`corepack pnpm registry:validate` is a backward-compatible alias for the same
suite.

## Conformance checks

`scripts/conformance/run.mjs` runs four static checks. None of them build
packages, start Storybook, or call Figma.

| Check      | Fails when                                                                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registry` | The schema, ID uniqueness, referenced files, lifecycle rules, package manifests, React public modules, or generated outputs disagree with the registry.          |
| `exports`  | A registered React export name is not a value its source module declares.                                                                                        |
| `stories`  | A registered CSF story has no static title, reuses a title, sits outside Primitives, Composite, Layout, or AI Components, or targets a component from elsewhere. |
| `figma`    | A mapping uses a file key other than `docs/figma-source.md`'s, a malformed node ID, or a status that contradicts its nodes.                                      |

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
