export type EvidenceStatus = "pending" | "documented" | "verified";
export type Lifecycle = "experimental" | "beta" | "stable" | "deprecated";
export type ParityStatus = "conformant" | "pending" | "divergent" | "not-implemented";

export interface RegistryComponent {
  id: string;
  name: string;
  kind: string;
  lifecycle: Lifecycle;
  accessibility: { status: EvidenceStatus };
  implementations: Record<"react" | "angular" | "webComponent", { parity: ParityStatus }>;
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
  framework: "all" | "react" | "angular" | "webComponent";
  evidence: "all" | "needs-attention" | EvidenceStatus;
};

const countBy = <T extends string>(values: T[]): Record<T, number> =>
  values.reduce(
    (counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }),
    {} as Record<T, number>
  );

export function summarizeRegistry(registry: ComponentRegistry) {
  const components = registry.components;
  const framework = (name: "react" | "angular" | "webComponent") => {
    const parity = countBy(components.map((component) => component.implementations[name].parity));
    return {
      implemented: components.length - (parity["not-implemented"] ?? 0),
      conformant: parity.conformant ?? 0,
      parity
    };
  };

  return {
    total: components.length,
    lifecycle: countBy(components.map((component) => component.lifecycle)),
    accessibility: countBy(components.map((component) => component.accessibility.status)),
    storybook: countBy(components.map((component) => component.storybook.status)),
    tests: countBy(components.map((component) => component.tests.status)),
    conformance: countBy(components.map((component) => component.conformance.status)),
    frameworks: {
      react: framework("react"),
      angular: framework("angular"),
      webComponent: framework("webComponent")
    }
  };
}

export function filterComponents(components: RegistryComponent[], filters: DashboardFilters) {
  const query = filters.query.trim().toLocaleLowerCase();

  return components.filter((component) => {
    const matchesQuery =
      !query || component.name.toLocaleLowerCase().includes(query) || component.id.includes(query);
    const matchesLifecycle =
      filters.lifecycle === "all" || component.lifecycle === filters.lifecycle;
    const matchesFramework =
      filters.framework === "all" ||
      component.implementations[filters.framework].parity !== "not-implemented";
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

    return matchesQuery && matchesLifecycle && matchesFramework && matchesEvidence;
  });
}
