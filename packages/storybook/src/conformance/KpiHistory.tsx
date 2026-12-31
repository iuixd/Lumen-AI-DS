import { Fragment } from "react";
import { cn } from "@lumen/ui";
import {
  breakdownOf,
  fileUrl,
  recordUrl,
  trendOf,
  type HistoryEntry,
  type KpiRow
} from "../kpi-dashboard";
import { ExternalLink, MUTED, Value, type Formats } from "./kpi-parts";
import { WIDE } from "./table-parts";

/** The details show this many records; the export has all of them. */
export const HISTORY_LIMIT = 12;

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

export function History({ row, format }: { row: KpiRow; format: Formats }) {
  const shown = row.history.slice(-HISTORY_LIMIT);
  const { target } = row.definition;
  const hasTrend = trendOf(shown, null) !== null;
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-[var(--spacing-32)] gap-y-[var(--spacing-12)]">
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

/** The share of each part and its change. The section above has the sizes. */
export function BreakdownTable({ row, format }: { row: KpiRow; format: Formats }) {
  const { breakdown, name } = row.definition;
  const found = breakdownOf(row);
  if (!breakdown || !found) return null;
  const unit = breakdown.unit.toLowerCase();
  const cell = "py-[var(--spacing-4)] ps-[var(--spacing-16)] text-end";
  return (
    <div className="flex flex-col gap-[var(--spacing-8)]">
      <h4 className="text-label-md">
        {breakdown.unit} by {breakdown.part.toLowerCase()}
      </h4>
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
                <ExternalLink href={fileUrl(row.measured.commit, file)}>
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
    </div>
  );
}
