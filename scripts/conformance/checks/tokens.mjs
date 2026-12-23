import { finding } from "../context.mjs";

export const id = "tokens";
export const title = "Design-token references";

/**
 * Every CSS variable a component family's compiled styles or source
 * reference must be a Lumen token, a shadcn bridge alias, a variable the
 * family defines itself, or an optional `var(--x, fallback)` hook. A
 * reference to anything else renders as an unset value, and an agent reading
 * the registry would copy a token that does not exist.
 *
 * `context.tokenUsage` maps component id to the output of
 * scripts/registry/token-usage.mjs; without it the check is unverifiable.
 */
export function run(context) {
  if (!context.tokenUsage) return [finding("unverifiable", "no token usage data supplied")];
  const findings = [];
  for (const [component, usage] of context.tokenUsage) {
    for (const name of usage.unresolved)
      findings.push(
        finding("error", `references ${name}, which no token or bridge alias defines`, component)
      );
  }
  return findings;
}
