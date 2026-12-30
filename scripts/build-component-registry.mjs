import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { extractReactApi } from "./registry/react-api.mjs";
import { createTokenUsage } from "./registry/token-usage.mjs";
import { renderLlms } from "./registry/llms.mjs";
import { buildPatternRegistry, patternRegistryPath } from "./registry/patterns.mjs";
import { generatedAt } from "./registry/generated-at.mjs";
import { buildAccessibilityEvidence, REPORT_PATH } from "./registry/accessibility.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = resolve(root, "registry/components/catalog.json");
// Generated into @lumen/ui so it ships with the package: an agent in a product
// repository reads node_modules/@lumen/ui/component-registry.json, matching
// the version that product pins.
const outputPath = resolve(root, "packages/ui/component-registry.json");
const matrixOutputPath = resolve(root, "docs/component-support-matrix.md");
const llmsPackagePath = resolve(root, "packages/ui/llms.txt");
const llmsWebPath = resolve(root, "packages/storybook/public/llms.txt");
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const figmaFileKey = "GJBYRm6ySR7XIECFcHMgy2";
const packageDefinitions = [
  ["tokens", "foundations", "shipped"],
  ["ui", "react", "shipped"],
  ["patterns", "patterns", "shipped"],
  ["storybook", "documentation", "internal"],
  ["create-app", "tooling", "internal"]
];

// Facts generated from source: each module's React API and the design tokens
// its styles use (see scripts/registry/*.mjs).
const reactApi = extractReactApi(root, catalog.components.map((component) => component.module));
const tokenUsage = createTokenUsage(root);
const usage = new Map();
for (const component of catalog.components) {
  const files = reactApi.get(component.module)?.files ?? [];
  usage.set(component.id, await tokenUsage.usageOf(files));
}

const asRepoPath = (path) => relative(root, path).split(sep).join("/");
const firstExisting = (...paths) => paths.find(existsSync) ?? null;
const evidence = (path) => (path ? [{ path: asRepoPath(path), status: "verified" }] : []);

function implementation(component, framework) {
  if (framework === "react") {
    const source = firstExisting(
      resolve(root, `packages/ui/src/${component.module}.tsx`),
      resolve(root, `packages/ui/src/${component.module}.ts`)
    );
    const module = reactApi.get(component.module);
    const api = (module?.exports ?? []).map(({ accepted, ...item }) => item);
    const names = [component.export ?? component.name, ...api.map((item) => item.export)];
    return {
      package: "@lumen/ui",
      export: component.export ?? component.name,
      source: source && asRepoPath(source),
      import: `import { ${[...new Set(names)].join(", ")} } from "@lumen/ui";`,
      api,
      helpers: module?.helpers ?? [],
      types: module?.types ?? [],
      parity: "conformant",
      notes: "Lumen's only framework implementation."
    };
  }

  return {
    package: "",
    export: "",
    source: null,
    parity: "not-implemented",
    notes: "No implementation. React is Lumen's only framework; Angular and Web Components were removed on 2026-12-23."
  };
}

function resolveComponent(component) {
  const sourceBase = resolve(root, `packages/ui/src/${component.module}`);
  const story = firstExisting(`${sourceBase}.stories.tsx`, `${sourceBase}.mdx`);
  const test = firstExisting(`${sourceBase}.test.tsx`, `${sourceBase}.test.ts`);
  const figmaNodes = component.figmaNodes ?? [];
  const primary = reactApi
    .get(component.module)
    ?.exports.find((item) => item.export === (component.export ?? component.name));
  for (const prop of component.props ?? []) {
    if (primary && !primary.accepted.includes(prop.name))
      throw new Error(`${component.id}: contract prop "${prop.name}" is not accepted by the React export`);
  }
  const tokens = usage.get(component.id);
  return {
    id: component.id,
    name: component.name,
    kind: component.kind,
    lifecycle: component.lifecycle ?? "experimental",
    contractVersion: component.contractVersion ?? "1.0.0",
    description:
      component.description ??
      `${component.name} component family. Written usage guidance is pending; its props, token dependencies, and Storybook reference below are generated from source.`,
    guidance: component.guidance ?? {
      useWhen: [
        "Use according to the human-readable component specification and Storybook examples."
      ],
      avoidWhen: [
        "Do not use when a documented Lumen component already models the required interaction more specifically."
      ]
    },
    anatomy: component.anatomy ?? [],
    propsSource: component.props ? "contract" : primary ? "react-source" : "none",
    props: component.props ?? primary?.props ?? [],
    slots: component.slots ?? [],
    events: component.events ?? [],
    states: component.states ?? [],
    figma: {
      status: figmaNodes.length ? "documented" : "pending",
      fileKey: figmaNodes.length ? figmaFileKey : null,
      nodes: figmaNodes
    },
    tokens: {
      // Generated from the family's compiled styles, so an empty list is a
      // verified "uses no tokens", not missing data.
      status: "documented",
      dependencies: tokens.dependencies,
      aliases: tokens.aliases
    },
    accessibility: component.accessibility ?? {
      status: "pending",
      semantics: [],
      keyboard: [],
      focus: [],
      naming: [],
      announcements: [],
      wcag: ["WCAG 2.2 AA target; component-specific conformance evidence pending."]
    },
    implementations: {
      react: implementation(component, "react"),
      angular: implementation(component, "angular"),
      webComponent: implementation(component, "webComponent")
    },
    storybook: { status: story ? "verified" : "pending", references: evidence(story) },
    tests: { status: test ? "verified" : "pending", references: evidence(test) },
    // Filled from the automated baseline and manual test records below.
    conformance: { status: "pending", references: [] },
    automatedAccessibility: { status: "not-tested", axe: "not-tested", checks: [], notAutomated: [] },
    versioning: { introduced: null, deprecated: null, replacement: null, migration: null }
  };
}

const registry = {
  schemaVersion: catalog.schemaVersion,
  registryVersion: catalog.registryVersion,
  // Set below, once the content is complete.
  generatedAt: null,
  packages: packageDefinitions.map(([directory, role, support]) => {
    const manifest = JSON.parse(
      readFileSync(resolve(root, `packages/${directory}/package.json`), "utf8")
    );
    return {
      name: manifest.name,
      version: manifest.version,
      private: manifest.private === true,
      role,
      support
    };
  }),
  components: catalog.components.map(resolveComponent).sort((a, b) => a.id.localeCompare(b.id)),
  tokenAliases: tokenAliases()
};

/** shadcn bridge variables, the Lumen tokens they forward to, and their Tailwind classes. */
function tokenAliases() {
  const require = createRequire(import.meta.url);
  const shadcnPreset = require(resolve(root, "packages/ui/src/styles/shadcn-tailwind-preset.cjs"));
  const classes = new Map();
  const visit = (section, keyPath, value) => {
    if (typeof value === "string") {
      for (const [, name] of value.matchAll(/var\((--[\w-]+)\)/g)) {
        const key = keyPath.filter((part) => part !== "DEFAULT").join("-");
        const prefixes = { colors: ["bg", "text", "border"], borderRadius: ["rounded"] }[section] ?? [];
        if (prefixes.length === 0) continue;
        const entry = { theme: section, key, classes: prefixes.map((prefix) => (key ? `${prefix}-${key}` : prefix)) };
        classes.set(name, [...(classes.get(name) ?? []), entry]);
      }
    } else if (value && typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) visit(section, [...keyPath, key], inner);
    }
  };
  for (const [section, value] of Object.entries(shadcnPreset.theme?.extend ?? {})) visit(section, [], value);
  return [...tokenUsage.bridge.entries()]
    .map(([cssVariable, targets]) => ({
      cssVariable,
      resolvesTo: targets,
      tailwind: classes.get(cssVariable) ?? []
    }))
    .sort((a, b) => a.cssVariable.localeCompare(b.cssVariable));
}
// Accessibility conformance evidence and its published report (P1.07; see
// scripts/registry/accessibility.mjs).
const accessibility = buildAccessibilityEvidence(
  root,
  registry.components,
  Object.fromEntries(catalog.components.map(({ id, noInterface }) => [id, noInterface]))
);
for (const component of registry.components) {
  const evidenceOf = accessibility.perComponent.get(component.id);
  component.conformance = evidenceOf.conformance;
  component.automatedAccessibility = evidenceOf.automatedAccessibility;
}
const accessibilityReport = accessibility.report;

// Ships in @lumen/patterns (see scripts/registry/patterns.mjs).
const { registry: patternRegistry, usage: patternUsage } = await buildPatternRegistry(
  root,
  registry,
  tokenUsage
);
registry.generatedAt = patternRegistry.generatedAt = generatedAt([
  [outputPath, registry],
  [resolve(root, patternRegistryPath), patternRegistry]
]);
const serialized = `${JSON.stringify(registry, null, 2)}\n`;
const patternSerialized = `${JSON.stringify(patternRegistry, null, 2)}\n`;

const supportMatrix = `# Lumen component support matrix

<!-- Generated by scripts/build-component-registry.mjs. Do not edit directly. -->

This matrix is generated from the versioned component registry. Package versions do not imply component maturity or accessibility conformance.

## Package versions

| Package | Version | Role | Delivery |
| --- | --- | --- | --- |
${registry.packages.map((item) => `| \`${item.name}\` | \`${item.version}\` | ${item.role} | ${item.support} |`).join("\n")}

## Component coverage

| Component | Maturity | React export | Storybook | Accessibility evidence | Conformance evidence |
| --- | --- | --- | --- | --- | --- |
${registry.components
  .map(
    (item) =>
      `| ${item.name} | ${item.lifecycle} | \`${item.implementations.react.export}\` | ${item.storybook.status} | ${item.accessibility.status} | ${item.conformance.status} |`
  )
  .join("\n")}

## Interpretation

- Lumen targets WCAG 2.2 AA. No component is claimed as verified conformant until component-specific automated and manual evidence exists. Conformance evidence and how it is decided: \`docs/accessibility-conformance.md\`.
- All component families remain Experimental until every Stable gate in \`docs/component-specifications.md\` is satisfied.
- Lumen is React-only: \`@lumen/ui\` implements all ${registry.components.length} registered families. Registry contracts stay framework-neutral so another framework can be added when a product needs one (see \`docs/roadmap.md\`).
`;

const llms = {
  package: renderLlms(root, registry, "package", patternRegistry),
  web: renderLlms(root, registry, "web", patternRegistry)
};

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes("--write")) {
    writeFileSync(outputPath, serialized);
    writeFileSync(resolve(root, patternRegistryPath), patternSerialized);
    writeFileSync(matrixOutputPath, supportMatrix);
    writeFileSync(llmsPackagePath, llms.package);
    writeFileSync(llmsWebPath, llms.web);
    writeFileSync(resolve(root, REPORT_PATH), accessibilityReport);
  } else process.stdout.write(serialized);
}

export {
  accessibility,
  accessibilityReport,
  llms,
  matrixOutputPath,
  outputPath,
  patternRegistry,
  patternSerialized,
  patternUsage,
  registry,
  root,
  serialized,
  supportMatrix,
  usage
};
