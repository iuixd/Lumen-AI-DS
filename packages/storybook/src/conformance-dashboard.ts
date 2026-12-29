export type EvidenceStatus = "pending" | "documented" | "verified";
export type AutomatedStatus = "pass" | "incomplete" | "not-tested" | "fail" | "not-applicable";
export type Lifecycle = "experimental" | "beta" | "stable" | "deprecated";

export interface EvidenceReference {
  path: string;
  status?: string;
}

/** Evidence as the registry records it. The dashboard must cope with a missing entry. */
export interface Evidence<Status extends string = EvidenceStatus> {
  status: Status;
  references?: EvidenceReference[];
}

export interface AutomatedEvidence extends Evidence<AutomatedStatus> {
  checks?: { id: string; result: string }[];
  notAutomated?: string[];
  notes?: string;
}

export interface RegistryComponent {
  id: string;
  name: string;
  kind: string;
  lifecycle: Lifecycle;
  accessibility?: Evidence;
  implementations?: { react?: { source?: string | null } };
  storybook?: Evidence;
  tests?: Evidence;
  conformance?: Evidence;
  automatedAccessibility?: AutomatedEvidence;
}

/**
 * The evidence columns of the component table, in order. Conformance comes
 * first, so a narrow pane that scrolls the table never hides it. A test fails when the
 * registry has evidence that is neither here nor in EVIDENCE_NOT_SHOWN.
 */
export const EVIDENCE_COLUMNS = [
  { key: "conformance", label: "Conformance" },
  { key: "accessibility", label: "A11y requirements" },
  { key: "automatedAccessibility", label: "Automated a11y" },
  { key: "storybook", label: "Storybook" },
  { key: "tests", label: "Tests" }
] as const;

export type EvidenceKey = (typeof EVIDENCE_COLUMNS)[number]["key"];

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

/** What a status means for the reader, whatever the registry calls it. */
export type Tone = "good" | "recorded" | "pending" | "fail" | "not-applicable";

const TONES: Record<string, Tone> = {
  verified: "good",
  pass: "good",
  documented: "recorded",
  pending: "pending",
  incomplete: "pending",
  "not-tested": "pending",
  missing: "pending",
  fail: "fail",
  "not-applicable": "not-applicable"
};

/** An unknown status counts as pending, so it is never read as a pass. */
export const toneOf = (status: string): Tone => TONES[status] ?? "pending";

/** The status of one kind of evidence; "missing" when the registry has none. */
export const statusOf = (component: RegistryComponent, key: EvidenceKey): string =>
  component[key]?.status ?? "missing";

const isGap = (status: string) => ["pending", "fail"].includes(toneOf(status));

/** Evidence exists, but the required manual test runs are not complete. */
export const awaitsManualTesting = (component: RegistryComponent) =>
  statusOf(component, "conformance") === "documented" &&
  toneOf(statusOf(component, "automatedAccessibility")) !== "fail";

export type EvidenceFilter =
  "all" | "needs-attention" | "awaiting-manual" | "automated-pass" | EvidenceStatus;

export type DashboardFilters = {
  query: string;
  lifecycle: Lifecycle | "all";
  evidence: EvidenceFilter;
};

export const NO_FILTERS: DashboardFilters = { query: "", lifecycle: "all", evidence: "all" };

export const hasFilters = (filters: DashboardFilters) =>
  filters.query.trim() !== "" || filters.lifecycle !== "all" || filters.evidence !== "all";

const countBy = (values: string[]): Record<string, number> =>
  values.reduce<Record<string, number>>(
    (counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }),
    {}
  );

export function summarizeRegistry(registry: ComponentRegistry) {
  const components = registry.components;
  const statuses = (key: EvidenceKey) => countBy(components.map((item) => statusOf(item, key)));
  return {
    total: components.length,
    lifecycle: countBy(components.map((component) => component.lifecycle ?? "missing")),
    accessibility: statuses("accessibility"),
    storybook: statuses("storybook"),
    tests: statuses("tests"),
    conformance: statuses("conformance"),
    automatedAccessibility: statuses("automatedAccessibility"),
    reactImplemented: components.filter((component) => component.implementations?.react?.source)
      .length
  };
}

export type RegistrySummary = ReturnType<typeof summarizeRegistry>;

export interface Segment {
  tone: Tone;
  count: number;
}

export interface ReadinessRow {
  key: string;
  label: string;
  /** What "done" means for this row, such as "pass" or "written". */
  verb: string;
  done: number;
  /** Components the row applies to; "not applicable" ones are not in it. */
  total: number;
  notApplicable: number;
  pending: number;
  failing: number;
  segments: Segment[];
}

const SEGMENT_ORDER: Tone[] = ["good", "recorded", "pending", "fail"];

export function toSegments(counts: Record<string, number>): Segment[] {
  const byTone = new Map<Tone, number>();
  for (const [status, count] of Object.entries(counts))
    byTone.set(toneOf(status), (byTone.get(toneOf(status)) ?? 0) + count);
  return SEGMENT_ORDER.map((tone) => ({ tone, count: byTone.get(tone) ?? 0 })).filter(
    ({ count }) => count > 0
  );
}

function readinessRow(
  key: string,
  label: string,
  verb: string,
  counts: Record<string, number>
): ReadinessRow {
  const segments = toSegments(counts);
  const count = (tone: Tone) => segments.find((segment) => segment.tone === tone)?.count ?? 0;
  const done = count("good") + count("recorded");
  return {
    key,
    label,
    verb,
    done,
    total: segments.reduce((sum, segment) => sum + segment.count, 0),
    notApplicable: counts["not-applicable"] ?? 0,
    pending: count("pending"),
    failing: count("fail"),
    segments
  };
}

/** The evidence rows beside the overall conformance figure. */
export function readinessRows(summary: RegistrySummary): ReadinessRow[] {
  return [
    readinessRow("accessibility", "Accessibility requirements", "written", summary.accessibility),
    readinessRow(
      "automatedAccessibility",
      "Automated accessibility",
      "pass",
      summary.automatedAccessibility
    ),
    readinessRow("react", "React implementation", "implemented", {
      verified: summary.reactImplemented,
      pending: summary.total - summary.reactImplemented
    }),
    readinessRow("storybook", "Storybook evidence", "verified", summary.storybook),
    readinessRow("tests", "Test evidence", "verified", summary.tests)
  ];
}

export interface AttentionItem {
  id: string;
  name: string;
  gaps: { key: EvidenceKey; label: string; status: string }[];
}

/** Components with pending, failing, or missing evidence; the worst first. */
export function attentionItems(components: RegistryComponent[]): AttentionItem[] {
  const failing = (item: AttentionItem) =>
    item.gaps.filter(({ status }) => toneOf(status) === "fail").length;
  return components
    .map((component) => ({
      id: component.id,
      name: component.name,
      gaps: EVIDENCE_COLUMNS.map(({ key, label }) => ({
        key,
        label,
        status: statusOf(component, key)
      })).filter(({ status }) => isGap(status))
    }))
    .filter(({ gaps }) => gaps.length > 0)
    .sort(
      (a, b) =>
        failing(b) - failing(a) || b.gaps.length - a.gaps.length || a.name.localeCompare(b.name)
    );
}

export function filterComponents(components: RegistryComponent[], filters: DashboardFilters) {
  const query = filters.query.trim().toLocaleLowerCase();

  return components.filter((component) => {
    const matchesQuery =
      !query || component.name.toLocaleLowerCase().includes(query) || component.id.includes(query);
    const matchesLifecycle =
      filters.lifecycle === "all" || component.lifecycle === filters.lifecycle;
    const statuses = EVIDENCE_COLUMNS.map(({ key }) => statusOf(component, key));
    const matchesEvidence =
      filters.evidence === "all" ||
      (filters.evidence === "needs-attention"
        ? statuses.some(isGap)
        : filters.evidence === "awaiting-manual"
          ? awaitsManualTesting(component)
          : filters.evidence === "automated-pass"
            ? statusOf(component, "automatedAccessibility") === "pass"
            : statuses.includes(filters.evidence));

    return matchesQuery && matchesLifecycle && matchesEvidence;
  });
}

export type SortKey = "name" | "lifecycle" | "gaps" | EvidenceKey;
export interface Sort {
  key: SortKey;
  direction: "ascending" | "descending";
}

const TONE_RANK: Record<Tone, number> = {
  fail: 0,
  pending: 1,
  recorded: 2,
  good: 3,
  "not-applicable": 4
};
const LIFECYCLES: string[] = ["experimental", "beta", "stable", "deprecated"];

/** Sorts a copy. Ascending puts the least ready first; equal rows stay in name order. */
export function sortComponents(components: RegistryComponent[], sort: Sort, locale?: string) {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const byName = (a: RegistryComponent, b: RegistryComponent) => collator.compare(a.name, b.name);
  const rank = (component: RegistryComponent) => {
    if (sort.key === "name") return 0;
    if (sort.key === "lifecycle") return LIFECYCLES.indexOf(component.lifecycle);
    if (sort.key === "gaps")
      return -EVIDENCE_COLUMNS.filter(({ key }) => isGap(statusOf(component, key))).length;
    return TONE_RANK[toneOf(statusOf(component, sort.key))];
  };
  const sign = sort.direction === "ascending" ? 1 : -1;
  return [...components].sort((a, b) =>
    sort.key === "name" ? sign * byName(a, b) : sign * (rank(a) - rank(b)) || byName(a, b)
  );
}

export type RegistryCheck =
  { ok: true; registry: ComponentRegistry } | { ok: false; problems: string[] };

/** Checks only what the page needs to render; the registry schema checks the rest. */
export function checkRegistry(data: unknown): RegistryCheck {
  const components = (data as Partial<ComponentRegistry> | null | undefined)?.components;
  if (!Array.isArray(components))
    return { ok: false, problems: ["The registry has no component list."] };
  if (components.length === 0) return { ok: false, problems: ["The component list is empty."] };

  const problems: string[] = [];
  const seen = new Set<string>();
  components.forEach((component: Partial<RegistryComponent> | null, index) => {
    if (typeof component?.id !== "string" || typeof component.name !== "string")
      problems.push(`Entry ${index + 1} has no ID or name.`);
    else if (seen.has(component.id)) problems.push(`The ID "${component.id}" is used twice.`);
    else seen.add(component.id);
  });
  return problems.length
    ? { ok: false, problems }
    : { ok: true, registry: data as ComponentRegistry };
}
