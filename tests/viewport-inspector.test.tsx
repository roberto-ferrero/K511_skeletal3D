import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createProject, DocumentStore } from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { sampleScene } from "../packages/editor3d-lab/src/sampleScene";

async function setup() {
  const user = userEvent.setup();
  const store = new DocumentStore(sampleScene(createProject()));
  render(<EditorLab documentStore={store} />);
  await user.click(screen.getByRole("treeitem", { name: "Tower A" }));
  return { user, store };
}
describe("scene inspector and fallback", () => {
  it("previews numeric input, commits once and synchronizes undo/redo with selection", async () => {
    const { user, store } = await setup();
    const x = screen.getByLabelText("Position X");
    await user.clear(x);
    await user.type(x, "3.25");
    expect(store.document.instances[0].transform.position[0]).toBe(3.25);
    expect(store.authoredDocument.instances[0].transform.position[0]).toBe(
      -1.6,
    );
    await user.keyboard("{Enter}");
    expect(store.canUndo).toBe(true);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances[0].transform.position[0]).toBe(-1.6);
    expect(store.canUndo).toBe(false);
    expect(screen.getByLabelText("Position X")).toHaveValue("-1.6");
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(screen.getByLabelText("Position X")).toHaveValue("3.25");
    await user.click(screen.getByRole("treeitem", { name: "Tower B" }));
    expect(screen.getByLabelText("Position X")).toHaveValue("1.6");
  });
  it("Escape and invalid scale restore the gesture baseline without creating history", async () => {
    const { user, store } = await setup();
    const y = screen.getByLabelText("Position Y");
    await user.clear(y);
    await user.type(y, "8");
    await user.keyboard("{Escape}");
    expect(store.document.instances[0].transform.position[1]).toBe(0);
    expect(store.canUndo).toBe(false);
    const scale = screen.getByLabelText("Scale X");
    await user.clear(scale);
    await user.type(scale, "0");
    expect(screen.getByText("Invalid value")).toBeInTheDocument();
    await user.tab();
    expect(store.document.instances[0].transform.scale[0]).toBe(1);
    expect(store.canUndo).toBe(false);
    // Tab starts a fresh gesture in the next field; cancel that untouched focus.
    await user.keyboard("{Escape}");
    expect(store.isPreviewing).toBe(false);
  });
  it("toggles visibility coherently and keeps the document editable without WebGL", async () => {
    const { user, store } = await setup();
    expect(
      screen.getByText("The 3D viewport is unavailable"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(store.document.instances[0].visible).toBe(false);
    expect(
      screen.getByRole("treeitem", { name: "Tower A · Hidden" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(store.document.instances[0].visible).toBe(true);
  });
  it("loads the example as one reversible command instead of replacing existing data", async () => {
    const user = userEvent.setup();
    const store = new DocumentStore(createProject());
    render(<EditorLab documentStore={store} />);
    const loader = screen.getByRole("button", { name: "Load example scene" });
    expect(loader.closest("header")).not.toBeNull();
    expect(loader).toHaveAttribute("data-provisional", "true");
    await user.click(loader);
    expect(store.document.instances).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "Load example scene" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances).toHaveLength(0);
    expect(store.document.assets).toHaveLength(0);
  });
});
