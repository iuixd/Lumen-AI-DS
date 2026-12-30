/**
 * Prints what the installed Lumen packages say about one component, page
 * pattern, or token, so an agent does not have to read the whole files.
 *
 * Run it from the product's folder:
 *
 *   node node_modules/@lumen/ui/bin/lookup.mjs Button            a component, one of its exports, or its id
 *   node node_modules/@lumen/ui/bin/lookup.mjs DashboardPage     a page pattern
 *   node node_modules/@lumen/ui/bin/lookup.mjs --color-modal-overlay   a token, by CSS variable
 *   node node_modules/@lumen/ui/bin/lookup.mjs bg-primary "#BE003C"    a token, by Tailwind class or value
 *   node node_modules/@lumen/ui/bin/lookup.mjs                   the names of everything
 *   node node_modules/@lumen/ui/bin/lookup.mjs Drawer --full     also describe props that come from a library
 *
 * It needs only Node, reads only the installed files, and sends nothing.
 * It is not an npm "bin" on purpose: `npx` would download a package with that
 * name when Lumen is not installed.
 *
 * In the Lumen repository, `pnpm lookup` uses the same code (scripts/lookup.mjs).
 */
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const MAX_TOKENS_LISTED = 12;

/** Reads a file of another installed package. Null when the package is not installed. */
function readInstalled(specifier) {
  // The path that was typed comes first: with pnpm, this file's real folder
  // does not lead to the product's other packages.
  const from = [path.resolve(process.argv[1] ?? self), self, path.resolve("package.json")];
  for (const file of from) {
    try {
      return JSON.parse(readFileSync(createRequire(file).resolve(specifier), "utf8"));
    } catch (error) {
      if (!["MODULE_NOT_FOUND", "ERR_PACKAGE_PATH_NOT_EXPORTED"].includes(error.code)) throw error;
    }
  }
  return null;
}

function load() {
  const ui = JSON.parse(
    readFileSync(path.join(path.dirname(self), "../component-registry.json"), "utf8")
  );
  return {
    components: ui.components,
    aliases: ui.tokenAliases,
    patterns: readInstalled("@lumen/patterns/pattern-registry.json")?.patterns ?? [],
    tokens: readInstalled("@lumen/tokens/token-map.json")?.tokens ?? [],
    sourcePath: (file) => file.replace(/^packages\//, "node_modules/@lumen/"),
    more: () => []
  };
}

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const exportsOf = (component) =>
  (component.implementations.react?.api ?? []).map((item) => item.export);
const classesOf = (token) => (token.tailwind ?? []).flatMap((entry) => entry.classes ?? []);

function propLine(prop, full) {
  const required = prop.required ? "" : "?";
  const value = prop.default === undefined ? "" : ` = ${prop.default}`;
  const deprecated = prop.deprecated ? " DEPRECATED" : "";
  const note = prop.description && (full || !prop.origin) ? ` - ${prop.description}` : "";
  return `  ${prop.name}${required}: ${prop.type}${value}${deprecated}${note.replace(/\s+/g, " ")}`;
}

function apiLines(api, full) {
  return api.flatMap((item) => {
    const own = item.props.filter((prop) => !prop.origin);
    const library = item.props.filter((prop) => prop.origin);
    const origins = [...new Set(library.map((prop) => prop.origin))].join(", ");
    const element = item.element ? ` (renders ${item.element})` : "";
    return [
      `${item.export}${element}${item.props.length ? "" : ": no props of its own"}`,
      ...own.map((prop) => propLine(prop, full)),
      ...(library.length === 0
        ? []
        : full
          ? [`  From ${origins}:`, ...library.map((prop) => propLine(prop, full))]
          : [`  From ${origins}: ${library.map((prop) => prop.name).join(", ")}`])
    ];
  });
}

const tokenLine = (tokens) => {
  const names = tokens?.dependencies ?? [];
  if (names.length === 0) return [];
  const rest = names.length - MAX_TOKENS_LISTED;
  return [
    `Tokens (${names.length}): ${names.slice(0, MAX_TOKENS_LISTED).join(", ")}${rest > 0 ? `, and ${rest} more (--full)` : ""}`
  ];
};
const allTokens = (tokens) =>
  tokens?.dependencies?.length
    ? [`Tokens (${tokens.dependencies.length}): ${tokens.dependencies.join(", ")}`]
    : [];

/** Generated placeholder text says nothing about the component, so leave it out. */
export const isWritten = (text) =>
  !/^Use according to the human-readable|^Do not use when a documented Lumen component already/.test(
    text
  );

function describeComponent(component, data, full) {
  const react = component.implementations.react;
  const use = (component.guidance?.useWhen ?? []).filter(isWritten);
  const avoid = (component.guidance?.avoidWhen ?? []).filter(isWritten);
  return [
    `${component.name} (${component.kind}, ${component.lifecycle}) - ${component.description}`,
    react.import,
    ...use.map((text) => `Use when: ${text}`),
    ...avoid.map((text) => `Avoid when: ${text}`),
    ...apiLines(react.api ?? [], full),
    ...(full ? allTokens(component.tokens) : tokenLine(component.tokens)),
    `Accessibility evidence: ${component.conformance?.status ?? component.accessibility?.status ?? "unknown"}`,
    `Source: ${data.sourcePath(react.source)}`,
    ...data.more(component)
  ];
}

function describePattern(pattern, data, full) {
  const { components = [], patterns = [] } = pattern.composes ?? {};
  return [
    `${pattern.name} (page pattern) - ${pattern.description}`,
    pattern.import,
    ...(pattern.guidance?.useWhen ?? []).map((text) => `Use when: ${text}`),
    ...(pattern.guidance?.avoidWhen ?? []).map((text) => `Avoid when: ${text}`),
    ...apiLines(pattern.api ?? [], full),
    ...(components.length ? [`Built from: ${[...components, ...patterns].join(", ")}`] : []),
    ...(full ? allTokens(pattern.tokens) : tokenLine(pattern.tokens)),
    `Source: ${data.sourcePath(pattern.source)}`
  ];
}

function describeToken(token) {
  const { light, dark, responsive } = token.values;
  const values = [
    dark && dark !== light ? `${light} light, ${dark} dark` : light,
    ...Object.entries(responsive ?? {}).map(([query, value]) => `${value} at ${query}`)
  ].join("; ");
  const classes = classesOf(token);
  return [
    `${token.cssVariable} (${token.category}): ${values}${classes.length ? `. Classes: ${classes.join(", ")}` : ""}`
  ];
}

/** What matches a name exactly. Returns one text block for each match. */
export function lookup(name, data, { full = false } = {}) {
  const components = data.components.filter(
    (item) =>
      same(item.name, name) || same(item.id, name) || exportsOf(item).some((e) => same(e, name))
  );
  const patterns = data.patterns.filter(
    (item) =>
      same(item.name, name) ||
      same(item.id, name) ||
      (item.api ?? []).some((e) => same(e.export, name))
  );
  const tokens = data.tokens.filter(
    (item) =>
      same(item.cssVariable, name) ||
      classesOf(item).includes(name) ||
      [item.values.light, item.values.dark].some((value) => value && same(value, name))
  );
  const aliases = data.aliases.filter(
    (item) => same(item.cssVariable, name) || classesOf(item).includes(name)
  );
  return [
    ...components.map((item) => describeComponent(item, data, full)),
    ...patterns.map((item) => describePattern(item, data, full)),
    ...(tokens.length ? [tokens.flatMap(describeToken)] : []),
    ...(aliases.length
      ? [aliases.map((item) => `${item.cssVariable} (alias of ${item.resolvesTo.join(", ")})`)]
      : [])
  ].map((lines) => lines.join("\n"));
}

/** Names that contain the text, for a name that matched nothing. */
export function suggest(name, data, limit = 12) {
  const text = plain(name);
  if (text === "") return [];
  const names = [
    ...data.components.flatMap((item) => [item.name, ...exportsOf(item)]),
    ...data.patterns.map((item) => item.name),
    ...data.tokens.map((item) => item.cssVariable)
  ];
  return [...new Set(names)].filter((item) => plain(item).includes(text)).slice(0, limit);
}

export function names(data) {
  const categories = new Map();
  for (const { category } of data.tokens)
    categories.set(category, (categories.get(category) ?? 0) + 1);
  return [
    `Components: ${data.components.map((item) => item.name).join(", ")}`,
    data.patterns.length
      ? `Page patterns: ${data.patterns.map((item) => item.name).join(", ")}`
      : "Page patterns: none found, because @lumen/patterns is not installed.",
    data.tokens.length
      ? `Tokens: ${[...categories].map(([name, count]) => `${name} ${count}`).join(", ")}. Look one up by CSS variable, Tailwind class, or value.`
      : "Tokens: none found, because @lumen/tokens is not installed."
  ].join("\n");
}

export function main(args, data) {
  const full = args.includes("--full");
  // pnpm passes a leading "--" on; every other argument is a name, also --color-*.
  const wanted = args.filter((arg) => arg !== "--full" && arg !== "--");
  if (wanted.length === 0) return console.log(names(data));
  for (const name of wanted) {
    const found = lookup(name, data, { full });
    if (found.length > 0) {
      console.log(found.join("\n\n") + "\n");
      continue;
    }
    const close = suggest(name, data);
    console.error(
      `Nothing is called "${name}".${close.length ? ` Names that contain it: ${close.join(", ")}` : " Run the command without a name to list everything."}`
    );
    process.exitCode = 1;
  }
}

/** Compares real paths, because pnpm installs packages as links. */
export function isEntry(url) {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url));
  } catch {
    // Not started from a file, for example `node -` or `node --eval`.
    return false;
  }
}

export function start(loadData) {
  try {
    main(process.argv.slice(2), loadData());
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (isEntry(import.meta.url)) start(load);
