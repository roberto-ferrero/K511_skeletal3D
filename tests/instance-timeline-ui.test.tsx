import { activateTimelineProperty, openTimelineRows } from "./timelineUi";
import { it, expect, vi } from "vitest";
import { StrictMode } from "react";
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createProject,
  DocumentStore,
  assemblyAsset,
  assemblyPlacement,
  emptyAnimation,
  MemoryResourceRepository,
  type AssetDefinition,
} from "@k511/core";
import type { SceneViewport } from "@k511/three";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";
import { ImportedTimeline } from "../packages/editor3d-lab/src/ImportedTimeline";
import { EditorLab } from "../packages/editor3d-lab/src/EditorLab";
import { createLabI18n } from "../packages/editor3d-lab/src/i18n";
import { mesh } from "./fixtures";

const button = (name: string) => screen.getByRole("button", { name });
it("adds instance tracks from the active scope and highlights without duplicates while the clip is dirty", async () => {
  const asset = assemblyAsset("tower", "Tower");
  asset.nodes = [
    assemblyPlacement("mesh", "body", "body"),
    assemblyPlacement("mesh", "cap", "cap"),
  ];
  const store = new DocumentStore({
    ...createProject(),
    assets: [mesh(), asset],
  });
  const user = userEvent.setup();
  const view = render(<EditorLab documentStore={store} />);
  await user.dblClick(
    within(screen.getByRole("tree", { name: "Library items" })).getByRole(
      "treeitem",
      { name: "Tower" },
    ),
  );
  await user.click(button("New animation"));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "New animation",
    }),
  );
  const collection = screen.getByRole("region", { name: "Animations" });
  expect(collection.closest(".inspector-panel")).not.toBeNull();
  expect(
    collection.compareDocumentPosition(
      screen.getByRole("button", { name: "Create rig" }),
    ) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  await user.click(screen.getByRole("treeitem", { name: "body" }));
  await user.click(button("Add selection to timeline"));
  activateTimelineProperty("body");
  expect(button("Show selection in timeline")).toBeEnabled();
  expect(screen.queryByLabelText("Editar valor de w")).not.toBeInTheDocument();
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--object"),
  ).toHaveLength(1);
  expect(
    view.container.querySelector(
      '.k411-timeline-tree-row[data-active-object="true"]',
    ),
  ).toHaveTextContent("body");
  await user.click(screen.getByRole("treeitem", { name: "cap" }));
  expect(
    view.container.querySelector(
      '.k411-timeline-tree-row[data-active-object="true"]',
    ),
  ).toBeNull();
  await user.click(button("Add selection to timeline"));
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--object").length,
  ).toBeGreaterThan(0);
  await user.click(screen.getByRole("treeitem", { name: "body" }));
  await user.click(button("Show selection in timeline"));
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--object").length,
  ).toBeGreaterThan(0);
  expect(
    view.container.querySelector(
      '.k411-timeline-tree-row[data-active-object="true"]',
    ),
  ).toHaveTextContent("body");
  const x = screen.getAllByLabelText("Editar valor de position")[0];
  fireEvent.input(x, { target: { value: "3, 0, 0" } });
  fireEvent.keyDown(x, { key: "Enter" });
  await user.click(button("Save animation"));
  expect((store.document.assets[1] as { clips?: unknown[] }).clips).toEqual([]);
  await user.click(button("Save Asset"));
  expect(
    (
      (store.document.assets[1] as { clips?: unknown[] }).clips![0] as {
        targets: unknown[];
      }
    ).targets,
  ).toHaveLength(2);
  expect(
    store.document.assets[1].kind === "assembly" &&
      store.document.assets[1].nodes[0].transform.position,
  ).toEqual([0, 0, 0]);
  await user.click(
    screen.getAllByRole("button", { name: "Back to scene" }).at(-1)!,
  );
  // Back in Scene, its default timeline is offered instead of the asset's.
  expect(
    within(screen.getByRole("tree", { name: "Animations" })).getByRole(
      "treeitem",
      { name: "Scene timeline" },
    ),
  ).toBeInTheDocument();
}, 20000);

it("previews edits, protects collection switching and restores on rest/discard/unmount in StrictMode", async () => {
  const asset = assemblyAsset("scope", "Scope");
  const body = assemblyPlacement("mesh", "body", "Body");
  asset.nodes = [body];
  asset.clips = ["First", "Second"].map(
    (name) =>
      emptyAnimation(asset, name, name) as NonNullable<
        typeof asset.clips
      >[number],
  );
  const resources = new MemoryResourceRepository();
  const onChange = vi.fn(),
    onDirty = vi.fn(),
    onControlledInstances = vi.fn();
  const setInstancePoses = vi.fn(),
    viewport = { setInstancePoses } as unknown as SceneViewport;
  const i18n = createLabI18n();
  const ui = (value: AssetDefinition) => (
    <StrictMode>
      <ThemeProvider colorScheme="dark">
        <I18nextProvider i18n={i18n}>
          <ImportedTimeline
            asset={value}
            selection={body}
            instances={[body]}
            resources={resources}
            viewport={viewport}
            onChange={onChange}
            onDirty={onDirty}
            onControlledInstances={onControlledInstances}
          />
        </I18nextProvider>
      </ThemeProvider>
    </StrictMode>
  );
  const view = render(ui(asset));
  fireEvent.click(button("Add selection to timeline"));
  activateTimelineProperty("Body");
  const x = screen.getAllByLabelText("Editar valor de position")[0];
  fireEvent.input(x, { target: { value: "4, 0, 0" } });
  fireEvent.keyDown(x, { key: "Enter" });
  expect(setInstancePoses).toHaveBeenLastCalledWith([
    expect.objectContaining({
      instanceId: "body",
      transform: expect.objectContaining({ position: [4, 0, 0] }),
    }),
  ]);
  fireEvent.click(screen.getByRole("treeitem", { name: "Second" }));
  expect(
    screen.getByRole("treeitem", { name: "First", selected: true }),
  ).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("Save or discard");
  view.rerender(ui(structuredClone(asset)));
  expect(screen.getAllByLabelText("Editar valor de position")[0]).toHaveValue(
    "4, 0, 0",
  );
  fireEvent.click(button("Save animation"));
  const saved = onChange.mock.calls[0][0];
  view.rerender(ui(saved));
  openTimelineRows();
  await waitFor(() => expect(button("Save animation")).toBeDisabled());
  fireEvent.click(button("Rest pose"));
  expect(setInstancePoses).toHaveBeenLastCalledWith(null);
  expect(onControlledInstances).toHaveBeenLastCalledWith([]);
  fireEvent.click(screen.getByRole("treeitem", { name: "Second" }));
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--object"),
  ).toHaveLength(0);
  fireEvent.click(button("Add selection to timeline"));
  fireEvent.click(button("Discard animation"));
  expect(
    view.container.querySelectorAll(".k411-timeline-tree-row--object"),
  ).toHaveLength(0);
  view.unmount();
  expect(setInstancePoses).toHaveBeenLastCalledWith(null);
});
