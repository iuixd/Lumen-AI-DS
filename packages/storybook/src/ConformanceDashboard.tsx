import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  AlertDescription,
  Button,
  CircleAlertIcon,
  InfoIcon,
  Input,
  SearchIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton
} from "@lumen/ui";
import registryJson from "../../ui/component-registry.json";
import {
  attentionItems,
  awaitsManualTesting,
  checkRegistry,
  filterComponents,
  hasFilters,
  NO_FILTERS,
  sortComponents,
  summarizeRegistry,
  type ComponentRegistry,
  type DashboardFilters,
  type EvidenceFilter,
  type Sort,
  type SortKey
} from "./conformance-dashboard";
import { EvidenceTable, rowButtonId } from "./conformance/EvidenceTable";
import { kpiData } from "./conformance/kpi-data";
import { KpiSection } from "./conformance/KpiSection";
import { NeedsAttention } from "./conformance/NeedsAttention";
import { ReadinessPanel } from "./conformance/ReadinessPanel";
import { humanize } from "./conformance/status";
import { useStoryLinks } from "./conformance/use-story-links";

const LIFECYCLE_OPTIONS: DashboardFilters["lifecycle"][] = [
  "all",
  "experimental",
  "beta",
  "stable",
  "deprecated"
];
const EVIDENCE_OPTIONS: { value: EvidenceFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "needs-attention", label: "Needs attention" },
  { value: "awaiting-manual", label: "Awaiting manual testing" },
  { value: "automated-pass", label: "Automated pass" },
  { value: "pending", label: "Pending" },
  { value: "documented", label: "Documented" },
  { value: "verified", label: "Verified" }
];

/** At least 3:1 against the page in both themes, unlike the components' default border. */
const CONTROL =
  "h-[var(--spacing-36)] rounded-[var(--radius-md)] border border-[var(--color-icon-secondary)] text-body-sm";

export interface ConformanceDashboardProps {
  /** Defaults to Lumen's component registry. Checked before use. */
  registry?: unknown;
  /** Defaults to the files in kpi/. Checked before use. */
  kpis?: unknown;
  /** Decides whether the last KPI record is out of date. Defaults to the current time. */
  now?: string;
  loading?: boolean;
  initialFilters?: Partial<DashboardFilters>;
  /** IDs of the components whose details start open. */
  initialExpanded?: string[];
  /** IDs of the KPIs whose details start open. */
  initialKpis?: string[];
  /** BCP 47 tag for dates, numbers, and sorting. Defaults to the browser's language. */
  locale?: string;
}

export function ConformanceDashboard({
  registry = registryJson,
  loading = false,
  ...options
}: ConformanceDashboardProps) {
  const checked = useMemo(() => checkRegistry(registry), [registry]);
  if (loading) return <LoadingPage />;
  if (!checked.ok) return <ErrorPage problems={checked.problems} />;
  return <Dashboard registry={checked.registry} {...options} />;
}

/** The outer element is the container that the `pane-*` variants measure. */
function Page({ children, meta, busy }: { children: ReactNode; meta?: ReactNode; busy?: boolean }) {
  return (
    <div className="min-h-dvh font-interface [container:pane/inline-size]">
      <main
        aria-busy={busy}
        // Page width: the one value here with no Lumen token yet.
        className="mx-auto flex w-full max-w-[calc(var(--page-width)+2*var(--page-gutter))] flex-col gap-[var(--spacing-32)] px-[var(--page-gutter)] py-[var(--spacing-24)] text-[var(--color-text-primary)] [--page-gutter:var(--spacing-16)] [--page-width:1240px] pane-tablet:[--page-gutter:var(--spacing-24)]"
      >
        <header className="flex flex-col gap-[var(--spacing-8)]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-[var(--spacing-24)] gap-y-[var(--spacing-4)]">
            <h1 className="lumen-page-title">Maturity and conformance</h1>
            {meta}
          </div>
          <p className="text-body-md text-[var(--color-text-muted)]">
            How ready each Lumen component is, from the evidence in the component registry.
          </p>
          <p className="flex items-start gap-[var(--spacing-8)] text-body-sm-w500">
            <InfoIcon
              aria-hidden
              className="mt-[var(--spacing-2)] size-[var(--spacing-18)] shrink-0"
            />
            Presence does not imply accessibility conformance or production readiness.
          </p>
        </header>
        {children}
      </main>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-[var(--spacing-12)]">
      <h2 id={id} className="text-headline-sm">
        {title}
      </h2>
      {children}
    </section>
  );
}

function LoadingPage() {
  return (
    <Page busy>
      <p role="status" className="sr-only">
        Loading the component registry.
      </p>
      <div aria-hidden className="flex flex-col gap-[var(--spacing-32)]">
        {["h-[var(--spacing-240)]", "h-[var(--spacing-224)]", "h-[var(--spacing-400)]"].map(
          (height) => (
            <Skeleton key={height} className={`${height} motion-reduce:animate-none`} />
          )
        )}
      </div>
    </Page>
  );
}

function ErrorPage({ problems }: { problems: string[] }) {
  return (
    <Page>
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden className="size-[var(--size-icon-sm)]" />
        <AlertDescription>
          <p className="font-semibold">The component registry could not be read.</p>
          <ul className="list-disc ps-[var(--spacing-20)]">
            {problems.slice(0, 5).map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
          <p>
            Run <code className="font-mono">pnpm registry:build</code>, then build Storybook again.
          </p>
        </AlertDescription>
      </Alert>
    </Page>
  );
}

function Dashboard({
  registry,
  kpis = kpiData,
  now,
  initialFilters,
  initialExpanded = [],
  initialKpis,
  locale
}: { registry: ComponentRegistry } & Omit<ConformanceDashboardProps, "registry" | "loading">) {
  const [filters, setFilters] = useState<DashboardFilters>({ ...NO_FILTERS, ...initialFilters });
  const [sort, setSort] = useState<Sort>({ key: "name", direction: "ascending" });
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set(initialExpanded));
  // Where focus goes once the table has rendered the row or the results.
  const [target, setTarget] = useState<{ row: string } | { table: true } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const storyLinks = useStoryLinks();
  const today = useMemo(() => (now ? new Date(now) : new Date()), [now]);

  const summary = useMemo(() => summarizeRegistry(registry), [registry]);
  const attention = useMemo(() => attentionItems(registry.components), [registry]);
  const awaitingManual = useMemo(
    () => registry.components.filter(awaitsManualTesting).length,
    [registry]
  );
  const components = useMemo(
    () => sortComponents(filterComponents(registry.components, filters), sort, locale),
    [registry, filters, sort, locale]
  );
  const formatNumber = useMemo(() => {
    const format = new Intl.NumberFormat(locale);
    return (value: number) => format.format(value);
  }, [locale]);

  useEffect(() => {
    if (!target) return;
    const element =
      "row" in target ? document.getElementById(rowButtonId(target.row)) : tableRef.current;
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: "row" in target ? "center" : "start" });
    setTarget(null);
  }, [target]);

  const setFilter = <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const clearFilters = () => {
    setFilters(NO_FILTERS);
    // The button that was pressed is about to disappear.
    searchRef.current?.focus();
  };
  const showInTable = (evidence: EvidenceFilter) => {
    setFilters({ ...NO_FILTERS, evidence });
    setTarget({ table: true });
  };
  const openRow = (id: string) => {
    if (!components.some((component) => component.id === id)) setFilters(NO_FILTERS);
    setExpanded((current) => new Set(current).add(id));
    setTarget({ row: id });
  };
  const toggleRow = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const sortBy = (key: SortKey) =>
    setSort((current) => ({
      key,
      direction:
        current.key === key && current.direction === "ascending" ? "descending" : "ascending"
    }));

  const lifecycles = Object.entries(summary.lifecycle);
  const oneLifecycle = lifecycles.length === 1;
  const lifecycleText = oneLifecycle
    ? `all ${humanize(lifecycles[0][0])}`
    : lifecycles.map(([name, count]) => `${formatNumber(count)} ${humanize(name)}`).join(", ");

  return (
    <Page
      meta={
        <p className="flex flex-wrap gap-x-[var(--spacing-16)] text-body-xs tabular-nums text-[var(--color-text-muted)]">
          <span>Registry {registry.registryVersion ?? "version not recorded"}</span>
          <span>
            <GeneratedDate value={registry.generatedAt} locale={locale} />
          </span>
        </p>
      }
    >
      <Section id="readiness" title="Readiness">
        <p className="-mt-[var(--spacing-8)] text-body-sm tabular-nums text-[var(--color-text-muted)]">
          {formatNumber(summary.total)} components, {lifecycleText}
        </p>
        <ReadinessPanel summary={summary} formatNumber={formatNumber} />
      </Section>

      <Section id="needs-attention" title="Needs attention">
        <NeedsAttention
          items={attention}
          awaitingManual={awaitingManual}
          formatNumber={formatNumber}
          rowHref={(id) => `#${rowButtonId(id)}`}
          onOpen={openRow}
          onShowAwaiting={() => showInTable("awaiting-manual")}
          onShowAll={() => showInTable("needs-attention")}
        />
      </Section>

      <Section id="weekly-kpis" title="Weekly KPIs">
        <KpiSection data={kpis} now={today} initialExpanded={initialKpis} locale={locale} />
      </Section>

      <Section id="component-evidence" title="Component evidence">
        <div className="flex flex-wrap items-center gap-[var(--spacing-8)]">
          <div className="relative min-w-[var(--spacing-224)] flex-1 pane-tablet:max-w-[var(--spacing-360)]">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute inset-y-0 start-[var(--spacing-10)] my-auto size-[var(--size-icon-sm)] text-[var(--color-icon-secondary)]"
            />
            <Input
              ref={searchRef}
              type="search"
              size="sm"
              aria-label="Search components"
              placeholder="Name or registry ID"
              value={filters.query}
              onChange={(event) => setFilter("query", event.target.value)}
              className={`${CONTROL} ps-[var(--spacing-34)]`}
            />
          </div>
          <FilterSelect
            label="Lifecycle"
            value={filters.lifecycle}
            options={LIFECYCLE_OPTIONS.map((value) => ({ value, label: humanize(value) }))}
            onChange={(value) => setFilter("lifecycle", value)}
          />
          <FilterSelect
            label="Evidence"
            value={filters.evidence}
            options={EVIDENCE_OPTIONS}
            onChange={(value) => setFilter("evidence", value)}
          />
          {hasFilters(filters) && (
            <Button variant="ghost" className="h-[var(--spacing-36)]" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          <p
            role="status"
            className="ms-auto text-body-sm tabular-nums text-[var(--color-text-muted)]"
          >
            {hasFilters(filters)
              ? `${formatNumber(components.length)} of ${formatNumber(summary.total)} components`
              : `${formatNumber(summary.total)} components`}
          </p>
        </div>
        <EvidenceTable
          ref={tableRef}
          components={components}
          showLifecycle={!oneLifecycle}
          sort={sort}
          onSort={sortBy}
          expanded={expanded}
          onToggle={toggleRow}
          onClearFilters={clearFilters}
          storyLinks={storyLinks}
        />
        <StatusGuide />
      </Section>
    </Page>
  );
}

function GeneratedDate({ value, locale }: { value?: string | null; locale?: string }) {
  const date = new Date(value ?? "");
  if (!value || Number.isNaN(date.getTime())) return <>Date not recorded</>;
  return (
    <>
      Generated{" "}
      <time dateTime={value}>
        {/* The registry stores a calendar day, so the time zone must not move it. */}
        {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(date)}
      </time>
    </>
  );
}

function FilterSelect<Value extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as Value)}>
      <SelectTrigger
        aria-label={`${label} filter`}
        className={`${CONTROL} w-auto gap-[var(--spacing-8)] focus:ring-0 focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]`}
      >
        <span>
          <span className="text-[var(--color-text-muted)]">{label}: </span>
          <SelectValue />
        </span>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const DEFINITIONS = [
  ["Pending", "No evidence yet. It is neither a pass nor a failure."],
  ["Documented", "Some evidence exists, but it is not complete."],
  ["Verified", "The registry references executed evidence for this column."],
  [
    "Pass",
    "The accessibility scan is clean, and every automated keyboard, role, name, and state check passes. No screen reader was used, so it is not a conformance claim."
  ],
  [
    "Scan only",
    "The accessibility scan is clean, but the keyboard checks do not cover the component."
  ],
  ["Not applicable", "Data with no user interface, so it is not counted in the total."]
];

function StatusGuide() {
  return (
    <details className="text-body-sm">
      <summary className="w-fit cursor-pointer rounded-[var(--radius-sm)] py-[var(--spacing-4)] text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]">
        What the statuses mean
      </summary>
      <dl className="grid gap-x-[var(--spacing-24)] gap-y-[var(--spacing-12)] pt-[var(--spacing-12)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-3">
        {DEFINITIONS.map(([term, text]) => (
          <div key={term}>
            <dt className="font-semibold">{term}</dt>
            <dd className="text-[var(--color-text-muted)]">{text}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
