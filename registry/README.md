# Lumen component registry

The registry is Lumen's canonical machine-readable component inventory. Its
records are framework-neutral; framework packages are implementations of those
records, not independent contracts.

- `schema/component-registry.v1.schema.json` defines the resolved record shape.
- `components/catalog.json` is the reviewed source inventory and contains one
  stable record per public component family.
- `component-registry.json` is the deterministic resolved bundle consumed by
  documentation, automation, and AI agents. Do not edit it directly.

Run `corepack pnpm registry:validate` before committing. After changing the
catalog, run `corepack pnpm registry:build`, then validate again.

`pending` is intentional: it means evidence has not been established. File
presence never implies accessibility or cross-framework conformance.
`documented` means a component-specific contract exists; it is not a claim of
verified WCAG conformance. `verified` is reserved for executed evidence.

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
