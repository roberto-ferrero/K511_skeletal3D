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
  // Bones are edited in the Rig panel, as in a rig built in the editor.
  await user.click(
    (await screen.findAllByRole("treeitem", { name: "Tip" }))[0]!,
  );
  const rig = () => within(screen.getByRole("region", { name: "Rig" }));
  const inspector = () =>
    within(screen.getByRole("region", { name: "Imported component" }));
  expect(
    screen.queryByRole("region", { name: "Imported component" }),
  ).toBeNull();
  await user.click(rig().getByRole("button", { name: "Skeleton" }));
  const restZ = rig().getByRole("textbox", {
    name: "Rest rotation · degrees Z",
  });
  fireEvent.change(restZ, { target: { value: "90" } });
  await user.click(rig().getByRole("button", { name: "Apply rest edit" }));
  await user.click(button("Save Asset"));
  const rest = () => {
    const asset = store.document.assets[0];
    return (
      asset.kind === "assembly" &&
      asset.importedModel?.overrides?.[0].transform?.rotation.map(
        (v) => Math.round(v * 1e4) / 1e4,
      )
    );
  };
  expect(rest()).toEqual([0, 0, 0.7071, 0.7071]);
  await user.click(rig().getByRole("button", { name: "Pose" }));
  const z = rig().getByRole("textbox", { name: "FK rotation · degrees Z" });
  fireEvent.change(z, { target: { value: "30" } });
  await user.click(rig().getByRole("button", { name: "Apply pose" }));
  await waitFor(() => expect(button("Save animation")).toBeEnabled());
  await user.click(button("Save animation"));
  await user.click(button("Save Asset"));
  const asset = store.document.assets[0];
  expect(
    asset.kind === "assembly" && asset.importedClips?.[0].timeline,
  ).toBeTruthy();
  // The pose is keyed in the clip; the rest stays as edited.
  expect(rest()).toEqual([0, 0, 0.7071, 0.7071]);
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
    (await screen.findAllByRole("treeitem", { name: "Tip" }))[0],
  ).toBeInTheDocument();
}, 20000);
