#!/usr/bin/env node
/**
 * Keyboard and accessibility tree check (P1.09).
 *
 *   pnpm test:a11y:behavior                      test storybook-static/
 *   pnpm test:a11y:behavior --filter dialog      only stories whose id contains "dialog"
 *   pnpm test:a11y:behavior --filter tabs,menu   or any of these
 *   pnpm test:a11y:behavior --static <dir>       test another built Storybook
 *   pnpm test:a11y:behavior --slow               run the pages six times slower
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
 * --slow finds checks that depend on a fast machine, before GitHub does.
 *
 * It does not replace a screen reader: it reads what the browser exposes, not
 * what NVDA or VoiceOver says.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { githubError } from "../../../scripts/github.mjs";
import { automatedChecks } from "../../../scripts/registry/accessibility.mjs";
import { components } from "./behavior/components.mjs";
import {
  checkContent,
  checkTabOrder,
  checkTree,
  closeFirst,
  interactions
} from "./behavior/interactions.mjs";
import { openStory, SCALE, slowTimers, tree, waitForPictures } from "./behavior/page.mjs";
import { coverageProblems, missingChecks, summarize, untestedProblems } from "./behavior/rules.mjs";
import { serve } from "./visual/capture.mjs";

const { values: args } = parseArgs({
  // pnpm passes a "--" separator on to the script.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    filter: { type: "string" },
    static: { type: "string" },
    slow: { type: "boolean", default: false },
    update: { type: "boolean", default: false },
    out: { type: "string" }
  }
});
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = path.resolve(args.static ?? path.join(root, "storybook-static"));
const out = path.resolve(args.out ?? path.join(root, "a11y-behavior-results.json"));
const recordPath = path.join(root, "a11y-behavior.json");
const THEMES = ["light", "dark"];
const SLOWDOWN = args.slow ? 6 : 1;

async function testStory({ browser, base, helper }, component, story, expected, theme) {
  const began = Date.now();
  const checks = new Map();
  const problems = [];
  const check = (id, ok, message) => {
    checks.set(id, checks.get(id) === false ? false : Boolean(ok));
    if (!ok) problems.push(`${id}: ${message}`);
  };
  const context = await browser.newContext({
    reducedMotion: "reduce",
    deviceScaleFactor: SCALE,
    viewport: expected.viewport ?? { width: 1280, height: 720 }
  });
  try {
    if (component.kind === "toast" && !expected.realTime) await slowTimers(context);
    const opened = await openStory(context, base, `${component.prefix}${story}`, theme, {
      slowdown: SLOWDOWN,
      now: expected.now
    });
    const session = { ...opened, helper };
    const enabled = expected.controls.filter(({ disabled }) => !disabled);
    const names = enabled.map(({ name }) => name);
    if (expected.after) await session.page.getByText(expected.after).waitFor();
    const pictures = (expected.content ?? []).filter(({ role }) => role === "image").length;
    if (pictures > 0)
      check(
        "sr-role",
        await waitForPictures(session, pictures),
        `waited 10 seconds for ${pictures} picture(s) to load`
      );
    if (expected.startsOpen) await closeFirst(session, expected, check);
    const nodes = await tree(session.cdp);
    checkTree(nodes, expected.controls, check);
    await checkContent(session, nodes, expected, check);
    await checkTabOrder(session, expected.stops ?? names, check, expected.indicator);
    await interactions[expected.kind ?? component.kind](session, expected, check);
  } catch (error) {
    check("run", false, String(error));
  } finally {
    await context.close();
  }
  return {
    component: component.id,
    story,
    theme,
    seconds: Math.round((Date.now() - began) / 100) / 10,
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
const catalog = JSON.parse(
  readFileSync(path.join(root, "../../registry/components/catalog.json"), "utf8")
);
const coverage = [
  ...coverageProblems(
    components,
    JSON.parse(readFileSync(path.join(staticDir, "index.json"), "utf8"))
  ),
  ...untestedProblems(
    catalog.components.filter((item) => !item.noInterface).map(({ id }) => id),
    components.map(({ id }) => id)
  )
];
const queue = components
  .flatMap((component) =>
    Object.entries(component.stories).flatMap(([story, expected]) =>
      THEMES.map((theme) => [component, story, expected, theme])
    )
  )
  .filter(
    ([component, story]) =>
      !args.filter ||
      args.filter.split(",").some((part) => `${component.prefix}${story}`.includes(part))
  );
// Long stories go first, so none runs alone at the end: the one that waits for a
// real timeout, then those with the most controls.
const length = ([, , { realTime, controls }]) => (realTime ? Infinity : controls.length);
queue.sort((a, b) => (length(b) === length(a) ? 0 : length(b) - length(a)));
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
  // A page mostly waits for the screen to refresh, so many fit on one machine.
  const workers = Math.min(10, Math.max(4, availableParallelism() - 2));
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
const errors = [];
const report = (label, problem) => {
  console.error(`${label.padEnd(8)} ${problem}`);
  errors.push(problem);
};
for (const problem of coverage) report("COVERAGE", problem);
for (const result of results)
  for (const problem of result.problems) report("FAIL", `${key(result)}: ${problem}`);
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
for (const problem of recordProblems) report("RECORD", problem);
// GitHub shows 10 errors per step, so repeated problems are sent once.
if (process.env.GITHUB_ACTIONS)
  for (const problem of new Set(errors))
    console.log(githubError("Keyboard and accessibility tree check", problem));
const ok = failed === 0 && coverage.length === 0 && recordProblems.length === 0;
console.log(
  `\nBehavior check ${ok ? "passed" : "failed"}: ${total - failed} of ${total} story and theme combinations pass (${Math.round((Date.now() - start) / 1000)} s).`
);
process.exitCode = ok ? 0 : 1;
