import { afterEach, expect, it, vi } from "vitest";
import { render as renderWithRoot } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import type { ReactElement, PropsWithChildren } from "react";
const render = (ui: ReactElement) =>
  renderWithRoot(ui, {
    wrapper: ({ children }: PropsWithChildren) => (
      <ThemeProvider colorScheme="dark">{children}</ThemeProvider>
    ),
  });
import { SceneViewport } from "@k511/three";
import {
  DocumentStore,
  createProject,
  MemoryResourceRepository,
} from "@k511/core";
import { Viewport } from "../packages/editor3d-lab/src/Viewport";
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@k511/three", () => ({
  SceneViewport: vi.fn().mockImplementation(function (host: HTMLElement) {
    const canvas = document.createElement("canvas");
    host.append(canvas);
    return {
      getNavigationState: vi.fn(() => ({
        projection: "perspective",
        axes: [],
      })),
      setProjection: vi.fn(),
      alignView: vi.fn(),
      setReadOnly: vi.fn(),
      setRigEditing: vi.fn(),
      setPathEditing: vi.fn(),
      setPathsVisible: vi.fn(),
      setImportedEditing: vi.fn(),
      setContext: vi.fn(),
      frameAll: vi.fn(),
      setSelection: vi.fn(),
      setMode: vi.fn(),
      setView: vi.fn(),
      getView: vi.fn(() => ({ position: [1, 2, 3], target: [0, 0, 0] })),
      dispose: vi.fn(() => canvas.remove()),
    };
  }),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
it("restores unchanged selection and tools after switching draft stores, without overwriting the destination camera", () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  const oldMemory = { current: null },
    newMemory = { current: null };
  const props = {
    store: new DocumentStore(createProject()),
    resources: new MemoryResourceRepository(),
    selectedId: "body",
    mode: "rotate" as const,
    onSelect: vi.fn(),
    onReady: vi.fn(),
  };
  const { rerender, container } = render(
    <Viewport {...props} viewMemory={oldMemory} />,
  );
  const first = vi.mocked(SceneViewport).mock.results[0].value as SceneViewport;
  expect(first.setSelection).toHaveBeenCalledWith("body");
  rerender(
    <Viewport
      {...props}
      store={new DocumentStore(createProject())}
      viewMemory={newMemory}
    />,
  );
  const second = vi.mocked(SceneViewport).mock.results[1]
    .value as SceneViewport;
  expect(first.dispose).toHaveBeenCalledOnce();
  expect(oldMemory.current).toEqual({ position: [1, 2, 3], target: [0, 0, 0] });
  expect(newMemory.current).toBeNull();
  expect(second.setView).not.toHaveBeenCalled();
  expect(second.frameAll).toHaveBeenCalledOnce();
  expect(second.setSelection).toHaveBeenCalledWith("body");
  expect(second.setMode).toHaveBeenCalledWith("rotate");
  expect(container.querySelector("canvas")).toHaveAttribute(
    "aria-label",
    "sceneCanvas",
  );
});

it("forwards context-exit events to the latest callback without recreating the renderer", () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  const props = {
    store: new DocumentStore(createProject()),
    resources: new MemoryResourceRepository(),
    selectedId: null,
    mode: "translate" as const,
    onSelect: vi.fn(),
    onReady: vi.fn(),
  };
  const firstExit = vi.fn(),
    nextExit = vi.fn();
  const { rerender } = render(
    <Viewport {...props} onExitContext={firstExit} />,
  );
  const callbacks = vi.mocked(SceneViewport).mock.calls[0][2];
  callbacks.onExitContext?.();
  expect(firstExit).toHaveBeenCalledOnce();
  rerender(<Viewport {...props} onExitContext={nextExit} />);
  callbacks.onExitContext?.();
  expect(firstExit).toHaveBeenCalledOnce();
  expect(nextExit).toHaveBeenCalledOnce();
  rerender(<Viewport {...props} />);
  callbacks.onExitContext?.();
  expect(nextExit).toHaveBeenCalledOnce();
  expect(SceneViewport).toHaveBeenCalledOnce();
});
