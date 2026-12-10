import { ImportedComponentInspector } from "./ImportedComponentInspector";
import {
  useImportedComponents,
  type ComponentAnimationController,
  type ComponentEditMode,
} from "./importedComponentEditing";
import {
  projectMeshElements,
  meshDraftCandidate,
  appendMeshContent,
  selectedMeshElements,
  meshFromElements,
  assemblyFromElements,
} from "./meshDraft";
import { MeshElementInspector } from "./MeshElementInspector";
import {
  ImportedTimeline,
  type RigAnimationController,
} from "./ImportedTimeline";
import { ImportedModelInspector } from "./ImportedModelInspector";
import { PanelHelp } from "./PanelHelp";
import { ImportedRigInspector, importedHasBones } from "./ImportedRigInspector";
import { RigInspector } from "./RigInspector";
import { PathInspector } from "./PathInspector";
import { assetIcon } from "./assetPresentation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Input, Select, Modal } from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  HierarchyTree,
  PanelHeader,
  VerticalSplit,
  type HierarchyNode,
} from "@k511/ds";
import {
  DocumentStore,
  assetType,
  rigKind,
  sceneAnimationScope,
  type MeshElement,
  type ImportedComponentOverride,
  type Transform,
  parseProject,
  type AssemblyAsset,
  editableProperty,
  createProject,
  assemblyPlacement,
  assetDependents,
  assetDraftChanged,
  assetSchema,
  openAssetDraft,
  prepareAssetPublication,
  AssetPublicationConflictError,
  resolveTarget,
  placeAsset,
  type AssetDefinition,
  type AssetInstance,
  type ResourceRepository,
  type StagedAssetPublication,
  type EditorCommand,
  type ProjectDocument,
  removeInstances,
} from "@k511/core";
import {
  decodeGlb,
  importedNodeId,
  type ImportedViewportState,
  meshElements,
  type RigPose,
  type RigSelection,
  type RigViewportState,
  type PathSelection,
  type PathViewportState,
  type SceneViewport,
  type ViewportContext,
  type ViewState,
  ScenePlayer,
} from "@k511/three";
import { LabHeader } from "./LabHeader";
import { ProjectFile } from "./ProjectFile";
import { InstanceClips } from "./InstanceClips";
import { EventRules } from "./EventRules";
import { AssetLibrary } from "./AssetLibrary";
import { AssemblyWorkbench } from "./AssemblyWorkbench";
import { TransformInspector } from "./TransformInspector";
import { InstanceInspector } from "./InstanceInspector";
import { PublicationConflicts } from "./PublicationConflicts";
import { Viewport } from "./Viewport";
import { sampleScene } from "./sampleScene";

type Level = { assetId: string; label: string; path: string[] };
type Route = {
  origin: "scene" | "library";
  instanceId: string;
  levels: Level[];
};
type Destination = { route: Route | null; selectedId?: string };
type ViewMemory = { current: ViewState | null };
type Draft = {
  base: AssetDefinition;
  definition: AssetDefinition;
  store: DocumentStore;
  meshInitial?: MeshElement[];
};
function makeDraft(
  project: ProjectDocument,
  id: string,
  prepared?: MeshElement[],
): Draft {
  const { base, candidate } = openAssetDraft(project, id);
  const elements =
    base.kind === "mesh"
      ? (base.elements ?? prepared ?? meshElements(base))
      : undefined;
  const projection =
    base.kind === "mesh" ? projectMeshElements(project, base, elements!) : null;
  return {
    base,
    definition: candidate,
    ...(elements ? { meshInitial: elements } : {}),
    store: new DocumentStore({
      ...createProject("asset-workspace", project.name),
      assets: projection?.assets ?? project.assets,
      resources: project.resources,
      instances:
        projection?.instances ??
        (base.kind === "assembly" && !base.importedModel
          ? base.nodes.map((n) => ({ ...n, overrides: n.overrides ?? [] }))
          : [assemblyPlacement(id, "asset-preview", base.name)]),
    }),
  };
}
function ancestry(
  instances: AssetInstance[],
  id: string | null,
): AssetInstance[] {
  const node = instances.find((i) => i.id === id);
  return node ? [...ancestry(instances, node.parentId), node] : [];
}
export function Workspace({
  store,
  resources,
}: {
  store: DocumentStore;
  resources: ResourceRepository;
}) {
  const { t } = useTranslation();
  const [editor, setEditor] = useState<{
    route: Route;
    draft: Draft;
    view: ViewMemory;
  } | null>(null);
  const active = editor?.draft.store ?? store;
  const [, refresh] = useState(0);
  useEffect(() => store.subscribe(() => refresh((v) => v + 1)), [store]);
  useEffect(() => active.subscribe(() => refresh((v) => v + 1)), [active]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [instancePending, setPending] = useState(false);
  const [rigPending, setRigPending] = useState(false);
  const [timelinePending, setTimelinePending] = useState(false);
  const [animationPanel, setAnimationPanel] = useState<HTMLDivElement | null>(
    null,
  );
  const [componentId, setComponentId] = useState<string | null>(null);
  const [componentFocus, setComponentFocus] = useState<number[] | null>(null);
  const [componentMode, setComponentMode] =
    useState<ComponentEditMode>("animation");
  const [componentController, setComponentController] =
    useState<ComponentAnimationController | null>(null);
  const [controlledInstances, setControlledInstances] = useState<string[]>([]);
  const onControlledInstances = useCallback((ids: string[]) => {
    setControlledInstances((before) =>
      JSON.stringify(before) === JSON.stringify(ids) ? before : ids,
    );
  }, []);
  const [opening, setOpening] = useState(false);
  const navigationToken = useRef(0);
  const pending = instancePending || rigPending || timelinePending || opening;
  const [rigPose, setRigPose] = useState<RigPose | null>(null);
  const [rigSelection, setRigSelection] = useState<RigSelection | null>(null);
  const [pathSelection, setPathSelection] = useState<PathSelection | null>(
    null,
  );
  // Test mode runs the event rules against the scene without editing it.
  const [testing, setTesting] = useState(false);
  const [testEvent, setTestEvent] = useState("");
  const [rigController, setRigController] =
    useState<RigAnimationController | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [destination, setDestination] = useState<Destination | null>(null);
  const [conflicts, setConflicts] = useState<{
    stage: StagedAssetPublication;
    next?: Destination;
  } | null>(null);
  const [viewport, setViewport] = useState<SceneViewport | null>(null);
  const sceneView = useRef<ViewState | null>(null);
  const [mode, setMode] = useState<"translate" | "rotate" | "scale">(
    "translate",
  );
  const project = store.document,
    document = active.document;
  const selected =
    document.instances.find((i) => i.id === selectedIds.at(-1)) ?? null;
  const candidate = editor
    ? editor.draft.definition.kind === "mesh"
      ? meshDraftCandidate(
          editor.draft.definition,
          document,
          editor.draft.meshInitial!,
        )
      : editor.draft.definition.kind === "path" ||
          editor.draft.definition.importedModel
        ? editor.draft.definition
        : { ...editor.draft.definition, nodes: document.instances }
    : null;
  const importedAsset =
    candidate ?? project.assets.find((a) => a.id === selected?.assetId);
  const importedInfo =
    importedAsset?.kind === "assembly"
      ? importedAsset.importedModel?.info
      : undefined;
  const importedEditing = Boolean(
    editor && candidate?.kind === "assembly" && candidate.importedModel,
  );
  const components = useImportedComponents(
    resources,
    importedEditing && candidate?.kind === "assembly" ? candidate : null,
  );
  const selectedComponent =
    components.nodes.find((n) => n.id === componentId) ?? null;
  const focusedComponent = componentFocus
    ? components.nodes.find((n) => n.id === importedNodeId(componentFocus))
    : null;
  const importedInstance = importedEditing ? "asset-preview" : selected?.id;
  const animationAsset = editor
    ? candidate
    : sceneAnimationScope(project, t("structure"));
  const animationInstance = importedEditing ? "asset-preview" : undefined;
  const dirty = Boolean(
    editor &&
      candidate &&
      (assetDraftChanged(editor.draft.base, candidate) ||
        active.isPreviewing ||
        pending),
  );
  const currentLevel = editor?.route.levels.at(-1);
  const sourceExists =
    !currentLevel || project.assets.some((a) => a.id === currentLevel.assetId);
  const partial =
    document.instances.some((i) =>
      i.overrides.some((o) => !editableProperty(document.assets, i.assetId, o)),
    ) ||
    document.assets.some((a) =>
      a.kind === "assembly"
        ? a.nodes.some((n) =>
            n.overrides?.some(
              (o) => !editableProperty(document.assets, n.assetId, o),
            ),
          )
        : a.kind === "mesh" && Boolean(a.material.textureResourceId),
    );
  const primitiveEditing = Boolean(editor && candidate?.kind === "mesh");
  useEffect(() => {
    if (
      primitiveEditing &&
      selectedIds.length &&
      !document.instances.some((i) => selectedIds.includes(i.id))
    )
      setSelectedIds(document.instances[0] ? [document.instances[0].id] : []);
  }, [primitiveEditing, document.instances, selectedIds]);
  const setSelected = useCallback(
    (id: string | null, additive = false) => {
      if (instancePending || rigPending || opening) {
        setError(t("pendingChildFields"));
        return;
      }
      setRigSelection(null);
      setSelectedIds((before) =>
        id === null
          ? []
          : additive
            ? before.includes(id)
              ? before.filter((v) => v !== id)
              : [...before, id]
            : [id],
      );
    },
    [instancePending, rigPending, opening, t],
  );
  useEffect(() => {
    if (!pending) setError("");
  }, [pending]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function go(next: Destination) {
    const token = ++navigationToken.current;
    try {
      if (!next.route) {
        setEditor(null);
        setSelectedIds(
          next.selectedId
            ? [next.selectedId]
            : editor?.route.origin === "scene"
              ? [editor.route.instanceId]
              : [],
        );
      } else {
        const route = next.route;
        const source = store.authoredDocument;
        const rootInstance =
          route.origin === "scene"
            ? source.instances.find((i) => i.id === route.instanceId)
            : assemblyPlacement(
                route.levels[0].assetId,
                "context-root",
                "Context",
              );
        if (
          !rootInstance ||
          resolveTarget(source.assets, rootInstance.assetId, {
            kind: "root",
            occurrenceIds: route.levels.at(-1)!.path,
          }).asset.id !== route.levels.at(-1)!.assetId
        )
          throw new Error(t("contextMissing"));
        const id = next.route.levels.at(-1)!.assetId;
        const asset = source.assets.find((a) => a.id === id)!;
        let elements: MeshElement[] | undefined;
        if (
          asset.kind === "mesh" &&
          !asset.elements &&
          asset.source.type === "resource" &&
          !asset.source.part
        ) {
          setOpening(true);
          const resource = await resources.get(asset.source.resourceId);
          if (!resource) throw new Error(t("animation.missingResource"));
          const model = await decodeGlb(resource.bytes);
          try {
            elements = meshElements(asset, model.scene);
          } finally {
            model.dispose();
          }
          if (token !== navigationToken.current) return;
        }
        const draft = makeDraft(store.authoredDocument, id, elements);
        const isolated =
          route.origin === "library" && route.levels.length === 1;
        // Each destination owns its memory; outgoing cleanup must not overwrite it.
        setEditor({
          route,
          draft,
          view: { current: isolated ? null : (viewport?.getView() ?? null) },
        });
        setSelectedIds(
          next.selectedId &&
            draft.store.document.instances.some((i) => i.id === next.selectedId)
            ? [next.selectedId]
            : !("importedModel" in draft.base && draft.base.importedModel) &&
                draft.store.document.instances[0]
              ? [draft.store.document.instances[0].id]
              : [],
        );
      }
      setComponentId(null);
      setComponentFocus(null);
      setComponentMode("animation");
      setPending(false);
      setRigPending(false);
      setRigPose(null);
      setRigSelection(null);
      setDestination(null);
      setConflicts(null);
      setError("");
      setNotice("");
    } catch (error) {
      setDestination(null);
      setError(String(error));
    } finally {
      if (token === navigationToken.current) setOpening(false);
    }
  }
  function request(next: Destination) {
    if (active.isPreviewing) {
      setError(t("pendingChildFields"));
      return;
    }
    if (dirty) setDestination(next);
    else if (pending) setError(t("pendingChildFields"));
    else go(next);
  }
  function openLibrary(assetId: string) {
    const asset = store.document.assets.find((a) => a.id === assetId);
    if (asset)
      request({
        route: {
          origin: "library",
          instanceId: "context-root",
          levels: [{ assetId, label: asset.name, path: [] }],
        },
      });
  }
  function selectComponent(id: string | null) {
    if (instancePending || rigPending || opening) return;
    setComponentId(id);
    setError("");
  }
  function enterComponent(id: string) {
    const node = components.nodes.find((n) => n.id === id);
    if (!node) return;
    selectComponent(id);
    if (node.kind !== "bone") setComponentFocus(node.nodePath);
  }
  function leaveComponent() {
    if (!componentFocus) return;
    const parent = componentFocus.slice(0, -1);
    setComponentFocus(parent.length ? parent : null);
    setComponentId(parent.length ? importedNodeId(parent) : null);
  }
  function updateComponent(patch: Omit<ImportedComponentOverride, "nodePath">) {
    if (
      !selectedComponent ||
      candidate?.kind !== "assembly" ||
      !candidate.importedModel
    )
      return;
    const overrides = candidate.importedModel.overrides ?? [];
    const existing = overrides.find(
      (o) => importedNodeId(o.nodePath) === selectedComponent.id,
    );
    const next = {
      ...existing,
      nodePath: selectedComponent.nodePath,
      ...patch,
    };
    definition({
      ...candidate,
      importedModel: {
        ...candidate.importedModel,
        overrides: existing
          ? overrides.map((o) => (o === existing ? next : o))
          : [...overrides, next],
      },
    });
  }
  function transformComponent(transform: Transform, channel: keyof Transform) {
    if (componentMode === "base") updateComponent({ transform });
    else if (selectedComponent)
      componentController?.edit(selectedComponent, channel, transform);
  }
  function componentNodes(parent: string | null): HierarchyNode[] {
    return components.nodes
      .filter((n) => n.parentId === parent)
      .map((n) => ({
        id: n.id,
        label: n.name,
        labelClassName: "instance-name",
        description: t("components.kind." + n.kind),
        icon:
          n.kind === "bone" ? "bone-skin" : n.kind === "mesh" ? "box" : "boxes",
        children: componentNodes(n.id),
      }));
  }
  function activate(id: string) {
    const instance = active.document.instances.find((i) => i.id === id);
    if (!instance || primitiveEditing || importedEditing) return;
    if (editor)
      request({
        route: {
          ...editor.route,
          levels: [
            ...editor.route.levels,
            {
              assetId: instance.assetId,
              label: instance.name,
              path: [...currentLevel!.path, instance.id],
            },
          ],
        },
      });
    else
      request({
        route: {
          origin: "scene",
          instanceId: id,
          levels: [
            { assetId: instance.assetId, label: instance.name, path: [] },
          ],
        },
      });
  }
  function exitContext() {
    if (
      !editor ||
      (editor.route.origin === "library" && editor.route.levels.length === 1)
    )
      return;
    const levels = editor.route.levels;
    request(
      levels.length > 1
        ? {
            route: { ...editor.route, levels: levels.slice(0, -1) },
            selectedId: levels.at(-1)!.path.at(-1),
          }
        : { route: null },
    );
  }
  function publish(command: EditorCommand, next?: Destination) {
    store.execute(command);
    if (next) go(next);
    else if (editor) {
      const draft = makeDraft(
        store.authoredDocument,
        editor.draft.base.id,
        editor.draft.meshInitial,
      );
      setEditor({ ...editor, draft });
      setPending(false);
      setConflicts(null);
      setError("");
      setNotice(
        t("assetSaved", {
          revision: command.publication!.toRevision,
          assets: command.publication!.dependentAssetIds.length,
          instances: command.publication!.instanceIds.length,
        }),
      );
    }
  }
  function save(next?: Destination) {
    if (!editor || !candidate) return;
    try {
      if (pending || active.isPreviewing)
        throw new Error(t("pendingChildFields"));
      const command = prepareAssetPublication(store.authoredDocument, {
        base: editor.draft.base,
        candidate,
      });
      publish(command, next);
    } catch (error) {
      setDestination(null);
      if (error instanceof AssetPublicationConflictError) {
        setConflicts({ stage: error.stage, next });
        setError("");
      } else setError(t("assetSaveFailed") + " " + String(error));
    }
  }
  function saveAnimationAsset(next: AssetDefinition) {
    if (!animationAsset || next.id !== animationAsset.id)
      throw new Error("Missing animation asset");
    if (!editor) {
      if (next.kind !== "assembly") throw new Error("Invalid Scene scope");
      store.execute({
        label: "Edit Scene animations",
        apply(doc) {
          doc.clips = next.clips;
          return doc;
        },
      });
    } else if (candidate?.id === next.id) {
      parseProject({
        ...active.authoredDocument,
        assets: active.authoredDocument.assets.map((a) =>
          a.id === next.id ? next : a,
        ),
      });
      definition(next);
    } else
      store.execute(
        prepareAssetPublication(store.authoredDocument, {
          base: animationAsset,
          candidate: next,
        }),
      );
    setTimelinePending(false);
    setNotice(t("animation.saved"));
  }
  function definition(next: AssetDefinition) {
    if (!editor) return;
    setEditor({ ...editor, draft: { ...editor.draft, definition: next } });
    const parsed = assetSchema.safeParse(next);
    if (parsed.success) {
      try {
        active.execute({
          label: "Edit asset definition",
          apply(doc) {
            doc.assets = doc.assets.map((a) =>
              a.id === next.id ? parsed.data : a,
            );
            return doc;
          },
        });
      } catch (error) {
        setError(String(error));
      }
    }
  }
  function history(direction: "undo" | "redo") {
    if (pending) return;
    setRigPose(null);
    setRigSelection(null);
    active[direction]();
    if (editor) {
      const definition = active.document.assets.find(
        (a) => a.id === editor.draft.base.id,
      )!;
      setEditor({ ...editor, draft: { ...editor.draft, definition } });
    }
  }
  async function place(
    assetId: string,
    position: [number, number, number] = [0, 0, 0],
  ) {
    try {
      if (rigPose) throw new Error(t("rig.structureRequired"));
      if (pending || active.isPreviewing)
        throw new Error(t("pendingChildFields"));
      if (primitiveEditing && candidate?.kind === "mesh") {
        const source = project.assets.find((a) => a.id === assetId);
        if (!source || source.kind !== "mesh")
          throw new Error(t("components.meshOnly"));
        const token = navigationToken.current;
        let elements: MeshElement[];
        if (
          !source.elements &&
          source.source.type === "resource" &&
          !source.source.part
        ) {
          setOpening(true);
          const resource = await resources.get(source.source.resourceId);
          if (!resource) throw new Error(t("animation.missingResource"));
          const model = await decodeGlb(resource.bytes);
          try {
            elements = meshElements(source, model.scene);
          } finally {
            model.dispose();
          }
          if (token !== navigationToken.current) return;
        } else elements = meshElements(source);
        let added: string | undefined;
        active.execute({
          label: "Add mesh content",
          apply(doc) {
            const result = appendMeshContent(
              doc,
              candidate,
              elements,
              position,
              project.resources,
            );
            added = result.selectedId;
            return result.document;
          },
        });
        setSelectedIds(added ? [added] : []);
        setError("");
        return;
      }
      if (importedEditing) throw new Error(t("dropRequiresAssembly"));
      if (
        editor &&
        [
          editor.draft.base.id,
          ...assetDependents(project, editor.draft.base.id).dependentAssetIds,
        ].includes(assetId)
      )
        throw new Error(t("assetCycle"));
      const id = "instance-" + crypto.randomUUID();
      const command = placeAsset(assetId, id);
      active.execute({
        label: editor ? "Add child" : "Place asset",
        apply(doc) {
          if (editor) {
            const edited = doc.assets.find(
              (a) => a.id === editor.draft.base.id,
            );
            doc.assets = project.assets.map((a) =>
              a.id === edited?.id ? edited : a,
            );
            doc.resources = project.resources;
          }
          const result = command.apply(doc);
          result.instances.find((i) => i.id === id)!.transform.position =
            position;
          return result;
        },
      });
      setSelectedIds([id]);
      setError("");
    } catch (error) {
      setError(String(error));
    } finally {
      setOpening(false);
    }
  }
  let context: ViewportContext | undefined;
  let contextMissing = false;
  if (
    editor &&
    !(editor.route.origin === "library" && editor.route.levels.length === 1)
  ) {
    const contextDocument =
      editor.route.origin === "scene"
        ? project
        : {
            ...project,
            instances: [
              assemblyPlacement(
                editor.route.levels[0].assetId,
                "context-root",
                editor.route.levels[0].label,
              ),
            ],
          };
    const instance = contextDocument.instances.find(
      (i) => i.id === editor.route.instanceId,
    );
    try {
      if (!instance) throw new Error();
      resolveTarget(contextDocument.assets, instance.assetId, {
        kind: "root",
        occurrenceIds: currentLevel!.path,
      });
      context = {
        document: contextDocument,
        target: {
          instanceId: instance.id,
          address: { kind: "root", occurrenceIds: currentLevel!.path },
        },
      };
    } catch {
      contextMissing = true;
    }
  }
  function nodes(parentId: string | null): HierarchyNode[] {
    return document.instances
      .filter((i) => i.parentId === parentId)
      .map((i) => {
        const asset = document.assets.find((asset) => asset.id === i.assetId);
        return {
          id: i.id,
          label: i.name + (i.visible ? "" : " · " + t("hidden")),
          labelClassName: "instance-name",
          description: asset?.name,
          descriptionLabel: asset
            ? t("instanceSourceAsset", { name: asset.name })
            : undefined,
          descriptionClassName: "asset-name",
          icon: assetIcon(asset),
          children: nodes(i.id),
        };
      });
  }
  const removalIds = selectedIds.filter((id) =>
    document.instances.some((i) => i.id === id),
  );
  // A MeshObject keeps at least one part.
  const canRemove =
    removalIds.length > 0 &&
    !active.isPreviewing &&
    !importedEditing &&
    !pending &&
    !(primitiveEditing && removalIds.length >= document.instances.length);
  function removeSelection() {
    if (!canRemove) return;
    active.execute(removeInstances(removalIds));
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const element = event.target as HTMLElement;
      if (
        !element.closest(".lab") ||
        element.closest(
          'input,textarea,[contenteditable="true"],[role="dialog"],.animation-view',
        )
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        history(event.shiftKey ? "redo" : "undo");
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || active.isPreviewing)
        return;
      const tool = { w: "translate", e: "rotate", r: "scale" }[
        event.key.toLowerCase()
      ];
      if (tool) setMode(tool as typeof mode);
      else if (event.key === "Delete") removeSelection();
      else if (event.key.toLowerCase() === "f")
        viewport?.frameSelection(selected?.id);
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const isolatedRoot =
    editor?.route.origin === "library" && editor.route.levels.length === 1;
  const instanceContextName = focusedComponent
    ? focusedComponent.name
    : !editor
      ? t("structure")
      : isolatedRoot
        ? candidate?.name.trim() || editor.draft.base.name
        : currentLevel!.label;
  const instancePanelTitle = t("instancesIn", { name: instanceContextName });
  const sourcePath =
    editor?.route.origin === "scene"
      ? ancestry(project.instances, editor.route.instanceId).slice(0, -1)
      : [];
  const selectedPath = ancestry(document.instances, selected?.id ?? null);
  const impact = editor ? assetDependents(project, editor.draft.base.id) : null;
  function changeRigAsset(next: AssemblyAsset) {
    if (!editor) return;
    const checked = parseProject({
      ...active.document,
      assets: active.document.assets.map((a) => (a.id === next.id ? next : a)),
      instances: next.nodes.map((n) => ({
        ...n,
        overrides: n.overrides ?? [],
      })),
    });
    active.execute({ label: "Edit rig structure", apply: () => checked });
    setEditor({ ...editor, draft: { ...editor.draft, definition: next } });
  }
  const testActive = testing && !editor && Boolean(viewport);
  // Paths are guides for authoring: a test shows the scene as played.
  useEffect(() => {
    viewport?.setPathsVisible(!testActive);
  }, [viewport, testActive]);
  const testDocument = useRef(project);
  testDocument.current = project;
  useEffect(() => {
    if (!testActive || !viewport) return;
    const player = new ScenePlayer(
      testDocument.current.assets,
      testDocument.current.instances,
    );
    const started = performance.now();
    const now = () => (performance.now() - started) / 1000;
    viewport.onPick = (target) => {
      if (!target) return;
      const handled = player.click(
        {
          instanceId: target.instanceId,
          path: target.address.occurrenceIds,
        },
        now(),
      );
      setTestEvent(handled ? (player.log.at(-1) ?? "") : t("events.noRule"));
    };
    let frame = 0,
      logged = player.log.length;
    const tick = () => {
      const time = now();
      player.advance(time);
      if (player.log.length !== logged) {
        logged = player.log.length;
        setTestEvent(player.log.at(-1) ?? "");
      }
      viewport.setNestedPlayback(player.poses(time));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      viewport.onPick = null;
      viewport.setNestedPlayback(null);
      player.dispose();
    };
  }, [testActive, viewport]);
  const selectedRigTarget =
    candidate?.kind === "assembly" &&
    candidate.rig &&
    rigSelection &&
    (rigSelection.kind === "bone"
      ? candidate.rig.bones
      : candidate.rig.controls
    ).some((n) => n.id === rigSelection.id)
      ? rigSelection
      : null;
  const blockedPiece =
    candidate?.kind === "assembly" &&
    candidate.rig?.bindings.some((binding) => {
      if (binding.target.kind !== "node") return false;
      const boundId = binding.target.id;
      let node = candidate.nodes.find((n) => n.id === boundId);
      while (node) {
        if (node.id === selected?.id) return true;
        node = candidate.nodes.find((n) => n.id === node!.parentId);
      }
      return false;
    });
  const effectiveMode = rigPose
    ? selectedRigTarget?.kind === "bone"
      ? "rotate"
      : "translate"
    : mode;
  const rigEditing: RigViewportState | undefined =
    candidate?.kind === "assembly" && candidate.rig
      ? {
          asset: candidate,
          pose: rigPose,
          selected: selectedRigTarget,
          onSelect: (selection) => {
            if (!pending) setRigSelection(selection);
          },
          onPose: setRigPose,
          onStructure: (next) => {
            if (!pending) changeRigAsset(next);
          },
          onPoseCommit: (pose) => {
            if (selectedRigTarget)
              rigController?.poseEdited(selectedRigTarget, pose);
          },
        }
      : undefined;

  const pathEditing: PathViewportState | undefined =
    candidate?.kind === "path"
      ? {
          asset: candidate,
          selected:
            pathSelection &&
            candidate.points.some((p) => p.id === pathSelection.pointId)
              ? pathSelection
              : null,
          onSelect: (selection) => {
            if (!pending) setPathSelection(selection);
          },
          onCommit: (next) => {
            if (!pending) definition(next);
          },
        }
      : undefined;
  const importedViewport: ImportedViewportState | undefined = importedEditing
    ? {
        instanceId: "asset-preview",
        selectedPath: selectedComponent?.nodePath ?? null,
        focusPath: componentFocus,
        canTransform: componentMode === "base" || Boolean(componentController),
        onSelect: (path) => selectComponent(path ? importedNodeId(path) : null),
        onActivate: (path) => enterComponent(importedNodeId(path)),
        onExit: leaveComponent,
        onStart: () => componentController?.pause(),
        onCommit: transformComponent,
      }
    : undefined;

  return (
    <div
      className="unified-workspace"
      role={editor ? "region" : undefined}
      aria-label={editor ? t("assetDraftTitle") : undefined}
    >
      <LabHeader
        onLoadExample={
          !editor && !project.assets.length && !project.instances.length
            ? () => {
                store.execute({
                  label: "Load example scene",
                  apply: sampleScene,
                });
                setSelectedIds(["tower-a"]);
              }
            : undefined
        }
      >
        {!editor && (
          <Button
            size="sm"
            variant={testing ? "primary" : "ghost"}
            icon={testing ? "square" : "play"}
            aria-pressed={testing}
            disabled={pending || !project.instances.length}
            title={t("events.testHint")}
            onClick={() => {
              setTestEvent("");
              setTesting((value) => !value);
            }}
          >
            {t(testing ? "events.stopTest" : "events.test")}
          </Button>
        )}
        <ProjectFile
          store={store}
          resources={resources}
          disabled={Boolean(editor) || pending}
          onOpened={() => setSelectedIds([])}
        />
        <Button
          size="sm"
          variant="ghost"
          icon="undo-2"
          data-tour="undo"
          disabled={!active.canUndo || pending}
          onClick={() => history("undo")}
        >
          {t(editor ? "undoChildEdit" : "undo")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon="redo-2"
          disabled={!active.canRedo || pending}
          onClick={() => history("redo")}
        >
          {t(editor ? "redoChildEdit" : "redo")}
        </Button>
      </LabHeader>
      {testActive && (
        <p role="status" className="test-banner">
          {t("events.testing")}
          {testEvent ? " " + t("events.last", { event: testEvent }) : ""}
        </p>
      )}
      <div className="lab-workspace">
        <VerticalSplit
          className="lab-left"
          label={t("resizeLibraryHierarchy")}
          first={
            <section className="lab-panel library-panel">
              <PanelHeader
                title={t("library")}
                help={<PanelHelp topic="library" />}
              />
              <div className="panel-body library-body">
                <AssetLibrary
                  store={store}
                  resources={resources}
                  onSelect={(id) => {
                    if (!editor) setSelected(id);
                  }}
                  onEditAsset={openLibrary}
                  onPlaceAsset={editor ? (id) => place(id) : undefined}
                  draft={candidate}
                  disabled={active.isPreviewing}
                />
              </div>
            </section>
          }
          second={
            <section className="lab-panel hierarchy-panel">
              <PanelHeader
                help={<PanelHelp topic="instances" />}
                title={
                  <>
                    {t("instancesIn", { name: "" })}
                    <span
                      className={
                        isolatedRoot && !focusedComponent
                          ? "asset-name"
                          : "instance-name"
                      }
                    >
                      {instanceContextName}
                    </span>
                  </>
                }
              />
              <div
                className="panel-body hierarchy-body"
                data-tour="instances-tree"
              >
                {!editor && (
                  <AssemblyWorkbench
                    compact
                    store={store}
                    resources={resources}
                    selectedIds={selectedIds.filter((id) =>
                      document.instances.some((i) => i.id === id),
                    )}
                    onSelect={setSelected}
                  />
                )}
                {importedEditing && components.loading && (
                  <p role="status">{t("components.loading")}</p>
                )}
                {importedEditing && components.error && (
                  <p role="alert">{components.error}</p>
                )}
                <HierarchyTree
                  nodes={
                    primitiveEditing
                      ? // A MeshObject's parts: selectable, several with Ctrl/Cmd.
                        document.instances.map((i) => ({
                          id: i.id,
                          label:
                            i.name + (i.visible ? "" : " · " + t("hidden")),
                          labelClassName: "instance-name",
                          icon: "box",
                        }))
                      : importedEditing
                        ? componentNodes(focusedComponent?.id ?? null)
                        : nodes(null)
                  }
                  selectedId={
                    importedEditing ? componentId : (selected?.id ?? null)
                  }
                  selectedIds={
                    editor && !primitiveEditing ? undefined : selectedIds
                  }
                  onSelect={importedEditing ? selectComponent : setSelected}
                  onActivate={importedEditing ? enterComponent : activate}
                  ariaLabel={instancePanelTitle}
                  emptyLabel={t(
                    primitiveEditing || importedEditing
                      ? "assetNoInstances"
                      : "empty",
                  )}
                />
              </div>
            </section>
          }
        />
        <VerticalSplit
          className="lab-center"
          label={t("animation.resize")}
          initialRatio={0.63}
          minFirst={220}
          minSecond={270}
          first={
            <section
              className="lab-viewport"
              aria-label={t("viewport")}
              data-tour="viewport"
            >
              <PanelHeader
                title={t("viewport")}
                help={<PanelHelp topic="viewport" />}
              />
              <div className="viewport-navigation">
                <nav
                  className="editor-breadcrumbs"
                  aria-label={t("editingPath")}
                >
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      editor ? request({ route: null }) : setSelected(null)
                    }
                  >
                    {t(
                      editor?.route.origin === "library"
                        ? "libraryRoot"
                        : "structure",
                    )}
                  </Button>
                  {sourcePath.map((item) => (
                    <span key={item.id}>
                      {" "}
                      / <span className="instance-name">{item.name}</span>
                    </span>
                  ))}
                  {editor?.route.levels.map((level, index) => (
                    <span key={level.path.join("/") + level.assetId}>
                      {" "}
                      /{" "}
                      <Button
                        size="xs"
                        variant="ghost"
                        aria-current={
                          index === editor.route.levels.length - 1
                            ? "page"
                            : undefined
                        }
                        onClick={() =>
                          importedEditing &&
                          componentFocus &&
                          index === editor.route.levels.length - 1
                            ? setComponentFocus(null)
                            : index < editor.route.levels.length - 1 &&
                              request({
                                route: {
                                  ...editor.route,
                                  levels: editor.route.levels.slice(
                                    0,
                                    index + 1,
                                  ),
                                },
                              })
                        }
                      >
                        <span
                          className={
                            editor.route.origin === "library" && index === 0
                              ? "asset-name"
                              : "instance-name"
                          }
                        >
                          {level.label}
                        </span>
                      </Button>
                    </span>
                  ))}
                  {importedEditing && componentFocus && (
                    <span>
                      {" "}
                      /{" "}
                      <Button
                        size="xs"
                        variant="ghost"
                        title={t("components.up")}
                        onClick={leaveComponent}
                      >
                        {focusedComponent?.name}
                      </Button>
                    </span>
                  )}
                  {importedEditing &&
                    selectedComponent &&
                    selectedComponent.id !== focusedComponent?.id && (
                      <span className="instance-name">
                        {" "}
                        / {selectedComponent.name}
                      </span>
                    )}
                  {!primitiveEditing &&
                    selectedPath.map((item) => (
                      <span key={item.id}>
                        {" "}
                        /{" "}
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setSelected(item.id)}
                        >
                          <span className="instance-name">{item.name}</span>
                        </Button>
                      </span>
                    ))}
                </nav>
                <div
                  className="viewport-toolbar"
                  role="toolbar"
                  aria-label={t("transformTools")}
                >
                  {(["translate", "rotate", "scale"] as const).map((tool) => (
                    <Button
                      key={tool}
                      data-tour={"tool-" + tool}
                      size="xs"
                      variant={effectiveMode === tool ? "primary" : "ghost"}
                      aria-pressed={effectiveMode === tool}
                      disabled={
                        active.isPreviewing ||
                        (importedEditing && !importedViewport?.canTransform) ||
                        Boolean(rigPose || selectedRigTarget || blockedPiece)
                      }
                      onClick={() => setMode(tool)}
                    >
                      {t(tool)}
                    </Button>
                  ))}
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={
                      (!selected && !selectedRigTarget && !selectedComponent) ||
                      !viewport
                    }
                    data-tour="frame-selection"
                    onClick={() => viewport?.frameSelection(selected?.id)}
                  >
                    {t("frameSelection")}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={
                      (!document.instances.length &&
                        !rigEditing?.asset.rig?.bones.length) ||
                      !viewport
                    }
                    data-tour="frame-all"
                    onClick={() => viewport?.frameAll()}
                  >
                    {t("frameAll")}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    icon="trash-2"
                    data-tour="delete-selection"
                    title={t("deleteSelectionHint")}
                    disabled={!canRemove}
                    onClick={removeSelection}
                  >
                    {t("deleteSelection")}
                  </Button>
                </div>
              </div>
              {editor && (
                <p className="context-notice" aria-label={t("draftContext")}>
                  {t(
                    editor.route.origin === "scene" ||
                      editor.route.levels.length > 1
                      ? "contextEditing"
                      : "isolatedEditing",
                  )}{" "}
                  ·{" "}
                  <span className="asset-name">
                    {candidate?.name.trim() || editor.draft.base.name}
                  </span>
                </p>
              )}
              <Viewport
                store={active}
                resources={resources}
                context={context}
                viewMemory={editor?.view ?? sceneView}
                selectedId={
                  importedEditing ||
                  rigPose ||
                  selectedRigTarget ||
                  blockedPiece
                    ? null
                    : (selected?.id ?? null)
                }
                rigEditing={rigEditing}
                pathEditing={pathEditing}
                importedEditing={importedViewport}
                mode={mode}
                onSelect={setSelected}
                onActivate={activate}
                onExitContext={exitContext}
                onDropAsset={place}
                transformDisabled={Boolean(
                  timelinePending ||
                    (selected && controlledInstances.includes(selected.id)),
                )}
                onReady={setViewport}
              />
              <p className="viewport-help">{t("viewportControls")}</p>
              {partial && (
                <p className="viewport-support-note" role="status">
                  {t("partialRendering")}
                </p>
              )}
              {contextMissing && <p role="alert">{t("contextMissing")}</p>}
              {opening && <p role="status">{t("animation.loadingElements")}</p>}
              {notice && (
                <p className="workspace-notice" role="status">
                  {notice}
                </p>
              )}
              {error && (
                <p className="workspace-notice" role="alert">
                  {error}
                </p>
              )}
              {!sourceExists && <p role="alert">{t("draftSourceMissing")}</p>}
            </section>
          }
          second={
            <ImportedTimeline
              key={
                active.document.id +
                ":" +
                animationAsset?.id +
                ":" +
                animationInstance
              }
              componentSelection={selectedComponent}
              components={components.nodes}
              componentMode={componentMode}
              onComponentMode={setComponentMode}
              onComponentController={setComponentController}
              inspectorHost={animationPanel}
              selection={
                !primitiveEditing &&
                !importedEditing &&
                !blockedPiece &&
                !rigPose &&
                !selectedRigTarget
                  ? selected
                  : null
              }
              instances={document.instances}
              assets={document.assets}
              rigSelection={selectedRigTarget}
              rigPose={rigPose}
              onRigPose={setRigPose}
              onRigController={setRigController}
              allowDefault={Boolean(editor)}
              defaultClipName={
                editor ? undefined : t("animation.sceneTimeline")
              }
              onControlledInstances={onControlledInstances}
              asset={animationAsset}
              instanceId={animationInstance}
              resources={resources}
              viewport={viewport}
              onChange={saveAnimationAsset}
              onDirty={setTimelinePending}
            />
          }
        />
        <aside className="lab-panel inspector-panel">
          <PanelHeader
            title={t("inspector")}
            help={<PanelHelp topic="inspector" />}
          />
          <div className="panel-body inspector-body">
            {editor && (
              <div className="asset-publication-controls">
                <p role="status" className="muted">
                  {t(dirty ? "draftDirty" : "draftClean", {
                    revision: editor.draft.base.revision,
                  })}
                </p>
                <div className="asset-publication-actions">
                  <Button
                    size="xs"
                    variant="ghost"
                    data-tour="back-to-scene"
                    onClick={() => request({ route: null })}
                  >
                    {t("closeDraft")}
                  </Button>
                  <Button
                    size="xs"
                    variant="secondary"
                    disabled={!dirty || !sourceExists || active.isPreviewing}
                    onClick={() => go({ route: editor.route })}
                  >
                    {t("discardDraft")}
                  </Button>
                  <Button
                    size="xs"
                    disabled={
                      !dirty ||
                      pending ||
                      active.isPreviewing ||
                      store.isPreviewing ||
                      !sourceExists
                    }
                    data-tour="save-asset"
                    onClick={() => save()}
                  >
                    {t("saveAsset")}
                  </Button>
                </div>
              </div>
            )}
            {editor && candidate ? (
              <section aria-label={t("assetDefinition")}>
                <h3>{t("assetDefinition")}</h3>
                <div
                  className="asset-type-summary"
                  data-tour="asset-type"
                  role="group"
                  aria-label={t("assetType")}
                >
                  <span className="muted">{t("assetType")}</span>
                  <strong>
                    {assetType(candidate)}
                    {rigKind(candidate) &&
                      " · " + t("rigKind." + rigKind(candidate))}
                  </strong>
                  <span className="muted">
                    {t(
                      candidate.kind === "mesh"
                        ? "assetTypeMesh"
                        : candidate.kind === "path"
                          ? "assetTypePath"
                          : candidate.importedModel?.info.boneCount
                            ? "imported.type"
                            : candidate.rig?.skins?.length
                              ? "assetTypeSkinnedRig"
                              : candidate.rig
                                ? "assetTypeRigged"
                                : "assetTypeAssembly",
                    )}
                  </span>
                </div>
                <p className="muted">
                  {t("draftImpact", {
                    assets: impact!.dependentAssetIds.length,
                    instances: impact!.instanceIds.length,
                  })}
                </p>
                <Input
                  className="asset-name-field"
                  data-tour="asset-name"
                  label={t("assetName")}
                  value={candidate.name}
                  maxLength={160}
                  onChange={(event) =>
                    definition({
                      ...editor.draft.definition,
                      name: event.currentTarget.value,
                    })
                  }
                />
                {candidate.kind === "path" && (
                  <PathInspector
                    asset={candidate}
                    selection={pathEditing?.selected ?? null}
                    onSelect={(selection) => {
                      if (
                        !pending ||
                        selection?.pointId === pathSelection?.pointId
                      )
                        setPathSelection(selection);
                    }}
                    onChange={definition}
                    onPendingChange={setRigPending}
                  />
                )}
                {primitiveEditing && (
                  <div className="extract-actions">
                    {(["mesh", "assembly"] as const).map((kind) => {
                      const chosen = selectedIds.filter((id) =>
                        document.instances.some((i) => i.id === id),
                      );
                      return (
                        <Button
                          key={kind}
                          data-tour={"extract-" + kind}
                          size="xs"
                          variant="ghost"
                          disabled={!chosen.length || pending}
                          title={t("extract.hint")}
                          onClick={() => {
                            try {
                              const elements = selectedMeshElements(
                                document,
                                chosen,
                              );
                              const wanted =
                                elements.length === 1
                                  ? elements[0]!.name
                                  : candidate.name + " " + t("extract.part");
                              // Library names stay unique: "arm", "arm 2"…
                              const taken = new Set(
                                store.document.assets.map((a) =>
                                  a.name.toLowerCase(),
                                ),
                              );
                              let base = wanted;
                              for (
                                let n = 2;
                                taken.has(base.toLowerCase());
                                n++
                              )
                                base = wanted.slice(0, 150) + " " + n;
                              const newId = () =>
                                (kind === "mesh" ? "mesh-" : "part-") +
                                crypto.randomUUID();
                              const id = "asset-" + crypto.randomUUID();
                              const added =
                                kind === "mesh"
                                  ? [
                                      meshFromElements(
                                        id,
                                        base,
                                        elements,
                                        newId,
                                      ),
                                    ]
                                  : (() => {
                                      const made = assemblyFromElements(
                                        id,
                                        base,
                                        elements,
                                        newId,
                                      );
                                      return [...made.meshes, made.assembly];
                                    })();
                              store.execute({
                                label: "Extract mesh elements",
                                apply(doc) {
                                  doc.assets = [...doc.assets, ...added];
                                  return doc;
                                },
                              });
                              setNotice(
                                t("extract.done", {
                                  name: base,
                                  type: t(
                                    kind === "mesh"
                                      ? "extract.meshType"
                                      : "extract.assemblyType",
                                  ),
                                }),
                              );
                              setError("");
                            } catch (cause) {
                              setError(
                                t("extract.failed") + " " + String(cause),
                              );
                            }
                          }}
                        >
                          {t(
                            kind === "mesh"
                              ? "extract.toMesh"
                              : "extract.toAssembly",
                            { count: chosen.length },
                          )}
                        </Button>
                      );
                    })}
                  </div>
                )}
                {primitiveEditing && (
                  <Select
                    label={t("animation.meshElement")}
                    data={document.instances.map((i) => ({
                      value: i.id,
                      label: i.name,
                    }))}
                    value={selected?.id ?? null}
                    onChange={(id) => setSelected(id)}
                    allowDeselect={false}
                    comboboxProps={{ withinPortal: false }}
                  />
                )}
              </section>
            ) : null}
            <div ref={setAnimationPanel} />
            {importedInfo &&
              importedInstance &&
              (importedInfo.boneCount > 0 || importedInfo.clips.length > 0) && (
                <ImportedModelInspector
                  key={active.document.id + importedInstance}
                  info={importedInfo}
                  editing={importedEditing}
                />
              )}
            {selected &&
              !importedEditing &&
              !primitiveEditing &&
              !rigPose &&
              !selectedRigTarget && (
                <InstanceClips
                  key={"clips:" + active.document.id + selected.id}
                  instance={selected}
                  instances={document.instances}
                  assets={document.assets}
                  viewport={viewport}
                />
              )}
            {importedEditing &&
              // Bones are edited in the Rig panel, as in a rig built here.
              (!importedHasBones(components.nodes) ||
                (selectedComponent && selectedComponent.kind !== "bone")) && (
                <ImportedComponentInspector
                  component={selectedComponent}
                  mode={componentMode}
                  onMode={setComponentMode}
                  controller={componentController}
                  onBaseChange={updateComponent}
                />
              )}
            {editor && candidate?.kind === "assembly" && (
              <EventRules
                asset={candidate}
                disabled={pending}
                onChange={(rules) =>
                  candidate.importedModel
                    ? definition({ ...candidate, rules })
                    : changeRigAsset({ ...candidate, rules })
                }
              />
            )}
            {importedEditing && importedHasBones(components.nodes) && (
              <ImportedRigInspector
                components={components.nodes}
                selectedId={componentId}
                onSelect={selectComponent}
                mode={componentMode}
                onMode={setComponentMode}
                controller={componentController}
                onBaseChange={updateComponent}
              />
            )}
            {candidate?.kind === "assembly" && !candidate.importedModel && (
              <RigInspector
                key={active.document.id + candidate.id}
                asset={candidate}
                selectedPieceId={selected?.id ?? null}
                selection={selectedRigTarget}
                onSelect={setRigSelection}
                pose={rigPose}
                onPose={(pose) => {
                  // A numeric pose edit is a finished edit: record it when
                  // the selected target's value actually changed.
                  const target = selectedRigTarget;
                  const value = (p: RigPose | null) =>
                    target &&
                    JSON.stringify(
                      target.kind === "bone"
                        ? p?.rotations[target.id]
                        : p?.controls[target.id],
                    );
                  const changed =
                    pose && rigPose && value(pose) !== value(rigPose);
                  setRigPose(pose);
                  if (changed && target && pose)
                    rigController?.poseEdited(target, pose);
                }}
                onChange={changeRigAsset}
                pending={pending}
                selectionLocked={instancePending || rigPending || opening}
                onPendingChange={setRigPending}
                onPieceSelect={(id) => setSelected(id)}
                onExport={
                  viewport
                    ? async () => {
                        const bytes = await viewport.exportRig(candidate);
                        const url = URL.createObjectURL(
                          new Blob([bytes.slice().buffer as ArrayBuffer], {
                            type: "model/gltf-binary",
                          }),
                        );
                        const link = window.document.createElement("a");
                        link.href = url;
                        link.download =
                          candidate.name.replace(/[^\w.-]+/g, "_") + ".glb";
                        link.click();
                        URL.revokeObjectURL(url);
                      }
                    : undefined
                }
              />
            )}
            {blockedPiece && !rigPose && (
              <p className="muted">{t("rig.boundHint")}</p>
            )}
            {!importedEditing &&
            selected &&
            !blockedPiece &&
            !rigPose &&
            !selectedRigTarget ? (
              <>
                {controlledInstances.includes(selected.id) && (
                  <p className="muted">{t("animation.controlled")}</p>
                )}
                <fieldset
                  className="animation-transform-fields"
                  disabled={
                    controlledInstances.includes(selected.id) || timelinePending
                  }
                >
                  <TransformInspector
                    key={active.document.id + selected.id}
                    instance={selected}
                    store={active}
                  />
                  {primitiveEditing ? (
                    <MeshElementInspector
                      key={selected.assetId}
                      instance={selected}
                      store={active}
                      onPendingChange={setPending}
                    />
                  ) : (
                    <InstanceInspector
                      key={"properties-" + active.document.id + selected.id}
                      instance={selected}
                      store={active}
                      onPendingChange={setPending}
                    />
                  )}
                </fieldset>
              </>
            ) : (
              !editor && <p>{t("noSelection")}</p>
            )}
          </div>
        </aside>
      </div>
      <Modal
        opened={destination !== null}
        title={t("unsavedDraftTitle")}
        onClose={() => setDestination(null)}
        closeButtonProps={{ "aria-label": t("cancel") }}
        actions={
          <>
            <Button variant="ghost" onClick={() => setDestination(null)}>
              {t("cancel")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => destination && go(destination)}
            >
              {t("discardDraft")}
            </Button>
            <Button
              disabled={
                pending ||
                active.isPreviewing ||
                store.isPreviewing ||
                !sourceExists
              }
              onClick={() => destination && save(destination)}
            >
              {t("saveAsset")}
            </Button>
          </>
        }
      >
        <p>{t("unsavedDraftBody")}</p>
        {pending && <p>{t("pendingChildFields")}</p>}
      </Modal>
      {conflicts && (
        <PublicationConflicts
          stage={conflicts.stage}
          onCancel={() => setConflicts(null)}
          onPublish={(command) => publish(command, conflicts.next)}
        />
      )}
    </div>
  );
}
