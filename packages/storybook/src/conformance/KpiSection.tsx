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
  TableBody,
  TableHead,
  TableHeader,
  TableRow
} from "@lumen/ui";
import {
  checkKpis,
  kpiOverview,
  READING_KPI,
  toCsv,
  toJson,
  type KpiDefinition,
  type KpiRecord
} from "../kpi-dashboard";
import { KpiDetailRow } from "./KpiDetail";
import { Change, formats, MUTED, Target, Value, Warning, type Formats } from "./kpi-parts";
import { Cell, LINE, NARROW, RowHeader, SURFACE, WIDE } from "./table-parts";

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

  const { definitions, records, current, currentProblem } = checked;
  const overview = kpiOverview(definitions, records, now, current);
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
                      {row.isCurrent && (
                        <span className={cn("block text-body-xs", MUTED)}>
                          Measured {format.date(row.measured.at)}
                        </span>
                      )}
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
                  <KpiDetailRow
                    id={buttonId}
                    columns={columns}
                    open={open}
                    row={row}
                    record={latest}
                    reading={id === READING_KPI ? current : null}
                    problem={id === READING_KPI ? currentProblem : null}
                    format={format}
                  />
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
