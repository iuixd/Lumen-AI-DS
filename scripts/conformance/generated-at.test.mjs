import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generatedAt } from "../registry/generated-at.mjs";

test("the generated date changes only with the content", () => {
  const directory = mkdtempSync(join(tmpdir(), "lumen-generated-at-"));
  try {
    const [a, b] = [join(directory, "a.json"), join(directory, "b.json")];
    writeFileSync(a, JSON.stringify({ generatedAt: "2026-01-02", value: 1 }));
    writeFileSync(b, JSON.stringify({ generatedAt: "2026-01-02", value: 2 }));
    const now = new Date("2026-03-04T23:00:00Z");
    const dateFor = (first, second) =>
      generatedAt(
        [
          [a, { generatedAt: null, value: first }],
          [b, { generatedAt: null, value: second }]
        ],
        now
      );
    assert.equal(dateFor(1, 2), "2026-01-02");
    assert.equal(dateFor(1, 3), "2026-03-04");
    assert.equal(generatedAt([[join(directory, "new.json"), {}]], now), "2026-03-04");
  } finally {
    rmSync(directory, { recursive: true });
  }
});
