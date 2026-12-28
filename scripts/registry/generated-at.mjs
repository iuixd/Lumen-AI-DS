import { existsSync, readFileSync } from "node:fs";

/**
 * Date for the `generatedAt` field of generated files: today when the content
 * of one of them changes, otherwise the date they already have. Always writing
 * today would make the committed files stale the next day.
 *
 * `outputs` holds [path, new content] pairs. Dates are in UTC, so every
 * computer agrees.
 */
export function generatedAt(outputs, now = new Date()) {
  const undated = (content) => JSON.stringify({ ...content, generatedAt: null });
  const dates = outputs.map(([path, content]) => {
    if (!existsSync(path)) return null;
    const committed = JSON.parse(readFileSync(path, "utf8"));
    return undated(committed) === undated(content) ? committed.generatedAt : null;
  });
  return dates.every(Boolean) ? dates.sort().at(-1) : now.toISOString().slice(0, 10);
}
