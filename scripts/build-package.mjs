#!/usr/bin/env node
// Compiles a Lumen React package (run from its directory) to dist/: ESM
// JavaScript, .d.ts declarations, and source maps, one output file per source
// module so tree-shaking and per-file "use client" directives survive.
//
//   node ../../scripts/build-package.mjs [--copy <src-subdir>]...
//
// --copy copies a src/ subdirectory of runtime files (CSS, the Tailwind
// preset, SVGs loaded with `new URL(..., import.meta.url)`) to the same path
// under dist/, so relative references keep working.
//
// TypeScript emits relative specifiers exactly as written ("./Button"), which
// bundlers accept but Node ESM and TypeScript's node16 resolution do not, so
// emitted files get explicit "./Button.js" / "./dir/index.js" specifiers.
import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { spawnSync } from "node:child_process";

const pkgDir = process.cwd();
const srcDir = path.join(pkgDir, "src");
const distDir = path.join(pkgDir, "dist");
const copies = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === "--copy" && argv[i + 1]) copies.push(argv[(i += 1)]);
  else fail(`Unknown argument: ${argv[i]}`);
}

function fail(message) {
  console.error(`build-package: ${message}`);
  process.exit(1);
}

rmSync(distDir, { recursive: true, force: true });

const tsc = createRequire(path.join(pkgDir, "package.json")).resolve("typescript/bin/tsc");
const result = spawnSync(process.execPath, [tsc, "-p", "tsconfig.build.json"], {
  cwd: pkgDir,
  stdio: "inherit"
});
if (result.status !== 0) fail("tsc failed");

for (const dir of copies) {
  const from = path.join(srcDir, dir);
  if (!existsSync(from)) fail(`--copy ${dir}: ${from} does not exist`);
  cpSync(from, path.join(distDir, dir), {
    recursive: true,
    // Runtime files only: tests, stories, and TypeScript sources stay in src/.
    filter: (file) => statSync(file).isDirectory() || !/\.(test|stories)\.|\.tsx?$/.test(file)
  });
}

const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"']*)\2/g;
let rewritten = 0;
for (const file of walk(distDir)) {
  if (!/\.(js|d\.ts)$/.test(file)) continue;
  const source = readFileSync(file, "utf8");
  const next = source.replace(SPECIFIER, (match, lead, quote, spec) => {
    const resolved = resolveSpecifier(path.dirname(file), spec);
    if (resolved === spec) return match;
    rewritten += 1;
    return `${lead}${quote}${resolved}${quote}`;
  });
  if (next !== source) writeFileSync(file, next);
}

function resolveSpecifier(fromDir, spec) {
  if (/\.(m?js|cjs|json|css|svg)$/.test(spec)) return spec;
  const target = path.join(fromDir, spec);
  if (existsSync(`${target}.js`) || existsSync(`${target}.d.ts`)) return `${spec}.js`;
  if (existsSync(path.join(target, "index.js")) || existsSync(path.join(target, "index.d.ts"))) {
    return `${spec.replace(/\/$/, "")}/index.js`;
  }
  fail(`cannot resolve ${spec} from ${path.relative(pkgDir, fromDir)}`);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

const name = JSON.parse(readFileSync(path.join(pkgDir, "package.json"), "utf8")).name;
console.log(`${name}: built dist/ (${rewritten} relative specifiers made explicit)`);
