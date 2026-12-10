import { threePoseAdapter } from "./index";
import { ImportedView, type ImportedViewportState } from "./importedView";
import type { InstancePose } from "./instanceClip";
import { RigView, type RigViewportState } from "./rigView";
import { PathView, type PathViewportState } from "./pathView";
import type { RigPose } from "./rigMath";
import {
  axisDirections,
  navigationState,
  viewHeight,
  fitOrthographicDepth,
  type ViewCamera,
  type ViewState,
  type ViewAxis,
  type ProjectionMode,
  type NavigationState,
} from "./viewNavigation";
import {
  ContextLayer,
  contextAllowsGizmo,
  editingPlane,
  type ViewportContext,
} from "./contextLayer";
import {
  AmbientLight,
  Box3,
  Box3Helper,
  Color,
  DirectionalLight,
  GridHelper,
  BufferGeometry,
  Line,
  LineBasicMaterial,
  OrthographicCamera,
  Material,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  Matrix4,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  TransformControls,
  type TransformControlsMode,
} from "three/examples/jsm/controls/TransformControls.js";
import {
  DocumentStore,
  InstanceTransformGesture,
  type ResourceRepository,
} from "@k511/core";
import { ResourceModels, type ModelState } from "./resourceModels";
import { SceneGraph, isWorldVisible } from "./sceneGraph";
import {
  frameBounds,
  readObjectTransform,
  supportsGizmo,
} from "./transformMath";
/** How the gizmo keys an instance that the timeline drives. */
export interface InstanceKeying {
  /** True where the gizmo may edit this instance (its keyframe frames). */
  editable(instanceId: string): boolean;
  commit(
    instanceId: string,
    transform: import("@k511/core").Transform,
    channel: "position" | "rotation" | "scale",
  ): void;
}
export interface ViewportCallbacks {
  onSelect(id: string | null): void;
  onViewChanged?(state: NavigationState): void;
  onActivate?(id: string): void;
  onExitContext?(): void;
  onInvalidTransform(): void;
  onContextLost(): void;
  onResourcesChanged?(states: ModelState[]): void;
  onMissingParts?(missing: boolean): void;
}
export type ViewportRenderer = Pick<
  WebGLRenderer,
  | "domElement"
  | "setPixelRatio"
  | "setSize"
  | "render"
  | "dispose"
  | "forceContextLoss"
>;
export interface ViewportFactories {
  renderer?(): ViewportRenderer;
  controls?(camera: ViewCamera, canvas: HTMLCanvasElement): TransformControls;
}
export class SceneViewport {
  readonly graph: SceneGraph;
  private context?: ViewportContext;
  private contextSignature?: string;
  private contextLayer?: ContextLayer;
  private readOnly = false;
  private rigView?: RigView;
  private pathView?: PathView;
  private pathGesture?: {
    state: PathViewportState;
    draft?: import("@k511/core").PathAsset;
  };
  private importedView?: ImportedView;
  private importedGesture?: import("@k511/core").Transform;
  private rigGesture?: RigPose;
  private structureGesture?: {
    state: RigViewportState;
    draft?: import("@k511/core").AssemblyAsset;
  };
  private instancePoses: readonly InstancePose[] | null = null;
  /**
   * Gizmo editing of instances the timeline drives: allowed only where
   * `editable` says (a frame with a keyframe of the instance); the result is
   * handed to `commit` to key instead of changing the instance's rest.
   */
  private instanceKeying: InstanceKeying | null = null;
  /** The posed transform a keyed drag started from, to restore on cancel. */
  private keyGesture?: import("@k511/core").Transform;
  private importedPose?: {
    instanceId: string;
    poses: import("./importedAnimation").ImportedNodePose[];
  };
  private importedPreview?: { instanceId: string; clip: number; time: number };
  camera: ViewCamera = new PerspectiveCamera(45, 1, 0.01, 1000);
  private readonly groundAxes = [
    new Line(
      new BufferGeometry().setFromPoints([
        new Vector3(-20, 0.002, 0),
        new Vector3(20, 0.002, 0),
      ]),
      new LineBasicMaterial({ color: 0xff3653 }),
    ),
    new Line(
      new BufferGeometry().setFromPoints([
        new Vector3(0, 0.002, -20),
        new Vector3(0, 0.002, 20),
      ]),
      new LineBasicMaterial({ color: 0x2c8fff }),
    ),
  ];
  private readonly scene = new Scene();
  private readonly renderer: ViewportRenderer;
  private readonly orbit: OrbitControls;
  private readonly gizmo: TransformControls;
  private readonly grid = new GridHelper(40, 40, 0x354c65, 0x1b2a3b);
  private readonly outline = new Box3Helper(new Box3(), 0x9bd0ff);
  private readonly observer: ResizeObserver;
  private readonly gesture: InstanceTransformGesture;
  private readonly unsubscribe: () => void;
  private selected: string | null = null;
  private consumedClick = false;
  private pointer: {
    x: number;
    y: number;
    id: number;
    consumed: boolean;
  } | null = null;
  private frame: number | null = null;
  private disposed = false;
  private contextLost = false;
  private suppress = false;
  private hadContent = false;
  private readonly models?: ResourceModels;
  private readonly unsubscribeModels?: () => void;
  constructor(
    private readonly host: HTMLElement,
    private readonly store: DocumentStore,
    private readonly callbacks: ViewportCallbacks,
    factories: ViewportFactories = {},
    resources?: ResourceRepository,
  ) {
    this.renderer =
      factories.renderer?.() ??
      new WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.tabIndex = 0;
    this.host.append(this.renderer.domElement);
    this.scene.background = new Color("#0a111c");
    this.models = resources ? new ResourceModels(resources) : undefined;
    this.graph = new SceneGraph(store.document, this.models);
    this.scene.add(
      this.graph.root,
      this.grid,
      ...this.groundAxes,
      this.outline,
      new AmbientLight(0xffffff, 1.9),
    );
    const light = new DirectionalLight(0xffffff, 3.2);
    light.position.set(4, 8, 5);
    this.scene.add(light);
    this.camera.position.set(7, 5, 8);
    this.orbit = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbit.target.set(0, 1, 0);
    this.orbit.enableDamping = false;
    this.orbit.minDistance = 0.1;
    this.orbit.addEventListener("change", this.invalidate);
    this.gizmo =
      factories.controls?.(this.camera, this.renderer.domElement) ??
      new TransformControls(this.camera, this.renderer.domElement);
    this.gizmo.setSpace("local");
    this.gizmo.setSize(0.9);
    this.scene.add(this.gizmo.getHelper());
    this.gesture = new InstanceTransformGesture(store);
    this.gizmo.addEventListener("mouseDown", this.begin);
    this.gizmo.addEventListener("objectChange", this.preview);
    this.gizmo.addEventListener("mouseUp", this.commit);
    this.gizmo.addEventListener("dragging-changed", (event) => {
      this.orbit.enabled = !event.value;
    });
    this.gizmo.addEventListener("change", this.invalidate);
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointerdown", this.pointerDown, true);
    canvas.addEventListener("pointerup", this.pointerUp);
    canvas.addEventListener("dblclick", this.doubleClick);
    canvas.addEventListener("pointercancel", this.cancelPointer);
    canvas.addEventListener("lostpointercapture", this.cancelPointer);
    canvas.addEventListener("webglcontextlost", this.loseContext);
    window.addEventListener("keydown", this.keyboard, true);
    window.addEventListener("blur", this.cancel);
    document.addEventListener("visibilitychange", this.visibility);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.unsubscribe = store.subscribe(this.sync);
    this.unsubscribeModels = this.models?.subscribe(this.sync);
    this.resize();
    this.sync();
  }
  private resize = () => {
    if (this.disposed) return;
    const { width, height } = this.host.getBoundingClientRect();
    const aspect = Math.max(1, width) / Math.max(1, height);
    if (this.camera instanceof PerspectiveCamera) this.camera.aspect = aspect;
    else {
      const halfHeight = (this.camera.top - this.camera.bottom) / 2;
      this.camera.left = -halfHeight * aspect;
      this.camera.right = halfHeight * aspect;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    this.invalidate();
  };
  private sync = () => {
    if (this.disposed) return;
    this.graph.sync(this.store.document);
    this.syncContext();
    if (this.instancePoses) this.graph.applyInstancePoses(this.instancePoses);
    if (this.importedPose)
      this.graph.applyImportedPose(
        this.importedPose.instanceId,
        this.importedPose.poses,
      );
    if (this.importedPreview) {
      const p = this.importedPreview;
      this.graph.sampleImportedClip(p.instanceId, [], p.clip, p.time);
    }
    if (this.nestedPoses) this.graph.applyNested(this.nestedPoses);
    this.callbacks.onMissingParts?.(
      this.graph.diagnostics.some((issue) => issue.feature === "part"),
    );
    const resourceIds = new Set(
      this.store.document.resources.map((resource) => resource.id),
    );
    this.callbacks.onResourcesChanged?.(
      this.models?.states.filter((state) => resourceIds.has(state.id)) ?? [],
    );
    if (this.rigView) this.rigView.update(this.rigView.state);
    if (this.importedView) this.importedView.update(this.importedView.state);
    this.attachSelection();
    const hasContent = this.graph.placements.size > 0;
    if (hasContent && !this.hadContent) this.frameAll();
    this.hadContent = hasContent;
    this.invalidate();
  };
  setImportedEditing(state?: ImportedViewportState) {
    if (
      state?.canTransform !== this.importedView?.state.canTransform ||
      JSON.stringify(state?.focusPath) !==
        JSON.stringify(this.importedView?.state.focusPath) ||
      JSON.stringify(state?.selectedPath) !==
        JSON.stringify(this.importedView?.state.selectedPath)
    )
      this.cancel();
    if (!state) {
      this.importedView?.dispose();
      this.importedView = undefined;
    } else if (this.importedView) this.importedView.update(state);
    else this.importedView = new ImportedView(this.graph, state);
    this.attachSelection();
    this.invalidate();
  }
  private attachSelection() {
    if (this.pathView) {
      const object = this.pathView.selectedObject;
      if (
        !this.readOnly &&
        object &&
        contextAllowsGizmo(this.graph.root.matrix)
      ) {
        this.gizmo.setMode("translate");
        if (this.gizmo.object !== object) this.gizmo.attach(object);
      } else this.gizmo.detach();
      this.outline.visible = false;
      return;
    }
    if (this.importedView) {
      const view = this.importedView;
      if (
        !this.readOnly &&
        view.canManipulate &&
        contextAllowsGizmo(this.graph.root.matrix)
      ) {
        if (this.gizmo.object !== view.selectedObject)
          this.gizmo.attach(view.selectedObject!);
      } else this.gizmo.detach();
      this.outline.box.copy(view.bounds());
      this.outline.visible = !this.outline.box.isEmpty();
      return;
    }
    if (
      this.rigView &&
      (this.rigView.state.selected || this.rigView.state.pose)
    ) {
      if (
        !this.readOnly &&
        this.rigView.canManipulate &&
        contextAllowsGizmo(this.graph.root.matrix)
      ) {
        this.gizmo.setMode(
          this.rigView.state.selected?.kind === "control"
            ? "translate"
            : "rotate",
        );
        if (this.gizmo.object !== this.rigView.selectedObject)
          this.gizmo.attach(this.rigView.selectedObject!);
      } else if (
        !this.readOnly &&
        this.rigView.canEditStructure &&
        contextAllowsGizmo(this.graph.root.matrix)
      ) {
        this.gizmo.setMode("translate");
        if (this.gizmo.object !== this.rigView.structureObject)
          this.gizmo.attach(this.rigView.structureObject);
      } else this.gizmo.detach();
      this.outline.visible = false;
      return;
    }
    const object = this.selected
      ? this.graph.placements.get(this.selected)
      : undefined;
    const visible = object && isWorldVisible(object);
    if (
      !this.readOnly &&
      (!this.posedSelection() ||
        Boolean(this.instanceKeying?.editable(this.selected!))) &&
      visible &&
      contextAllowsGizmo(this.graph.root.matrix) &&
      supportsGizmo(this.store.document, this.selected!)
    ) {
      if (this.gizmo.object !== object) this.gizmo.attach(object);
    } else this.gizmo.detach();
    this.outline.box.copy(
      this.selected && visible ? this.graph.bounds(this.selected) : new Box3(),
    );
    this.outline.visible = !this.outline.box.isEmpty();
  }

  /**
   * While set, clicks are reported here instead of changing the selection.
   * Used to test a scene: a click is an event for the clicked occurrence.
   */
  onPick: ((target: import("./sceneGraph").SceneTarget | null) => void) | null =
    null;
  /** GLB of the open authored rig, built from the pieces now on screen. */
  exportRig(asset: import("@k511/core").AssemblyAsset) {
    return import("./rigExport").then(({ exportRigGlb }) =>
      exportRigGlb(asset, (id) => this.graph.placements.get(id)),
    );
  }
  private nestedPoses: readonly import("./nestedPlayback").NestedPose[] | null =
    null;
  setNestedPlayback(
    poses: readonly import("./nestedPlayback").NestedPose[] | null,
  ) {
    if (this.disposed) return;
    this.nestedPoses = poses?.length ? poses : null;
    this.graph.applyNested(this.nestedPoses);
    this.invalidate();
  }
  setInstancePoses(poses: readonly InstancePose[] | null) {
    if (this.disposed) return;
    this.instancePoses = poses;
    this.graph.applyInstancePoses(poses);
    this.attachSelection();
    this.invalidate();
  }
  setImportedPose(
    instanceId: string,
    poses: import("./importedAnimation").ImportedNodePose[] | null,
  ) {
    if (this.disposed) return;
    if (this.importedPose && this.importedPose.instanceId !== instanceId)
      this.graph.applyImportedPose(this.importedPose.instanceId, null);
    this.importedPreview = undefined;
    this.importedPose = poses ? { instanceId, poses } : undefined;
    this.graph.applyImportedPose(instanceId, poses);
    this.invalidate();
  }
  setImportedAnimation(instanceId: string, clip: number | null, time = 0) {
    if (this.disposed) return;
    const before = this.importedPreview;
    if (before && before.instanceId !== instanceId)
      this.graph.sampleImportedClip(before.instanceId, [], null);
    this.importedPreview =
      clip === null ? undefined : { instanceId, clip, time };
    this.graph.sampleImportedClip(instanceId, [], clip, time);
    this.invalidate();
  }
  setRigEditing(state?: RigViewportState) {
    const previous = this.rigView?.state;
    if (
      this.rigGesture &&
      (JSON.stringify(previous?.selected) !== JSON.stringify(state?.selected) ||
        !state?.pose)
    )
      this.cancel();
    if (!state?.asset.rig) {
      this.rigView?.dispose();
      this.rigView = undefined;
      this.graph.sync(this.store.document);
    } else if (this.rigView) this.rigView.update(state);
    else this.rigView = new RigView(this.graph, state);
    this.attachSelection();
    this.invalidate();
  }
  /** Editing helpers of an open path asset (points, handles); undefined ends them. */
  setPathEditing(state?: PathViewportState) {
    if (
      this.pathGesture &&
      JSON.stringify(this.pathGesture.state.selected) !==
        JSON.stringify(state?.selected)
    )
      this.cancel();
    if (!state) {
      this.pathView?.dispose();
      this.pathView = undefined;
    } else if (this.pathView) {
      if (!this.pathGesture) this.pathView.update(state);
      else this.pathView.state = state;
    } else this.pathView = new PathView(this.graph.root, state);
    this.attachSelection();
    this.invalidate();
  }
  /** Hides path curves, as when testing the scene. */
  setPathsVisible(visible: boolean) {
    this.graph.setPathsVisible(visible);
    this.invalidate();
  }
  setReadOnly(value: boolean) {
    this.readOnly = value;
    this.groundAxes.forEach((axis) => {
      axis.visible = !value;
    });
    this.attachSelection();
  }
  setContext(context?: ViewportContext) {
    this.context = context;
    this.syncContext();
    this.attachSelection();
    this.invalidate();
  }
  private syncContext() {
    const signature = JSON.stringify([this.context, this.models?.version]);
    if (signature === this.contextSignature) return;
    this.contextSignature = signature;
    const previous = this.contextLayer;
    this.contextLayer = undefined;
    this.graph.root.matrixAutoUpdate = false;
    this.graph.root.matrix.identity();
    if (this.context) {
      this.contextLayer = new ContextLayer(this.context, this.models);
      this.scene.add(this.contextLayer.graph.root);
      this.graph.root.matrix.copy(this.contextLayer.matrix);
    }
    previous?.graph.root.removeFromParent();
    previous?.dispose();
    this.graph.root.updateMatrixWorld(true);
  }
  getView(): ViewState {
    return {
      projection:
        this.camera instanceof OrthographicCamera
          ? "orthographic"
          : "perspective",
      height:
        this.camera instanceof OrthographicCamera
          ? this.camera.top - this.camera.bottom
          : undefined,
      zoom: this.camera.zoom,
      position: this.camera.position.toArray(),
      target: this.orbit.target.toArray(),
    };
  }
  setView(view: ViewState) {
    this.setProjection(view.projection ?? "perspective");
    if (this.camera instanceof OrthographicCamera && view.height) {
      const aspect =
        (this.camera.right - this.camera.left) /
        (this.camera.top - this.camera.bottom);
      this.camera.top = view.height / 2;
      this.camera.bottom = -view.height / 2;
      this.camera.right = (view.height * aspect) / 2;
      this.camera.left = -this.camera.right;
    }
    this.camera.zoom = view.zoom ?? 1;
    this.camera.updateProjectionMatrix();
    this.camera.position.fromArray(view.position);
    this.orbit.target.fromArray(view.target);
    this.orbit.update();
    this.fitDepth();
    this.invalidate();
  }
  private fitDepth() {
    if (!(this.camera instanceof OrthographicCamera)) return;
    const bounds = this.graph.bounds();
    if (this.contextLayer) bounds.union(this.contextLayer.graph.bounds());
    // Include the complete world grid and the slightly raised colored axes.
    bounds.union(
      new Box3(new Vector3(-20, 0, -20), new Vector3(20, 0.002, 20)),
    );
    if (fitOrthographicDepth(this.camera, bounds)) this.orbit.update();
  }
  getNavigationState() {
    return navigationState(this.camera);
  }
  setProjection(mode: ProjectionMode) {
    if (
      this.store.isPreviewing ||
      this.rigGesture ||
      this.importedGesture ||
      this.disposed ||
      this.contextLost
    )
      return;
    if (mode === this.getNavigationState().projection) return;
    const previous = this.camera;
    const height = viewHeight(previous, this.orbit.target);
    const rect = this.host.getBoundingClientRect();
    const aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
    const next: ViewCamera =
      mode === "orthographic"
        ? new OrthographicCamera(
            (-height * aspect) / 2,
            (height * aspect) / 2,
            height / 2,
            -height / 2,
            previous.near,
            previous.far,
          )
        : new PerspectiveCamera(45, aspect, previous.near, previous.far);
    next.position.copy(previous.position);
    next.quaternion.copy(previous.quaternion);
    next.up.copy(previous.up);
    if (next instanceof PerspectiveCamera) {
      const distance = height / (2 * Math.tan((next.fov * Math.PI) / 360));
      next.position
        .copy(this.orbit.target)
        .addScaledVector(
          previous.position.clone().sub(this.orbit.target).normalize(),
          distance,
        );
      next.far = Math.max(next.far, distance * 100);
    }
    this.camera = next;
    this.orbit.object = next;
    this.gizmo.camera = next;
    this.orbit.update();
    this.fitDepth();
    next.updateMatrixWorld(true);
    this.invalidate();
  }
  alignView(axis: ViewAxis) {
    if (
      this.store.isPreviewing ||
      this.rigGesture ||
      this.importedGesture ||
      this.disposed ||
      this.contextLost
    )
      return;
    const distance = Math.max(
      this.camera.position.distanceTo(this.orbit.target),
      0.1,
    );
    this.camera.position
      .copy(this.orbit.target)
      .addScaledVector(new Vector3(...axisDirections[axis]), distance);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.orbit.target);
    this.orbit.update();
    this.fitDepth();
    this.camera.updateMatrixWorld(true);
    this.invalidate();
  }
  private rayAt(x: number, y: number) {
    const rect = this.renderer.domElement.getBoundingClientRect(),
      ray = new Raycaster();
    this.camera.updateMatrixWorld(true);
    ray.setFromCamera(
      new Vector2(
        ((x - rect.left) / rect.width) * 2 - 1,
        1 - ((y - rect.top) / rect.height) * 2,
      ),
      this.camera,
    );
    return ray;
  }
  dropPosition(x: number, y: number): [number, number, number] | null {
    this.graph.root.updateMatrixWorld(true);
    const hit = this.rayAt(x, y).ray.intersectPlane(
      editingPlane(this.graph.root.matrixWorld),
      new Vector3(),
    );
    return hit
      ? hit
          .applyMatrix4(
            new Matrix4().copy(this.graph.root.matrixWorld).invert(),
          )
          .toArray()
      : null;
  }
  private doubleClick = (event: MouseEvent) => {
    if (
      event.button !== 0 ||
      this.readOnly ||
      this.store.isPreviewing ||
      this.rigGesture ||
      this.importedGesture ||
      this.consumedClick
    )
      return;
    if (this.onPick) return;
    const ray = this.rayAt(event.clientX, event.clientY);
    if (this.rigView?.pick(ray)) return;
    if (this.importedView) {
      const path = this.importedView.pick(ray);
      if (path) this.importedView.state.onActivate(path);
      else if (this.importedView.state.focusPath)
        this.importedView.state.onExit();
      else if (this.context) this.callbacks.onExitContext?.();
      return;
    }
    const hit = this.graph.pick(ray);
    if (hit) {
      if (!this.rigView?.state.pose)
        this.callbacks.onActivate?.(hit.instanceId);
    } else if (this.context) this.callbacks.onExitContext?.();
  };
  setSelection(id: string | null) {
    if (id !== this.selected) this.cancel();
    this.selected = id;
    this.attachSelection();
    this.invalidate();
  }
  setMode(mode: TransformControlsMode) {
    if (this.rigView?.canManipulate || this.rigView?.canEditStructure) {
      this.attachSelection();
      return;
    }
    if (this.gizmo.mode !== mode) this.cancel();
    this.gizmo.setMode(mode);
    this.invalidate();
  }
  frameSelection(instanceId = this.selected) {
    if (this.importedView?.selectedObject) {
      this.frameBounds(this.importedView.bounds());
      return;
    }
    if (this.rigView?.selectedObject) {
      this.frameBounds(new Box3().setFromObject(this.rigView.selectedObject));
      return;
    }
    if (instanceId) this.frameBounds(this.graph.bounds(instanceId));
  }
  frameAll() {
    this.frameBounds(this.graph.bounds());
  }
  retryResources() {
    this.models?.retry();
  }
  private frameBounds(bounds: Box3) {
    const target = frameBounds(this.camera, this.orbit.target, bounds);
    if (target) {
      this.orbit.target.copy(target);
      this.orbit.update();
      this.fitDepth();
      this.invalidate();
    }
  }
  setInstanceKeying(keying: InstanceKeying | null) {
    if (this.disposed) return;
    this.instanceKeying = keying;
    this.attachSelection();
    this.invalidate();
  }
  private posedSelection() {
    return Boolean(
      this.selected &&
        this.instancePoses?.some((p) => p.instanceId === this.selected),
    );
  }
  private begin = () => {
    if (this.pathView?.selectedObject) {
      this.pathGesture = { state: this.pathView.state };
      if (this.pointer) this.pointer.consumed = true;
      return;
    }
    if (this.importedView?.canManipulate && this.importedView.selectedObject) {
      this.importedView.state.onStart();
      this.importedGesture = readObjectTransform(
        this.importedView.selectedObject,
      );
      if (this.pointer) this.pointer.consumed = true;
      return;
    }
    if (this.rigView?.canManipulate) {
      this.rigGesture = structuredClone(this.rigView.state.pose!);
      if (this.pointer) this.pointer.consumed = true;
      return;
    }
    if (this.rigView?.canEditStructure) {
      this.structureGesture = { state: this.rigView.state };
      if (this.pointer) this.pointer.consumed = true;
      return;
    }
    if (!this.selected || this.store.isPreviewing) return;
    if (this.pointer) this.pointer.consumed = true;
    if (this.posedSelection() && this.gizmo.object) {
      this.keyGesture = readObjectTransform(this.gizmo.object);
      return;
    }
    this.gesture.begin(this.selected, "Transform instance");
  };
  private preview = () => {
    if (!this.suppress && this.pathGesture && this.pathView) {
      const draft = this.pathView.fromHandle();
      this.pathGesture.draft = draft;
      this.pathView.update({ ...this.pathView.state, asset: draft });
      this.pathGesture.state.onPreview?.(draft);
      this.invalidate();
      return;
    }
    if (!this.suppress && this.importedGesture && this.importedView) {
      this.importedView.refresh();
      this.outline.box.copy(this.importedView.bounds());
      this.invalidate();
      return;
    }
    if (!this.suppress && this.rigGesture && this.rigView) {
      const pose = this.rigView.poseFromHandle();
      this.rigView.update({ ...this.rigView.state, pose });
      this.rigView.state.onPose(pose);
      this.invalidate();
      return;
    }
    if (!this.suppress && this.structureGesture && this.rigView) {
      const gesture = this.structureGesture;
      try {
        gesture.draft = this.rigView.structureFromHandle(gesture.state.asset);
        this.rigView.update({ ...gesture.state, asset: gesture.draft });
      } catch {
        // A degenerate bone (zero length) keeps the last valid shape.
      }
      this.invalidate();
      return;
    }
    if (!this.suppress && this.keyGesture && this.selected) {
      this.outline.box.copy(this.graph.bounds(this.selected));
      this.invalidate();
      return;
    }
    if (this.suppress || !this.gesture.active || !this.gizmo.object) return;
    try {
      this.gesture.preview(readObjectTransform(this.gizmo.object));
    } catch {
      this.graph.sync(this.store.document);
      this.callbacks.onInvalidTransform();
      this.invalidate();
    }
  };
  private commit = () => {
    if (this.pathGesture) {
      const { draft, state } = this.pathGesture;
      this.pathGesture = undefined;
      this.orbit.enabled = true;
      if (!this.suppress && draft) state.onCommit(draft);
      this.invalidate();
      return;
    }
    if (this.importedGesture && this.importedView?.selectedObject) {
      const initial = this.importedGesture;
      this.importedGesture = undefined;
      try {
        this.importedView.state.onCommit(
          readObjectTransform(this.importedView.selectedObject),
          this.gizmo.mode === "translate"
            ? "position"
            : this.gizmo.mode === "rotate"
              ? "rotation"
              : "scale",
        );
      } catch {
        threePoseAdapter.applyTransform(
          this.importedView.selectedObject,
          initial,
        );
        this.callbacks.onInvalidTransform();
      }
      this.orbit.enabled = true;
      this.importedView.refresh();
      this.invalidate();
      return;
    }
    if (this.rigGesture) {
      this.rigGesture = undefined;
      this.orbit.enabled = true;
      const state = this.rigView?.state;
      if (!this.suppress && state?.pose) state.onPoseCommit?.(state.pose);
      this.invalidate();
      return;
    }
    if (this.structureGesture) {
      const { draft, state } = this.structureGesture;
      this.structureGesture = undefined;
      this.orbit.enabled = true;
      if (!this.suppress && draft) state.onStructure?.(draft);
      this.invalidate();
      return;
    }
    if (this.keyGesture) {
      const initial = this.keyGesture;
      this.keyGesture = undefined;
      this.orbit.enabled = true;
      const object = this.gizmo.object;
      if (!this.suppress && object && this.selected && this.instanceKeying)
        try {
          this.instanceKeying.commit(
            this.selected,
            readObjectTransform(object),
            this.gizmo.mode === "translate"
              ? "position"
              : this.gizmo.mode === "rotate"
                ? "rotation"
                : "scale",
          );
        } catch {
          threePoseAdapter.applyTransform(object, initial);
          this.callbacks.onInvalidTransform();
        }
      this.invalidate();
      return;
    }
    if (!this.suppress) this.gesture.commit();
    this.orbit.enabled = true;
    this.invalidate();
  };
  /** Also ends the control's pointer session, so a later pointer-up cannot recommit. */
  cancel = () => {
    if (this.pathGesture && this.pathView) {
      const { state } = this.pathGesture;
      this.pathGesture = undefined;
      this.suppress = true;
      this.gizmo.reset();
      this.gizmo.pointerUp(null);
      this.gizmo.disconnect();
      this.gizmo.connect(this.renderer.domElement);
      this.suppress = false;
      this.pathView.update(state);
      state.onPreview?.(state.asset);
      this.orbit.enabled = true;
      if (this.pointer) this.pointer.consumed = true;
      this.invalidate();
      return;
    }
    if (this.importedGesture && this.importedView?.selectedObject) {
      const initial = this.importedGesture;
      this.importedGesture = undefined;
      this.suppress = true;
      this.gizmo.reset();
      threePoseAdapter.applyTransform(
        this.importedView.selectedObject,
        initial,
      );
      this.gizmo.pointerUp(null);
      this.gizmo.disconnect();
      this.gizmo.connect(this.renderer.domElement);
      this.suppress = false;
      this.orbit.enabled = true;
      this.importedView.refresh();
      if (this.pointer) this.pointer.consumed = true;
      this.invalidate();
      return;
    }
    if (this.rigGesture && this.rigView) {
      const pose = this.rigGesture;
      this.rigGesture = undefined;
      this.suppress = true;
      this.gizmo.reset();
      this.gizmo.pointerUp(null);
      this.gizmo.disconnect();
      this.gizmo.connect(this.renderer.domElement);
      this.suppress = false;
      this.rigView.update({ ...this.rigView.state, pose });
      this.rigView.state.onPose(pose);
      this.orbit.enabled = true;
      if (this.pointer) this.pointer.consumed = true;
      this.invalidate();
      return;
    }
    if (this.structureGesture && this.rigView) {
      const { state } = this.structureGesture;
      this.structureGesture = undefined;
      this.suppress = true;
      this.gizmo.reset();
      this.gizmo.pointerUp(null);
      this.gizmo.disconnect();
      this.gizmo.connect(this.renderer.domElement);
      this.suppress = false;
      this.rigView.update(state);
      this.orbit.enabled = true;
      if (this.pointer) this.pointer.consumed = true;
      this.invalidate();
      return;
    }
    if (this.keyGesture && this.gizmo.object) {
      const initial = this.keyGesture;
      this.keyGesture = undefined;
      this.suppress = true;
      this.gizmo.reset();
      threePoseAdapter.applyTransform(this.gizmo.object, initial);
      this.gizmo.pointerUp(null);
      this.gizmo.disconnect();
      this.gizmo.connect(this.renderer.domElement);
      this.suppress = false;
      this.orbit.enabled = true;
      if (this.pointer) this.pointer.consumed = true;
      this.invalidate();
      return;
    }
    if (!this.gesture.active) return;
    this.suppress = true;
    this.gizmo.reset();
    this.gesture.cancel();
    this.gizmo.pointerUp(null);
    this.gizmo.disconnect();
    this.gizmo.connect(this.renderer.domElement);
    this.suppress = false;
    this.orbit.enabled = true;
    if (this.pointer) this.pointer.consumed = true;
    this.sync();
  };
  private keyboard = (event: KeyboardEvent) => {
    if (
      event.key === "Escape" &&
      (this.gesture.active ||
        this.pathGesture ||
        this.rigGesture ||
        this.structureGesture ||
        this.importedGesture)
    ) {
      event.preventDefault();
      event.stopPropagation();
      this.cancel();
    }
  };
  private visibility = () => {
    if (document.hidden) this.cancel();
  };
  private cancelPointer = () => {
    if (this.pointer) this.consumedClick = true;
    this.cancel();
    this.pointer = null;
  };
  private loseContext = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
    this.cancel();
    this.callbacks.onContextLost();
  };
  private pointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    this.consumedClick = false;
    this.renderer.domElement.focus({ preventScroll: true });
    this.pointer = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
      consumed: false,
    };
  };
  private pointerUp = (event: PointerEvent) => {
    const start = this.pointer;
    this.pointer = null;
    if (start)
      this.consumedClick =
        start.consumed ||
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4;
    if (
      !start ||
      start.id !== event.pointerId ||
      start.consumed ||
      event.button !== 0 ||
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4
    )
      return;
    if (this.onPick) {
      this.onPick(this.graph.pick(this.rayAt(event.clientX, event.clientY)));
      return;
    }
    if (!this.readOnly && this.pathView) {
      this.pathView.state.onSelect(
        this.pathView.pick(this.rayAt(event.clientX, event.clientY)),
      );
      return;
    }
    if (!this.readOnly && this.importedView) {
      this.importedView.state.onSelect(
        this.importedView.pick(this.rayAt(event.clientX, event.clientY)),
      );
      return;
    }
    if (!this.readOnly && this.rigView) {
      const selected = this.rigView.pick(
        this.rayAt(event.clientX, event.clientY),
      );
      if (selected) {
        this.rigView.state.onSelect(selected);
        return;
      }
      if (this.rigView.state.pose) return;
    }
    if (!this.readOnly)
      this.callbacks.onSelect(
        this.graph.pick(this.rayAt(event.clientX, event.clientY))?.instanceId ??
          null,
      );
  };
  private invalidate = () => {
    if (this.disposed || this.contextLost || this.frame !== null) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      if (this.disposed || this.contextLost) return;
      this.orbit.update();
      this.fitDepth();
      this.scene.updateMatrixWorld(true);
      this.importedView?.syncOverlay(
        this.camera,
        this.renderer.domElement.clientHeight,
      );
      if (this.importedView && this.outline.visible)
        this.outline.box.copy(this.importedView.bounds());
      else if (this.selected && this.outline.visible)
        this.outline.box.copy(this.graph.bounds(this.selected));
      this.renderer.render(this.scene, this.camera);
      this.callbacks.onViewChanged?.(this.getNavigationState());
    });
  };
  dispose() {
    if (this.disposed) return;
    this.cancel();
    this.disposed = true;
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.unsubscribe();
    window.removeEventListener("keydown", this.keyboard, true);
    window.removeEventListener("blur", this.cancel);
    document.removeEventListener("visibilitychange", this.visibility);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.pointerDown, true);
    canvas.removeEventListener("pointerup", this.pointerUp);
    canvas.removeEventListener("dblclick", this.doubleClick);
    canvas.removeEventListener("pointercancel", this.cancelPointer);
    canvas.removeEventListener("lostpointercapture", this.cancelPointer);
    canvas.removeEventListener("webglcontextlost", this.loseContext);
    this.orbit.dispose();
    this.gizmo.dispose();
    this.importedView?.dispose();
    this.rigView?.dispose();
    this.graph.dispose();
    this.contextLayer?.dispose();
    this.unsubscribeModels?.();
    this.models?.dispose();
    for (const helper of [this.grid, this.outline, ...this.groundAxes]) {
      helper.geometry.dispose();
      const materials: Material[] = Array.isArray(helper.material)
        ? helper.material
        : [helper.material];
      materials.forEach((material) => material.dispose());
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }
}
