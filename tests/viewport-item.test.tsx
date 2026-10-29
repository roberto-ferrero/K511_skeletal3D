import { useEffect, useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import { createProject, DocumentStore } from "@k511/core";
import { PerspectiveCamera } from "three";
import { navigationState, type SceneViewport } from "@k511/three";
import { createLabI18n } from "../packages/editor3d-lab/src/i18n";
import { ViewportTools } from "../packages/editor3d-lab/src/ViewportTools";
import { TransformInspector } from "../packages/editor3d-lab/src/TransformInspector";
import { sampleScene } from "../packages/editor3d-lab/src/sampleScene";
function setup(selected: string | null = "tower-a") {
  const store = new DocumentStore(sampleScene(createProject()));
  const viewport = {
    alignView: vi.fn(),
    setProjection: vi.fn(),
  } as unknown as SceneViewport;
  function Harness({ selectedId }: { selectedId: string | null }) {
    const [, refresh] = useState(0);
    useEffect(() => store.subscribe(() => refresh((v) => v + 1)), []);
    const instance = store.document.instances.find((i) => i.id === selectedId);
    return (
      <ThemeProvider colorScheme="dark">
        <I18nextProvider i18n={createLabI18n("en")}>
          <ViewportTools
            store={store}
            selectedId={selectedId}
            viewport={viewport}
            navigation={navigationState(new PerspectiveCamera())}
          />
          {instance && (
            <aside aria-label="Inspector">
              <TransformInspector
                key={instance.id}
                instance={instance}
                store={store}
              />
            </aside>
          )}
        </I18nextProvider>
      </ThemeProvider>
    );
  }
  const rendered = render(<Harness selectedId={selected} />);
  return {
    store,
    viewport,
    user: userEvent.setup(),
    select: (id: string | null) =>
      rendered.rerender(<Harness selectedId={id} />),
  };
}
describe("viewport Item", () => {
  it("reuses local transform preview/commit/cancel and synchronizes both inspector surfaces with history", async () => {
    const { store, user, select } = setup();
    await user.click(screen.getByRole("button", { name: "Item" }));
    const item = within(screen.getByRole("region", { name: "Item" })),
      inspector = within(
        screen.getByRole("complementary", { name: "Inspector" }),
      );
    await user.clear(item.getByLabelText("Position X"));
    await user.type(item.getByLabelText("Position X"), "3.25");
    expect(inspector.getByLabelText("Position X")).toHaveValue("3.25");
    expect(store.authoredDocument.instances[0].transform.position[0]).toBe(
      -1.6,
    );
    await user.keyboard("{Enter}");
    expect(store.canUndo).toBe(true);
    act(() => store.undo());
    expect(item.getByLabelText("Position X")).toHaveValue("-1.6");
    expect(inspector.getByLabelText("Position X")).toHaveValue("-1.6");
    act(() => store.redo());
    expect(item.getByLabelText("Position X")).toHaveValue("3.25");
    await user.clear(inspector.getByLabelText("Rotation Y"));
    await user.type(inspector.getByLabelText("Rotation Y"), "45{Enter}");
    expect(item.getByLabelText("Rotation Y")).toHaveValue("45");
    const before = store.document;
    await user.clear(item.getByLabelText("Scale X"));
    await user.type(item.getByLabelText("Scale X"), "0{Enter}");
    expect(store.document).toEqual(before);
    await user.clear(item.getByLabelText("Scale X"));
    await user.type(item.getByLabelText("Scale X"), "2{Escape}");
    expect(store.document).toEqual(before);
    expect(inspector.getByLabelText("Scale X")).toHaveValue("1");
    select("tower-b");
    expect(item.getByRole("heading", { name: "Tower B" })).toBeInTheDocument();
    expect(item.getByLabelText("Position X")).toHaveValue("1.6");
    await user.click(
      screen.getByRole("button", { name: "Item", expanded: true }),
    );
    expect(
      screen.queryByRole("region", { name: "Item" }),
    ).not.toBeInTheDocument();
  });
  it("announces the empty state, exposes only Item, and routes axis/projection controls without edits", async () => {
    const { store, viewport, user } = setup(null),
      before = store.document;
    const axis = screen.getByRole("button", { name: "View from Y" });
    axis.focus();
    await user.keyboard("{Enter}");
    expect(viewport.alignView).toHaveBeenCalledWith("Y");
    await user.click(
      screen.getByRole("button", { name: "Switch to orthographic view" }),
    );
    expect(viewport.setProjection).toHaveBeenCalledWith("orthographic");
    await user.click(screen.getByRole("button", { name: "Item" }));
    expect(screen.getByRole("region", { name: "Item" })).toHaveTextContent(
      "Select an object",
    );
    expect(
      screen.queryByRole("button", { name: /^(Tool|View|Animation)$/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Dimensions")).not.toBeInTheDocument();
    expect(store.document).toEqual(before);
    expect(store.canUndo).toBe(false);
    fireEvent.doubleClick(screen.getByRole("region", { name: "Item" }));
    expect(
      screen.getByRole("button", { name: "Item", expanded: true }),
    ).toBeInTheDocument();
  });
});
