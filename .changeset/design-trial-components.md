---
"@lumen/tokens": patch
"@lumen/ui": minor
"@lumen/patterns": minor
---

Fixed five gaps found by building a support dashboard with the released packages.

- `Grid` takes a number of columns for each screen width: `columns={{ base: 1, tablet: 3 }}`. A single number works as before.
- `DashboardPage` shows its metrics below each other on a phone. It needs `@lumen/ui` 1.7.0 or later.
- `AppShell` puts the `assistant` panel in a landmark named "Assistant". If you wrapped the panel in your own `aside`, remove it.
- `AlertTitle` and `CardTitle` take a `headingLevel`. Without it, `AlertTitle` keeps level 5 and `CardTitle` stays plain text.
- `--color-text-danger` is darker in the light theme (`red.600`, was `red.500`), so red words reach 4.5:1 contrast on the gray of a selected row.
- `LmAiIcon` is deprecated, because it shows a shield. Use `LmAiOutlineIcon` or `LmAisymbolIcon` for AI, and `LmPrivacyOutlinedIcon` for the shield. It still works.
