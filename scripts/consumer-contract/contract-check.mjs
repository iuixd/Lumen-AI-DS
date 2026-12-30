// Consumer contract check (P1.03).
//
// Runs inside a consumer app (the example copied by
// scripts/react-consumer-smoke.mjs), against the @lumen/* packages *installed*
// there — from Git source or from release tarballs. It checks that:
//   1. every package `exports` entry point resolves to a non-empty file, and
//      every JavaScript entry point loads;
//   2. the component registry shipped in @lumen/ui matches the installed
//      package versions and names only exports that exist and are components;
//   3. every registry component family, and every @lumen/patterns page,
//      server-renders (see fixtures.tsx for the fixture rules).
//   4. the lookup command that llms.txt names works there.
// It writes contract-result.json ({ checks: [{ label, passed, detail }] }) and
// prints one line per check. Usage: node contract-check.mjs (cwd = the app).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const root = process.cwd();
const fixturesPath = "src/lumen-contract/fixtures.tsx";
const checks = [];
const check = (label, problems) =>
  checks.push({ label, passed: problems.length === 0, detail: problems.slice(0, 20) });

const packageDir = (name) => join(root, "node_modules", name);
const manifestOf = (name) =>
  JSON.parse(readFileSync(join(packageDir(name), "package.json"), "utf8"));
const installed = ["@lumen/tokens", "@lumen/ui", "@lumen/patterns"].filter((name) =>
  existsSync(join(packageDir(name), "package.json"))
);

/** Runtime target of an exports entry: a string, or the import/default condition. */
function runtimeTarget(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return null;
  for (const condition of ["import", "default"])
    if (condition in value) return runtimeTarget(value[condition]);
  return null;
}

const isComponent = (value) =>
  typeof value === "function" ||
  (value !== null && typeof value === "object" && "$$typeof" in value);

const server = await createServer({
  root,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true },
  // SSR only: skip dependency pre-bundling, which closing the server cancels.
  optimizeDeps: { noDiscovery: true, include: [] },
  // Git installs ship TypeScript source, so Vite must transform it for SSR.
  ssr: { noExternal: [/^@lumen\//] }
});

try {
  // 1. Entry points.
  const entryProblems = [];
  const require = createRequire(join(root, "package.json"));
  let entryCount = 0;
  for (const name of installed) {
    const manifest = manifestOf(name);
    for (const [subpath, value] of Object.entries(manifest.exports ?? {})) {
      entryCount++;
      const specifier = subpath === "." ? name : `${name}${subpath.slice(1)}`;
      const target = runtimeTarget(value);
      if (!target) {
        entryProblems.push(`${specifier}: no import or default condition`);
        continue;
      }
      const file = join(packageDir(name), target);
      if (!existsSync(file) || statSync(file).size === 0) {
        entryProblems.push(`${specifier}: ${target} is missing or empty`);
        continue;
      }
      try {
        if (/\.cjs$/.test(target)) require(specifier);
        else if (/\.(m?js|tsx?)$/.test(target)) {
          const loaded = await server.ssrLoadModule(specifier);
          if (Object.keys(loaded).length === 0) entryProblems.push(`${specifier}: exports nothing`);
        } else if (/\.json$/.test(target)) JSON.parse(readFileSync(file, "utf8"));
      } catch (error) {
        entryProblems.push(`${specifier}: ${String(error.message).split("\n")[0]}`);
      }
    }
  }
  check(`package entry points (${entryCount} in ${installed.join(", ")})`, entryProblems);

  // 2. Registry versus the installed packages.
  const registry = JSON.parse(
    readFileSync(join(packageDir("@lumen/ui"), "component-registry.json"), "utf8")
  );
  const versionProblems = [];
  for (const name of installed) {
    const listed = registry.packages.find((item) => item.name === name);
    const version = manifestOf(name).version;
    if (!listed) versionProblems.push(`${name} is not listed in the registry`);
    else if (listed.version !== version)
      versionProblems.push(`${name}: registry says ${listed.version}, installed ${version}`);
  }
  check("registry package versions match the installed packages", versionProblems);

  const ui = await server.ssrLoadModule("@lumen/ui");
  const exportProblems = [];
  let exportCount = 0;
  for (const component of registry.components) {
    const react = component.implementations.react;
    const names = react.api?.length ? react.api.map((entry) => entry.export) : [react.export];
    for (const name of names) {
      exportCount++;
      if (!(name in ui)) exportProblems.push(`${component.id}: @lumen/ui does not export ${name}`);
      else if (react.api?.length && !isComponent(ui[name]))
        exportProblems.push(`${component.id}: ${name} is not a component`);
    }
  }
  check(`registry exports exist in @lumen/ui (${exportCount})`, exportProblems);

  // 3. Rendering.
  const fixtures = await server.ssrLoadModule(`/${fixturesPath}`);
  const fixtureSource = readFileSync(join(root, fixturesPath), "utf8");
  // Used as an element, not just imported.
  const mentions = (name) => new RegExp(`<${name}[\\s/>]`).test(fixtureSource);
  const render = (element) => {
    // React logs server-render warnings (useLayoutEffect, for example) that
    // are expected here; a thrown error is the failure.
    const original = console.error;
    console.error = () => {};
    try {
      renderToString(element);
      return null;
    } catch (error) {
      return String(error.message).split("\n")[0];
    } finally {
      console.error = original;
    }
  };

  const renderProblems = [];
  let rendered = 0;
  const families = new Set(registry.components.map((component) => component.id));
  for (const id of Object.keys(fixtures.componentFixtures))
    if (!families.has(id)) renderProblems.push(`fixture "${id}" matches no registry family`);
  for (const component of registry.components) {
    const react = component.implementations.react;
    const names = (react.api ?? []).map((entry) => entry.export);
    const fixture = fixtures.componentFixtures[component.id];
    if (names.length === 0) continue; // a data export (aiCapabilities), checked above
    const rootRequired = (react.api.find((entry) => entry.export === react.export)?.props ?? [])
      .filter((prop) => prop.required)
      .map((prop) => prop.name);
    if (!fixture && (names.length > 1 || rootRequired.length)) {
      renderProblems.push(
        `${component.id}: needs a fixture (${
          names.length > 1 ? `${names.length} exports` : `required ${rootRequired.join(", ")}`
        })`
      );
      continue;
    }
    if (fixture) {
      const unused = names.filter((name) => !mentions(name));
      if (unused.length)
        renderProblems.push(`${component.id}: fixture does not use ${unused.join(", ")}`);
    }
    const failure = render(fixture ? fixture() : createElement(ui[react.export]));
    if (failure) renderProblems.push(`${component.id}: ${failure}`);
    else rendered++;
  }
  check(
    `registry families server-render (${rendered}/${families.size - 1} components)`,
    renderProblems
  );

  if (installed.includes("@lumen/patterns")) {
    const patterns = await server.ssrLoadModule("@lumen/patterns");
    const patternProblems = [];
    const pages = Object.keys(patterns).filter(
      (name) => /^[A-Z]/.test(name) && isComponent(patterns[name])
    );
    for (const name of Object.keys(fixtures.patternFixtures))
      if (!pages.includes(name))
        patternProblems.push(`pattern fixture "${name}" matches no export`);
    let renderedPages = 0;
    for (const name of pages) {
      const fixture = fixtures.patternFixtures[name];
      if (!fixture) {
        patternProblems.push(`${name}: needs a fixture`);
        continue;
      }
      const failure = render(fixture());
      if (failure) patternProblems.push(`${name}: ${failure}`);
      else renderedPages++;
    }
    check(
      `@lumen/patterns pages server-render (${renderedPages}/${pages.length})`,
      patternProblems
    );

    // The pattern registry shipped in @lumen/patterns describes this install.
    const patternRegistry = JSON.parse(
      readFileSync(join(packageDir("@lumen/patterns"), "pattern-registry.json"), "utf8")
    );
    const registryProblems = [];
    const patternsVersion = manifestOf("@lumen/patterns").version;
    if (patternRegistry.package.version !== patternsVersion)
      registryProblems.push(
        `records @lumen/patterns ${patternRegistry.package.version}, installed ${patternsVersion}`
      );
    const listed = patternRegistry.patterns.flatMap((pattern) =>
      pattern.api.map((item) => item.export)
    );
    for (const name of pages)
      if (!listed.includes(name)) registryProblems.push(`${name} is not in the pattern registry`);
    for (const name of listed)
      if (!pages.includes(name)) registryProblems.push(`${name} is registered but not exported`);
    for (const pattern of patternRegistry.patterns)
      for (const family of pattern.composes.components)
        if (!families.has(family))
          registryProblems.push(
            `${pattern.id}: composes ${family}, not in the installed component registry`
          );
    check(`pattern registry matches @lumen/patterns (${listed.length} pages)`, registryProblems);
  }

  // 4. The lookup command, as llms.txt tells agents to run it.
  const names = ["Button", "--color-text-muted", "InboxIcon", "useToast", "NavSection"];
  if (installed.includes("@lumen/patterns")) names.push("DashboardPage");
  const lookup = join("node_modules", "@lumen", "ui", "bin", "lookup.mjs");
  const answer = spawnSync(process.execPath, [lookup, ...names], { cwd: root, encoding: "utf8" });
  check(
    `lookup command finds ${names.join(", ")}`,
    answer.status === 0 && answer.stdout.includes('import { Button } from "@lumen/ui"')
      ? []
      : [`exit code ${answer.status}`, answer.stderr.trim()]
  );
} catch (error) {
  check("contract check ran", [String(error.stack ?? error.message)]);
} finally {
  await server.close();
}

writeFileSync(join(root, "contract-result.json"), `${JSON.stringify({ checks }, null, 2)}\n`);
for (const item of checks) {
  console.log(`${item.passed ? "PASS" : "FAIL"}  ${item.label}`);
  for (const problem of item.detail) console.log(`        ${problem}`);
}
process.exit(checks.every((item) => item.passed) ? 0 : 1);
