import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  instanceMaterialColor,
  placeAsset,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh } from "./fixtures";

function setup() {
  const store = new DocumentStore({ ...createProject(), assets: [mesh()] });
  store.execute(placeAsset("mesh", "first", "Original"));
  render(<EditorLab documentStore={store} />);
  return { store, user: userEvent.setup() };
}
describe("multiple instance authoring", () => {
  it("places a named copy, selects it, renames it and selects each independent transform in the tree", async () => {
    const { store, user } = setup();
    await user.click(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Cube" },
      ),
    );
    await user.click(screen.getByRole("button", { name: "Place selected" }));
    const dialog = screen.getByRole("dialog");
    await user.clear(within(dialog).getByLabelText("Instance name"));
    await user.type(within(dialog).getByLabelText("Instance name"), "Second");
    await user.click(
      within(dialog).getByRole("button", { name: "Place instance" }),
    );
    expect(store.document.assets).toHaveLength(1);
    expect(screen.getByRole("treeitem", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.clear(screen.getByLabelText("Position X"));
    await user.type(screen.getByLabelText("Position X"), "4{Enter}");
    expect(store.document.instances[0].transform.position[0]).toBe(0);
    await user.clear(screen.getByLabelText("Instance name"));
    await user.type(screen.getByLabelText("Instance name"), "Renamed");
    await user.click(screen.getByRole("button", { name: "Rename instance" }));
    expect(screen.getByRole("treeitem", { name: "Renamed" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("treeitem", { name: "Original" }));
    expect(screen.getByLabelText("Position X")).toHaveValue("0");
    await user.click(screen.getByRole("treeitem", { name: "Renamed" }));
    expect(screen.getByLabelText("Position X")).toHaveValue("4");
  });
  it("edits and resets local color, removes one copy and undoes without changing the asset", async () => {
    const { store, user } = setup();
    await user.click(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Cube" },
      ),
    );
    await user.click(screen.getByRole("button", { name: "Place selected" }));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Place instance",
      }),
    );
    const second = store.document.instances[1];
    await user.clear(screen.getByLabelText("Instance color"));
    await user.type(screen.getByLabelText("Instance color"), "#ff0000");
    await user.click(screen.getByRole("button", { name: "Apply color" }));
    expect(instanceMaterialColor(store.document.instances[1])).toBe("#ff0000");
    expect(store.document.instances[0].overrides).toEqual([]);
    expect(store.document.assets[0]).toEqual(mesh());
    await user.click(screen.getByRole("button", { name: "Reset color" }));
    expect(store.document.instances[1].overrides).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(instanceMaterialColor(store.document.instances[1])).toBe("#ff0000");
    await user.click(screen.getByRole("button", { name: "Remove instance" }));
    expect(store.document.instances.map((i) => i.id)).toEqual(["first"]);
    expect(
      screen.getByText("Select an object in the viewport or instance list."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances[1].id).toBe(second.id);
    expect(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: second.name }),
    ).toHaveAttribute("aria-selected", "true");
  });
  it("keeps a failed duplicate-name placement out of history and localizes the new controls", async () => {
    const { store, user } = setup(),
      before = store.document;
    await user.click(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Cube" },
      ),
    );
    await user.click(screen.getByRole("button", { name: "Place selected" }));
    const dialog = screen.getByRole("dialog");
    await user.clear(within(dialog).getByLabelText("Instance name"));
    await user.type(within(dialog).getByLabelText("Instance name"), "Original");
    await user.click(
      within(dialog).getByRole("button", { name: "Place instance" }),
    );
    expect(
      screen.getByText("Use a unique sibling name with 1–160 characters."),
    ).toBeInTheDocument();
    expect(store.document).toEqual(before);
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Español" }));
    expect(
      screen.getByRole("button", { name: "Colocar selección" }),
    ).toBeInTheDocument();
  });
});
