---
"@lumen/patterns": minor
"@lumen/ui": patch
---

Ship `@lumen/patterns/pattern-registry.json`, a machine-readable record of every page pattern for AI coding agents: its import, props (from TypeScript), the `@lumen/ui` component families it composes (registry ids), other `@lumen/ui` imports and patterns it uses, the tokens its styles use, and its Storybook docs page. It is generated from source and matches the installed `@lumen/patterns` version. `@lumen/ui`'s `llms.txt` links it and lists each pattern's composed families and docs page. Fix `EnterpriseLoginPage`'s passkey and done icon circles, which referenced the removed `--color-primary-500-a10` token and rendered without a background; they now use `--color-primary-500-a8`.
