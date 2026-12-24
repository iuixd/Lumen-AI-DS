---
"@lumen/tokens": patch
"@lumen/ui": patch
---

Raise low-contrast text to WCAG AA. In the light theme, `--color-text-success` is now `#006400`, `--color-text-warning` is `#994F1A`, and `--color-text-tertiary`, `--color-app-shell-text-tertiary`, and `--color-content-state-description-text` are `#626B6E`. In the dark theme, `--color-app-shell-text-muted` is `#A8939F`. `KPICard`, `AIResponseCard`, `SideNav`, `FileUploadProgressList`, and `CodeBlock` use readable text colors. Use `--color-text-*` for words and `--color-status-*` for icons and fills.
