---
"@lumen/ui": patch
---

In high contrast mode, only the focused item of a `Menubar`, `DropdownMenu`, `ContextMenu`, `Select`, or `AIButton` menu, and only the selected result of a `Command`, has an outline. Before, every item had one, so you could not see which item had focus. The `AIButton` menu no longer runs off the screen when its button is near the left edge of the page.
