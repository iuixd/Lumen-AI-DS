#!/usr/bin/env node
/**
 * Runs ESLint, and compares hardcoded design values with the baseline.
 *
 *   pnpm lint                      check every file
 *   pnpm lint <file> ...           check these files only
 *   pnpm lint --update-baseline    remove fixed values from scripts/lint-baseline.json
 *   pnpm lint --update-baseline --allow-new
 *                                  also add new ones; needs a reviewer's approval
 *
 * The rule is `@lumen/no-hardcoded-values`, in packages/eslint-plugin. ESLint
 * itself does not know the baseline, so `eslint` alone also shows old values.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { ESLint } from "eslint";
import { compare, format, totals, update } from "./lint-baseline.mjs";

const { parseMessage } = createRequire(import.meta.url)("@lumen/eslint-plugin");
const RULE = "@lumen/no-hardcoded-values";
const EXTENSIONS = [".ts", ".tsx"];

const { values: args, positionals } = parseArgs({
  // pnpm passes a "--" separator on to the script.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  allowPositionals: true,
  options: {
    "update-baseline": { type: "boolean", default: false },
    "allow-new": { type: "boolean", default: false },
    // For the tests of this script.
    root: { type: "string" },
    baseline: { type: "string" }
  }
});
const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(args.root ?? repository);
const baselinePath = path.resolve(root, args.baseline ?? "scripts/lint-baseline.json");
const fail = (message) => {
  console.error(message);
  process.exit(2);
};
if (args["allow-new"] && !args["update-baseline"]) fail("--allow-new needs --update-baseline.");
if (args["update-baseline"] && positionals.length)
  fail("--update-baseline checks every file; leave out the file names.");

const toKey = (file) => path.relative(root, file).split(path.sep).join("/");
const eslint = new ESLint({
  cwd: root,
  extensions: EXTENSIONS,
  resolvePluginsRelativeTo: repository
});
const targets = [];
let results;
try {
  for (const file of positionals) {
    const absolute = path.resolve(file);
    if (!existsSync(absolute)) fail(`File not found: ${file}`);
    if (EXTENSIONS.includes(path.extname(file)) && !(await eslint.isPathIgnored(absolute)))
      targets.push(absolute);
  }
  // Only files that ESLint does not check, such as Markdown.
  if (positionals.length && !targets.length) process.exit(0);
  results = await eslint.lintFiles(targets.length ? targets : ["."]);
} catch (error) {
  fail(error.message);
}

const baseline = existsSync(baselinePath)
  ? JSON.parse(readFileSync(baselinePath, "utf8")).files
  : {};
const violations = results.flatMap(({ filePath, messages }) =>
  messages
    .filter(({ ruleId }) => ruleId === RULE)
    .map((message) => ({ file: toKey(filePath), message, ...parseMessage(message) }))
);

if (args["update-baseline"]) {
  const next = update(violations, baseline, { allowNew: args["allow-new"] });
  writeFileSync(baselinePath, format(next));
  const sum = Object.values(totals(next)).reduce((all, times) => all + times, 0);
  console.log(`${toKey(baselinePath)} now accepts ${sum} hardcoded values.`, totals(next));
}

const accepted = args["update-baseline"]
  ? JSON.parse(readFileSync(baselinePath, "utf8")).files
  : baseline;
const checked = new Set(results.map(({ filePath }) => toKey(filePath)));
const { added, fixed } = compare(
  violations,
  accepted,
  (file) => !targets.length || checked.has(file)
);
const keep = new Set(added.map(({ message }) => message));
let problems = fixed.length;

for (const result of results) {
  const file = toKey(result.filePath);
  result.messages = result.messages.filter((message) => {
    if (message.ruleId !== RULE) return true;
    if (!keep.has(message)) return false;
    const { category, value } = parseMessage(message);
    const times = accepted[file]?.[category]?.[value];
    if (times)
      message.message += ` The baseline accepts ${times} of these in this file; there are more now.`;
    return true;
  });
  // Also catches a disable of every rule, which would hide a message of the rule itself.
  for (const { ruleId, line, column, suppressions } of result.suppressedMessages) {
    if (ruleId !== RULE || suppressions.some(({ justification }) => justification.trim())) continue;
    result.messages.push({
      ruleId: RULE,
      severity: 2,
      line,
      column,
      message: `This disable has no reason. Name the rule and add one: "eslint-disable-next-line ${RULE} -- why no token fits".`
    });
  }
  result.messages.sort((a, b) => a.line - b.line || a.column - b.column);
  result.errorCount = result.messages.filter(({ severity }) => severity === 2).length;
  result.warningCount = result.messages.length - result.errorCount;
  problems += result.errorCount;
}

const output = await (await eslint.loadFormatter("stylish")).format(results);
if (output) console.log(output);
if (fixed.length) {
  console.log("These hardcoded values are fixed, but still in the baseline:\n");
  for (const { file, category, value } of fixed) console.log(`  ${file}: ${category} "${value}"`);
  console.log("\nRemove them with: pnpm lint --update-baseline");
}
process.exitCode = problems ? 1 : 0;
