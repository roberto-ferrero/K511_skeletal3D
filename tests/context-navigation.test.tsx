import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import type { ViewportProps } from "../packages/editor3d-lab/src/Viewport";
import { mesh, node } from "./fixtures";

// Ray picking and event guards are exercised against the real Three.js adapter
// in viewport-runtime.test.ts; this boundary drives the workspace navigation.
vi.mock("../packages/editor3d-lab/src/Viewport", () => ({
  Viewport: ({ onExitContext, onSelect, previewOnly }: ViewportProps) =>
    previewOnly ? (
      <div>Asset preview renderer</div>
    ) : (
      <button
        onClick={() => onSelect(null)}
        onDoubleClick={() => onExitContext?.()}
      >
        Viewport background
      </button>
    ),
}));
function setup() {
  const inner = { ...assemblyAsset("inner", "Arm"), nodes: [node("Hand")] };
  const outer = {
    ...assemblyAsset("outer", "Robot"),
    nodes: [
      { ...node("left", "inner"), name: "Left arm" },
      { ...node("right", "inner"), name: "Right arm" },
    ],
  };
  const store = new DocumentStore({
    ...createProject(),
    assets: [mesh(), inner, outer],
    instances: [assemblyPlacement("outer", "one", "Robot one")],
  });
  render(<EditorLab documentStore={store} />);
  const user = userEvent.setup();
  const outside = () =>
    user.dblClick(screen.getByRole("button", { name: "Viewport background" }));
  const enter = (name: string) =>
    user.dblClick(screen.getByRole("treeitem", { name }));
  return { user, store, outside, enter };
}
const path = () =>
  within(screen.getByRole("navigation", { name: "Editing path" }));
const selected = (name: string) =>
  expect(screen.getByRole("treeitem", { name })).toHaveAttribute(
    "aria-selected",
    "true",
  );
describe("viewport parent navigation", () => {
  it("exits one level at a time, restores the exited occurrence and leaves Scene/history unchanged", async () => {
    const { store, outside, enter } = setup(),
      before = store.document;
    await outside();
    expect(screen.queryByLabelText("Editing context")).not.toBeInTheDocument();
    await enter("Robot one");
    await enter("Left arm");
    await enter("Hand");
    expect(
      screen.getByRole("heading", { name: "Instances in: Hand" }),
    ).toBeInTheDocument();
    // A MeshObject lists its own parts here, so they can be selected.
    expect(
      within(
        screen.getByRole("tree", { name: "Instances in: Hand" }),
      ).getAllByRole("treeitem").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("group", { name: "Asset type" })).toHaveTextContent(
      "MeshObject",
    );
    await outside();
    expect(path().getByRole("button", { name: "Left arm" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    selected("Hand");
    expect(
      screen.getByRole("heading", { name: "Instances in: Left arm" }),
    ).toBeInTheDocument();
    await outside();
    expect(path().getByRole("button", { name: "Robot one" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    selected("Left arm");
    await outside();
    expect(screen.queryByLabelText("Editing context")).not.toBeInTheDocument();
    selected("Robot one");
    expect(store.document).toEqual(before);
    expect(store.canUndo).toBe(false);
  });
  it("returns from nested library context to the isolated root and does not exit that root", async () => {
    const { store, outside, enter } = setup(),
      before = store.document;
    await enter("Arm");
    await outside();
    expect(screen.getByLabelText("Editing context")).toHaveTextContent(
      "without context",
    );
    await enter("Hand");
    expect(screen.getByLabelText("Editing context")).toHaveTextContent(
      "in context",
    );
    await outside();
    selected("Hand");
    expect(screen.getByLabelText("Editing context")).toHaveTextContent(
      "without context",
    );
    await outside();
    expect(screen.getByLabelText("Asset name")).toHaveValue("Arm");
    expect(store.document).toEqual(before);
    expect(store.canUndo).toBe(false);
  });
  it("uses Cancel, Discard and Save before leaving a dirty child and preserves parent selection", async () => {
    const { user, store, outside, enter } = setup(),
      before = store.document;
    await enter("Robot one");
    await enter("Left arm");
    fireEvent.change(screen.getByLabelText("Asset name"), {
      target: { value: "Edited arm" },
    });
    await outside();
    let dialog = within(
      await screen.findByRole("dialog", { name: "Unsaved asset changes" }),
    );
    await user.click(dialog.getAllByRole("button", { name: "Cancel" }).at(-1)!);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Asset name")).toHaveValue("Edited arm");
    expect(path().getByRole("button", { name: "Left arm" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await outside();
    dialog = within(
      await screen.findByRole("dialog", { name: "Unsaved asset changes" }),
    );
    await user.click(dialog.getByRole("button", { name: "Discard" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    selected("Left arm");
    expect(store.document).toEqual(before);
    await enter("Left arm");
    fireEvent.change(screen.getByLabelText("Asset name"), {
      target: { value: "Saved arm" },
    });
    await outside();
    dialog = within(
      await screen.findByRole("dialog", { name: "Unsaved asset changes" }),
    );
    await user.click(dialog.getByRole("button", { name: "Save Asset" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    selected("Left arm");
    expect(store.document.assets.find((a) => a.id === "inner")).toMatchObject({
      name: "Saved arm",
      revision: 2,
    });
    await outside();
    selected("Robot one");
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.document).toEqual(before);
  });
});
