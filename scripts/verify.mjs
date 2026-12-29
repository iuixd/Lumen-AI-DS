#!/usr/bin/env node
/**
 * Runs the main checks of a pull request on this computer: `pnpm verify`.
 *
 * Run it before you push. It runs every check even after one fails, so you see
 * all problems at once. Two lists run side by side; more would slow each other
 * down enough to fail checks that depend on time. The full output of each check
 * is in node_modules/.cache/verify/.
 *
 * Keep the steps the same as .github/workflows/ci.yml and visual-regression.yml.
 */
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logs = path.join(root, "node_modules/.cache/verify");
const STORYBOOK = "storybook-static";

/** A step is [name, pnpm arguments]. A list inside a list runs side by side. */
const LANES = [
  [
    [
      ["Lockfile", "install --frozen-lockfile --lockfile-only"],
      ["Lint", "lint"],
      ["Conformance", "conformance"],
      ["Conformance tests", "conformance:test"]
    ],
    ["Types", "typecheck"],
    ["Unit tests", "test"],
    ["Packages", "pack:check"]
  ],
  [
    ["Storybook build", "build-storybook"],
    [
      ["Accessibility scan", "test:a11y"],
      ["Keyboard check", "test:a11y:behavior"]
    ],
    ["Sidebar check", "test:sidebar"],
    ["Keyboard check, slow", "test:a11y:behavior --slow"],
    ["Pictures", `test:visual --after ${STORYBOOK}`]
  ]
];

const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout;
const start = Date.now();
const failures = [];

async function runStep([name, command]) {
  const began = Date.now();
  const log = path.join(logs, `${name.toLowerCase().replaceAll(/[ ,]+/g, "-")}.log`);
  const code = await new Promise((resolve) => {
    const output = createWriteStream(log);
    const child = spawn("corepack", ["pnpm", ...command.split(" ")], {
      cwd: root,
      shell: process.platform === "win32",
      stdio: ["ignore", "pipe", "pipe"]
    });
    child.stdout.pipe(output, { end: false });
    child.stderr.pipe(output, { end: false });
    child.on("error", (error) => output.end(String(error), () => resolve(1)));
    child.on("close", (exit) => output.end(() => resolve(exit ?? 1)));
  });
  if (code !== 0) failures.push({ name, command, log });
  const seconds = Math.round((Date.now() - began) / 1000);
  console.log(`${code === 0 ? "pass" : "FAIL"}  ${name} (${seconds} s)`);
}

async function runLane(lane) {
  for (const item of lane)
    await (Array.isArray(item[0]) ? Promise.all(item.map(runStep)) : runStep(item));
}

rmSync(logs, { recursive: true, force: true });
mkdirSync(logs, { recursive: true });
console.log("Running the pull request checks. This takes several minutes.\n");

// First, because the other steps read the token output. Compared with before
// the build, not with Git, so token changes that you have not committed can pass.
const tokenOutput = () => git("diff", "HEAD", "--", "packages/tokens/dist");
const tokensBefore = tokenOutput();
await runStep(["Token build", "build"]);
if (tokenOutput() !== tokensBefore) {
  console.log(
    "FAIL  Token output was out of date. It is rebuilt now; commit packages/tokens/dist."
  );
  failures.push({ name: "Token output" });
}
await Promise.all(LANES.map(runLane));

for (const { name, command, log } of failures.filter((failure) => failure.log)) {
  const lines = readFileSync(log, "utf8").trimEnd().split("\n");
  console.log(`\n--- ${name}: pnpm ${command}\n${lines.slice(-40).join("\n")}`);
  console.log(`Full output: ${log}`);
}
const minutes = ((Date.now() - start) / 60_000).toFixed(1);
if (git("status", "--porcelain"))
  console.log("\nNote: some files are not committed. GitHub checks only what you commit.");
console.log(
  failures.length
    ? `\nNot ready to push: ${failures.map(({ name }) => name).join(", ")} failed (${minutes} min).`
    : `\nReady to push: every check passed (${minutes} min).`
);
process.exitCode = failures.length ? 1 : 0;
