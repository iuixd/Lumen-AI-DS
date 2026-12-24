---
"@lumen/ui": patch
---

Fix lost keyboard focus in overlays and toasts. `Dialog`, `Modal`, `Sheet`, and `CommandDialog` now return focus to the element that opened them when they are opened from app state instead of a trigger; calling `preventDefault()` in `onCloseAutoFocus` still overrides this. A toast no longer disappears while its close button has focus after the pointer passes over it, and closing it returns focus to where it was. Toasts are now announced through one live region that `ToastProvider` always renders, so `role="status"` is on that region instead of on each toast: tests that find a toast with `getByRole("status")` should look for its text instead.
