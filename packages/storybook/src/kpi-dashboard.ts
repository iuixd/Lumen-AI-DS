/** What the "Weekly KPIs" section shows, worked out from kpi/definitions.json and kpi/records/. */

const DAY = 86_400_000;
/** The same limit as `pnpm kpi`; a test compares the two. */
const MAX_AGE_DAYS = 7;
const REPOSITORY = "https://github.com/iuixd/Lumen-AI-DS";

export type KpiEvidence = { file: string } | { workflow: string };

export interface KpiDefinition {
  id: string;
  version: number;
  name: string;
  meaning: string;
  calculation: string;
  source: string;
  evidence: KpiEvidence;
  /** Only for a KPI whose records list the parts of the value. */
  breakdown?: { part: string; unit: string };
  limits: string;
  better: "higher" | "lower";
  /** A percentage for a KPI that has a total, otherwise a count. */
  target: number | null;
  owner: string | null;
}

export interface KpiResult {
  definitionVersion: number;
  status: "automatic" | "estimated" | "missing";
  value: number | null;
  of?: number;
  scope?: string;
  /** What the value is made of. Records before schema 1.1.0 do not have it. */
  parts?: { file: string; value: number }[];
  period?: { from: string; to: string };
  reason?: string;
}

export interface KpiRecord {
  schemaVersion: string;
  week: string;
  collectedAt: string;
  commit: string;
  packages: Record<string, string>;
  values: Record<string, KpiResult>;
}

/** The KPI that is measured when Storybook is built, and not only once a week. */
export const READING_KPI = "agent-reading";

/** Something an assistant could skip. The list is in kpi/reading-savings.json. */
export interface Saving {
  id: string;
  file: string;
  action: string;
  reason: string;
  value: number;
  /** Runs the change. Without it, the page links to the first section. */
  command?: string;
  sections?: string[];
}

/** What scripts/agent-reading.mjs prints. It is not a weekly record. */
export interface CurrentReading {
  measuredAt: string;
  commit: string;
  result: KpiResult;
  savings: Saving[];
  products: ProductExample[];
}

/** The tokens to look up the parts of one screen, from the files and with the command. */
export interface ProductExample {
  screen: string;
  names: string[];
  files: number;
  lookup: number;
}

export interface KpiData {
  definitions: { schemaVersion: string; kpis: KpiDefinition[] };
  records: KpiRecord[];
  /** Left out when nothing was measured, for example in most stories. */
  current?: CurrentReading | { problem: string };
}

export type KpiCheck =
  | {
      ok: true;
      definitions: KpiDefinition[];
      records: KpiRecord[];
      current: CurrentReading | null;
      /** Why there is no current value, when there should be one. */
      currentProblem: string | null;
    }
  | { ok: false; problem: string };

/** A broken measurement must not hide the records, so it becomes a problem to show. */
function checkCurrent(
  current: KpiData["current"]
): Pick<KpiCheck & { ok: true }, "current" | "currentProblem"> {
  if (!current) return { current: null, currentProblem: null };
  if ("problem" in current) return { current: null, currentProblem: current.problem };
  const complete =
    typeof current.commit === "string" &&
    !Number.isNaN(Date.parse(current.measuredAt)) &&
    typeof current.result?.value === "number" &&
    Array.isArray(current.savings) &&
    Array.isArray(current.products);
  return complete
    ? { current, currentProblem: null }
    : { current: null, currentProblem: "The measurement is not complete." };
}

/** Checks only what the page needs to render, and puts the oldest record first. */
export function checkKpis(data: unknown): KpiCheck {
  const { definitions, records, current } = (data ?? {}) as Partial<KpiData>;
  if (!Array.isArray(definitions?.kpis) || definitions.kpis.length === 0)
    return { ok: false, problem: "kpi/definitions.json lists no KPIs." };
  if (!Array.isArray(records)) return { ok: false, problem: "The weekly records are not a list." };
  const broken = records.find(
    (record) =>
      typeof record?.week !== "string" ||
      typeof record.commit !== "string" ||
      Number.isNaN(Date.parse(record.collectedAt)) ||
      typeof record.values !== "object" ||
      record.values === null
  );
  if (broken !== undefined)
    return {
      ok: false,
      problem: `The record ${broken?.week ?? "without a week"} is not complete.`
    };
  return {
    ok: true,
    definitions: definitions.kpis,
    records: [...records].sort((a, b) => a.week.localeCompare(b.week)),
    ...checkCurrent(current)
  };
}

/** The number to compare: a percentage when the KPI has a total. Null when there is no data. */
export const measureOf = (result: KpiResult): number | null =>
  result.status === "missing" || result.value === null
    ? null
    : result.of === undefined
      ? result.value
      : (result.value / result.of) * 100;

export interface HistoryEntry {
  record: KpiRecord;
  result: KpiResult;
  /** Null when there is no data or it was measured in another way. Never zero for those. */
  measure: number | null;
  /** False when the calculation was not the one behind the latest value. */
  comparable: boolean;
}

export type TargetState = "none" | "met" | "not-met" | "unknown";

export interface KpiChange {
  /** Percentage points for a KPI with a total, otherwise a count. */
  difference: number;
  /** Relative change of a count. Null for percentages, and when the earlier value was zero. */
  percent: number | null;
  direction: "better" | "worse" | "same";
  since: HistoryEntry;
}

export interface KpiRow {
  definition: KpiDefinition;
  latest: KpiResult;
  /** When and at which commit the latest value was measured. */
  measured: { at: string; commit: string };
  /** The latest value was measured for this page and is in no weekly record. */
  isCurrent: boolean;
  isShare: boolean;
  target: TargetState;
  /** The latest value was measured before the definition changed. */
  outdatedDefinition: boolean;
  /** Oldest first. Records from before the KPI existed are left out. */
  history: HistoryEntry[];
  /** The first comparable value. */
  baseline: HistoryEntry | null;
  /** The last comparable value before the latest one. */
  previous: HistoryEntry | null;
  change: KpiChange | null;
}

function kpiRow(
  definition: KpiDefinition,
  records: KpiRecord[],
  current: CurrentReading | null
): KpiRow {
  const last = records[records.length - 1];
  const latest: KpiResult = current?.result ??
    last.values[definition.id] ?? {
      definitionVersion: definition.version,
      status: "missing",
      value: null,
      reason: "The latest record was saved before this KPI was added."
    };
  const history = records.flatMap((record): HistoryEntry[] => {
    const result = record.values[definition.id];
    if (!result) return [];
    const comparable = result.definitionVersion === latest.definitionVersion;
    return [{ record, result, comparable, measure: comparable ? measureOf(result) : null }];
  });
  const measured = history.filter(({ measure }) => measure !== null);
  const earlier = current ? measured : measured.filter(({ record }) => record !== last);
  const previous = earlier[earlier.length - 1] ?? null;
  const measure = measureOf(latest);
  const isShare = (measured[measured.length - 1]?.result ?? latest).of !== undefined;
  const outdatedDefinition = latest.definitionVersion !== definition.version;

  let change: KpiChange | null = null;
  if (previous?.measure != null && measure !== null) {
    const difference = measure - previous.measure;
    change = {
      difference,
      percent: isShare || previous.measure === 0 ? null : (difference / previous.measure) * 100,
      direction:
        difference === 0
          ? "same"
          : difference > 0 === (definition.better === "higher")
            ? "better"
            : "worse",
      since: previous
    };
  }

  const { target } = definition;
  return {
    definition,
    latest,
    measured: current
      ? { at: current.measuredAt, commit: current.commit }
      : { at: last.collectedAt, commit: last.commit },
    isCurrent: current !== null,
    isShare,
    outdatedDefinition,
    target:
      target === null
        ? "none"
        : measure === null || outdatedDefinition
          ? "unknown"
          : (definition.better === "higher" ? measure >= target : measure <= target)
            ? "met"
            : "not-met",
    history,
    baseline: measured[0] ?? null,
    previous,
    change
  };
}

export interface Breakdown {
  /** Largest first. */
  parts: {
    file: string;
    value: number;
    /** Percentage of all parts together. */
    share: number;
    /** Null when the part is new. Undefined when there is nothing to compare with. */
    difference?: number | null;
  }[];
  /** Parts of the previous value that are gone, so the difference in the total adds up. */
  removed: { file: string; value: number }[];
  /** The previous value, when it has parts too. */
  since: HistoryEntry | null;
}

/** Null when the latest record does not say what the value is made of. */
export function breakdownOf({ latest, previous }: KpiRow): Breakdown | null {
  if (!latest.parts?.length) return null;
  const total = latest.parts.reduce((sum, { value }) => sum + value, 0);
  const before = previous?.result.parts;
  const earlier = new Map(before?.map(({ file, value }) => [file, value]));
  const files = new Set(latest.parts.map(({ file }) => file));
  return {
    parts: [...latest.parts]
      .sort((a, b) => b.value - a.value)
      .map(({ file, value }) => {
        const old = earlier.get(file);
        return {
          file,
          value,
          share: total === 0 ? 0 : (value / total) * 100,
          difference: before && (old === undefined ? null : value - old)
        };
      }),
    removed: before?.filter(({ file }) => !files.has(file)) ?? [],
    since: before ? previous : null
  };
}

export type GoalPointKind = "possible" | "now" | "goal" | "last";

export interface GoalView {
  /** Distance between the latest value and the target. Null when it cannot be told. */
  distance: { amount: number; side: "below" | "above" | "at" } | null;
  /** Lowest first. `at` is the place on the bar and `label` that of its label, in percent. */
  points: { kind: GoalPointKind; measure: number; at: number; label: number }[];
  /** The bar up to what is needed, and the part that could be skipped, in percent. */
  needed: number;
  skippable: number;
}

/** Labels closer than this share of the bar would touch. */
const LABEL_GAP = 7.2;
const LABEL_EDGE = 3;

/** Moves labels apart, keeps their order, and keeps them beside the bar. */
export function spreadLabels(places: number[]): number[] {
  const spread: number[] = [];
  for (const place of places)
    spread.push(Math.max(place, LABEL_EDGE, (spread[spread.length - 1] ?? -Infinity) + LABEL_GAP));
  let limit = 100 - LABEL_EDGE;
  for (let index = spread.length - 1; index >= 0; index--) {
    spread[index] = Math.min(spread[index], limit);
    limit = spread[index] - LABEL_GAP;
  }
  return spread;
}

export const totalSaving = (savings: Saving[]) =>
  savings.reduce((sum, { value }) => sum + value, 0);

/** Where the latest value, the target, and the previous value are on one bar. */
export function goalView(row: KpiRow, savings: Saving[] = []): GoalView {
  const { definition, latest, previous, isShare, outdatedDefinition } = row;
  const now = measureOf(latest);
  const { target } = definition;
  const skip = now === null ? 0 : Math.min(totalSaving(savings), now);
  const found: [GoalPointKind, number | null | undefined][] = [
    ["possible", skip > 0 && now !== null ? now - skip : null],
    ["now", now],
    ["goal", target],
    ["last", previous?.measure]
  ];
  const points = found
    .flatMap(([kind, measure]) => (measure == null ? [] : [{ kind, measure }]))
    .sort((a, b) => a.measure - b.measure);
  // A percentage ends at 100. A count ends a little after its highest point.
  const end = isShare ? 100 : Math.max(0, ...points.map(({ measure }) => measure)) * 1.026 || 1;
  const place = (measure: number) => Math.min((measure / end) * 100, 100);
  const labels = spreadLabels(points.map(({ measure }) => place(measure)));
  const difference = now === null || target === null || outdatedDefinition ? null : now - target;
  return {
    distance:
      difference === null
        ? null
        : {
            amount: Math.abs(difference),
            side: difference === 0 ? "at" : difference < 0 ? "below" : "above"
          },
    points: points.map((point, index) => ({
      ...point,
      at: place(point.measure),
      label: labels[index]
    })),
    needed: now === null ? 0 : place(now - skip),
    skippable: place(skip)
  };
}

/** The address of a heading on GitHub. */
const anchor = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

export const fileUrl = (commit: string, file: string, heading?: string) =>
  `${REPOSITORY}/blob/${commit}/${file}${heading ? `#${anchor(heading)}` : ""}`;

export const commitUrl = (commit: string) => `${REPOSITORY}/commit/${commit}`;

export interface KpiOverview {
  latest: KpiRecord;
  rows: KpiRow[];
  ageInDays: number;
  outOfDate: boolean;
  /** The first day of the next week, when the next record can be saved. */
  nextRecordFrom: Date;
  withoutTarget: number;
  withoutOwner: number;
  missing: number;
}

/** Null when no record is saved yet. `records` must be in order, as checkKpis returns them. */
export function kpiOverview(
  definitions: KpiDefinition[],
  records: KpiRecord[],
  now: Date,
  current: CurrentReading | null = null
): KpiOverview | null {
  const latest = records[records.length - 1];
  if (!latest) return null;
  const collected = new Date(latest.collectedAt);
  const ageInDays = Math.floor((now.getTime() - collected.getTime()) / DAY);
  const rows = definitions.map((definition) =>
    kpiRow(definition, records, definition.id === READING_KPI ? current : null)
  );
  return {
    latest,
    rows,
    ageInDays,
    outOfDate: ageInDays > MAX_AGE_DAYS,
    nextRecordFrom: new Date(
      Date.UTC(
        collected.getUTCFullYear(),
        collected.getUTCMonth(),
        collected.getUTCDate() + 7 - ((collected.getUTCDay() + 6) % 7)
      )
    ),
    withoutTarget: definitions.filter(({ target }) => target === null).length,
    withoutOwner: definitions.filter(({ owner }) => !owner).length,
    missing: rows.filter(({ latest: result }) => result.status === "missing").length
  };
}

export const recordUrl = ({ week }: KpiRecord) =>
  `${REPOSITORY}/blob/main/kpi/records/${week}.json`;

/** The evidence as it was when the value was measured, not as it is now. */
export function evidenceUrl(
  evidence: KpiEvidence,
  { commit }: { commit: string },
  result: KpiResult
) {
  if ("file" in evidence) return fileUrl(commit, evidence.file);
  const created = result.period && `created:${result.period.from}..${result.period.to}`;
  return `${REPOSITORY}/actions/workflows/${evidence.workflow}${created ? `?query=${encodeURIComponent(created)}` : ""}`;
}

const CSV_COLUMNS = [
  "week",
  "collected_at",
  "commit",
  "kpi_id",
  "kpi_name",
  "definition_version",
  "status",
  "value",
  "total",
  "percent",
  "scope",
  "period_from",
  "period_to",
  "missing_reason",
  "current_target",
  "current_owner",
  "evidence"
];

const csvCell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** One line for each KPI and week. A missing value is an empty cell, never zero. */
export function toCsv(definitions: KpiDefinition[], records: KpiRecord[]) {
  const lines = records.flatMap((record) =>
    definitions.flatMap((definition) => {
      const result = record.values[definition.id];
      if (!result) return [];
      const measure = measureOf(result);
      return [
        [
          record.week,
          record.collectedAt,
          record.commit,
          definition.id,
          definition.name,
          result.definitionVersion,
          result.status,
          result.value,
          result.of,
          result.of === undefined || measure === null ? null : measure.toFixed(1),
          result.scope,
          result.period?.from,
          result.period?.to,
          result.reason,
          definition.target,
          definition.owner,
          evidenceUrl(definition.evidence, record, result)
        ]
      ];
    })
  );
  return [CSV_COLUMNS, ...lines].map((line) => `${line.map(csvCell).join(",")}\r\n`).join("");
}

/** The definitions and records exactly as they are stored. */
export const toJson = (definitions: KpiDefinition[], records: KpiRecord[]) =>
  `${JSON.stringify({ definitions, records }, null, 2)}\n`;

export interface TrendPoint {
  x: number;
  y: number;
}

export interface Trend {
  /** One line for each run of records without a gap, so a gap is never drawn over. */
  lines: TrendPoint[][];
  target: number | null;
}

/** Positions from 0 to 1, placed by date. Null when there are fewer than two values. */
export function trendOf(history: HistoryEntry[], target: number | null): Trend | null {
  const measures = history.flatMap(({ measure }) => (measure === null ? [] : [measure]));
  if (measures.length < 2) return null;
  const all = target === null ? measures : [...measures, target];
  const low = Math.min(...all);
  const range = Math.max(...all) - low;
  const height = (value: number) => (range === 0 ? 0.5 : (value - low) / range);
  const times = history.map(({ record }) => Date.parse(record.collectedAt));
  const start = times[0];
  const duration = times[times.length - 1] - start || 1;

  const lines: TrendPoint[][] = [];
  let line: TrendPoint[] | null = null;
  history.forEach(({ measure }, index) => {
    if (measure === null) {
      line = null;
      return;
    }
    if (!line) lines.push((line = []));
    line.push({ x: (times[index] - start) / duration, y: height(measure) });
  });
  return { lines, target: target === null ? null : height(target) };
}

/** "docs/design-tokens.md" is "Design tokens", and "registry/README.md" is "Registry guide". */
export function documentName(file: string) {
  const [name, folder] = file.replace(/\.md$/, "").split("/").reverse();
  const text = name === "README" && folder ? `${folder} guide` : name.replace(/-/g, " ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
