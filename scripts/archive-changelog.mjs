/**
 * Moves released entries from docs/changelog.md to docs/changelog-archive.md,
 * word for word, so `[Unreleased]` holds only what is not released yet.
 *
 *   pnpm changelog:archive                    entries up to the last release
 *   pnpm changelog:archive --until <commit>   entries up to another commit
 *
 * An entry is released when it was already in the changelog at the release
 * commit (the last commit that changed a package's CHANGELOG.md). Its first
 * line identifies it.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHANGELOG = "docs/changelog.md";
const ARCHIVE = "docs/changelog-archive.md";
/** Rules that sit between the entries and stay in the changelog. */
const STAYS = ["### Versioning rules", "### Change-entry format"];

const INTRO = `# Lumen Changelog Archive

Released entries, moved word for word from \`docs/changelog.md\` by
\`pnpm changelog:archive\`. The newest release is first.

This file is history, not scope. Search it for a component, token, or Figma
node; do not read it from start to end. The scope of current work is
\`[Unreleased]\` in \`docs/changelog.md\`.
`;

/** Splits the text into headings and blocks, and ignores headings in code. */
function parse(text) {
  const blocks = [];
  let fence = false;
  let current = null;
  const start = (type, line) => blocks.push((current = { type, lines: [line] }));
  for (const line of text.split("\n")) {
    const heading = !fence && /^(#{1,3}) /.exec(line);
    if (heading) start(`h${heading[1].length}`, line);
    else if (!fence && /^---\s*$/.test(line)) start("rule", line);
    else if (!fence && /^- /.test(line)) start("entry", line);
    else if (current) current.lines.push(line);
    else start("text", line);
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
  }
  return blocks;
}

const firstLines = (text) =>
  new Set(
    parse(text)
      .filter((block) => block.type === "entry")
      .map((block) => block.lines[0].trimEnd())
  );
const textOf = (blocks) => blocks.map((block) => block.lines.join("\n")).join("\n");
const tidy = (text) => text.replace(/\n{3,}/g, "\n\n").trim();

export function archive({ changelog, released, previous = "", title }) {
  const known = firstLines(released);
  const kept = [];
  const moved = [];
  let area = null; // "unreleased", "version", or null for the rest of the file
  let group = null;
  let stays = false;
  let hasUnreleased = false;
  let count = 0;
  for (const block of parse(changelog)) {
    const head = block.lines[0].trimEnd();
    if (block.type === "h1" || block.type === "h2") {
      const left = area;
      area = /^## \[Unreleased\]/.test(head)
        ? "unreleased"
        : /^## \[\d+\.\d+\.\d+\]/.test(head)
          ? "version"
          : null;
      group = null;
      stays = false;
      if (left && !area) kept.push({ type: "rule", lines: ["---", ""] });
      if (area === "version") moved.push(block);
      else if (area !== "unreleased" || !hasUnreleased) kept.push(block);
      if (area === "unreleased") hasUnreleased = true;
      continue;
    }
    if (area === null) kept.push(block);
    else if (area === "version") {
      if (block.type === "entry") count += 1;
      if (block.type !== "rule") moved.push(block);
    } else if (block.type === "h3") {
      stays = STAYS.includes(head);
      group = { heading: block, kept: false, moved: false };
      if (stays) kept.push(block);
      // Text directly below a heading is part of what was released with it.
      else if (tidy(block.lines.slice(1).join("\n")) !== "") {
        moved.push(block);
        group.moved = true;
      }
    } else if (stays) kept.push(block);
    else if (block.type === "entry") {
      const target = known.has(head) ? "moved" : "kept";
      const list = target === "moved" ? moved : kept;
      if (group && !group[target]) {
        list.push({ type: "h3", lines: [group.heading.lines[0], ""] });
        group[target] = true;
      }
      list.push(block);
      if (target === "moved") count += 1;
    }
  }
  if (count === 0) return { changelog, archive: previous, count };
  const older = previous.replace(INTRO, "").trim();
  return {
    changelog: `${textOf(kept).trimEnd()}\n`,
    archive: `${INTRO}\n## ${title}\n\n${tidy(textOf(moved))}\n${older ? `\n${older}\n` : ""}`,
    count
  };
}

function main(args) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const git = (...rest) =>
    execFileSync("git", rest, { cwd: root, encoding: "utf8", maxBuffer: 1e8 }).trim();
  const at = args.indexOf("--until");
  if (at !== -1 && !args[at + 1]) throw new Error("--until needs a commit.");
  const until = at === -1 ? "HEAD" : args[at + 1];
  const commit =
    at === -1
      ? git("log", "-1", "--format=%H", until, "--", "packages/*/CHANGELOG.md")
      : git("rev-parse", "--verify", `${until}^{commit}`);
  const file = (name) => path.join(root, name);
  const read = (name) =>
    existsSync(file(name)) ? readFileSync(file(name), "utf8").replace(/\r\n/g, "\n") : "";
  const result = archive({
    changelog: read(CHANGELOG),
    released: git("show", `${commit}:${CHANGELOG}`).replace(/\r\n/g, "\n"),
    previous: read(ARCHIVE),
    title: `Released by ${git("log", "-1", "--format=%cs", commit)} (${commit.slice(0, 7)})`
  });
  if (result.count === 0) return console.log("No released entries to archive.");
  writeFileSync(file(ARCHIVE), result.archive);
  writeFileSync(file(CHANGELOG), result.changelog);
  console.log(`Moved ${result.count} released entries to ${ARCHIVE}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
