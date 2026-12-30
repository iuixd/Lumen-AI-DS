import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import {
  collect,
  collectors,
  describeValue,
  format,
  isoWeek,
  lastFullWeek,
  readRecords,
  save
} from "../kpi.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readFile = (file) => readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const json = (file) => JSON.parse(readFile(file));
const definitions = json("kpi/definitions.json");
const ajv = new Ajv({ allErrors: true });
const validRecord = ajv.compile(json("kpi/schema/record.v1.schema.json"));
const validDefinitions = ajv.compile(json("kpi/schema/definitions.v1.schema.json"));
const NOW = new Date("2026-12-30T12:00:00Z");

const REGISTRY = "packages/ui/component-registry.json";
const component = (name, more) => ({
  name,
  lifecycle: "experimental",
  conformance: { status: "documented" },
  tests: { status: "pending" },
  guidance: {
    useWhen: ["Use according to the human-readable component specification and Storybook examples."]
  },
  figma: { nodes: [] },
  ...more
});

/** This repository's files, with some replaced and no call to GitHub. */
const source = ({ files = {}, runs = ["success"] } = {}) => ({
  commit: "a".repeat(40),
  read: (file) =>
    file in files
      ? typeof files[file] === "string"
        ? files[file]
        : JSON.stringify(files[file])
      : readFile(file),
  ciConclusions: () => {
    if (runs instanceof Error) throw runs;
    return runs;
  }
});
const run = (options) => collect({ definitions, source: source(options), now: NOW });

describe("KPI definitions", () => {
  it("follow their schema, have unique ids, and each has a collector", () => {
    assert.ok(validDefinitions(definitions), ajv.errorsText(validDefinitions.errors));
    const ids = definitions.kpis.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual([...ids].sort(), Object.keys(collectors).sort());
  });

  // Fails when a source changes its shape, so the next record is not a surprise.
  it("can all be read from the files in this repository", () => {
    const record = run();
    for (const [id, { status, reason }] of Object.entries(record.values))
      assert.notEqual(status, "missing", `${id}: ${reason}`);
    assert.ok(validRecord(record), ajv.errorsText(validRecord.errors));
  });
});

describe("KPI values", () => {
  it("have parts that add up, only for a KPI with a breakdown", () => {
    const { values } = run();
    for (const { id, breakdown } of definitions.kpis) {
      const { value, parts } = values[id];
      assert.equal(Boolean(parts), Boolean(breakdown), id);
      if (!parts) continue;
      const sum = parts.reduce((total, part) => total + part.value, 0);
      assert.ok(Math.abs(sum - value) <= parts.length, `${id}: ${sum} is not ${value}`);
    }
  });

  it("count only components with the full evidence", () => {
    const { values } = run({
      files: {
        [REGISTRY]: {
          components: [
            component("Button", {
              lifecycle: "stable",
              conformance: { status: "verified" },
              tests: { status: "verified" },
              guidance: { useWhen: ["The user starts an action."] },
              figma: { nodes: ["1:2"] }
            }),
            component("Card", { tests: undefined }),
            component("Grid", { lifecycle: "beta" })
          ]
        }
      }
    });
    for (const id of [
      "stable-components",
      "manual-accessibility",
      "components-with-tests",
      "written-guidance",
      "figma-mapping"
    ])
      assert.deepEqual([values[id].value, values[id].of], [1, 3], id);
  });

  it("add up every hardcoded value and violation", () => {
    const { values } = run({
      files: {
        "scripts/lint-baseline.json": {
          files: { a: { color: { red: 2 }, radius: { "3px": 1 } }, b: { color: { red: 1 } } }
        },
        "packages/storybook/a11y-baseline.json": {
          violations: { "x|dark|label": 4, "x|light|label": 4 },
          stories: ["x"]
        }
      }
    });
    assert.equal(values["hardcoded-values"].value, 4);
    assert.equal(values["automated-accessibility-violations"].value, 2);
  });

  it("leave cancelled, waiting, and running checks out of the pass rate", () => {
    const { values } = run({
      runs: ["success", "success", "failure", "timed_out", "cancelled", "action_required", null]
    });
    assert.deepEqual([values["ci-pass-rate"].value, values["ci-pass-rate"].of], [2, 4]);
    assert.deepEqual(values["ci-pass-rate"].period, { from: "2026-12-21", to: "2026-12-27" });
  });

  it("estimate the reading from the listed files and one chapter of median length", () => {
    const general = "# Specifications\n\n# 4. Rules\nText\n";
    const chapter = (heading, length) => `# ${heading}\n`.padEnd(length - 1, "x") + "\n";
    const { values } = run({
      files: {
        "docs/project-governance.md":
          "## Component work\n\nRead:\n\n```text\ndocs/a.md\ndocs/component-specifications.md\n```\n",
        "docs/a.md": "a".repeat(400),
        "docs/component-specifications.md":
          general + chapter("5. Button", 100) + chapter("6. Card", 300) + chapter("7. Grid", 9000),
        [REGISTRY]: { components: ["Button", "Card", "Grid"].map((name) => component(name)) }
      }
    });
    assert.equal(values["agent-reading"].status, "estimated");
    assert.ok(Math.abs(values["agent-reading"].value - (400 + general.length + 300) / 4) <= 1);
    const [first, second] = values["agent-reading"].parts;
    assert.deepEqual(first, { file: "docs/a.md", value: 100 });
    assert.equal(second.file, "docs/component-specifications.md");
    assert.ok(Math.abs(second.value - (general.length + 300) / 4) <= 1);
  });
});

describe("a value that cannot be read", () => {
  const missing = (record, id) => {
    assert.equal(record.values[id].status, "missing");
    assert.equal(record.values[id].value, null);
    assert.equal(describeValue(record.values[id]), "no data yet");
    assert.ok(validRecord(record), ajv.errorsText(validRecord.errors));
  };

  it("is missing, not zero, when GitHub fails or had no runs", () => {
    missing(run({ runs: new Error("offline") }), "ci-pass-rate");
    missing(run({ runs: [] }), "ci-pass-rate");
    missing(run({ runs: ["cancelled"] }), "ci-pass-rate");
  });

  it("is missing when a source is empty or loses its field", () => {
    missing(run({ files: { [REGISTRY]: { components: [] } } }), "stable-components");
    const renamed = { components: [component("Card", { tests: undefined })] };
    missing(run({ files: { [REGISTRY]: renamed } }), "components-with-tests");
    const unscanned = { violations: {}, stories: [] };
    missing(
      run({ files: { "packages/storybook/a11y-baseline.json": unscanned } }),
      "automated-accessibility-violations"
    );
    missing(run({ files: { "docs/project-governance.md": "# Empty" } }), "agent-reading");
  });

  it("cannot be saved with a number, and a known value cannot be empty", () => {
    const record = run();
    const change = (value) => ({ ...record, values: { "ci-pass-rate": value } });
    assert.ok(
      !validRecord(change({ definitionVersion: 1, status: "missing", value: 0, reason: "x" }))
    );
    assert.ok(!validRecord(change({ definitionVersion: 1, status: "automatic", value: null })));
  });
});

describe("weekly records", () => {
  it("use ISO weeks, also around New Year", () => {
    assert.equal(isoWeek(new Date("2026-12-27T23:59:59Z")), "2026-W52");
    assert.equal(isoWeek(new Date("2026-12-28T00:00:00Z")), "2026-W53");
    assert.equal(isoWeek(new Date("2027-01-03T12:00:00Z")), "2026-W53");
    assert.equal(isoWeek(new Date("2027-01-04T12:00:00Z")), "2027-W01");
    assert.deepEqual(lastFullWeek(new Date("2027-01-04T00:00:00Z")), {
      from: "2026-12-28",
      to: "2027-01-03"
    });
  });

  it("are never replaced", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "lumen-kpi-"));
    try {
      const record = run();
      const file = save(record, dir);
      const before = readFileSync(file, "utf8");
      assert.throws(() => save({ ...record, commit: "b".repeat(40) }, dir), /never changed/);
      assert.equal(readFileSync(file, "utf8"), before);
      assert.deepEqual(readRecords(dir), [record]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("are compared only when the KPI is measured in the same way", () => {
    const record = run();
    const id = "stable-components";
    const previous = structuredClone(record);
    previous.week = "2026-W50";
    previous.collectedAt = "2026-12-09T12:00:00.000Z";
    previous.values[id].definitionVersion = 0;
    const text = format({ definitions, record, previous });
    assert.match(text, /2026-W50: measured in another way/);
    assert.match(text, /21 days old\. It is out of date/);
  });

  it("in kpi/records follow the schema and are named after their week", () => {
    for (const record of readRecords()) {
      assert.ok(validRecord(record), `${record.week}: ${ajv.errorsText(validRecord.errors)}`);
      assert.equal(isoWeek(new Date(record.collectedAt)), record.week);
      assert.equal(json(`kpi/records/${record.week}.json`).commit, record.commit);
    }
  });
});
