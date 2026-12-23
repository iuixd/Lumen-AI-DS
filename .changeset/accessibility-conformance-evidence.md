---
"@lumen/ui": patch
---

Fill each component's `conformance` evidence in `component-registry.json` from real evidence instead of a fixed `pending`: the automated axe scan of its Storybook stories in light and dark themes, and manual keyboard and screen reader test records. A component is `verified` only when the scan is clean and keyboard, NVDA, and VoiceOver runs all pass; today 79 components are `documented` (scanned, no manual tests yet) and 1 is `pending`. `llms.txt` links the published accessibility conformance report and tells agents not to call a component accessible unless its status is `verified`.
