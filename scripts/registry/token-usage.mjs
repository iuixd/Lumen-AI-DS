// Derives each component family's design-token dependencies from what its
// styles actually generate: the family's files are compiled with Lumen's real
// Tailwind preset, and every CSS variable in the output (plus any written
// directly in source) is collected. shadcn bridge aliases such as `--card`
// are resolved to the Lumen tokens they forward to. Generated data only.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

/** Variables owned by Tailwind or Radix internals, not design tokens. */
const INTERNAL = /^--(tw|radix)-/;
const VAR_REFERENCE = /var\(\s*(--[\w-]+)/g;
/** `var(--name, fallback)`: an optional override hook, not a hard dependency. */
const OPTIONAL_REFERENCE = /var\(\s*(--[\w-]+)\s*,/g;
/** `var(--spacing-${gap})`: the family picks a token from a prefix at runtime. */
const DYNAMIC_REFERENCE = /var\(\s*(--[\w-]*-)\$\{/g;
/** `"--name": value` (inline style objects) or `--name: value` / `[--name:value]` (CSS, arbitrary properties). */
const LOCAL_DEFINITION = /["'`[\s;{](--[\w-]+)["'`]?\s*:/g;

export function createTokenUsage(root) {
  const require = createRequire(resolve(root, "package.json"));
  const ts = require("typescript");
  const printer = ts.createPrinter({ removeComments: true });
  /** Source without comments, so prose that mentions a class or variable is not counted. */
  const code = (file, text) =>
    printer.printFile(
      ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        false,
        file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
      )
    );
  const postcss = require("postcss");
  const tailwind = require("tailwindcss");
  const preset = require(resolve(root, "packages/ui/src/styles/tailwind-preset.cjs"));

  const tokenNames = new Set(
    [
      ...readFileSync(resolve(root, "packages/tokens/dist/css/variables.css"), "utf8").matchAll(
        /^\s*(--[\w-]+)\s*:/gm
      )
    ].map((match) => match[1])
  );
  const bridge = new Map();
  for (const [, alias, value] of readFileSync(
    resolve(root, "packages/ui/src/styles/shadcn-lumen-bridge.css"),
    "utf8"
  ).matchAll(/^\s*(--[\w-]+)\s*:\s*([^;]+);/gm)) {
    bridge.set(
      alias,
      [...value.matchAll(VAR_REFERENCE)].map((match) => match[1])
    );
  }

  /** Lumen tokens a variable reaches, following bridge aliases. */
  const resolveVariable = (name, seen = new Set()) => {
    if (tokenNames.has(name)) return [name];
    if (!bridge.has(name) || seen.has(name)) return null;
    const reached = bridge
      .get(name)
      .flatMap((target) => resolveVariable(target, new Set([...seen, name])) ?? []);
    return reached;
  };

  /**
   * @param {string[]} files repository-relative source files of one family
   * @returns {Promise<{ dependencies: string[], aliases: string[], unresolved: string[] }>}
   *   `dependencies` holds token names, plus `--prefix-*` patterns for tokens
   *   chosen at runtime from a prop.
   */
  async function usageOf(files) {
    const raw = files
      .map((file) => code(file, readFileSync(resolve(root, file), "utf8")))
      .join("\n");
    const warn = console.warn;
    console.warn = () => {}; // Tailwind warns when a family has no utility classes; that is expected.
    let output;
    try {
      output = await postcss([
        tailwind({
          presets: [preset],
          content: [{ raw, extension: "tsx" }],
          corePlugins: { preflight: false }
        })
      ]).process("@tailwind components;\n@tailwind utilities;", { from: undefined });
    } finally {
      console.warn = warn;
    }

    const referenced = new Set();
    for (const text of [output.css, raw])
      for (const [, name] of text.matchAll(VAR_REFERENCE))
        if (!INTERNAL.test(name)) referenced.add(name);
    const local = new Set([...raw.matchAll(LOCAL_DEFINITION)].map((match) => match[1]));
    const optional = new Set([...raw.matchAll(OPTIONAL_REFERENCE)].map((match) => match[1]));

    const dependencies = new Set();
    const aliases = new Set();
    const unresolved = new Set();
    for (const [, prefix] of raw.matchAll(DYNAMIC_REFERENCE)) {
      referenced.delete(prefix);
      if ([...tokenNames].some((name) => name.startsWith(prefix))) dependencies.add(`${prefix}*`);
      else unresolved.add(`${prefix}*`);
    }
    for (const name of referenced) {
      const reached = resolveVariable(name);
      if (reached === null) {
        if (!local.has(name) && !optional.has(name)) unresolved.add(name);
        continue;
      }
      if (!tokenNames.has(name)) aliases.add(name);
      for (const token of reached) dependencies.add(token);
    }
    const sorted = (set) => [...set].sort();
    return {
      dependencies: sorted(dependencies),
      aliases: sorted(aliases),
      unresolved: sorted(unresolved)
    };
  }

  return { usageOf, bridge, tokenNames };
}
