/**
 * Prints what the installed Lumen packages say about one component, page
 * pattern, or token, so an agent does not have to read the whole files.
 *
 * Run it from the product's folder:
 *
 *   node node_modules/@lumen/ui/bin/lookup.mjs Button            a component, one of its exports, or its id
 *   node node_modules/@lumen/ui/bin/lookup.mjs useToast NavSection    a hook, a list of values, or a type
 *   node node_modules/@lumen/ui/bin/lookup.mjs InboxIcon         an icon; a part such as "inbox" lists the icons that have it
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
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const self = fileURLToPath(import.meta.url);
const MAX_TOKENS_LISTED = 12;
const MAX_TYPE_SHOWN = 160;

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

/** The icons of this package, from the file that exports them. */
export function icons() {
  const dir = path.join(path.dirname(self), "../src/icons/generated");
  const index = path.join(dir, "index.ts");
  if (!existsSync(index)) return [];
  return [...readFileSync(index, "utf8").matchAll(/export \{ (\w+) \}/g)].map(([, name]) => ({
    name,
    file: path.join(dir, `${name}.tsx`)
  }));
}

function load() {
  const ui = JSON.parse(
    readFileSync(path.join(path.dirname(self), "../component-registry.json"), "utf8")
  );
  return {
    components: ui.components,
    icons: icons(),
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

const bareName = (type) => type.name.replace(/<.*/, "");
const shorten = (text, full) =>
  full || text.length <= MAX_TYPE_SHOWN ? text : `${text.slice(0, MAX_TYPE_SHOWN)}...`;

/** One line for a type: `NavSection: { items: NavItem[]; label?: string }`. */
function typeLine(type) {
  const body = type.members
    ? `{ ${type.members.map((item) => `${item.name}${item.required ? "" : "?"}: ${item.type}`).join("; ")} }`
    : type.type;
  return `  ${type.name}: ${body}`;
}
const typeLines = (types = []) => (types.length ? ["Types:", ...types.map(typeLine)] : []);
const helperLines = (helpers = [], full) =>
  helpers.length
    ? ["Also exports:", ...helpers.map((item) => `  ${item.name}: ${shorten(item.type, full)}`)]
    : [];

/** The types that a text names, and the types those name. */
function typesIn(text, types, found = new Set()) {
  for (const type of types) {
    if (found.has(type) || !new RegExp(`\\b${bareName(type)}\\b`).test(text)) continue;
    found.add(type);
    typesIn(typeLine(type), types, found);
  }
  return [...found];
}

function describeHelper(helper, component, data) {
  const used = typesIn(helper.type, component.implementations.react.types ?? []);
  return [
    `${helper.name} (exported with ${component.name})${helper.description ? ` - ${helper.description}` : ""}`,
    `import { ${helper.name} } from "@lumen/ui";`,
    `  ${helper.name}: ${helper.type}`,
    ...typeLines(used),
    `Source: ${data.sourcePath(component.implementations.react.source)}`
  ];
}

function describeType(type, owner, from, types) {
  const text = type.members?.map((item) => item.type).join(" ") ?? type.type;
  const used = typesIn(text, types).filter((item) => item !== type);
  return [
    `${type.name} (type, used by ${owner})${type.description ? ` - ${type.description}` : ""}`,
    ...(type.public ? [`import type { ${bareName(type)} } from "${type.origin ?? from}";`] : []),
    ...(type.members ? type.members.map((item) => propLine(item, true)) : [`  ${type.type}`]),
    ...typeLines(used)
  ];
}

function describeIcon(icon) {
  const source = existsSync(icon.file) ? readFileSync(icon.file, "utf8") : "";
  const deprecated = /@deprecated (.+)/.exec(source)?.[1];
  return [
    `${icon.name} (icon)${deprecated ? ` DEPRECATED - ${deprecated}` : ""}`,
    `import { ${icon.name} } from "@lumen/ui";`,
    "  Takes SVG props. It is hidden from screen readers, so give the control around it a name."
  ];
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
    ...typeLines(react.types),
    ...helperLines(react.helpers, full),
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
    ...typeLines(pattern.types),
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
  const helpers = data.components.flatMap((component) =>
    (component.implementations.react.helpers ?? [])
      .filter((helper) => same(helper.name, name))
      .map((helper) => describeHelper(helper, component, data))
  );
  const icon = data.icons.find((item) => same(item.name, name));
  return [
    ...components.map((item) => describeComponent(item, data, full)),
    ...helpers.slice(0, 1),
    ...findType(name, data),
    ...(icon ? [describeIcon(icon)] : []),
    ...patterns.map((item) => describePattern(item, data, full)),
    ...(tokens.length ? [tokens.flatMap(describeToken)] : []),
    ...(aliases.length
      ? [aliases.map((item) => `${item.cssVariable} (alias of ${item.resolvesTo.join(", ")})`)]
      : [])
  ].map((lines) => lines.join("\n"));
}

/** A type, once, with everything that uses it. */
function findType(name, data) {
  const uses = [
    ...data.components.map((item) => [item.name, item.implementations.react.types, "@lumen/ui"]),
    ...data.patterns.map((item) => [item.name, item.types, "@lumen/patterns"])
  ].flatMap(([owner, types = [], from]) =>
    types.filter((type) => same(bareName(type), name)).map((type) => ({ type, owner, from, types }))
  );
  if (uses.length === 0) return [];
  return [
    describeType(uses[0].type, uses.map((use) => use.owner).join(", "), uses[0].from, uses[0].types)
  ];
}

/** Names that contain the text, for a name that matched nothing. */
export function suggest(name, data, limit = 12) {
  const text = plain(name);
  if (text === "") return [];
  const names = [
    ...data.components.flatMap((item) => [
      item.name,
      ...exportsOf(item),
      ...(item.implementations.react.helpers ?? []).map((helper) => helper.name),
      ...(item.implementations.react.types ?? []).map(bareName)
    ]),
    ...data.patterns.map((item) => item.name),
    ...data.tokens.map((item) => item.cssVariable)
  ];
  const matches = (list, count) =>
    [...new Set(list)].filter((item) => plain(item).includes(text)).slice(0, count);
  // Icons have places of their own, because one word can match many tokens and many icons.
  return [
    ...matches(names, limit),
    ...matches(
      // The plain icon before its variants: SearchIcon, then SearchAlertIcon.
      data.icons.map((item) => item.name).sort((a, b) => a.length - b.length),
      limit
    )
  ];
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
      : "Tokens: none found, because @lumen/tokens is not installed.",
    `Icons: ${data.icons.length}. Look for one by a part of its name, for example "inbox".`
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
