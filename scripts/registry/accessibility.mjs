import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Accessibility conformance evidence (P1.07).
 *
 * Two sources feed each component's `conformance` evidence in the registry and
 * the published report (docs/accessibility-conformance.md):
 *
 * - automated: the committed axe baseline from P1.06
 *   (packages/storybook/a11y-baseline.json), which lists every scanned story
 *   and its known violations. CI fails whenever the live scan differs from it,
 *   so a component with scanned stories and no baseline entry is known to scan
 *   clean in light and dark. A component with no scanned story under its
 *   Storybook title is reported as not scanned, never as clean.
 * - manual: hand-written test records, one file per component, in
 *   registry/accessibility/<component id>.json (schema:
 *   registry/schema/accessibility-evidence.v1.schema.json). People write these
 *   after running the protocol below; nothing generates them.
 *
 * A component is `verified` only when the automated scan is clean and the
 * latest run of every required manual combination passes.
 *
 * Automated accessibility (P1.09) is reported on its own and never changes
 * `conformance`. It combines the axe baseline with the keyboard and
 * accessibility tree results in packages/storybook/a11y-behavior.json, which
 * CI keeps equal to the live check.
 */

export const BASELINE_PATH = "packages/storybook/a11y-baseline.json";
export const BEHAVIOR_PATH = "packages/storybook/a11y-behavior.json";
export const EVIDENCE_DIR = "registry/accessibility";
export const EVIDENCE_SCHEMA_PATH = "registry/schema/accessibility-evidence.v1.schema.json";
export const REPORT_PATH = "docs/accessibility-conformance.md";

/** The manual test protocol. Change `version` when a check is added, removed, or reworded in meaning. */
export const protocol = {
  version: "1.0",
  requiredRuns: [
    {
      id: "keyboard",
      label: "Keyboard only",
      assistiveTechnology: "keyboard",
      browsers: ["chrome", "edge", "firefox", "safari"],
      category: "keyboard"
    },
    {
      id: "nvda",
      label: "NVDA with Chrome or Firefox",
      assistiveTechnology: "nvda",
      browsers: ["chrome", "firefox"],
      category: "screen-reader"
    },
    {
      id: "voiceover",
      label: "VoiceOver with Safari",
      assistiveTechnology: "voiceover",
      browsers: ["safari"],
      category: "screen-reader"
    }
  ],
  checks: [
    {
      id: "kbd-reach",
      category: "keyboard",
      title:
        "Every interactive part can be reached with Tab and Shift+Tab, in an order that matches the layout."
    },
    {
      id: "kbd-operate",
      category: "keyboard",
      title:
        "Every action works with the keys the pattern expects (Enter, Space, arrow keys, Home, End, Escape)."
    },
    {
      id: "kbd-focus-visible",
      category: "keyboard",
      title: "Focus is always visible, in light and dark themes."
    },
    {
      id: "kbd-no-trap",
      category: "keyboard",
      title: "Focus is never trapped, except inside an open modal, which Escape closes."
    },
    {
      id: "kbd-focus-return",
      category: "keyboard",
      title: "When an overlay closes or content is removed, focus returns to a sensible place."
    },
    {
      id: "sr-role",
      category: "screen-reader",
      title: "Each part is announced with the correct role."
    },
    {
      id: "sr-name",
      category: "screen-reader",
      title: "Each control is announced with a meaningful name."
    },
    {
      id: "sr-state",
      category: "screen-reader",
      title:
        "States and values (expanded, selected, checked, disabled, current value) are announced and update when they change."
    },
    {
      id: "sr-announcements",
      category: "screen-reader",
      title:
        "Dynamic changes (errors, loading, notifications) are announced without moving focus unexpectedly."
    },
    {
      id: "sr-reading-order",
      category: "screen-reader",
      title: "Reading order matches the visual order, and decorative content is not announced."
    }
  ]
};

/**
 * Checks no browser test can decide: they need a screen reader, a person, or
 * both. Every other protocol check is automated by `pnpm test:a11y:behavior`.
 */
export const NOT_AUTOMATED = ["sr-announcements", "sr-reading-order"];
export const automatedChecks = protocol.checks
  .map((check) => check.id)
  .filter((id) => !NOT_AUTOMATED.includes(id));

const lower = (value) => String(value ?? "").toLowerCase();

/** Storybook's id sanitizer, so story titles map to the ids in the baseline. */
export function storybookIdPart(value) {
  return lower(value)
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Storybook's automatic title for a story file without an explicit one: its
 * path below the stories glob root (packages/ui/src), without the extension,
 * dropping a file name that repeats its folder name.
 */
function autoTitle(storyPath) {
  if (!storyPath.startsWith("packages/ui/src/")) return null;
  const parts = storyPath
    .slice("packages/ui/src/".length)
    .replace(/\.(stories\.(tsx?|jsx?)|mdx)$/, "")
    .split("/");
  if (parts.length > 1 && lower(parts.at(-1)) === lower(parts.at(-2))) parts.splice(-2, 1);
  return parts.join("/");
}

function storyInfo(root, storyPath) {
  if (!storyPath || !existsSync(resolve(root, storyPath))) return null;
  const source = readFileSync(resolve(root, storyPath), "utf8");
  // Only the meta title (`title: "..."` in CSF, `<Meta title="..." />` in MDX);
  // JSX `title=` props elsewhere in a story file are not story titles.
  const title =
    (storyPath.endsWith(".mdx")
      ? source.match(/<Meta\b[^>]*\btitle\s*=\s*["']([^"']+)["']/)?.[1]
      : source.match(/^\s*title\s*:\s*["'`]([^"'`]+)["'`]/m)?.[1]) ?? autoTitle(storyPath);
  if (!title) return null;
  // `id` directly above the title keeps a story's address when its group changes.
  const id = source.match(/^\s*id\s*:\s*["'`]([^"'`]+)["'`],\s*title\s*:/m)?.[1];
  return { title, prefix: `${storybookIdPart(id ?? title)}--` };
}

function readBaseline(root) {
  const path = resolve(root, BASELINE_PATH);
  if (!existsSync(path)) return null;
  const baseline = JSON.parse(readFileSync(path, "utf8"));
  return { violations: baseline.violations ?? {}, stories: baseline.stories ?? [] };
}

/** Automated keyboard and accessibility tree results, keyed by component id. */
export function readBehavior(root) {
  const path = resolve(root, BEHAVIOR_PATH);
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")).components ?? {}) : {};
}

/**
 * Automated accessibility status, separate from `conformance`:
 * - pass: the axe scan is clean and every automated check passes or cannot apply;
 * - fail: axe found a violation, or an automated check fails;
 * - incomplete: some automated evidence exists, but not all of it;
 * - not-tested: no automated evidence;
 * - not-applicable: the entry has no user interface; `noInterface` says why.
 */
export function automatedStatus(axe, behavior, noInterface) {
  const results = behavior?.checks ?? {};
  const result = (id) => results[id]?.result;
  const checks = Object.keys(results).map((id) => ({ id, ...results[id] }));
  const complete = automatedChecks.every((id) => ["pass", "not-applicable"].includes(result(id)));
  const failed = axe.status === "documented" || checks.some((check) => check.result === "fail");
  const status = failed
    ? "fail"
    : axe.status === "verified" && complete
      ? "pass"
      : axe.status === "verified" || checks.length
        ? "incomplete"
        : noInterface
          ? "not-applicable"
          : "not-tested";
  return {
    status,
    axe: { pending: "not-tested", documented: "fail", verified: "pass" }[axe.status],
    checks,
    notAutomated: NOT_AUTOMATED,
    ...(status === "not-applicable" && { notes: noInterface })
  };
}

/** Manual records keyed by component id; invalid JSON is left to the conformance check. */
export function readRecords(root) {
  const dir = resolve(root, EVIDENCE_DIR);
  const records = new Map();
  if (!existsSync(dir)) return records;
  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()) {
    try {
      records.set(file.replace(/\.json$/, ""), {
        path: `${EVIDENCE_DIR}/${file}`,
        record: JSON.parse(readFileSync(resolve(dir, file), "utf8"))
      });
    } catch {
      records.set(file.replace(/\.json$/, ""), { path: `${EVIDENCE_DIR}/${file}`, record: null });
    }
  }
  return records;
}

/** Latest run of each required combination, and whether it passes. */
export function manualStatus(record) {
  const runs = Array.isArray(record?.runs) ? record.runs : [];
  const combinations = protocol.requiredRuns.map((required) => {
    const matching = runs
      .filter(
        (run) =>
          lower(run?.environment?.assistiveTechnology) === required.assistiveTechnology &&
          required.browsers.includes(lower(run?.environment?.browser)) &&
          run?.protocolVersion === protocol.version
      )
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const latest = matching[0];
    if (!latest) return { ...required, result: "not-tested", date: null };
    const expected = protocol.checks.filter((check) => check.category === required.category);
    const results = new Map((latest.checks ?? []).map((check) => [check.id, check.result]));
    const complete = expected.every((check) => results.has(check.id));
    const failed = [...results.values()].includes("fail");
    return {
      ...required,
      result: failed ? "fail" : complete ? "pass" : "incomplete",
      date: latest.date
    };
  });
  const status = combinations.every((item) => item.result === "pass")
    ? "verified"
    : runs.length
      ? "documented"
      : "pending";
  return { status, combinations };
}

/**
 * Per-component automated and manual evidence, the registry `conformance`
 * collection, and the published report.
 */
export function buildAccessibilityEvidence(root, components, noInterface = {}) {
  const baseline = readBaseline(root);
  const records = readRecords(root);
  const behavior = readBehavior(root);
  const owned = new Set();
  const perComponent = new Map();

  for (const component of components) {
    const storyPath = component.storybook.references[0]?.path ?? null;
    const story = storyInfo(root, storyPath);
    let automated = { status: "pending", stories: 0, violations: [] };
    const scanned =
      story && baseline ? baseline.stories.filter((id) => id.startsWith(story.prefix)) : [];
    if (scanned.length) {
      const byRule = new Map();
      for (const key of Object.keys(baseline.violations)) {
        if (!key.startsWith(story.prefix)) continue;
        owned.add(key);
        const [, theme, rule] = key.split("|");
        const entry = byRule.get(rule) ?? { rule, themes: new Set(), stories: new Set() };
        entry.themes.add(theme);
        entry.stories.add(key.split("|")[0]);
        byRule.set(rule, entry);
      }
      const violations = [...byRule.values()]
        .map((entry) => ({
          rule: entry.rule,
          themes: ["light", "dark"].filter((theme) => entry.themes.has(theme)),
          stories: entry.stories.size
        }))
        .sort((a, b) => a.rule.localeCompare(b.rule));
      automated = {
        status: violations.length ? "documented" : "verified",
        stories: scanned.length,
        violations
      };
    }

    const entry = records.get(component.id);
    const manual = entry ? manualStatus(entry.record) : manualStatus(null);
    const references = [];
    if (automated.status !== "pending")
      references.push({ path: BASELINE_PATH, status: automated.status });
    if (entry) references.push({ path: entry.path, status: manual.status });
    const status =
      automated.status === "verified" && manual.status === "verified"
        ? "verified"
        : references.length
          ? "documented"
          : "pending";
    perComponent.set(component.id, {
      automated,
      manual,
      automatedAccessibility: automatedStatus(
        automated,
        behavior[component.id],
        noInterface[component.id]
      ),
      conformance: { status, references }
    });
  }

  const unowned = baseline ? Object.keys(baseline.violations).filter((key) => !owned.has(key)) : [];
  return {
    perComponent,
    unowned,
    records,
    behavior,
    report: renderReport(components, perComponent, unowned)
  };
}

const RUN_LABELS = {
  pass: "Pass",
  fail: "Fail",
  incomplete: "Incomplete",
  "not-tested": "Not tested"
};

const AUTOMATED_LABELS = {
  pass: "Pass",
  fail: "Fail",
  incomplete: "Scan only",
  "not-tested": "Not tested",
  "not-applicable": "Not applicable"
};

function automatedCell(automated) {
  if (automated.status === "pending") return "No story scanned";
  if (!automated.violations.length) return `Clean (${automated.stories} stories)`;
  return automated.violations
    .map(
      (item) =>
        `\`${item.rule}\` (${item.themes.join(", ")}; ${item.stories} ${item.stories === 1 ? "story" : "stories"})`
    )
    .join("<br>");
}

function renderReport(components, perComponent, unowned) {
  const rows = [...components].sort((a, b) => a.name.localeCompare(b.name));
  const values = rows.map((component) => perComponent.get(component.id));
  const count = (predicate) => values.filter(predicate).length;
  const manualRuns = values.reduce(
    (total, item) =>
      total + item.manual.combinations.filter((run) => run.result !== "not-tested").length,
    0
  );

  const unownedByTitle = new Map();
  for (const key of unowned) {
    const [storyId, theme, rule] = key.split("|");
    const group = storyId.split("--")[0];
    const entry = unownedByTitle.get(group) ?? new Map();
    const themes = entry.get(rule) ?? new Set();
    themes.add(theme);
    entry.set(rule, themes);
    unownedByTitle.set(group, entry);
  }

  return `# Lumen accessibility conformance

<!-- Generated by scripts/build-component-registry.mjs (scripts/registry/accessibility.mjs). Do not edit directly. -->

Lumen targets **WCAG 2.2 Level AA**. This report publishes the evidence behind each component's conformance status in \`packages/ui/component-registry.json\`. It is not a certification, and a product built with Lumen needs its own accessibility testing.

## How the status is decided

- **Automated scan:** axe-core runs on every Storybook story in the light and dark themes (\`pnpm test:a11y\`, WCAG 2.0, 2.1, and 2.2 A and AA rules). CI fails whenever results differ from \`${BASELINE_PATH}\`, so the violations listed here are the current ones.
- **Automated pass:** the scan is clean, and every automated keyboard and accessibility tree check passes (\`pnpm test:a11y:behavior\`, real key presses in Chromium in both themes; results in \`${BEHAVIOR_PATH}\`). "Scan only" means the scan is clean but these checks do not cover the component yet. An automated pass never counts toward \`verified\`: it does not run a screen reader, and does not check ${NOT_AUTOMATED.map((id) => `\`${id}\``).join(" or ")}.
- **Manual runs:** people test each component with the protocol below and record the results in \`${EVIDENCE_DIR}/<component id>.json\` (see \`docs/accessibility-testing.md\`). Only the latest run of each combination counts, and only runs of protocol ${protocol.version}.
- **verified:** the automated scan is clean, and the latest runs of all three required combinations (${protocol.requiredRuns.map((run) => run.label).join("; ")}) pass.
- **documented:** some evidence exists, but not all of the above.
- **pending:** no evidence.

## Summary

| Evidence | Components |
| --- | --- |
| Conformance verified | ${count((item) => item.conformance.status === "verified")} of ${values.length} |
| Automated scan clean | ${count((item) => item.automated.status === "verified")} |
| Automated scan with known violations | ${count((item) => item.automated.status === "documented")} |
| Automated pass | ${count((item) => item.automatedAccessibility.status === "pass")} of ${count((item) => item.automatedAccessibility.status !== "not-applicable")} |
| Automated checks not applicable (no user interface) | ${count((item) => item.automatedAccessibility.status === "not-applicable")} |
| No story scanned | ${count((item) => item.automated.status === "pending")} |
| Components with manual runs recorded | ${count((item) => item.manual.status !== "pending")} (${manualRuns} runs) |

## Components

| Component | Automated scan | Automated pass | Keyboard | NVDA | VoiceOver | Conformance |
| --- | --- | --- | --- | --- | --- | --- |
${rows
  .map((component) => {
    const item = perComponent.get(component.id);
    const runs = item.manual.combinations.map((run) =>
      run.date ? `${RUN_LABELS[run.result]} (${run.date})` : RUN_LABELS[run.result]
    );
    return `| ${component.name} | ${automatedCell(item.automated)} | ${AUTOMATED_LABELS[item.automatedAccessibility.status]} | ${runs.join(" | ")} | ${item.conformance.status} |`;
  })
  .join("\n")}

## Known violations outside the component registry

Patterns and foundation pages are scanned too. Their known violations:

${
  unownedByTitle.size
    ? `| Story group | Rules |\n| --- | --- |\n${[...unownedByTitle]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(
          ([group, rules]) =>
            `| \`${group}\` | ${[...rules]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(
                ([rule, themes]) =>
                  `\`${rule}\` (${["light", "dark"].filter((theme) => themes.has(theme)).join(", ")})`
              )
              .join("<br>")} |`
        )
        .join("\n")}`
    : "None."
}

## Manual test protocol ${protocol.version}

Required combinations:

| Combination | Assistive technology | Browsers | Checks |
| --- | --- | --- | --- |
${protocol.requiredRuns
  .map(
    (run) =>
      `| ${run.label} | \`${run.assistiveTechnology}\` | ${run.browsers.map((browser) => `\`${browser}\``).join(", ")} | ${run.category} |`
  )
  .join("\n")}

Checks:

| Check | Category | Automated | What to confirm |
| --- | --- | --- | --- |
${protocol.checks.map((check) => `| \`${check.id}\` | ${check.category} | ${NOT_AUTOMATED.includes(check.id) ? "No" : "Yes"} | ${check.title} |`).join("\n")}
`;
}
