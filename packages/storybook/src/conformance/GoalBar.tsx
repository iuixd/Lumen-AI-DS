import type { CSSProperties } from "react";
import { cn } from "@lumen/ui";
import type { GoalPointKind, GoalView } from "../kpi-dashboard";
import { MUTED } from "./kpi-parts";

/** The value itself, or the part of it that is needed. */
export const NEEDED = "bg-[var(--color-icon-secondary)] forced-colors:bg-[CanvasText]";
/** Stripes mean "could be skipped" and nothing else. The pattern shows it without color. */
export const SKIPPABLE =
  "bg-[repeating-linear-gradient(135deg,var(--color-brand-default)_0_var(--spacing-2),var(--color-brand-subtle)_var(--spacing-2)_var(--spacing-6))] forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_var(--spacing-2),Canvas_var(--spacing-2)_var(--spacing-6))]";
const TRACK = "bg-[var(--color-background-subtle)]";

const GOAL_LINE = "border-s-2 border-[var(--color-text-primary)]";
const LAST_LINE = "border-s-2 border-dotted border-[var(--color-text-muted)]";
/** Keeps a line visible where it crosses the bar. */
const HALO =
  "bg-[var(--color-background-default)] outline outline-2 outline-[var(--color-background-default)]";
/** When a label is further from its place than this, in percent, the labels become a row with signs. */
const NEAR = 2;

/** The sign of each point, for a label that is not directly below its place on the bar. */
const SIGN: Record<GoalPointKind, string> = {
  possible: `w-[var(--spacing-12)] ${NEEDED}`,
  now: `w-[var(--spacing-12)] ${NEEDED}`,
  goal: GOAL_LINE,
  last: LAST_LINE
};

export function GoalBar({
  view,
  labels,
  value
}: {
  view: GoalView;
  labels: Record<GoalPointKind, string>;
  value: (measure: number) => string;
}) {
  const line = (kind: GoalPointKind) => view.points.find((point) => point.kind === kind);
  const goal = line("goal");
  const last = line("last");
  const moved = view.points.some(({ at, label }) => Math.abs(at - label) > NEAR);
  return (
    <div>
      {/* Decorative: the list below has every value. */}
      <div aria-hidden className="relative py-[var(--spacing-8)]">
        <div
          className={cn(
            "flex h-[var(--spacing-20)] overflow-hidden rounded-[var(--radius-xs)] forced-colors:border",
            TRACK
          )}
        >
          <span className={NEEDED} style={{ width: `${view.needed}%` }} />
          <span
            className={view.skippable > 0 ? SKIPPABLE : undefined}
            style={{ width: `${view.skippable}%` }}
          />
        </div>
        {last && (
          <span
            className={cn("absolute inset-y-0", HALO, LAST_LINE)}
            style={{ insetInlineStart: `${last.at}%` }}
          />
        )}
        {goal && (
          <span
            className={cn("absolute inset-y-0", HALO, GOAL_LINE)}
            style={{ insetInlineStart: `${goal.at}%` }}
          />
        )}
      </div>
      <dl
        className={cn(
          "relative flex flex-wrap gap-x-[var(--spacing-24)] gap-y-[var(--spacing-8)] text-body-sm tabular-nums",
          !moved && "pane-desktop:h-[var(--spacing-44)]"
        )}
      >
        {view.points.map(({ kind, measure, label }) => (
          <div
            key={kind}
            className={cn(
              "flex flex-col-reverse justify-end whitespace-nowrap",
              !moved &&
                "pane-desktop:absolute pane-desktop:start-[var(--label)] pane-desktop:-translate-x-1/2 pane-desktop:items-center rtl:pane-desktop:translate-x-1/2"
            )}
            style={{ "--label": `${label}%` } as CSSProperties}
          >
            <dt className={cn("flex items-center gap-[var(--spacing-6)]", MUTED)}>
              <span
                aria-hidden
                className={cn(
                  "h-[var(--spacing-12)] shrink-0",
                  !moved && "pane-desktop:hidden",
                  // The latest value ends with the stripes when a part could be skipped.
                  kind === "now" && view.skippable > 0
                    ? `w-[var(--spacing-12)] ${SKIPPABLE}`
                    : SIGN[kind]
                )}
              />
              {labels[kind]}
            </dt>
            <dd className="font-semibold text-[var(--color-text-primary)]">{value(measure)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
