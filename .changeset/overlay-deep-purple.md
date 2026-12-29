---
"@lumen/tokens": minor
---

Added `overlay.deep-purple-30` (`--color-overlay-deep-purple-30`), the see-through color behind an open `Dialog` in the light theme. It replaces `deep-purple.900-a30`, which has the same value and is now deprecated.

Migration: if you use `--color-deep-purple-900-a30`, change it to `--color-overlay-deep-purple-30`, or to `--color-modal-overlay` for a layer behind a dialog. The old variable still works and will be removed in the next major version.
