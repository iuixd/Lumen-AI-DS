import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = resolve(root, "registry/components/catalog.json");
const outputPath = resolve(root, "registry/component-registry.json");
const matrixOutputPath = resolve(root, "docs/component-support-matrix.md");
const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
const figmaFileKey = "GJBYRm6ySR7XIECFcHMgy2";
const packageDefinitions = [
  ["tokens", "foundations", "shipped"],
  ["ui", "react", "shipped"],
  ["patterns", "patterns", "shipped"],
  ["web-components", "web-components", "shipped"],
  ["angular", "angular", "shipped"],
  ["storybook", "documentation", "internal"],
  ["create-app", "tooling", "internal"]
];

const crossFramework = {
  "ai-button": ["ai-button/lumen-ai-button", "LumenAIButton"],
  button: ["button/lumen-button", "LumenButton"],
  "choice-chip": ["choice-chip/lumen-choice-chip", "LumenChoiceChip"],
  "filter-chip": ["filter-chip/lumen-filter-chip", "LumenFilterChip"],
  footer: ["footer/lumen-footer", "LumenFooter"],
  "kpi-card": ["kpi-card/lumen-kpi-card", "LumenKPICard"],
  "segmented-control": ["segmented-control/lumen-segmented-control", "LumenSegmentedControl"],
  "split-button": ["split-button/lumen-split-button", "LumenSplitButton"],
  "theme-toggle": ["theme-toggle/lumen-theme-toggle", "LumenThemeToggle"]
};

const asRepoPath = (path) => relative(root, path).split(sep).join("/");
const firstExisting = (...paths) => paths.find(existsSync) ?? null;
const evidence = (path) => (path ? [{ path: asRepoPath(path), status: "verified" }] : []);

function implementation(component, framework) {
  if (framework === "react") {
    const source = firstExisting(
      resolve(root, `packages/ui/src/${component.module}.tsx`),
      resolve(root, `packages/ui/src/${component.module}.ts`)
    );
    return {
      package: "@lumen/ui",
      export: component.name,
      source: source && asRepoPath(source),
      parity: "conformant",
      notes: "Reference implementation for the current registry record."
    };
  }

  const mapping = crossFramework[component.id];
  if (!mapping)
    return {
      package: framework === "angular" ? "@lumen/angular" : "@lumen/web-components",
      export: "",
      source: null,
      parity: "not-implemented",
      notes: "No public implementation is shipped."
    };

  const [module, baseExport] = mapping;
  const packageName = framework === "angular" ? "angular" : "web-components";
  const exportName = framework === "angular" ? `${baseExport}Component` : baseExport;
  const source = resolve(root, `packages/${packageName}/src/${module}.ts`);
  const parity = component.crossFramework ?? "pending";
  const notes =
    component.id === "button"
      ? "P0.02 reconciled the preferred contract; compatibility extensions remain documented."
      : "Implementation exists; full contract parity has not yet been proven by the registry validator.";
  return {
    package: `@lumen/${packageName}`,
    export: exportName,
    source: asRepoPath(source),
    parity,
    notes
  };
}

function resolveComponent(component) {
  const sourceBase = resolve(root, `packages/ui/src/${component.module}`);
  const story = firstExisting(`${sourceBase}.stories.tsx`, `${sourceBase}.mdx`);
  const test = firstExisting(`${sourceBase}.test.tsx`, `${sourceBase}.test.ts`);
  const figmaNodes = component.figmaNodes ?? [];
  return {
    id: component.id,
    name: component.name,
    kind: component.kind,
    lifecycle: component.lifecycle ?? "experimental",
    contractVersion: component.contractVersion ?? "1.0.0",
    description:
      component.description ??
      `${component.name} public component family. Detailed framework-neutral contract extraction is pending evidence review.`,
    guidance: component.guidance ?? {
      useWhen: [
        "Use according to the human-readable component specification and Storybook examples."
      ],
      avoidWhen: [
        "Do not use when a documented Lumen component already models the required interaction more specifically."
      ]
    },
    anatomy: component.anatomy ?? [],
    props: component.props ?? [],
    slots: component.slots ?? [],
    events: component.events ?? [],
    states: component.states ?? [],
    figma: {
      status: figmaNodes.length ? "documented" : "pending",
      fileKey: figmaNodes.length ? figmaFileKey : null,
      nodes: figmaNodes
    },
    tokens: {
      status: component.tokenDependencies?.length ? "documented" : "pending",
      dependencies: component.tokenDependencies ?? []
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
    conformance: { status: "pending", references: [] },
    versioning: { introduced: null, deprecated: null, replacement: null, migration: null }
  };
}

const registry = {
  schemaVersion: catalog.schemaVersion,
  registryVersion: catalog.registryVersion,
  generatedAt: "2026-12-23",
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
  components: catalog.components.map(resolveComponent).sort((a, b) => a.id.localeCompare(b.id))
};
const serialized = `${JSON.stringify(registry, null, 2)}\n`;

const label = (implementation) => {
  if (implementation.parity === "not-implemented") return "Not implemented";
  if (implementation.parity === "conformant") return "Conformant";
  return "Implemented; parity pending";
};
const supportMatrix = `# Lumen component support matrix

<!-- Generated by scripts/build-component-registry.mjs. Do not edit directly. -->

This matrix is generated from the versioned component registry. “Implemented; parity pending” means source exists, but the registry has no complete cross-framework conformance evidence. Package versions do not imply component maturity or accessibility conformance.

## Package versions

| Package | Version | Role | Delivery |
| --- | --- | --- | --- |
${registry.packages.map((item) => `| \`${item.name}\` | \`${item.version}\` | ${item.role} | ${item.support} |`).join("\n")}

## Component coverage

| Component | Maturity | React | Angular | Web Components | Vue | Storybook | Accessibility evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
${registry.components
  .map(
    (item) =>
      `| ${item.name} | ${item.lifecycle} | ${label(item.implementations.react)} | ${label(item.implementations.angular)} | ${label(item.implementations.webComponent)} | Not implemented | ${item.storybook.status} | ${item.accessibility.status} |`
  )
  .join("\n")}

## Interpretation

- Lumen targets WCAG 2.2 AA. No component is claimed as verified conformant until component-specific automated and manual evidence exists.
- All component families remain Experimental until every Stable gate in \`docs/component-specifications.md\` is satisfied.
- React is the reference implementation for all 80 registered families. Angular and Web Components each ship the same nine-family subset. Vue is not implemented.
`;

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes("--write")) {
    writeFileSync(outputPath, serialized);
    writeFileSync(matrixOutputPath, supportMatrix);
  } else process.stdout.write(serialized);
}

export { matrixOutputPath, outputPath, registry, root, serialized, supportMatrix };
