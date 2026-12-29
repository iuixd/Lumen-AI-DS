import assert from "node:assert/strict";
import { describe, it } from "node:test";
import registry from "../../ui/component-registry.json" with { type: "json" };
import behavior from "../a11y-behavior.json" with { type: "json" };
import {
  attentionItems,
  awaitsManualTesting,
  checkRegistry,
  EVIDENCE_COLUMNS,
  EVIDENCE_NOT_SHOWN,
  filterComponents,
  NO_FILTERS,
  readinessRows,
  sortComponents,
  summarizeRegistry,
  toneOf
} from "./conformance-dashboard.ts";

describe("conformance dashboard data", () => {
  it("derives the current readiness totals from the canonical registry", () => {
    const summary = summarizeRegistry(registry);

    assert.equal(summary.total, 80);
    assert.equal(summary.lifecycle.experimental, 80);
    assert.deepEqual(summary.accessibility, { pending: 1, documented: 79 });
    assert.equal(summary.reactImplemented, 80);
    assert.deepEqual(summary.storybook, { verified: 79, pending: 1 });
    assert.deepEqual(summary.tests, { verified: 76, pending: 4 });
    // P1.07: conformance evidence comes from the automated scan baseline and
    // manual test records; ai-capabilities has no story, so nothing is scanned.
    assert.deepEqual(summary.conformance, { documented: 79, pending: 1 });
  });

  it("counts automated accessibility results", () => {
    const { automatedAccessibility } = summarizeRegistry(registry);
    assert.deepEqual(automatedAccessibility, { "not-applicable": 1, pass: 79 });
    const passing = filterComponents(registry.components, {
      query: "",
      lifecycle: "all",
      evidence: "automated-pass"
    });
    assert.deepEqual(passing.map(({ id }) => id).sort(), Object.keys(behavior.components).sort());
  });

  it("shows every kind of evidence in the registry, or says why not", () => {
    const shown = EVIDENCE_COLUMNS.map(({ key }) => key);
    const evidence = new Set(
      registry.components.flatMap((component) =>
        Object.keys(component).filter((key) => typeof component[key]?.status === "string")
      )
    );
    for (const key of evidence)
      assert.ok(
        shown.includes(key) || EVIDENCE_NOT_SHOWN[key],
        `The dashboard does not show "${key}". Add it to EVIDENCE_COLUMNS, or to EVIDENCE_NOT_SHOWN with a reason.`
      );
  });

  it("combines query, lifecycle, and evidence filters", () => {
    const results = filterComponents(registry.components, {
      query: "button",
      lifecycle: "experimental",
      evidence: "documented"
    });

    assert.deepEqual(
      results.map(({ id }) => id),
      ["ai-button", "button", "button-group", "icon-button", "split-button"]
    );
  });

  it("keeps not applicable out of the readiness totals", () => {
    const rows = readinessRows(summarizeRegistry(registry));
    const automated = rows.find(({ key }) => key === "automatedAccessibility");
    assert.deepEqual([automated.done, automated.total, automated.notApplicable], [79, 79, 1]);
    for (const row of rows) {
      assert.equal(row.done + row.pending + row.failing, row.total, row.label);
      assert.equal(row.total + row.notApplicable, registry.components.length, row.label);
    }
  });

  it("lists every component with pending evidence, the worst first", () => {
    assert.deepEqual(
      attentionItems(registry.components).map(({ id, gaps }) => [id, gaps.map(({ key }) => key)]),
      [
        ["ai-capabilities", ["conformance", "accessibility", "storybook"]],
        ["container", ["tests"]],
        ["file-drop-overlay", ["tests"]],
        ["grid", ["tests"]],
        ["stack", ["tests"]]
      ]
    );
    const [button] = registry.components.filter(({ id }) => id === "button");
    const failing = { ...button, automatedAccessibility: { status: "fail" } };
    const [first] = attentionItems([...registry.components, { ...failing, id: "x", name: "X" }]);
    assert.equal(first.id, "x");
    assert.equal(awaitsManualTesting(button), true);
    assert.equal(awaitsManualTesting(failing), false);
  });

  it("counts missing and unknown evidence as pending, never as a pass", () => {
    const [component] = registry.components;
    const incomplete = { ...component, tests: undefined };
    assert.deepEqual(attentionItems([incomplete])[0].gaps, [
      { key: "tests", label: "Tests", status: "missing" }
    ]);
    assert.equal(toneOf("a-new-status"), "pending");
    assert.equal(
      filterComponents([incomplete], { ...NO_FILTERS, evidence: "needs-attention" }).length,
      1
    );
  });

  it("sorts the least ready first, and keeps equal rows in name order", () => {
    const ids = (sort) => sortComponents(registry.components, sort, "en").map(({ id }) => id);
    const byTests = ids({ key: "tests", direction: "ascending" });
    assert.deepEqual(byTests.slice(0, 4), ["container", "file-drop-overlay", "grid", "stack"]);
    assert.deepEqual(ids({ key: "tests", direction: "descending" }).slice(-4), byTests.slice(0, 4));
    assert.equal(ids({ key: "gaps", direction: "ascending" })[0], "ai-capabilities");
    assert.deepEqual(
      ids({ key: "name", direction: "descending" }),
      ids({ key: "name", direction: "ascending" }).reverse()
    );
  });

  it("reports a registry it cannot show", () => {
    assert.equal(checkRegistry(registry).ok, true);
    for (const broken of [
      null,
      {},
      { components: [] },
      { components: [{ id: "a" }] },
      {
        components: [
          { id: "a", name: "A" },
          { id: "a", name: "B" }
        ]
      }
    ])
      assert.equal(checkRegistry(broken).ok, false, JSON.stringify(broken));
  });
});
