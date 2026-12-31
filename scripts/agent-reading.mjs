/**
 * What the "agent-reading" KPI is now, and what could be skipped. Storybook runs
 * this when it is built (packages/storybook/.storybook/agent-reading.ts).
 *
 *   node scripts/agent-reading.mjs    print it as JSON; saves nothing
 *
 * It reads the current commit with the collector of `pnpm kpi`, so the number is
 * comparable with the weekly records. It never writes a record. The
 * recommendations are in kpi/reading-savings.json. One that no longer applies
 * is left out: its document is not in the reading list, its sections are gone,
 * or there is nothing to archive.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { icons, isEntry } from "../packages/ui/bin/lookup.mjs";
import { archive } from "./archive-changelog.mjs";
import { collectors, repositorySource } from "./kpi.mjs";
import { lookup } from "./lookup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KPI = "agent-reading";
const tokens = (characters) => Math.round(characters / 4);

/** The length of a section with everything below its heading, or null when it is gone. */
export function sectionLength(text, title) {
  let fence = false;
  let position = 0;
  let found = null;
  for (const line of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const heading = !fence && /^(#{1,6}) (.+?)\s*$/.exec(line);
    if (heading) {
      if (found && heading[1].length <= found.level) return position - found.start;
      if (!found && heading[2] === title) found = { level: heading[1].length, start: position };
    }
    position += line.length + 1;
  }
  return found && text.length - found.start;
}

/** The savings that still apply, largest first. `released` is null when it is not known. */
export function currentSavings({ savings, parts, read, released }) {
  const listed = new Map(parts.map(({ file, value }) => [file, value]));
  return savings
    .flatMap(({ from, sections = [], ...saving }) => {
      if (!listed.has(saving.file)) return [];
      const text = read(saving.file);
      const present = sections.filter((title) => sectionLength(text, title) !== null);
      const characters =
        from === "sections"
          ? present.reduce((sum, title) => sum + sectionLength(text, title), 0)
          : released === null
            ? 0
            : text.length - archive({ changelog: text, released, title: "" }).changelog.length;
      const value = Math.min(tokens(characters), listed.get(saving.file));
      return value > 0 ? [{ ...saving, value, ...(present.length && { sections: present }) }] : [];
    })
    .sort((a, b) => b.value - a.value);
}

/** Null when a name is gone, because then the two numbers would not cover the same names. */
export function productComparison({ screen, names }, data) {
  const entries = names.map((name) =>
    [...data.components, ...data.patterns].find((item) => item.name === name)
  );
  if (entries.some((entry) => !entry)) return null;
  const size = (texts) => tokens(texts.reduce((sum, text) => sum + text.length, 0));
  return {
    screen,
    names,
    files: size(entries.map((entry) => JSON.stringify(entry, null, 2))),
    lookup: size(names.flatMap((name) => lookup(name, data)))
  };
}

/** The changelog at the last release, or null when the clone does not have that commit. */
function releasedChangelog(commit) {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 1e8,
      stdio: ["ignore", "pipe", "ignore"]
    });
  // In a shallow clone every file looks as if the oldest commit changed it.
  if (git("rev-parse", "--is-shallow-repository").trim() !== "false") return null;
  const release = git("log", "-1", "--format=%H", commit, "--", "packages/*/CHANGELOG.md").trim();
  return release && git("show", `${release}:docs/changelog.md`).replace(/\r\n/g, "\n");
}

export function measure(now = new Date()) {
  const { kpis } = JSON.parse(readFileSync(path.join(root, "kpi/definitions.json"), "utf8"));
  const { savings, productExamples } = JSON.parse(
    readFileSync(path.join(root, "kpi/reading-savings.json"), "utf8")
  );
  const source = repositorySource("HEAD");
  const json = (file) => JSON.parse(source.read(file));
  const result = {
    definitionVersion: kpis.find(({ id }) => id === KPI).version,
    ...collectors[KPI](source)
  };
  const ui = json("packages/ui/component-registry.json");
  // As in a product: without the lines that point to this repository's specifications.
  const data = {
    components: ui.components,
    aliases: ui.tokenAliases,
    patterns: json("packages/patterns/pattern-registry.json").patterns,
    tokens: json("packages/tokens/dist/token-map.json").tokens,
    icons: icons(),
    sourcePath: (file) => file,
    more: () => []
  };
  return {
    measuredAt: now.toISOString(),
    commit: source.commit,
    result,
    savings: currentSavings({
      savings,
      parts: result.parts,
      read: source.read,
      released: releasedChangelog(source.commit)
    }),
    products: productExamples.flatMap((example) => productComparison(example, data) ?? [])
  };
}

if (isEntry(import.meta.url)) {
  try {
    console.log(JSON.stringify(measure()));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
