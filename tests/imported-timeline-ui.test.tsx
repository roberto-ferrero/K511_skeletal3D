import { openTimelineRows } from "./timelineUi";
import { StrictMode } from "react";
import { it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";
import { MemoryResourceRepository, type AssetDefinition } from "@k511/core";
import type { SceneViewport } from "@k511/three";
import { ImportedTimeline } from "../packages/editor3d-lab/src/ImportedTimeline";
import { createLabI18n } from "../packages/editor3d-lab/src/i18n";
import { skinnedGlbFixture } from "./skinnedGlbFixture";

it("keeps a dirty clip through unrelated rerenders, guards switching, saves and discards in StrictMode", async () => {
  const resources = new MemoryResourceRepository(),
    bytes = skinnedGlbFixture();
  await resources.put(
    {
      id: "res",
      name: "fixture.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    },
    bytes,
  );
  const asset: AssetDefinition = {
    version: 1,
    id: "model",
    name: "Model",
    revision: 1,
    kind: "assembly",
    nodes: [],
    clips: [],
    rules: [],
    importedModel: {
      resourceId: "res",
      info: {
        boneCount: 2,
        clips: [
          { name: "bend", duration: 1 },
          { name: "lift", duration: 1 },
        ],
      },
    },
  };
  const onSave = vi.fn(),
    onDirty = vi.fn(),
    setImportedPose = vi.fn(),
    viewport = { setImportedPose } as unknown as SceneViewport;
  const i18n = createLabI18n();
  const ui = (current: AssetDefinition) => (
    <StrictMode>
      <ThemeProvider colorScheme="dark">
        <I18nextProvider i18n={i18n}>
          <ImportedTimeline
            asset={current}
            instanceId="instance"
            resources={resources}
            viewport={viewport}
            onChange={onSave}
            onDirty={onDirty}
          />
        </I18nextProvider>
      </ThemeProvider>
    </StrictMode>
  );
  const view = render(ui(asset));
  await screen.findByRole("button", { name: "Desplegar objeto Tip" });
  openTimelineRows();
  const input = (
    await screen.findAllByLabelText("Editar valor de position")
  )[0] as HTMLInputElement;
  fireEvent.input(input, { target: { value: "3, 1, 0" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByRole("button", { name: "Save animation" })).toBeEnabled();
  expect(
    screen.getByRole("button", { name: "Duplicate animation" }),
  ).toBeDisabled();
  view.rerender(ui(structuredClone(asset)));
  expect(
    (screen.getAllByLabelText("Editar valor de position")[0] as HTMLInputElement)
      .value,
  ).toBe("3, 1, 0");
  expect(screen.getByRole("button", { name: "Save animation" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Save animation" }));
  expect(onSave).toHaveBeenCalledTimes(1);
  const saved = onSave.mock.calls[0][0];
  view.rerender(ui(saved));
  openTimelineRows();
  await waitFor(() =>
    expect(
      (screen.getAllByLabelText("Editar valor de position")[0] as HTMLInputElement)
        .value,
    ).toBe("3, 1, 0"),
  );
  const next = screen.getAllByLabelText("Editar valor de position")[0];
  fireEvent.input(next, { target: { value: "7, 1, 0" } });
  fireEvent.keyDown(next, { key: "Enter" });
  fireEvent.click(screen.getByRole("button", { name: "Discard animation" }));
  openTimelineRows();
  expect(
    (screen.getAllByLabelText("Editar valor de position")[0] as HTMLInputElement)
      .value,
  ).toBe("3, 1, 0");
  expect(
    screen.getByRole("button", { name: "Duplicate animation" }),
  ).toBeEnabled();
  expect(onDirty).toHaveBeenLastCalledWith(false);
  expect(setImportedPose).toHaveBeenCalledWith("instance", expect.any(Array));
  view.unmount();
  expect(setImportedPose).toHaveBeenLastCalledWith("instance", null);
});
