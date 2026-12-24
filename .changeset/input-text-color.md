---
"@lumen/tokens": patch
"@lumen/ui": patch
"@lumen/patterns": patch
---

Fix text that could be unreadable in the dark theme.

- `Input`, `Textarea`, `Select`, and `InputOTP` set their own text color (`--color-input-primary-text`), and the `AIResponseCard` robot icon sets its own icon color. They used to inherit the page's color. In the light theme, entered text is now `#111111` wherever it inherited a different color.
- `@lumen/ui/shadcn.css` sets a default text color (`--color-text-body`) on `html`, for components that inherit theirs. A color your product sets on `html` or `body` after this import still wins. Pages that set none change from black to `#393939` in the light theme and `#DFDFDF` in the dark theme.
- `--color-text-danger` is `#F0A5A9` in the dark theme, so error text is readable on cards. `FormField` and `EnterpriseLoginPage` errors now use it. `--color-status-error` is unchanged.
