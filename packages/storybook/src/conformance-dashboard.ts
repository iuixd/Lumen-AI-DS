export type EvidenceStatus = "pending" | "documented" | "verified";
export type AutomatedStatus = "pass" | "incomplete" | "not-tested" | "fail" | "not-applicable";
export type Lifecycle = "experimental" | "beta" | "stable" | "deprecated";

export interface RegistryComponent {
  id: string;
  name: string;
  kind: string;
  lifecycle: Lifecycle;
  accessibility: { status: EvidenceStatus };
  implementations: { react: { source: string | null } };
  storybook: { status: EvidenceStatus };
  tests: { status: EvidenceStatus };
  conformance: { status: EvidenceStatus };
  automatedAccessibility: { status: AutomatedStatus };
}

/**
 * The evidence columns of the component table, in order. A test fails when the
 * registry has evidence that is neither here nor in EVIDENCE_NOT_SHOWN.
 */
export const EVIDENCE_COLUMNS = [
  { key: "accessibility", label: "A11y requirements" },
  { key: "automatedAccessibility", label: "Automated a11y" },
  { key: "storybook", label: "Storybook" },
  { key: "tests", label: "Tests" },
  { key: "conformance", label: "Conformance" }
] as const;

/** Registry evidence the dashboard leaves out on purpose, with the reason. */
export const EVIDENCE_NOT_SHOWN: Record<string, string> = {
  figma: "Figma mapping is design traceability, not component readiness.",
  tokens: "Generated for every component, so the status is always the same."
};

export interface ComponentRegistry {
  schemaVersion: string;
  registryVersion: string;
  generatedAt: string;
  components: RegistryComponent[];
}

export type DashboardFilters = {
  query: string;
  lifecycle: Lifecycle | "all";
  evidence: "all" | "needs-attention" | "automated-pass" | EvidenceStatus;
};

const countBy = <T extends string>(values: T[]): Record<T, number> =>
  values.reduce(
    (counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }),
    {} as Record<T, number>
  );

export function summarizeRegistry(registry: ComponentRegistry) {
  const components = registry.components;
  return {
    total: components.length,
    lifecycle: countBy(components.map((component) => component.lifecycle)),
    accessibility: countBy(components.map((component) => component.accessibility.status)),
    storybook: countBy(components.map((component) => component.storybook.status)),
    tests: countBy(components.map((component) => component.tests.status)),
    conformance: countBy(components.map((component) => component.conformance.status)),
    automatedAccessibility: countBy(
      components.map((component) => component.automatedAccessibility.status)
    ),
    reactImplemented: components.filter((component) => component.implementations.react.source)
      .length
  };
}

export function filterComponents(components: RegistryComponent[], filters: DashboardFilters) {
  const query = filters.query.trim().toLocaleLowerCase();

  return components.filter((component) => {
    const matchesQuery =
      !query || component.name.toLocaleLowerCase().includes(query) || component.id.includes(query);
    const matchesLifecycle =
      filters.lifecycle === "all" || component.lifecycle === filters.lifecycle;
    const statuses: string[] = EVIDENCE_COLUMNS.map(({ key }) => component[key].status);
    const matchesEvidence =
      filters.evidence === "all" ||
      (filters.evidence === "needs-attention"
        ? statuses.some((status) => ["pending", "not-tested", "fail"].includes(status))
        : filters.evidence === "automated-pass"
          ? component.automatedAccessibility.status === "pass"
          : statuses.includes(filters.evidence));

    return matchesQuery && matchesLifecycle && matchesEvidence;
  });
}
