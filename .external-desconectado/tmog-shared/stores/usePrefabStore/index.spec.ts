import type { ElementTemplate } from "@shared/types/element";

// Strip persist middleware to avoid localStorage dependency in tests
vi.mock("zustand/middleware", async (importOriginal) => {
  const actual = await importOriginal<typeof import("zustand/middleware")>();
  return {
    ...actual,
    persist: (fn: Parameters<typeof actual.persist>[0]) => fn,
  };
});

vi.mock("@shared/api/prefabs", () => ({
  deletePrefabAsset: vi.fn().mockResolvedValue(undefined),
  updatePrefabAsset: vi.fn().mockResolvedValue(undefined),
  fetchPrefabAssets: vi.fn().mockResolvedValue([]),
  fetchPrefabTemplate: vi.fn(),
}));

vi.mock("@shared/stores/useGraphStore", () => ({
  useGraphStore: {
    getState: vi.fn(() => ({ graph: { id: "project-1" } })),
  },
}));

import {
  addPrefab,
  loadPrefabsFromBackend,
  removePrefab,
  renamePrefab,
  updatePrefabTemplate,
  usePrefabStore,
} from "./index";
import {
  deletePrefabAsset,
  fetchPrefabAssets,
  fetchPrefabTemplate,
  updatePrefabAsset,
} from "@shared/api/prefabs";
import { useGraphStore } from "@shared/stores/useGraphStore";

const mockedDelete = vi.mocked(deletePrefabAsset);
const mockedUpdate = vi.mocked(updatePrefabAsset);
const mockedFetchAssets = vi.mocked(fetchPrefabAssets);
const mockedFetchTemplate = vi.mocked(fetchPrefabTemplate);
const mockedGetState = vi.mocked(useGraphStore.getState);

const template = (): ElementTemplate =>
  ({ name: "Tree", type: "group" }) as unknown as ElementTemplate;

const uuidQueue: string[] = [];
beforeAll(() => {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    value: vi.fn(() => uuidQueue.shift() ?? "uuid-default"),
    writable: true,
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  usePrefabStore.setState({
    prefabs: {},
    instanceLinks: {},
    selectedPrefabId: null,
  });
  uuidQueue.length = 0;
  mockedGetState.mockReturnValue({
    graph: { id: "project-1" },
  } as unknown as ReturnType<typeof useGraphStore.getState>);
});

describe("removePrefab", () => {
  it("does not call the backend when the prefab has no asset_id", () => {
    uuidQueue.push("local-only");
    addPrefab("Local Only", template());

    removePrefab("local-only");

    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("deletes the backend asset when the prefab has an asset_id", () => {
    uuidQueue.push("with-asset");
    addPrefab("With Asset", template());
    usePrefabStore.setState((draft) => {
      draft.prefabs["with-asset"].asset_id = "asset-99";
    });

    removePrefab("with-asset");

    expect(mockedDelete).toHaveBeenCalledWith("asset-99");
  });
});

describe("updatePrefabTemplate", () => {
  it("does not sync when the prefab has no asset_id", () => {
    uuidQueue.push("p1");
    addPrefab("P1", template());

    updatePrefabTemplate("p1", template());

    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("syncs the new template to the backend when an asset_id exists", () => {
    uuidQueue.push("p1");
    addPrefab("P1", template());
    usePrefabStore.setState((draft) => {
      draft.prefabs["p1"].asset_id = "asset-1";
    });

    const next = { ...template(), name: "Updated" };
    updatePrefabTemplate("p1", next);

    expect(mockedUpdate).toHaveBeenCalledWith(
      "project-1",
      "asset-1",
      "P1",
      next,
    );
  });

  it("does not sync when there is no active project", () => {
    uuidQueue.push("p1");
    addPrefab("P1", template());
    usePrefabStore.setState((draft) => {
      draft.prefabs["p1"].asset_id = "asset-1";
    });
    mockedGetState.mockReturnValue({ graph: null } as unknown as ReturnType<
      typeof useGraphStore.getState
    >);

    updatePrefabTemplate("p1", template());

    expect(mockedUpdate).not.toHaveBeenCalled();
  });
});

describe("renamePrefab", () => {
  it("syncs the new name to the backend when an asset_id exists", () => {
    uuidQueue.push("p1");
    addPrefab("Old Name", template());
    usePrefabStore.setState((draft) => {
      draft.prefabs["p1"].asset_id = "asset-7";
    });

    renamePrefab("p1", "New Name");

    expect(mockedUpdate).toHaveBeenCalledWith(
      "project-1",
      "asset-7",
      "New Name",
      expect.any(Object),
    );
    expect(usePrefabStore.getState().prefabs["p1"].name).toBe("New Name");
  });
});

describe("loadPrefabsFromBackend", () => {
  it("skips assets that are already known by asset_id", async () => {
    uuidQueue.push("existing");
    addPrefab("Existing", template());
    usePrefabStore.setState((draft) => {
      draft.prefabs["existing"].asset_id = "asset-1";
    });

    mockedFetchAssets.mockResolvedValueOnce([
      {
        id: "asset-1",
        file_name: "Existing.prefab.json",
        file_url: "/x.json",
      },
    ] as never);

    await loadPrefabsFromBackend("project-1");

    expect(mockedFetchTemplate).not.toHaveBeenCalled();
    expect(Object.keys(usePrefabStore.getState().prefabs)).toHaveLength(1);
  });

  it("loads unknown assets and stores them with the asset_id", async () => {
    uuidQueue.push("new-prefab-uuid");
    mockedFetchAssets.mockResolvedValueOnce([
      {
        id: "asset-2",
        file_name: "Tree.prefab.json",
        file_url: "/tree.json",
        inserted_at: "2026-05-01T00:00:00Z",
      },
    ] as never);
    mockedFetchTemplate.mockResolvedValueOnce(template());

    await loadPrefabsFromBackend("project-1");

    const stored = usePrefabStore.getState().prefabs["new-prefab-uuid"];
    expect(stored).toBeDefined();
    expect(stored.asset_id).toBe("asset-2");
    expect(stored.name).toBe("Tree");
    expect(stored.created_at).toBe("2026-05-01T00:00:00Z");
  });

  it("falls back to the file name (minus .prefab.json) when template has no name", async () => {
    uuidQueue.push("from-filename");
    mockedFetchAssets.mockResolvedValueOnce([
      {
        id: "asset-3",
        file_name: "Rock.prefab.json",
        file_url: "/rock.json",
      },
    ] as never);
    mockedFetchTemplate.mockResolvedValueOnce({
      type: "group",
    } as unknown as ElementTemplate);

    await loadPrefabsFromBackend("project-1");

    expect(usePrefabStore.getState().prefabs["from-filename"].name).toBe(
      "Rock",
    );
  });

  it("continues loading other assets when one template fetch fails", async () => {
    uuidQueue.push("ok-uuid");
    mockedFetchAssets.mockResolvedValueOnce([
      { id: "bad", file_name: "Bad.prefab.json", file_url: "/bad.json" },
      { id: "good", file_name: "Good.prefab.json", file_url: "/good.json" },
    ] as never);
    mockedFetchTemplate
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(template());
    vi.spyOn(console, "error").mockImplementation(() => {});

    await loadPrefabsFromBackend("project-1");

    const prefabs = Object.values(usePrefabStore.getState().prefabs);
    expect(prefabs).toHaveLength(1);
    expect(prefabs[0].asset_id).toBe("good");
  });
});
