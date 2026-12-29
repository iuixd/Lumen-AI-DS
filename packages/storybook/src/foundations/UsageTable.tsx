import type { ReactNode } from "react";

/** Shows `code` in backquotes, like Markdown. */
const withCode = (text: string): ReactNode =>
  text.split("`").map((part, index) => (index % 2 ? <code key={index}>{part}</code> : part));

/**
 * A short lookup table. Storybook does not read Markdown tables without another
 * package. The first column names the row. Each table needs a `label`, such as
 * its heading, for screen readers.
 */
export function UsageTable({
  label,
  columns,
  rows
}: {
  label: string;
  columns: string[];
  rows: string[][];
}) {
  return (
    <table className="lumen-usage-table sb-unstyled" aria-label={label}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...cells]) => (
          <tr key={name}>
            <th scope="row">{withCode(name)}</th>
            {cells.map((cell, index) => (
              <td key={columns[index + 1]}>{withCode(cell)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
