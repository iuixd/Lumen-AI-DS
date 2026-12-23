import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  llms,
  patternRegistry,
  patternSerialized,
  patternUsage,
  registry,
  root,
  serialized,
  supportMatrix,
  usage
} from "../build-component-registry.mjs";
import { createMemoryContext, createRepositoryContext } from "./context.mjs";
import { checks, formatReport, runConformance } from "./run.mjs";
import * as registryCheck from "./checks/registry.mjs";
import * as exportsCheck from "./checks/exports.mjs";
import * as storiesCheck from "./checks/stories.mjs";
import * as figmaCheck from "./checks/figma.mjs";
import * as tokensCheck from "./checks/tokens.mjs";
import * as dtcgCheck from "./checks/dtcg.mjs";
import * as patternsCheck from "./checks/patterns.mjs";
import { loadDtcg } from "./load-dtcg.mjs";

const dtcg = await loadDtcg(root);

const errors = (findings) =>
  findings.filter((item) => item.level === "error").map((item) => item.message);
const repository = (registryOverride = registry) =>
  createRepositoryContext(root, {
    registry: registryOverride,
    serialized,
    supportMatrix,
    tokenUsage: usage,
    llms,
    patternRegistry,
    patternSerialized,
    patternUsage,
    dtcg
  });

const implementation = (overrides = {}) => ({
  package: "@lumen/x",
  export: "",
  source: null,
  parity: "not-implemented",
  ...overrides
});
const component = (overrides = {}) => ({
  id: "widget",
  props: [],
  slots: [],
  events: [],
  figma: { status: "pending", fileKey: null, nodes: [] },
  storybook: { status: "pending", references: [] },
  implementations: {
    react: implementation({
      package: "@lumen/ui",
      export: "Widget",
      source: "ui/Widget.tsx",
      parity: "conformant"
    }),
    angular: implementation(),
    webComponent: implementation()
  },
  ...overrides
});
const memory = (files, components) =>
  createMemoryContext(files, {
    registry: { schemaVersion: "test", registryVersion: "test", components }
  });

describe("conformance suite against the repository", () => {
  it("passes every check on the committed registry", () => {
    const report = runConformance(repository());
    assert.equal(report.ok, true, formatReport(report, { verbose: true }));
    assert.deepEqual(
      report.checks.map((check) => check.id),
      checks.map((check) => check.id)
    );
  });

  it("produces a versioned JSON report shape", () => {
    const report = runConformance(repository());
    assert.equal(report.reportVersion, "1.0.0");
    for (const result of report.checks) {
      assert.ok(["pass", "fail"].includes(result.status));
      for (const item of result.findings)
        assert.ok(["error", "warning", "unverifiable", "info"].includes(item.level));
    }
  });

  it("reports a crashing check as a failure instead of throwing", () => {
    const report = runConformance(repository(), [
      {
        id: "boom",
        title: "boom",
        run: () => {
          throw new Error("x");
        }
      }
    ]);
    assert.equal(report.ok, false);
    assert.match(report.checks[0].findings[0].message, /check crashed/);
  });
});

describe("registry check", () => {
  it("rejects duplicate component ids", () => {
    const duplicate = structuredClone(registry);
    duplicate.components.push(structuredClone(duplicate.components[0]));
    const messages = errors(registryCheck.run(repository(duplicate)));
    assert.ok(messages.some((message) => message.startsWith("duplicate component id")));
  });

  it("rejects a stale generated registry", () => {
    const context = createRepositoryContext(root, { registry, serialized: "{}\n", supportMatrix });
    assert.ok(errors(registryCheck.run(context)).some((message) => message.includes("is stale")));
  });
});

describe("exports check", () => {
  const files = {
    "ui/Widget.tsx": "export const Widget = () => null;\nexport type WidgetProps = {};"
  };

  it("accepts a declared React export", () => {
    assert.deepEqual(errors(exportsCheck.run(memory(files, [component()]))), []);
  });

  it("flags a React export name that the source does not declare", () => {
    const broken = component();
    broken.implementations.react.export = "Display Name";
    const messages = errors(exportsCheck.run(memory(files, [broken])));
    assert.ok(messages.some((message) => message.includes("does not export Display Name")));
  });

  it("does not count type-only exports", () => {
    const typed = component();
    typed.implementations.react.export = "WidgetProps";
    assert.equal(errors(exportsCheck.run(memory(files, [typed]))).length, 1);
  });

  it("reports an unresolved export * as unverifiable, not an error", () => {
    const star = { "ui/Widget.tsx": 'export * from "./elsewhere";' };
    const findings = exportsCheck.run(memory(star, [component()]));
    assert.deepEqual(errors(findings), []);
    assert.equal(findings[0].level, "unverifiable");
  });
});

describe("stories check", () => {
  const withStory = (story) => [
    memory(
      {
        "ui/Widget.tsx": "export const Widget = () => null;",
        "ui/Other.tsx": "",
        "ui/Widget.stories.tsx": story
      },
      [
        component({
          storybook: {
            status: "verified",
            references: [{ path: "ui/Widget.stories.tsx", status: "verified" }]
          }
        })
      ]
    )
  ];

  it("accepts a satisfies-Meta story targeting the registered source", () => {
    const story =
      'import { Widget } from "./Widget";\nconst meta = { title: "Primitives/Widget", component: Widget } satisfies Meta;\nexport default meta;';
    assert.deepEqual(errors(storiesCheck.run(...withStory(story))), []);
  });

  it("flags a title outside the allowed sections", () => {
    const story =
      'import { Widget } from "./Widget";\nexport default { title: "Misc/Widget", component: Widget };';
    assert.ok(
      errors(storiesCheck.run(...withStory(story))).some((message) =>
        message.includes("outside the allowed sections")
      )
    );
  });

  it("flags a story whose component comes from another module", () => {
    const story =
      'import { Other } from "./Other";\nexport default { title: "Primitives/Widget", component: Other };';
    assert.ok(
      errors(storiesCheck.run(...withStory(story))).some((message) =>
        message.includes("not the registered source")
      )
    );
  });
});

describe("figma check", () => {
  const doc = { "docs/figma-source.md": "- **File key:** `GOODKEY`" };
  const mapped = (figma) => component({ figma });

  it("flags a non-canonical file key and malformed node IDs", () => {
    const messages = errors(
      figmaCheck.run(
        memory(doc, [mapped({ status: "documented", fileKey: "OTHER", nodes: ["12-34"] })])
      )
    );
    assert.ok(messages.some((message) => message.includes("does not match canonical GOODKEY")));
    assert.ok(messages.some((message) => message.includes("not in 123:456 form")));
  });

  it("flags an unmapped record that claims documentation", () => {
    const messages = errors(
      figmaCheck.run(memory(doc, [mapped({ status: "documented", fileKey: null, nodes: [] })]))
    );
    assert.ok(messages.some((message) => message.includes("must have status pending")));
  });

  it("warns when two families share a node", () => {
    const figma = { status: "documented", fileKey: "GOODKEY", nodes: ["1:2"] };
    const findings = figmaCheck.run(
      memory(doc, [mapped(figma), { ...mapped(figma), id: "alias" }])
    );
    assert.deepEqual(errors(findings), []);
    assert.ok(
      findings.some((item) => item.level === "warning" && item.message.includes("shared by"))
    );
  });
});

describe("tokens check", () => {
  const withUsage = (entries) => ({ ...memory({}, []), tokenUsage: new Map(entries) });

  it("errors on a reference no token or alias defines", () => {
    const messages = errors(
      tokensCheck.run(
        withUsage([["widget", { dependencies: [], aliases: [], unresolved: ["--missing"] }]])
      )
    );
    assert.deepEqual(messages, ["references --missing, which no token or bridge alias defines"]);
  });

  it("passes when every reference resolves, and is unverifiable without data", () => {
    assert.deepEqual(
      tokensCheck.run(
        withUsage([["widget", { dependencies: ["--a"], aliases: [], unresolved: [] }]])
      ),
      []
    );
    assert.equal(tokensCheck.run(memory({}, []))[0].level, "unverifiable");
  });
});

describe("dtcg check", () => {
  const css = [
    ":root {",
    "  --breakpoint-tablet: 768px;",
    "  --breakpoint-desktop: 1024px;",
    "  --color-bg: #FFFFFF;",
    "  --text-h1-size: 60px;",
    "}",
    "",
    '[data-theme="dark"] {',
    "  --color-bg: #262626;",
    "}",
    "",
    "@media (max-width: 767px) {",
    "  :root {",
    "  --text-h1-size: 48px;",
    "  }",
    "}"
  ].join("\n");
  const color = (hex) => ({
    colorSpace: "srgb",
    components: [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255),
    hex
  });
  const tokens = (bg, size) => ({
    "breakpoint.tablet": {
      type: "dimension",
      value: { value: 768, unit: "px" },
      extensions: { cssVariable: "--breakpoint-tablet" }
    },
    "breakpoint.desktop": {
      type: "dimension",
      value: { value: 1024, unit: "px" },
      extensions: { cssVariable: "--breakpoint-desktop" }
    },
    "color.bg": { type: "color", value: color(bg), extensions: { cssVariable: "--color-bg" } },
    "text.h1.size": {
      type: "dimension",
      value: { value: size, unit: "px" },
      extensions: { cssVariable: "--text-h1-size" }
    }
  });
  const context = (permutations, extra = {}) => ({
    ...memory({ [dtcgCheck.CSS_PATH]: css }, []),
    dtcg: { warnings: [], permutations, ...extra }
  });

  it("passes when every combination matches the CSS", () => {
    const permutations = [
      { input: { theme: "light", viewport: "desktop" }, tokens: tokens("#ffffff", 60) },
      { input: { theme: "dark", viewport: "mobile" }, tokens: tokens("#262626", 48) }
    ];
    assert.deepEqual(errors(dtcgCheck.run(context(permutations))), []);
  });

  it("errors on a value that differs, a missing token, and a parser rejection", () => {
    const wrong = tokens("#ffffff", 60);
    delete wrong["breakpoint.desktop"];
    const messages = errors(
      dtcgCheck.run(context([{ input: { theme: "dark", viewport: "desktop" }, tokens: wrong }]))
    );
    assert.deepEqual(messages, [
      "theme=dark, viewport=desktop: color.bg (--color-bg) is #ffffff in DTCG but #262626 in CSS",
      "theme=dark, viewport=desktop: --breakpoint-desktop has no DTCG token"
    ]);
    assert.match(
      errors(dtcgCheck.run(context([], { error: "bad" })))[0],
      /rejected the export: bad/
    );
    assert.equal(dtcgCheck.run(memory({}, []))[0].level, "unverifiable");
  });

  it("loads the committed export: six combinations, one token per CSS variable", () => {
    assert.equal(dtcg.error, undefined);
    assert.equal(dtcg.permutations.length, 6);
    const variables = dtcgCheck.cssBlocks(repository().read(dtcgCheck.CSS_PATH)).root.size;
    for (const { tokens: set } of dtcg.permutations)
      assert.equal(Object.keys(set).length, variables);
  });
});

describe("patterns check", () => {
  const packages = [
    { name: "@lumen/ui", version: "1.0.0" },
    { name: "@lumen/patterns", version: "0.2.0" }
  ];
  const pattern = (overrides = {}) => ({
    id: "page",
    name: "Page",
    source: "packages/patterns/src/Page.tsx",
    api: [{ export: "Page", props: [] }],
    composes: { components: ["card"], otherExports: [], patterns: [] },
    ...overrides
  });
  const context = (
    patterns,
    { files = {}, patternsVersion = "0.2.0", usage = new Map() } = {}
  ) => ({
    ...createMemoryContext(
      {
        "packages/patterns/src/index.ts": 'export * from "./Page";\nexport * from "./Other";\n',
        "packages/patterns/src/Page.tsx": "export function Page() { return null; }\n",
        // Minimal fixtures; the repository suite validates the real schema.
        [patternsCheck.PATTERN_SCHEMA_PATH]: "{}",
        ...files
      },
      {
        registry: {
          schemaVersion: "test",
          registryVersion: "test",
          packages,
          components: [{ id: "card" }]
        },
        patternRegistry: {
          package: { name: "@lumen/patterns", version: patternsVersion },
          componentRegistry: { version: "1.0.0" },
          patterns
        },
        patternUsage: usage
      }
    )
  });

  it("errors on an unregistered pattern, a missing export, and an unknown family", () => {
    const messages = errors(
      patternsCheck.run(
        context([
          pattern({
            api: [{ export: "Missing", props: [] }],
            composes: { components: ["nope"], otherExports: [], patterns: [] }
          })
        ])
      )
    );
    assert.deepEqual(messages, [
      "packages/patterns/pattern-registry.json is missing; run corepack pnpm registry:build",
      "Other is exported by @lumen/patterns but not registered",
      "packages/patterns/src/Page.tsx does not export Missing",
      "composes nope, which is not a registered component family"
    ]);
  });

  it("errors on a version mismatch and an unresolved token, and is unverifiable without data", () => {
    const usage = new Map([["page", { unresolved: ["--gone"] }]]);
    const messages = errors(
      patternsCheck.run(
        context([pattern()], {
          files: {
            "packages/patterns/pattern-registry.json": "{}",
            "packages/patterns/src/index.ts": 'export * from "./Page";\n'
          },
          patternsVersion: "0.1.0",
          usage
        })
      )
    );
    assert.deepEqual(messages, [
      "records @lumen/patterns 0.1.0, package is 0.2.0",
      "references --gone, which no token or bridge alias defines"
    ]);
    assert.equal(patternsCheck.run(memory({}, []))[0].level, "unverifiable");
  });
});

describe("generated registry facts", () => {
  const record = (id) => registry.components.find((item) => item.id === id);
  const api = (id, name) =>
    record(id).implementations.react.api.find((item) => item.export === name);
  const prop = (id, name, propName) => api(id, name).props.find((item) => item.name === propName);

  it("spells out literal unions, defaults, and deprecations from source", () => {
    assert.match(prop("badge", "Badge", "status").type, /"light-blue"/);
    assert.equal(prop("badge", "Badge", "status").default, '"default"');
    assert.equal(prop("badge", "Badge", "tone").deprecated, true);
    assert.equal(prop("button", "Button", "size").default, '"md"');
    assert.equal(api("button", "Button").element, "HTMLButtonElement");
  });

  it("records library-declared props with their origin", () => {
    assert.equal(prop("dialog", "Dialog", "onOpenChange").origin, "@radix-ui/react-dialog");
  });

  it("keeps an authored contract and generates every other family", () => {
    assert.equal(record("button").propsSource, "contract");
    assert.equal(record("badge").propsSource, "react-source");
    assert.equal(
      registry.components.filter((item) => item.propsSource === "none").length <= 1,
      true
    );
  });

  it("derives token dependencies from compiled styles, resolving shadcn aliases", () => {
    const card = record("card").tokens;
    assert.ok(card.aliases.includes("--card"));
    assert.ok(card.dependencies.includes("--color-background-raised"));
    assert.ok(record("stack").tokens.dependencies.includes("--spacing-*"));
    assert.ok(record("button").tokens.dependencies.includes("--color-button-primary-bg"));
  });
});
