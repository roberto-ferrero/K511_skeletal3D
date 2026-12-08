import { useState, type ReactElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../../ThemeProvider/ThemeProvider";
import { ManageableTable } from "./ManageableTable";

function renderTable(ui: ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

type Row = { id: string; name: string };

const labels = {
  selectAllAriaLabel: "Select all",
  dragHandleAriaLabel: "Reorder",
  deleteRowAriaLabel: "Delete row",
  deleteSelectionAriaLabel: "Delete selection",
  selectionCount: (n: number) => `${n} selected`,
  confirmCancel: "Cancel",
  confirmDelete: "Delete",
  emptyMessage: "No rows",
};

describe("ManageableTable", () => {
  it("renders empty message", () => {
    renderTable(
      <ManageableTable<Row>
        rows={[]}
        getRowId={(r) => r.id}
        columns={[{ id: "name", header: "Name", cell: (r) => r.name }]}
        labels={labels}
        selectedIds={new Set()}
        onSelectedIdsChange={vi.fn()}
      />,
    );
    expect(screen.getByText("No rows")).toBeTruthy();
  });

  it("renders row data", () => {
    renderTable(
      <ManageableTable<Row>
        rows={[{ id: "1", name: "Alpha" }]}
        getRowId={(r) => r.id}
        columns={[{ id: "name", header: "Name", cell: (r) => r.name }]}
        labels={labels}
        selectedIds={new Set()}
        onSelectedIdsChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Alpha")).toBeTruthy();
  });

  it("allows selecting multiple rows via row checkboxes", () => {
    function Harness() {
      const [selectedIds, setSelectedIds] = useState(new Set<string>());
      return (
        <ManageableTable<Row>
          rows={[
            { id: "1", name: "Alpha" },
            { id: "2", name: "Beta" },
          ]}
          getRowId={(r) => r.id}
          columns={[{ id: "name", header: "Name", cell: (r) => r.name }]}
          labels={labels}
          selectedIds={selectedIds}
          onSelectedIdsChange={setSelectedIds}
          deleteAction={{ onDelete: vi.fn() }}
        />
      );
    }

    renderTable(<Harness />);

    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[1]);
    fireEvent.click(boxes[2]);

    expect(screen.getByText("2 selected")).toBeTruthy();
  });
});
