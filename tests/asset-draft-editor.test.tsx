import { MemoryResourceRepository } from "@k511/core";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { glbFixture } from "./glbFixture";
import { act, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh, node } from "./fixtures";
function setup() {
  const inner = {
    ...assemblyAsset("inner", "Robot"),
    nodes: [node("Body"), node("Head")],
  };
  const store = new DocumentStore({
    ...createProject(),
    assets: [mesh(), inner],
    instances: [
      assemblyPlacement("inner", "one", "Robot one"),
      assemblyPlacement("inner", "two", "Robot two"),
    ],
  });
  render(<EditorLab documentStore={store} />);
  return { store, user: userEvent.setup() };
}
const dialog = async () =>
  within(await screen.findByRole("region", { name: "Asset draft" }));
const confirm = async () =>
  within(await screen.findByRole("dialog", { name: "Unsaved asset changes" }));
async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.dblClick(
    within(screen.getByRole("tree", { name: "Library items" })).getByRole(
      "treeitem",
      { name: "Robot" },
    ),
  );
  return dialog();
}
describe("asset draft editor", () => {
  it("isolates edits, saves a revision, resets clean state and preserves scene placements", async () => {
    const { store, user } = setup(),
      before = store.document;
    await user.click(screen.getByRole("treeitem", { name: "Robot one" }));
    const d = await open(user);
    expect(d.getByLabelText("Editing context")).toHaveTextContent(
      "without context",
    );
    expect(d.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    await user.clear(d.getByLabelText("Position X"));
    await user.type(d.getByLabelText("Position X"), "3{Enter}");
    expect(store.document).toEqual(before);
    expect(d.getByText(/Unsaved changes/)).toBeInTheDocument();
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    const asset = store.document.assets[1];
    expect(asset.revision).toBe(2);
    expect(
      asset.kind === "assembly" && asset.nodes[0].transform.position[0],
    ).toBe(3);
    expect(store.document.instances).toEqual(before.instances);
    expect(store.lastChange?.publication?.instanceIds).toEqual(["one", "two"]);
    expect(
      (await dialog()).getByText(/No pending changes/),
    ).toBeInTheDocument();
    const cleanUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(cleanUnload);
    expect(cleanUnload.defaultPrevented).toBe(false);
    await user.click(
      (await dialog())
        .getAllByRole("button", { name: "Back to scene" })
        .at(-1)!,
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
  });
  it("protects close and asset switching with Cancel, Discard and Save", async () => {
    const { store, user } = setup(),
      before = store.document,
      d = await open(user);
    await user.clear(d.getByLabelText("Asset name"));
    await user.type(d.getByLabelText("Asset name"), "Robot v2");
    await user.click(
      d.getAllByRole("button", { name: "Back to scene" }).at(-1)!,
    );
    await user.click(
      (await confirm()).getAllByRole("button", { name: "Cancel" }).at(-1)!,
    );
    expect((await dialog()).getByLabelText("Asset name")).toHaveValue(
      "Robot v2",
    );
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Cube" },
      ),
    );
    await user.click(
      (await confirm()).getByRole("button", { name: "Discard" }),
    );
    expect((await dialog()).getByLabelText("Asset name")).toHaveValue("Cube");
    expect(store.document).toEqual(before);
    await user.clear((await dialog()).getByLabelText("Asset name"));
    await user.type((await dialog()).getByLabelText("Asset name"), "New cube");
    await user.click(
      (await dialog())
        .getAllByRole("button", { name: "Back to scene" })
        .at(-1)!,
    );
    await user.click(
      (await confirm()).getByRole("button", { name: "Save Asset" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(store.document.assets[0].name).toBe("New cube");
  });
  it("Discard reloads the published definition and clears local history", async () => {
    const { store, user } = setup(),
      before = store.document,
      d = await open(user);
    await user.click(d.getByRole("button", { name: "Remove instance" }));
    expect(d.queryByRole("treeitem", { name: "Body" })).not.toBeInTheDocument();
    await user.click(d.getByRole("button", { name: "Discard" }));
    expect(
      (await dialog()).getByRole("treeitem", { name: "Body" }),
    ).toBeInTheDocument();
    expect(
      (await dialog()).getByRole("button", { name: "Undo child edit" }),
    ).toBeDisabled();
    expect(store.document).toEqual(before);
  });
  it("retains a stale draft on failed Save and permits recovery with Discard", async () => {
    const { store, user } = setup(),
      d = await open(user);
    await user.clear(d.getByLabelText("Asset name"));
    await user.type(d.getByLabelText("Asset name"), "Pending");
    act(() =>
      store.execute({
        label: "External save",
        apply(doc) {
          doc.assets[1].name = "External";
          doc.assets[1].revision++;
          return doc;
        },
      }),
    );
    const current = store.document;
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    expect(d.getByText(/The asset could not be saved/)).toHaveTextContent(
      "published asset changed",
    );
    expect(d.getByLabelText("Asset name")).toHaveValue("Pending");
    expect(store.document).toEqual(current);
    await user.click(d.getByRole("button", { name: "Discard" }));
    expect((await dialog()).getByLabelText("Asset name")).toHaveValue(
      "External",
    );
  });
  it("protects unapplied child names across selection and closing", async () => {
    const { store, user } = setup(),
      before = store.document,
      d = await open(user);
    await user.clear(d.getByLabelText("Instance name"));
    await user.type(d.getByLabelText("Instance name"), "Unapplied");
    expect(d.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    await user.click(d.getByRole("treeitem", { name: "Head" }));
    expect(d.getByLabelText("Instance name")).toHaveValue("Unapplied");
    await user.click(
      d.getAllByRole("button", { name: "Back to scene" }).at(-1)!,
    );
    expect(
      (await confirm()).getByRole("button", { name: "Save Asset" }),
    ).toBeDisabled();
    await user.click(
      (await confirm()).getAllByRole("button", { name: "Cancel" }).at(-1)!,
    );
    await user.click(
      (await dialog()).getByRole("button", { name: "Reset child fields" }),
    );
    expect((await dialog()).getByLabelText("Instance name")).toHaveValue(
      "Body",
    );
    expect(
      (await dialog()).queryByText(/Apply or reset the pending child fields/),
    ).not.toBeInTheDocument();
    expect(store.document).toEqual(before);
  });
  it("edits a primitive definition without placing extra instances", async () => {
    const { store, user } = setup();
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Cube" },
      ),
    );
    const d = await dialog();
    await user.clear(d.getByLabelText("Color"));
    await user.type(d.getByLabelText("Color"), "#ff0000");
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    const asset = store.document.assets[0];
    expect(asset.kind === "mesh" && asset.material.color).toBe("#ff0000");
    expect(asset.revision).toBe(2);
    expect(store.document.instances).toHaveLength(2);
  });

  it("retains an invalid draft and keeps the live project intact until corrected", async () => {
    const { store, user } = setup(),
      before = store.document,
      d = await open(user);
    await user.clear(d.getByLabelText("Asset name"));
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    expect(d.getByText(/The asset could not be saved/)).toBeInTheDocument();
    expect(store.document).toEqual(before);
    expect(d.getByLabelText("Asset name")).toHaveValue("");
    await user.type(d.getByLabelText("Asset name"), "Corrected");
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    expect(store.document.assets[1].name).toBe("Corrected");
  });
  it("renames an imported GLB definition while retaining its source bytes and materials", async () => {
    const store = new DocumentStore(createProject()),
      resources = new MemoryResourceRepository(),
      bytes = glbFixture();
    await new AssetImport(store, resources).start({
      name: "Parts.glb",
      size: bytes.length,
      arrayBuffer: async () => bytes.slice().buffer,
    });
    const before = store.document;
    render(<EditorLab documentStore={store} resourceRepository={resources} />);
    const user = userEvent.setup();
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Parts" },
      ),
    );
    const d = await dialog();
    expect(d.getByLabelText("Mesh element", { selector: "input" })).toHaveValue(
      "Part_A",
    );
    await user.clear(d.getByLabelText("Asset name"));
    await user.type(d.getByLabelText("Asset name"), "Named parts");
    await user.click(d.getByRole("button", { name: "Save Asset" }));
    expect(store.document.assets[0]).toEqual({
      ...before.assets[0],
      name: "Named parts",
      revision: 2,
    });
    expect(store.document.instances).toEqual(before.instances);
    expect((await resources.get(before.resources[0].id))!.bytes).toEqual(bytes);
  });
});
