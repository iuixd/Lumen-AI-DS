import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { packageVersions, readmePath, updateReadme } from "../readme-versions.mjs";

const readme = readFileSync(readmePath, "utf8");

test("the README installs the current package versions", () => {
  assert.equal(
    updateReadme(readme, packageVersions(), "2000-01-01"),
    readme,
    "run `node scripts/readme-versions.mjs`"
  );
});

test("a new version updates the links, the sentence, and the date", () => {
  const next = updateReadme(readme, { tokens: "9.8.7", ui: "9.10.11-beta.1" }, "2030-01-02");
  assert.match(next, /download\/tokens-v9\.8\.7\/lumen-tokens-9\.8\.7\.tgz /);
  assert.match(next, /download\/ui-v9\.10\.11-beta\.1\/lumen-ui-9\.10\.11-beta\.1\.tgz\r?\n/);
  assert.match(
    next,
    /`@lumen\/tokens` 9\.8\.7 and `@lumen\/ui` 9\.10\.11-beta\.1, the latest versions\s+on 2030-01-02\./
  );
  assert.equal(updateReadme(next, { tokens: "9.8.7", ui: "9.10.11-beta.1" }, "2031-01-01"), next);
});

test("stops when the install steps cannot be found", () => {
  assert.throws(() => updateReadme("# Lumen", { tokens: "1.0.0", ui: "1.0.0" }, "2030-01-02"));
});
