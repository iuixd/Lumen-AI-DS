import assert from "node:assert/strict";
import { test } from "node:test";
import {
  coverageProblems,
  isFocusVisible,
  missingChecks,
  summarize
} from "../scripts/behavior/rules.mjs";
import { githubError } from "../../../scripts/github.mjs";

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

test("a problem with several lines stays one GitHub error", () => {
  assert.equal(
    githubError("Keyboard and accessibility tree check", "100%\nof it"),
    "::error title=Keyboard and accessibility tree check::100%25%0Aof it"
  );
});

test("a check fails for the component when it fails in any story or theme", () => {
  const results = [
    { component: "button", checks: { "kbd-reach": "pass", "sr-name": "fail" } },
    { component: "button", checks: { "kbd-reach": "pass", "sr-name": "pass" } }
  ];
  const [component] = components;
  const record = summarize([{ ...component, notApplicable: { "sr-state": "why" } }], results);
  assert.deepEqual(record.button.checks, {
    "kbd-reach": { result: "pass" },
    "sr-name": { result: "fail" },
    "sr-state": { result: "not-applicable", notes: "why" }
  });
  assert.deepEqual(missingChecks(record, ["kbd-reach", "sr-state"]), []);
  assert.match(missingChecks(record, ["kbd-trap"])[0], /button: kbd-trap was not checked/);
});
