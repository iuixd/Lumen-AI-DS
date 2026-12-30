import type { ReactNode } from "react";
import { ChevronRightIcon, cn, TableCell, TableRow } from "@lumen/ui";

/** The offset keeps the outline of high contrast mode inside, where the next row cannot cover it. */
export const FOCUS =
  "focus-visible:outline-none focus-visible:-outline-offset-2 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-border-focus)]";
export const LINE = "border-b border-[var(--color-border-default)]";
export const SURFACE = "bg-[var(--color-background-default)]";
/** Columns that a narrow pane leaves out; the row's details repeat them. */
export const WIDE = "hidden pane-tablet:table-cell";
export const NARROW = "pane-tablet:hidden";

/** The row's name, which shows and hides its details. */
export function RowHeader({
  id,
  open,
  onToggle,
  children
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <th
      scope="row"
      className={cn(
        "sticky start-0 z-[5] p-0 text-start font-normal group-hover:bg-[var(--color-background-subtle)]",
        LINE,
        SURFACE
      )}
    >
      <button
        type="button"
        id={id}
        aria-expanded={open}
        aria-controls={open ? `${id}-detail` : undefined}
        onClick={onToggle}
        className={cn(
          "flex min-h-[var(--spacing-48)] w-full items-center gap-[var(--spacing-8)] px-[var(--spacing-8)] py-[var(--spacing-2)] text-start pane-desktop:px-[var(--spacing-12)]",
          FOCUS
        )}
      >
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "size-[var(--size-icon-sm)] shrink-0 text-[var(--color-icon-secondary)] transition-transform duration-[var(--duration-moderate)] motion-reduce:transition-none",
            open ? "rotate-90" : "rtl:rotate-180"
          )}
        />
        {children}
      </button>
    </th>
  );
}

export function DetailRow({
  id,
  columns,
  children
}: {
  id: string;
  columns: number;
  children: ReactNode;
}) {
  return (
    <TableRow id={`${id}-detail`} className="hover:bg-transparent">
      <TableCell
        colSpan={columns}
        className={cn(
          "bg-[var(--color-background-app)] py-[var(--spacing-16)] pe-[var(--spacing-16)] ps-[var(--spacing-36)]",
          LINE
        )}
      >
        {children}
      </TableCell>
    </TableRow>
  );
}

export function Cell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <TableCell
      className={cn(
        "whitespace-nowrap px-[var(--spacing-8)] py-0 pane-desktop:px-[var(--spacing-12)] group-hover:bg-[var(--color-background-subtle)]",
        LINE,
        className
      )}
    >
      {children}
    </TableCell>
  );
}
