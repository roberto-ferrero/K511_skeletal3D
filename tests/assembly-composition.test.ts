import { describe, expect, it, vi } from "vitest";
import {
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Texture,
  Vector3,
} from "three";
import {
  assemblyAsset,
  assemblyPlacement,
  createAssembly,
  createProject,
  DocumentStore,
  MemoryResourceRepository,
  parseProject,
  placeAsset,
  renameInstance,
  reorderInstance,
  sceneSubtree,
  setInstanceMaterialColor,
  validateAssembly,
} from "@k511/core";
import {
  assemblyFromSelection,
  decodeGlb,
  glbPartsToAssembly,
  reparentPreservingWorld,
  representableTransform,
  ResourceModels,
  SceneGraph,
  sceneTargetKey,
} from "@k511/three";
import { mesh, node } from "./fixtures";
import { glbFixture } from "./glbFixture";

function storeWithCopies() {
  const store = new DocumentStore({ ...createProject(), assets: [mesh()] });
  store.execute(placeAsset("mesh", "a", "First"));
  store.execute(placeAsset("mesh", "b", "Second"));
  store.execute({
    label: "Positions",
    apply(doc) {
      doc.instances[0].transform.position = [-2, 1, 0];
      doc.instances[1].transform.position = [3, 2, 1];
      return doc;
    },
  });
  return store;
}
function world(
  graph: SceneGraph,
  instanceId: string,
  occurrences: string[] = [],
) {
  return graph
    .lookup({
      instanceId,
      address: { kind: "root", occurrenceIds: occurrences },
    })!
    .getWorldPosition(new Vector3())
    .toArray();
}
function allMeshes(graph: SceneGraph) {
  const result: Mesh[] = [];
  graph.root.traverse((object) => {
    if (object instanceof Mesh) result.push(object);
  });
  return result;
}
const material = (object: Mesh) => object.material as MeshStandardMaterial;

describe("assembly composition commands", () => {
  it("groups a selection with the same world poses and colors, then restores every instance in one undo", () => {
    const store = storeWithCopies();
    store.execute(setInstanceMaterialColor("b", "#ff0000"));
    const before = store.document,
      graph = new SceneGraph(before),
      beforePositions = [world(graph, "a"), world(graph, "b")];
    const prepared = assemblyFromSelection(
      before,
      ["a", "b"],
      "group",
      "Group",
    );
    store.execute(
      createAssembly({
        ...prepared,
        baseline: before,
        placement: assemblyPlacement("group", "placed", "Group"),
      }),
    );
    graph.sync(store.document);
    expect(store.document.instances.map((instance) => instance.id)).toEqual([
      "placed",
    ]);
    expect([
      world(graph, "placed", ["a"]),
      world(graph, "placed", ["b"]),
    ]).toEqual(beforePositions);
    expect(
      allMeshes(graph).map((part) => material(part).color.getHexString()),
    ).toEqual(["42aaff", "ff0000"]);
    const saved = store.document;
    expect(parseProject(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    store.undo();
    expect(store.document).toEqual(before);
    store.redo();
    expect(store.document).toEqual(saved);
    graph.dispose();
  });
  it("includes descendants once and preserves external ancestor visibility and transforms", () => {
    const store = storeWithCopies();
    store.execute(placeAsset("mesh", "external", "External"));
    store.execute({
      label: "Hierarchy",
      apply(doc) {
        doc.instances[0].parentId = "external";
        doc.instances[1].parentId = "a";
        doc.instances[2].visible = false;
        doc.instances[2].transform.position = [10, 0, 0];
        return doc;
      },
    });
    expect([...sceneSubtree(store.document, ["a", "b"])]).toEqual(["a", "b"]);
    const prepared = assemblyFromSelection(
      store.document,
      ["a", "b"],
      "group",
      "Group",
    );
    expect(prepared.assembly.nodes).toHaveLength(2);
    expect(prepared.assembly.nodes[0]).toMatchObject({
      id: "a",
      parentId: null,
      visible: false,
      transform: { position: [8, 1, 0] },
    });
    expect(prepared.assembly.nodes[1].parentId).toBe("a");
  });
  it("keeps repeated nested references addressable after renaming and sibling reordering", () => {
    const draft = storeWithCopies();
    draft.execute(reorderInstance("b", -1));
    draft.execute(renameInstance("b", "Renamed"));
    const inner = {
      ...assemblyAsset("inner", "Inner"),
      nodes: draft.document.instances,
    };
    const outer = {
      ...assemblyAsset("outer", "Outer"),
      nodes: [node("left", "inner"), node("right", "inner")],
    };
    const store = new DocumentStore({
      ...createProject(),
      assets: [mesh(), inner, outer],
    });
    store.execute(placeAsset("outer", "instance"));
    const graph = new SceneGraph(store.document);
    const keys = ["left", "right"].flatMap((side) =>
      ["a", "b"].map((part) =>
        sceneTargetKey({
          instanceId: "instance",
          address: { kind: "root", occurrenceIds: [side, part] },
        }),
      ),
    );
    expect(new Set(keys).size).toBe(4);
    keys.forEach((key) => expect(graph.targets.has(key)).toBe(true));
    const positions = keys.map((key) =>
      graph.targets.get(key)!.getWorldPosition(new Vector3()).toArray(),
    );
    inner.nodes.reverse();
    inner.nodes[0].name = "Another name";
    store.execute({
      label: "Reorder definition",
      apply(doc) {
        doc.assets[1] = inner;
        return doc;
      },
    });
    graph.sync(store.document);
    expect(
      keys.map((key) =>
        graph.targets.get(key)!.getWorldPosition(new Vector3()).toArray(),
      ),
    ).toEqual(positions);
    const parts = allMeshes(graph);
    expect(parts[0].geometry).toBe(parts[2].geometry);
    expect(parts[0].material).not.toBe(parts[2].material);
    graph.dispose();
  });
  it("rejects direct/indirect asset cycles and invalid occurrence overrides", () => {
    const a = { ...assemblyAsset("a", "A"), nodes: [node("piece")] },
      b = { ...assemblyAsset("b", "B"), nodes: [node("a-copy", "a")] };
    const doc = { ...createProject(), assets: [mesh(), a, b] };
    expect(() =>
      validateAssembly(doc, { ...a, nodes: [node("self", "a")] }),
    ).toThrow(/Cyclic/);
    expect(() =>
      validateAssembly(doc, { ...a, nodes: [node("indirect", "b")] }),
    ).toThrow(/Cyclic/);
    expect(() =>
      validateAssembly(doc, {
        ...a,
        nodes: [
          {
            ...node("piece"),
            overrides: [
              {
                target: { kind: "root", occurrenceIds: [] },
                propertyPath: ["material", "color"],
                value: 42,
              },
            ],
          },
        ],
      }),
    ).toThrow(/color/);
    expect(() =>
      validateAssembly(doc, {
        ...a,
        nodes: [node("duplicate"), node("duplicate")],
      }),
    ).toThrow(/Duplicate/);
  });
  it("rejects stale composition and duplicate asset IDs without damaging current history", () => {
    const store = storeWithCopies(),
      baseline = store.document;
    const creation = {
      ...assemblyFromSelection(baseline, ["a"], "group", "Group"),
      baseline,
      placement: assemblyPlacement("group", "placed", "Group"),
    };
    store.execute(renameInstance("b", "Changed"));
    const current = store.document;
    expect(() => store.execute(createAssembly(creation))).toThrow(/changed/);
    expect(store.document).toEqual(current);
    expect(() =>
      store.execute(
        createAssembly({
          ...creation,
          baseline: current,
          assembly: assemblyAsset("mesh", "Collision"),
        }),
      ),
    ).toThrow(/already exists/);
    store.undo();
    expect(store.document).toEqual(baseline);
  });
  it("reparents while preserving world space and rejects cycles and shear atomically", () => {
    const store = storeWithCopies();
    store.execute({
      label: "Parent pose",
      apply(doc) {
        doc.instances[1].transform.rotation = new Quaternion()
          .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
          .toArray();
        doc.instances[1].transform.scale = [2, 2, 2];
        return doc;
      },
    });
    const graph = new SceneGraph(store.document),
      position = world(graph, "a");
    store.execute(reparentPreservingWorld(store.document, "a", "b"));
    graph.sync(store.document);
    world(graph, "a").forEach((value, i) =>
      expect(value).toBeCloseTo(position[i]),
    );
    expect(() => reparentPreservingWorld(store.document, "b", "a")).toThrow(
      /descendants/,
    );
    store.execute(reparentPreservingWorld(store.document, "a", null));
    graph.sync(store.document);
    world(graph, "a").forEach((value, i) =>
      expect(value).toBeCloseTo(position[i]),
    );
    store.execute({
      label: "Shear ancestry",
      apply(doc) {
        doc.instances[1].transform.scale = [2, 1, 1];
        doc.instances[0].transform.rotation = new Quaternion()
          .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 4)
          .toArray();
        return doc;
      },
    });
    const before = store.document;
    expect(() => reparentPreservingWorld(store.document, "a", "b")).toThrow(
      /shear/,
    );
    expect(store.document).toEqual(before);
    graph.dispose();
  });
  it("rejects singular and sheared matrices instead of approximating them", () => {
    expect(() =>
      representableTransform(new Matrix4().makeScale(0, 1, 1)),
    ).toThrow();
    const matrix = new Matrix4();
    matrix.elements[4] = 0.4;
    expect(() => representableTransform(matrix)).toThrow(/shear/);
  });
});

describe("explicit GLB part conversion", () => {
  it("preserves geometry, textures and world appearance while exposing independent stable parts", async () => {
    const bytes = glbFixture(),
      model = await decodeGlb(bytes),
      texture = new Texture();
    texture.image = { close: vi.fn() };
    model.scene.traverse((object) => {
      if (object instanceof Mesh) material(object).map = texture;
    });
    let sequence = 0;
    const converted = glbPartsToAssembly(
      model.scene,
      "glb",
      "converted",
      "Converted",
      () => "part-" + ++sequence,
    );
    expect(converted.assembly.nodes).toHaveLength(2);
    expect(
      converted.partAssets.map(
        (asset) => asset.kind === "mesh" && asset.source,
      ),
    ).toEqual([
      { type: "resource", resourceId: "glb", part: [0, 0] },
      { type: "resource", resourceId: "glb", part: [0, 1] },
    ]);
    const resource = {
      id: "glb",
      name: "Parts.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    };
    const store = new DocumentStore({
      ...createProject(),
      assets: [{ ...mesh(), source: { type: "resource", resourceId: "glb" } }],
      resources: [resource],
    });
    store.execute(placeAsset("mesh", "original"));
    store.execute({
      label: "Placement",
      apply(doc) {
        doc.instances[0].transform.position = [4, 1, 0];
        return doc;
      },
    });
    const repository = new MemoryResourceRepository();
    await repository.put(resource, bytes);
    const models = new ResourceModels(repository, async () => model),
      graph = new SceneGraph(store.document, models);
    try {
      await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
      graph.sync(store.document);
      const original = allMeshes(graph),
        matrices = original.map((mesh) => mesh.matrixWorld.toArray()),
        colors = original.map((mesh) => material(mesh).color.getHexString());
      const baseline = store.document;
      store.execute(
        createAssembly({
          ...converted,
          baseline,
          replaceIds: ["original"],
          placement: { ...baseline.instances[0], assetId: "converted" },
        }),
      );
      graph.sync(store.document);
      const parts = allMeshes(graph);
      expect(parts.map((part) => part.matrixWorld.toArray())).toEqual(matrices);
      expect(parts.map((part) => material(part).color.getHexString())).toEqual(
        colors,
      );
      parts.forEach((part, i) => {
        expect(part.geometry).toBe(original[i].geometry);
        expect(material(part).map).toBe(texture);
        expect(part.children).toHaveLength(0);
      });
      expect(parseProject(JSON.parse(JSON.stringify(store.document)))).toEqual(
        store.document,
      );
      store.execute(placeAsset("converted", "second"));
      graph.sync(store.document);
      const copies = allMeshes(graph);
      expect(copies[0].geometry).toBe(copies[2].geometry);
      expect(copies[0].material).not.toBe(copies[2].material);
      store.undo();
      store.undo();
      graph.sync(store.document);
      expect(store.document).toEqual(baseline);
      expect(
        allMeshes(graph).map((mesh) => mesh.matrixWorld.toArray()),
      ).toEqual(matrices);
    } finally {
      graph.dispose();
      models.dispose();
    }
  });
  it("uses resource topology rather than names and rejects unsupported shear without changing the source", async () => {
    const model = await decodeGlb(glbFixture());
    try {
      model.scene.traverse((object) => {
        if (object instanceof Mesh) object.name = "Duplicate";
      });
      let id = 0;
      const converted = glbPartsToAssembly(
        model.scene,
        "file",
        "group",
        "Group",
        () => "id-" + ++id,
      );
      expect(converted.assembly.nodes.map((node) => node.name)).toEqual([
        "Duplicate",
        "Duplicate 2",
      ]);
      expect(
        new Set(converted.assembly.nodes.map((node) => node.id)).size,
      ).toBe(2);
      model.scene.children[0].matrixAutoUpdate = false;
      model.scene.children[0].matrix.elements[4] = 0.5;
      const before = model.scene.children[0].matrix.toArray();
      expect(() =>
        glbPartsToAssembly(
          model.scene,
          "file",
          "bad",
          "Bad",
          () => "id-" + ++id,
        ),
      ).toThrow(/shear/);
      expect(model.scene.children[0].matrix.toArray()).toEqual(before);
    } finally {
      model.dispose();
    }
  });
  it("reports a missing part explicitly and leaves its source resource intact", async () => {
    const bytes = glbFixture(),
      repository = new MemoryResourceRepository(),
      resource = {
        id: "glb",
        name: "Parts.glb",
        mimeType: "model/gltf-binary",
        byteLength: bytes.length,
      };
    await repository.put(resource, bytes);
    const store = new DocumentStore({
      ...createProject(),
      assets: [
        {
          ...mesh(),
          source: { type: "resource", resourceId: "glb", part: [99] },
        },
      ],
      resources: [resource],
    });
    store.execute(placeAsset("mesh", "a"));
    const models = new ResourceModels(repository),
      graph = new SceneGraph(store.document, models);
    try {
      await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
      graph.sync(store.document);
      expect(graph.diagnostics).toContainEqual({
        instanceId: "a",
        feature: "part",
      });
      expect((await repository.get("glb"))?.bytes).toEqual(bytes);
    } finally {
      graph.dispose();
      models.dispose();
    }
  });
});
