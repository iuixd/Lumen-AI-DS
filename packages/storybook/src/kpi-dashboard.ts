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

export interface KpiData {
  definitions: { schemaVersion: string; kpis: KpiDefinition[] };
  records: KpiRecord[];
}

export type KpiCheck =
  { ok: true; definitions: KpiDefinition[]; records: KpiRecord[] } | { ok: false; problem: string };

/** Checks only what the page needs to render, and puts the oldest record first. */
export function checkKpis(data: unknown): KpiCheck {
  const { definitions, records } = (data ?? {}) as Partial<KpiData>;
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
    records: [...records].sort((a, b) => a.week.localeCompare(b.week))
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
  isShare: boolean;
  target: TargetState;
  /** The latest value was measured before the definition changed. */
  outdatedDefinition: boolean;
  /** Oldest first. Records from before the KPI existed are left out. */
  history: HistoryEntry[];
  /** The first comparable value. */
  baseline: HistoryEntry | null;
  /** The last comparable value before the latest record. */
  previous: HistoryEntry | null;
  change: KpiChange | null;
}

function kpiRow(definition: KpiDefinition, records: KpiRecord[]): KpiRow {
  const last = records[records.length - 1];
  const latest: KpiResult = last.values[definition.id] ?? {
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
  const earlier = measured.filter(({ record }) => record !== last);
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
  now: Date
): KpiOverview | null {
  const latest = records[records.length - 1];
  if (!latest) return null;
  const collected = new Date(latest.collectedAt);
  const ageInDays = Math.floor((now.getTime() - collected.getTime()) / DAY);
  const rows = definitions.map((definition) => kpiRow(definition, records));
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
export function evidenceUrl(evidence: KpiEvidence, record: KpiRecord, result: KpiResult) {
  if ("file" in evidence) return `${REPOSITORY}/blob/${record.commit}/${evidence.file}`;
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
