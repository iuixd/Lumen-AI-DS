import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  width?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: ReactNode;
  /** Names the table for screen readers. */
  "aria-label"?: string;
}

/** Maps to Figma "Table Row" component set. The row-hover/click affordance,
 * header styling, and zebra-free dense layout here are the enterprise default —
 * do not hand-roll a new <table> per screen. */
export function DataTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  emptyState,
  "aria-label": ariaLabel
}: DataTableProps<T>) {
  const id = useId();
  if (data.length === 0 && emptyState) return <>{emptyState}</>;

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-default)]">
      <table aria-label={ariaLabel} className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[var(--color-border-default)] bg-[var(--color-background-subtle)]">
            {columns.map((col) => (
              <th
                key={col.key}
                style={{ width: col.width }}
                className="px-4 py-3 text-title-sm font-medium text-[var(--color-text-muted)]"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={rowKey(row)}
              onClick={() => onRowClick?.(row)}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    }
                  : undefined
              }
              tabIndex={onRowClick ? 0 : undefined}
              // A row that takes focus needs a name: its first cell.
              aria-labelledby={onRowClick ? `${id}-${rowIndex}` : undefined}
              className={cn(
                "border-b border-[var(--color-border-default)] last:border-0",
                onRowClick &&
                  "cursor-pointer hover:bg-[var(--color-background-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-border-focus)]"
              )}
            >
              {columns.map((col, columnIndex) => (
                <td
                  key={col.key}
                  id={onRowClick && columnIndex === 0 ? `${id}-${rowIndex}` : undefined}
                  className="px-4 py-3 text-body-md text-[var(--color-text-body)]"
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
