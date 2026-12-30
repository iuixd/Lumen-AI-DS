# AGENTS.md — Lumen AI Design System

This file governs how AI coding agents should work **inside this
repository**. See `CLAUDE.md` for the full set of hard rules (tokens,
component reuse, Figma taxonomy matching, Storybook/Changeset requirements)
and its "Documentation system" section for the full `docs/` index; the
instruction below applies on top of those.

## Keeping Lumen AI-ready

Lumen ships machine-readable descriptions of itself (`llms.txt`, the
component registry, and the token map) so agents in product repositories
apply it correctly. They are generated from source; never edit them by hand.
See `CLAUDE.md` "Keeping Lumen AI-ready" for which command regenerates each
file and how `pnpm conformance` checks them.

## Looking things up

Run `pnpm lookup <name>` for one component, hook, type, icon, page pattern, or
token instead of opening the registries or the token map.

## Maintaining the changelog

`docs/changelog.md` is the scope-control document for Figma-to-code
synchronization, not just a history log. Before starting any Figma-sourced
change, read its `[Unreleased]` section — that's the authorized scope.
After making the change, add an entry there (not in a separate file)
following its own "Change-entry format":

- affected token group or component
- Figma source (node ID/page)
- old value or behavior, new value or behavior
- affected code files and components
- migration requirement
- validation status
- the `.changeset/*.md` filename, if one was added

If an existing prop/variant already covered the new design and no new code
was needed, say so explicitly in the entry — that saves the next person
from re-deriving the decision.

Add the entry under the `[Unreleased]` section, not in the template above it.
After a release, `pnpm changelog:archive` moves the released entries to
`docs/changelog-archive.md`.

This is in addition to, not instead of, `docs/figma-sync.md` (the
current-state reference — what's sourced from where, what's still
provisional) and each package's own Changeset-generated `CHANGELOG.md`
(release history, written when versions are actually cut).
