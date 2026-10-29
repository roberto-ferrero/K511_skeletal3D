import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
  setInstanceOverride,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { mesh, node } from "./fixtures";
function setup(local = false) {
  const store = new DocumentStore({
    ...createProject(),
    assets: [
      mesh(),
      {
        ...assemblyAsset("robot", "Robot"),
        nodes: [node("Body"), node("Head")],
      },
    ],
    instances: [
      assemblyPlacement("robot", "one", "Robot one"),
      assemblyPlacement("robot", "two", "Robot two"),
    ],
  });
  if (local)
    store.execute(
      setInstanceOverride(
        "one",
        { kind: "node", occurrenceIds: [], id: "Body" },
        ["transform", "position"],
        [3, 0, 0],
      ),
    );
  render(<EditorLab documentStore={store} />);
  return { store, user: userEvent.setup() };
}
const draft = async () =>
  within(await screen.findByRole("region", { name: "Asset draft" }));
const resolver = async () =>
  within(
    await screen.findByRole("dialog", {
      name: "Resolve publication conflicts",
    }),
  );
async function select(
  user: ReturnType<typeof userEvent.setup>,
  scope: ReturnType<typeof within>,
  label: string,
  text: string,
) {
  await user.click(scope.getByLabelText(label, { selector: "input" }));
  await user.click(
    within(
      scope.getByLabelText(label, { selector: '[role="listbox"]' }),
    ).getByText(text, { exact: true }),
  );
}
describe("phase 3.3 authoring UI", () => {
  it("shows inherited/local states, stores equal-default intent, and resets with undo", async () => {
    const { store, user } = setup();
    await user.click(screen.getByRole("treeitem", { name: "Robot one" }));
    const inspector = within(
      screen.getByRole("region", { name: "Linked properties" }),
    );
    expect(inspector.getByText("Inherited from asset")).toBeInTheDocument();
    await user.click(
      inspector.getByRole("button", { name: "Apply local value" }),
    );
    expect(store.document.instances[0].overrides[0].value).toEqual([0, 0, 0]);
    expect(inspector.getByText("Local override")).toBeInTheDocument();
    await user.clear(inspector.getByLabelText("Local Position X"));
    await user.type(inspector.getByLabelText("Local Position X"), "5");
    expect(
      inspector.getByLabelText("Property", { selector: "input" }),
    ).toBeDisabled();
    await user.click(
      inspector.getByRole("button", { name: "Apply local value" }),
    );
    expect(store.document.instances[0].overrides[0].value).toEqual([5, 0, 0]);
    expect(store.document.instances[1].overrides).toEqual([]);
    await user.click(inspector.getByRole("button", { name: "Reset to Asset" }));
    expect(store.document.instances[0].overrides).toEqual([]);
    expect(inspector.getByText("Inherited from asset")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document.instances[0].overrides[0].value).toEqual([5, 0, 0]);
  });
  it("keeps deletion and retained overrides pending until explicit remap, then undoes publication coherently", async () => {
    const { store, user } = setup(true),
      before = store.document;
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Robot" },
      ),
    );
    await user.click(
      (await draft()).getByRole("button", { name: "Remove instance" }),
    );
    await user.click(
      (await draft()).getByRole("button", { name: "Save Asset" }),
    );
    let d = await resolver();
    expect(d.getByText("[3,0,0]")).toBeInTheDocument();
    expect(
      d.getByRole("button", { name: "Publish resolved revision" }),
    ).toBeDisabled();
    expect(store.document).toEqual(before);
    await user.click(d.getAllByRole("button", { name: "Cancel" }).at(-1)!);
    expect(
      (await draft()).queryByRole("treeitem", { name: "Body" }),
    ).not.toBeInTheDocument();
    await user.click(
      (await draft()).getByRole("button", { name: "Save Asset" }),
    );
    d = await resolver();
    await select(user, d, "Resolution 1", "Remap local value");
    expect(
      d.getByRole("button", { name: "Publish resolved revision" }),
    ).toBeDisabled();
    await select(user, d, "Replacement target 1", "Head (node)");
    await user.click(
      d.getByRole("button", { name: "Publish resolved revision" }),
    );
    expect(store.document.assets[1].revision).toBe(2);
    expect(store.document.instances[0].overrides[0].target).toEqual({
      kind: "node",
      occurrenceIds: [],
      id: "Head",
    });
    expect(store.document.instances[0].overrides[0].value).toEqual([3, 0, 0]);
    await user.click(
      (await draft()).getAllByRole("button", { name: "Back to scene" }).at(-1)!,
    );
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(store.document.assets[1].revision).toBe(2);
  });
  it("requires explicit discard and retains choices on a stale live project", async () => {
    const { store, user } = setup(true);
    await user.dblClick(
      within(screen.getByRole("tree", { name: "Library items" })).getByRole(
        "treeitem",
        { name: "Robot" },
      ),
    );
    await user.click(
      (await draft()).getByRole("button", { name: "Remove instance" }),
    );
    await user.click(
      (await draft()).getByRole("button", { name: "Save Asset" }),
    );
    let d = await resolver();
    await select(user, d, "Resolution 1", "Discard local value");
    act(() =>
      store.execute({
        label: "Host rename",
        apply(doc) {
          doc.name = "Changed by host";
          return doc;
        },
      }),
    );
    const before = store.document;
    await user.click(
      d.getByRole("button", { name: "Publish resolved revision" }),
    );
    expect(d.getByRole("alert")).toHaveTextContent("project changed");
    expect(store.document).toEqual(before);
    expect(d.getByLabelText("Resolution 1", { selector: "input" })).toHaveValue(
      "Discard local value",
    );
    await user.click(d.getAllByRole("button", { name: "Cancel" }).at(-1)!);
    await user.click(
      (await draft()).getByRole("button", { name: "Save Asset" }),
    );
    d = await resolver();
    await select(user, d, "Resolution 1", "Discard local value");
    await user.click(
      d.getByRole("button", { name: "Publish resolved revision" }),
    );
    expect(store.document.instances[0].overrides).toEqual([]);
    expect(store.document.name).toBe("Changed by host");
  });
});
