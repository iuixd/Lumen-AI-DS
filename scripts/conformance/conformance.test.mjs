import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  accessibility,
  accessibilityReport,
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
import * as accessibilityCheck from "./checks/accessibility.mjs";
import {
  automatedChecks,
  automatedStatus,
  BEHAVIOR_PATH,
  EVIDENCE_SCHEMA_PATH,
  manualStatus,
  protocol,
  REPORT_PATH
} from "../registry/accessibility.mjs";
import { addressSource } from "../registry/llms.mjs";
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
    accessibility,
    accessibilityReport,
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
      'import { Widget } from "./Widget";\nconst meta = { title: "Actions/Widget", component: Widget } satisfies Meta;\nexport default meta;';
    assert.deepEqual(errors(storiesCheck.run(...withStory(story))), []);
  });

  it("reads the address from the id above the title, or else from the title", () => {
    assert.equal(
      addressSource('{\n  id: "primitives-widget",\n  title: "Actions/Widget"'),
      "primitives-widget"
    );
    assert.equal(addressSource('{ title: "Actions/Widget", args: { id: "x" } }'), "Actions/Widget");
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
      'import { Other } from "./Other";\nexport default { title: "Actions/Widget", component: Other };';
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

describe("accessibility evidence", () => {
  const checksFor = (category, result = "pass") =>
    protocol.checks
      .filter((check) => check.category === category)
      .map((check) => ({ id: check.id, result }));
  const run = (assistiveTechnology, browser, overrides = {}) => ({
    date: "2026-12-01",
    tester: "Test team",
    protocolVersion: protocol.version,
    uiVersion: "1.1.0",
    environment: {
      assistiveTechnology,
      ...(assistiveTechnology === "keyboard" ? {} : { assistiveTechnologyVersion: "1" }),
      browser,
      browserVersion: "1",
      os: "Test OS"
    },
    checks: checksFor(assistiveTechnology === "keyboard" ? "keyboard" : "screen-reader"),
    ...overrides
  });
  const complete = () => [
    run("keyboard", "chrome"),
    run("nvda", "firefox"),
    run("voiceover", "safari")
  ];

  it("verifies only when the latest run of every required combination passes", () => {
    assert.equal(manualStatus({ runs: complete() }).status, "verified");
    assert.equal(manualStatus({ runs: complete().slice(0, 2) }).status, "documented");
    assert.equal(manualStatus(null).status, "pending");
    // VoiceOver in Chrome is not the required combination.
    const wrongBrowser = [...complete().slice(0, 2), run("voiceover", "chrome")];
    assert.equal(manualStatus({ runs: wrongBrowser }).status, "documented");
    // A newer failing run replaces an older pass.
    const regressed = [
      ...complete(),
      run("nvda", "chrome", {
        date: "2026-12-02",
        checks: [
          ...checksFor("screen-reader").slice(1),
          { id: "sr-role", result: "fail", notes: "x" }
        ]
      })
    ];
    const status = manualStatus({ runs: regressed });
    assert.equal(status.status, "documented");
    assert.equal(status.combinations.find((item) => item.id === "nvda").result, "fail");
    // A run missing a check is incomplete, not a pass.
    const partial = [
      complete()[0],
      run("nvda", "chrome", { checks: checksFor("screen-reader").slice(1) }),
      complete()[2]
    ];
    assert.equal(manualStatus({ runs: partial }).combinations[1].result, "incomplete");
    // Runs of another protocol version do not count.
    const old = complete().map((item) => ({ ...item, protocolVersion: "0.9" }));
    assert.equal(manualStatus({ runs: old }).status, "documented");
  });

  const context = (records, { report = "report", generated = "report" } = {}) =>
    createMemoryContext(
      {
        [EVIDENCE_SCHEMA_PATH]: readFileSync(resolve(root, EVIDENCE_SCHEMA_PATH), "utf8"),
        "registry/components/catalog.json": JSON.stringify({ components: [{ id: "button" }] }),
        [REPORT_PATH]: report
      },
      {
        accessibility: {
          records: new Map(Object.entries(records)),
          perComponent: new Map()
        },
        accessibilityReport: generated
      }
    );
  const record = (runs, component = "button") => ({
    path: `registry/accessibility/${component}.json`,
    record: { component, runs }
  });

  it("accepts a valid record and a current report", () => {
    assert.deepEqual(errors(accessibilityCheck.run(context({ button: record(complete()) }))), []);
  });

  it("rejects records that break the schema or the protocol", () => {
    const found = errors(
      accessibilityCheck.run(
        context({
          button: record([
            run("keyboard", "chrome", { date: "2026-02-30" }),
            run("nvda", "chrome", {
              date: "2999-01-01",
              checks: [
                { id: "sr-role", result: "pass" },
                { id: "sr-role", result: "pass" },
                { id: "kbd-reach", result: "pass" },
                { id: "sr-made-up", result: "pass" },
                { id: "sr-name", result: "not-applicable" }
              ]
            })
          ]),
          widget: record([], "button")
        })
      )
    );
    const expected = [
      "runs[0]: 2026-02-30 is not a real date",
      "runs[1]: 2999-01-01 is in the future",
      "runs[1]: check sr-role is recorded twice",
      "runs[1]: kbd-reach is a keyboard check, not part of a nvda run",
      "runs[1]: unknown check sr-made-up",
      "schema: /runs/1/checks/4 must have required property 'notes'",
      'component "button" does not match the file name',
      'no component "widget" in the catalog'
    ];
    for (const message of expected)
      assert.ok(
        found.some((item) => item.includes(message)),
        `missing: ${message}\n${found.join("\n")}`
      );
  });

  const behavior = (overrides = {}) => ({
    checks: {
      ...Object.fromEntries(automatedChecks.map((id) => [id, { result: "pass" }])),
      ...overrides
    }
  });

  it("reports an automated pass only for a clean scan and complete passing checks", () => {
    const clean = { status: "verified" };
    const reason = { "kbd-focus-return": { result: "not-applicable", notes: "x" } };
    assert.equal(automatedStatus(clean, behavior()).status, "pass");
    assert.equal(automatedStatus(clean, behavior(reason)).status, "pass");
    assert.equal(automatedStatus(clean, undefined).status, "incomplete");
    assert.equal(automatedStatus({ status: "pending" }, behavior()).status, "incomplete");
    assert.equal(automatedStatus({ status: "pending" }, undefined).status, "not-tested");
    const data = automatedStatus({ status: "pending" }, undefined, "Only data.");
    assert.deepEqual([data.status, data.notes], ["not-applicable", "Only data."]);
    // The reason never hides evidence that exists.
    assert.equal(automatedStatus({ status: "documented" }, undefined, "Only data.").status, "fail");
    assert.equal(automatedStatus({ status: "documented" }, behavior()).status, "fail");
    assert.equal(
      automatedStatus(clean, behavior({ "kbd-reach": { result: "fail" } })).status,
      "fail"
    );
    const partial = behavior();
    delete partial.checks["kbd-reach"];
    assert.equal(automatedStatus(clean, partial).status, "incomplete");
  });

  it("never lets an automated pass count toward verified", () => {
    for (const component of registry.components) {
      const { conformance, automatedAccessibility } = component;
      assert.ok(!conformance.references.some((item) => item.path === BEHAVIOR_PATH));
      assert.ok(automatedAccessibility.notAutomated.includes("sr-announcements"));
    }
    const button = registry.components.find((item) => item.id === "button");
    assert.equal(button.automatedAccessibility.status, "pass");
    assert.equal(button.conformance.status, "documented");
  });

  it("rejects automated results for unknown components or with missing checks", () => {
    const incomplete = behavior();
    delete incomplete.checks["sr-name"];
    const base = context({});
    base.accessibility.behavior = { button: incomplete, widget: behavior() };
    assert.deepEqual(errors(accessibilityCheck.run(base)), [
      `${BEHAVIOR_PATH}: button has no result for sr-name`,
      `${BEHAVIOR_PATH}: no component "widget" in the catalog`
    ]);
  });

  it("fails when the published report is stale", () => {
    assert.deepEqual(errors(accessibilityCheck.run(context({}, { report: "old" }))), [
      `${REPORT_PATH} is stale; run pnpm registry:build`
    ]);
  });
});
