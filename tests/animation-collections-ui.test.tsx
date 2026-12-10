import { describe, it, expect } from "vitest";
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
  assemblyAsset,
  assemblyPlacement,
  MemoryResourceRepository,
  type AssetDefinition,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh } from "./fixtures";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
const button = (name: string) => screen.getByRole("button", { name });
async function nameDialog(
  user: ReturnType<typeof userEvent.setup>,
  action: string,
  name: string,
) {
  await user.click(button(action));
  const dialog = screen.getByRole("dialog", { name: action });
  fireEvent.change(within(dialog).getByLabelText("Animation name"), {
    target: { value: name },
  });
  await user.click(within(dialog).getByRole("button", { name: action }));
  if (!within(dialog).queryByRole("alert"))
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: action }),
      ).not.toBeInTheDocument(),
    );
}
describe("animation collection UI", () => {
  it("creates, duplicates, renames, cancels/removes and undoes a Scene collection independent of selection", async () => {
    const asset = mesh(),
      store = new DocumentStore({
        ...createProject(),
        assets: [asset],
        instances: [assemblyPlacement(asset.id, "one", "Model")],
      });
    const user = userEvent.setup();
    render(<EditorLab documentStore={store} />);
    await user.click(screen.getByRole("treeitem", { name: "Model" }));
    expect(
      screen.getByRole("treeitem", { name: "Scene timeline", selected: true }),
    ).toBeInTheDocument();
    expect(store.document.clips ?? []).toEqual([]);
    await nameDialog(user, "New animation", "Idle");
    const first = store.document.clips![0].id;
    expect(
      screen.getByRole("treeitem", { name: "Idle", selected: true }),
    ).toBeInTheDocument();
    await nameDialog(user, "Duplicate animation", "Idle fast");
    expect(store.document.clips).toHaveLength(2);
    const duplicate = store.document.clips![1].id;
    expect(duplicate).not.toBe(first);
    await nameDialog(user, "Rename animation", "idle");
    expect(
      within(screen.getByRole("dialog")).getByRole("alert"),
    ).toHaveTextContent("unique animation name");
    fireEvent.change(screen.getByLabelText("Animation name"), {
      target: { value: "Rest" },
    });
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Rename animation",
      }),
    );
    expect(store.document.clips![1]).toMatchObject({
      id: duplicate,
      name: "Rest",
    });
    const before = store.document;
    await user.click(button("Delete animation"));
    await user.click(
      within(screen.getByRole("dialog"))
        .getAllByRole("button", { name: "Cancel" })
        .at(-1)!,
    );
    expect(store.document).toEqual(before);
    await user.click(button("Delete animation"));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete animation",
      }),
    );
    expect(store.document.clips).toHaveLength(1);
    button("New animation").focus();
    await user.keyboard("{Control>}z{/Control}");
    expect(store.document.clips).toHaveLength(2);
    expect(
      screen.getByRole("treeitem", { name: "Rest", selected: true }),
    ).toBeInTheDocument();
  }, 15000);
  it("keeps assembly collection changes in the active draft, with undo/redo before Save Asset", async () => {
    const asset = assemblyAsset("rig", "Rig"),
      store = new DocumentStore({ ...createProject(), assets: [asset] });
    const user = userEvent.setup();
    render(<EditorLab documentStore={store} />);
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Rig" },
      ),
    );
    await nameDialog(user, "New animation", "Wave");
    expect((store.document.assets[0] as { clips?: unknown[] }).clips).toEqual(
      [],
    );
    expect(
      screen.getByRole("treeitem", { name: "Wave", selected: true }),
    ).toBeInTheDocument();
    await user.click(button("Undo child edit"));
    expect(
      screen.getAllByText(
        "This scope has no animations. Create one to get started.",
      )[0],
    ).toBeInTheDocument();
    await user.click(button("Redo child edit"));
    expect(
      screen.getByRole("treeitem", { name: "Wave", selected: true }),
    ).toBeInTheDocument();
    await user.click(button("Save Asset"));
    expect(store.document.assets[0]).toMatchObject({
      revision: 2,
      clips: [{ name: "Wave" }],
    });
  }, 15000);
  it("removes an embedded source persistently, keeps a duplicate independent and preserves GLB bytes", async () => {
    const bytes = skinnedGlbFixture(),
      resources = new MemoryResourceRepository();
    const record = {
      id: "res",
      name: "rig.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    };
    await resources.put(record, bytes);
    const asset: AssetDefinition = {
      ...assemblyAsset("model", "Model asset"),
      importedModel: { resourceId: "res", info: { boneCount: 2, clips: [] } },
    };
    const store = new DocumentStore({
      ...createProject(),
      assets: [asset],
      resources: [record],
      instances: [assemblyPlacement(asset.id, "one", "Model")],
    });
    const user = userEvent.setup();
    render(<EditorLab documentStore={store} resourceRepository={resources} />);
    await user.dblClick(screen.getByRole("treeitem", { name: "Model" }));
    expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
      "RiggedAssembly",
    );
    await waitFor(() => expect(button("Duplicate animation")).toBeEnabled());
    await nameDialog(user, "Duplicate animation", "bend copy");
    expect(
      screen.getByRole("treeitem", { name: "bend copy", selected: true }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("treeitem", { name: "bend" }));
    await user.click(button("Delete animation"));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Delete animation",
      }),
    );
    await user.click(button("Save Asset"));
    expect(store.document.assets[0]).toMatchObject({
      kind: "assembly",
      hiddenImportedClips: [0],
      importedClips: [{ name: "bend copy" }],
    });
    expect(screen.queryByText("bend", { exact: true })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(
      screen.getAllByRole("button", { name: "Back to scene" }).at(-1)!,
    );
    await user.click(button("Undo"));
    expect(store.document.assets[0]).not.toHaveProperty("hiddenImportedClips");
    expect((await resources.get("res"))?.bytes).toEqual(bytes);
  }, 15000);
});
