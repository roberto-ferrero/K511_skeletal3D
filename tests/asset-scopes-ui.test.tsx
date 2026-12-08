import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
  MemoryResourceRepository,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { mesh } from "./fixtures";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
import { glbFixture } from "./glbFixture";

const library = () =>
  within(screen.getByRole("tree", { name: "Library items" }));
it("keeps Scene/parent scope on selection and opens an imported internal timeline only on edit", async () => {
  const store = new DocumentStore(createProject()),
    resources = new MemoryResourceRepository(),
    bytes = skinnedGlbFixture();
  await new AssetImport(store, resources).start({
    name: "Character.glb",
    size: bytes.length,
    arrayBuffer: async () => bytes.slice().buffer,
  });
  const id = store.document.assets[0].id;
  store.execute({
    label: "Parent",
    apply(doc) {
      doc.assets.push({
        ...assemblyAsset("parent", "Parent"),
        nodes: [assemblyPlacement(id, "child", "Character child")],
      });
      doc.instances.push(
        assemblyPlacement("parent", "parent-one", "Parent one"),
      );
      return doc;
    },
  });
  const user = userEvent.setup();
  render(<EditorLab documentStore={store} resourceRepository={resources} />);
  await user.click(
    within(screen.getByRole("tree", { name: "Instances in: Scene" })).getByRole(
      "treeitem",
      { name: "Character" },
    ),
  );
  expect(
    screen.getByText("Timeline411 · Scene / Scene timeline"),
  ).toBeInTheDocument();
  // Scene lists only its own timeline, never the selected character's clips.
  expect(
    within(screen.getByRole("tree", { name: "Animations" }))
      .getAllByRole("treeitem")
      .map((item) => item.textContent),
  ).toEqual(["Scene timeline"]);
  await user.dblClick(library().getByRole("treeitem", { name: "Parent" }));
  expect(screen.getByText("Timeline411 · Parent")).toBeInTheDocument();
  await user.click(screen.getByRole("treeitem", { name: "Character child" }));
  expect(screen.getByText("Timeline411 · Parent")).toBeInTheDocument();
  await user.dblClick(
    screen.getByRole("treeitem", { name: "Character child" }),
  );
  expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
    "RiggedAssembly",
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Duplicate animation" }),
    ).toBeEnabled(),
  );
  expect(
    screen.getByText("Timeline411 · Character / bend"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("treeitem", { name: "bend", selected: true }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
}, 15000);
it("edits primitive content relative to the asset origin, with draft/publication undo and no internal timeline", async () => {
  const asset = mesh(),
    store = new DocumentStore({
      ...createProject(),
      assets: [asset],
      instances: [assemblyPlacement(asset.id, "one", "One")],
    });
  const user = userEvent.setup();
  render(<EditorLab documentStore={store} />);
  await user.dblClick(screen.getByRole("treeitem", { name: "One" }));
  expect(
    screen.queryByRole("button", { name: "New animation" }),
  ).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Instance name")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Move" })).toBeEnabled();
  const input = screen.getByLabelText("Position X");
  await user.clear(input);
  await user.type(input, "2{Enter}");
  expect(store.document.assets[0]).not.toHaveProperty("elements");
  await user.click(screen.getByRole("button", { name: "Undo child edit" }));
  expect(screen.getByLabelText("Position X")).toHaveValue("0");
  await user.click(screen.getByRole("button", { name: "Redo child edit" }));
  await user.click(screen.getByRole("button", { name: "Save Asset" }));
  expect(store.document.assets[0]).toMatchObject({
    elements: [{ transform: { position: [2, 0, 0] } }],
  });
  expect(store.document.instances[0].transform.position).toEqual([0, 0, 0]);
  await user.clear(screen.getByLabelText("Position Z"));
  await user.type(screen.getByLabelText("Position Z"), "1{Enter}");
  await user.click(screen.getByRole("button", { name: "Save Asset" }));
  expect(store.document.assets[0]).toMatchObject({
    revision: 3,
    elements: [{ transform: { position: [2, 0, 1] } }],
  });
  await user.click(
    screen.getAllByRole("button", { name: "Back to scene" }).at(-1)!,
  );
  expect(
    screen.getByText("Timeline411 · Scene / Scene timeline"),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Undo" }));
  await user.click(screen.getByRole("button", { name: "Undo" }));
  expect(store.document.assets[0]).toEqual(asset);
}, 15000);
it("selects private parts in a static GLB without exposing instance-name controls", async () => {
  const store = new DocumentStore(createProject()),
    resources = new MemoryResourceRepository(),
    bytes = glbFixture();
  await new AssetImport(store, resources).start({
    name: "Parts.glb",
    size: bytes.length,
    arrayBuffer: async () => bytes.slice().buffer,
  });
  const user = userEvent.setup();
  render(<EditorLab documentStore={store} resourceRepository={resources} />);
  await user.dblClick(library().getByRole("treeitem", { name: "Parts" }));
  const selector = await screen.findByLabelText("Mesh element", {
    selector: "input",
  });
  expect(selector).toHaveValue("Part_A");
  await user.click(
    within(screen.getByRole("tree", { name: "Instances in: Parts" })).getByRole(
      "treeitem",
      { name: "Part_B" },
    ),
  );
  expect(selector).toHaveValue("Part_B");
  expect(screen.getByLabelText("Position X")).toHaveValue("-1");
  expect(screen.queryByLabelText("Instance name")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
}, 15000);
