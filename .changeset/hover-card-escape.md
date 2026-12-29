---
"@lumen/ui": patch
---

`HoverCard` now stays closed after Escape, until the next focus or hover. Before, a timer that focus or hover had started could open the card again.
