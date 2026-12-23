import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { registry, root, serialized, supportMatrix } from "../build-component-registry.mjs";
import { createMemoryContext, createRepositoryContext } from "./context.mjs";
import { checks, formatReport, runConformance } from "./run.mjs";
import * as registryCheck from "./checks/registry.mjs";
import * as exportsCheck from "./checks/exports.mjs";
import * as storiesCheck from "./checks/stories.mjs";
import * as figmaCheck from "./checks/figma.mjs";

const errors = (findings) =>
  findings.filter((item) => item.level === "error").map((item) => item.message);
const repository = (registryOverride = registry) =>
  createRepositoryContext(root, { registry: registryOverride, serialized, supportMatrix });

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
