# About Lumen

> What Lumen includes, how it is structured, and how it is designed, checked, and released.

To use Lumen in an app, start with the [README](../README.md).

## What is included

| Package             | Contents                                                                                                                                                                                                                         | Current delivery model                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `@lumen/tokens`     | Color, typography, spacing, radius, motion, and a partial shadow/elevation tier. Generated CSS variables, a Tailwind preset, and typed TypeScript exports.                                                                       | Built output consumed from this repository      |
| `@lumen/ui`         | React, TypeScript, and Tailwind primitives, composite components, and layout primitives. Lumen's React framework package — see [Architecture](#architecture).                                                                    | TypeScript source consumed from this repository |
| `@lumen/patterns`   | Composed enterprise screens built from `@lumen/ui`, including CRUD, settings, authentication, dashboard, enterprise-login, and data-extraction-onboarding patterns.                                                              | TypeScript source consumed from this repository |
| `@lumen/create-app` | Private CLI scaffolder (`pnpm create:react`) generating a React + Vite app under `apps/<name>`, wired to the packages above via `workspace:*` — see [Create a React application](../CONTRIBUTING.md#create-a-react-application). | Private; never published                        |
| `@lumen/storybook`  | Interactive component and pattern documentation with controls, usage code, themes, and accessibility tooling.                                                                                                                    | Private; deployed as static documentation       |

The generated [component support matrix](component-support-matrix.md)
is the current source for package versions, maturity, and evidence status.
Angular and Web Components packages were removed on 2026-12-23 because no
product consumed them; see [docs/roadmap.md](roadmap.md) for how another
framework would be added on demand.

Lumen's shadow/elevation token tier is partial — real, Figma-sourced component shadows (button, menu, toast) plus one generic `elevation.sm` step exist, but a full generic elevation scale doesn't yet. See [Figma synchronization](figma-sync.md) for verified sources and provisional areas.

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

`@lumen/ui` and `@lumen/patterns` are Lumen's reference implementation, not the definition of a Lumen component — `docs/component-specifications.md` is. The standard Button contract is synchronized from the current Figma component set `1174:1349`; see [docs/component-specifications.md](component-specifications.md) §5 and [docs/figma-sync.md](figma-sync.md). See [docs/component-architecture.md](component-architecture.md) §0 for the full layer diagram and rationale.

The canonical design foundation is **Lumen AI Design System**, page **Design Tokens**. Source identifiers and the authority hierarchy are maintained in [docs/figma-source.md](figma-source.md).

## Design and Figma workflow

Figma is the canonical design source for approved foundations and components. Code changes sourced from Figma must follow the scope recorded under `[Unreleased]` in [docs/changelog.md](changelog.md).

Before changing tokens or components:

1. Confirm the exact source in [docs/figma-source.md](figma-source.md).
2. Review known drift and provisional areas in [docs/figma-sync.md](figma-sync.md).
3. Reuse or extend an existing component before proposing a new one.
4. Validate the result in Storybook and against the accessibility baseline.

## Accessibility and quality

Lumen targets WCAG 2.2 Level AA as documented in [docs/accessibility.md](accessibility.md). This is a design and engineering target, not a blanket conformance claim: component-specific automated and manual evidence remains pending unless the registry explicitly marks it verified.

Pull requests are expected to pass:

- lint and TypeScript validation
- unit and interaction tests
- token and package builds
- production Storybook build
- affected accessibility checks
- Figma and visual review when the change is design-sourced

See the [quality checklist](quality-checklist.md) for the complete release gate.

## Releases and migration

Changesets record package release impact. The release workflow creates or updates a **Version Packages** pull request; merging that pull request updates versions and package changelogs. Product applications then adopt an approved tag or commit deliberately.

- [Versioning and releases](versioning-and-releases.md)
- [Release process](release-process.md)
- [Project changelog and Figma synchronization scope](changelog.md)
- [Roadmap](roadmap.md)
