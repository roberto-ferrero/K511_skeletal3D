import { describe, expect, it, vi } from "vitest";
import {
  Box3,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Vector3,
  Texture,
  TextureLoader,
} from "three";
import {
  createProject,
  identityTransform,
  MemoryResourceRepository,
} from "@k511/core";
import {
  cloneModel,
  decodeGlb,
  disposeInstanceModel,
  inspectGlb,
  ResourceModels,
  SceneGraph,
} from "@k511/three";
import { glbFixture } from "./glbFixture";

describe("GLB validation and actual Three.js decoding", () => {
  it("releases decoded but unused textures and their image pixels exactly once", async () => {
    const close = vi.fn(),
      texture = new Texture();
    texture.image = { close };
    const dispose = vi.spyOn(texture, "dispose");
    const loader = vi
      .spyOn(TextureLoader.prototype, "load")
      .mockImplementation((_url, onLoad) => {
        queueMicrotask(() => onLoad?.(texture));
        return texture;
      });
    try {
      const model = await decodeGlb(
        glbFixture((doc) => {
          doc.materials = [
            { pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1] } },
          ];
        }, true),
      );
      model.dispose();
      model.dispose();
      expect(dispose).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      loader.mockRestore();
    }
  });
  it("rejects swallowed texture-loader failures instead of publishing an untextured model", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const loader = vi
      .spyOn(TextureLoader.prototype, "load")
      .mockImplementation((_url, _load, _progress, onError) => {
        queueMicrotask(() => onError?.(new Error("Corrupt PNG")));
        return new Texture();
      });
    try {
      await expect(decodeGlb(glbFixture(() => {}, true))).rejects.toMatchObject(
        { code: "textureFailure" },
      );
    } finally {
      loader.mockRestore();
      errorLog.mockRestore();
    }
  });
  it("preserves internal hierarchy, offsets, geometry and PBR settings", async () => {
    const model = await decodeGlb(glbFixture());
    const root = model.scene;
    expect(root.getObjectByName("Offset_parent")?.position.toArray()).toEqual([
      1, 2, 3,
    ]);
    const part = root.getObjectByName("Part_A") as Mesh;
    expect(part.geometry.getAttribute("position").count).toBe(4);
    const material = part.material as MeshStandardMaterial;
    expect(material.roughness).toBe(0.4);
    expect(material.metalness).toBe(0.2);
    expect(new Box3().setFromObject(root).min.toArray()).toEqual([
      -1.5, 1.5, 3,
    ]);
    expect(part.getWorldPosition(new Vector3()).toArray()).toEqual([3, 2, 3]);
    model.dispose();
  });
  it.each([
    [
      "external buffer",
      (d: Record<string, unknown>) => {
        d.buffers = [{ byteLength: 140, uri: "https://example.com/x.bin" }];
      },
      "externalResource",
    ],
    [
      "missing image",
      (d: Record<string, unknown>) => {
        d.images = [{ uri: "missing.png" }];
      },
      "externalResource",
    ],
    [
      "Draco",
      (d: Record<string, unknown>) => {
        d.extensionsUsed = ["KHR_draco_mesh_compression"];
      },
      "unsupportedFeature",
    ],
    [
      "Basis",
      (d: Record<string, unknown>) => {
        d.extensionsRequired = ["KHR_texture_basisu"];
      },
      "unsupportedFeature",
    ],
    [
      "unknown extension",
      (d: Record<string, unknown>) => {
        d.extensionsUsed = ["TEST_unknown"];
      },
      "unsupportedFeature",
    ],
    [
      "skin",
      (d: Record<string, unknown>) => {
        d.skins = [{}];
      },
      "unsupportedFeature",
    ],
    [
      "cycle",
      (d: Record<string, unknown>) => {
        d.nodes = [{ children: [1] }, { children: [0] }];
      },
      "invalidGlb",
    ],
    [
      "missing binary",
      (d: Record<string, unknown>) => {
        d.buffers = [{ byteLength: 100000 }];
      },
      "invalidGlb",
    ],
    [
      "bad image view",
      (d: Record<string, unknown>) => {
        d.images = [{ bufferView: 99, mimeType: "image/png" }];
      },
      "invalidGlb",
    ],
  ] as const)(
    "rejects %s explicitly before any resource request",
    (_name, change, code) => {
      expect(() => inspectGlb(glbFixture(change))).toThrow(
        expect.objectContaining({ code }),
      );
    },
  );
  it("rejects truncated input, invalid JSON, and empty scenes", async () => {
    expect(() => inspectGlb(glbFixture().slice(0, 50))).toThrow();
    const invalid = glbFixture();
    invalid[20] = 0;
    expect(() => inspectGlb(invalid)).toThrow();
    await expect(
      decodeGlb(
        glbFixture((d) => {
          d.scenes = [{ nodes: [] }];
        }),
      ),
    ).rejects.toMatchObject({ code: "emptyModel" });
  });
  it("diagnoses omitted static-model features and accepts embedded PNG manifests", () => {
    expect(
      inspectGlb(
        glbFixture((d) => {
          d.animations = [{}];
          d.cameras = [{}];
          d.scenes = [{ nodes: [0] }, { nodes: [0] }];
        }, true),
      ),
    ).toEqual(["animationsIgnored", "camerasIgnored", "extraScenesIgnored"]);
  });
  it("shares source geometry with private materials and disposes each source resource once", async () => {
    const model = await decodeGlb(glbFixture());
    const clone = cloneModel(model.scene);
    const source = model.scene.getObjectByName("Part_A") as Mesh,
      part = clone.getObjectByName("Part_A") as Mesh;
    expect(part.geometry).toBe(source.geometry);
    expect(part.material).not.toBe(source.material);
    const dispose = vi.spyOn(source.geometry, "dispose");
    disposeInstanceModel(clone);
    expect(dispose).not.toHaveBeenCalled();
    model.dispose();
    model.dispose();
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
describe("resource-backed scene graph", () => {
  it("loads by stable ID, preserves placements, picks imported meshes and survives undo/reload", async () => {
    const repo = new MemoryResourceRepository(),
      bytes = glbFixture();
    const record = {
      id: "model",
      name: "offset.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    };
    await repo.put(record, bytes);
    const doc = {
      ...createProject(),
      resources: [record],
      assets: [
        {
          version: 1 as const,
          id: "asset",
          name: "Offset",
          revision: 1,
          kind: "mesh" as const,
          source: { type: "resource" as const, resourceId: "model" },
          material: { color: "#ffffff" },
        },
      ],
      instances: [
        {
          id: "instance",
          name: "Offset",
          assetId: "asset",
          parentId: null,
          transform: {
            ...identityTransform(),
            position: [10, 0, 0] as [number, number, number],
          },
          visible: true,
          overrides: [],
        },
      ],
    };
    const models = new ResourceModels(repo),
      graph = new SceneGraph(doc, models);
    await vi.waitFor(() => expect(models.states[0].status).toBe("ready"));
    graph.sync(doc);
    expect(graph.diagnostics).toHaveLength(0);
    expect(graph.bounds().min.toArray()).toEqual([8.5, 1.5, 3]);
    expect(
      graph.pick(new Raycaster(new Vector3(13, 2, 10), new Vector3(0, 0, -1)))
        ?.instanceId,
    ).toBe("instance");
    graph.sync(createProject());
    graph.sync(doc);
    await vi.waitFor(() => expect(models.states[0].status).toBe("ready"));
    graph.sync(doc);
    expect(graph.bounds().max.x).toBe(13.5);
    graph.dispose();
    models.dispose();
  });
  it("exposes missing-resource errors and retries after the host restores the bytes", async () => {
    const repo = new MemoryResourceRepository(),
      cache = new ResourceModels(repo);
    cache.get("missing");
    await vi.waitFor(() =>
      expect(cache.states[0].error?.code).toBe("resourceMissing"),
    );
    const bytes = glbFixture();
    await repo.put(
      {
        id: "missing",
        name: "Restored",
        mimeType: "model/gltf-binary",
        byteLength: bytes.length,
      },
      bytes,
    );
    cache.retry();
    await vi.waitFor(() => expect(cache.states[0].status).toBe("ready"));
    cache.dispose();
  });
  it("releases late decoding results when the viewport unmounts", async () => {
    const repo = new MemoryResourceRepository(),
      bytes = glbFixture();
    await repo.put(
      {
        id: "a",
        name: "A",
        mimeType: "model/gltf-binary",
        byteLength: bytes.length,
      },
      bytes,
    );
    const model = await decodeGlb(bytes),
      dispose = vi.spyOn(model, "dispose");
    let complete!: (result: typeof model) => void;
    const decode = vi.fn(
      () =>
        new Promise<typeof model>((resolve) => {
          complete = resolve;
        }),
    );
    const cache = new ResourceModels(repo, decode);
    cache.get("a");
    await vi.waitFor(() => expect(decode).toHaveBeenCalled());
    cache.dispose();
    complete(model);
    await vi.waitFor(() => expect(dispose).toHaveBeenCalledTimes(1));
    expect(cache.states).toEqual([]);
  });
});
