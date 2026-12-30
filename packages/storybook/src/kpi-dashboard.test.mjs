import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import definitions from "../../../kpi/definitions.json" with { type: "json" };
import { format, readRecords } from "../../../scripts/kpi.mjs";
import {
  breakdownOf,
  checkKpis,
  evidenceUrl,
  kpiOverview,
  toCsv,
  toJson,
  trendOf
} from "./kpi-dashboard.ts";

const definition = (more) => ({ ...definitions.kpis[0], id: "a", target: null, ...more });
const result = (value, more) => ({ definitionVersion: 1, status: "automatic", value, ...more });
const missing = result(null, { status: "missing", reason: "offline" });
const START = Date.UTC(2027, 0, 4);
const record = (week, a) => ({
  schemaVersion: "1.0.0",
  week: `2027-W0${week}`,
  collectedAt: new Date(START + (week - 1) * 7 * 86_400_000).toISOString(),
  commit: "a".repeat(40),
  packages: {},
  values: a ? { a } : {}
});
/** The row for one KPI with these values in week 1, 2, and so on. */
const row = (more, ...values) =>
  kpiOverview(
    [definition(more)],
    values.map((value, index) => record(index + 1, value)),
    new Date(START)
  ).rows[0];

describe("KPI data", () => {
  it("shows the real definitions and records, each with evidence that exists", () => {
    const checked = checkKpis({ definitions, records: readRecords() });
    assert.ok(checked.ok, checked.problem);
    const { rows } = kpiOverview(checked.definitions, checked.records, new Date());
    assert.equal(rows.length, definitions.kpis.length);
    for (const { id, evidence, source } of definitions.kpis) {
      const file = evidence.file ?? `.github/workflows/${evidence.workflow}`;
      assert.ok(existsSync(new URL(`../../../${file}`, import.meta.url)), `${id}: ${file}`);
      if (id !== "agent-reading") assert.ok(source.includes(file.split("/").pop()), id);
    }
  });

  it("is refused when a list or a record is broken", () => {
    assert.ok(!checkKpis(undefined).ok);
    assert.ok(!checkKpis({ definitions: { kpis: [] }, records: [] }).ok);
    for (const broken of [null, {}, { ...record(1), collectedAt: "soon" }])
      assert.ok(!checkKpis({ definitions, records: [broken] }).ok);
  });

  it("puts records in order, and has no overview without one", () => {
    const checked = checkKpis({ definitions, records: [record(2), record(1)] });
    assert.deepEqual(
      checked.records.map(({ week }) => week),
      ["2027-W01", "2027-W02"]
    );
    assert.equal(kpiOverview(definitions.kpis, [], new Date()), null);
  });
});

describe("a KPI row", () => {
  it("has no change with one record", () => {
    const { change, previous, baseline } = row({}, result(5));
    assert.equal(change, null);
    assert.equal(previous, null);
    assert.equal(baseline.result.value, 5);
  });

  it("reads a change by what is better", () => {
    const direction = (better, from, to) =>
      row({ better }, result(from), result(to)).change.direction;
    assert.equal(direction("higher", 1, 2), "better");
    assert.equal(direction("lower", 1, 2), "worse");
    assert.equal(direction("lower", 2, 1), "better");
    assert.equal(direction("lower", 2, 2), "same");
  });

  it("gives a relative change for counts, but not from zero", () => {
    assert.equal(row({}, result(50), result(40)).change.percent, -20);
    assert.equal(row({}, result(0), result(2)).change.percent, null);
  });

  it("compares percentages when there is a total, because the total can change", () => {
    const { change } = row({ better: "higher" }, result(40, { of: 80 }), result(40, { of: 100 }));
    assert.equal(change.difference, -10);
    assert.equal(change.percent, null);
    assert.equal(change.direction, "worse");
  });

  it("never reads missing data as zero, or as a met target", () => {
    const latest = row({ better: "lower", target: 0 }, result(3), missing);
    assert.equal(latest.target, "unknown");
    assert.equal(latest.change, null);
    assert.equal(latest.history[1].measure, null);
    const absent = row({ target: 0 }, result(3), undefined);
    assert.equal(absent.latest.status, "missing");
    assert.equal(absent.target, "unknown");
    // The gap is skipped, and the change says which week it is measured from.
    const after = row({}, result(3), missing, result(4)).change;
    assert.deepEqual([after.difference, after.since.record.week], [1, "2027-W01"]);
  });

  it("does not compare values that were measured in another way", () => {
    const changed = row(
      { version: 2 },
      result(100),
      result(8, { definitionVersion: 2 }),
      result(6, { definitionVersion: 2 })
    );
    assert.equal(changed.baseline.result.value, 8);
    assert.equal(changed.history[0].measure, null);
    assert.equal(row({ version: 2, target: 0 }, result(0)).target, "unknown");
  });

  it("compares a target with the percentage when there is a total", () => {
    const state = (target, value) =>
      row({ better: "higher", target }, result(value, { of: 80 })).target;
    assert.equal(state(90, 72), "met");
    assert.equal(state(90, 71), "not-met");
    assert.equal(state(null, 80), "none");
  });
});

describe("a breakdown", () => {
  const parts = (files) => Object.entries(files).map(([file, value]) => ({ file, value }));
  const measured = (files, more) =>
    result(
      Object.values(files).reduce((sum, value) => sum + value, 0),
      { parts: parts(files), ...more }
    );

  it("is not invented for a record without one", () => {
    assert.equal(breakdownOf(row({}, result(5))), null);
    assert.equal(breakdownOf(row({}, measured({ a: 1 }), missing)), null);
  });

  it("lists the largest first, and explains the whole change", () => {
    const latest = row(
      {},
      measured({ a: 60, b: 30, gone: 10 }),
      measured({ b: 20, new: 5, a: 75 })
    );
    const { parts: list, removed, since } = breakdownOf(latest);
    assert.deepEqual(
      list.map(({ file, share, difference }) => [file, share, difference]),
      [
        ["a", 75, 15],
        ["b", 20, -10],
        ["new", 5, null]
      ]
    );
    assert.deepEqual(removed, [{ file: "gone", value: 10 }]);
    assert.equal(since.record.week, "2027-W01");
  });

  it("has no change when the previous value has no breakdown or was measured in another way", () => {
    for (const before of [result(9), measured({ a: 9 }, { definitionVersion: 0 })]) {
      const found = breakdownOf(row({}, before, measured({ a: 4 })));
      assert.equal(found.since, null);
      assert.equal(found.parts[0].difference, undefined);
      assert.deepEqual(found.removed, []);
    }
  });
});

describe("the age of a record", () => {
  it("has the same limit as pnpm kpi", () => {
    for (const days of [0, 7, 8, 30]) {
      const previous = record(1, result(1));
      const now = new Date(START + days * 86_400_000);
      const text = format({
        definitions: { kpis: [definition()] },
        record: { ...previous, collectedAt: now.toISOString() },
        previous
      });
      const { outOfDate } = kpiOverview([definition()], [previous], now);
      assert.equal(outOfDate, text.includes("out of date"), `${days} days`);
    }
  });

  it("gives the Monday after the record, also from a Sunday", () => {
    const next = (collectedAt) =>
      kpiOverview([definition()], [{ ...record(1), collectedAt }], new Date(START))
        .nextRecordFrom.toISOString()
        .slice(0, 10);
    assert.equal(next("2026-12-30T13:54:04Z"), "2027-01-04");
    assert.equal(next("2027-01-03T23:59:59Z"), "2027-01-04");
    assert.equal(next("2027-01-04T00:00:00Z"), "2027-01-11");
  });
});

describe("the trend", () => {
  const history = (...values) => row({ better: "higher" }, ...values).history;

  it("needs two values", () => {
    assert.equal(trendOf(history(result(1)), null), null);
    assert.equal(trendOf(history(result(1), missing), null), null);
  });

  it("does not draw a line over a gap", () => {
    const { lines } = trendOf(history(result(1), result(2), missing, result(3)), null);
    assert.deepEqual(
      lines.map((line) => line.length),
      [2, 1]
    );
    assert.deepEqual(lines[1], [{ x: 1, y: 1 }]);
  });

  it("keeps the target and a flat line inside the chart", () => {
    assert.equal(trendOf(history(result(1), result(2)), 5).target, 1);
    const flat = trendOf(history(result(4), result(4)), null).lines[0];
    assert.deepEqual(
      flat.map(({ y }) => y),
      [0.5, 0.5]
    );
  });
});

describe("evidence and export", () => {
  it("links to the evidence as it was when the value was measured", () => {
    const at = record(1);
    assert.equal(
      evidenceUrl({ file: "a/b.json" }, at, result(1)),
      `https://github.com/iuixd/Lumen-AI-DS/blob/${at.commit}/a/b.json`
    );
    const period = { from: "2026-12-21", to: "2026-12-27" };
    assert.match(
      evidenceUrl({ workflow: "ci.yml" }, at, result(1, { period })),
      /ci\.yml\?query=created%3A2026-12-21\.\.2026-12-27$/
    );
  });

  it("writes a missing value as an empty CSV cell with its reason", () => {
    const kpi = definition({ name: 'Passed, "all"' });
    const reason = { ...missing, reason: "x" };
    const lines = toCsv([kpi], [record(1, result(3, { of: 4 })), record(2, reason)]).split("\r\n");
    assert.equal(lines.length, 4);
    assert.match(lines[1], /,a,"Passed, ""all""",1,automatic,3,4,75\.0,/);
    assert.match(lines[2], /,1,missing,,,,,,,x,/);
  });

  it("exports the stored data unchanged as JSON", () => {
    const records = readRecords();
    assert.deepEqual(JSON.parse(toJson(definitions.kpis, records)), {
      definitions: definitions.kpis,
      records
    });
  });
});
