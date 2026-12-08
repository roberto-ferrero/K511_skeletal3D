import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createProject, DocumentStore, type AssemblyAsset } from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { arm } from "./rigFixture";
import { mesh, node } from "./fixtures";
async function setup(withRig = true) {
  const asset = arm();
  if (!withRig) delete asset.rig;
  const store = new DocumentStore({
    ...createProject(),
    assets: [mesh(), asset],
    instances: [{ ...node("copy", asset.id), overrides: [] }],
  });
  const user = userEvent.setup();
  render(<EditorLab documentStore={store} />);
  await user.dblClick(screen.getByRole("treeitem", { name: "Arm" }));
  return { store, user, asset };
}
async function select(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  name: string,
) {
  const input = screen.getByLabelText(label, { selector: "input" });
  await user.click(input);
  const list = document.getElementById(input.getAttribute("aria-controls")!)!;
  await user.click(within(list).getByRole("option", { name, hidden: true }));
}
describe("rig authoring inspector", () => {
  it("creates a named connected skeleton in a private draft, publishes and undoes it", async () => {
    const { store, user } = await setup(false),
      before = store.document;
    await user.click(screen.getByRole("button", { name: "Create rig" }));
    await user.click(screen.getByRole("button", { name: "Add root bone" }));
    await user.clear(screen.getByLabelText("Bone name"));
    await user.type(screen.getByLabelText("Bone name"), "Shoulder");
    await user.clear(screen.getByLabelText("Bone length"));
    await user.type(screen.getByLabelText("Bone length"), "2");
    expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    await user.clear(screen.getByLabelText("Rest rotation · degrees Z"));
    await user.type(screen.getByLabelText("Rest rotation · degrees Z"), "45");
    await user.click(screen.getByRole("button", { name: "Apply rest edit" }));
    await user.click(screen.getByRole("button", { name: "Add child bone" }));
    expect(store.document).toEqual(before);
    await user.click(screen.getByRole("button", { name: "Save Asset" }));
    const saved = store.document.assets[1] as AssemblyAsset;
    expect(saved.rig!.bones).toHaveLength(2);
    expect(saved.rig!.bones[0]).toMatchObject({ name: "Shoulder", length: 2 });
    expect(saved.rig!.bones[1].rest.position).toEqual([0, 2, 0]);
    expect(saved.rig!.bones[0].rest.rotation[2]).toBeCloseTo(
      Math.sin(Math.PI / 8),
    );
    await user.click(screen.getByRole("button", { name: "Back to scene" }));
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
  });
  it("rebinds and unbinds without changing piece transforms and supports draft undo", async () => {
    const { store, user, asset } = await setup();
    await select(user, "Binding bone", "Middle");
    await user.click(screen.getByRole("button", { name: "Bind / rebind" }));
    await user.click(screen.getByRole("button", { name: "Unbind" }));
    await user.click(screen.getByRole("button", { name: "Undo child edit" }));
    await user.click(screen.getByRole("button", { name: "Save Asset" }));
    const saved = store.document.assets[1] as AssemblyAsset;
    expect(saved.nodes.map((n) => n.transform)).toEqual(
      asset.nodes.map((n) => n.transform),
    );
    expect(
      saved.rig!.bindings.find(
        (b) => b.target.kind === "node" && b.target.id === "upper",
      )!.boneId,
    ).toBe("mid");
  });
  it("previews unreachable IK targets without changing rest data, dirty state or authored history", async () => {
    const { store, user } = await setup(),
      before = store.document;
    await user.click(screen.getByRole("button", { name: "Pose" }));
    await select(user, "IK control", "Goal");
    await user.clear(screen.getByLabelText("Control position X"));
    await user.type(screen.getByLabelText("Control position X"), "100");
    await user.click(screen.getByRole("button", { name: "Apply pose" }));
    expect(screen.getByText(/Target clamped/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Undo child edit" }),
    ).toBeDisabled();
    expect(store.document).toEqual(before);
    await user.click(screen.getByRole("button", { name: "Reset pose" }));
    expect(screen.getByText(/Reachable/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skeleton" }));
    expect(store.document).toEqual(before);
  });
  it("protects structural references and keeps failed edits out of publication", async () => {
    const { store, user } = await setup(),
      before = store.document;
    await user.click(
      within(screen.getByRole("tree", { name: "Bones" })).getByRole(
        "treeitem",
        { name: "Middle" },
      ),
    );
    await user.click(screen.getByRole("button", { name: "Remove bone" }));
    expect(
      screen.getByText(/Remove child bones, bindings and chains/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Asset" })).toBeDisabled();
    expect(store.document).toEqual(before);
  });
});
