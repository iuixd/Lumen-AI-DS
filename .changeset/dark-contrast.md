---
"@lumen/tokens": patch
"@lumen/ui": patch
"@lumen/patterns": patch
---

Fix unreadable and low-contrast text in the dark theme. `--color-text-muted` is now `#BFBFBF` (was `#7F7F7F`) and `--color-text-link` is now `#E599B1` (was `#D8668A`) in the dark theme. `CodeBlock` now applies its dark syntax colors, which were generated but never used. `SplitButton`, selected `ChoiceChip` and `FilterChip`, and selected `Calendar` days use Button's color tokens, and error text in `Alert`, `Form`, and `KPICard` uses `--color-text-danger`. The adaptive authentication panel in `EnterpriseLoginPage` now follows the theme; its light background changes slightly, from `#EDF0F1` to `#EFEFEF`. Other light theme colors are unchanged.
