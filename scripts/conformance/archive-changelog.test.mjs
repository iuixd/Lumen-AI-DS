import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { archive } from "../archive-changelog.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TEMPLATE = "```markdown\n## [Unreleased]\n\n### Added\n\n- Example\n```\n\n";
const changelog = (body) =>
  `# Changelog\n\n${TEMPLATE}### Versioning rules\n\n- **Patch**: a fix\n\n---\n\n## [Unreleased]\n\n${body}\n---\n\n## Pending\n\n- [ ] Confirm\n`;
const OLD = "- Old button.\n  - Current: `a`\n\n  ```css\n  - not an entry\n  ```\n";
const NEW = "- New sheet.\n  - Current: `b`\n";
const run = (now, released, previous) =>
  archive({ changelog: changelog(now), released: changelog(released), previous, title: "R2" });

describe("the changelog archive", () => {
  it("moves released entries word for word and keeps new ones", () => {
    const result = run(`### Added\n\n${NEW}\n${OLD}`, `### Added\n\n${OLD}`);
    assert.equal(result.count, 1);
    assert.ok(result.archive.includes(OLD.trim()));
    assert.ok(!result.archive.includes("New sheet"));
    assert.ok(result.changelog.includes(NEW.trim()));
    assert.ok(!result.changelog.includes("Old button"));
  });

  it("keeps the template, the rules, and the other sections", () => {
    const { changelog: text } = run(`### Fixed\n\n${OLD}`, `### Fixed\n\n${OLD}`);
    for (const part of [
      TEMPLATE.trim(),
      "- **Patch**: a fix",
      "---\n\n## Pending",
      "- [ ] Confirm"
    ])
      assert.ok(text.includes(part), part);
    assert.equal(text.match(/^## \[Unreleased\]/gm).length, 2, "the template and the section");
  });

  it("moves an entry whose details changed after the release", () => {
    const edited = OLD.replace("`a`", "`c`");
    const result = run(`### Added\n\n${edited}`, `### Added\n\n${OLD}`);
    assert.ok(result.archive.includes("Current: `c`"));
  });

  it("puts the newest release first and has one introduction", () => {
    const first = run(`### Added\n\n${OLD}`, `### Added\n\n${OLD}`).archive.replace("R2", "R1");
    const { archive: text } = run(`### Added\n\n${NEW}`, `### Added\n\n${NEW}`, first);
    assert.ok(text.indexOf("## R2") < text.indexOf("## R1"));
    assert.equal(text.match(/^# /gm).length, 1);
    assert.ok(text.includes("New sheet") && text.includes("Old button"));
  });

  it("changes nothing when there is nothing to move", () => {
    const result = run(`### Added\n\n${NEW}`, "");
    assert.equal(result.count, 0);
    assert.equal(result.changelog, changelog(`### Added\n\n${NEW}`));
  });
});

describe("docs/changelog.md", () => {
  // Entries were once added to the example, which hid them in a code block.
  it("has one [Unreleased] section, and no entries in its examples", () => {
    const text = readFileSync(path.join(root, "docs/changelog.md"), "utf8").replace(/\r\n/g, "\n");
    const code = text.match(/^```[\s\S]*?^```/gm) ?? [];
    const rest = code.reduce((left, block) => left.replace(block, ""), text);
    assert.equal(rest.match(/^## \[Unreleased\]/gm)?.length, 1);
    for (const block of code)
      assert.ok(
        !/^ {2}- (Changeset|Source): \S/m.test(block),
        `an entry in: ${block.slice(0, 60)}`
      );
  });
});
