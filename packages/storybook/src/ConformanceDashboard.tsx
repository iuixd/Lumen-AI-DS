import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@lumen/ui";
import registryJson from "../../../registry/component-registry.json";
import {
  filterComponents,
  summarizeRegistry,
  type ComponentRegistry,
  type DashboardFilters,
  type EvidenceStatus,
  type ParityStatus
} from "./conformance-dashboard";

const registry = registryJson as ComponentRegistry;
const summary = summarizeRegistry(registry);

const label: Record<string, string> = {
  webComponent: "Web Components",
  "not-implemented": "Not implemented",
  "needs-attention": "Needs attention"
};

function humanize(value: string) {
  return label[value] ?? `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function statusTone(status: EvidenceStatus | ParityStatus | string) {
  if (status === "verified" || status === "conformant") return "success" as const;
  if (status === "divergent") return "error" as const;
  if (status === "pending") return "warning" as const;
  return "gray" as const;
}

function Status({ value }: { value: EvidenceStatus | ParityStatus | string }) {
  return <Badge status={statusTone(value)}>{humanize(value)}</Badge>;
}

function MetricCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <Card>
      <CardHeader className="pb-[var(--spacing-8)]">
        <CardDescription className="text-foreground">{title}</CardDescription>
        <CardTitle className="font-interface text-heading-lg">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-body-sm text-[var(--color-text-secondary)]">
        {detail}
      </CardContent>
    </Card>
  );
}

const initialFilters: DashboardFilters = {
  query: "",
  lifecycle: "all",
  framework: "all",
  evidence: "all"
};

export function ConformanceDashboard() {
  const [filters, setFilters] = useState(initialFilters);
  const components = useMemo(() => filterComponents(registry.components, filters), [filters]);
  const setFilter = <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  return (
    <main className="mx-auto flex max-w-[var(--container-7xl)] flex-col gap-[var(--spacing-24)] font-interface text-[var(--color-text-primary)]">
      <header className="flex flex-col gap-[var(--spacing-8)]">
        <div className="flex flex-wrap items-center gap-[var(--spacing-8)]">
          <Badge status="light-blue">Registry {registry.registryVersion}</Badge>
          <span className="text-body-sm text-[var(--color-text-secondary)]">
            Generated {registry.generatedAt}
          </span>
        </div>
        <h1 className="text-heading-2xl">Maturity and conformance</h1>
        <p className="max-w-[var(--container-3xl)] text-body-md text-[var(--color-text-secondary)]">
          A registry-derived view of implementation coverage and available evidence. Presence does
          not imply parity, accessibility conformance, or production readiness.
        </p>
      </header>

      <section
        aria-labelledby="readiness-summary"
        className="flex flex-col gap-[var(--spacing-12)]"
      >
        <h2 id="readiness-summary" className="text-heading-lg">
          Readiness summary
        </h2>
        <div className="grid gap-[var(--spacing-12)] tablet:grid-cols-2 desktop:grid-cols-3">
          <MetricCard
            title="Component families"
            value={`${summary.total}`}
            detail={`${summary.lifecycle.experimental ?? 0} Experimental; 0 Stable`}
          />
          <MetricCard
            title="Accessibility evidence"
            value={`${summary.accessibility.verified ?? 0} verified`}
            detail={`${summary.accessibility.documented ?? 0} documented; ${summary.accessibility.pending ?? 0} pending`}
          />
          <MetricCard
            title="Overall conformance"
            value={`${summary.conformance.verified ?? 0} verified`}
            detail={`${summary.conformance.pending ?? 0} pending`}
          />
          <MetricCard
            title="React implementation"
            value={`${summary.frameworks.react.implemented} of ${summary.total}`}
            detail={`${summary.frameworks.react.conformant} marked conformant`}
          />
          <MetricCard
            title="Angular implementation"
            value={`${summary.frameworks.angular.implemented} of ${summary.total}`}
            detail={`${summary.frameworks.angular.conformant} marked conformant`}
          />
          <MetricCard
            title="Web Component implementation"
            value={`${summary.frameworks.webComponent.implemented} of ${summary.total}`}
            detail={`${summary.frameworks.webComponent.conformant} marked conformant`}
          />
          <MetricCard
            title="Storybook evidence"
            value={`${summary.storybook.verified ?? 0} of ${summary.total}`}
            detail={`${summary.storybook.pending ?? 0} pending`}
          />
          <MetricCard
            title="Test evidence"
            value={`${summary.tests.verified ?? 0} of ${summary.total}`}
            detail={`${summary.tests.pending ?? 0} pending`}
          />
        </div>
      </section>

      <section
        aria-labelledby="component-evidence"
        className="flex flex-col gap-[var(--spacing-12)]"
      >
        <div>
          <h2 id="component-evidence" className="text-heading-lg">
            Component evidence
          </h2>
          <p aria-live="polite" className="text-body-sm text-[var(--color-text-secondary)]">
            Showing {components.length} of {summary.total} component families.
          </p>
        </div>
        <div className="grid gap-[var(--spacing-12)] tablet:grid-cols-2 desktop:grid-cols-4">
          <label
            htmlFor="conformance-search"
            className="flex flex-col gap-[var(--spacing-6)] text-label-md"
          >
            Search
            <Input
              id="conformance-search"
              aria-label="Search components"
              placeholder="Name or registry ID"
              value={filters.query}
              onChange={(event) => setFilter("query", event.target.value)}
            />
          </label>
          <Filter
            label="Lifecycle"
            value={filters.lifecycle}
            options={["all", "experimental", "beta", "stable", "deprecated"]}
            onChange={(value) => setFilter("lifecycle", value as DashboardFilters["lifecycle"])}
          />
          <Filter
            label="Framework"
            value={filters.framework}
            options={["all", "react", "angular", "webComponent"]}
            onChange={(value) => setFilter("framework", value as DashboardFilters["framework"])}
          />
          <Filter
            label="Evidence"
            value={filters.evidence}
            options={["all", "needs-attention", "pending", "documented", "verified"]}
            onChange={(value) => setFilter("evidence", value as DashboardFilters["evidence"])}
          />
        </div>
        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-background-primary)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-foreground">Component</TableHead>
                <TableHead className="text-foreground">Lifecycle</TableHead>
                <TableHead className="text-foreground">Accessibility</TableHead>
                <TableHead className="text-foreground">React</TableHead>
                <TableHead className="text-foreground">Angular</TableHead>
                <TableHead className="text-foreground">Web Components</TableHead>
                <TableHead className="text-foreground">Storybook</TableHead>
                <TableHead className="text-foreground">Tests</TableHead>
                <TableHead className="text-foreground">Conformance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {components.map((component) => (
                <TableRow key={component.id}>
                  <TableCell>
                    <strong className="block">{component.name}</strong>
                    <span className="text-body-xs text-[var(--color-text-secondary)]">
                      {component.id}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Status value={component.lifecycle} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.accessibility.status} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.implementations.react.parity} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.implementations.angular.parity} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.implementations.webComponent.parity} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.storybook.status} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.tests.status} />
                  </TableCell>
                  <TableCell>
                    <Status value={component.conformance.status} />
                  </TableCell>
                </TableRow>
              ))}
              {components.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center">
                    No component families match these filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <section
        aria-labelledby="status-definitions"
        className="flex flex-col gap-[var(--spacing-12)]"
      >
        <h2 id="status-definitions" className="text-heading-lg">
          How to read these statuses
        </h2>
        <dl className="grid gap-[var(--spacing-12)] tablet:grid-cols-2">
          <Definition term="Pending">
            Evidence has not been established. It is not a pass or a failure.
          </Definition>
          <Definition term="Documented">
            A component-specific contract exists; execution evidence is not yet verified.
          </Definition>
          <Definition term="Verified">
            The registry references executed evidence for this dimension.
          </Definition>
          <Definition term="Conformant">
            The framework implementation matches the reviewed shared contract.
          </Definition>
          <Definition term="Not implemented">
            The framework package does not ship this component family.
          </Definition>
        </dl>
      </section>
    </main>
  );
}

function Filter({
  label: filterLabel,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-[var(--spacing-6)] text-label-md">
      {filterLabel}
      <select
        className="h-[var(--control-height-md)] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-background-primary)] px-[var(--spacing-12)] text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {humanize(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Definition({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] p-[var(--spacing-16)]">
      <dt className="font-semibold">{term}</dt>
      <dd className="mt-[var(--spacing-4)] text-body-sm text-[var(--color-text-secondary)]">
        {children}
      </dd>
    </div>
  );
}
