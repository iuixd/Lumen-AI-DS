export type EvidenceStatus = "pending" | "documented" | "verified";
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
}

export interface ComponentRegistry {
  schemaVersion: string;
  registryVersion: string;
  generatedAt: string;
  components: RegistryComponent[];
}

export type DashboardFilters = {
  query: string;
  lifecycle: Lifecycle | "all";
  evidence: "all" | "needs-attention" | EvidenceStatus;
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
    const statuses = [
      component.accessibility.status,
      component.storybook.status,
      component.tests.status,
      component.conformance.status
    ];
    const matchesEvidence =
      filters.evidence === "all" ||
      (filters.evidence === "needs-attention"
        ? statuses.some((status) => status === "pending")
        : statuses.includes(filters.evidence));

    return matchesQuery && matchesLifecycle && matchesEvidence;
  });
}
