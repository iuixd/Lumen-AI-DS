import Ajv2020 from "ajv/dist/2020.js";
import { finding, parseSource } from "../context.mjs";
import { declaredExports } from "./exports.mjs";

export const id = "patterns";
export const title = "Pattern registry";

export const PATTERN_REGISTRY_PATH = "packages/patterns/pattern-registry.json";
const INDEX_PATH = "packages/patterns/src/index.ts";
export const PATTERN_SCHEMA_PATH = "registry/schema/pattern-registry.v1.schema.json";

/**
 * packages/patterns/pattern-registry.json must be current and true:
 * - it validates against registry/schema/pattern-registry.v1.schema.json;
 * - it matches what scripts/build-component-registry.mjs generates;
 * - it lists every module packages/patterns/src/index.ts re-exports, and each
 *   registered export is declared by its source module;
 * - its package versions match packages/patterns and packages/ui;
 * - every composed component family is in the component registry, and
 *   every composed pattern is in the pattern registry;
 * - no pattern references a CSS variable that no token or bridge alias
 *   defines (context.patternUsage, from scripts/registry/token-usage.mjs).
 */
export function run(context) {
  const { patternRegistry, patternSerialized, patternUsage, registry } = context;
  if (!patternRegistry) return [finding("unverifiable", "no pattern registry supplied")];
  const findings = [];

  if (context.exists(PATTERN_SCHEMA_PATH)) {
    const ajv = new Ajv2020({ allErrors: true, strict: false, formats: { date: true } });
    const validate = ajv.compile(JSON.parse(context.read(PATTERN_SCHEMA_PATH)));
    if (!validate(patternRegistry))
      for (const problem of validate.errors)
        findings.push(
          finding("error", `schema: ${problem.instancePath || "/"} ${problem.message}`)
        );
  } else findings.push(finding("error", `${PATTERN_SCHEMA_PATH} is missing`));

  if (!context.exists(PATTERN_REGISTRY_PATH))
    findings.push(
      finding("error", `${PATTERN_REGISTRY_PATH} is missing; run corepack pnpm registry:build`)
    );
  else if (patternSerialized && context.read(PATTERN_REGISTRY_PATH) !== patternSerialized)
    findings.push(
      finding("error", `${PATTERN_REGISTRY_PATH} is stale; run corepack pnpm registry:build`)
    );

  const modules = context.exists(INDEX_PATH)
    ? [...context.read(INDEX_PATH).matchAll(/export \* from "\.\/(\w+)"/g)].map((match) => match[1])
    : [];
  const registered = new Set(patternRegistry.patterns.map((pattern) => pattern.name));
  for (const module of modules)
    if (!registered.has(module))
      findings.push(
        finding("error", `${module} is exported by @lumen/patterns but not registered`)
      );

  for (const pattern of patternRegistry.patterns) {
    if (!modules.includes(pattern.name))
      findings.push(finding("error", `not re-exported by ${INDEX_PATH}`, pattern.id));
    if (!context.exists(pattern.source)) {
      findings.push(finding("error", `source ${pattern.source} does not exist`, pattern.id));
      continue;
    }
    if (pattern.api.length === 0)
      findings.push(finding("error", "has no React export", pattern.id));
    const { names } = declaredExports(parseSource(context, pattern.source));
    for (const item of pattern.api)
      if (!names.has(item.export))
        findings.push(
          finding("error", `${pattern.source} does not export ${item.export}`, pattern.id)
        );
  }

  const packageVersion = (name) => registry.packages.find((item) => item.name === name)?.version;
  if (patternRegistry.package.version !== packageVersion("@lumen/patterns"))
    findings.push(
      finding(
        "error",
        `records @lumen/patterns ${patternRegistry.package.version}, package is ${packageVersion("@lumen/patterns")}`
      )
    );
  if (patternRegistry.componentRegistry.version !== packageVersion("@lumen/ui"))
    findings.push(
      finding(
        "error",
        `records @lumen/ui ${patternRegistry.componentRegistry.version}, package is ${packageVersion("@lumen/ui")}`
      )
    );

  const families = new Set(registry.components.map((component) => component.id));
  for (const pattern of patternRegistry.patterns) {
    for (const family of pattern.composes.components)
      if (!families.has(family))
        findings.push(
          finding(
            "error",
            `composes ${family}, which is not a registered component family`,
            pattern.id
          )
        );
    for (const other of pattern.composes.patterns)
      if (!registered.has(other))
        findings.push(finding("error", `composes the unregistered pattern ${other}`, pattern.id));
    for (const name of patternUsage?.get(pattern.id)?.unresolved ?? [])
      findings.push(
        finding("error", `references ${name}, which no token or bridge alias defines`, pattern.id)
      );
  }
  return findings;
}
