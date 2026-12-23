import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRepositoryContext } from "./context.mjs";
import * as registryCheck from "./checks/registry.mjs";
import * as exportsCheck from "./checks/exports.mjs";
import * as storiesCheck from "./checks/stories.mjs";
import * as figmaCheck from "./checks/figma.mjs";
import * as tokensCheck from "./checks/tokens.mjs";
import * as dtcgCheck from "./checks/dtcg.mjs";
import * as patternsCheck from "./checks/patterns.mjs";
import * as accessibilityCheck from "./checks/accessibility.mjs";
import { loadDtcg } from "./load-dtcg.mjs";

/** Version of the `--json` report shape; bump on any breaking change to it. */
export const reportVersion = "1.0.0";
export const checks = [
  registryCheck,
  exportsCheck,
  storiesCheck,
  figmaCheck,
  tokensCheck,
  dtcgCheck,
  patternsCheck,
  accessibilityCheck
];
const levels = ["error", "warning", "unverifiable", "info"];

const count = (findings) =>
  Object.fromEntries(
    levels.map((level) => [level, findings.filter((item) => item.level === level).length])
  );

export function runConformance(context, selected = checks) {
  const results = selected.map((check) => {
    let findings;
    try {
      findings = check.run(context);
    } catch (cause) {
      findings = [{ level: "error", component: null, message: `check crashed: ${cause.message}` }];
    }
    const counts = count(findings);
    return {
      id: check.id,
      title: check.title,
      status: counts.error ? "fail" : "pass",
      counts,
      findings
    };
  });
  const totals = count(results.flatMap((result) => result.findings));
  return {
    reportVersion,
    schemaVersion: context.registry.schemaVersion,
    registryVersion: context.registry.registryVersion,
    components: context.registry.components.length,
    ok: totals.error === 0,
    totals,
    checks: results
  };
}

export function formatReport(report, { verbose = false } = {}) {
  const lines = [
    `Lumen conformance — registry ${report.registryVersion}, schema ${report.schemaVersion}, ${report.components} component families`,
    ""
  ];
  const width = Math.max(9, ...report.checks.map((result) => result.id.length));
  for (const result of report.checks) {
    const { error, warning, unverifiable } = result.counts;
    lines.push(
      `${result.status === "pass" ? "PASS" : "FAIL"}  ${result.id.padEnd(width)} ${result.title} — ${error} errors, ${warning} warnings, ${unverifiable} unverifiable`
    );
    for (const item of result.findings) {
      if (!verbose && (item.level === "unverifiable" || item.level === "info")) continue;
      lines.push(
        `      ${item.level.padEnd(12)} ${item.component ? `${item.component}: ` : ""}${item.message}`
      );
    }
  }
  lines.push(
    "",
    report.ok
      ? `Conformance passed (${report.totals.warning} warnings, ${report.totals.unverifiable} unverifiable${verbose ? "" : "; --verbose lists them"}).`
      : `Conformance failed with ${report.totals.error} errors.`
  );
  return lines.join("\n");
}

export async function main(argv = process.argv.slice(2)) {
  const {
    registry,
    root,
    serialized,
    supportMatrix,
    usage,
    llms,
    patternRegistry,
    patternSerialized,
    patternUsage,
    accessibility,
    accessibilityReport
  } = await import("../build-component-registry.mjs");
  const context = createRepositoryContext(root, {
    registry,
    serialized,
    supportMatrix,
    tokenUsage: usage,
    llms,
    patternRegistry,
    patternSerialized,
    patternUsage,
    accessibility,
    accessibilityReport,
    dtcg: await loadDtcg(root)
  });
  const report = runConformance(context);
  if (argv.includes("--json")) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else
    (report.ok ? console.log : console.error)(
      formatReport(report, { verbose: argv.includes("--verbose") })
    );
  process.exitCode = report.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await main();
