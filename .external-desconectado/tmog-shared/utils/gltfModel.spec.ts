import {
  BoxGeometry,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { WebGLRenderer } from "three";
import type { Asset, Component } from "@shared/types/pageGraph";

const { setKTX2Loader, ktx2Loader, ktx2Load, getKtx2Loader } = vi.hoisted(
  () => {
    const setKTX2Loader = vi.fn();
    const ktx2Load = vi.fn();
    const ktx2Loader = { id: "shared-ktx2-loader", load: ktx2Load };
    return {
      setKTX2Loader,
      ktx2Loader,
      ktx2Load,
      getKtx2Loader: vi.fn(() => ktx2Loader),
    };
  },
);

vi.mock("three/examples/jsm/loaders/GLTFLoader.js", () => ({
  GLTFLoader: class {
    setKTX2Loader = setKTX2Loader;
  },
}));

vi.mock("@shared/utils/ktx2Texture", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@shared/utils/ktx2Texture")>();
  return { ...actual, getKtx2Loader };
});

import {
  MESH_ASSET_ROLE,
  createGltfLoader,
  disposeModel,
  isCustomMeshMetadata,
  prepareCustomMeshScene,
  resolveMeshAsset,
  resolveMeshAssetId,
  resolveMeshUrl,
} from "./gltfModel";

const meshComponent = (role: string, assetId: string) =>
  ({
    components_assets: [{ role, node_id: assetId, asset_id: assetId }],
  }) as unknown as Component;

const meshAsset = (id: string, overrides: Partial<Asset> = {}) =>
  ({
    id,
    asset_type: "mesh",
    file_name: "robot.glb",
    file_url: `/uploads/${id}.glb`,
    file_type: "model/gltf-binary",
    ...overrides,
  }) as Asset;

describe("isCustomMeshMetadata", () => {
  it("identifies the custom mesh type and nothing else", () => {
    expect(isCustomMeshMetadata({ type: "custom" })).toBe(true);
    expect(isCustomMeshMetadata({ type: "cube" })).toBe(false);
    expect(isCustomMeshMetadata(undefined)).toBe(false);
    expect(isCustomMeshMetadata({})).toBe(false);
  });
});

describe("mesh asset resolution", () => {
  it("reads the asset linked through the mesh role", () => {
    const component = meshComponent(MESH_ASSET_ROLE, "asset-1");

    expect(resolveMeshAssetId(component)).toBe("asset-1");
    expect(resolveMeshUrl(component, [meshAsset("asset-1")])).toBe(
      "/uploads/asset-1.glb",
    );
    expect(resolveMeshAsset(component, [meshAsset("asset-1")])?.id).toBe(
      "asset-1",
    );
  });

  it("prefers Drive link payload.url over project.assets", () => {
    const component = {
      components_assets: [
        {
          role: MESH_ASSET_ROLE,
          node_id: "drive-mesh-1",
          payload: { url: "https://drive.example.com/robot.glb" },
        },
      ],
    } as unknown as Component;

    expect(resolveMeshUrl(component, [meshAsset("drive-mesh-1")])).toBe(
      "https://drive.example.com/robot.glb",
    );
  });

  it("ignores links with a different role", () => {
    const component = meshComponent("color_texture", "asset-1");

    expect(resolveMeshAssetId(component)).toBeUndefined();
    expect(resolveMeshUrl(component, [meshAsset("asset-1")])).toBeUndefined();
  });

  it("returns undefined when the component or the asset is missing", () => {
    expect(resolveMeshUrl(undefined, [meshAsset("asset-1")])).toBeUndefined();
    expect(
      resolveMeshUrl(meshComponent(MESH_ASSET_ROLE, "asset-9"), [
        meshAsset("asset-1"),
      ]),
    ).toBeUndefined();
    expect(
      resolveMeshUrl(meshComponent(MESH_ASSET_ROLE, "asset-1"), undefined),
    ).toBeUndefined();
  });
});

describe("prepareCustomMeshScene", () => {
  function sourceModel(size = 4): Group {
    const group = new Group();
    const material = new MeshStandardMaterial({ side: FrontSide });
    group.add(new Mesh(new BoxGeometry(size, size, size), material));
    return group;
  }

  it("does not mutate the cached source model", () => {
    const source = sourceModel();
    const sourceMesh = source.children[0] as Mesh;
    const sourceMaterial = sourceMesh.material as MeshStandardMaterial;

    const prepared = prepareCustomMeshScene(source);

    expect(prepared).not.toBe(source);
    expect(source.scale.x).toBe(1);
    expect(sourceMaterial.side).toBe(FrontSide);
    expect((prepared.children[0] as Mesh).material).not.toBe(sourceMaterial);
  });

  it("forces DoubleSide so single-sided models do not read as holes", () => {
    const prepared = prepareCustomMeshScene(sourceModel());
    const material = (prepared.children[0] as Mesh)
      .material as MeshStandardMaterial;

    expect(material.side).toBe(DoubleSide);
  });

  it("normalises the model to one world unit", () => {
    // Editor and player both call this; without it Play would render the model
    // at its authored size while the viewport showed it normalised.
    const prepared = prepareCustomMeshScene(sourceModel(4));

    expect(prepared.scale.x).toBeCloseTo(0.25);
    expect(prepared.scale.y).toBeCloseTo(0.25);
    expect(prepared.scale.z).toBeCloseTo(0.25);
  });

  it("clones per call so two blocks never share materials", () => {
    const source = sourceModel();

    const first = prepareCustomMeshScene(source);
    const second = prepareCustomMeshScene(source);

    expect(first).not.toBe(second);
    expect((first.children[0] as Mesh).material).not.toBe(
      (second.children[0] as Mesh).material,
    );
  });

  it("handles multi-material meshes", () => {
    const group = new Group();
    const materials = [new MeshStandardMaterial(), new MeshStandardMaterial()];
    group.add(new Mesh(new BoxGeometry(1, 1, 1), materials));

    const prepared = prepareCustomMeshScene(group);
    const cloned = (prepared.children[0] as Mesh)
      .material as MeshStandardMaterial[];

    expect(cloned).toHaveLength(2);
    cloned.forEach((material) => expect(material.side).toBe(DoubleSide));
    expect(cloned[0]).not.toBe(materials[0]);
  });
});

describe("disposeModel", () => {
  it("disposes every geometry and material in the tree", () => {
    const group = new Group();
    const geometry = new BoxGeometry(1, 1, 1);
    const material = new MeshStandardMaterial();
    group.add(new Mesh(geometry, material));

    const geometrySpy = vi.spyOn(geometry, "dispose");
    const materialSpy = vi.spyOn(material, "dispose");

    disposeModel(group);

    expect(geometrySpy).toHaveBeenCalled();
    expect(materialSpy).toHaveBeenCalled();
  });

  it("walks past nodes that are not meshes", () => {
    expect(() => disposeModel(new Group())).not.toThrow();
  });
});

describe("createGltfLoader (#533)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("wires the shared KTX2 transcoder when a renderer is available", () => {
    // Without this, a GLB using KHR_texture_basisu either loses its maps or —
    // when the extension is required, as real exporters write it — refuses to
    // parse at all.
    const renderer = {} as WebGLRenderer;

    createGltfLoader(renderer);

    expect(getKtx2Loader).toHaveBeenCalledWith(renderer);
    expect(setKTX2Loader).toHaveBeenCalledWith(ktx2Loader);
  });

  it("reuses the renderer-scoped loader instead of building one per model", () => {
    const renderer = {} as WebGLRenderer;

    createGltfLoader(renderer);
    createGltfLoader(renderer);

    expect(getKtx2Loader).toHaveBeenCalledTimes(2);
    expect(getKtx2Loader).toHaveBeenNthCalledWith(2, renderer);
    // Same instance both times: one worker pool per renderer, not per model.
    expect(setKTX2Loader.mock.calls.map(([loader]) => loader)).toEqual([
      ktx2Loader,
      ktx2Loader,
    ]);
  });

  it("loads plain GLB exactly as before when there is no renderer", () => {
    createGltfLoader();
    createGltfLoader(null);

    expect(getKtx2Loader).not.toHaveBeenCalled();
    expect(setKTX2Loader).not.toHaveBeenCalled();
  });
});

describe("createGltfLoader — reporting undecodable Basis textures (#533)", () => {
  const renderer = {} as WebGLRenderer;
  const wiredLoader = () => setKTX2Loader.mock.calls.at(-1)?.[0];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hands GLTFLoader the shared loader untouched when nobody is listening", () => {
    createGltfLoader(renderer);

    expect(wiredLoader()).toBe(ktx2Loader);
  });

  it("reports a texture failure that three would otherwise swallow", () => {
    // GLTFLoader's `loadTextureImage` catches and resolves to null, so this is
    // the last point where the reason still exists.
    const onTextureError = vi.fn();
    const gltfOnError = vi.fn();
    ktx2Load.mockImplementation((_url, _onLoad, _onProgress, onError) =>
      onError(new Error("Missing KTX 2.0 identifier.")),
    );

    createGltfLoader(renderer, onTextureError);
    wiredLoader().load("blob:model-texture", vi.fn(), undefined, gltfOnError);

    expect(onTextureError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Missing KTX 2.0 identifier." }),
    );
    // three still gets its own callback: the model must keep loading untextured.
    expect(gltfOnError).toHaveBeenCalled();
  });

  it("leaves the shared loader unmutated so other models keep their own callback", () => {
    // One KTX2Loader is cached per renderer and also serves the loose-texture
    // path; taking on this GLTF's callback would leak across every consumer.
    createGltfLoader(renderer, vi.fn());
    const shim = wiredLoader();

    expect(shim).not.toBe(ktx2Loader);
    expect(Object.getPrototypeOf(shim)).toBe(ktx2Loader);
    expect(Object.hasOwn(ktx2Loader, "load")).toBe(true);
    expect(ktx2Loader.load).toBe(ktx2Load);
  });

  it("still resolves the shared loader's own properties through the shim", () => {
    createGltfLoader(renderer, vi.fn());

    // GLTFLoader reads this before deciding how to call `load`.
    expect(wiredLoader().id).toBe("shared-ktx2-loader");
  });

  it("passes a successful texture straight through", () => {
    const onTextureError = vi.fn();
    const onLoad = vi.fn();
    ktx2Load.mockImplementation((_url, load) => load({ isTexture: true }));

    createGltfLoader(renderer, onTextureError);
    wiredLoader().load("blob:model-texture", onLoad, undefined, vi.fn());

    expect(onLoad).toHaveBeenCalledWith({ isTexture: true });
    expect(onTextureError).not.toHaveBeenCalled();
  });
});
