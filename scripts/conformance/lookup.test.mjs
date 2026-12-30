import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { load, lookup, names, specificationLines, suggest } from "../lookup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const data = load();
const one = (name, options) => {
  const found = lookup(name, data, options);
  assert.equal(found.length, 1, `${name} has ${found.length} answers`);
  return found[0];
};
/** About 4 characters are one token. An estimate, and enough for a budget. */
const tokens = (text) => Math.ceil(text.length / 4);

describe("pnpm lookup", () => {
  it("finds a component by name, id, and one of its exports", () => {
    assert.match(one("Button"), /import \{ Button \} from "@lumen\/ui"/);
    assert.equal(one("icon-button"), one("IconButton"));
    assert.equal(one("DrawerTitle"), one("drawer"));
  });

  it("finds a page pattern", () => {
    assert.match(one("DashboardPage"), /from "@lumen\/patterns"/);
  });

  it("finds a token by variable, class, and value, in each theme", () => {
    const answer = one("--color-modal-overlay");
    assert.match(answer, /#1b0e334d light, #00000099 dark/);
    assert.equal(one("bg-modal-overlay"), answer);
    for (const value of ["#1B0E334D", "#00000099"])
      assert.match(one(value), /--color-modal-overlay/);
  });

  it("finds every component, pattern, and token", () => {
    for (const { name } of [...data.components, ...data.patterns])
      assert.ok(lookup(name, data).length > 0, name);
    for (const { cssVariable } of data.tokens)
      assert.ok(lookup(cssVariable, data).length > 0, cssVariable);
  });

  it("names every export and every prop, with and without --full", () => {
    for (const component of data.components)
      for (const full of [false, true]) {
        const answer = lookup(component.name, data, { full }).join("\n");
        for (const item of component.implementations.react.api ?? []) {
          assert.ok(answer.includes(item.export), item.export);
          for (const prop of item.props) assert.ok(answer.includes(prop.name), prop.name);
        }
      }
  });

  it("stays below 2,000 tokens for every component and pattern", () => {
    for (const { name } of [...data.components, ...data.patterns])
      assert.ok(tokens(lookup(name, data).join("\n")) < 2000, name);
    assert.ok(tokens(names(data)) < 2000);
  });

  it("points to the component's own chapter of the specification", () => {
    const text = "# Doc\n\n# 5. Icon Button\n\n```\n# 6. Not a chapter\n```\n\n# 6. Link\nend";
    assert.deepEqual(specificationLines(text, "IconButton"), { from: 3, to: 8 });
    assert.deepEqual(specificationLines(text, "Link"), { from: 9, to: 10 });
    assert.equal(specificationLines(text, "Sheet"), null);
  });

  // A product has no Lumen repository around the packages, and pnpm links them.
  it("works from the packages that a product installed", () => {
    const app = mkdtempSync(path.join(tmpdir(), "lumen-lookup-"));
    try {
      const put = (to, ...from) => {
        for (const file of from)
          cpSync(path.join(root, "packages", file), path.join(app, to, file), { recursive: true });
      };
      const store = "store/node_modules/@lumen";
      put(store, "ui/bin", "ui/package.json", "ui/component-registry.json");
      put(store, "tokens/package.json", "tokens/dist/token-map.json");
      put("node_modules/@lumen", "patterns/package.json", "patterns/pattern-registry.json");
      symlinkSync(
        path.join(app, store, "ui"),
        path.join(app, "node_modules/@lumen/ui"),
        "junction"
      );
      const run = (...args) =>
        spawnSync(process.execPath, ["node_modules/@lumen/ui/bin/lookup.mjs", ...args], {
          cwd: app,
          encoding: "utf8"
        });
      const found = run("Modal", "--color-modal-overlay", "DashboardPage");
      assert.equal(found.status, 0, found.stderr);
      assert.match(found.stdout, /Source: node_modules\/@lumen\/ui\/src\/composite\/Modal\.tsx/);
      assert.match(found.stdout, /#1b0e334d light/);
      assert.match(found.stdout, /from "@lumen\/patterns"/);
      assert.doesNotMatch(found.stdout, /docs\/component-specifications/);

      rmSync(path.join(app, "node_modules/@lumen/patterns"), { recursive: true });
      assert.match(run().stdout, /@lumen\/patterns is not installed/);
      assert.equal(run("Button").status, 0);
    } finally {
      rmSync(app, { recursive: true, force: true });
    }
  });

  it("suggests names, and fails, when nothing matches", () => {
    assert.ok(suggest("draw", data).includes("Drawer"));
    const run = (...args) =>
      spawnSync(process.execPath, ["scripts/lookup.mjs", ...args], { cwd: root, encoding: "utf8" });
    const wrong = run("draw");
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /Names that contain it: .*Drawer/);
    const right = run("--", "Button", "--color-modal-overlay");
    assert.equal(right.status, 0, right.stderr);
    assert.match(right.stdout, /IconButton|Button[\s\S]*--color-modal-overlay/);
  });
});
