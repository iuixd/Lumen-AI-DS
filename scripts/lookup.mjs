/**
 * `pnpm lookup <name>`: packages/ui/bin/lookup.mjs, which products use, for
 * this repository. It reads the files that `pnpm registry:build` and the tokens
 * build generate, and adds where the component's specification is.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { icons, isEntry, plain, start } from "../packages/ui/bin/lookup.mjs";

export { isWritten, lookup, names, suggest } from "../packages/ui/bin/lookup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function load(dir = root) {
  const read = (file) => {
    const full = path.join(dir, file);
    if (!existsSync(full))
      throw new Error(`${file} is missing. Run \`pnpm build\` and \`pnpm registry:build\` first.`);
    return readFileSync(full, "utf8");
  };
  const ui = JSON.parse(read("packages/ui/component-registry.json"));
  const specifications = read("docs/component-specifications.md");
  return {
    components: ui.components,
    icons: icons(),
    aliases: ui.tokenAliases,
    patterns: JSON.parse(read("packages/patterns/pattern-registry.json")).patterns,
    tokens: JSON.parse(read("packages/tokens/dist/token-map.json")).tokens,
    sourcePath: (file) => file,
    more: ({ name }) => {
      const chapter = specificationLines(specifications, name);
      return chapter
        ? [`Specification: docs/component-specifications.md, lines ${chapter.from}-${chapter.to}`]
        : [];
    }
  };
}

/** The lines of a component's own chapter in docs/component-specifications.md. */
export function specificationLines(text, name) {
  const lines = text.split(/\r?\n/);
  let fence = false;
  const chapters = [];
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const heading = !fence && /^# (?:\d+\. )?(.+)$/.exec(line);
    if (heading) chapters.push({ name: heading[1], from: index + 1 });
  });
  const at = chapters.findIndex((chapter) => plain(chapter.name) === plain(name));
  if (at === -1) return null;
  return { from: chapters[at].from, to: (chapters[at + 1]?.from ?? lines.length + 1) - 1 };
}

if (isEntry(import.meta.url)) start(load);
