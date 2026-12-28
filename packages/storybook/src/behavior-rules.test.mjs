import assert from "node:assert/strict";
import { test } from "node:test";
import { coverageProblems, isFocusVisible } from "../scripts/behavior/rules.mjs";

const components = [{ id: "button", prefix: "button--", stories: { default: {}, disabled: {} } }];
const index = (...ids) => ({
  entries: Object.fromEntries(ids.map((id) => [id, { id, type: "story" }]))
});

test("a focus indicator must go around most of the control", () => {
  const box = { width: 24, height: 24 };
  assert.equal(isFocusVisible({ ...box, pixels: 0 }), false);
  assert.equal(isFocusVisible({ ...box, pixels: 24 }), false);
  assert.equal(isFocusVisible({ ...box, pixels: 96 }), true);
});

test("every story of a tested component needs expected behavior", () => {
  assert.deepEqual(
    coverageProblems(components, index("button--default", "button--disabled", "other--new")),
    []
  );
  assert.match(
    coverageProblems(components, index("button--default", "button--disabled", "button--new"))[0],
    /"new" has no expected behavior/
  );
  assert.match(coverageProblems(components, index("button--default"))[0], /"disabled" no longer/);
});
