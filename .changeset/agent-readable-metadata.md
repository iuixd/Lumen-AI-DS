---
"@lumen/ui": minor
"@lumen/tokens": minor
---

Ship machine-readable descriptions for AI coding agents and design generators. `@lumen/ui` now includes `component-registry.json` (every component family's import, each export's props with types, allowed values, defaults, deprecations and library origin, the rendered DOM element, and the design tokens its styles use, all generated from source) and `llms.txt` (rules and an index of every component with its Storybook page). `@lumen/tokens` now includes `token-map.json` (every CSS variable with light, dark, and responsive values and the Tailwind classes that apply it, including a note that core Tailwind numeric spacing keys such as `p-16` are not Lumen tokens). All three are exported, so an agent reads the version the product installed.
