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
import registryJson from "../../ui/component-registry.json";
import {
  EVIDENCE_COLUMNS,
  filterComponents,
  summarizeRegistry,
  type ComponentRegistry,
  type DashboardFilters,
  type AutomatedStatus,
  type EvidenceStatus
} from "./conformance-dashboard";

const registry = registryJson as ComponentRegistry;
const summary = summarizeRegistry(registry);

const label: Record<string, string> = {
  "needs-attention": "Needs attention",
  "automated-pass": "Automated pass",
  incomplete: "Scan only",
  "not-tested": "Not tested",
  "not-applicable": "Not applicable"
};

function humanize(value: string) {
  return label[value] ?? `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function statusTone(status: EvidenceStatus | AutomatedStatus | string) {
  if (status === "verified" || status === "pass") return "success" as const;
  if (status === "pending" || status === "not-tested") return "warning" as const;
  if (status === "fail") return "error" as const;
  return "gray" as const;
}

function Status({ value }: { value: EvidenceStatus | string }) {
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
          A registry-derived view of React implementation coverage and available evidence. Presence
          does not imply accessibility conformance or production readiness.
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
            title="Accessibility requirements"
            value={`${summary.total - (summary.accessibility.pending ?? 0)} of ${summary.total} written`}
            detail={`${summary.accessibility.pending ?? 0} pending; not a test result`}
          />
          <MetricCard
            title="Automated accessibility"
            value={`${summary.automatedAccessibility.pass ?? 0} of ${summary.total - (summary.automatedAccessibility["not-applicable"] ?? 0)} pass`}
            detail={`${summary.automatedAccessibility.incomplete ?? 0} scan only; ${summary.automatedAccessibility["not-tested"] ?? 0} not tested; ${summary.automatedAccessibility.fail ?? 0} fail; ${summary.automatedAccessibility["not-applicable"] ?? 0} not applicable`}
          />
          <MetricCard
            title="Overall conformance"
            value={`${summary.conformance.verified ?? 0} verified`}
            detail={`${summary.conformance.documented ?? 0} documented; ${summary.conformance.pending ?? 0} pending`}
          />
          <MetricCard
            title="React implementation"
            value={`${summary.reactImplemented} of ${summary.total}`}
            detail="Lumen's only framework; source resolved from the registry"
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
        <div className="grid gap-[var(--spacing-12)] tablet:grid-cols-3">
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
            label="Evidence"
            value={filters.evidence}
            options={[
              "all",
              "needs-attention",
              "automated-pass",
              "pending",
              "documented",
              "verified"
            ]}
            onChange={(value) => setFilter("evidence", value as DashboardFilters["evidence"])}
          />
        </div>
        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-background-primary)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-foreground">Component</TableHead>
                <TableHead className="text-foreground">Lifecycle</TableHead>
                {EVIDENCE_COLUMNS.map(({ key, label: heading }) => (
                  <TableHead key={key} className="whitespace-nowrap text-foreground">
                    {heading}
                  </TableHead>
                ))}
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
                  {EVIDENCE_COLUMNS.map(({ key }) => (
                    <TableCell key={key} className="whitespace-nowrap">
                      <Status value={component[key].status} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {components.length === 0 && (
                <TableRow>
                  <TableCell colSpan={EVIDENCE_COLUMNS.length + 2} className="text-center">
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
          <Definition term="Pass (Automated a11y)">
            The accessibility scan is clean, and every automated keyboard, role, name, and state
            check passes. It is not a conformance claim: no screen reader was used.
          </Definition>
          <Definition term="Scan only (Automated a11y)">
            The accessibility scan is clean, but the keyboard checks do not cover the component yet.
          </Definition>
          <Definition term="Not applicable (Automated a11y)">
            The entry is data with no user interface, so it is not counted in the total.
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
