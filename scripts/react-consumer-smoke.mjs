// First-time React consumer smoke test (P0.07).
//
// Copies examples/react-vite to a fresh directory outside this repository,
// points its @lumen/* dependencies at one Git commit exactly as a product
// repository would, then installs, type-checks, builds, server-renders the
// example, and asserts the built CSS contains what the rendered components
// need. Each step is timed; the total is the machine time of the documented
// quick start.
//
// It then runs the consumer contract (P1.03, scripts/consumer-contract/):
// every package entry point resolves, the installed component registry
// matches the installed packages, `tsc` finds every registry export in the
// installed declarations, and every component family and pattern page
// server-renders.
//
// Usage:
//   node scripts/react-consumer-smoke.mjs [--source <spec> | --tarballs] [--keep]
//
// --source defaults to this checkout's committed HEAD as
// `git+file:///<repo>#<sha>` (uncommitted changes are NOT included). CI passes
// `github:<owner>/<repo>#<sha>` to exercise the real GitHub download path.
// --tarballs (P1.02) instead builds and packs this checkout's packages, as a
// GitHub Release does, and installs the example from those .tgz files, so the
// compiled dist/ package shape is tested as a consumer would install it.
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

function run(command, commandArgs, cwd, { capture = false } = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    env: { ...process.env, CI: process.env.CI ?? "true" }
  });
  if (result.status !== 0) {
    if (capture) process.stderr.write(`${result.stdout ?? ""}${result.stderr ?? ""}`);
    throw new Error(`${command} ${commandArgs.join(" ")} exited with ${result.status}`);
  }
  return result.stdout ?? "";
}

function defaultSource() {
  const sha = run("git", ["rev-parse", "HEAD"], root, { capture: true }).trim();
  const dirty = run("git", ["status", "--porcelain", "--untracked-files=no"], root, {
    capture: true
  }).trim();
  if (dirty) console.warn("warning: uncommitted changes are not part of the tested commit");
  return `git+file:///${root.replaceAll("\\", "/").replace(/^\//, "")}#${sha}`;
}

const tarballs = args.includes("--tarballs");
const source = tarballs
  ? "packed tarballs of this checkout"
  : (option("--source") ?? process.env.LUMEN_SOURCE ?? defaultSource());
// Windows can report the temp folder by its 8.3 short name (C:\Users\RUNNER~1
// on GitHub runners). Vite then resolves some files through the long name, and
// Node loads React twice ("Invalid hook call"). Use the canonical long path.
const workDir = realpathSync.native(mkdtempSync(join(tmpdir(), "lumen-consumer-")));
const contractDir = "src/lumen-contract";
const timings = [];
const failures = [];

async function step(label, action) {
  const started = performance.now();
  try {
    return await action();
  } finally {
    timings.push({ label, seconds: (performance.now() - started) / 1000 });
  }
}

const renderCheck = `import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const server = await createServer({
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true },
  // @lumen/ui ships TypeScript source, so Vite must transform it for SSR too.
  ssr: { noExternal: [/^@lumen\\//] }
});
try {
  const { App } = await server.ssrLoadModule("/src/App.tsx");
  process.stdout.write(renderToString(createElement(App)));
} finally {
  await server.close();
}
`;

try {
  console.log(`Lumen consumer smoke test\n  source: ${source}\n  dir:    ${workDir}\n`);

  await step("copy example", () => {
    cpSync(join(root, "examples/react-vite"), workDir, {
      recursive: true,
      filter: (path) => !/[\\/](node_modules|dist)([\\/]|$)/.test(path)
    });
    writeFileSync(join(workDir, "render-check.mjs"), renderCheck);
    // P1.03 consumer contract: fixtures type-check with the app's own tsc.
    mkdirSync(join(workDir, contractDir), { recursive: true });
    cpSync(
      join(root, "scripts/consumer-contract/fixtures.tsx"),
      join(workDir, contractDir, "fixtures.tsx")
    );
    cpSync(
      join(root, "scripts/consumer-contract/contract-check.mjs"),
      join(workDir, "contract-check.mjs")
    );
  });

  if (tarballs)
    await step("build and pack", () => run("corepack", ["pnpm", "build:packages"], root));

  await step("point at Lumen", () => {
    const manifestPath = join(workDir, "package.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const packDir = join(workDir, "lumen-tarballs");
    for (const name of Object.keys(manifest.dependencies)) {
      if (!name.startsWith("@lumen/")) continue;
      const dir = name.slice("@lumen/".length);
      if (!tarballs) {
        manifest.dependencies[name] = `${source}&path:packages/${dir}`;
        continue;
      }
      const before = new Set(existsSync(packDir) ? readdirSync(packDir) : []);
      run(
        "corepack",
        ["pnpm", "pack", "--pack-destination", packDir],
        join(root, "packages", dir),
        {
          capture: true
        }
      );
      const tarball = readdirSync(packDir).find(
        (file) => file.endsWith(".tgz") && !before.has(file)
      );
      manifest.dependencies[name] = `file:./lumen-tarballs/${tarball}`;
    }
    // The Form fixture needs useForm. A product app using Lumen's Form adds
    // react-hook-form itself, in the range @lumen/ui depends on.
    manifest.dependencies["react-hook-form"] = JSON.parse(
      readFileSync(join(root, "packages/ui/package.json"), "utf8")
    ).dependencies["react-hook-form"];
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(
      Object.entries(manifest.dependencies)
        .filter(([name]) => name.startsWith("@lumen/"))
        .map(([name, spec]) => `  ${name}: ${spec}`)
        .join("\n")
    );
  });

  await step("install", () => run("corepack", ["pnpm", "install"], workDir));
  await step("generate export types", () => {
    // Names every export the installed registry lists, so tsc proves the
    // installed declarations (src/ for Git, dist/ for tarballs) provide them.
    const registry = JSON.parse(
      readFileSync(join(workDir, "node_modules/@lumen/ui/component-registry.json"), "utf8")
    );
    const names = registry.components.flatMap((component) => {
      const react = component.implementations.react;
      return react.api?.length ? react.api.map((entry) => entry.export) : [react.export];
    });
    writeFileSync(
      join(workDir, contractDir, "exports.ts"),
      `// Generated by scripts/react-consumer-smoke.mjs from the installed registry.
import type * as Lumen from "@lumen/ui";

export type RegistryExports = [
${names.map((name) => `  typeof Lumen.${name}`).join(",\n")}
];
`
    );
  });
  await step("typecheck", () => run("corepack", ["pnpm", "run", "typecheck"], workDir));
  await step("build", () => run("corepack", ["pnpm", "run", "build"], workDir));
  const html = await step("server render", () =>
    run("node", ["render-check.mjs"], workDir, { capture: true })
  );
  const contract = await step("consumer contract", () => {
    try {
      // Prints its findings only when a check fails.
      run("node", ["contract-check.mjs"], workDir, { capture: true });
    } catch {
      // Reported below from contract-result.json.
    }
    const resultPath = join(workDir, "contract-result.json");
    return existsSync(resultPath)
      ? JSON.parse(readFileSync(resultPath, "utf8")).checks
      : [{ label: "consumer contract ran", passed: false }];
  });

  const assetsDir = join(workDir, "dist/assets");
  const css = readdirSync(assetsDir)
    .filter((file) => file.endsWith(".css"))
    .map((file) => readFileSync(join(assetsDir, file), "utf8"))
    .join("\n");

  const expectations = [
    ["rendered heading", html.includes("Your first Lumen screen")],
    ["rendered labelled input", html.includes('aria-label="Your name"')],
    ["rendered submit button", html.includes('type="submit"')],
    ["Card class in markup", html.includes("bg-card")],
    ...(tarballs
      ? [
          [
            "installed compiled dist/",
            existsSync(join(workDir, "node_modules/@lumen/ui/dist/index.js"))
          ]
        ]
      : []),
    [
      "fonts stylesheet imported first",
      /^\s*@import\s*(?:url\()?["']?https:\/\/fonts\.googleapis\.com/.test(css)
    ],
    ["token variables (@lumen/tokens/css)", css.includes("--color-button-primary-bg:")],
    ["shadcn bridge variables (@lumen/ui/shadcn.css)", css.includes("--card:")],
    ["shadcn preset class .bg-card", css.includes(".bg-card{")],
    ["shadcn preset class .text-card-foreground", css.includes(".text-card-foreground{")],
    ["token-backed Button class", css.includes("--color-button-primary-bg)")],
    [
      "@lumen/patterns classes (Tailwind content)",
      css.includes("border-color:var(--color-auth-hero-divider)")
    ],
    ...contract.map((item) => [`contract: ${item.label}`, item.passed])
  ];
  for (const [label, passed] of expectations) {
    console.log(`${passed ? "PASS" : "FAIL"}  ${label}`);
    if (!passed) failures.push(label);
  }
} catch (error) {
  failures.push(error.message);
  console.error(`\n${error.message}`);
} finally {
  const total = timings.reduce((sum, item) => sum + item.seconds, 0);
  const table = [
    "| Step | Seconds |",
    "| --- | --- |",
    ...timings.map((item) => `| ${item.label} | ${item.seconds.toFixed(1)} |`),
    `| **Total machine time** | **${total.toFixed(1)}** |`
  ].join("\n");
  console.log(`\n${table}\n`);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `## First-time React consumer (P0.07)\n\nSource: \`${source}\`\n\n${table}\n\n${
        failures.length ? `Failed: ${failures.join("; ")}` : "All render and CSS checks passed."
      }\n`
    );
  if (!args.includes("--keep")) rmSync(workDir, { recursive: true, force: true });
  else console.log(`Kept ${workDir}`);
}

if (failures.length) {
  console.error(`Consumer smoke test failed (${failures.length}).`);
  process.exit(1);
}
console.log("Consumer smoke test passed.");
