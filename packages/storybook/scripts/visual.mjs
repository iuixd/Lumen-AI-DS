#!/usr/bin/env node
/**
 * Visual regression check (P1.08).
 *
 *   pnpm test:visual                      compare your work with origin/main
 *   pnpm test:visual --base <commit>      compare with another commit
 *   pnpm test:visual --filter button      only stories whose id contains "button"
 *   pnpm test:visual --after <dir>        use this built Storybook as your files
 *   pnpm test:visual --before <dir> --after <dir>   compare two built Storybooks
 *
 * --out <dir> writes the results somewhere other than visual-results/.
 *
 * It builds Storybook from the base commit (in a temporary worktree) and from
 * your files, takes a picture of every story from both on this machine, and
 * compares them. No reference pictures are stored in Git. The report is
 * visual-results/report/index.html.
 *
 * It fails when a picture changed, a story was removed, or a story did not
 * render. In CI, the visual-change-approved label accepts changes and removals.
 */
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { githubError } from "../../../scripts/github.mjs";
import { capture, createNetwork } from "./visual/capture.mjs";
import { compare, problemText, summary, writeReport } from "./visual/report.mjs";
import { BROWSER_ARGS, decide, RECHECK_LIMIT, RECHECKS } from "./visual/rules.mjs";

const { values: args } = parseArgs({
  // pnpm passes a "--" separator on to the script.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    base: { type: "string", default: "origin/main" },
    before: { type: "string" },
    after: { type: "string" },
    filter: { type: "string" },
    out: { type: "string" }
  }
});
const storybook = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(storybook, "../..");
const results = path.resolve(args.out ?? path.join(storybook, "visual-results"));
/** Everything a story's look can depend on. */
const INPUTS = ["packages", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"];

function git(...gitArgs) {
  const result = spawnSync("git", gitArgs, { cwd: repo, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`git ${gitArgs.join(" ")} failed: ${result.stderr}`);
  return result.stdout.trim();
}

/** Runs pnpm quietly, and shows its output only when it fails. */
function pnpm(cwd, ...pnpmArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn("corepack", ["pnpm", ...pnpmArgs], {
      cwd,
      shell: process.platform === "win32",
      stdio: ["ignore", "pipe", "pipe"]
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (chunk) => (output += chunk));
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`pnpm ${pnpmArgs.join(" ")} failed in ${cwd}\n${output.slice(-4000)}`))
    );
  });
}

function finish(text, ok) {
  console.log(`\n${text}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  process.exitCode = ok ? 0 : 1;
}

const seconds = (start) => `${Math.round((Date.now() - start) / 1000)} s`;

async function check(beforeStatic, afterStatic) {
  const start = Date.now();
  const browser = await chromium.launch({ args: BROWSER_ARGS });
  try {
    const shared = {
      browser,
      network: createNetwork(),
      workers: Math.max(4, Math.min(8, availableParallelism() - 2)),
      filter: args.filter
    };
    const beforeDir = path.join(results, "before");
    const afterDir = path.join(results, "after");
    const before = await capture({ ...shared, staticDir: beforeStatic, out: beforeDir });
    const after = await capture({ ...shared, staticDir: afterStatic, out: afterDir });
    console.log(
      `Took ${before.pictures.size + after.pictures.size} pictures in ${seconds(start)}.`
    );
    if (after.pictures.size + after.failed.length === 0)
      throw new Error("No stories were captured.");
    const out = path.join(results, "report");
    const compared = await compare({
      browser,
      before: before.pictures,
      after: after.pictures,
      beforeDir,
      afterDir,
      out
    });
    for (let round = 1; round <= RECHECKS; round++) {
      if (compared.changed.length === 0 || compared.changed.length > RECHECK_LIMIT) break;
      const only = new Set(compared.changed.map(({ id, size }) => `${id}|${size}`));
      const dir = path.join(results, `recheck-${round}`);
      const again = { beforeDir: path.join(dir, "before"), afterDir: path.join(dir, "after") };
      const a = await capture({ ...shared, only, staticDir: beforeStatic, out: again.beforeDir });
      const b = await capture({ ...shared, only, staticDir: afterStatic, out: again.afterDir });
      const { changed } = await compare({
        browser,
        before: a.pictures,
        after: b.pictures,
        ...again,
        out: path.join(dir, "report")
      });
      const keys = new Set(changed.map(({ key }) => key));
      for (const { key } of [...a.failed, ...b.failed].length ? compared.changed : [])
        keys.add(key);
      const dropped = compared.changed.filter(({ key }) => !keys.has(key));
      if (dropped.length)
        console.log(`Ignored after a second look: ${dropped.map(({ key }) => key).join(", ")}`);
      compared.changed = compared.changed.filter(({ key }) => keys.has(key));
    }
    // A story that did not render is reported as failed, not as removed.
    const broken = new Set(after.failed.map(({ title, size }) => `${title}|${size}`));
    const result = {
      ...compared,
      removed: compared.removed.filter(({ title, size }) => !broken.has(`${title}|${size}`)),
      failed: after.failed
    };
    const decision = decide(result, process.env.VISUAL_APPROVED === "true");
    writeReport({ out, result, decision });
    finish(summary({ result, decision }), decision.ok);
    if (process.env.GITHUB_ACTIONS && !decision.ok)
      console.log(githubError("Visual regression", problemText({ result, decision })));
    if (result.changed.length > 0) console.log(`\nReport: ${path.join(out, "index.html")}`);
  } finally {
    await browser.close();
  }
}

for (const dir of ["before", "after", "report", "recheck-1", "recheck-2"])
  rmSync(path.join(results, dir), { recursive: true, force: true });
if (args.before) {
  if (!args.after) throw new Error("--before needs --after.");
  await check(args.before, args.after);
} else {
  const base = git("merge-base", args.base, "HEAD");
  const changedInputs =
    git("diff", "--name-only", base, "--", ...INPUTS) +
    git("status", "--porcelain", "--", ...INPUTS);
  if (!changedInputs) {
    finish("## Visual regression: No files changed that stories use.", true);
  } else {
    const start = Date.now();
    const worktree = mkdtempSync(path.join(tmpdir(), "lumen-vr-"));
    console.log(
      `Building Storybook from ${base.slice(0, 7)}${args.after ? "" : " and from your files"}...`
    );
    try {
      git("worktree", "add", "--detach", "--force", worktree, base);
      // allSettled: do not delete the worktree while a build still writes to it.
      const builds = await Promise.allSettled([
        pnpm(worktree, "install", "--frozen-lockfile").then(() =>
          pnpm(worktree, "build-storybook")
        ),
        args.after ? undefined : pnpm(repo, "build-storybook")
      ]);
      const failure = builds.find(({ status }) => status === "rejected");
      if (failure) throw failure.reason;
      console.log(`Built in ${seconds(start)}.`);
      await check(
        path.join(worktree, "packages/storybook/storybook-static"),
        args.after ?? path.join(storybook, "storybook-static")
      );
    } finally {
      rmSync(worktree, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
      git("worktree", "prune");
    }
  }
}
