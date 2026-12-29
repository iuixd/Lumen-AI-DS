import {
  readinessRows,
  toSegments,
  type ReadinessRow,
  type RegistrySummary,
  type Segment
} from "../conformance-dashboard";
import { TONE_FILL } from "./status";

/** Decorative: the text beside every bar gives the same counts. */
function SegmentedBar({ segments, className }: { segments: Segment[]; className?: string }) {
  return (
    <div
      aria-hidden
      className={`flex h-[var(--spacing-6)] w-full gap-[var(--spacing-2)] ${className ?? ""}`}
    >
      {segments.map(({ tone, count }) => (
        <span
          key={tone}
          // A single component out of many must still be visible.
          className={`min-w-[var(--spacing-4)] rounded-[var(--radius-xs)] ${TONE_FILL[tone]}`}
          style={{ flexGrow: count, flexBasis: 0 }}
        />
      ))}
    </div>
  );
}

const CONFORMANCE_LABEL = {
  good: "verified",
  recorded: "documented",
  pending: "pending",
  fail: "failing",
  "not-applicable": "not applicable"
} as const;

export function ReadinessPanel({
  summary,
  formatNumber
}: {
  summary: RegistrySummary;
  formatNumber: (value: number) => string;
}) {
  const conformance = toSegments(summary.conformance);
  const verified = summary.conformance.verified ?? 0;

  return (
    <div className="grid rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-background-default)] tabular-nums pane-tablet:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
      <div className="flex flex-col gap-[var(--spacing-12)] border-b border-[var(--color-border-default)] p-[var(--spacing-24)] pane-tablet:border-b-0 pane-tablet:border-e">
        <h3 className="text-title-sm text-[var(--color-text-muted)]">Overall conformance</h3>
        <p className="text-headline-lg text-[var(--color-text-primary)]">
          {formatNumber(verified)} verified
        </p>
        <SegmentedBar segments={conformance} />
        <ul className="flex flex-col gap-[var(--spacing-4)] text-body-sm text-[var(--color-text-primary)]">
          {conformance
            .filter(({ tone }) => tone !== "good")
            .map(({ tone, count }) => (
              <li key={tone} className="flex items-center gap-[var(--spacing-8)]">
                <span
                  aria-hidden
                  className={`size-[var(--spacing-8)] shrink-0 rounded-[var(--radius-xs)] ${TONE_FILL[tone]}`}
                />
                {formatNumber(count)} {CONFORMANCE_LABEL[tone]}
              </li>
            ))}
        </ul>
      </div>
      <ul className="flex flex-col justify-between gap-[var(--spacing-12)] p-[var(--spacing-24)]">
        {readinessRows(summary).map((row) => (
          <ReadinessItem key={row.key} row={row} formatNumber={formatNumber} />
        ))}
      </ul>
    </div>
  );
}

function ReadinessItem({
  row,
  formatNumber
}: {
  row: ReadinessRow;
  formatNumber: (value: number) => string;
}) {
  const extra = [
    row.failing && `${formatNumber(row.failing)} failing`,
    row.pending && `${formatNumber(row.pending)} pending`,
    row.notApplicable && `${formatNumber(row.notApplicable)} not applicable`
  ].filter(Boolean);
  return (
    <li className="grid items-center gap-x-[var(--spacing-16)] gap-y-[var(--spacing-6)] text-body-sm pane-tablet:grid-cols-[minmax(0,1fr)_auto] pane-desktop:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_minmax(0,5fr)]">
      <span className="text-[var(--color-text-primary)]">{row.label}</span>
      <span className="pane-tablet:text-end pane-desktop:order-last pane-desktop:text-start">
        <span className="font-semibold text-[var(--color-text-primary)]">
          {formatNumber(row.done)} of {formatNumber(row.total)}
        </span>{" "}
        <span className="text-[var(--color-text-muted)]">{[row.verb, ...extra].join(", ")}</span>
      </span>
      <SegmentedBar
        segments={row.segments}
        className="pane-tablet:col-span-2 pane-desktop:col-span-1"
      />
    </li>
  );
}
