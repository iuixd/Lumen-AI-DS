import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CrudListPage } from "./CrudListPage";

const NAMES = ["Q3 Launch", "Design Refresh"];

function List({ names = NAMES, onCreate }: { names?: string[]; onCreate?: () => void }) {
  const [query, setQuery] = useState("");
  return (
    <CrudListPage
      title="Projects"
      columns={[{ key: "name", header: "Project", render: (row: string) => row }]}
      data={names.filter((name) => name.toLowerCase().includes(query.toLowerCase()))}
      rowKey={(row) => row}
      page={1}
      pageCount={1}
      onPageChange={() => {}}
      onSearch={setQuery}
      onCreate={onCreate}
    />
  );
}

describe("CrudListPage", () => {
  it("hides the search and shows one create button when there are no records", async () => {
    const onCreate = vi.fn();
    render(<List names={[]} onCreate={onCreate} />);
    expect(screen.getByText("No records yet")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Search" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "New" }));
    expect(onCreate).toHaveBeenCalledOnce();
  });

  it("keeps the search when it finds nothing, and clears it", async () => {
    render(<List onCreate={() => {}} />);
    const search = screen.getByRole("textbox", { name: "Search" });
    await userEvent.type(search, "zzz");
    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.queryByText("No records yet")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(search).toHaveValue("");
    expect(search).toHaveFocus();
    expect(screen.getByText("Q3 Launch")).toBeInTheDocument();
  });
});
