---
"@lumen/tokens": minor
"@lumen/ui": patch
---

Fix chips that stayed light in the dark theme. New `--color-chip-disabled-*` and `--color-chip-subtle-*` tokens style disabled `ChoiceChip` and `FilterChip`, and unselected `ChoiceChip` with `tone="subtle"`. Light theme colors are unchanged.
