#!/usr/bin/env node
/**
 * Automated accessibility check (P1.06).
 *
 *   node scripts/a11y.mjs            scan, then compare with a11y-baseline.json
 *   node scripts/a11y.mjs --update   scan, then rewrite a11y-baseline.json
 *   node scripts/a11y.mjs --no-scan  compare the existing a11y-results/ only
 *
 * Needs a built Storybook in storybook-static/ (`pnpm build-storybook`) and
 * Playwright's Chromium (`pnpm exec playwright install chromium`). The scan
 * itself is `.storybook/test-runner.ts`: axe-core, WCAG 2.0/2.1/2.2 A and AA
 * rules, light and dark themes, one results file per story.
 *
 * The check fails when a story has a violation (story, theme, rule) that the
 * baseline does not list, when a baseline entry no longer occurs (fixed:
 * remove it with --update), when a story the baseline lists as scanned is no
 * longer scanned, or when a story fails to render.
 *
 * The baseline also lists every scanned story id. The registry build
 * (scripts/registry/accessibility.mjs) reports a component as scanning clean
 * only when the list holds stories for it, so a wrong story mapping cannot be
 * read as a clean result.
 */
import { spawn } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = path.join(root, "storybook-static");
const resultsDir = path.join(root, "a11y-results");
// The test runner writes one generated test file per story into the OS temp
// directory. On Windows, Jest finds no tests there when it is on another drive
// than the repository, so keep it inside the results directory instead.
const tempDir = path.join(resultsDir, ".tmp");
const baselinePath = path.join(root, "a11y-baseline.json");
const args = new Set(process.argv.slice(2));

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain"
};

function serve(dir) {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = path.join(dir, urlPath);
    if (!file.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function run(command, commandArgs, env = {}) {
  // On Windows the .cmd shim needs the shell, which splits unquoted paths with spaces.
  const quote = (value) =>
    process.platform === "win32" && /\s/.test(value) ? `"${value}"` : value;
  return new Promise((resolve) => {
    const child = spawn(quote(command), commandArgs.map(quote), {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
      env: { ...process.env, ...env }
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function scan() {
  if (!existsSync(path.join(staticDir, "index.json"))) {
    console.error("storybook-static/ is missing. Run `pnpm build-storybook` first.");
    process.exit(1);
  }
  rmSync(resultsDir, { recursive: true, force: true });
  mkdirSync(tempDir, { recursive: true });
  const server = await serve(staticDir);
  const url = `http://127.0.0.1:${server.address().port}`;
  const bin = path.join(
    root,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "test-storybook.cmd" : "test-storybook"
  );
  // --testTimeout: the 15 s default is too short for the story that renders every icon.
  const code = await run(
    bin,
    ["--index-json", "--url", url, "--maxWorkers", "4", "--testTimeout", "60000"],
    {
      TEMP: tempDir,
      TMP: tempDir,
      TMPDIR: tempDir
    }
  );
  server.close();
  return code;
}

/** `story id|theme|rule` -> node count, from a11y-results/. */
function readResults() {
  if (!existsSync(resultsDir)) return { stories: new Set(), entries: new Map(), skipped: [] };
  const stories = new Set();
  const entries = new Map();
  const skipped = [];
  for (const file of readdirSync(resultsDir).filter((name) => name.endsWith(".json"))) {
    const result = JSON.parse(readFileSync(path.join(resultsDir, file), "utf8"));
    stories.add(result.id);
    if (result.skipped) skipped.push(result.id);
    for (const violation of result.violations) {
      entries.set(`${result.id}|${violation.theme}|${violation.rule}`, violation.targets.length);
    }
  }
  return { stories, entries, skipped };
}

function readBaseline() {
  if (!existsSync(baselinePath)) return { violations: {}, stories: [] };
  const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
  return { violations: baseline.violations ?? {}, stories: baseline.stories ?? [] };
}

function summarize(entries) {
  const byRule = new Map();
  for (const [key, nodes] of entries) {
    const [, theme, rule] = key.split("|");
    const row = byRule.get(rule) ?? { light: 0, dark: 0, nodes: 0 };
    row[theme] += 1;
    row.nodes += nodes;
    byRule.set(rule, row);
  }
  return [...byRule].sort((a, b) => b[1].light + b[1].dark - (a[1].light + a[1].dark));
}

const scanCode = args.has("--no-scan") ? 0 : await scan();
const { stories, entries, skipped } = readResults();

console.log(
  `\nScanned ${stories.size} stories (${skipped.length} skipped by parameters.a11y.disable).`
);
for (const [rule, row] of summarize(entries)) {
  console.log(
    `  ${rule}: ${row.light} stories in light, ${row.dark} in dark, ${row.nodes} elements`
  );
}

if (args.has("--update")) {
  const violations = Object.fromEntries([...entries].sort(([a], [b]) => a.localeCompare(b)));
  const scanned = [...stories].filter((id) => !skipped.includes(id)).sort();
  writeFileSync(
    baselinePath,
    `${JSON.stringify(
      {
        $comment:
          "Known axe violations, keyed by story id|theme|rule, with the number of elements affected, and every story id scanned. Generated by `pnpm test:a11y -- --update`; do not edit by hand. A new key fails the check; a key that no longer occurs, or a listed story that is no longer scanned, fails it too until the baseline is updated.",
        violations,
        stories: scanned
      },
      null,
      2
    )}\n`
  );
  console.log(
    `Wrote ${entries.size} baseline entries and ${scanned.length} scanned stories to a11y-baseline.json.`
  );
  process.exit(scanCode);
}

const { violations: baseline, stories: listed } = readBaseline();
const added = [...entries.keys()].filter((key) => !(key in baseline));
const fixed = Object.keys(baseline).filter((key) => !entries.has(key));
// A listed story that is no longer scanned would leave stale evidence in the
// conformance report. New stories are fine: their violations fail as NEW.
const missing = listed.filter((id) => !stories.has(id) || skipped.includes(id));
const unlisted = [...stories].filter((id) => !listed.includes(id) && !skipped.includes(id));

for (const key of added) console.error(`NEW      ${key}`);
for (const key of fixed) {
  const reason = stories.has(key.split("|")[0]) ? "no longer occurs" : "story not found";
  console.error(`RESOLVED ${key} (${reason}; run \`pnpm test:a11y -- --update\`)`);
}
for (const id of missing)
  console.error(
    `MISSING  ${id} (listed as scanned but not scanned; run \`pnpm test:a11y -- --update\`)`
  );
if (unlisted.length)
  console.log(
    `${unlisted.length} scanned stories are not yet listed in the baseline; run \`pnpm test:a11y -- --update\` to count them in the conformance report.`
  );
if (scanCode !== 0) console.error("The test runner reported failing stories (see above).");

const failed = scanCode !== 0 || added.length > 0 || fixed.length > 0 || missing.length > 0;
console.log(
  failed
    ? `\nAccessibility check failed: ${added.length} new, ${fixed.length} resolved but still in the baseline, ${missing.length} listed stories not scanned.`
    : `\nAccessibility check passed: ${entries.size} known violations, all in the baseline.`
);
process.exit(failed ? 1 : 0);
