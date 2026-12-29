import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { INTRO_LINES } from "../.storybook/intro-lines.ts";

/** Every story file with a generated page, by the last part of its title. */
function generatedPages() {
  return ["../../ui/src/", "../../patterns/src/"].flatMap((folder) => {
    const root = new URL(folder, import.meta.url);
    return readdirSync(root, { recursive: true })
      .filter((file) => file.endsWith(".stories.tsx"))
      .map((file) => readFileSync(new URL(file.replaceAll("\\", "/"), root), "utf8"))
      .filter((source) => /tags: \[[^\]]*"autodocs"/.test(source))
      .map((source) => /^ {2}title: "(?:.*\/)?([^/"]+)"/m.exec(source)?.[1]);
  });
}

describe("component pages", () => {
  it("each have one line that says what the component is for", () => {
    const pages = generatedPages();
    assert.ok(pages.length > 70, `found only ${pages.length} pages`);
    assert.deepEqual(
      pages.filter((name) => !INTRO_LINES[name]),
      [],
      "add a line to .storybook/intro-lines.ts"
    );
  });

  it("have short lines, and no line without a page", () => {
    const pages = new Set(generatedPages());
    for (const [name, line] of Object.entries(INTRO_LINES)) {
      assert.ok(pages.has(name), `${name} has no page`);
      assert.ok(line.length <= 80 && line.endsWith("."), `${name}: ${line}`);
    }
  });
});
