import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { currentSavings, measure, productComparison, sectionLength } from "../agent-reading.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const data = JSON.parse(read("kpi/reading-savings.json"));

describe("The recommendations", () => {
  it("follow their schema and have unique ids", () => {
    const valid = new Ajv({ allErrors: true }).compile(
      JSON.parse(read("kpi/schema/reading-savings.v1.schema.json"))
    );
    assert.ok(valid(data), JSON.stringify(valid.errors));
    assert.equal(new Set(data.savings.map(({ id }) => id)).size, data.savings.length);
  });

  it("never skip the checks that a component change needs", () => {
    const skipped = data.savings.flatMap(({ sections = [] }) => sections);
    for (const needed of ["21. Testing matrix", "Automated", "6. Keyboard interaction"])
      assert.ok(!skipped.includes(needed), needed);
  });
});

describe("The size of a section", () => {
  const text = "# A\none\n## B\ntwo\n```\n# not a heading\n```\n# C\nthree\n";
  it("includes what is below it, and ignores headings in code", () => {
    assert.equal(sectionLength(text, "A"), text.indexOf("# C"));
    assert.equal(sectionLength(text, "B"), text.indexOf("# C") - text.indexOf("## B"));
    assert.equal(sectionLength(text, "C"), "# C\nthree\n".length);
  });
  it("is null when the section is gone", () => {
    assert.equal(sectionLength(text, "not a heading"), null);
  });
});

describe("A recommendation is shown only while it applies", () => {
  const changelog = (...entries) =>
    `# Log\n\n## [Unreleased]\n\n### Added\n\n${entries.map((entry) => `- ${entry}\n`).join("\n")}\n## Notes\n\nText.\n`;
  const long = `Old. ${"x".repeat(400)}`;
  const files = {
    "a.md": `# Keep\n\n# Skip\n${"y".repeat(400)}\n`,
    "log.md": changelog(long, "New.")
  };
  const saving = (more) => ({ id: "s", action: "", reason: "", ...more });
  const skip = saving({ file: "a.md", from: "sections", sections: ["Skip", "Gone"] });
  const log = saving({ file: "log.md", from: "released-entries", command: "run" });
  const parts = [
    { file: "a.md", value: 500 },
    { file: "log.md", value: 500 }
  ];
  const now = (more) =>
    currentSavings({
      savings: [skip, log],
      parts,
      read: (file) => files[file],
      released: changelog(long),
      ...more
    });

  it("counts the sections that exist, and the released entries", () => {
    const found = now();
    assert.equal(found.length, 2);
    assert.deepEqual(found.find(({ file }) => file === "a.md").sections, ["Skip"]);
    assert.ok(found.every(({ value }) => value >= 100));
  });
  it("leaves it out when its sections or its document are gone", () => {
    assert.deepEqual(now({ savings: [{ ...skip, sections: ["Gone"] }] }), []);
    assert.deepEqual(now({ parts: [] }), []);
  });
  it("leaves out archiving when nothing is released, or that is not known", () => {
    assert.deepEqual(now({ savings: [log], released: changelog("Other.") }), []);
    assert.deepEqual(now({ savings: [log], released: null }), []);
  });
  it("never saves more than the document has", () => {
    assert.equal(now({ savings: [skip], parts: [{ file: "a.md", value: 7 }] })[0].value, 7);
  });
});

describe("The measurement", () => {
  it("reads this commit, and changes no record", () => {
    const records = () => readdirSync(path.join(root, "kpi/records")).join();
    const before = records();
    const { commit, result, savings, products } = measure();
    assert.match(commit, /^[0-9a-f]{40}$/);
    assert.equal(result.status, "estimated");
    assert.ok(result.value > 0 && result.parts.length > 0);
    assert.ok(savings.every(({ value }) => value > 0));
    // Every example is there: a renamed component must be renamed in the list too.
    assert.equal(products.length, data.productExamples.length);
    assert.ok(products.every(({ lookup, files }) => lookup < files));
    assert.equal(records(), before);
  });
  it("has no comparison when a name is gone", () => {
    const empty = { components: [], patterns: [], tokens: [], aliases: [], icons: [] };
    assert.equal(productComparison({ screen: "", names: ["Gone"] }, empty), null);
  });
});
