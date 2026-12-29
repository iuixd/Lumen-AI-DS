import assert from "node:assert/strict";
import { test } from "node:test";
import { problemText } from "../scripts/visual/report.mjs";
import { decide, isChanged, planCaptures } from "../scripts/visual/rules.mjs";

const entry = (id, title, type = "story") => ({ id, title, name: "Default", type });
const none = { changed: [], removed: [], failed: [] };

test("captures stories on desktop, and full-page stories on a phone too", () => {
  const entries = {
    a: entry("button--default", "Primitives/Button"),
    b: entry("button--docs", "Primitives/Button", "docs"),
    c: entry("layout-appshell--default", "Layout/AppShell"),
    d: entry("dashboard--default", "Governance/Dashboard")
  };
  assert.deepEqual(
    planCaptures({ entries }).map(({ id, size }) => `${id} ${size.name}`),
    [
      "button--default desktop",
      "layout-appshell--default desktop",
      "layout-appshell--default phone"
    ]
  );
});

test("ignores a few differing pixels, but not a size change", () => {
  assert.equal(isChanged({ sameSize: true, pixels: 10 }), false);
  assert.equal(isChanged({ sameSize: true, pixels: 11 }), true);
  assert.equal(isChanged({ sameSize: false, pixels: 0 }), true);
});

test("needs approval for changed and removed stories", () => {
  assert.equal(decide(none, false).ok, true);
  for (const kind of ["changed", "removed"]) {
    assert.equal(decide({ ...none, [kind]: [{}] }, false).ok, false);
    assert.equal(decide({ ...none, [kind]: [{}] }, true).ok, true);
  }
});

test("the pull request error names each story", () => {
  const item = { title: "Primitives/Button / Default", size: "desktop", theme: "dark", pixels: 23 };
  assert.equal(
    problemText({
      result: { ...none, changed: [item], removed: [item] },
      decision: { reason: "Visual changes need a review." }
    }),
    [
      "Visual changes need a review.",
      "Changed: Primitives/Button / Default (desktop, dark), 23 pixels",
      "Removed: Primitives/Button / Default (desktop, dark)"
    ].join("\n")
  );
  const many = { ...none, changed: Array(41).fill(item) };
  assert.match(problemText({ result: many, decision: { reason: "" } }), /\nand 1 more$/);
});

test("approval does not cover a story that fails to render", () => {
  assert.equal(decide({ ...none, failed: [{}] }, true).ok, false);
});
