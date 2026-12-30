/**
 * Prints what the generated registries say about one component, pattern, or
 * token, so an agent does not have to read the whole files.
 *
 *   pnpm lookup Button            a component, one of its exports, or its id
 *   pnpm lookup DashboardPage     a page pattern
 *   pnpm lookup --color-modal-overlay   a token, by CSS variable
 *   pnpm lookup bg-primary "#BE003C"    a token, by Tailwind class or value
 *   pnpm lookup                   the names of everything
 *   pnpm lookup Drawer --full     also describe props that come from a library
 *
 * It stores nothing: every answer comes from the files that
 * `pnpm registry:build` and the tokens build generate.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAX_TOKENS_LISTED = 12;

export function load(dir = root) {
  const read = (file) => {
    const full = path.join(dir, file);
    if (!existsSync(full))
      throw new Error(`${file} is missing. Run \`pnpm build\` and \`pnpm registry:build\` first.`);
    return readFileSync(full, "utf8");
  };
  const ui = JSON.parse(read("packages/ui/component-registry.json"));
  return {
    components: ui.components,
    aliases: ui.tokenAliases,
    patterns: JSON.parse(read("packages/patterns/pattern-registry.json")).patterns,
    tokens: JSON.parse(read("packages/tokens/dist/token-map.json")).tokens,
    specifications: read("docs/component-specifications.md")
  };
}

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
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

function describeComponent(component, data, full) {
  const react = component.implementations.react;
  const use = (component.guidance?.useWhen ?? []).filter(isWritten);
  const avoid = (component.guidance?.avoidWhen ?? []).filter(isWritten);
  const chapter = specificationLines(data.specifications, component.name);
  return [
    `${component.name} (${component.kind}, ${component.lifecycle}) - ${component.description}`,
    react.import,
    ...use.map((text) => `Use when: ${text}`),
    ...avoid.map((text) => `Avoid when: ${text}`),
    ...apiLines(react.api ?? [], full),
    ...(full ? allTokens(component.tokens) : tokenLine(component.tokens)),
    `Accessibility evidence: ${component.conformance?.status ?? component.accessibility?.status ?? "unknown"}`,
    `Source: ${react.source}`,
    ...(chapter
      ? [`Specification: docs/component-specifications.md, lines ${chapter.from}-${chapter.to}`]
      : [])
  ];
}

function describePattern(pattern, full) {
  const { components = [], patterns = [] } = pattern.composes ?? {};
  return [
    `${pattern.name} (page pattern) - ${pattern.description}`,
    pattern.import,
    ...(pattern.guidance?.useWhen ?? []).map((text) => `Use when: ${text}`),
    ...(pattern.guidance?.avoidWhen ?? []).map((text) => `Avoid when: ${text}`),
    ...apiLines(pattern.api ?? [], full),
    ...(components.length ? [`Built from: ${[...components, ...patterns].join(", ")}`] : []),
    ...(full ? allTokens(pattern.tokens) : tokenLine(pattern.tokens)),
    `Source: ${pattern.source}`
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
    ...patterns.map((item) => describePattern(item, full)),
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
    `Page patterns: ${data.patterns.map((item) => item.name).join(", ")}`,
    `Tokens: ${[...categories].map(([name, count]) => `${name} ${count}`).join(", ")}. Look one up by CSS variable, Tailwind class, or value.`
  ].join("\n");
}

function main(args) {
  const full = args.includes("--full");
  // pnpm passes a leading "--" on; every other argument is a name, also --color-*.
  const wanted = args.filter((arg) => arg !== "--full" && arg !== "--");
  const data = load();
  if (wanted.length === 0) return console.log(names(data));
  for (const name of wanted) {
    const found = lookup(name, data, { full });
    if (found.length > 0) {
      console.log(found.join("\n\n") + "\n");
      continue;
    }
    const close = suggest(name, data);
    console.error(
      `Nothing is called "${name}".${close.length ? ` Names that contain it: ${close.join(", ")}` : " Run `pnpm lookup` for every name."}`
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
