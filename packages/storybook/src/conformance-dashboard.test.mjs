import assert from "node:assert/strict";
import { describe, it } from "node:test";
import registry from "../../ui/component-registry.json" with { type: "json" };
import {
  EVIDENCE_COLUMNS,
  EVIDENCE_NOT_SHOWN,
  filterComponents,
  summarizeRegistry
} from "./conformance-dashboard.ts";

describe("conformance dashboard data", () => {
  it("derives the current readiness totals from the canonical registry", () => {
    const summary = summarizeRegistry(registry);

    assert.equal(summary.total, 80);
    assert.equal(summary.lifecycle.experimental, 80);
    assert.deepEqual(summary.accessibility, { pending: 79, documented: 1 });
    assert.equal(summary.reactImplemented, 80);
    assert.deepEqual(summary.storybook, { verified: 79, pending: 1 });
    assert.deepEqual(summary.tests, { verified: 74, pending: 6 });
    // P1.07: conformance evidence comes from the automated scan baseline and
    // manual test records; ai-capabilities has no story, so nothing is scanned.
    assert.deepEqual(summary.conformance, { documented: 79, pending: 1 });
  });

  it("counts automated accessibility results", () => {
    const { automatedAccessibility } = summarizeRegistry(registry);
    assert.deepEqual(automatedAccessibility, { incomplete: 67, "not-tested": 1, pass: 12 });
    const passing = filterComponents(registry.components, {
      query: "",
      lifecycle: "all",
      evidence: "automated-pass"
    });
    assert.deepEqual(
      passing.map(({ id }) => id),
      [
        "accordion",
        "button",
        "checkbox",
        "dialog",
        "input",
        "input-group",
        "radio-group",
        "sheet",
        "switch",
        "textarea",
        "toast",
        "tooltip"
      ]
    );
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
});
