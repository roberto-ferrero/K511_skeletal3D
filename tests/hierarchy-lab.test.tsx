import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import { HierarchyTree } from "@k511/ds";
import { createProject, DocumentStore } from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { messages } from "../packages/editor3d-lab/src/i18n";
import { useState } from "react";
function TreeFixture() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <ThemeProvider>
      <HierarchyTree
        nodes={[
          {
            id: "root",
            label: "Root",
            children: [
              { id: "a", label: "A" },
              { id: "b", label: "B" },
            ],
          },
        ]}
        selectedId={selected}
        onSelect={setSelected}
        ariaLabel="Objects"
        emptyLabel="Empty"
      />
    </ThemeProvider>
  );
}
describe("reusable hierarchy and lab shell", () => {
  it("supports roving focus, collapse/expand, parent navigation and keyboard selection", async () => {
    const user = userEvent.setup();
    render(<TreeFixture />);
    await user.tab();
    expect(screen.getByRole("treeitem", { name: "Root" })).toHaveFocus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(screen.getByRole("treeitem", { name: "A" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{End}");
    expect(screen.getByRole("treeitem", { name: "B" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getAllByRole("treeitem")).toHaveLength(1);
    expect(screen.getByRole("treeitem")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await user.keyboard("{ArrowRight}{ArrowDown} ");
    expect(screen.getByRole("treeitem", { name: "A" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen
        .getAllByRole("treeitem")
        .filter((element) => element.tabIndex === 0),
    ).toHaveLength(1);
  });
  it("embeds without services, edits/undoes the host document and isolates timeline readouts", async () => {
    const user = userEvent.setup();
    const store = new DocumentStore(createProject());
    render(<EditorLab documentStore={store} />);
    expect(
      screen.getByRole("main", { name: "3D Editor Lab" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Project name")).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Load example scene" }),
    );
    expect(store.document.instances).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(store.document.instances).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    const a = screen.getByRole("article", { name: "Probe A" });
    const b = screen.getByRole("article", { name: "Probe B" });
    for (const panel of [a, b]) {
      for (const control of within(panel).getAllByRole("button")) {
        expect(control).toHaveAttribute("data-provisional", "true");
        expect(control).toHaveAttribute(
          "title",
          "Provisional · laboratory control",
        );
      }
    }
    await user.click(
      within(a).getByRole("button", { name: "Seek to midpoint" }),
    );
    expect(within(a).getAllByText("2.00")).toHaveLength(2);
    expect(within(b).getAllByText("0.00")).toHaveLength(2);
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(true);
    await user.click(screen.getByRole("button", { name: "Español" }));
    expect(
      screen.getByRole("heading", { name: "Laboratorio 3D" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Nombre del proyecto"),
    ).not.toBeInTheDocument();
  });
  it("keeps complete language-key parity", () => {
    expect(Object.keys(messages.en.translation).sort()).toEqual(
      Object.keys(messages.es.translation).sort(),
    );
  });
});
