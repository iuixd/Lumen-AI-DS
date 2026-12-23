import Ajv2020 from "ajv/dist/2020.js";
import { finding } from "../context.mjs";

export const id = "registry";
export const title = "Registry schema, integrity, and generated outputs";

const schemaPath = "registry/schema/component-registry.v1.schema.json";
const registryPath = "packages/ui/component-registry.json";
const matrixPath = "docs/component-support-matrix.md";

/** The pre-P0.06 `registry:validate` rules, unchanged in meaning. */
export function run(context) {
  const { registry } = context;
  const findings = [];
  const error = (message, component) => findings.push(finding("error", message, component));

  const ajv = new Ajv2020({ allErrors: true, strict: false, formats: { date: true } });
  const validate = ajv.compile(JSON.parse(context.read(schemaPath)));
  if (!validate(registry))
    for (const item of validate.errors) error(`${item.instancePath || "/"} ${item.message}`);
  const invalidFixture = structuredClone(registry);
  if (invalidFixture.components.length) invalidFixture.components[0].id = "Invalid ID";
  if (validate(invalidFixture)) error("schema negative fixture was unexpectedly accepted");

  const ids = new Set();
  for (const component of registry.components) {
    if (ids.has(component.id)) error(`duplicate component id: ${component.id}`, component.id);
    ids.add(component.id);
    for (const implementation of Object.values(component.implementations))
      if (implementation.source && !context.exists(implementation.source))
        error(`missing implementation ${implementation.source}`, component.id);
    for (const group of [component.storybook, component.tests, component.conformance])
      for (const reference of group.references)
        if (!context.exists(reference.path))
          error(`missing evidence ${reference.path}`, component.id);
    if (component.lifecycle === "deprecated" && !component.versioning.deprecated)
      error("deprecated lifecycle requires versioning.deprecated", component.id);
    if (component.lifecycle === "stable" && component.accessibility.status !== "verified")
      error("stable lifecycle requires verified accessibility evidence", component.id);
    if (
      component.accessibility.status === "verified" &&
      component.conformance.status !== "verified"
    )
      error("verified accessibility requires verified conformance evidence", component.id);
  }

  for (const packageRecord of registry.packages) {
    const manifestPath = `packages/${packageRecord.name.replace("@lumen/", "")}/package.json`;
    if (!context.exists(manifestPath)) {
      error(`${packageRecord.name}: package manifest is missing`);
      continue;
    }
    const manifest = JSON.parse(context.read(manifestPath));
    if (manifest.version !== packageRecord.version)
      error(`${packageRecord.name}: registry version does not match package manifest`);
    if ((manifest.private === true) !== packageRecord.private)
      error(`${packageRecord.name}: registry private status does not match package manifest`);
  }

  const uiIndex = context.read("packages/ui/src/index.ts");
  const publicModules = [
    ...uiIndex.matchAll(/export \* from "\.\/(primitives|components|composite|layout)\/([^";]+)"/g)
  ].map((match) => `${match[1]}/${match[2]}`);
  const catalogModules = new Set(
    JSON.parse(context.read("registry/components/catalog.json")).components.map(
      (component) => component.module
    )
  );
  for (const module of publicModules)
    if (!catalogModules.has(module)) error(`unregistered public module: ${module}`);
  for (const module of catalogModules)
    if (!publicModules.includes(module))
      error(`registry module is not publicly exported: ${module}`);

  for (const [path, expected] of [
    [registryPath, context.serialized],
    [matrixPath, context.supportMatrix],
    ["packages/ui/llms.txt", context.llms?.package],
    ["packages/storybook/public/llms.txt", context.llms?.web]
  ]) {
    if (expected === undefined) continue; // fixture contexts without generated llms.txt
    if (!context.exists(path)) error(`${path} is missing; run pnpm registry:build`);
    else if (context.read(path) !== expected) error(`${path} is stale; run pnpm registry:build`);
  }

  return findings;
}
