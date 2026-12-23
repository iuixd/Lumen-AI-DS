import { finding } from "../context.mjs";

export const id = "figma";
export const title = "Figma mappings (offline)";

const sourceDoc = "docs/figma-source.md";
const nodePattern = /^[0-9]+:[0-9]+$/;

/** Reads the canonical file key from the `**File key:** \`…\`` line of docs/figma-source.md. */
export function canonicalFileKey(context) {
  if (!context.exists(sourceDoc)) return null;
  return context.read(sourceDoc).match(/\*\*File key:\*\*\s*`([A-Za-z0-9]+)`/)?.[1] ?? null;
}

/**
 * Validates mapping shape and provenance without calling Figma. Whether a
 * node still exists in the live file is deliberately out of scope: that
 * needs an authenticated API token and is covered by the Figma sync workflow.
 */
export function run(context) {
  const findings = [];
  const fileKey = canonicalFileKey(context);
  if (!fileKey)
    findings.push(finding("error", `${sourceDoc} does not declare a canonical **File key:**`));

  const owners = new Map();
  let unmapped = 0;
  for (const component of context.registry.components) {
    const { status, fileKey: recordKey, nodes } = component.figma;
    if (!nodes.length) {
      unmapped += 1;
      if (status !== "pending" || recordKey !== null)
        findings.push(
          finding(
            "error",
            `unmapped record must have status pending and fileKey null`,
            component.id
          )
        );
      continue;
    }
    if (status === "pending")
      findings.push(finding("error", `mapped record must not have status pending`, component.id));
    if (fileKey && recordKey !== fileKey)
      findings.push(
        finding("error", `fileKey ${recordKey} does not match canonical ${fileKey}`, component.id)
      );
    if (new Set(nodes).size !== nodes.length)
      findings.push(finding("error", `duplicate node IDs in mapping`, component.id));
    for (const node of nodes) {
      if (!nodePattern.test(node))
        findings.push(finding("error", `node ID "${node}" is not in 123:456 form`, component.id));
      owners.set(node, [...(owners.get(node) ?? []), component.id]);
    }
  }

  for (const [node, ids] of owners)
    if (ids.length > 1)
      findings.push(
        finding(
          "warning",
          `node ${node} is shared by ${ids.join(", ")}; confirm the families are intentional aliases`
        )
      );
  if (unmapped)
    findings.push(
      finding(
        "unverifiable",
        `${unmapped} of ${context.registry.components.length} families have no Figma mapping`
      )
    );

  return findings;
}
