import assert from "node:assert/strict";
import { test } from "node:test";
import {
  coverageProblems,
  isFocusVisible,
  missingChecks,
  summarize,
  unexpectedControls,
  untestedProblems
} from "../scripts/behavior/rules.mjs";
import { checkContent } from "../scripts/behavior/interactions.mjs";
import { readingOrder, waitForPictures } from "../scripts/behavior/page.mjs";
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

test("every component is tested, and every test has a component", () => {
  assert.deepEqual(untestedProblems(["button", "tabs"], ["button", "tabs"]), []);
  assert.match(untestedProblems(["button", "new"], ["button"])[0], /new: has no expected/);
  assert.match(untestedProblems(["button"], ["button", "gone"])[0], /gone: is not a component/);
});

test("a control that no expectation mentions is reported", () => {
  const nodes = [{ role: "StaticText" }, { role: "button" }, { role: "link" }];
  assert.deepEqual(unexpectedControls(nodes, [{ role: "button" }]), [{ role: "link" }]);
  assert.deepEqual(unexpectedControls(nodes.slice(0, 1), []), []);
});

test("content that is exposed wrongly is reported", async () => {
  const failures = async (nodes, expected) => {
    const failed = [];
    await checkContent({}, nodes, { controls: [], ...expected }, (id, ok) => ok || failed.push(id));
    return failed;
  };
  const line = { role: "separator", name: "" };
  const words = [
    { role: "StaticText", name: "One" },
    { role: "StaticText", name: "Two" }
  ];
  const bar = { role: "progressbar", name: "Upload", value: 40 };
  assert.deepEqual(await failures([{ role: "generic", name: "" }], { silent: true }), []);
  assert.deepEqual(await failures([line], { silent: true }), ["sr-role"]);
  assert.deepEqual(await failures([line], { hidden: ["separator"] }), ["sr-role"]);
  assert.deepEqual(await failures([{ role: "link", name: "New" }], {}), ["sr-role"]);
  assert.deepEqual(await failures(words, { text: ["One", "Two"] }), []);
  assert.deepEqual(await failures(words, { text: ["Two", "One"] }), ["sr-name"]);
  assert.deepEqual(await failures([bar], { content: [bar] }), []);
  assert.deepEqual(await failures([bar], { content: [{ ...bar, name: "Load" }] }), ["sr-name"]);
  assert.deepEqual(await failures([bar], { content: [{ ...bar, value: 50 }] }), ["sr-state"]);
  assert.deepEqual(await failures([], { content: [bar] }), ["sr-role"]);
});

test("nodes are read parent first, then each child with its own content", () => {
  const nodes = [
    { nodeId: "1", childIds: ["2", "3"] },
    { nodeId: "2", parentId: "1", childIds: ["4"] },
    { nodeId: "3", parentId: "1" },
    { nodeId: "4", parentId: "2" }
  ];
  assert.deepEqual(
    readingOrder(nodes).map(({ nodeId }) => nodeId),
    ["1", "2", "4", "3"]
  );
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

test("a picture that loads late is waited for, and one that never loads is reported", async () => {
  /** Exposes one picture from the given reading on. */
  const session = (from) => {
    let readings = 0;
    return {
      page: { evaluate: () => new Promise((resolve) => setTimeout(resolve, 1)) },
      cdp: {
        send: async () => ({
          nodes: ++readings < from ? [] : [{ nodeId: "1", role: { value: "image" } }]
        })
      }
    };
  };
  assert.equal(await waitForPictures(session(3), 1), true);
  assert.equal(await waitForPictures(session(Infinity), 1, 20), false);
  assert.equal(await waitForPictures(session(1), 2, 20), false);
});
