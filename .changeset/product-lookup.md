---
"@lumen/ui": minor
---

Added a lookup command for AI coding agents: `node node_modules/@lumen/ui/bin/lookup.mjs DataTable` prints the import, guidance, props, and tokens of one component, page pattern, or token from the installed packages. An agent no longer has to open the whole component registry or token map. `llms.txt` tells agents to use it. It needs only Node and sends nothing.
