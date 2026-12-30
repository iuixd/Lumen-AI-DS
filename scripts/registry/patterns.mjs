// Generates packages/patterns/pattern-registry.json (P1.05): a
// machine-readable record of every @lumen/patterns page for coding agents.
// It ships in @lumen/patterns, so an agent reads the version the product
// installed. Everything here is generated from source:
// - props: from TypeScript, with scripts/registry/react-api.mjs;
// - composes: the @lumen/ui component families (registry ids), other
//   @lumen/ui exports, and other patterns each page imports;
// - tokens: the design tokens the page's own source uses, from its compiled
//   styles, with scripts/registry/token-usage.mjs;
// - storybook: the page's story and its Storybook docs id.
// Written usage guidance is not generated; it stays pending (P2.06).
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { extractReactApi } from "./react-api.mjs";
import { storyAddress, storybookDocsId } from "./llms.mjs";

export const PATTERN_SCHEMA_VERSION = "1.1.0";
export const patternRegistryPath = "packages/patterns/pattern-registry.json";

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Pattern module names, in index.ts order. */
export function patternModules(root) {
  const index = readFileSync(resolve(root, "packages/patterns/src/index.ts"), "utf8");
  return [...index.matchAll(/export \* from "\.\/(\w+)"/g)].map((match) => match[1]);
}

/** Value (non-type) names imported from each module specifier. */
function valueImports(ts, sourceFile) {
  const imports = new Map();
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    const names = bindings.elements
      .filter((element) => !element.isTypeOnly)
      .map((element) => element.name.text);
    const specifier = statement.moduleSpecifier.text;
    imports.set(specifier, [...(imports.get(specifier) ?? []), ...names]);
  }
  return imports;
}

/**
 * @param {string} root repository root
 * @param {object} componentRegistry the generated @lumen/ui component registry
 * @param {{ usageOf: (files: string[]) => Promise<object> }} tokenUsage
 * @returns {Promise<{ registry: object, usage: Map<string, object> }>} the
 *   registry, and each pattern's full token usage (including unresolved
 *   references, which the `patterns` conformance check reports)
 */
export async function buildPatternRegistry(root, componentRegistry, tokenUsage) {
  const require = createRequire(import.meta.url);
  const ts = require(require.resolve("typescript", { paths: [resolve(root, "packages/ui")] }));
  const asRepoPath = (path) => relative(root, path).split(sep).join("/");
  const manifest = JSON.parse(
    readFileSync(resolve(root, "packages/patterns/package.json"), "utf8")
  );
  const modules = patternModules(root);
  const api = extractReactApi(root, modules, {
    packageDir: "packages/patterns",
    packageName: "@lumen/patterns"
  });

  // Every React export the component registry lists, mapped to its family.
  const familyOf = new Map();
  for (const component of componentRegistry.components) {
    const react = component.implementations.react;
    for (const name of [react.export, ...(react.api ?? []).map((entry) => entry.export)])
      familyOf.set(name, component.id);
  }

  const patterns = [];
  const usage = new Map();
  for (const module of modules) {
    const source = resolve(root, `packages/patterns/src/${module}.tsx`);
    const sourceFile = ts.createSourceFile(
      source,
      readFileSync(source, "utf8"),
      ts.ScriptTarget.Latest,
      true
    );
    const imports = valueImports(ts, sourceFile);
    const fromUi = imports.get("@lumen/ui") ?? [];
    const families = [
      ...new Set(fromUi.filter((name) => familyOf.has(name)).map((name) => familyOf.get(name)))
    ];
    const otherExports = fromUi.filter((name) => !familyOf.has(name));
    const patternImports = [...imports]
      .filter(([specifier]) => specifier.startsWith("./"))
      .flatMap(([, names]) => names)
      .filter((name) => modules.includes(name));
    const story = [`${module}.stories.tsx`, `${module}.mdx`]
      .map((file) => resolve(root, "packages/patterns/src", file))
      .find(existsSync);
    const address = story ? storyAddress(root, asRepoPath(story)) : null;
    const exports = (api.get(module)?.exports ?? []).map(({ accepted, ...item }) => item);
    const tokens = await tokenUsage.usageOf([asRepoPath(source)]);
    usage.set(kebab(module), tokens);
    patterns.push({
      id: kebab(module),
      name: module,
      description: `${module} page pattern. Written usage guidance is pending; its props, the components it composes, token dependencies, and Storybook reference below are generated from source.`,
      guidance: { status: "pending", useWhen: [], avoidWhen: [] },
      import: `import { ${exports.map((item) => item.export).join(", ")} } from "@lumen/patterns";`,
      source: asRepoPath(source),
      api: exports,
      types: api.get(module)?.types ?? [],
      composes: {
        components: families.sort(),
        otherExports: otherExports.sort(),
        patterns: patternImports.sort()
      },
      tokens: { dependencies: tokens.dependencies, aliases: tokens.aliases },
      storybook: story
        ? {
            status: "verified",
            references: [{ path: asRepoPath(story), status: "verified" }],
            docsId: address && storybookDocsId(address)
          }
        : { status: "pending", references: [], docsId: null }
    });
  }

  const uiPackage = componentRegistry.packages.find((item) => item.name === "@lumen/ui");
  const registry = {
    schemaVersion: PATTERN_SCHEMA_VERSION,
    generatedAt: componentRegistry.generatedAt,
    package: { name: manifest.name, version: manifest.version },
    componentRegistry: {
      package: "@lumen/ui",
      path: "@lumen/ui/component-registry.json",
      version: uiPackage?.version ?? null,
      registryVersion: componentRegistry.registryVersion
    },
    peerDependencies: manifest.peerDependencies ?? {},
    patterns
  };
  return { registry, usage };
}
