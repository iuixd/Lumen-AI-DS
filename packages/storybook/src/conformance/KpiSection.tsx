import { Fragment, useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  CircleAlertIcon,
  cn,
  DownloadIcon,
  EmptyState,
  ExternalLinkIcon,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TextLink,
  TriangleAlertIcon
} from "@lumen/ui";
import {
  breakdownOf,
  checkKpis,
  evidenceUrl,
  kpiOverview,
  recordUrl,
  toCsv,
  toJson,
  trendOf,
  type HistoryEntry,
  type KpiDefinition,
  type KpiRecord,
  type KpiResult,
  type KpiRow
} from "../kpi-dashboard";
import { Status } from "./status";
import { Cell, DetailRow, LINE, NARROW, RowHeader, SURFACE, WIDE } from "./table-parts";

/** The details show this many records; the export has all of them. */
const HISTORY_LIMIT = 12;
const MUTED = "text-[var(--color-text-muted)]";

function formats(locale?: string) {
  const plain = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const signed = new Intl.NumberFormat(locale, {
    signDisplay: "exceptZero",
    maximumFractionDigits: 1
  });
  const signedPercent = new Intl.NumberFormat(locale, {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 1
  });
  // Records store UTC, so the reader's time zone must not move the day.
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  return {
    number: (value: number) => plain.format(value),
    percent: (value: number) => percent.format(value / 100),
    signed: (value: number) => signed.format(value),
    signedPercent: (value: number) => signedPercent.format(value / 100),
    date: (value: string | Date) => date.format(new Date(value))
  };
}
type Formats = ReturnType<typeof formats>;

const count = (result: KpiResult, format: Formats) =>
  result.of === undefined
    ? format.number(result.value ?? 0)
    : `${format.number(result.value ?? 0)} of ${format.number(result.of)}`;

/** What stands beside the number: its percentage, what it covers, or that it is an estimate. */
const note = (result: KpiResult, format: Formats) =>
  [
    result.of !== undefined && `(${format.percent(((result.value ?? 0) / result.of) * 100)})`,
    result.scope && `in ${result.scope}`,
    result.status === "estimated" && "(estimate)"
  ]
    .filter(Boolean)
    .join(" ");

function Value({ result, format }: { result: KpiResult; format: Formats }) {
  if (result.status === "missing") return <Status value="missing" />;
  const text = note(result, format);
  return (
    <span className="tabular-nums">
      <span className="font-semibold text-[var(--color-text-primary)]">
        {count(result, format)}
      </span>
      {text && <span className={MUTED}> {text}</span>}
    </span>
  );
}

/** For a value that needs a look. "Pending" has another icon, because it means no evidence yet. */
function Warning({ children }: { children: ReactNode }) {
  return (
    <Badge status="warning" size="md" showDot={false}>
      <TriangleAlertIcon aria-hidden className="size-[var(--spacing-14)] shrink-0" />
      {children}
    </Badge>
  );
}

function Change({ row, format }: { row: KpiRow; format: Formats }) {
  const { change, isShare } = row;
  if (!change) return <span className={MUTED}>Nothing to compare</span>;
  if (change.direction === "same") return <span className={MUTED}>No change</span>;
  const amount = isShare
    ? `${format.signed(change.difference)} points`
    : [
        format.signed(change.difference),
        change.percent !== null && `(${format.signedPercent(change.percent)})`
      ]
        .filter(Boolean)
        .join(" ");
  return (
    <span className="inline-flex flex-wrap items-center gap-x-[var(--spacing-8)] tabular-nums">
      {amount}
      {change.direction === "better" ? (
        <Status value="pass" label="Better" />
      ) : (
        <Warning>Worse</Warning>
      )}
    </span>
  );
}

function Target({ row, format }: { row: KpiRow; format: Formats }) {
  const { target } = row.definition;
  if (row.target === "none" || target === null) return <span className={MUTED}>Not set</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-[var(--spacing-8)] tabular-nums">
      {row.isShare ? format.percent(target) : format.number(target)}
      {row.target === "met" && <Status value="pass" label="Met" />}
      {row.target === "not-met" && <Warning>Not met</Warning>}
      {row.target === "unknown" && <Status value="pending" label="Cannot tell" />}
    </span>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <TextLink
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-[var(--spacing-24)] items-center gap-[var(--spacing-4)]"
    >
      {children}
      <ExternalLinkIcon aria-hidden className="size-[var(--spacing-12)] shrink-0" />
      <span className="sr-only">(opens GitHub in a new tab)</span>
    </TextLink>
  );
}

const WIDTH = 240;
const HEIGHT = 64;
const EDGE = 6;

/** Decorative: the table beside it has every value. */
function TrendLine({ history, target }: { history: HistoryEntry[]; target: number | null }) {
  const trend = trendOf(history, target);
  if (!trend) return null;
  const x = (value: number) => EDGE + value * (WIDTH - 2 * EDGE);
  const y = (value: number) => HEIGHT - EDGE - value * (HEIGHT - 2 * EDGE);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-auto w-full max-w-[var(--spacing-240)] text-[var(--color-brand-default)] forced-colors:text-[color:Highlight] rtl:-scale-x-100"
    >
      {trend.target !== null && (
        <line
          x1={0}
          x2={WIDTH}
          y1={y(trend.target)}
          y2={y(trend.target)}
          strokeWidth={1.5}
          strokeDasharray="6 4"
          className="stroke-[var(--color-icon-secondary)]"
        />
      )}
      {trend.lines.map((line, index) => (
        <g key={index}>
          <polyline
            points={line.map((point) => `${x(point.x)},${y(point.y)}`).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* The last value, and a value alone between two gaps, which has no line. */}
          {(index === trend.lines.length - 1 || line.length === 1) && (
            <circle
              cx={x(line[line.length - 1].x)}
              cy={y(line[line.length - 1].y)}
              r={4}
              fill="currentColor"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

function History({ row, format }: { row: KpiRow; format: Formats }) {
  const shown = row.history.slice(-HISTORY_LIMIT);
  if (shown.length < 2) return null;
  const { target } = row.definition;
  const hasTrend = trendOf(shown, null) !== null;
  return (
    <div className="flex flex-col gap-[var(--spacing-8)]">
      <h3 className="text-label-md">
        {row.history.length > HISTORY_LIMIT
          ? `Last ${format.number(HISTORY_LIMIT)} records`
          : "All records"}
      </h3>
      <div className="flex flex-wrap items-start gap-x-[var(--spacing-32)] gap-y-[var(--spacing-12)]">
        <table className="text-body-sm tabular-nums">
          <caption className="sr-only">{row.definition.name}, newest record first</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Week</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {[...shown].reverse().map(({ record, result, comparable }) => (
              <tr key={record.week}>
                <th scope="row" className="pe-[var(--spacing-24)] text-start font-normal">
                  <ExternalLink href={recordUrl(record)}>{record.week}</ExternalLink>
                </th>
                <td>
                  <Value result={result} format={format} />
                  {!comparable && <span className={MUTED}> (measured in another way)</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {hasTrend && (
          <div className="flex w-full max-w-[var(--spacing-240)] flex-col gap-[var(--spacing-4)]">
            <TrendLine history={shown} target={target} />
            <p className={cn("text-body-xs", MUTED)}>
              Oldest to newest. {row.definition.better === "higher" ? "Higher" : "Lower"} is better.
              {target !== null && " The dashed line is the target."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** A long path wraps after a slash or a hyphen, not inside a word. */
function FileName({ children }: { children: string }) {
  return (
    <span>
      {children.split(/(?<=[/-])/).map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </span>
  );
}

function BreakdownTable({
  row,
  record,
  format
}: {
  row: KpiRow;
  record: KpiRecord;
  format: Formats;
}) {
  const { breakdown, name } = row.definition;
  if (!breakdown || row.latest.status === "missing") return null;
  const found = breakdownOf(row);
  const unit = breakdown.unit.toLowerCase();
  const cell = "py-[var(--spacing-4)] ps-[var(--spacing-16)] text-end";
  return (
    <div className="flex flex-col gap-[var(--spacing-8)]">
      <h3 className="text-label-md">
        {breakdown.unit} by {breakdown.part.toLowerCase()}
      </h3>
      {found ? (
        <>
          <table className="w-fit max-w-full text-body-sm tabular-nums">
            <caption className="sr-only">{name}, largest first</caption>
            <thead className={MUTED}>
              <tr>
                <th scope="col" className="text-start font-normal">
                  {breakdown.part}
                </th>
                <th scope="col" className={cn(cell, "font-normal")}>
                  {breakdown.unit}
                </th>
                <th scope="col" className={cn(cell, "font-normal", WIDE)}>
                  Share
                </th>
                {found.since && (
                  <th scope="col" className={cn(cell, "font-normal")}>
                    Since {found.since.record.week}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {found.parts.map(({ file, value, share, difference }) => (
                <tr key={file}>
                  <th scope="row" className="text-start font-normal">
                    <ExternalLink href={evidenceUrl({ file }, record, row.latest)}>
                      <FileName>{file}</FileName>
                    </ExternalLink>
                  </th>
                  <td className={cn(cell, "font-semibold")}>{format.number(value)}</td>
                  <td className={cn(cell, WIDE)}>{format.percent(share)}</td>
                  {found.since && (
                    <td className={cell}>
                      {difference == null
                        ? "New"
                        : difference === 0
                          ? "No change"
                          : format.signed(difference)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {found.since && found.removed.length > 0 && (
            <p className={MUTED}>
              No longer counted since {found.since.record.week}:{" "}
              {found.removed
                .map(({ file, value }) => `${file} (${format.number(value)} ${unit})`)
                .join(", ")}
              .
            </p>
          )}
        </>
      ) : (
        <p className={MUTED}>
          No breakdown recorded in {record.week}. The next record will have one.
        </p>
      )}
    </div>
  );
}

function KpiDetail({ row, record, format }: { row: KpiRow; record: KpiRecord; format: Formats }) {
  const { definition, latest, baseline, previous } = row;
  const earlier = (entry: HistoryEntry | null, none: string) =>
    entry ? (
      <>
        <Value result={entry.result} format={format} />
        <span className={MUTED}>
          {" "}
          in {entry.record.week}
          {entry.record === record && ", the only comparable record"}
        </span>
      </>
    ) : (
      none
    );
  const facts: [string, ReactNode][] = [
    ["What it means", definition.meaning],
    ["How it is calculated", definition.calculation],
    ["Limits", definition.limits],
    [
      "Evidence",
      <Fragment key="evidence">
        <span className="block">{definition.source}</span>
        {latest.status !== "missing" && (
          <ExternalLink href={evidenceUrl(definition.evidence, record, latest)}>
            {"file" in definition.evidence
              ? `Source at commit ${record.commit.slice(0, 7)}`
              : "The runs behind this value"}
          </ExternalLink>
        )}
      </Fragment>
    ],
    [
      "How it was found",
      latest.status === "missing" ? (
        `Not found. ${latest.reason ?? "No reason was recorded."}`
      ) : (
        <>
          {latest.status === "estimated" ? "Estimated" : "Collected automatically"} on{" "}
          {format.date(record.collectedAt)}
          {latest.period &&
            `, for ${format.date(latest.period.from)} to ${format.date(latest.period.to)}`}
          .{row.outdatedDefinition && " The calculation has changed since then."}
        </>
      )
    ],
    ["First comparable value", earlier(baseline, "None yet")],
    ["Previous value", earlier(previous, "None yet")],
    ["Change", <Change key="change" row={row} format={format} />],
    ["Target", <Target key="target" row={row} format={format} />],
    ["Owner", definition.owner ?? <span className={MUTED}>Not set</span>]
  ];
  return (
    <div className="flex flex-col gap-[var(--spacing-16)] whitespace-normal text-body-sm text-[var(--color-text-primary)]">
      <dl className="grid gap-x-[var(--spacing-24)] gap-y-[var(--spacing-16)] pane-tablet:grid-cols-2 pane-desktop:grid-cols-3">
        {facts.map(([term, content]) => (
          <div key={term} className="min-w-0">
            <dt className="text-label-md">{term}</dt>
            <dd className="break-words">{content}</dd>
          </div>
        ))}
      </dl>
      <BreakdownTable row={row} record={record} format={format} />
      <History row={row} format={format} />
    </div>
  );
}

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function ExportButtons({
  definitions,
  records
}: {
  definitions: KpiDefinition[];
  records: KpiRecord[];
}) {
  const name = `lumen-kpis-${records[records.length - 1].week}`;
  return (
    <div className="flex gap-[var(--spacing-8)]">
      <Button
        variant="neutral"
        className="h-[var(--spacing-36)]"
        onClick={() => download(`${name}.csv`, "text/csv", toCsv(definitions, records))}
      >
        <DownloadIcon aria-hidden className="size-[var(--size-icon-sm)]" />
        <span className="sr-only">Download all records as </span>CSV
      </Button>
      <Button
        variant="neutral"
        className="h-[var(--spacing-36)]"
        onClick={() => download(`${name}.json`, "application/json", toJson(definitions, records))}
      >
        <DownloadIcon aria-hidden className="size-[var(--size-icon-sm)]" />
        <span className="sr-only">Download all records as </span>JSON
      </Button>
    </div>
  );
}

const kpis = (count: number, format: Formats) =>
  `${format.number(count)} ${count === 1 ? "KPI" : "KPIs"}`;

export function KpiSection({
  data,
  now,
  initialExpanded = [],
  locale
}: {
  data: unknown;
  /** Decides whether the last record is out of date. */
  now: Date;
  initialExpanded?: string[];
  locale?: string;
}) {
  const format = useMemo(() => formats(locale), [locale]);
  const checked = useMemo(() => checkKpis(data), [data]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set(initialExpanded));

  if (!checked.ok)
    return (
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden className="size-[var(--size-icon-sm)]" />
        <AlertDescription>
          <p className="font-semibold">The KPIs could not be read.</p>
          <p>{checked.problem}</p>
        </AlertDescription>
      </Alert>
    );

  const { definitions, records } = checked;
  const overview = kpiOverview(definitions, records, now);
  if (!overview)
    return (
      <EmptyState
        title="No weekly record yet"
        description="Run pnpm kpi --record to save the first one."
      />
    );

  const { latest, rows } = overview;
  const first = records.length === 1;
  const columns = first ? 3 : 4;
  const gaps = [
    overview.missing > 0 && `${kpis(overview.missing, format)} without data`,
    overview.withoutTarget > 0 && `${kpis(overview.withoutTarget, format)} without a target`,
    overview.withoutOwner > 0 && `${kpis(overview.withoutOwner, format)} without an owner`
  ].filter(Boolean);
  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-[var(--spacing-24)] gap-y-[var(--spacing-12)]">
        <div
          className={cn("flex flex-col gap-[var(--spacing-4)] text-body-sm tabular-nums", MUTED)}
        >
          <p className="flex flex-wrap items-center gap-x-[var(--spacing-8)] gap-y-[var(--spacing-4)]">
            <span>
              Week {latest.week}, recorded{" "}
              <time dateTime={latest.collectedAt}>{format.date(latest.collectedAt)}</time>. Next
              record from {format.date(overview.nextRecordFrom)}.
            </span>
            {overview.outOfDate && (
              <Badge status="warning" size="md" showDot={false}>
                Out of date: {format.number(overview.ageInDays)} days old
              </Badge>
            )}
          </p>
          {gaps.length > 0 && <p>Still open: {gaps.join(", ")}.</p>}
          {first && <p>This is the first record, so there is no change or trend yet.</p>}
        </div>
        <ExportButtons definitions={definitions} records={records} />
      </div>
      <div
        className={cn(
          "overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border-default)] pane-desktop:overflow-clip",
          SURFACE
        )}
      >
        <table className="w-full border-separate border-spacing-0 text-body-sm">
          <caption className="sr-only">
            The latest value of each KPI. A KPI name shows its details.
          </caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <Head>KPI</Head>
              <Head>Latest value</Head>
              {!first && <Head className={WIDE}>Change</Head>}
              <Head className={WIDE}>Target</Head>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const { id, name } = row.definition;
              const buttonId = `kpi-${id}`;
              const open = expanded.has(id);
              return (
                <Fragment key={id}>
                  <TableRow className="group hover:bg-transparent">
                    <RowHeader id={buttonId} open={open} onToggle={() => toggle(id)}>
                      <span className="min-w-0 text-body-sm-w500 text-[var(--color-text-primary)]">
                        {name}
                      </span>
                    </RowHeader>
                    <Cell className="whitespace-normal pane-tablet:whitespace-nowrap">
                      <Value result={row.latest} format={format} />
                      {row.target === "not-met" && (
                        <span className={cn("block py-[var(--spacing-4)]", NARROW)}>
                          <Warning>Target not met</Warning>
                        </span>
                      )}
                    </Cell>
                    {!first && (
                      <Cell className={WIDE}>
                        <Change row={row} format={format} />
                      </Cell>
                    )}
                    <Cell className={WIDE}>
                      <Target row={row} format={format} />
                    </Cell>
                  </TableRow>
                  {open && (
                    <DetailRow id={buttonId} columns={columns}>
                      <KpiDetail row={row} record={latest} format={format} />
                    </DetailRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </table>
      </div>
    </>
  );
}

function Head({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <TableHead
      scope="col"
      className={cn(
        "h-[var(--spacing-40)] px-[var(--spacing-8)] text-start text-label-md text-[var(--color-text-muted)] pane-desktop:px-[var(--spacing-12)]",
        LINE,
        className
      )}
    >
      {children}
    </TableHead>
  );
}
