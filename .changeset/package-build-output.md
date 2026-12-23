---
"@lumen/tokens": patch
"@lumen/ui": patch
"@lumen/patterns": patch
---

Standardize package build output and metadata. Packed tarballs now contain compiled ESM JavaScript, `.d.ts` declarations, and source maps under `dist/` (through `publishConfig`); Git and workspace installs keep resolving `@lumen/ui` and `@lumen/patterns` from `src/`, unchanged. `@lumen/tokens` now resolves to compiled `dist/index.js` with `dist/index.d.ts` instead of `dist/index.ts`. `@lumen/ui` marks its CSS files as side effects (it previously declared `"sideEffects": false`, so a bundler could drop `import "@lumen/ui/fonts.css"`), every package gains `files`, `types` export conditions, and a `./package.json` export, and `@lumen/patterns` gains an `exports` map. Git installs no longer download tests, stories, or icon SVG sources.
