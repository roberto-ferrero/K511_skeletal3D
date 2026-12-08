import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh, node } from "./fixtures";
function setup() {
  const inner = { ...assemblyAsset("inner", "Arm"), nodes: [node("Hand")] };
  const outer = {
    ...assemblyAsset("outer", "Robot"),
    nodes: [
      { ...node("left", "inner"), name: "Left arm" },
      { ...node("right", "inner"), name: "Right arm" },
    ],
  };
  const store = new DocumentStore({
    ...createProject(),
    assets: [mesh(), inner, outer],
    instances: [
      assemblyPlacement("outer", "one", "Robot one"),
      assemblyPlacement("outer", "two", "Robot two"),
    ],
  });
  render(<EditorLab documentStore={store} />);
  return { store, user: userEvent.setup() };
}
const library = () =>
  within(screen.getByRole("tree", { name: "Library items" }));
const children = () =>
  within(screen.getByRole("tree", { name: /^Instances in:/ }));
const breadcrumb = () =>
  within(screen.getByRole("navigation", { name: "Editing path" }));
describe("unified library and contextual workspace", () => {
  it("previews without changing scene selection, creates/renames folders and accepts folder drops with undo", async () => {
    const { store, user } = setup();
    await user.click(screen.getByRole("treeitem", { name: "Robot one" }));
    await user.click(library().getByRole("treeitem", { name: "Cube" }));
    expect(
      screen.getByRole("heading", { name: "Instances in: Scene" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("treeitem", { name: "Robot one" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByLabelText("Asset preview")).toHaveTextContent("Cube");
    await user.click(screen.getByRole("button", { name: "New folder" }));
    let d = within(await screen.findByRole("dialog", { name: "New folder" }));
    await user.type(d.getByLabelText("Item name"), "Parts");
    await user.click(d.getByRole("button", { name: "Apply name" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    const folder = store.document.library!.folders[0];
    fireEvent.drop(library().getByRole("treeitem", { name: "Parts" }), {
      dataTransfer: {
        types: ["application/x-k511-library"],
        getData: () => JSON.stringify({ kind: "asset", id: "mesh" }),
      },
    });
    expect(store.document.library!.assetFolders.mesh).toBe(folder.id);
    expect(library().getByRole("treeitem", { name: "Cube" })).toHaveAttribute(
      "aria-level",
      "2",
    );
    await user.click(screen.getByRole("button", { name: "Rename" }));
    d = within(await screen.findByRole("dialog", { name: "Rename" }));
    await user.clear(d.getByLabelText("Item name"));
    await user.type(d.getByLabelText("Item name"), "Pieces");
    await user.click(d.getByRole("button", { name: "Apply name" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      library().getByRole("treeitem", { name: "Pieces" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      library().getByRole("treeitem", { name: "Parts" }),
    ).toBeInTheDocument();
  });
  it("opens isolated editing by double click while keeping the same library, viewport and inspector panels", async () => {
    const { user, store } = setup(),
      before = store.document;
    const panel = screen.getByRole("tree", { name: "Library items" });
    expect(
      children().getByRole("treeitem", { name: "Robot one" }),
    ).toHaveAccessibleDescription("Asset: Robot");
    expect(
      within(children().getByRole("treeitem", { name: "Robot two" })).getByText(
        "Robot",
      ),
    ).toBeInTheDocument();
    const divider = screen.getByRole("separator", {
      name: "Resize library and instances",
    });
    fireEvent.keyDown(divider, { key: "End" });
    const split = divider.getAttribute("aria-valuenow");
    expect(store.canUndo).toBe(false);
    await user.dblClick(library().getByRole("treeitem", { name: "Robot" }));
    expect(
      screen.getByRole("heading", { name: "Instances in: Robot" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("tree", { name: "Library items" })).toBe(panel);
    expect(
      screen.getByRole("separator", { name: "Resize library and instances" }),
    ).toHaveAttribute("aria-valuenow", split);
    expect(
      breadcrumb().getByRole("button", { name: "Library" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Editing context")).toHaveTextContent(
      "without context",
    );
    expect(
      children().getByRole("treeitem", { name: "Left arm" }),
    ).toBeInTheDocument();
    expect(
      children().getByRole("treeitem", { name: "Left arm" }),
    ).toHaveAccessibleDescription("Asset: Arm");
    await user.click(children().getByRole("treeitem", { name: "Left arm" }));
    expect(screen.queryByLabelText("Child parent")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Move child (up|down)/ }),
    ).not.toBeInTheDocument();
    expect(store.document).toEqual(before);
    expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
      "Assembly3D",
    );
    await user.dblClick(library().getByRole("treeitem", { name: "Cube" }));
    expect(
      screen.getByRole("heading", { name: "Instances in: Cube" }),
    ).toBeInTheDocument();
    // A MeshObject lists its own parts here, so they can be selected.
    expect(
      within(
        screen.getByRole("tree", { name: "Instances in: Cube" }),
      ).getAllByRole("treeitem").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
      "MeshObject",
    );
  });
  it("descends through contextual levels, protects edits, saves a shared definition, and restores outer selection", async () => {
    const { user, store } = setup(),
      before = store.document;
    await user.dblClick(screen.getByRole("treeitem", { name: "Robot one" }));
    expect(
      screen.getByRole("heading", { name: "Instances in: Robot one" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Editing context")).toHaveTextContent(
      "in context",
    );
    expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
      "Assembly3D",
    );
    await user.dblClick(children().getByRole("treeitem", { name: "Left arm" }));
    expect(
      screen.getByRole("heading", { name: "Instances in: Left arm" }),
    ).toBeInTheDocument();
    expect(
      breadcrumb().getByRole("button", { name: "Left arm" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      children().getByRole("treeitem", { name: "Hand" }),
    ).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Position X"));
    await user.type(screen.getByLabelText("Position X"), "2{Enter}");
    await user.click(breadcrumb().getByRole("button", { name: "Robot one" }));
    const d = within(
      await screen.findByRole("dialog", { name: "Unsaved asset changes" }),
    );
    await user.click(d.getAllByRole("button", { name: "Cancel" }).at(-1)!);
    expect(screen.getByLabelText("Position X")).toHaveValue("2");
    await user.click(breadcrumb().getByRole("button", { name: "Robot one" }));
    await user.click(
      within(
        await screen.findByRole("dialog", { name: "Unsaved asset changes" }),
      ).getByRole("button", { name: "Save Asset" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(
      children().getByRole("treeitem", { name: "Left arm" }),
    ).toBeInTheDocument();
    const inner = store.document.assets.find((a) => a.id === "inner")!;
    expect(
      inner.kind === "assembly" && inner.nodes[0].transform.position[0],
    ).toBe(2);
    expect(inner.revision).toBe(2);
    expect(store.document.instances).toEqual(before.instances);
    await user.click(breadcrumb().getByRole("button", { name: "Scene" }));
    expect(screen.getByRole("treeitem", { name: "Robot one" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
  });
  it("adds library assets to the active assembly and rejects adding itself or an ancestor", async () => {
    const { user, store } = setup(),
      before = store.document;
    await user.dblClick(library().getByRole("treeitem", { name: "Arm" }));
    await user.clear(screen.getByLabelText("Asset name"));
    await user.type(screen.getByLabelText("Asset name"), "Updated arm");
    expect(
      screen.getByRole("heading", { name: "Instances in: Updated arm" }),
    ).toBeInTheDocument();
    await user.click(library().getByRole("treeitem", { name: "Cube" }));
    await user.click(screen.getByRole("button", { name: "Place selected" }));
    await user.click(screen.getByRole("button", { name: "Undo child edit" }));
    expect(screen.getByLabelText("Asset name")).toHaveValue("Updated arm");
    await user.click(screen.getByRole("button", { name: "Redo child edit" }));
    expect(screen.getByLabelText("Asset name")).toHaveValue("Updated arm");
    expect(
      children().getByRole("treeitem", { name: "Cube" }),
    ).toBeInTheDocument();
    expect(store.document).toEqual(before);
    await user.click(library().getByRole("treeitem", { name: "Robot" }));
    await user.click(screen.getByRole("button", { name: "Place selected" }));
    expect(
      screen.getByText(/cannot contain itself or an ancestor/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save Asset" }));
    const asset = store.document.assets.find((a) => a.id === "inner")!;
    expect(asset.kind === "assembly" && asset.nodes.length).toBe(2);
    expect(asset.name).toBe("Updated arm");
  });
});
