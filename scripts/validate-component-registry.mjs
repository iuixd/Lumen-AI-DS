import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import {
  matrixOutputPath,
  outputPath,
  registry,
  root,
  serialized,
  supportMatrix
} from "./build-component-registry.mjs";

const schema = JSON.parse(
  readFileSync(resolve(root, "registry/schema/component-registry.v1.schema.json"), "utf8")
);
const ajv = new Ajv2020({ allErrors: true, strict: false, formats: { date: true } });
const validate = ajv.compile(schema);
const errors = [];

if (!validate(registry))
  errors.push(...validate.errors.map((error) => `${error.instancePath || "/"} ${error.message}`));
const invalidFixture = structuredClone(registry);
invalidFixture.components[0].id = "Invalid ID";
if (validate(invalidFixture)) errors.push("schema negative fixture was unexpectedly accepted");

const ids = new Set();
for (const component of registry.components) {
  if (ids.has(component.id)) errors.push(`duplicate component id: ${component.id}`);
  ids.add(component.id);
  for (const implementation of Object.values(component.implementations)) {
    if (implementation.source && !existsSync(resolve(root, implementation.source)))
      errors.push(`${component.id}: missing implementation ${implementation.source}`);
  }
  for (const group of [component.storybook, component.tests, component.conformance]) {
    for (const reference of group.references)
      if (!existsSync(resolve(root, reference.path)))
        errors.push(`${component.id}: missing evidence ${reference.path}`);
  }
  if (component.lifecycle === "deprecated" && !component.versioning.deprecated)
    errors.push(`${component.id}: deprecated lifecycle requires versioning.deprecated`);
  if (component.lifecycle === "stable" && component.accessibility.status !== "verified")
    errors.push(`${component.id}: stable lifecycle requires verified accessibility evidence`);
  if (component.accessibility.status === "verified" && component.conformance.status !== "verified")
    errors.push(`${component.id}: verified accessibility requires verified conformance evidence`);
}

for (const packageRecord of registry.packages) {
  const directory = packageRecord.name.replace("@lumen/", "");
  const manifestPath = resolve(root, `packages/${directory}/package.json`);
  if (!existsSync(manifestPath)) errors.push(`${packageRecord.name}: package manifest is missing`);
  else {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (manifest.version !== packageRecord.version)
      errors.push(`${packageRecord.name}: registry version does not match package manifest`);
    if ((manifest.private === true) !== packageRecord.private)
      errors.push(`${packageRecord.name}: registry private status does not match package manifest`);
  }
}

const uiIndex = readFileSync(resolve(root, "packages/ui/src/index.ts"), "utf8");
const publicModules = [
  ...uiIndex.matchAll(/export \* from "\.\/(primitives|components|composite|layout)\/([^";]+)"/g)
].map((match) => `${match[1]}/${match[2]}`);
const catalogModules = new Set(
  JSON.parse(
    readFileSync(resolve(root, "registry/components/catalog.json"), "utf8")
  ).components.map((component) => component.module)
);
for (const module of publicModules)
  if (!catalogModules.has(module)) errors.push(`unregistered public module: ${module}`);
for (const module of catalogModules)
  if (!publicModules.includes(module))
    errors.push(`registry module is not publicly exported: ${module}`);

if (!existsSync(outputPath))
  errors.push("registry/component-registry.json is missing; run pnpm registry:build");
else if (readFileSync(outputPath, "utf8") !== serialized)
  errors.push("registry/component-registry.json is stale; run pnpm registry:build");

if (!existsSync(matrixOutputPath))
  errors.push("docs/component-support-matrix.md is missing; run pnpm registry:build");
else if (readFileSync(matrixOutputPath, "utf8") !== supportMatrix)
  errors.push("docs/component-support-matrix.md is stale; run pnpm registry:build");

if (errors.length) {
  console.error(`Component registry validation failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Component registry valid: ${registry.components.length} public component families, schema ${registry.schemaVersion}, registry ${registry.registryVersion}.`
);
