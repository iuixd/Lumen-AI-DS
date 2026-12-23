#!/usr/bin/env node
// Packs each published Lumen package exactly as `pnpm pack` would publish it
// and checks the tarball, not the working tree:
//
//   1. the packed manifest has no `workspace:` ranges and every `main`,
//      `types`, and `exports` target exists in the tarball;
//   2. JavaScript entry points are compiled output (no .ts/.tsx targets);
//   3. no tests, stories, or MDX docs are shipped;
//   4. every relative import, `new URL(..., import.meta.url)` asset, and
//      source-map source in the tarball resolves to a file in the tarball;
//   5. publint reports no errors or warnings;
//   6. attw (Are the Types Wrong?, `esm-only` profile — Lumen ships ESM only)
//      resolves types for every JavaScript entry point.
//
// Run `corepack pnpm build:packages` first (or use `corepack pnpm pack:check`,
// which does both). Exits non-zero on any failure.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { publint } from "publint";
import { formatMessage } from "publint/utils";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const attwBin = path.join(
  path.dirname(require.resolve("@arethetypeswrong/cli/package.json")),
  "dist/index.js"
);
const PACKAGES = ["tokens", "ui", "patterns"];
const keep = process.argv.includes("--keep");

const work = mkdtempSync(path.join(os.tmpdir(), "lumen-pack-"));
let failures = 0;
const rows = [];

for (const name of PACKAGES) {
  const pkgDir = path.join(root, "packages", name);
  const outDir = path.join(work, name);
  mkdirSync(outDir);
  const pack = spawnSync("corepack", ["pnpm", "pack", "--pack-destination", outDir], {
    cwd: pkgDir,
    encoding: "utf8",
    shell: process.platform === "win32"
  });
  if (pack.status !== 0) {
    process.stderr.write(`${pack.stdout}${pack.stderr}`);
    throw new Error(`pnpm pack failed for packages/${name}`);
  }
  const tarball = path.join(
    outDir,
    readdirSync(outDir).find((file) => file.endsWith(".tgz"))
  );
  const extracted = path.join(outDir, "extract");
  const files = extractTarball(tarball, extracted);
  const fileSet = new Set(files);
  const manifest = JSON.parse(readFileSync(path.join(extracted, "package.json"), "utf8"));
  const errors = [];

  // 1–2. Manifest ranges and entry-point targets.
  for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
    for (const [dep, range] of Object.entries(manifest[field] ?? {})) {
      if (String(range).startsWith("workspace:"))
        errors.push(`${field}.${dep} is still "${range}"`);
    }
  }
  for (const [where, target] of entryTargets(manifest)) {
    const rel = target.replace(/^\.\//, "");
    if (!fileSet.has(rel)) errors.push(`${where} -> ${target} is not in the tarball`);
    if (/\.tsx?$/.test(rel) && !rel.endsWith(".d.ts"))
      errors.push(`${where} -> ${target} is TypeScript source, not compiled output`);
  }

  // 3. Development-only files.
  for (const file of files) {
    if (/\.(test|stories)\.[cm]?[jt]sx?$|\.mdx$/.test(file))
      errors.push(`ships development file ${file}`);
  }

  // 4. Internal references.
  const REFERENCE =
    /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\bnew URL\(\s*)(["'])(\.{1,2}\/[^"']*)\1/g;
  let references = 0;
  for (const file of files) {
    if (/\.(m?js|d\.ts)$/.test(file)) {
      const source = readFileSync(path.join(extracted, file), "utf8");
      for (const match of source.matchAll(REFERENCE)) {
        references += 1;
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[2]));
        if (!fileSet.has(target)) errors.push(`${file} references missing ${match[2]}`);
      }
    } else if (file.endsWith(".map")) {
      const map = JSON.parse(readFileSync(path.join(extracted, file), "utf8"));
      for (const source of map.sources ?? []) {
        references += 1;
        const target = path.posix.normalize(
          path.posix.join(path.posix.dirname(file), map.sourceRoot ?? "", source)
        );
        if (!fileSet.has(target)) errors.push(`${file} maps to missing source ${source}`);
      }
    }
  }

  // 5. publint.
  const lint = await publint({ pkgDir: extracted, level: "suggestion", strict: true });
  const notes = [];
  for (const message of lint.messages) {
    const text = `publint ${message.type}: ${formatMessage(message, manifest) ?? message.code}`;
    if (message.type === "suggestion") notes.push(text);
    else errors.push(text);
  }

  // 6. attw, for JavaScript entry points only (CSS and the CommonJS Tailwind
  // preset are not imported from TypeScript).
  const nonJs = Object.entries(manifest.exports ?? {})
    .filter(([, target]) => typeof target === "string" && !/\.m?js$/.test(target))
    .map(([subpath]) => subpath);
  const attwArgs = [attwBin, tarball, "--profile", "esm-only", "--format", "ascii"];
  if (nonJs.length > 0) attwArgs.push("--exclude-entrypoints", ...nonJs);
  const attw = spawnSync(process.execPath, attwArgs, { encoding: "utf8" });
  if (attw.status !== 0) errors.push(`attw reported problems:\n${attw.stdout}${attw.stderr}`);

  const size = readFileSync(tarball).length;
  rows.push([
    manifest.name,
    files.length,
    `${(size / 1024 / 1024).toFixed(1)} MB`,
    references,
    errors.length === 0 ? "pass" : "FAIL"
  ]);
  for (const note of notes) console.log(`  ${manifest.name}: ${note}`);
  if (errors.length > 0) {
    failures += errors.length;
    console.error(`\n${manifest.name}: ${errors.length} problem(s)`);
    for (const error of errors.slice(0, 40)) console.error(`  - ${error}`);
    if (errors.length > 40) console.error(`  … and ${errors.length - 40} more`);
  }
}

console.log(
  "\n| Package | Files | Tarball | References checked | Result |\n| --- | ---: | ---: | ---: | --- |"
);
for (const row of rows) console.log(`| ${row.join(" | ")} |`);
if (keep) console.log(`\nKept tarballs in ${work}`);
else rmSync(work, { recursive: true, force: true });
if (failures > 0) {
  console.error(`\npack:check failed with ${failures} problem(s).`);
  process.exit(1);
}
console.log("\npack:check passed.");

/** Every `main`/`types`/`exports` target, as [label, "./path"] pairs. */
function entryTargets(manifest) {
  const targets = [];
  for (const field of ["main", "types", "module"])
    if (manifest[field]) targets.push([field, manifest[field]]);
  const walk = (value, label) => {
    if (typeof value === "string") targets.push([label, value]);
    else if (value && typeof value === "object")
      for (const [key, inner] of Object.entries(value)) walk(inner, `${label}[${key}]`);
  };
  walk(manifest.exports, "exports");
  return targets;
}

/** Minimal gzip+ustar reader (no external `tar`, which differs across OSes). */
function extractTarball(tarball, dest) {
  const data = gunzipSync(readFileSync(tarball));
  const files = [];
  let longName = null;
  for (let offset = 0; offset + 512 <= data.length;) {
    const header = data.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const field = (start, length) =>
      header
        .subarray(start, start + length)
        .toString("utf8")
        .replace(/\0.*$/s, "");
    const size = parseInt(field(124, 12).trim() || "0", 8);
    const type = field(156, 1) || "0";
    const prefix = field(345, 155);
    let name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    longName = null;
    const body = data.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      const match = body.toString("utf8").match(/\d+ path=([^\n]*)\n/);
      if (match) longName = match[1];
      continue;
    }
    if (type !== "0") continue;
    name = name.replace(/^package\//, "");
    const target = path.join(dest, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, body);
    files.push(name);
  }
  return files;
}
