import { assetIcon } from "./assetPresentation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Input,
  ColorInput,
  NumberInput,
  Select,
  Modal,
} from "@tmog/react";
import { useTranslation } from "react-i18next";
import {
  HierarchyTree,
  PanelHeader,
  VerticalSplit,
  type HierarchyNode,
} from "@k511/ds";
import {
  DocumentStore,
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
} from "@k511/core";
import {
  type SceneViewport,
  type ViewportContext,
  type ViewState,
} from "@k511/three";
import { LabHeader } from "./LabHeader";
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
};
function makeDraft(project: ProjectDocument, id: string): Draft {
  const { base, candidate } = openAssetDraft(project, id);
  return {
    base,
    definition: candidate,
    store: new DocumentStore({
      ...createProject("asset-workspace", project.name),
      assets: project.assets,
      resources: project.resources,
      instances:
        base.kind === "assembly"
          ? base.nodes.map((n) => ({ ...n, overrides: n.overrides ?? [] }))
          : [assemblyPlacement(id, "asset-preview", base.name)],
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
  const [pending, setPending] = useState(false);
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
    ? editor.draft.definition.kind === "assembly"
      ? { ...editor.draft.definition, nodes: document.instances }
      : editor.draft.definition
    : null;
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
        ? Boolean(a.rig) ||
          a.nodes.some((n) =>
            n.overrides?.some(
              (o) => !editableProperty(document.assets, n.assetId, o),
            ),
          )
        : Boolean(a.material.textureResourceId),
    );
  const primitiveEditing = Boolean(editor && candidate?.kind === "mesh");
  const setSelected = useCallback(
    (id: string | null, additive = false) => {
      if (pending) {
        setError(t("pendingChildFields"));
        return;
      }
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
    [pending, t],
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
  function go(next: Destination) {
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
        const draft = makeDraft(
          store.authoredDocument,
          next.route.levels.at(-1)!.assetId,
        );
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
            : draft.base.kind === "assembly" &&
                draft.store.document.instances[0]
              ? [draft.store.document.instances[0].id]
              : [],
        );
      }
      setPending(false);
      setDestination(null);
      setConflicts(null);
      setError("");
      setNotice("");
    } catch (error) {
      setDestination(null);
      setError(String(error));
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
    const asset = project.assets.find((a) => a.id === assetId);
    if (asset)
      request({
        route: {
          origin: "library",
          instanceId: "context-root",
          levels: [{ assetId, label: asset.name, path: [] }],
        },
      });
  }
  function activate(id: string) {
    const instance = active.document.instances.find((i) => i.id === id);
    if (!instance || primitiveEditing) return;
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
      const draft = makeDraft(store.authoredDocument, editor.draft.base.id);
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
    active[direction]();
    if (editor) {
      const definition = active.document.assets.find(
        (a) => a.id === editor.draft.base.id,
      )!;
      setEditor({ ...editor, draft: { ...editor.draft, definition } });
    }
  }
  function place(
    assetId: string,
    position: [number, number, number] = [0, 0, 0],
  ) {
    try {
      if (pending || active.isPreviewing)
        throw new Error(t("pendingChildFields"));
      if (primitiveEditing) throw new Error(t("dropRequiresAssembly"));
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
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const element = event.target as HTMLElement;
      if (
        !element.closest(".lab") ||
        element.closest(
          'input,textarea,[contenteditable="true"],[role="dialog"]',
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
      else if (event.key.toLowerCase() === "f") viewport?.frameSelection();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const isolatedRoot =
    editor?.route.origin === "library" && editor.route.levels.length === 1;
  const instanceContextName = !editor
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
        <Button
          size="sm"
          variant="ghost"
          icon="undo-2"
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
      <div className="lab-workspace">
        <VerticalSplit
          className="lab-left"
          label={t("resizeLibraryHierarchy")}
          first={
            <section className="lab-panel library-panel">
              <PanelHeader title={t("library")} />
              <div className="panel-body library-body">
                <AssetLibrary
                  store={store}
                  resources={resources}
                  onSelect={(id) => {
                    if (!editor) setSelected(id);
                  }}
                  onEditAsset={openLibrary}
                  onPlaceAsset={editor ? (id) => place(id) : undefined}
                  disabled={active.isPreviewing}
                />
              </div>
            </section>
          }
          second={
            <section className="lab-panel hierarchy-panel">
              <PanelHeader
                title={
                  <>
                    {t("instancesIn", { name: "" })}
                    <span
                      className={isolatedRoot ? "asset-name" : "instance-name"}
                    >
                      {instanceContextName}
                    </span>
                  </>
                }
              />
              <div className="panel-body hierarchy-body">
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
                <HierarchyTree
                  nodes={primitiveEditing ? [] : nodes(null)}
                  selectedId={selected?.id ?? null}
                  selectedIds={editor ? undefined : selectedIds}
                  onSelect={setSelected}
                  onActivate={activate}
                  ariaLabel={instancePanelTitle}
                  emptyLabel={t(
                    primitiveEditing ? "assetNoInstances" : "empty",
                  )}
                />
              </div>
            </section>
          }
        />
        <section className="lab-viewport" aria-label={t("viewport")}>
          <PanelHeader title={t("viewport")} />
          <div className="viewport-navigation">
            <nav className="editor-breadcrumbs" aria-label={t("editingPath")}>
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
                      index < editor.route.levels.length - 1 &&
                      request({
                        route: {
                          ...editor.route,
                          levels: editor.route.levels.slice(0, index + 1),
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
                  size="xs"
                  variant={mode === tool ? "primary" : "ghost"}
                  aria-pressed={mode === tool}
                  disabled={active.isPreviewing || primitiveEditing}
                  onClick={() => setMode(tool)}
                >
                  {t(tool)}
                </Button>
              ))}
              <Button
                size="xs"
                variant="ghost"
                disabled={!selected || !viewport || primitiveEditing}
                onClick={() => viewport?.frameSelection()}
              >
                {t("frameSelection")}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                disabled={!document.instances.length || !viewport}
                onClick={() => viewport?.frameAll()}
              >
                {t("frameAll")}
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
            selectedId={primitiveEditing ? null : (selected?.id ?? null)}
            mode={mode}
            onSelect={setSelected}
            onActivate={activate}
            onExitContext={exitContext}
            onDropAsset={place}
            onReady={setViewport}
          />
          <p className="viewport-help">{t("viewportControls")}</p>
          {partial && (
            <p className="viewport-support-note" role="status">
              {t("partialRendering")}
            </p>
          )}
          {contextMissing && <p role="alert">{t("contextMissing")}</p>}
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
        <aside className="lab-panel inspector-panel">
          <PanelHeader title={t("inspector")} />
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
                  role="group"
                  aria-label={t("assetType")}
                >
                  <span className="muted">{t("assetType")}</span>
                  <strong>
                    {candidate.kind === "mesh"
                      ? "MeshObject"
                      : candidate.rig
                        ? "RiggedAssembly3D"
                        : "Assembly3D"}
                  </strong>
                  <span className="muted">
                    {t(
                      candidate.kind === "mesh"
                        ? "assetTypeMesh"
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
                {candidate.kind === "mesh" &&
                  (candidate.source.type === "primitive" ? (
                    <>
                      <Select
                        label={t("primitiveShape")}
                        value={candidate.source.shape}
                        allowDeselect={false}
                        comboboxProps={{ withinPortal: false }}
                        data={["box", "sphere", "cylinder", "plane"].map(
                          (value) => ({ value, label: t("shapes." + value) }),
                        )}
                        onChange={(shape) => {
                          if (shape && candidate.source.type === "primitive")
                            definition({
                              ...candidate,
                              source: {
                                ...candidate.source,
                                shape: shape as typeof candidate.source.shape,
                              },
                            });
                        }}
                      />
                      <ColorInput
                        label={t("materialColor")}
                        format="hex"
                        value={candidate.material.color}
                        onChange={(color) =>
                          definition({
                            ...candidate,
                            material: { ...candidate.material, color },
                          })
                        }
                      />
                      <div className="material-fields">
                        <NumberInput
                          label={t("roughness")}
                          value={
                            Number.isFinite(
                              candidate.material.roughness ?? 0.65,
                            )
                              ? (candidate.material.roughness ?? 0.65)
                              : ""
                          }
                          min={0}
                          max={1}
                          step={0.05}
                          onChange={(n) =>
                            definition({
                              ...candidate,
                              material: {
                                ...candidate.material,
                                roughness: typeof n === "number" ? n : NaN,
                              },
                            })
                          }
                        />
                        <NumberInput
                          label={t("metalness")}
                          value={
                            Number.isFinite(
                              candidate.material.metalness ?? 0.05,
                            )
                              ? (candidate.material.metalness ?? 0.05)
                              : ""
                          }
                          min={0}
                          max={1}
                          step={0.05}
                          onChange={(n) =>
                            definition({
                              ...candidate,
                              material: {
                                ...candidate.material,
                                metalness: typeof n === "number" ? n : NaN,
                              },
                            })
                          }
                        />
                      </div>
                    </>
                  ) : (
                    <p>{t("importedDraftHint")}</p>
                  ))}
              </section>
            ) : null}
            {!primitiveEditing && selected ? (
              <>
                <TransformInspector
                  key={active.document.id + selected.id}
                  instance={selected}
                  store={active}
                />
                <InstanceInspector
                  key={"properties-" + active.document.id + selected.id}
                  instance={selected}
                  store={active}
                  onPendingChange={setPending}
                />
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
