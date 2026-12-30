---
"@lumen/ui": patch
---

`Sheet` and `Drawer` now use the same overlay as `Modal`: `--color-modal-overlay` with a 5px blur. Before, it was 40% black without a blur in both themes.
