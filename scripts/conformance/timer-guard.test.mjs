import assert from "node:assert/strict";
import { test } from "node:test";
import { trackTimers } from "../timer-guard.mjs";

const target = () => ({ setTimeout, clearTimeout, setInterval, clearInterval });

test("reports a timer and an interval that still run", async (t) => {
  const page = target();
  const leftoverTimers = trackTimers(page);
  const timers = [page.setTimeout(() => {}, 2000), page.setInterval(() => {}, 220)];
  t.after(() => timers.forEach(clearTimeout));
  const found = await leftoverTimers();
  assert.equal(found.length, 2);
  assert.match(found[0], /^setTimeout, 2000 ms/);
  assert.match(found[1], /^setInterval, 220 ms/);
  assert.deepEqual(await leftoverTimers(), [], "each test starts with an empty list");
});

test("accepts timers that were cleared or have ended", async () => {
  const page = target();
  const leftoverTimers = trackTimers(page);
  page.clearTimeout(page.setTimeout(() => {}, 2000));
  page.clearInterval(page.setInterval(() => {}, 220));
  let received;
  page.setTimeout((value) => (received = value), 0, "argument");
  assert.deepEqual(await leftoverTimers(), []);
  assert.equal(received, "argument");
});
