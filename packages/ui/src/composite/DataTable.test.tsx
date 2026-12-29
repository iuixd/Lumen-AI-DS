import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable, type Column } from "./DataTable";

interface Invoice {
  id: string;
  customer: string;
}

const columns: Column<Invoice>[] = [
  { key: "id", header: "Invoice", render: (row) => row.id },
  { key: "customer", header: "Customer", render: (row) => row.customer }
];
const rows = [
  { id: "INV-1001", customer: "Acme Corp" },
  { id: "INV-1002", customer: "Globex Inc" }
];

describe("DataTable", () => {
  it("names the table", () => {
    render(
      <DataTable columns={columns} data={rows} rowKey={(row) => row.id} aria-label="Invoices" />
    );
    expect(screen.getByRole("table", { name: "Invoices" })).toBeInTheDocument();
  });

  it("names a clickable row with its first cell, and opens it from the keyboard", async () => {
    const onRowClick = vi.fn();
    render(
      <DataTable columns={columns} data={rows} rowKey={(row) => row.id} onRowClick={onRowClick} />
    );
    await userEvent.tab();
    expect(screen.getByRole("row", { name: "INV-1001" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick).toHaveBeenLastCalledWith(rows[0]);
  });
});
