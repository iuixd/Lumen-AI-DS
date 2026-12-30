import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, count, format, update } from "../lint-baseline.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const parser = createRequire(import.meta.url).resolve("@typescript-eslint/parser");
const item = (value, file = "a.tsx", category = "spacing") => ({ file, category, value });

describe("the lint baseline", () => {
  const baseline = count([item("7px"), item("7px"), item("9px")]);

  it("accepts what it records, in any order", () => {
    const result = compare([item("9px"), item("7px"), item("7px")], baseline);
    assert.deepEqual(result, { added: [], fixed: [] });
  });

  it("reports a new value, the same value in another file, and another category", () => {
    const now = [item("7px"), item("7px"), item("9px")];
    for (const extra of [item("8px"), item("7px", "b.tsx"), item("7px", "a.tsx", "radius")])
      assert.deepEqual(compare([...now, extra], baseline).added, [extra]);
  });

  it("reports one more copy of a recorded value", () => {
    const { added } = compare([item("7px"), item("7px"), item("7px"), item("9px")], baseline);
    assert.equal(added.length, 3, "every copy, because any of them can be the new one");
  });

  it("asks to remove a value that is fixed, also in part", () => {
    const { added, fixed } = compare([item("7px")], baseline);
    assert.deepEqual(added, []);
    assert.deepEqual(
      fixed.map(({ value }) => value),
      ["7px", "9px"]
    );
  });

  it("does not call a file fixed that was not checked", () => {
    assert.deepEqual(compare([], baseline, () => false).fixed, []);
  });

  it("only shrinks, unless new values are allowed", () => {
    const now = [item("7px"), item("8px")];
    assert.deepEqual(update(now, baseline), count([item("7px")]));
    assert.deepEqual(update(now, baseline, { allowNew: true }), count(now));
  });

  it("is written in a fixed order", () => {
    const items = [item("9px", "b.tsx"), item("7px"), item("5px")];
    assert.equal(format(count(items)), format(count(items.toReversed())));
  });
});

describe("pnpm lint", () => {
  let folder;
  const write = (name, content) => {
    mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    writeFileSync(path.join(folder, name), content);
  };
  const lint = (...args) => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [
        path.join(root, "scripts/lint.mjs"),
        "--root",
        folder,
        "--baseline",
        "baseline.json",
        ...args
      ],
      { cwd: folder, encoding: "utf8" }
    );
    return { status, output: stdout + stderr };
  };
  const recorded = () => JSON.parse(readFileSync(path.join(folder, "baseline.json"), "utf8")).files;
  const box = (...names) => `export const A = () => <div className="${names.join(" ")}" />;\n`;

  before(() => {
    folder = mkdtempSync(path.join(tmpdir(), "lumen-lint-"));
    const options = { tokenMap: path.join(root, "packages/tokens/dist/token-map.json") };
    write(
      ".eslintrc.cjs",
      `module.exports = { root: true, parser: ${JSON.stringify(parser)}, plugins: ["@lumen"],
        parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
        rules: { "@lumen/no-hardcoded-values": ["error", ${JSON.stringify(options)}] } };`
    );
  });
  after(() => rmSync(folder, { recursive: true, force: true }));

  it("follows a value from new, to recorded, to fixed", () => {
    write("src/a.tsx", box("p-[7px]"));
    let run = lint();
    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /Hardcoded spacing "7px"/);

    assert.equal(lint("--update-baseline").status, 1, "an update must not accept a new value");
    assert.deepEqual(recorded(), {});
    assert.equal(lint("--update-baseline", "--allow-new").status, 0);
    assert.deepEqual(recorded(), { "src/a.tsx": { spacing: { "7px": 1 } } });

    write("src/a.tsx", `\n\n// moved\n${box("flex", "p-[7px]")}`);
    run = lint();
    assert.equal(run.status, 0, run.output);

    write("src/a.tsx", box("p-[7px]", "m-[7px]"));
    run = lint();
    assert.equal(run.status, 1);
    assert.match(run.output, /The baseline accepts 1 of these/);

    write("src/a.tsx", box("p-4"));
    run = lint();
    assert.equal(run.status, 1);
    assert.match(
      run.output,
      /src\/a\.tsx: spacing "7px"\n\nRemove them with: pnpm lint --update-baseline/
    );
    assert.equal(lint("--update-baseline").status, 0);
    assert.deepEqual(recorded(), {});
  });

  it("asks to remove the entries of a deleted file, but not when it checks one other file", () => {
    write("src/a.tsx", box("p-4"));
    write("src/b.tsx", box("p-[7px]"));
    lint("--update-baseline", "--allow-new");
    rmSync(path.join(folder, "src/b.tsx"));
    assert.equal(lint(path.join(folder, "src/a.tsx")).status, 0);
    assert.equal(lint().status, 1);
    assert.equal(lint("--update-baseline").status, 0);
  });

  it("accepts a disable with a reason, and rejects one without", () => {
    const disable = (comment) => write("src/a.tsx", `${comment}\n${box("p-[7px]")}`);
    disable("// eslint-disable-next-line @lumen/no-hardcoded-values -- matches a vendor logo");
    assert.equal(lint().status, 0);
    for (const comment of [
      "// eslint-disable-next-line @lumen/no-hardcoded-values",
      "// eslint-disable-next-line",
      "/* eslint-disable */",
      "/* eslint-disable @lumen/no-hardcoded-values */"
    ]) {
      disable(comment);
      const run = lint();
      assert.equal(run.status, 1, comment);
      assert.match(run.output, /This disable has no reason/);
    }
    write("src/a.tsx", box("p-4"));
  });

  it("checks one file, and ignores a file that is not TypeScript", () => {
    write("src/b.tsx", box("p-[7px]"));
    write("notes.md", "p-[7px]");
    assert.equal(lint(path.join(folder, "src/a.tsx")).status, 0);
    assert.equal(lint(path.join("src", "b.tsx")).status, 1);
    assert.equal(lint("notes.md").status, 0);
    assert.equal(lint("missing.tsx").status, 2);
  });
});
