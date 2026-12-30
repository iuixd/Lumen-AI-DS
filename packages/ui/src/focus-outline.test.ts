import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const packages = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sources = ["ui/src", "patterns/src"].flatMap((folder) =>
  readdirSync(path.join(packages, folder), { recursive: true, encoding: "utf8" })
    // Generated icons have no classes, and there are thousands of them.
    .filter((file) => /^(?!.*[\\/]generated[\\/]).*(?<!\.test)\.tsx$/.test(file))
    .map((file) => path.join(packages, folder, file))
);

/** `outline-none` as a class of its own, without a variant such as `focus:`. */
const alwaysOn = /["'`\s]outline-none(?=["'`\s])/;
const isComment = (line: string) => /^\s*(\/\/|\/?\*)/.test(line);

describe("outline-none", () => {
  // It is a transparent outline, which high contrast mode draws. Without a
  // focus variant, an element looks focused there all the time.
  it("is used only together with a focus or selected variant", () => {
    expect(sources.length).toBeGreaterThan(100);
    const found = sources.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .flatMap((line, index) =>
          alwaysOn.test(line) && !isComment(line)
            ? [`${path.relative(packages, file)}:${index + 1}`]
            : []
        )
    );
    expect(found).toEqual([]);
  });
});
