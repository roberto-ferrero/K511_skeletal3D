import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  assemblyAsset,
  createProject,
  DocumentStore,
  MemoryResourceRepository,
  placeAsset,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { mesh, node } from "./fixtures";
import { glbFixture } from "./glbFixture";

function setup() {
  const store = new DocumentStore({ ...createProject(), assets: [mesh()] });
  store.execute(placeAsset("mesh", "a", "First"));
  store.execute(placeAsset("mesh", "b", "Second"));
  render(<EditorLab documentStore={store} />);
  return { store, user: userEvent.setup() };
}
async function group(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("treeitem", { name: "First" }));
  await user.keyboard("{Control>}");
  await user.click(screen.getByRole("treeitem", { name: "Second" }));
  await user.keyboard("{/Control}");
  expect(
    screen.getByRole("tree", { name: "Instances in: Scene" }),
  ).toHaveAttribute("aria-multiselectable", "true");
  expect(screen.getByRole("treeitem", { name: "First" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await user.click(screen.getByRole("button", { name: "Group selection" }));
  return within(screen.getByRole("dialog"));
}
describe("assembly workbench", () => {
  it("isolates child edits, adds references, and groups the selection atomically", async () => {
    const { store, user } = setup(),
      before = store.document,
      dialog = await group(user);
    await user.clear(dialog.getByLabelText("Assembly name"));
    await user.type(dialog.getByLabelText("Assembly name"), "Robot");
    expect(
      dialog.getByRole("heading", { name: "Instances in: Robot" }),
    ).toBeInTheDocument();
    expect(dialog.queryByLabelText("Child parent")).not.toBeInTheDocument();
    expect(
      dialog.queryByRole("button", { name: /Move child (up|down)/ }),
    ).not.toBeInTheDocument();
    expect(
      dialog.getByRole("treeitem", { name: "First" }),
    ).toHaveAccessibleDescription("Asset: Cube");
    await user.clear(dialog.getByLabelText("Instance name"));
    await user.type(dialog.getByLabelText("Instance name"), "Body");
    await user.click(dialog.getByRole("button", { name: "Rename instance" }));
    await user.clear(dialog.getByLabelText("Position X"));
    await user.type(dialog.getByLabelText("Position X"), "4{Enter}");
    await user.click(
      dialog.getByLabelText("Child asset", { selector: "input" }),
    );
    // JSDOM has no dropdown geometry; follow the DS text-selection pattern.
    await user.click(
      dialog.getByRole("option", { name: "Cube", hidden: true }),
    );
    await user.click(dialog.getByRole("button", { name: "Add child" }));
    expect(store.document).toEqual(before);
    await user.click(
      dialog.getByRole("button", { name: "Create assembly asset" }),
    );
    const asset = store.document.assets.find((asset) => asset.name === "Robot");
    expect(asset?.kind).toBe("assembly");
    if (asset?.kind !== "assembly") throw new Error("Missing assembly");
    expect(asset.nodes.map((node) => node.name)).toEqual([
      "Body",
      "Second",
      "Cube",
    ]);
    expect(asset.nodes[0]).toMatchObject({
      id: "a",
      transform: { position: [4, 0, 0] },
    });
    expect(store.document.instances).toHaveLength(1);
    const saved = store.document;
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(store.document).toEqual(saved);
  });
  it("discards removals on Cancel and supports keyboard additive selection", async () => {
    const { store, user } = setup(),
      before = store.document;
    await user.click(screen.getByRole("treeitem", { name: "First" }));
    await user.keyboard("{ArrowDown}{Control>} {/Control}");
    expect(screen.getByRole("treeitem", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Group selection" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Remove instance" }));
    expect(
      dialog.queryByRole("treeitem", { name: "First" }),
    ).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Undo child edit" }));
    expect(dialog.getByRole("treeitem", { name: "First" })).toBeInTheDocument();
    await user.click(dialog.getAllByRole("button", { name: "Cancel" }).at(-1)!);
    expect(store.document).toEqual(before);
  });
  it("refuses a stale composition without overwriting host edits", async () => {
    const { store, user } = setup(),
      dialog = await group(user);
    act(() =>
      store.execute({
        label: "Host edit",
        apply(doc) {
          doc.name = "Changed externally";
          return doc;
        },
      }),
    );
    const current = store.document;
    await user.click(
      dialog.getByRole("button", { name: "Create assembly asset" }),
    );
    expect(
      dialog.getByText(/The project changed while composing/),
    ).toHaveAttribute("role", "alert");
    expect(store.document).toEqual(current);
  });
  it("composes a new copy with a nested assembly reference and preserves the existing definition", async () => {
    const inner = { ...assemblyAsset("inner", "Inner"), nodes: [node("part")] };
    const store = new DocumentStore({
      ...createProject(),
      assets: [mesh(), inner],
    });
    store.execute(placeAsset("inner", "original"));
    render(<EditorLab documentStore={store} />);
    const user = userEvent.setup();
    await user.click(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: "Inner" }),
    );
    await user.click(screen.getByRole("button", { name: "Compose a copy" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.click(
      dialog.getByLabelText("Child asset", { selector: "input" }),
    );
    await user.click(dialog.getByText("Inner", { exact: true }));
    await user.click(dialog.getByRole("button", { name: "Add child" }));
    await user.click(
      dialog.getByRole("button", { name: "Create assembly asset" }),
    );
    expect(store.document.assets.find((asset) => asset.id === "inner")).toEqual(
      inner,
    );
    const copy = store.document.assets.at(-1);
    expect(
      copy?.kind === "assembly" && copy.nodes.map((node) => node.assetId),
    ).toEqual(["mesh", "inner"]);
    expect(store.document.instances).toHaveLength(2);
  });
  it("converts real decoded GLB parts into editable children and preserves the original library asset", async () => {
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
    await user.click(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: "Parts" }),
    );
    await user.click(screen.getByRole("button", { name: "Convert GLB parts" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getAllByRole("treeitem")).toHaveLength(2);
    await user.clear(dialog.getByLabelText("Position X"));
    await user.type(dialog.getByLabelText("Position X"), "5{Enter}");
    expect(store.document).toEqual(before);
    await user.click(
      dialog.getByRole("button", { name: "Create assembly asset" }),
    );
    expect(store.document.assets[0]).toEqual(before.assets[0]);
    expect(store.document.instances[0].id).toBe(before.instances[0].id);
    const converted = store.document.assets.at(-1);
    expect(
      converted?.kind === "assembly" &&
        converted.nodes[0].transform.position[0],
    ).toBe(5);
    expect(await resources.list()).toEqual(before.resources);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
  });
  it("cancels an asynchronous part conversion without opening or publishing a stale composition", async () => {
    const store = new DocumentStore(createProject()),
      resources = new MemoryResourceRepository(),
      bytes = glbFixture();
    await new AssetImport(store, resources).start({
      name: "Parts.glb",
      size: bytes.length,
      arrayBuffer: async () => bytes.slice().buffer,
    });
    const before = store.document,
      resource = await resources.get(before.resources[0].id);
    let finish!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    vi.spyOn(resources, "get").mockImplementation(async () => {
      await gate;
      return resource;
    });
    render(<EditorLab documentStore={store} resourceRepository={resources} />);
    const user = userEvent.setup();
    await user.click(
      within(
        screen.getByRole("tree", { name: "Instances in: Scene" }),
      ).getByRole("treeitem", { name: "Parts" }),
    );
    await user.click(screen.getByRole("button", { name: "Convert GLB parts" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await act(async () => {
      finish();
      await gate;
    });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(store.document).toEqual(before);
  });
});
