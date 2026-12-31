/**
 * Reads Lumen's KPIs from the files and history that already hold them.
 *
 *   pnpm kpi                  print today's values; saves nothing
 *   pnpm kpi --record         save them as this week's record in kpi/records/
 *   pnpm kpi --ref <commit>   read another commit than origin/main
 *
 * Values come from a commit, not from the files on this computer, so a record
 * says exactly what it describes. A record is never changed or replaced.
 * A value that cannot be read is "missing", never zero. --record stops when a
 * value is missing; --allow-missing saves it as missing.
 *
 * What each KPI means is in kpi/definitions.json. See kpi/README.md.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isWritten, specificationLines } from "./lookup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RECORDS = path.join(root, "kpi/records");
const DAY = 86_400_000;
export const schemaVersion = "1.1.0";

const isoDay = (date) => date.toISOString().slice(0, 10);

/** The Monday (UTC) of the week a date is in. */
function monday(date) {
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return new Date(day - ((date.getUTCDay() + 6) % 7) * DAY);
}

/** ISO 8601 week, such as 2026-W53. The week belongs to the year of its Thursday. */
export function isoWeek(date) {
  const thursday = new Date(monday(date).getTime() + 3 * DAY);
  const year = thursday.getUTCFullYear();
  const number = Math.floor((thursday - Date.UTC(year, 0, 1)) / DAY / 7) + 1;
  return `${year}-W${String(number).padStart(2, "0")}`;
}

/** The last complete week, Monday to Sunday (UTC). */
export function lastFullWeek(date) {
  const start = monday(date).getTime();
  return { from: isoDay(new Date(start - 7 * DAY)), to: isoDay(new Date(start - DAY)) };
}

const parse = (source, file) => JSON.parse(source.read(file));

function registryComponents(source) {
  const { components } = parse(source, "packages/ui/component-registry.json");
  if (!components?.length) throw new Error("the component registry lists no components");
  return components;
}

/** Counts components. Fails when no component has the field, so a renamed field is not a zero. */
function componentsWhere(field, test) {
  return (source) => {
    const components = registryComponents(source);
    if (components.every((item) => item[field] === undefined))
      throw new Error(`no component in the registry has "${field}"`);
    return {
      value: components.filter((item) => item[field] !== undefined && test(item[field])).length,
      of: components.length
    };
  };
}

/** The files that docs/project-governance.md lists for component work. */
function componentReadingList(source) {
  const governance = source.read("docs/project-governance.md");
  const list = /^## Component work\n[\s\S]*?```text\n([\s\S]*?)```/m.exec(governance)?.[1];
  if (!list) throw new Error("docs/project-governance.md has no reading list for component work");
  return list.trim().split("\n");
}

const SPECIFICATIONS = "docs/component-specifications.md";

/** Sections 1 to 4 and one chapter of median length, as the reading rules say. */
function specificationCharacters(source) {
  const text = source.read(SPECIFICATIONS);
  const general = text.search(/^# 5\. /m);
  const lines = text.split("\n");
  const chapters = registryComponents(source)
    .map(({ name }) => specificationLines(text, name))
    .filter(Boolean)
    .map(({ from, to }) => lines.slice(from - 1, to).join("\n").length)
    .sort((a, b) => a - b);
  if (general === -1 || chapters.length === 0)
    throw new Error(`${SPECIFICATIONS} no longer has the expected chapters`);
  return general + chapters[Math.floor(chapters.length / 2)];
}

/** How to read each KPI. The ids are the ones in kpi/definitions.json. */
export const collectors = {
  "automated-accessibility-violations": (source) => {
    const { violations, stories } = parse(source, "packages/storybook/a11y-baseline.json");
    if (!violations || !stories?.length) throw new Error("the accessibility scan lists no stories");
    return { value: Object.keys(violations).length, scope: `${stories.length} stories` };
  },
  "manual-accessibility": componentsWhere("conformance", ({ status }) => status === "verified"),
  "stable-components": componentsWhere("lifecycle", (lifecycle) => lifecycle === "stable"),
  "components-with-tests": componentsWhere("tests", ({ status }) => status === "verified"),
  "written-guidance": componentsWhere("guidance", ({ useWhen = [] }) => useWhen.some(isWritten)),
  "figma-mapping": componentsWhere("figma", ({ nodes = [] }) => nodes.length > 0),
  "hardcoded-values": (source) => {
    const { files } = parse(source, "scripts/lint-baseline.json");
    if (!files) throw new Error("scripts/lint-baseline.json has no list of files");
    const counts = Object.values(files).flatMap((groups) =>
      Object.values(groups).flatMap((values) => Object.values(values))
    );
    return {
      value: counts.reduce((sum, count) => sum + count, 0),
      scope: `${Object.keys(files).length} files`
    };
  },
  "ci-pass-rate": (source, now) => {
    const period = lastFullWeek(now);
    const conclusions = source.ciConclusions(period);
    const passed = conclusions.filter((item) => item === "success").length;
    const failed = conclusions.filter((item) => ["failure", "timed_out"].includes(item)).length;
    if (passed + failed === 0)
      throw new Error(`no CI run finished from ${period.from} to ${period.to}`);
    return { value: passed, of: passed + failed, period };
  },
  "agent-reading": (source) => {
    const files = componentReadingList(source).map((file) => ({
      file,
      characters:
        file === SPECIFICATIONS ? specificationCharacters(source) : source.read(file).length
    }));
    const tokens = (characters) => Math.round(characters / 4);
    return {
      status: "estimated",
      value: tokens(files.reduce((sum, { characters }) => sum + characters, 0)),
      parts: files
        .map(({ file, characters }) => ({ file, value: tokens(characters) }))
        .sort((a, b) => b.value - a.value)
    };
  }
};

export function collect({ definitions, source, now }) {
  const values = {};
  for (const { id, version } of definitions.kpis) {
    let result;
    try {
      if (!collectors[id]) throw new Error("nothing collects this KPI");
      result = { status: "automatic", ...collectors[id](source, now) };
    } catch (error) {
      result = { status: "missing", value: null, reason: error.message.trim().split("\n")[0] };
    }
    values[id] = { definitionVersion: version, ...result };
  }
  return {
    schemaVersion,
    week: isoWeek(now),
    collectedAt: now.toISOString(),
    commit: source.commit,
    packages: Object.fromEntries(
      ["tokens", "ui", "patterns"].map((name) => {
        const manifest = parse(source, `packages/${name}/package.json`);
        return [manifest.name, manifest.version];
      })
    ),
    values
  };
}

/** Saves a record. "wx" fails when the file exists, so a record is never replaced. */
export function save(record, dir = RECORDS) {
  const file = path.join(dir, `${record.week}.json`);
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`${record.week} already has a record. Records are never changed.`);
  }
  return file;
}

export function readRecords(dir = RECORDS) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(path.join(dir, name), "utf8")));
}

const number = (value) => value.toLocaleString("en-US");

export function describeValue(result) {
  if (!result || result.status === "missing") return "no data yet";
  const share =
    result.of === undefined
      ? ""
      : ` of ${number(result.of)} (${Math.round((result.value / result.of) * 100)}%)`;
  const scope = result.scope ? ` in ${result.scope}` : "";
  const estimated = result.status === "estimated" ? " (estimate)" : "";
  return `${number(result.value)}${share}${scope}${estimated}`;
}

export function format({ definitions, record, previous }) {
  const lines = [
    `Lumen KPIs for ${record.week}, read from commit ${record.commit.slice(0, 7)}`,
    ""
  ];
  for (const { id, name, target } of definitions.kpis) {
    const result = record.values[id];
    const before = previous?.values[id];
    lines.push(`${name}: ${describeValue(result)}`);
    for (const { file, value } of result.parts ?? []) lines.push(`  ${number(value)}  ${file}`);
    if (result.period) lines.push(`  Week: ${result.period.from} to ${result.period.to}`);
    if (result.reason) lines.push(`  Reason: ${result.reason}`);
    const percent = result.of === undefined ? "" : "%";
    lines.push(`  Target: ${target === null ? "not set" : `${number(target)}${percent}`}`);
    if (before)
      lines.push(
        before.definitionVersion === result.definitionVersion
          ? `  ${previous.week}: ${describeValue(before)}`
          : `  ${previous.week}: measured in another way, so not comparable`
      );
  }
  if (previous) {
    const days = Math.floor((new Date(record.collectedAt) - new Date(previous.collectedAt)) / DAY);
    const late = days > 7 ? " It is out of date; run `pnpm kpi --record`." : "";
    lines.push("", `Last record: ${previous.week}, ${days} days old.${late}`);
  } else lines.push("", "No record is saved yet.");
  return lines.join("\n");
}

/** Reads files from one commit, and CI runs from GitHub. */
export function repositorySource(ref) {
  const run = (command, args) =>
    execFileSync(command, args, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 1e8,
      stdio: ["ignore", "pipe", "pipe"]
    });
  const commit = run("git", ["rev-parse", "--verify", `${ref}^{commit}`]).trim();
  const files = new Map();
  return {
    commit,
    read(file) {
      if (!files.has(file)) files.set(file, run("git", ["show", `${commit}:${file}`]));
      return files.get(file).replace(/\r\n/g, "\n");
    },
    ciConclusions({ from, to }) {
      const runs = `repos/{owner}/{repo}/actions/workflows/ci.yml/runs?created=${from}..${to}&per_page=100`;
      let output;
      try {
        output = run("gh", [
          "api",
          "--paginate",
          runs,
          "--jq",
          "{total_count, list: [.workflow_runs[].conclusion]}"
        ]);
      } catch {
        throw new Error("GitHub did not answer; check the connection and `gh auth status`");
      }
      const pages = output
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line));
      const list = pages.flatMap((page) => page.list);
      if (list.length !== pages[0].total_count)
        throw new Error(`GitHub listed ${list.length} of ${pages[0].total_count} CI runs`);
      return list;
    }
  };
}

function main(args) {
  const at = args.indexOf("--ref");
  if (at !== -1 && !args[at + 1]) throw new Error("--ref needs a commit.");
  if (at === -1) execFileSync("git", ["fetch", "--quiet", "origin", "main"], { cwd: root });
  const definitions = JSON.parse(readFileSync(path.join(root, "kpi/definitions.json"), "utf8"));
  const source = repositorySource(at === -1 ? "origin/main" : args[at + 1]);
  const record = collect({ definitions, source, now: new Date() });
  console.log(format({ definitions, record, previous: readRecords().at(-1) }));
  if (!args.includes("--record")) return;
  const missing = definitions.kpis.filter(({ id }) => record.values[id].status === "missing");
  if (missing.length && !args.includes("--allow-missing"))
    throw new Error(
      `\nNothing saved, because there is no data for: ${missing.map(({ name }) => name).join(", ")}. Try again, or save it as missing with --allow-missing.`
    );
  console.log(`\nSaved ${path.relative(root, save(record))}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
