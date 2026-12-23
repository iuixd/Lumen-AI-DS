---
"@lumen/ui": minor
"@lumen/patterns": minor
---

Make Lumen installable and fully styled from a separate product repository.

- `@lumen/tokens` (and, for `@lumen/patterns`, `@lumen/ui`) is now a peer dependency instead of a `workspace:*` dependency, which could not resolve outside this monorepo. List every `@lumen/*` package you use, at the same tag or commit.
- New `@lumen/ui/tailwind-preset` composes the token and shadcn presets every component needs; use it instead of `@lumen/tokens/tailwind-preset` alone, which left Card, Input, and other shadcn-sourced components unstyled.
- New `@lumen/ui/fonts.css` loads the token typefaces. Import it, `@lumen/tokens/css`, and `@lumen/ui/shadcn.css` from your CSS entry before the Tailwind directives.
