import type { CSSProperties, ReactNode } from "react";
import { cn } from "../lib/cn";

export type GridGapKey = 0 | 2 | 4 | 6 | 8 | 10 | 12 | 16 | 20 | 24 | 28 | 32 | 40 | 48 | 56 | 64 | 80 | 96 | 128;

/** Columns from each screen width up. A width that is left out uses the one before it. */
export interface GridColumns {
  /** On phones, and on wider screens unless `tablet` or `desktop` is set. Defaults to 1. */
  base?: number;
  /** From 768px. */
  tablet?: number;
  /** From 1024px. */
  desktop?: number;
}

const tracks = (count: number) => `repeat(${count}, minmax(0, 1fr))`;

export function Grid({
  children,
  columns = 12,
  gap = 16,
  className
}: {
  children: ReactNode;
  /** The same number of columns on every screen, or a number for each screen width: `{ base: 1, tablet: 3 }`. */
  columns?: number | GridColumns;
  gap?: GridGapKey;
  className?: string;
}) {
  const responsive = typeof columns === "object";
  const base = responsive ? (columns.base ?? 1) : columns;
  const tablet = responsive ? (columns.tablet ?? base) : columns;
  const style = responsive
    ? {
        "--grid-tracks": tracks(base),
        "--grid-tracks-tablet": tracks(tablet),
        "--grid-tracks-desktop": tracks(columns.desktop ?? tablet)
      }
    : { gridTemplateColumns: tracks(columns) };
  return (
    <div
      className={cn(
        "grid",
        responsive &&
          "[grid-template-columns:var(--grid-tracks)] tablet:[grid-template-columns:var(--grid-tracks-tablet)] desktop:[grid-template-columns:var(--grid-tracks-desktop)]",
        className
      )}
      style={{ ...style, gap: `var(--spacing-${gap})` } as CSSProperties}
    >
      {children}
    </div>
  );
}
