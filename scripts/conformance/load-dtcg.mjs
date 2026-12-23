// Loads the DTCG export with @terrazzo/parser, an independent DTCG 2025.10
// parser and validator, for the synchronous `dtcg` conformance check.
//
// Terrazzo validates the resolver document and every token file (structure,
// types, value formats, names, aliases, circular references) and lints them.
// This loader then applies the resolver to every combination of modifier
// contexts and returns plain data: no Terrazzo objects reach the check.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Logger, defineConfig, parse } from "@terrazzo/parser";

export const RESOLVER_PATH = "packages/tokens/dist/dtcg/lumen.resolver.json";

const plain = (text) => String(text).replace(/\x1b\[[0-9;]*m/g, "");

/** Every combination of modifier contexts, such as { theme: "dark", viewport: "mobile" }. */
function permutationsOf(modifiers) {
  return Object.entries(modifiers).reduce(
    (inputs, [name, modifier]) =>
      inputs.flatMap((input) =>
        Object.keys(modifier.contexts).map((context) => ({ ...input, [name]: context }))
      ),
    [{}]
  );
}

export async function loadDtcg(root) {
  const resolverFile = resolve(root, RESOLVER_PATH);
  if (!existsSync(resolverFile))
    return { error: `${RESOLVER_PATH} is missing; run the tokens build`, warnings: [] };
  const source = readFileSync(resolverFile, "utf8");
  const filename = pathToFileURL(resolverFile);
  const warnings = [];
  const logger = new Logger({ level: "warn" });
  logger.warn = (...entries) => {
    for (const entry of entries) {
      const message = plain(entry?.message ?? entry);
      // Skip Terrazzo's "N warnings" summary line.
      if (!/^\d+ warnings?$/.test(message.trim())) warnings.push(message);
    }
  };
  try {
    const { resolver } = await parse([{ filename, src: source }], {
      config: defineConfig({}, { cwd: new URL("./", filename) }),
      logger
    });
    const permutations = permutationsOf(JSON.parse(source).modifiers ?? {}).map((input) => ({
      input,
      tokens: Object.fromEntries(
        Object.entries(resolver.apply(input)).map(([path, token]) => [
          path,
          {
            type: token.$type,
            value: token.$value,
            extensions: token.$extensions?.["com.lumen"] ?? {}
          }
        ])
      )
    }));
    return { warnings, permutations };
  } catch (error) {
    return { error: plain(error.message), warnings };
  }
}
