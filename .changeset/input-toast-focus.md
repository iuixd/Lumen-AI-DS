---
"@lumen/ui": patch
---

`Input` shows a focus ring when it has an error, where focus was not visible before, and at the `lg` size. A `Toast` that is closing can no longer take focus, so keyboard focus is not lost when it is removed. A stack of toasts that is taller than the window scrolls, with the newest toast in view; before, the oldest toasts were outside the window, for example at 200% zoom.
