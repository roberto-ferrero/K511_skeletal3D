import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  placeAsset,
  assemblyPlacement,
  removeInstances,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh } from "./fixtures";

it("removes several subtrees in one undo step, skipping ids already removed with a parent", () => {
  const store = new DocumentStore({ ...createProject(), assets: [mesh()] });
  store.execute(placeAsset("mesh", "a", "A"));
  store.execute(placeAsset("mesh", "b", "B"));
  store.execute({
    label: "parent",
    apply(doc) {
      doc.instances.find((i) => i.id === "b")!.parentId = "a";
      return doc;
    },
  });
  store.execute(placeAsset("mesh", "c", "C"));
  store.execute(removeInstances(["a", "b"]));
  expect(store.document.instances.map((i) => i.id)).toEqual(["c"]);
  store.undo();
  expect(store.document.instances.map((i) => i.id)).toEqual(["a", "b", "c"]);
});

it("deletes the selected instance with the toolbar button or the Delete key", async () => {
  const store = new DocumentStore({ ...createProject(), assets: [mesh()] });
  store.execute(placeAsset("mesh", "first", "First"));
  store.execute(placeAsset("mesh", "second", "Second"));
  render(<EditorLab documentStore={store} />);
  const user = userEvent.setup();
  const remove = () =>
    screen
      .getByRole("toolbar", { name: "Transform tools" })
      .querySelector("[data-tour=delete-selection]") as HTMLButtonElement;
  expect(remove()).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Remove instance" })).toBeNull();
  await user.click(screen.getByRole("treeitem", { name: "First" }));
  await user.keyboard("{Delete}");
  expect(store.document.instances.map((i) => i.id)).toEqual(["second"]);
  await user.click(screen.getByRole("treeitem", { name: "Second" }));
  expect(remove()).toBeEnabled();
  await user.click(remove());
  expect(store.document.instances).toEqual([]);
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(store.document.instances.map((i) => i.id)).toEqual(["second"]);
});

it("deletes MeshObject parts with the Delete key but keeps the last one", async () => {
  const base = mesh(),
    part = (id: string, name: string, x: number) => ({
      id,
      name,
      source: base.source,
      material: base.material,
      transform: {
        position: [x, 0, 0] as [number, number, number],
        rotation: [0, 0, 0, 1] as [number, number, number, number],
        scale: [1, 1, 1] as [number, number, number],
      },
      visible: true,
    }),
    asset = {
      ...base,
      elements: [part("left", "Left", -1), part("right", "Right", 1)],
    };
  const store = new DocumentStore({
    ...createProject(),
    assets: [asset],
    instances: [assemblyPlacement(asset.id, "one", "One")],
  });
  render(<EditorLab documentStore={store} />);
  const user = userEvent.setup();
  await user.dblClick(screen.getByRole("treeitem", { name: "One" }));
  await user.click(await screen.findByRole("treeitem", { name: "Left" }));
  await user.keyboard("{Delete}");
  expect(screen.queryByRole("treeitem", { name: "Left" })).toBeNull();
  await user.click(screen.getByRole("treeitem", { name: "Right" }));
  const remove = screen
    .getByRole("toolbar", { name: "Transform tools" })
    .querySelector("[data-tour=delete-selection]") as HTMLButtonElement;
  expect(remove).toBeDisabled();
  await user.keyboard("{Delete}");
  expect(screen.getByRole("treeitem", { name: "Right" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Save Asset" }));
  expect(store.document.assets[0]).toMatchObject({
    elements: [{ id: "right" }],
  });
}, 15000);
