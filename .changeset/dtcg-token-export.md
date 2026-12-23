---
"@lumen/tokens": minor
"@lumen/ui": patch
---

Export the design tokens in the Design Tokens Community Group (DTCG) Format Module 2025.10. `@lumen/tokens/dtcg/lumen.resolver.json` is a DTCG Resolver Module 2025.10 document with a `theme` modifier (light, dark) and a `viewport` modifier (desktop, tablet, mobile) over the `@lumen/tokens/dtcg/*.tokens.json` files. Semantic colors are aliases of the primitives, values carry DTCG types and units, and every token records its CSS variable in `$extensions["com.lumen"].cssVariable`. `@lumen/ui`'s `llms.txt` now links the export.
