---
"@lumen/ui": patch
"@lumen/patterns": patch
---

Require matching Lumen versions. `@lumen/ui` now needs `@lumen/tokens` 1.2.0 or later, and `@lumen/patterns` needs `@lumen/tokens` and `@lumen/ui` 1.2.0 or later. With older tokens, some chips lost their colors without a warning. Update the three packages together.
