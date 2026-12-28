#!/usr/bin/env node
/**
 * Puts the current @lumen/tokens and @lumen/ui versions in the README's install
 * steps. `pnpm version-packages` runs it, so the Version Packages pull request
 * includes the README. The date changes only when a version does.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = String.raw`\d+\.\d+\.\d+(?:-[\w.]+?)?`;

/** Fails when the text it updates is missing, so a README edit cannot switch it off. */
function replaceOnce(text, pattern, replacement) {
  const found = text.match(new RegExp(pattern, "g"))?.length ?? 0;
  if (found !== 1) throw new Error(`README.md: expected one match for ${pattern}, found ${found}.`);
  return text.replace(new RegExp(pattern), replacement);
}

export function updateReadme(readme, versions, date) {
  let text = readme;
  for (const [name, version] of Object.entries(versions)) {
    text = replaceOnce(
      text,
      `/${name}-v${VERSION}/lumen-${name}-${VERSION}\\.tgz`,
      `/${name}-v${version}/lumen-${name}-${version}.tgz`
    );
  }
  const sentence = (tokens, ui) =>
    `The links install \`@lumen/tokens\` ${tokens} and \`@lumen/ui\` ${ui}, the latest versions\\s+on `;
  const current = `The links install \`@lumen/tokens\` ${versions.tokens} and \`@lumen/ui\` ${versions.ui}, the latest versions\non `;
  const same = text === readme && readme.replaceAll("\r\n", "\n").includes(current);
  if (same) return readme;
  const newline = readme.includes("\r\n") ? "\r\n" : "\n";
  return replaceOnce(
    text,
    `${sentence(VERSION, VERSION)}\\d{4}-\\d{2}-\\d{2}`,
    `${current}${date}`.replaceAll("\n", newline)
  );
}

export function packageVersions() {
  const read = (name) =>
    JSON.parse(readFileSync(path.join(root, "packages", name, "package.json"), "utf8")).version;
  return { tokens: read("tokens"), ui: read("ui") };
}

export const readmePath = path.join(root, "README.md");

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const readme = readFileSync(readmePath, "utf8");
  const updated = updateReadme(readme, packageVersions(), new Date().toISOString().slice(0, 10));
  if (updated !== readme) writeFileSync(readmePath, updated);
  console.log(updated === readme ? "README versions are current." : "Updated the README versions.");
}
