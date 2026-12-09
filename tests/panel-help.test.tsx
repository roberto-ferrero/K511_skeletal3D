import { it, expect } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  MemoryResourceRepository,
} from "@k511/core";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";

it("opens each panel's help as a paged modal that only Close or Escape dismisses", async () => {
  const user = userEvent.setup();
  render(
    <EditorLab
      documentStore={new DocumentStore(createProject())}
      resourceRepository={new MemoryResourceRepository()}
    />,
  );
  for (const panel of [
    "Asset library",
    "Instances",
    "Viewport",
    "Inspector",
    "Timeline",
  ])
    expect(
      screen.getByRole("button", { name: "Help: " + panel }),
    ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Help: Asset library" }));
  await screen.findByRole("dialog", { name: "Help · Asset library" });
  const dialog = () =>
    within(screen.getByRole("dialog", { name: "Help · Asset library" }));
  expect(dialog().getByText("1 of 3")).toBeInTheDocument();
  expect(dialog().getByRole("button", { name: "Previous" })).toBeDisabled();
  await user.click(dialog().getByRole("button", { name: "Next" }));
  expect(dialog().getByText("Asset types")).toBeInTheDocument();
  for (const type of [
    "MeshObject",
    "Assembly3D",
    "RiggedAssembly · rigid",
    "RiggedAssembly · skinning",
  ])
    expect(dialog().getByText(type)).toBeInTheDocument();
  await user.click(dialog().getByRole("button", { name: "Next" }));
  expect(dialog().getByRole("button", { name: "Next" })).toBeDisabled();
  await user.click(dialog().getAllByRole("button", { name: "Close" }).at(-1)!);
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Help · Asset library" }),
    ).toBeNull(),
  );
  await user.click(screen.getByRole("button", { name: "Help: Timeline" }));
  expect(
    await screen.findByRole("dialog", { name: "Help · Timeline" }),
  ).toBeInTheDocument();
  await user.keyboard("{Escape}");
  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "Help · Timeline" }),
    ).toBeNull(),
  );
}, 20000);
