import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
import { importedComponents, importedNode } from "@k511/three";
import { MemoryResourceRepository, type ResourceRepository } from "@k511/core";
import { arm } from "./rigFixture";
import { mesh } from "./fixtures";
import { emptyRigPose, type RigPose } from "@k511/three";
import type { ProjectDocument } from "@k511/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Quaternion,
  Vector3,
  OrthographicCamera,
  PerspectiveCamera,
} from "three";
import { viewHeight, axisDirections, type ViewAxis } from "@k511/three";
import {
  TransformControls,
  type TransformControlsMode,
} from "three/examples/jsm/controls/TransformControls.js";
import { createProject, DocumentStore } from "@k511/core";
import { SceneViewport, type ViewportRenderer } from "@k511/three";
import { sampleScene } from "../packages/editor3d-lab/src/sampleScene";
afterEach(() => vi.unstubAllGlobals());
function mount(
  input: ProjectDocument = sampleScene(createProject()),
  resources?: ResourceRepository,
) {
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
  const host = document.createElement("div");
  document.body.append(host);
  vi.spyOn(host, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 800,
    bottom: 600,
    width: 800,
    height: 600,
    toJSON: () => ({}),
  });
  const renderer: ViewportRenderer = {
    domElement: document.createElement("canvas"),
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  };
  // JSDOM has no pointer-capture implementation; controls still use their real event pipeline.
  renderer.domElement.releasePointerCapture = vi.fn();
  renderer.domElement.setPointerCapture = vi.fn();
  const store = new DocumentStore(input);
  let controls!: TransformControls;
  const callbacks = {
    onSelect: vi.fn(),
    onActivate: vi.fn(),
    onExitContext: vi.fn(),
    onInvalidTransform: vi.fn(),
    onContextLost: vi.fn(),
  };
  const viewport = new SceneViewport(
    host,
    store,
    callbacks,
    {
      renderer: () => renderer,
      controls: (camera, canvas) =>
        (controls = new TransformControls(camera, canvas)),
    },
    resources,
  );
  viewport.setSelection("tower-a");
  function startDrag(mode: TransformControlsMode = "translate") {
    viewport.setMode(mode);
    const before = JSON.stringify(store.document.instances[0].transform);
    viewport.graph.root.parent!.updateMatrixWorld(true);
    viewport.camera.updateMatrixWorld(true);
    controls.axis = "X";
    controls.getHelper().updateMatrixWorld(true);
    const point = viewport.graph.placements
      .get("tower-a")!
      .getWorldPosition(new Vector3())
      .add(new Vector3(0.4, 0.4, 0.4))
      .project(viewport.camera);
    controls.pointerDown({ x: point.x, y: point.y, button: 0 } as PointerEvent);
    expect(controls.dragging).toBe(true);
    controls.pointerMove({
      x: point.x + 0.15,
      y: point.y,
      button: -1,
    } as PointerEvent);
    expect(JSON.stringify(store.document.instances[0].transform)).not.toBe(
      before,
    );
    expect(callbacks.onInvalidTransform).not.toHaveBeenCalled();
  }
  return {
    viewport,
    store,
    controls,
    renderer,
    callbacks,
    frames,
    startDrag,
    clean: () => {
      viewport.dispose();
      host.remove();
    },
  };
}
describe("real TransformControls gesture bridge", () => {
  it("keeps the selected gizmo in local space after a rotated/scaled parent change", () => {
    const fixture = mount();
    const { store, viewport, controls } = fixture;
    try {
      const rootBefore = store.document;
      const placement = viewport.graph.placements.get("tower-a")!;
      store.execute({
        label: "Reparent selected instance",
        apply(doc) {
          doc.instances[0].parentId = "tower-b";
          doc.instances[1].transform = {
            position: [3, 2, 0],
            rotation: new Quaternion()
              .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
              .toArray(),
            scale: [2, 2, 2],
          };
          return doc;
        },
      });
      viewport.frameAll();
      expect(controls.object).toBe(placement);
      expect(placement.parent).toBe(viewport.graph.placements.get("tower-b"));
      const before = store.document;
      const worldBefore = placement.getWorldPosition(new Vector3());
      fixture.startDrag();
      controls.pointerUp(null);
      const after = store.document;
      const delta =
        after.instances[0].transform.position[0] -
        before.instances[0].transform.position[0];
      expect(Math.abs(delta)).toBeGreaterThan(0.001);
      expect(after.instances[0].transform.position.slice(1)).toEqual(
        before.instances[0].transform.position.slice(1),
      );
      const worldAfter = placement.getWorldPosition(new Vector3());
      expect(worldAfter.x).toBeCloseTo(worldBefore.x);
      expect(worldAfter.y - worldBefore.y).toBeCloseTo(2 * delta);
      expect(after.instances[1]).toEqual(before.instances[1]);
      store.undo();
      expect(store.document).toEqual(before);
      store.undo();
      expect(store.document).toEqual(rootBefore);
      expect(placement.parent).toBe(viewport.graph.root);
      expect(controls.object).toBe(placement);
      store.redo();
      store.redo();
      expect(store.document).toEqual(after);
    } finally {
      fixture.clean();
    }
  });
  it.each(["translate", "rotate", "scale"] as const)(
    "ends an Escape-canceled %s drag so the eventual release cannot recommit it",
    (mode) => {
      const fixture = mount();
      try {
        const before = fixture.store.document;
        fixture.startDrag(mode);
        window.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", cancelable: true }),
        );
        expect(fixture.controls.dragging).toBe(false);
        expect(fixture.store.document).toEqual(before);
        fixture.controls.pointerUp(null);
        expect(fixture.store.canUndo).toBe(false);
        expect(fixture.store.isPreviewing).toBe(false);
        fixture.startDrag(mode);
        fixture.controls.pointerUp(null);
        expect(fixture.store.canUndo).toBe(true);
        fixture.store.undo();
        expect(fixture.store.canUndo).toBe(false);
        expect(fixture.store.document).toEqual(before);
      } finally {
        fixture.clean();
      }
    },
  );
  it.each(["pointercancel", "lostpointercapture", "webglcontextlost"])(
    "restores the document on %s",
    (event) => {
      const fixture = mount();
      try {
        fixture.startDrag();
        fixture.renderer.domElement.dispatchEvent(
          Object.assign(new Event(event, { cancelable: true }), {
            pointerId: 1,
          }),
        );
        expect(fixture.store.isPreviewing).toBe(false);
        expect(fixture.store.canUndo).toBe(false);
        expect(fixture.store.document.instances[0].transform.position[0]).toBe(
          -1.6,
        );
        fixture.controls.pointerUp(null);
        expect(fixture.store.canUndo).toBe(false);
        if (event === "webglcontextlost") {
          expect(fixture.callbacks.onContextLost).toHaveBeenCalledOnce();
          for (const callback of fixture.frames.values()) callback(0);
          expect(fixture.renderer.render).not.toHaveBeenCalled();
        }
      } finally {
        fixture.clean();
      }
    },
  );
  it("cancels on unmount and releases render resources, controls and scheduled frames", () => {
    const fixture = mount();
    fixture.startDrag();
    fixture.clean();
    expect(fixture.store.canUndo).toBe(false);
    expect(fixture.store.isPreviewing).toBe(false);
    expect(fixture.frames.size).toBe(0);
    expect(fixture.renderer.dispose).toHaveBeenCalledOnce();
    expect(fixture.renderer.domElement.isConnected).toBe(false);
    fixture.viewport.dispose();
    expect(fixture.renderer.dispose).toHaveBeenCalledOnce();
  });
});

it("places drops in the active local plane and activates only editable objects on double click", () => {
  const f = mount();
  try {
    const contextDocument = f.store.document,
      owner = contextDocument.instances[0],
      asset = contextDocument.assets.find((a) => a.id === owner.assetId)!;
    if (asset.kind !== "assembly") throw new Error();
    f.store.execute({
      label: "Open asset contents",
      apply(doc) {
        doc.instances = asset.nodes.map((n) => ({
          ...n,
          overrides: n.overrides ?? [],
        }));
        return doc;
      },
    });
    f.viewport.setSelection(null);
    f.viewport.setContext({
      document: contextDocument,
      target: {
        instanceId: owner.id,
        address: { kind: "root", occurrenceIds: [] },
      },
    });
    f.viewport.frameAll();
    vi.spyOn(f.renderer.domElement, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    f.viewport.camera.updateMatrixWorld(true);
    const world = new Vector3(3, 0, 2)
      .applyMatrix4(f.viewport.graph.root.matrixWorld)
      .project(f.viewport.camera);
    const local = f.viewport.dropPosition(
      (world.x + 1) * 400,
      (1 - world.y) * 300,
    )!;
    expect(local[0]).toBeCloseTo(3);
    expect(local[1]).toBeCloseTo(0);
    expect(local[2]).toBeCloseTo(2);
    const cap = asset.nodes.at(-1)!;
    const point = f.viewport.graph.placements
      .get(cap.id)!
      .getWorldPosition(new Vector3())
      .project(f.viewport.camera);
    f.renderer.domElement.dispatchEvent(
      new MouseEvent("dblclick", {
        clientX: (point.x + 1) * 400,
        clientY: (1 - point.y) * 300,
      }),
    );
    expect(f.callbacks.onActivate).toHaveBeenCalledWith(cap.id);
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
    f.callbacks.onActivate.mockClear();
    const ghost = new Vector3(0, 2, 0)
      .add(
        new Vector3().fromArray(
          contextDocument.instances[1].transform.position,
        ),
      )
      .project(f.viewport.camera);
    f.renderer.domElement.dispatchEvent(
      new MouseEvent("dblclick", {
        clientX: (ghost.x + 1) * 400,
        clientY: (1 - ghost.y) * 300,
      }),
    );
    expect(f.callbacks.onActivate).not.toHaveBeenCalled();
    expect(f.callbacks.onExitContext).toHaveBeenCalledOnce();
    f.callbacks.onExitContext.mockClear();
    const background = () =>
      f.renderer.domElement.dispatchEvent(
        new MouseEvent("dblclick", { clientX: 5, clientY: 5 }),
      );
    background();
    expect(f.callbacks.onExitContext).toHaveBeenCalledOnce();
    f.callbacks.onExitContext.mockClear();
    f.viewport.setReadOnly(true);
    background();
    f.viewport.setReadOnly(false);
    f.store.beginGesture("Pending transform");
    background();
    f.store.cancelGesture();
    f.renderer.domElement.dispatchEvent(
      new MouseEvent("dblclick", { clientX: 5, clientY: 5, button: 2 }),
    );
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
    function pointer(type: string, x: number, y: number) {
      f.renderer.domElement.dispatchEvent(
        Object.assign(
          new MouseEvent(type, { clientX: x, clientY: y, button: 0 }),
          { pointerId: 1, pointerType: "mouse" },
        ),
      );
    }
    pointer("pointerdown", 5, 5);
    pointer("pointerup", 30, 30);
    background();
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
    pointer("pointerdown", 5, 5);
    pointer("pointercancel", 5, 5);
    background();
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
    pointer("pointerdown", 5, 5);
    pointer("pointerup", 5, 5);
    background();
    expect(f.callbacks.onExitContext).toHaveBeenCalledOnce();
    f.callbacks.onExitContext.mockClear();
    f.viewport.setContext(undefined);
    background();
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
    f.viewport.dispose();
    background();
    expect(f.callbacks.onExitContext).not.toHaveBeenCalled();
  } finally {
    f.clean();
  }
});

describe("viewport camera navigation", () => {
  it("preserves target-plane framing across projection switches and restores an orthographic view", () => {
    const f = mount();
    try {
      const before = f.store.document,
        view = f.viewport.getView();
      const target = new Vector3().fromArray(view.target),
        height = viewHeight(f.viewport.camera, target);
      f.viewport.setProjection("orthographic");
      expect(f.viewport.camera).toBeInstanceOf(OrthographicCamera);
      expect(f.controls.camera).toBe(f.viewport.camera);
      expect(viewHeight(f.viewport.camera, target)).toBeCloseTo(height, 8);
      expect(f.viewport.getView().target).toEqual(view.target);
      // OrbitControls wheel zoom must continue using the active camera.
      f.renderer.domElement.dispatchEvent(
        new WheelEvent("wheel", { deltaY: -100, cancelable: true }),
      );
      expect(f.viewport.camera.zoom).toBeGreaterThan(1);
      const zoomed = f.viewport.getView(),
        zoomedHeight = viewHeight(f.viewport.camera, target);
      f.viewport.setProjection("perspective");
      expect(f.viewport.camera).toBeInstanceOf(PerspectiveCamera);
      expect(viewHeight(f.viewport.camera, target)).toBeCloseTo(
        zoomedHeight,
        8,
      );
      f.viewport.alignView("X");
      f.viewport.setView(zoomed);
      expect(f.viewport.getView()).toEqual(zoomed);
      expect(f.store.document).toEqual(before);
      expect(f.store.canUndo).toBe(false);
    } finally {
      f.clean();
    }
  });
  it("snaps all six axes, projects the matching endpoint and frames selection in orthographic mode", () => {
    const f = mount();
    try {
      f.viewport.setProjection("orthographic");
      for (const axis of Object.keys(axisDirections) as ViewAxis[]) {
        f.viewport.alignView(axis);
        const view = f.viewport.getView();
        const direction = new Vector3()
          .fromArray(view.position)
          .sub(new Vector3().fromArray(view.target))
          .normalize();
        expect(direction.dot(new Vector3(...axisDirections[axis]))).toBeCloseTo(
          1,
          8,
        );
        expect(
          f.viewport.getNavigationState().axes.find((a) => a.id === axis)!
            .depth,
        ).toBeCloseTo(1, 8);
      }
      f.viewport.alignView("Z");
      f.viewport.frameSelection();
      const bounds = f.viewport.graph.bounds("tower-a");
      for (const x of [bounds.min.x, bounds.max.x])
        for (const y of [bounds.min.y, bounds.max.y])
          for (const z of [bounds.min.z, bounds.max.z]) {
            const ndc = new Vector3(x, y, z).project(f.viewport.camera);
            expect(Math.abs(ndc.x)).toBeLessThanOrEqual(1);
            expect(Math.abs(ndc.y)).toBeLessThanOrEqual(1);
          }
      expect(f.store.canUndo).toBe(false);
    } finally {
      f.clean();
    }
  });
  it("keeps camera controls inert during a transform gesture", () => {
    const f = mount();
    try {
      f.startDrag();
      const view = f.viewport.getView();
      f.viewport.setProjection("orthographic");
      f.viewport.alignView("Y");
      expect(f.viewport.getView()).toEqual(view);
      f.viewport.cancel();
    } finally {
      f.clean();
    }
  });
});

it("keeps the full ground inside orthographic depth after zoom, orbit alignment, framing and view restoration", () => {
  const f = mount();
  try {
    const before = f.store.document;
    function groundDepth() {
      f.viewport.camera.updateMatrixWorld(true);
      for (const x of [-20, 0, 20])
        for (const z of [-20, 0, 20]) {
          const ndc = new Vector3(x, 0, z).project(f.viewport.camera);
          expect(ndc.z).toBeGreaterThanOrEqual(-1);
          expect(ndc.z).toBeLessThanOrEqual(1);
        }
    }
    f.viewport.setProjection("orthographic");
    groundDepth();
    const target = f.viewport.getView().target;
    for (let i = 0; i < 30; i++)
      f.renderer.domElement.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 100, cancelable: true }),
      );
    // Render the real OrbitControls result as the browser does.
    const pending = [...f.frames.values()];
    f.frames.clear();
    pending.forEach((callback) => callback(0));
    groundDepth();
    expect(f.viewport.getView().target).toEqual(target);
    for (const axis of ["X", "-Z", "Y"] as ViewAxis[]) {
      f.viewport.alignView(axis);
      groundDepth();
    }
    f.viewport.frameSelection();
    groundDepth();
    f.viewport.setView({
      projection: "orthographic",
      position: [0.1, 0.1, 0.1],
      target: [0, 0, 0],
      height: 30,
      zoom: 0.5,
    });
    groundDepth();
    expect(viewHeight(f.viewport.camera, new Vector3())).toBeCloseTo(60);
    expect(f.viewport.getView().target).toEqual([0, 0, 0]);
    expect(f.store.document).toEqual(before);
    expect(f.store.canUndo).toBe(false);
  } finally {
    f.clean();
  }
});

it("moves an IK target with real TransformControls, cancels the transient pose and never edits rest/history", () => {
  const asset = arm(),
    f = mount({
      ...createProject(),
      assets: [mesh(), asset],
      instances: asset.nodes.map((n) => ({ ...n, overrides: [] })),
    });
  const before = f.store.document;
  let latest: RigPose = emptyRigPose();
  const callback = vi.fn((pose: RigPose) => {
    latest = pose;
  });
  try {
    f.viewport.setRigEditing({
      asset,
      pose: emptyRigPose(),
      selected: { kind: "control", id: "goal" },
      onSelect: vi.fn(),
      onPose: callback,
    });
    f.viewport.graph.root.parent!.updateMatrixWorld(true);
    f.viewport.camera.updateMatrixWorld(true);
    f.controls.axis = "X";
    f.controls.getHelper().updateMatrixWorld(true);
    const point = f.controls
      .object!.getWorldPosition(new Vector3())
      .project(f.viewport.camera);
    f.controls.pointerDown({
      x: point.x,
      y: point.y,
      button: 0,
    } as PointerEvent);
    expect(f.controls.dragging).toBe(true);
    const camera = f.viewport.camera;
    f.viewport.setProjection("orthographic");
    expect(f.viewport.camera).toBe(camera);
    f.controls.pointerMove({
      x: point.x + 0.15,
      y: point.y,
      button: -1,
    } as PointerEvent);
    expect(callback).toHaveBeenCalled();
    expect(latest.controls.goal[0]).not.toBe(2);
    expect(f.store.document).toEqual(before);
    expect(f.store.canUndo).toBe(false);
    f.viewport.cancel();
    expect(latest).toEqual(emptyRigPose());
    const count = callback.mock.calls.length;
    f.controls.pointerUp(null);
    expect(callback).toHaveBeenCalledTimes(count);
    f.viewport.setRigEditing();
    expect(
      f.viewport.graph.placements.get("upper")!.position.toArray(),
    ).toEqual(asset.nodes[0].transform.position);
    expect(f.store.document).toEqual(before);
  } finally {
    f.clean();
  }
});

it("locks the animated placement gizmo and restores authoring on rest", () => {
  const { viewport, store, controls, clean } = mount();
  const original = store.document.instances[0].transform;
  viewport.setInstancePoses([
    { instanceId: "tower-a", transform: { ...original, position: [8, 0, 0] } },
  ]);
  expect(controls.object).toBeUndefined();
  expect(viewport.graph.placements.get("tower-a")!.position.x).toBe(8);
  viewport.setSelection("tower-b");
  expect(controls.object).toBe(viewport.graph.placements.get("tower-b"));
  viewport.setSelection("tower-a");
  expect(store.document.instances[0].transform).toEqual(original);
  viewport.setInstancePoses(null);
  expect(viewport.graph.placements.get("tower-a")!.position.toArray()).toEqual(
    original.position,
  );
  expect(controls.object).toBe(viewport.graph.placements.get("tower-a"));
  clean();
});

it("commits imported-node gizmos through their controller and cancels without changing authored instances", async () => {
  const resources = new MemoryResourceRepository(),
    store = new DocumentStore(createProject()),
    bytes = skinnedGlbFixture();
  await new AssetImport(store, resources).start({
    name: "Rig.glb",
    size: bytes.length,
    arrayBuffer: async () => bytes.slice().buffer,
  });
  const fixture = mount(store.document, resources),
    { viewport, controls } = fixture;
  try {
    const instanceId = store.document.instances[0].id;
    await vi.waitFor(() =>
      expect(viewport.graph.importedRoot(instanceId)).toBeDefined(),
    );
    const root = viewport.graph.importedRoot(instanceId)!;
    const tip = importedComponents(root).find(
      (component) => component.name === "Tip",
    )!;
    const selected = importedNode(root, tip.nodePath)!;
    const initial = selected.position.toArray(),
      commit = vi.fn(),
      begin = vi.fn();
    viewport.setImportedEditing({
      instanceId,
      selectedPath: tip.nodePath,
      focusPath: null,
      canTransform: true,
      onSelect: vi.fn(),
      onActivate: vi.fn(),
      onExit: vi.fn(),
      onStart: begin,
      onCommit: commit,
    });
    expect(controls.object).toBe(selected);
    const drag = () => {
      viewport.setMode("translate");
      viewport.graph.root.parent!.updateMatrixWorld(true);
      viewport.camera.updateMatrixWorld(true);
      controls.axis = "X";
      controls.getHelper().updateMatrixWorld(true);
      const point = selected
        .getWorldPosition(new Vector3())
        .add(new Vector3(0.2, 0.2, 0.2))
        .project(viewport.camera);
      controls.pointerDown({
        x: point.x,
        y: point.y,
        button: 0,
      } as PointerEvent);
      expect(controls.dragging).toBe(true);
      controls.pointerMove({
        x: point.x + 0.15,
        y: point.y,
        button: -1,
      } as PointerEvent);
      expect(selected.position.toArray()).not.toEqual(initial);
    };
    drag();
    viewport.cancel();
    expect(selected.position.toArray()).toEqual(initial);
    expect(commit).not.toHaveBeenCalled();
    controls.pointerUp(null);
    expect(commit).not.toHaveBeenCalled();
    drag();
    controls.pointerUp(null);
    expect(begin).toHaveBeenCalledTimes(2);
    expect(commit).toHaveBeenCalledOnce();
    expect(commit.mock.calls[0][1]).toBe("position");
    expect(commit.mock.calls[0][0].position).toEqual(
      selected.position.toArray(),
    );
    expect(fixture.store.document).toEqual(store.document);
    expect(fixture.callbacks.onInvalidTransform).not.toHaveBeenCalled();
  } finally {
    fixture.clean();
  }
});
describe("gizmo on a timeline-driven instance", () => {
  it("shows only where keying allows and keys the drag instead of the rest", () => {
    const fixture = mount();
    const { store, viewport, controls } = fixture;
    try {
      const placement = viewport.graph.placements.get("tower-a")!;
      const rest = store.document.instances[0].transform;
      viewport.setInstancePoses([{ instanceId: "tower-a", transform: rest }]);
      // Driven by the timeline and no keying: no gizmo.
      expect(controls.object).toBeUndefined();
      let editable = false;
      const commit = vi.fn();
      viewport.setInstanceKeying({ editable: () => editable, commit });
      expect(controls.object).toBeUndefined();
      editable = true;
      viewport.setInstancePoses([{ instanceId: "tower-a", transform: rest }]);
      expect(controls.object).toBe(placement);
      viewport.setMode("translate");
      viewport.graph.root.parent!.updateMatrixWorld(true);
      viewport.camera.updateMatrixWorld(true);
      controls.axis = "X";
      controls.getHelper().updateMatrixWorld(true);
      const point = placement
        .getWorldPosition(new Vector3())
        .add(new Vector3(0.4, 0.4, 0.4))
        .project(viewport.camera);
      const before = store.document;
      controls.pointerDown({
        x: point.x,
        y: point.y,
        button: 0,
      } as PointerEvent);
      controls.pointerMove({
        x: point.x + 0.15,
        y: point.y,
        button: -1,
      } as PointerEvent);
      controls.pointerUp(null);
      expect(commit).toHaveBeenCalledTimes(1);
      expect(store.document.instances).toEqual(before.instances);
      expect(commit).toHaveBeenCalledTimes(1);
      const [id, transform, channel] = commit.mock.calls[0]!;
      expect([id, channel]).toEqual(["tower-a", "position"]);
      expect(transform.position[0]).not.toBeCloseTo(rest.position[0]);
      // Between keyframes the gizmo goes away again.
      editable = false;
      viewport.setInstancePoses([{ instanceId: "tower-a", transform: rest }]);
      expect(controls.object).toBeUndefined();
    } finally {
      fixture.clean();
    }
  });
});
