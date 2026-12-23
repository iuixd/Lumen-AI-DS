import assert from "node:assert/strict";
import { describe, it } from "node:test";
import registry from "../../../registry/component-registry.json" with { type: "json" };
import { filterComponents, summarizeRegistry } from "./conformance-dashboard.ts";

describe("conformance dashboard data", () => {
  it("derives the current readiness totals from the canonical registry", () => {
    const summary = summarizeRegistry(registry);

    assert.equal(summary.total, 80);
    assert.equal(summary.lifecycle.experimental, 80);
    assert.deepEqual(summary.accessibility, { pending: 79, documented: 1 });
    assert.equal(summary.frameworks.react.implemented, 80);
    assert.equal(summary.frameworks.angular.implemented, 9);
    assert.equal(summary.frameworks.webComponent.implemented, 9);
    assert.deepEqual(summary.storybook, { verified: 79, pending: 1 });
    assert.deepEqual(summary.tests, { verified: 73, pending: 7 });
    assert.deepEqual(summary.conformance, { pending: 80 });
  });

  it("combines query, framework, lifecycle, and evidence filters", () => {
    const results = filterComponents(registry.components, {
      query: "button",
      lifecycle: "experimental",
      framework: "angular",
      evidence: "documented"
    });

    assert.deepEqual(
      results.map(({ id }) => id),
      ["button"]
    );
  });
});
