#!/usr/bin/env node
// Publishes Lumen packages as immutable GitHub Releases (P1.02).
//
//   node scripts/release-packages.mjs pack      # build, check, and pack unreleased versions into release/
//   node scripts/release-packages.mjs publish   # create one GitHub Release per packed package
//
// A package version is "unreleased" when its tag (`<dir>-v<version>`, such as
// `ui-v1.1.0`) does not exist yet, so re-running releases nothing twice. The
// release workflow runs `pack`, attests the tarballs with
// actions/attest-build-provenance, then runs `publish`. Each release carries
// the tarball, its SHA-256 checksum file, and that version's CHANGELOG notes.
// Releases are created as drafts, given their assets, and only then
// published, because an immutable release cannot change once published.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const releaseDir = join(root, "release");
const manifestPath = join(releaseDir, "manifest.json");
/** Publication order: dependencies before dependents. */
const PACKAGES = ["tokens", "ui", "patterns"];
const command = process.argv[2];

function run(cmd, args, { capture = false, allowFailure = false, cwd = root } = {}) {
  // Windows resolves corepack/gh shims only through a shell, which splits
  // unquoted arguments on spaces (this checkout lives in "AI-First Design").
  const windows = process.platform === "win32";
  const result = spawnSync(
    cmd,
    windows ? args.map((arg) => (/\s/.test(arg) ? `"${arg}"` : arg)) : args,
    {
      cwd,
      encoding: "utf8",
      shell: windows,
      stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit"
    }
  );
  if (result.status !== 0 && !allowFailure) {
    if (capture) process.stderr.write(`${result.stdout ?? ""}${result.stderr ?? ""}`);
    throw new Error(`${cmd} ${args.join(" ")} exited with ${result.status}`);
  }
  return { status: result.status, stdout: result.stdout ?? "" };
}

const tagExists = (tag) =>
  run("git", ["rev-parse", "-q", "--verify", `refs/tags/${tag}`], {
    capture: true,
    allowFailure: true
  }).status === 0;

/** The `## <version>` section of a Changesets CHANGELOG.md. */
export function releaseNotes(changelog, version) {
  const lines = changelog.split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return null;
  const end = lines.findIndex((line, index) => index > start && /^## /.test(line));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
}

function plan() {
  return PACKAGES.map((dir) => {
    const manifest = JSON.parse(readFileSync(join(root, "packages", dir, "package.json"), "utf8"));
    return {
      dir,
      name: manifest.name,
      version: manifest.version,
      tag: `${dir}-v${manifest.version}`
    };
  }).filter((item) => !tagExists(item.tag));
}

function pack() {
  rmSync(releaseDir, { recursive: true, force: true });
  mkdirSync(releaseDir, { recursive: true });
  const pending = plan();
  if (pending.length === 0) {
    console.log("Every package version already has a release tag; nothing to release.");
  } else {
    console.log(`Releasing: ${pending.map((item) => item.tag).join(", ")}`);
    run("corepack", ["pnpm", "build:packages"]);
    run("node", ["scripts/pack-check.mjs"]);
    for (const item of pending) {
      const changelog = readFileSync(join(root, "packages", item.dir, "CHANGELOG.md"), "utf8");
      const notes = releaseNotes(changelog, item.version);
      if (!notes)
        throw new Error(`packages/${item.dir}/CHANGELOG.md has no "## ${item.version}" section`);
      const before = new Set(readdirSync(releaseDir));
      run("corepack", ["pnpm", "pack", "--pack-destination", releaseDir], {
        cwd: join(root, "packages", item.dir)
      });
      const tarball = readdirSync(releaseDir).find(
        (file) => file.endsWith(".tgz") && !before.has(file)
      );
      if (!tarball) throw new Error(`pnpm pack produced no tarball for ${item.name}`);
      const sha256 = createHash("sha256")
        .update(readFileSync(join(releaseDir, tarball)))
        .digest("hex");
      writeFileSync(join(releaseDir, `${tarball}.sha256`), `${sha256}  ${tarball}\n`);
      writeFileSync(
        join(releaseDir, `${item.tag}.notes.md`),
        `${notes}\n\n${installNotes(item, tarball, sha256)}`
      );
      Object.assign(item, { tarball, sha256 });
    }
  }
  writeFileSync(manifestPath, `${JSON.stringify(pending, null, 2)}\n`);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `count=${pending.length}\n`);
  for (const item of pending) console.log(`${item.tag}: ${item.tarball} sha256 ${item.sha256}`);
}

function installNotes(item, tarball, sha256) {
  const url = `https://github.com/${process.env.GITHUB_REPOSITORY ?? "iuixd/Lumen-AI-DS"}/releases/download/${item.tag}/${tarball}`;
  return `## Install

\`\`\`jsonc
"${item.name}": "${url}"
\`\`\`

SHA-256: \`${sha256}\`. Verify the build provenance with
\`gh attestation verify ${tarball} --repo ${process.env.GITHUB_REPOSITORY ?? "iuixd/Lumen-AI-DS"}\`.
`;
}

function publish() {
  if (!existsSync(manifestPath))
    throw new Error("release/manifest.json is missing; run `pack` first");
  const sha =
    process.env.GITHUB_SHA ?? run("git", ["rev-parse", "HEAD"], { capture: true }).stdout.trim();
  for (const item of JSON.parse(readFileSync(manifestPath, "utf8"))) {
    if (tagExists(item.tag)) {
      console.log(`${item.tag} already exists; skipping.`);
      continue;
    }
    // A draft left by a failed run has no tag yet and can be replaced.
    const existing = run(
      "gh",
      ["release", "view", item.tag, "--json", "isDraft", "--jq", ".isDraft"],
      {
        capture: true,
        allowFailure: true
      }
    );
    if (existing.status === 0) {
      if (existing.stdout.trim() !== "true")
        throw new Error(`${item.tag} is already a published release`);
      run("gh", ["release", "delete", item.tag, "--yes"]);
    }
    run("gh", [
      "release",
      "create",
      item.tag,
      "--draft",
      "--target",
      sha,
      "--title",
      `${item.name} ${item.version}`,
      "--notes-file",
      join(releaseDir, `${item.tag}.notes.md`)
    ]);
    run("gh", [
      "release",
      "upload",
      item.tag,
      join(releaseDir, item.tarball),
      join(releaseDir, `${item.tarball}.sha256`)
    ]);
    // @lumen/ui is the package most consumers start from, so it is "Latest".
    run("gh", ["release", "edit", item.tag, "--draft=false", `--latest=${item.dir === "ui"}`]);
    console.log(`Published ${item.tag}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (command === "pack") pack();
  else if (command === "publish") publish();
  else if (command === "plan") console.log(JSON.stringify(plan(), null, 2));
  else {
    console.error("usage: release-packages.mjs <plan|pack|publish>");
    process.exit(2);
  }
}
