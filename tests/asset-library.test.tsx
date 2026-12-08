import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  MemoryResourceRepository,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
import { glbFixture } from "./glbFixture";

function setup() {
  const store = new DocumentStore(createProject()),
    repo = new MemoryResourceRepository();
  const view = render(
    <EditorLab documentStore={store} resourceRepository={repo} />,
  );
  return { ...view, store, repo, user: userEvent.setup() };
}
async function upload(user: ReturnType<typeof userEvent.setup>, file: File) {
  await user.click(screen.getByRole("button", { name: "Import GLB" }));
  await user.upload(await screen.findByLabelText("GLB file"), file);
}
describe("asset library flow", () => {
  it("imports a skin through the dialog, exposes its internal clips only in asset editing, and undoes publication", async () => {
    const { user, store } = setup(),
      bytes = skinnedGlbFixture();
    const file = new File([bytes.slice().buffer], "character.glb", {
      type: "model/gltf-binary",
    });
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => bytes.slice().buffer,
    });
    await upload(user, file);
    expect(await screen.findByText("Imported")).toBeInTheDocument();
    expect(screen.getByText(/Imported skeleton · 2 bones/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Convert GLB parts" }),
    ).not.toBeInTheDocument();
    const saved = store.document;
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "character" },
      ),
    );
    expect(
      screen.getByText("Assembly with an imported skeleton"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tree", { name: "Animations" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Back to scene" }));
    expect(store.document).toEqual(saved);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.assets).toHaveLength(0);
  });

  it("creates a named sphere, selects its instance, edits transforms and undoes atomically", async () => {
    const { user, store } = setup();
    expect(screen.getByText("Your library is empty")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add primitive" }));
    await user.type(screen.getByLabelText("Asset name"), "Ball");
    await user.click(screen.getByRole("textbox", { name: "Shape" }));
    // JSDOM has no layout: Floating UI hides detached menus. Browser coverage verifies the visible selector.
    await user.click(screen.getByText("Sphere", { exact: true }));
    await user.click(screen.getByRole("button", { name: "Create asset" }));
    expect(store.document.assets[0]).toMatchObject({
      name: "Ball",
      source: { shape: "sphere" },
    });
    expect(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: "Ball" }),
    ).toHaveAttribute("aria-selected", "true");
    const x = screen.getByLabelText("Position X");
    await user.clear(x);
    await user.type(x, "4{Enter}");
    expect(store.document.instances[0].transform.position[0]).toBe(4);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances[0].transform.position[0]).toBe(0);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.assets).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(store.document.assets).toHaveLength(1);
  });
  it("rejects invalid primitive fields and lets the author cancel without an edit", async () => {
    const { user, store } = setup();
    await user.click(screen.getByRole("button", { name: "Add primitive" }));
    await user.clear(screen.getByLabelText("Roughness"));
    await user.click(screen.getByRole("button", { name: "Create asset" }));
    expect(screen.getByText(/Check the name, hexadecimal/)).toBeInTheDocument();
    expect(store.canUndo).toBe(false);
    await user.click(
      within(screen.getByRole("dialog"))
        .getAllByRole("button", { name: "Cancel" })
        .at(-1)!,
    );
    expect(store.canUndo).toBe(false);
  });
  it("shows loading, failure and retry, then retains the original bytes and selects the imported asset", async () => {
    const { user, store, repo } = setup();
    const bytes = glbFixture();
    const file = new File([bytes.slice().buffer], "offset.glb", {
      type: "model/gltf-binary",
    });
    const read = vi
      .fn()
      .mockResolvedValueOnce(new ArrayBuffer(0))
      .mockResolvedValueOnce(bytes.buffer);
    Object.defineProperty(file, "arrayBuffer", { value: read });
    await upload(user, file);
    expect(await screen.findByText("Import failed")).toBeInTheDocument();
    expect(store.canUndo).toBe(false);
    await user.click(screen.getByRole("button", { name: "Retry import" }));
    expect(await screen.findByText("Imported")).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: "offset" }),
    ).toHaveAttribute("aria-selected", "true");
    expect((await repo.get(store.document.resources[0].id))?.bytes).toEqual(
      bytes,
    );
    await user.click(screen.getByRole("button", { name: "Español" }));
    expect(
      screen.getByRole("button", { name: "Añadir primitiva" }),
    ).toBeInTheDocument();
  });
  it("announces cancellation while a file is loading and ignores its late completion", async () => {
    const { user, store, repo } = setup();
    const file = new File(["x"], "pending.glb");
    let complete!: (bytes: ArrayBuffer) => void;
    Object.defineProperty(file, "arrayBuffer", {
      value: () =>
        new Promise<ArrayBuffer>((resolve) => {
          complete = resolve;
        }),
    });
    await upload(user, file);
    expect(screen.getByText("Importing…")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel import" }));
    expect(screen.getByText("Import cancelled")).toBeInTheDocument();
    complete(glbFixture().slice().buffer);
    await waitFor(() => expect(store.canUndo).toBe(false));
    expect(await repo.list()).toEqual([]);
  });
});
