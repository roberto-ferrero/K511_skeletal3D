import { it, expect } from "vitest";
import {
  render,
  screen,
  within,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  assemblyPlacement,
  MemoryResourceRepository,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { mesh } from "./fixtures";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
const button = (name: string) => screen.getByRole("button", { name });
const library = () =>
  within(screen.getByRole("tree", { name: "Library items" }));
for (const context of [false, true])
  it(
    "copies private MeshObject content " +
      (context ? "in context" : "in isolation") +
      " with undo/publication",
    async () => {
      const owner = mesh(),
        donor = {
          ...mesh(),
          id: "donor",
          name: "Donor",
          source: { type: "primitive" as const, shape: "sphere" as const },
        };
      const store = new DocumentStore({
        ...createProject(),
        assets: [owner, donor],
        instances: [assemblyPlacement(owner.id, "one", "Owner instance")],
      });
      const user = userEvent.setup();
      render(<EditorLab documentStore={store} />);
      await user.dblClick(
        context
          ? screen.getByRole("treeitem", { name: "Owner instance" })
          : library().getByRole("treeitem", { name: "Cube" }),
      );
      await user.click(library().getByRole("treeitem", { name: "Donor" }));
      await user.click(button("Place selected"));
      expect(screen.getByRole("textbox", { name: "Mesh element" })).toHaveValue(
        "Donor",
      );
      expect(store.document.assets[0]).not.toHaveProperty("elements");
      await user.click(button("Undo child edit"));
      expect(screen.getByRole("textbox", { name: "Mesh element" })).toHaveValue(
        "Cube",
      );
      await user.click(button("Redo child edit"));
      await user.click(button("Save Asset"));
      expect(store.document.assets).toHaveLength(2);
      expect(
        store.document.assets[0].kind === "mesh" &&
          store.document.assets[0].elements,
      ).toHaveLength(2);
      expect(store.document.assets[1]).not.toHaveProperty("elements");
    },
    15000,
  );
it("exposes imported components, edits Base and Animation independently, and isolates a mesh", async () => {
  const store = new DocumentStore(createProject()),
    resources = new MemoryResourceRepository(),
    bytes = skinnedGlbFixture();
  await new AssetImport(store, resources).start({
    name: "Character.glb",
    size: bytes.length,
    arrayBuffer: async () => bytes.slice().buffer,
  });
  const user = userEvent.setup();
  const view = render(
    <EditorLab documentStore={store} resourceRepository={resources} />,
  );
  await user.dblClick(library().getByRole("treeitem", { name: "Character" }));
  await user.click(await screen.findByRole("treeitem", { name: "Tip" }));
  const inspector = () =>
    within(screen.getByRole("region", { name: "Imported component" }));
  await user.click(inspector().getByRole("button", { name: "Rest" }));
  const x = inspector().getByRole("textbox", { name: "Position X" });
  fireEvent.focus(x);
  fireEvent.change(x, { target: { value: "0.5" } });
  fireEvent.keyDown(x, { key: "Enter" });
  await user.click(button("Save Asset"));
  expect(
    store.document.assets[0].kind === "assembly" &&
      store.document.assets[0].importedModel?.overrides?.[0].transform
        ?.position,
  ).toEqual([0.5, 1, 0]);
  await user.click(inspector().getByRole("button", { name: "Pose" }));
  const z = inspector().getByRole("textbox", { name: "Rotation Z" });
  fireEvent.focus(z);
  fireEvent.change(z, { target: { value: "30" } });
  fireEvent.keyDown(z, { key: "Enter" });
  await waitFor(() => expect(button("Save animation")).toBeEnabled());
  await user.click(button("Save animation"));
  await user.click(button("Save Asset"));
  const asset = store.document.assets[0];
  expect(
    asset.kind === "assembly" && asset.importedClips?.[0].timeline,
  ).toBeTruthy();
  expect(
    asset.kind === "assembly" &&
      asset.importedModel?.overrides?.[0].transform?.rotation,
  ).toEqual([0, 0, 0, 1]);
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--track"),
  ).toHaveLength(0);
  await user.dblClick(screen.getByRole("treeitem", { name: "Body" }));
  expect(
    screen.getByRole("heading", { name: "Instances in: Body" }),
  ).toBeInTheDocument();
  expect(
    inspector().getByRole("heading", { name: "Body" }),
  ).toBeInTheDocument();
  await user.click(screen.getByTitle("Parent component"));
  expect(
    await screen.findByRole("treeitem", { name: "Tip" }),
  ).toBeInTheDocument();
}, 20000);
