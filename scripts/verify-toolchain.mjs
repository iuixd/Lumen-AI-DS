import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const expectedNode = readFileSync(resolve(root, ".node-version"), "utf8").trim();
const expectedPnpm = manifest.packageManager.match(/^pnpm@([^+]+)/)?.[1];
const workspace = readFileSync(resolve(root, "pnpm-workspace.yaml"), "utf8");
const errors = [];

if (!expectedPnpm) errors.push("package.json packageManager must contain an exact pnpm version");
if (process.versions.node !== expectedNode)
  errors.push(`Node ${expectedNode} is required; running ${process.versions.node}`);
if (manifest.engines?.node !== expectedNode)
  errors.push("package.json engines.node must match .node-version");
if (!/^verifyDepsBeforeRun:\s*false\s*$/m.test(workspace))
  errors.push("pnpm-workspace.yaml must disable implicit dependency installs");

const corepack = spawnSync("corepack", ["pnpm", "--version"], {
  cwd: root,
  encoding: "utf8",
  shell: process.platform === "win32"
});
if (corepack.status !== 0)
  errors.push(`Corepack could not run pnpm: ${(corepack.stderr || corepack.stdout).trim()}`);
else if (corepack.stdout.trim() !== expectedPnpm)
  errors.push(`pnpm ${expectedPnpm} is required; Corepack selected ${corepack.stdout.trim()}`);

if (errors.length) {
  console.error(`Toolchain verification failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  console.error("Run this repository with the Node version in .node-version and use Corepack.");
  process.exit(1);
}

console.log(`Toolchain valid: Node ${expectedNode}, Corepack pnpm ${expectedPnpm}.`);
