import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { Linter } from "eslint";

const require = createRequire(import.meta.url);
const plugin = require("../src/index.cjs");
const { advise } = require("../src/advice.cjs");
const { loadTokens } = require("../src/tokens.cjs");
const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const RULE = "@lumen/no-invisible-shadow";
const linter = new Linter({ cwd: repository });
linter.defineRule(RULE, plugin.rules["no-invisible-shadow"]);
const config = {
  parserOptions: { ecmaVersion: 2022, sourceType: "module", ecmaFeatures: { jsx: true } },
  rules: { [RULE]: "error" }
};

describe("no-invisible-shadow", () => {
  for (const [code, fixed] of [
    [
      '<a className="p-4 shadow-[var(--shadow-menu-default)]" />',
      '<a className="p-4 shadow-[shadow:var(--shadow-menu-default)]" />'
    ],
    [
      'cn("hover:shadow-[var(--shadow-a)] data-[state=open]:shadow-[var(--shadow-b)]")',
      'cn("hover:shadow-[shadow:var(--shadow-a)] data-[state=open]:shadow-[shadow:var(--shadow-b)]")'
    ],
    [
      "cn(`shadow-[var(--shadow-a),0_1px_2px_red] ${x}`)",
      "cn(`shadow-[shadow:var(--shadow-a),0_1px_2px_red] ${x}`)"
    ]
  ])
    it(`reports and fixes ${code}`, () => {
      assert.ok(linter.verify(code, config).length > 0);
      assert.equal(linter.verifyAndFix(code, config).output, fixed);
    });

  for (const code of [
    '<a className="shadow-[shadow:var(--shadow-a)]" />',
    '<a className="[box-shadow:var(--shadow-a)]" />',
    '<a className="drop-shadow-[var(--shadow-a)]" />',
    '<a className="shadow-[var(--color-brand)]" />',
    "// shadow-[var(--shadow-a)]"
  ])
    it(`allows ${code}`, () => assert.deepEqual(linter.verify(code, config), []));

  it("is not what the hardcoded-value rule advises", () => {
    const tokens = loadTokens(path.join(repository, "packages/tokens/dist/token-map.json"));
    const value = "0px 1px 2px rgba(0,0,0,0.08)";
    const advice = advise(
      { category: "shadow", value, literals: [value], utility: "shadow" },
      tokens,
      ""
    );
    assert.match(advice, /shadow-\[shadow:var\(--shadow-elevation-sm\)\]/);
    assert.doesNotMatch(advice, /shadow-\[var\(/);
  });
});
