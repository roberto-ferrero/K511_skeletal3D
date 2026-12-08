import { StrictMode } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IDockviewPanelProps } from "dockview-react";
import type { Graph } from "@shared/types/pageGraph";
import { Matrix4 } from "three";

import { TimelinePanel } from "./TimelinePanel";
import { TimelineSessionProvider } from "./TimelineSessionProvider";

const repository = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock("./timelineSnapshotApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./timelineSnapshotApi")>()),
  timelineSnapshotApi: repository,
}));

const state = vi.hoisted(() => ({
  graph: {
    id: "project",
    page_client_id: "level-1",
    blocks: new Map(),
    block_ids: [],
    block_children: new Map(),
    multiselected_block_client_ids: new Set(),
  } as unknown as Graph,
}));
vi.mock("@stores/useGameEditorStore", () => ({
  useGameEditorStore: Object.assign(
    (selector: (value: typeof state) => unknown) => selector(state),
    {
      getState: () => state,
      subscribe: () => () => {},
    },
  ),
}));
vi.mock("@stores/useInspectorPanelStore", () => ({
  useInspectorPanelStore: { subscribe: () => () => {} },
}));
vi.mock("@tmog/react", () => ({
  ToolbarButton: ({
    icon: _icon,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: string }) => (
    <button {...props} />
  ),
  Tooltip: ({ children }: { children: React.ReactNode }) => children,
  Button: ({
    children,
    disabled,
    onClick,
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  Text: ({ children, role }: { children: React.ReactNode; role?: string }) => (
    <p role={role}>{children}</p>
  ),
  Alert: ({ children }: { children: React.ReactNode }) => (
    <div role="alert">{children}</div>
  ),
}));

function setup() {
  const listeners = new Set<() => void>();
  const api = {
    isVisible: true,
    onDidVisibilityChange: (listener: () => void) => {
      listeners.add(listener);
      return { dispose: () => listeners.delete(listener) };
    },
  };
  const props = { api } as unknown as IDockviewPanelProps;
  const ui = () => (
    <StrictMode>
      <TimelineSessionProvider>
        <TimelinePanel {...props} />
      </TimelineSessionProvider>
    </StrictMode>
  );
  const result = render(ui());
  return {
    ...result,
    changePage(page: string) {
      state.graph.page_client_id = page;
      result.rerender(ui());
    },
    visibility(visible: boolean) {
      act(() => {
        api.isVisible = visible;
        for (const listener of listeners) listener();
      });
    },
    listeners,
  };
}

describe("TimelinePanel integration", () => {
  it("shows a useful empty state when the project has no page", () => {
    state.graph.page_client_id = "";
    setup();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Selecciona o añade una página",
    );
    expect(screen.queryByLabelText("Timeline 411")).not.toBeInTheDocument();
  });

  it("contains a mount failure inside the panel and releases its subscriptions", async () => {
    const { Timeline411HtmlView } =
      await import("@features/timeline/view/htmlView");
    const mount = vi
      .spyOn(Timeline411HtmlView.prototype, "mount")
      .mockImplementation(() => {
        throw new Error("mount failed");
      });
    try {
      const result = setup();
      await act(async () => {
        await vi.dynamicImportSettled();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se ha podido cargar Timeline",
      );
      result.visibility(false);
      result.visibility(true);
      expect(screen.getByRole("alert")).toBeInTheDocument();
      result.unmount();
      expect(result.listeners.size).toBe(0);
    } finally {
      mount.mockRestore();
    }
  });

  beforeEach(() => {
    repository.load.mockReset().mockResolvedValue(null);
    repository.save.mockReset().mockResolvedValue({
      revision: 1,
      saved_at: "2026-10-12T16:00:00Z",
    });
    state.graph.page_client_id = "level-1";
    state.graph.blocks = new Map();
    state.graph.block_ids = [];
    state.graph.block_children = new Map();
    state.graph.multiselected_block_client_ids = new Set();
    state.graph.selected_block_client_id = null;
  });

  it("mounts the real view in StrictMode, pauses on hiding and restores edits", async () => {
    const result = setup();
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    const duration = await screen.findByLabelText("Duración total en segundos");
    expect(screen.queryByText("Torus Knot")).not.toBeInTheDocument();
    expect(screen.queryByText(/Datos de ejemplo/)).not.toBeInTheDocument();
    fireEvent.change(duration, { target: { value: "8" } });
    fireEvent.keyDown(duration, { key: "Enter" });
    fireEvent.click(screen.getByTitle("Reproducir"));
    expect(screen.getByTitle("Pausar")).toBeInTheDocument();
    result.visibility(false);
    expect(screen.queryByLabelText("Timeline 411")).not.toBeInTheDocument();
    result.visibility(true);
    expect(await screen.findByTitle("Reproducir")).toBeInTheDocument();
    expect(screen.getByLabelText("Duración total en segundos")).toHaveValue(
      "8.000",
    );
    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Añadir al Timeline" }),
    ).toBeDisabled();
    result.unmount();
    expect(result.listeners.size).toBe(0);
  });

  it("isolates levels and prevents timeline undo from reaching editor shortcuts", async () => {
    const result = setup();
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    const duration = await screen.findByLabelText("Duración total en segundos");
    fireEvent.change(duration, { target: { value: "8" } });
    fireEvent.keyDown(duration, { key: "Enter" });
    const globalShortcut = vi.fn();
    window.addEventListener("keydown", globalShortcut);
    try {
      fireEvent.keyDown(screen.getByLabelText("Timeline 411"), {
        key: "z",
        ctrlKey: true,
      });
      expect(globalShortcut).not.toHaveBeenCalled();
      expect(duration).toHaveValue("3.000");
      fireEvent.keyDown(screen.getByLabelText("Timeline 411"), {
        key: "z",
        ctrlKey: true,
        shiftKey: true,
      });
      expect(duration).toHaveValue("8.000");
    } finally {
      window.removeEventListener("keydown", globalShortcut);
    }
    result.changePage("level-2");
    await waitFor(() =>
      expect(screen.getByLabelText("Duración total en segundos")).toHaveValue(
        "3.000",
      ),
    );
    result.changePage("level-1");
    await waitFor(() =>
      expect(screen.getByLabelText("Duración total en segundos")).toHaveValue(
        "8.000",
      ),
    );
    expect(state.graph).toMatchObject({
      id: "project",
      page_client_id: "level-1",
    });
  });

  it("adds the selection once with a readable label", async () => {
    const block = {
      type: "object3d" as const,
      client_id: "cube-id",
      name: "Cube",
      metadata: { matrix: new Matrix4().toArray() },
    };
    state.graph.blocks.set(block.client_id, block);
    state.graph.block_ids = [block.client_id];
    state.graph.multiselected_block_client_ids = new Set([block.client_id]);
    const result = setup();
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Añadir Cube" }));
    expect(screen.getAllByText("Cube")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Añadir Cube" }));
    expect(screen.getAllByText("Cube")).toHaveLength(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Añadir propiedad a Cube" }),
    );
    fireEvent.change(screen.getByLabelText("Seleccionar propiedad para Cube"), {
      target: { value: '["position"]' },
    });
    expect(screen.getByLabelText("Editar valor de x")).toHaveValue(0);
    expect(
      screen.getByRole("button", { name: "Keyframe inicial de x" }),
    ).toBeDisabled();
    result.unmount();
  });

  it("saves only on request and hydrates the saved document after reopening", async () => {
    const result = setup();
    const duration = await screen.findByLabelText("Duración total en segundos");
    // The imperative timeline mounts before React commits its action portals.
    const save = await screen.findByRole("button", { name: "Guardar" });
    expect(save).toBeDisabled();
    fireEvent.change(duration, { target: { value: "8" } });
    fireEvent.keyDown(duration, { key: "Enter" });
    expect(save).toBeEnabled();
    expect(repository.save).not.toHaveBeenCalled();
    fireEvent.click(save);
    await waitFor(() => expect(save).toBeDisabled());
    expect(repository.save).toHaveBeenCalledTimes(1);
    const [snapshot, revision] = repository.save.mock.calls[0];
    expect(revision).toBeNull();
    expect(snapshot.document.sheetsById["level-1"].sequence.length).toBe(8);
    repository.load.mockResolvedValue({
      snapshot,
      revision: 1,
      saved_at: "2026-10-12T16:00:00Z",
    });
    result.unmount();
    setup();
    await waitFor(() =>
      expect(screen.getByLabelText("Duración total en segundos")).toHaveValue(
        "8.000",
      ),
    );
    expect(
      await screen.findByRole("button", { name: "Guardar" }),
    ).toBeDisabled();
  });

  it("retains edits after a failed save and permits retry", async () => {
    repository.save.mockRejectedValueOnce(new Error("network"));
    setup();
    const duration = await screen.findByLabelText("Duración total en segundos");
    fireEvent.change(duration, { target: { value: "8" } });
    fireEvent.keyDown(duration, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tus cambios se conservan",
    );
    expect(duration).toHaveValue("8.000");
    const save = screen.getByRole("button", { name: "Guardar" });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin cambios pendientes",
    );
  });

  it("blocks editing after a load failure and retries without creating an empty snapshot", async () => {
    repository.load.mockRejectedValue(new Error("network"));
    setup();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido cargar el timeline",
    );
    expect(screen.queryByLabelText("Timeline 411")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Guardar" }),
    ).not.toBeInTheDocument();
    repository.load.mockResolvedValue(null);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByLabelText("Duración total en segundos"),
    ).toHaveValue("3.000");
    expect(repository.save).not.toHaveBeenCalled();
  });
});
