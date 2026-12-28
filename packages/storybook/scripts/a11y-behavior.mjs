#!/usr/bin/env node
/**
 * Keyboard and accessibility tree check (P1.09 pilot: Button, Checkbox, Dialog, Sheet).
 *
 *   pnpm test:a11y:behavior                      test storybook-static/
 *   pnpm test:a11y:behavior --filter dialog      only stories whose id contains "dialog"
 *   pnpm test:a11y:behavior --static <dir>       test another built Storybook
 *   pnpm test:a11y:behavior --update             test, then rewrite a11y-behavior.json
 *   pnpm test:a11y:behavior --out <file>         write the results somewhere else
 *
 * Needs a built Storybook (`pnpm build-storybook`) and Playwright's Chromium.
 * Each story runs with real key presses in the light and the dark theme. The
 * expected behavior is in scripts/behavior/components.mjs. A failure is a bug
 * in the component, the story, or the expectation; failures cannot be recorded.
 *
 * a11y-behavior.json records what passed for each component. The registry build
 * (scripts/registry/accessibility.mjs) reads it for the "automated pass" status,
 * so the check fails when the file differs from the live results.
 *
 * It does not replace a screen reader: it reads what the browser exposes, not
 * what NVDA or VoiceOver says.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { getViolations, injectAxe } from "axe-playwright";
import { chromium } from "playwright";
import { automatedChecks } from "../../../scripts/registry/accessibility.mjs";
import { components } from "./behavior/components.mjs";
import {
  focusChange,
  focused,
  openStory,
  picture,
  press,
  SCALE,
  settle,
  tree
} from "./behavior/page.mjs";
import { coverageProblems, isFocusVisible, missingChecks, summarize } from "./behavior/rules.mjs";
import { serve } from "./visual/capture.mjs";

const { values: args } = parseArgs({
  // pnpm passes a "--" separator on to the script.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    filter: { type: "string" },
    static: { type: "string" },
    update: { type: "boolean", default: false },
    out: { type: "string" }
  }
});
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = path.resolve(args.static ?? path.join(root, "storybook-static"));
const out = path.resolve(args.out ?? path.join(root, "a11y-behavior-results.json"));
const recordPath = path.join(root, "a11y-behavior.json");
const THEMES = ["light", "dark"];
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const list = (names) => names.map((name) => (name === "" ? "unnamed" : (name ?? "nothing"))).join(" > ");

/** Compares roles, names, and states with the accessibility tree. */
function checkTree(nodes, controls, check) {
  const roles = new Set(controls.map(({ role }) => role));
  const actual = nodes.filter(({ role }) => roles.has(role));
  check(
    "sr-role",
    actual.length === controls.length,
    `expected ${controls.length} controls, found ${actual.length}`
  );
  for (const [index, { role, name, ...state }] of controls.entries()) {
    const node = actual[index];
    if (!node) continue;
    check("sr-role", node.role === role, `"${name}" has role ${node.role}, expected ${role}`);
    check("sr-name", node.name === name, `expected name "${name}", found "${node.name}"`);
    for (const [key, value] of Object.entries({ disabled: false, ...state }))
      check("sr-state", node[key] === value, `"${name}" ${key} is ${node[key]}, expected ${value}`);
  }
}

/** Compares each stop's picture with one where none of the stops has focus. */
async function checkFocusVisible(helper, stops, unfocused, check) {
  for (const { name, box, png } of stops) {
    if (!box) continue;
    const change = await focusChange(helper, unfocused.png, png, box);
    check(
      "kbd-focus-visible",
      isFocusVisible({ ...change, ...box }),
      `"${name}" focus indicator is too weak: ${Math.round(change.pixels)} pixels reach 3:1, strongest ${change.contrast}:1`
    );
  }
}

/** Tabs through the story in both directions, from one edge to the other. */
async function checkTabOrder({ page, cdp, helper }, names, check) {
  await page.locator("#before-story").focus();
  await settle(page);
  const unfocused = await picture(page);
  const stops = [];
  // One press more than expected, so an extra stop or a trap is seen.
  for (let count = 0; count <= names.length; count++) {
    await press(page, "Tab");
    const name = await focused(page, cdp);
    if (name === "after-story") break;
    stops.push({ name, ...(await picture(page)) });
  }
  const forward = stops.map(({ name }) => name);
  check("kbd-reach", same(forward, names), `Tab order: ${list(forward)}; expected ${list(names)}`);
  check(
    "kbd-no-trap",
    (await focused(page, cdp)) === "after-story",
    "Tab does not leave the story after the last control"
  );
  await checkFocusVisible(helper, stops, unfocused, check);

  await page.locator("#after-story").focus();
  const backward = [];
  for (let count = 0; count <= names.length; count++) {
    await press(page, "Shift+Tab");
    const name = await focused(page, cdp);
    if (name === "before-story") break;
    backward.unshift(name);
  }
  check(
    "kbd-reach",
    same(backward, names),
    `Shift+Tab order, reversed: ${list(backward)}; expected ${list(names)}`
  );
  check(
    "kbd-no-trap",
    (await focused(page, cdp)) === "before-story",
    "Shift+Tab does not leave the story before the first control"
  );
}

/** Moves focus from the start of the story to its nth control, with Tab only. */
async function tabTo(page, index) {
  await page.locator("#before-story").focus();
  for (let count = 0; count <= index; count++) await press(page, "Tab");
}

async function operateButtons({ page }, names, check) {
  await page.evaluate(() => {
    window.clicked = [];
    document.addEventListener("click", (event) =>
      window.clicked.push(event.target.closest("button"))
    );
  });
  for (const [index, name] of names.entries())
    for (const key of ["Enter", "Space"]) {
      await tabTo(page, index);
      await page.evaluate(() => {
        window.clicked = [];
        window.expected = document.activeElement;
      });
      await press(page, key);
      const clicks = await page.evaluate(
        () => window.clicked.length === 1 && window.clicked[0] === window.expected
      );
      check("kbd-operate", clicks, `${key} does not activate "${name}" exactly once`);
    }
}

async function operateCheckboxes({ page, cdp }, controls, check) {
  for (const [index, { name, checked }] of controls.entries()) {
    await tabTo(page, index);
    const opposite = checked === "true" ? "false" : "true";
    for (const expected of [opposite, checked]) {
      await press(page, "Space");
      const node = (await tree(cdp)).find((item) => item.role === "checkbox" && item.name === name);
      check(
        "kbd-operate",
        node?.checked === expected,
        `Space leaves "${name}" ${node?.checked}, expected ${expected}`
      );
      check(
        "sr-state",
        node?.checked === expected,
        `"${name}" is exposed as ${node?.checked} after Space, expected ${expected}`
      );
    }
  }
}

async function operateDialog({ page, cdp, helper }, { controls, dialog }, check) {
  const opener = controls[0].name;
  const names = dialog.controls.map(({ name }) => name);
  const isOpen = async () => (await tree(cdp)).some(({ role }) => role === "dialog");
  const open = async (key) => {
    await tabTo(page, 0);
    await press(page, key);
    const opened = await isOpen();
    check("kbd-operate", opened, `${key} on "${opener}" does not open the dialog`);
    return opened;
  };
  const closed = async (how) => {
    // Focus returns just after the dialog is removed.
    await page.waitForTimeout(50);
    const stillOpen = await isOpen();
    check("kbd-operate", !stillOpen, `${how} does not close the dialog`);
    if (stillOpen) return false;
    const target = await focused(page, cdp);
    check(
      "kbd-focus-return",
      target === opener,
      `after ${how}, focus is on ${target ?? "nothing"}, expected "${opener}"`
    );
    checkTree(await tree(cdp), controls, check);
    return true;
  };

  if (!(await open("Enter"))) return;
  const nodes = await tree(cdp);
  const node = nodes.find(({ role }) => role === "dialog");
  check("sr-name", node.name === dialog.name, `dialog name is "${node.name}"`);
  check(
    "sr-name",
    node.description === (dialog.description ?? ""),
    `dialog description is "${node.description}"`
  );
  // Everything behind an open dialog must be hidden, so only its controls remain.
  checkTree(nodes, dialog.controls, check);

  const first = await focused(page, cdp);
  check("kbd-reach", first === names[0], `focus starts on ${first}, expected "${names[0]}"`);
  const stops = [{ name: first, ...(await picture(page)) }];
  for (let count = 0; count < names.length; count++) {
    await press(page, "Tab");
    stops.push({ name: await focused(page, cdp), ...(await picture(page)) });
  }
  const forward = stops.map(({ name }) => name);
  const loop = [...names, names[0]];
  check("kbd-reach", same(forward, loop), `Tab in dialog: ${list(forward)}; expected ${list(loop)}`);
  const held = await page.evaluateHandle(() => document.activeElement);
  await held.evaluate((element) => element.blur());
  await settle(page);
  const unfocused = await picture(page);
  await held.evaluate((element) => element.focus());
  await checkFocusVisible(helper, stops.slice(0, -1), unfocused, check);
  const backward = [];
  for (let count = 0; count < names.length; count++) {
    await press(page, "Shift+Tab");
    backward.unshift(await focused(page, cdp));
  }
  check(
    "kbd-reach",
    same(backward, names),
    `Shift+Tab in dialog, reversed: ${list(backward)}; expected ${list(names)}`
  );

  await injectAxe(page);
  const violations = await getViolations(page, undefined, {
    runOnly: { type: "tag", values: WCAG_TAGS }
  });
  check(
    "axe-open",
    violations.length === 0,
    `axe on the open dialog: ${violations.map(({ id, nodes: found }) => `${id} (${found.map(({ target }) => target.join(" ")).join(", ")})`).join("; ")}`
  );

  await press(page, "Escape");
  const escaped = await closed("Escape");
  check("kbd-no-trap", escaped, "Escape does not release focus from the dialog");
  if (!escaped) return;
  for (const name of dialog.closedBy)
    for (const key of ["Enter", "Space"]) {
      if (!(await open(key))) return;
      for (let count = 0; count < names.indexOf(name); count++) await press(page, "Tab");
      await press(page, key);
      if (!(await closed(`${key} on "${name}"`))) return;
    }
}

async function testStory({ browser, base, helper }, component, story, expected, theme) {
  const checks = new Map();
  const problems = [];
  const check = (id, ok, message) => {
    checks.set(id, checks.get(id) === false ? false : Boolean(ok));
    if (!ok) problems.push(`${id}: ${message}`);
  };
  const context = await browser.newContext({ reducedMotion: "reduce", deviceScaleFactor: SCALE });
  try {
    const opened = await openStory(context, base, `${component.prefix}${story}`, theme);
    const session = { ...opened, helper };
    const enabled = expected.controls.filter(({ disabled }) => !disabled);
    const names = enabled.map(({ name }) => name);
    checkTree(await tree(session.cdp), expected.controls, check);
    await checkTabOrder(session, names, check);
    if (component.kind === "button") await operateButtons(session, names, check);
    if (component.kind === "checkbox" && !expected.fixed)
      await operateCheckboxes(session, enabled, check);
    if (component.kind === "dialog") await operateDialog(session, expected, check);
  } catch (error) {
    check("run", false, String(error));
  } finally {
    await context.close();
  }
  return {
    component: component.id,
    story,
    theme,
    checks: Object.fromEntries([...checks].map(([id, ok]) => [id, ok ? "pass" : "fail"])),
    problems
  };
}

if (args.update && args.filter) {
  console.error("--update needs every story; run it without --filter.");
  process.exit(1);
}
if (!existsSync(path.join(staticDir, "index.json"))) {
  console.error(`${staticDir} has no built Storybook. Run \`pnpm build-storybook\` first.`);
  process.exit(1);
}
const start = Date.now();
const coverage = coverageProblems(
  components,
  JSON.parse(readFileSync(path.join(staticDir, "index.json"), "utf8"))
);
const queue = components
  .flatMap((component) =>
    Object.entries(component.stories).flatMap(([story, expected]) =>
      THEMES.map((theme) => [component, story, expected, theme])
    )
  )
  .filter(([component, story]) => !args.filter || `${component.prefix}${story}`.includes(args.filter));
const total = queue.length;
if (total === 0) {
  console.error(`No tested story matches "${args.filter}".`);
  process.exit(1);
}

const server = await serve(staticDir);
const browser = await chromium.launch();
const results = [];
try {
  const helper = await browser.newPage();
  const shared = { browser, helper, base: `http://127.0.0.1:${server.address().port}` };
  const workers = Math.max(2, Math.min(6, availableParallelism() - 2));
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let job = queue.shift(); job; job = queue.shift())
        results.push(await testStory(shared, ...job));
    })
  );
} finally {
  await browser.close();
  server.close();
}

const key = ({ component, story, theme }) => `${component} ${story} ${theme}`;
results.sort((a, b) => key(a).localeCompare(key(b)));
writeFileSync(out, `${JSON.stringify({ coverage, results }, null, 2)}\n`);
for (const problem of coverage) console.error(`COVERAGE ${problem}`);
for (const result of results)
  for (const problem of result.problems) console.error(`FAIL     ${key(result)}: ${problem}`);
const failed = results.filter(({ problems }) => problems.length).length;

// The committed record covers every story, so a filtered run cannot be compared.
const recordProblems = [];
if (!args.filter) {
  const summary = summarize(components, results);
  recordProblems.push(...missingChecks(summary, automatedChecks));
  const text = `${JSON.stringify(
    {
      $comment:
        "Automated keyboard and accessibility tree results per component, across all its stories in both themes. Generated by `pnpm test:a11y:behavior --update`; do not edit by hand. Not a conformance claim.",
      components: summary
    },
    null,
    2
  )}\n`;
  const clean = failed === 0 && coverage.length === 0 && recordProblems.length === 0;
  if (args.update && clean) {
    writeFileSync(recordPath, text);
    console.log("Wrote a11y-behavior.json. Run `pnpm registry:build` next.");
  } else if (args.update) {
    recordProblems.push("a11y-behavior.json was not updated, because the check failed");
  } else {
    const committed = existsSync(recordPath)
      ? readFileSync(recordPath, "utf8").replaceAll("\r\n", "\n")
      : "";
    if (committed !== text)
      recordProblems.push(
        "a11y-behavior.json differs from these results; when they are right, run `pnpm test:a11y:behavior --update`, then `pnpm registry:build`"
      );
  }
}
for (const problem of recordProblems) console.error(`RECORD   ${problem}`);
const ok = failed === 0 && coverage.length === 0 && recordProblems.length === 0;
console.log(
  `\nBehavior check ${ok ? "passed" : "failed"}: ${total - failed} of ${total} story and theme combinations pass (${Math.round((Date.now() - start) / 1000)} s).`
);
process.exitCode = ok ? 0 : 1;
