import Ajv2020 from "ajv/dist/2020.js";
import { finding } from "../context.mjs";
import {
  automatedChecks,
  BEHAVIOR_PATH,
  EVIDENCE_SCHEMA_PATH,
  REPORT_PATH,
  protocol
} from "../../registry/accessibility.mjs";

export const id = "accessibility";
export const title = "Accessibility conformance evidence";

const SCREEN_READERS = new Set(["nvda", "voiceover", "jaws", "narrator", "talkback"]);

const isRealDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Manual accessibility test records (registry/accessibility/<id>.json) must be
 * true to the protocol, and docs/accessibility-conformance.md must be current:
 * - each record validates against the evidence schema;
 * - its component exists in the catalog and matches its file name;
 * - every run uses a known protocol version, a real date that is not in the
 *   future, and only checks of the category its assistive technology tests
 *   (keyboard checks for keyboard runs, screen-reader checks otherwise), each
 *   at most once;
 * - the automated results (packages/storybook/a11y-behavior.json) name catalog
 *   components and cover every automated check;
 * - the report matches what scripts/build-component-registry.mjs generates.
 *
 * Statuses themselves are derived, never written by hand: the registry check
 * compares the generated registry, including `conformance`, with the file.
 */
export function run(context) {
  const { accessibility, accessibilityReport } = context;
  if (!accessibility) return [finding("unverifiable", "no accessibility evidence supplied")];
  const findings = [];
  const error = (message, component = null) => findings.push(finding("error", message, component));

  if (!context.exists(EVIDENCE_SCHEMA_PATH)) error(`${EVIDENCE_SCHEMA_PATH} is missing`);
  const ajv = new Ajv2020({
    allErrors: true,
    strict: false,
    formats: { uri: /^https?:\/\/\S+$/ }
  });
  const validate = context.exists(EVIDENCE_SCHEMA_PATH)
    ? ajv.compile(JSON.parse(context.read(EVIDENCE_SCHEMA_PATH)))
    : null;

  const catalogIds = new Set(
    JSON.parse(context.read("registry/components/catalog.json")).components.map((item) => item.id)
  );
  const checks = new Map(protocol.checks.map((check) => [check.id, check]));
  const today = new Date().toISOString().slice(0, 10);

  for (const [fileId, { path, record }] of accessibility.records) {
    if (record === null) {
      error(`${path} is not valid JSON`, fileId);
      continue;
    }
    if (validate && !validate(record))
      for (const problem of validate.errors)
        error(`${path}: schema: ${problem.instancePath || "/"} ${problem.message}`, fileId);
    if (record.component !== fileId)
      error(`${path}: component "${record.component}" does not match the file name`, fileId);
    if (!catalogIds.has(fileId)) error(`${path}: no component "${fileId}" in the catalog`, fileId);

    for (const [index, runRecord] of (record.runs ?? []).entries()) {
      const where = `${path} runs[${index}]`;
      if (runRecord.protocolVersion !== protocol.version)
        error(
          `${where}: protocol ${runRecord.protocolVersion} is not the current protocol ${protocol.version}`,
          fileId
        );
      if (typeof runRecord.date === "string") {
        if (!isRealDate(runRecord.date))
          error(`${where}: ${runRecord.date} is not a real date`, fileId);
        else if (runRecord.date > today)
          error(`${where}: ${runRecord.date} is in the future`, fileId);
      }
      const technology = runRecord.environment?.assistiveTechnology;
      const category = SCREEN_READERS.has(technology) ? "screen-reader" : "keyboard";
      const seen = new Set();
      for (const check of runRecord.checks ?? []) {
        if (seen.has(check.id)) error(`${where}: check ${check.id} is recorded twice`, fileId);
        seen.add(check.id);
        const known = checks.get(check.id);
        if (!known) error(`${where}: unknown check ${check.id}`, fileId);
        else if (known.category !== category)
          error(
            `${where}: ${check.id} is a ${known.category} check, not part of a ${technology} run`,
            fileId
          );
      }
    }
  }

  for (const [componentId, { checks: results = {} }] of Object.entries(
    accessibility.behavior ?? {}
  )) {
    if (!catalogIds.has(componentId))
      error(`${BEHAVIOR_PATH}: no component "${componentId}" in the catalog`, componentId);
    for (const checkId of automatedChecks)
      if (!results[checkId])
        error(`${BEHAVIOR_PATH}: ${componentId} has no result for ${checkId}`, componentId);
  }

  if (accessibilityReport !== undefined) {
    if (!context.exists(REPORT_PATH)) error(`${REPORT_PATH} is missing; run pnpm registry:build`);
    else if (context.read(REPORT_PATH) !== accessibilityReport)
      error(`${REPORT_PATH} is stale; run pnpm registry:build`);
  }

  const verified = [...accessibility.perComponent.values()].filter(
    (item) => item.conformance.status === "verified"
  ).length;
  findings.push(
    finding(
      "info",
      `${accessibility.records.size} manual test records; ${verified} of ${accessibility.perComponent.size} components verified`
    )
  );
  return findings;
}
