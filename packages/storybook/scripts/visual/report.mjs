/** Compares two sets of pictures and writes the report. */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CHANNEL_TOLERANCE, isChanged } from "./rules.mjs";

/** Runs in the browser: counts differing pixels and marks them on a pale copy. */
async function diffInPage({ before, after, tolerance }) {
  const load = async (data) =>
    createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
  const [a, b] = [await load(before), await load(after)];
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const read = (image) => {
    const context = new OffscreenCanvas(width, height).getContext("2d");
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, width, height);
  };
  const [x, y] = [read(a), read(b)];
  let pixels = 0;
  for (let i = 0; i < x.data.length; i += 4) {
    const differs = [0, 1, 2, 3].some((c) => Math.abs(x.data[i + c] - y.data[i + c]) > tolerance);
    if (differs) pixels++;
    for (let c = 0; c < 3; c++)
      y.data[i + c] = differs ? [255, 0, 80][c] : 255 - (255 - y.data[i + c]) * 0.25;
    y.data[i + 3] = 255;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").putImageData(y, 0, 0);
  return {
    pixels,
    sameSize: a.width === b.width && a.height === b.height,
    diff: canvas.toDataURL("image/png").split(",")[1]
  };
}

export async function compare({ browser, before, after, beforeDir, afterDir, out }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const changed = [];
  mkdirSync(path.join(out, "images"), { recursive: true });
  for (const [key, info] of [...after].sort(([a], [b]) => a.localeCompare(b))) {
    if (!before.has(key)) continue;
    const files = [beforeDir, afterDir].map((dir) => path.join(dir, `${key}.png`));
    const [a, b] = files.map((file) => readFileSync(file));
    if (a.equals(b)) continue;
    const result = await page.evaluate(diffInPage, {
      before: a.toString("base64"),
      after: b.toString("base64"),
      tolerance: CHANNEL_TOLERANCE
    });
    if (!isChanged(result)) continue;
    copyFileSync(files[0], path.join(out, "images", `${key}.before.png`));
    copyFileSync(files[1], path.join(out, "images", `${key}.after.png`));
    writeFileSync(path.join(out, "images", `${key}.diff.png`), Buffer.from(result.diff, "base64"));
    changed.push({ key, ...info, pixels: result.pixels, sameSize: result.sameSize });
  }
  await context.close();
  const missing = (from, other) =>
    [...from].filter(([key]) => !other.has(key)).map(([key, info]) => ({ key, ...info }));
  return { changed, added: missing(after, before), removed: missing(before, after) };
}

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const label = (item) => `${item.title} (${item.size}${item.theme ? `, ${item.theme}` : ""})`;

export function writeReport({ out, result, decision }) {
  const { changed, added, removed, failed } = result;
  const list = (heading, items) =>
    items.length
      ? `<h2>${heading} (${items.length})</h2><ul>${items
          .map((i) => `<li>${escape(label(i))}${i.error ? `: ${escape(i.error)}` : ""}</li>`)
          .join("")}</ul>`
      : "";
  const picture = (item, kind, caption) =>
    `<figure><figcaption>${caption}</figcaption><a href="images/${item.key}.${kind}.png"><img loading="lazy" src="images/${item.key}.${kind}.png" alt="${escape(`${caption}: ${label(item)}`)}"></a></figure>`;
  writeFileSync(
    path.join(out, "index.html"),
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Lumen visual changes</title>
<style>
body { font: 16px/1.5 system-ui, sans-serif; margin: 24px; color: #1e2021; background: #f6f8f8; }
section { margin: 0 0 24px; padding: 16px; background: #fff; border: 1px solid #dfdfdf; }
section > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
h2 { font-size: 18px; } figure { margin: 0; } figcaption { font-weight: 600; }
img { max-width: 100%; border: 1px solid #dfdfdf; }
</style>
<h1>Lumen visual changes</h1>
<p>${escape(decision.reason)} ${changed.length} changed, ${added.length} new, ${removed.length} removed pictures.</p>
${list("Did not render", failed)}${list("Removed", removed)}
${changed
  .map(
    (item) =>
      `<section><h2>${escape(label(item))}</h2><p>${item.pixels.toLocaleString("en-US")} pixels differ${item.sameSize ? "" : ", and the size changed"}.</p><div>${picture(item, "before", "Before")}${picture(item, "after", "After")}${picture(item, "diff", "Differences")}</div></section>`
  )
  .join("\n")}
${list("New", added)}
</html>
`
  );
}

/** Plain text for the error on the pull request page. */
export function problemText({ result, decision }) {
  const items = [
    ...result.failed.map((item) => `Did not render: ${label(item)}`),
    ...result.changed.map((item) => `Changed: ${label(item)}, ${item.pixels} pixels`),
    ...result.removed.map((item) => `Removed: ${label(item)}`)
  ];
  const more = items.length > 40 ? [`and ${items.length - 40} more`] : [];
  return [decision.reason, ...items.slice(0, 40), ...more].join("\n");
}

/** Markdown for the terminal and for GitHub's job summary. */
export function summary({ result, decision }) {
  const group = (heading, items) =>
    items.length
      ? [
          "",
          `**${heading}: ${items.length}**`,
          "",
          ...items.slice(0, 40).map((item) => `- ${label(item)}`),
          ...(items.length > 40 ? [`- and ${items.length - 40} more`] : [])
        ]
      : [];
  return [
    `## Visual regression: ${decision.reason}`,
    ...group("Did not render", result.failed),
    ...group("Changed", result.changed),
    ...group("Removed", result.removed),
    ...group("New", result.added)
  ].join("\n");
}
