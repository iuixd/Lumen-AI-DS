// Backward-compatible alias: `pnpm registry:validate` runs the full P0.06
// conformance suite (registry, exports, stories, figma, parity). The original
// registry rules live unchanged in scripts/conformance/checks/registry.mjs.
import { main } from "./conformance/run.mjs";

await main();
