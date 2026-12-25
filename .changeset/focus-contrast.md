---
"@lumen/tokens": patch
"@lumen/ui": patch
"@lumen/patterns": patch
---

Make keyboard focus easy to see in the light theme. `--color-button-focus-ring`, `--color-input-primary-focused-border`, and `--color-input-search-focused-border` are now `#BE003C` there. `Button` and `IconButton` leave a 2px gap between the button and its focus ring, and the filled primary `AIButton` split button draws its ring in its text color. On `EnterpriseLoginPage`, the hero label (`--color-auth-hero-text-label`, now `#A8939F`) and the workspace initials meet WCAG AA contrast.
