import type {
  ComponentAnimationController,
  ComponentAnimationSnapshot,
  ComponentEditMode,
} from "./importedComponentEditing";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, Modal, Input } from "@tmog/react";
import { PanelHeader, HierarchyTree } from "@k511/ds";
import { createPortal } from "react-dom";
import { Icon } from "@tmog/icons";
import {
  assetAnimations,
  importedResource,
  isImportedClip,
  putAnimation,
  emptyAnimation,
  migrateClipSchedules,
  NO_CLIP,
  clipChildSchedules,
  editAnimationCollection,
  assetClipOptions,
  suggestAnimationName,
  type AssetInstance,
  type AssetDefinition,
  type AssetClip,
  type AssetClipEntry,
  type ResourceRepository,
  type Transform,
} from "@k511/core";
import {
  addImportedComponent,
  keyImportedComponent,
  keyImportedComponents,
  importedTrackedChannels,
  importedNodeId,
  importedNodePose,
  copyImportedPose,
  pastedImportedRotations,
  type ImportedPoseCopy,
  type ImportedComponent,
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceObjectKey,
  hasTimelineObject,
  instanceClipSnapshot,
  sampleInstanceTimeline,
  followsPath,
  instanceKeyedAt,
  keyInstanceTransform,
  decodeGlb,
  importClip,
  createClipTimeline,
  clipSnapshot,
  sampleClip,
  NestedPlayback,
  addRigTargetToTimeline,
  keyRigTargets,
  keyableRigTargets,
  rigObjectKey,
  sampleRigTimeline,
  hasRigPose,
  ikOwnedBones,
  mirrorRigPose,
  emptyRigPose,
  type RigPose,
  type RigSelection,
  type SceneViewport,
} from "@k511/three";
import { Timeline411 } from "@tmog/timeline411/core";
import { Timeline411HtmlView } from "@tmog/timeline411/view";
import { useTranslation } from "react-i18next";
import { PanelHelp } from "./PanelHelp";

const NO_ASSETS: readonly AssetDefinition[] = [];
/** Lets pose edits made outside the timeline (gizmo, inspector) record keys. */
export type RigAnimationController = {
  /** Records the edited target when auto-key is on. */
  poseEdited(selection: RigSelection, pose: RigPose): void;
};
type RigProps = {
  /** Selected bone or IK control of the open authored rig. */
  rigSelection?: RigSelection | null;
  /** Current pose preview; null while the rig is in Structure mode. */
  rigPose?: RigPose | null;
  onRigPose?(pose: RigPose): void;
  onRigController?(controller: RigAnimationController | null): void;
};
/** Survives switching clips and assets, so a pose can be reused elsewhere. */
let copiedPose: RigPose | null = null;
/** The same for imported skeletons: bone rotations by bone name. */
let copiedImportedPose: ImportedPoseCopy | null = null;
type Props = RigProps & {
  /** Scene has no occurrences, so it cannot own a default clip. */
  allowDefault?: boolean;
  /**
   * Name of the timeline shown while the scope has none of its own. It is
   * stored only once it is edited and saved.
   */
  defaultClipName?: string;
  componentSelection?: ImportedComponent | null;
  components?: readonly ImportedComponent[];
  componentMode?: ComponentEditMode;
  onComponentMode?(mode: ComponentEditMode): void;
  onComponentController?(controller: ComponentAnimationController | null): void;
  inspectorHost?: HTMLElement | null;
  selection?: AssetInstance | null;
  instances?: readonly AssetInstance[];
  /** Every definition of the open document, to resolve scheduled child clips. */
  assets?: readonly AssetDefinition[];
  onControlledInstances?(ids: string[]): void;
  asset?: AssetDefinition | null;
  instanceId?: string;
  resources: ResourceRepository;
  viewport: SceneViewport | null;
  onChange(asset: AssetDefinition): void;
  onDirty(value: boolean): void;
};
export function ImportedTimeline(props: Props) {
  const { t } = useTranslation(),
    { asset, resources } = props;
  const resourceId = asset ? importedResource(asset) : null;
  const [loaded, setLoaded] = useState<{
    clips: AssetClipEntry[];
    error?: string;
  } | null>(null);
  const [selected, setSelected] = useState("");
  const [dirty, setDirty] = useState(false),
    [reset, setReset] = useState(0);
  const [dialog, setDialog] = useState<
    "create" | "duplicate" | "rename" | "delete" | null
  >(null);
  const [name, setName] = useState(""),
    [error, setError] = useState("");
  const dirtyCallback = useRef(props.onDirty);
  dirtyCallback.current = props.onDirty;
  useEffect(() => {
    dirtyCallback.current(dirty || dialog !== null);
  }, [dirty, dialog]);
  useEffect(() => () => dirtyCallback.current(false), []);
  useEffect(() => {
    setLoaded(null);
    setSelected("");
    if (!resourceId) return;
    let cancelled = false;
    void (async () => {
      const resource = await resources.get(resourceId);
      if (!resource) throw new Error(t("animation.missingResource"));
      const decoded = await decodeGlb(resource.bytes);
      try {
        const clips = decoded.scene.animations.map(
          (source, index): AssetClipEntry => {
            const entry = {
              id: "glb-clip-" + index,
              name: source.name || "Animation " + (index + 1),
              sourceIndex: index,
            };
            try {
              return {
                ...entry,
                clip: importClip(decoded.scene, index, resourceId),
              };
            } catch (error) {
              return { ...entry, error: String(error) };
            }
          },
        );
        if (!cancelled) setLoaded({ clips });
      } finally {
        decoded.dispose();
      }
    })().catch((error) => {
      if (!cancelled) setLoaded({ clips: [], error: String(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [resourceId, resources]);
  const stored = asset ? assetAnimations(asset, loaded?.clips) : [];
  const entries =
    stored.length ||
    !asset ||
    asset.kind !== "assembly" ||
    resourceId ||
    !props.defaultClipName
      ? stored
      : [
          {
            id: "default-timeline",
            name: props.defaultClipName,
            clip: emptyAnimation(
              asset,
              "default-timeline",
              props.defaultClipName,
            ),
          },
        ];
  const entry = entries.find((clip) => clip.id === selected) ?? entries[0];
  const serialized = entry?.clip ? JSON.stringify(entry.clip) : null;
  const clip = useMemo(() => {
    if (!serialized) return null;
    const parsed = JSON.parse(serialized) as AssetClip;
    return isImportedClip(parsed)
      ? parsed
      : migrateClipSchedules(parsed, (instanceId, clipId) => {
          const child = props.instances?.find((i) => i.id === instanceId);
          const owner = props.assets?.find((a) => a.id === child?.assetId);
          return owner
            ? assetClipOptions(owner).find((c) => c.id === clipId)?.duration
            : undefined;
        });
  }, [serialized]);
  const ready = !resourceId || Boolean(loaded && !loaded.error);
  function open(action: NonNullable<typeof dialog>) {
    setName(
      action === "rename"
        ? (entry?.name ?? "")
        : suggestAnimationName(
            entries,
            action === "duplicate"
              ? (entry?.name ?? "") + " " + t("animation.copySuffix")
              : t("animation.defaultName"),
          ),
    );
    setError("");
    setDialog(action);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!asset || !dialog) return;
    try {
      if (dialog === "rename" && name.trim() === entry?.name) {
        setDialog(null);
        return;
      }
      const newId = "clip-" + crypto.randomUUID();
      const operation =
        dialog === "create"
          ? { type: dialog, id: newId, name }
          : dialog === "duplicate"
            ? { type: dialog, id: entry!.id, newId, name }
            : dialog === "rename"
              ? { type: dialog, id: entry!.id, name }
              : { type: dialog, id: entry!.id };
      const next = editAnimationCollection(asset, entries, operation);
      props.onChange(next);
      if (dialog === "create" || dialog === "duplicate") setSelected(newId);
      setDialog(null);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? t(error.message) : String(error));
    }
  }

  const collection =
    asset?.kind === "assembly" ? (
      <section
        className="animation-inspector"
        aria-label={t("animation.collection")}
        data-tour="animation-list"
      >
        <PanelHeader title={t("animation.collection")} level={3} />
        <div className="animation-collection-actions">
          {(["create", "duplicate", "rename", "delete"] as const).map(
            (action) => (
              <Button
                key={action}
                data-tour={"animation-" + action}
                size="xs"
                variant="ghost"
                aria-label={t("animation." + action)}
                title={t("animation." + action)}
                disabled={
                  dirty ||
                  !ready ||
                  (action !== "create" &&
                    (action === "delete" ? !entry : !clip))
                }
                onClick={() => open(action)}
              >
                <Icon
                  name={
                    (
                      {
                        create: "plus",
                        duplicate: "copy",
                        rename: "pencil",
                        delete: "trash-2",
                      } as const
                    )[action]
                  }
                  className="icon icon-16"
                />
              </Button>
            ),
          )}
        </div>
        {props.allowDefault && (
          <Button
            size="xs"
            variant="ghost"
            disabled={dirty || !entry}
            aria-pressed={Boolean(entry && asset.defaultClipId === entry.id)}
            title={t("animation.defaultHint")}
            onClick={() => {
              if (!entry) return;
              const next = { ...asset };
              if (asset.defaultClipId === entry.id) delete next.defaultClipId;
              else next.defaultClipId = entry.id;
              props.onChange(next);
            }}
          >
            {t(
              entry && asset.defaultClipId === entry.id
                ? "animation.defaultClear"
                : "animation.defaultSet",
            )}
          </Button>
        )}
        <div className="animation-list">
          <HierarchyTree
            ariaLabel={t("animation.collection")}
            emptyLabel={t("animation.noClips")}
            selectedId={entry?.id ?? null}
            nodes={entries.map((item) => ({
              id: item.id,
              label: (asset.defaultClipId === item.id ? "★ " : "") + item.name,
              icon: "film",
              labelClassName: "asset-name",
            }))}
            onSelect={(id) => {
              if (id === entry?.id) return;
              if (dirty) {
                setError(t("animation.pending"));
                return;
              }
              setError("");
              setSelected(id);
            }}
          />
        </div>
        {dirty && (
          <p className="muted animation-list-status">{t("animation.dirty")}</p>
        )}
        {error && !dialog && (
          <p role="alert" className="animation-list-status">
            {error}
          </p>
        )}
      </section>
    ) : null;
  return (
    <section className="imported-timeline" aria-label={t("animation.title")}>
      {props.inspectorHost
        ? createPortal(collection, props.inspectorHost)
        : collection}
      <PanelHeader
        help={<PanelHelp topic="timeline" />}
        title={
          t("animation.title") +
          (asset ? " · " + asset.name : "") +
          (entry ? " / " + entry.name : "")
        }
      />
      {!asset || asset.kind === "mesh" ? (
        <p className="panel-body muted">
          {t(
            asset?.kind === "mesh" ? "animation.meshScope" : "animation.empty",
          )}
        </p>
      ) : (
        <>
          {resourceId && !loaded ? (
            <p role="status" className="panel-body">
              {t("animation.loading")}
            </p>
          ) : loaded?.error || entry?.error ? (
            <p role="alert" className="panel-body">
              {t("animation.unsupported")} {loaded?.error ?? entry?.error}
            </p>
          ) : !clip ? (
            <p className="panel-body muted">{t("animation.noClips")}</p>
          ) : (
            <ClipEditor
              key={clip.id + ":" + reset + ":" + serialized}
              clip={clip}
              viewport={props.viewport}
              instanceId={props.instanceId}
              componentSelection={props.componentSelection}
              components={props.components}
              componentMode={props.componentMode}
              onComponentMode={props.onComponentMode}
              onComponentController={props.onComponentController}
              selection={props.selection}
              instances={props.instances ?? []}
              assets={props.assets ?? NO_ASSETS}
              rig={asset.kind === "assembly" ? (asset.rig ?? null) : null}
              rigSelection={props.rigSelection}
              rigPose={props.rigPose}
              onRigPose={props.onRigPose}
              onRigController={props.onRigController}
              onControlledInstances={props.onControlledInstances}
              onSave={(value) => {
                props.onChange(putAnimation(asset, value));
                setError("");
                setDirty(false);
                setReset((v) => v + 1);
              }}
              onDiscard={() => {
                setError("");
                setDirty(false);
                setReset((v) => v + 1);
              }}
              onDirty={setDirty}
            />
          )}
          {dialog !== null && (
            <Modal
              opened={dialog !== null}
              onClose={() => setDialog(null)}
              title={t("animation." + (dialog ?? "create"))}
              closeButtonProps={{ "aria-label": t("cancel") }}
            >
              <form onSubmit={submit} className="animation-name-form">
                {dialog === "delete" ? (
                  <p>{t("animation.confirmDelete", { name: entry?.name })}</p>
                ) : (
                  <Input
                    autoFocus
                    data-tour="animation-name"
                    label={t("animation.name")}
                    value={name}
                    onChange={(event) => setName(event.currentTarget.value)}
                    maxLength={160}
                  />
                )}
                {error && <p role="alert">{error}</p>}
                <div className="dialog-actions">
                  <Button variant="ghost" onClick={() => setDialog(null)}>
                    {t("cancel")}
                  </Button>
                  <Button type="submit" data-tour="animation-submit">
                    {t("animation." + (dialog ?? "create"))}
                  </Button>
                </div>
              </form>
            </Modal>
          )}
        </>
      )}
    </section>
  );
}

type ClipEditorProps = Pick<
  Props,
  | "componentSelection"
  | "components"
  | "componentMode"
  | "onComponentMode"
  | "onComponentController"
> &
  RigProps & {
    rig: import("@k511/core").Rig | null;
  } & {
    clip: AssetClip;
    viewport: SceneViewport | null;
    instanceId?: string;
    selection?: AssetInstance | null;
    instances: readonly AssetInstance[];
    assets: readonly AssetDefinition[];
    onControlledInstances?(ids: string[]): void;
    onSave(clip: AssetClip): void;
    onDiscard(): void;
    onDirty(value: boolean): void;
  };
function ClipEditor(props: ClipEditorProps) {
  const {
    clip,
    viewport,
    instanceId,
    selection,
    instances,
    onSave,
    onDiscard,
  } = props;
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<Timeline411 | null>(null);
  const viewRef = useRef<Timeline411HtmlView | null>(null);
  const draft = useRef(clip);
  const componentSnapshot = useRef<ComponentAnimationSnapshot>({
    poses: new Map(),
  });
  const componentListeners = useRef(new Set<() => void>());
  /**
   * Imported bones posed by hand without a key (auto-key off). They stay
   * until the playhead moves, as for authored rigs; untracked ones stay.
   */
  const held = useRef(new Map<string, Transform>());
  const heldAt = useRef(0);
  const resolveComponent = (path: number[]) =>
    latest.current.components?.find((c) => c.id === importedNodeId(path))
      ?.transform;
  const latest = useRef(props);
  latest.current = props;
  const [toolbar] = useState(() => document.createElement("div"));
  const [dirty, setDirty] = useState(false),
    [error, setError] = useState("");
  const [, refresh] = useState(0);
  // Child clips scheduled by this clip are derived from its playhead.
  const nested = useMemo(
    () => new NestedPlayback(props.assets),
    [props.assets],
  );
  const nestedRef = useRef(nested);
  nestedRef.current = nested;
  useEffect(() => () => nested.dispose(), [nested]);
  const timelineDirty = useRef(false);

  const [autoKey, setAutoKey] = useState(true);
  const autoKeyRef = useRef(autoKey);
  autoKeyRef.current = autoKey;
  const rig = isImportedClip(clip) ? null : props.rig;
  /** One undoable step for any number of rig targets at the playhead. */
  function keyRig(selections: readonly RigSelection[], pose: RigPose) {
    const timeline = runtime.current,
      rig = latest.current.rig;
    if (!timeline || !rig || isImportedClip(draft.current)) return;
    try {
      timeline.getPlayer(clip.sheetId).pause();
      draft.current = keyRigTargets(
        timeline,
        draft.current,
        rig,
        pose,
        selections,
      );
      viewRef.current?.refreshLabels();
      showSelection(true);
      preview();
      refresh((v) => v + 1);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? t(error.message) : String(error));
    }
  }
  /** A gizmo edit on a keyframe frame: that keyframe takes the new value. */
  function keyInstance(
    instanceId: string,
    transform: Transform,
    channel: keyof Transform,
  ) {
    const timeline = runtime.current,
      current = draft.current;
    if (!timeline || isImportedClip(current)) return;
    const rest = latest.current.instances.find(
      (i) => i.id === instanceId,
    )?.transform;
    if (!rest) return;
    timeline.getPlayer(clip.sheetId).pause();
    keyInstanceTransform(
      timeline,
      current,
      instanceId,
      [channel],
      transform,
      rest,
      "Transform keyframe",
    );
    viewRef.current?.refreshLabels();
    preview();
    refresh((v) => v + 1);
    setError("");
  }
  const importedBones = isImportedClip(clip)
    ? (props.components ?? []).filter((c) => c.kind === "bone")
    : [];
  /** The pose an imported component shows now (keys, then hand edits). */
  const importedPose = (component: ImportedComponent) =>
    held.current.get(component.id) ??
    componentSnapshot.current.poses.get(component.id) ??
    component.transform;
  /** Keys these imported bones' rotations (and tracked channels) as one step. */
  function keyImported(
    bones: readonly ImportedComponent[],
    pose: (bone: ImportedComponent) => Transform,
  ) {
    const timeline = runtime.current;
    if (!timeline || !isImportedClip(draft.current) || !bones.length) return;
    try {
      timeline.getPlayer(clip.sheetId).pause();
      const current = draft.current;
      draft.current = keyImportedComponents(
        timeline,
        current,
        bones.map((component) => ({
          component,
          channels: [
            ...new Set<keyof Transform>([
              "rotation",
              ...importedTrackedChannels(timeline, current, component),
            ]),
          ],
          transform: pose(component),
        })),
        resolveComponent,
        "Insert pose",
      );
      for (const bone of bones) held.current.delete(bone.id);
      viewRef.current?.refreshLabels();
      showSelection(true);
      preview();
      refresh((v) => v + 1);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? t(error.message) : String(error));
    }
  }
  function pasteImported(mirrored: boolean) {
    if (!copiedImportedPose) return;
    const rotations = pastedImportedRotations(
      importedBones,
      copiedImportedPose,
      mirrored,
    );
    const bones = importedBones.filter((bone) => rotations.has(bone.id));
    const pose = (bone: ImportedComponent) => ({
      ...importedPose(bone),
      rotation: rotations.get(bone.id)!,
    });
    if (autoKey) keyImported(bones, pose);
    else {
      for (const bone of bones) held.current.set(bone.id, pose(bone));
      heldAt.current = runtime.current?.getPlayer(clip.sheetId).position ?? 0;
      preview();
    }
  }
  // Children whose clips the "animation" channel can play.
  const schedulable = instances
    .map((instance) => ({
      instance,
      clips: assetClipOptions(
        props.assets.find((a) => a.id === instance.assetId) ??
          ({
            kind: "mesh",
          } as AssetDefinition),
      ),
    }))
    .filter((item) => item.clips.length > 0);
  const clipsOf = (instanceId: string) =>
    latestSchedulable.current
      .find((item) => item.instance.id === instanceId)
      ?.clips.map((c) => ({ id: c.id, name: c.name })) ?? [];
  // Paths placed next to each object, which its path channel can follow.
  const pathsOf = (instanceId: string) =>
    latest.current.instances
      .filter(
        (i) =>
          i.id !== instanceId &&
          props.assets.find((a) => a.id === i.assetId)?.kind === "path",
      )
      .map((i) => ({ id: i.id, name: i.name }));
  const pathResolver = (id: string) => {
    const instance = latest.current.instances.find((i) => i.id === id);
    const asset = latestAssets.current.find((a) => a.id === instance?.assetId);
    return instance && asset?.kind === "path"
      ? { asset, transform: instance.transform }
      : undefined;
  };
  const latestAssets = useRef(props.assets);
  latestAssets.current = props.assets;
  const latestSchedulable = useRef(schedulable);
  latestSchedulable.current = schedulable;
  function restore() {
    latest.current.viewport?.setNestedPlayback?.(null);
    if (instanceId && isImportedClip(clip))
      latest.current.viewport?.setImportedPose(instanceId, null);
    if (!isImportedClip(clip)) latest.current.viewport?.setInstancePoses(null);
    latest.current.onControlledInstances?.([]);
  }
  function showSelection(reveal = false) {
    const timeline = runtime.current,
      current = draft.current;
    const id = latest.current.selection?.id;
    const key = isImportedClip(current)
      ? current.bindings.find(
          (b) =>
            importedNodeId(b.nodePath) ===
            latest.current.componentSelection?.id,
        )?.objectKey
      : latest.current.rigSelection
        ? rigObjectKey(current, latest.current.rigSelection)
        : id
          ? instanceObjectKey(current, id)
          : undefined;
    viewRef.current?.setActiveObject(
      key && timeline && hasTimelineObject(timeline, clip.sheetId, key)
        ? key
        : undefined,
      { reveal },
    );
  }
  function preview() {
    const timeline = runtime.current,
      current = draft.current;
    if (!timeline) return;
    try {
      if (instanceId && isImportedClip(current)) {
        const base = latest.current.componentMode === "base";
        const sampled = base
          ? []
          : sampleClip(timeline, current, undefined, resolveComponent);
        const byId = new Map(
          sampled.map((p) => [importedNodeId(p.nodePath), p] as const),
        );
        if (!base)
          for (const [id, transform] of held.current) {
            const component = latest.current.components?.find(
              (c) => c.id === id,
            );
            if (component) byId.set(id, importedNodePose(component, transform));
          }
        const poses = [...byId.values()];
        latest.current.viewport?.setImportedPose(
          instanceId,
          base ? null : poses,
        );
        componentSnapshot.current = {
          poses: new Map(poses.map((p) => [importedNodeId(p.nodePath), p])),
        };
        componentListeners.current.forEach((listener) => listener());
      }
      if (!isImportedClip(current)) {
        const poses = sampleInstanceTimeline(
          timeline,
          current,
          (id) => latest.current.instances.find((i) => i.id === id)?.transform,
          pathResolver,
        );
        if (
          poses.some(
            (p) => !latest.current.instances.some((i) => i.id === p.instanceId),
          )
        )
          throw new Error(t("animation.missingInstance"));
        latest.current.viewport?.setInstancePoses(poses);
        latest.current.onControlledInstances?.(poses.map((p) => p.instanceId));
        // Rig tracks drive the pose preview. Untracked targets keep whatever
        // the author posed by hand. Playing enters Pose so motion is visible.
        const sampled = sampleRigTimeline(timeline, current);
        const before = latest.current.rigPose;
        if (
          hasRigPose(sampled) &&
          (before || timeline.getPlayer(current.sheetId).playing)
        ) {
          const base = before ?? emptyRigPose();
          const next = {
            rotations: { ...base.rotations, ...sampled.rotations },
            controls: { ...base.controls, ...sampled.controls },
          };
          if (JSON.stringify(next) !== JSON.stringify(before))
            latest.current.onRigPose?.(next);
        }
        // Keeps the strip lane's playhead and duration current.
        refresh((v) => v + 1);
        latest.current.viewport?.setNestedPlayback?.(
          nestedRef.current.evaluate(
            clipChildSchedules(current, timeline.document),
            timeline.getPlayer(current.sheetId).position,
            latest.current.instances,
          ),
        );
      }
      setError("");
    } catch (error) {
      restore();
      setError(String(error));
    }
  }
  useEffect(() => {
    let timeline: Timeline411;
    draft.current = clip;
    try {
      timeline = isImportedClip(clip)
        ? createClipTimeline(clip, resolveComponent)
        : createInstanceTimeline(
            clip,
            (id) =>
              latest.current.instances.find((i) => i.id === id)?.transform,
            clipsOf,
            pathsOf,
          );
    } catch (error) {
      setError(String(error));
      return;
    }
    runtime.current = timeline;
    const baseline = JSON.stringify(timeline.document.sheetsById);
    toolbar.className = "animation-toolbar-actions";
    const view = new Timeline411HtmlView(timeline, clip.sheetId, {
      getObjectLabel: (key) => {
        const current = draft.current;
        if (isImportedClip(current))
          return current.bindings.find((b) => b.objectKey === key)?.label;
        const binding = current.targets.find((b) => b.objectKey === key);
        if (
          binding?.target.kind === "bone" ||
          binding?.target.kind === "control"
        ) {
          const target = binding.target;
          return (
            (target.kind === "bone"
              ? latest.current.rig?.bones
              : latest.current.rig?.controls
            )?.find((item) => item.id === target.id)?.name ?? key
          );
        }
        return (
          latest.current.instances.find(
            (i) =>
              binding?.target.kind === "node" && i.id === binding.target.id,
          )?.name ?? key
        );
      },
      // Timeline events (cues that rules react to). Imported clips keep
      // theirs with the clip's edits here; the GLB is not changed.
      showEvents: true,
      virtualizeRows: true,
      initiallyCollapsed: true,
      deferCollapsedContent: true,
      toolbarActions: toolbar,
    });
    viewRef.current = view;
    view.mount(host.current!);
    // The view prints a read-only list value as its raw id; show the clip
    // name instead. Display only: the stored value stays the clip id.
    const clipLabels = () => {
      const names = new Map<string, string>([[NO_CLIP, "—"]]);
      for (const item of latestSchedulable.current)
        for (const option of item.clips) names.set(option.id, option.name);
      for (const output of host.current?.querySelectorAll<HTMLElement>(
        ".k411-timeline-value-output",
      ) ?? []) {
        const name = names.get(output.textContent ?? "");
        if (name !== undefined && output.textContent !== name)
          output.textContent = name;
      }
    };
    const labelObserver =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(clipLabels);
    labelObserver?.observe(host.current!, { childList: true, subtree: true });
    clipLabels();

    const changed = () => {
      timelineDirty.current =
        JSON.stringify(timeline.document.sheetsById) !== baseline;
      const value = timelineDirty.current;
      setDirty(value);
      latest.current.onDirty(value);
      refresh((v) => v + 1);
      showSelection();
    };
    const off = timeline.on("document:change", changed);
    const offPreview = timeline.on("document:preview", changed);
    const evaluation = timeline.subscribeEvaluation(clip.sheetId, () => {
      const current = draft.current;
      if (
        isImportedClip(current) &&
        held.current.size &&
        timeline.getPlayer(clip.sheetId).position !== heldAt.current
      )
        for (const id of [...held.current.keys()]) {
          const component = latest.current.components?.find((c) => c.id === id);
          if (
            !component ||
            importedTrackedChannels(timeline, current, component).length
          )
            held.current.delete(id);
        }
      preview();
    });
    if (isImportedClip(clip)) {
      const controller: ComponentAnimationController = {
        subscribe: (listener) => {
          componentListeners.current.add(listener);
          return () => componentListeners.current.delete(listener);
        },
        getSnapshot: () => componentSnapshot.current,
        pause: () => timeline.getPlayer(clip.sheetId).pause(),
        resetPose: () => {
          held.current.clear();
          preview();
        },
        edit: (component, channel, transform) => {
          if (!isImportedClip(draft.current)) return;
          timeline.getPlayer(clip.sheetId).pause();
          if (!autoKeyRef.current) {
            // Auto-key off: pose by hand; Insert pose records it.
            held.current.set(component.id, transform);
            heldAt.current = timeline.getPlayer(clip.sheetId).position;
            preview();
            return;
          }
          held.current.delete(component.id);
          draft.current = keyImportedComponent(
            timeline,
            draft.current,
            component,
            channel,
            transform,
            resolveComponent,
          );
          view.refreshLabels();
          showSelection(true);
          preview();
          refresh((v) => v + 1);
        },
      };
      latest.current.onComponentController?.(controller);
    }
    if (!isImportedClip(clip))
      latest.current.onRigController?.({
        poseEdited: (selection, pose) => {
          if (autoKeyRef.current) keyRig([selection], pose);
        },
      });
    showSelection(true);
    refresh((v) => v + 1);
    return () => {
      latest.current.onRigController?.(null);
      off();
      offPreview();
      evaluation();
      latest.current.onComponentController?.(null);
      restore();
      labelObserver?.disconnect();
      view.dispose();
      timeline.dispose();
      viewRef.current = null;
      runtime.current = null;
      latest.current.onDirty(false);
    };
  }, [clip, instanceId, toolbar]);
  useEffect(() => {
    preview();
  }, [viewport, clip, instanceId, nested]);
  // On a frame with a keyframe of an animated instance, its gizmo edits
  // that keyframe; between keyframes (interpolation) it has no gizmo.
  useEffect(() => {
    if (!viewport || isImportedClip(clip)) return;
    viewport.setInstanceKeying?.({
      editable: (id) => {
        const timeline = runtime.current,
          current = draft.current;
        return Boolean(
          timeline &&
            !isImportedClip(current) &&
            !timeline.getPlayer(current.sheetId).playing &&
            // On a path the gizmo would fight the path: key it in the timeline.
            !followsPath(timeline, current, id) &&
            instanceKeyedAt(timeline, current, id).length,
        );
      },
      commit: keyInstance,
    });
    return () => viewport.setInstanceKeying?.(null);
  }, [viewport, clip]);
  const componentValues = JSON.stringify(
    props.components?.map((c) => [c.id, c.transform]),
  );
  useEffect(() => {
    if (props.componentMode === "base")
      runtime.current?.getPlayer(clip.sheetId).pause();
    preview();
  }, [props.componentMode, componentValues]);
  useEffect(() => {
    showSelection(true);
  }, [
    selection?.id,
    props.componentSelection?.id,
    props.rigSelection?.kind,
    props.rigSelection?.id,
  ]);
  // Entering Pose shows the animated pose at the playhead.
  const rigPosing = Boolean(props.rigPose);
  useEffect(() => {
    if (rigPosing) preview();
  }, [rigPosing]);
  /** Pose tools apply: the rig is in Pose, or the imported skeleton too. */
  const posing = isImportedClip(clip)
    ? props.componentMode !== "base"
    : rigPosing;
  const labels = JSON.stringify(instances.map((i) => [i.id, i.name]));
  useEffect(() => {
    viewRef.current?.refreshLabels();
  }, [labels]);
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  const current = draft.current;
  const key = isImportedClip(current)
    ? current.bindings.find(
        (b) => importedNodeId(b.nodePath) === props.componentSelection?.id,
      )?.objectKey
    : props.rigSelection
      ? rigObjectKey(current, props.rigSelection)
      : selection
        ? instanceObjectKey(current, selection.id)
        : undefined;
  const rigTarget =
    rig && props.rigSelection
      ? (props.rigSelection.kind === "bone" ? rig.bones : rig.controls).find(
          (item) => item.id === props.rigSelection!.id,
        )
      : undefined;
  const rigTargetBlocked = Boolean(
    rig &&
      props.rigSelection?.kind === "bone" &&
      ikOwnedBones(rig).has(props.rigSelection.id),
  );
  const present = Boolean(
    key &&
      runtime.current &&
      hasTimelineObject(runtime.current, clip.sheetId, key),
  );
  return (
    <>
      {createPortal(
        <>
          {
            <Button
              size="xs"
              variant="ghost"
              data-tour="timeline-add-selection"
              disabled={
                !(isImportedClip(clip)
                  ? props.componentSelection
                  : (rigTarget ?? selection)) ||
                rigTargetBlocked ||
                !runtime.current
              }
              title={
                rigTargetBlocked
                  ? t("rig.ikOwned")
                  : (props.componentSelection?.name ??
                    rigTarget?.name ??
                    selection?.name ??
                    t("animation.selectInstance"))
              }
              onClick={() => {
                try {
                  if (!runtime.current) return;
                  if (isImportedClip(draft.current)) {
                    if (!props.componentSelection) return;
                    draft.current = addImportedComponent(
                      runtime.current,
                      draft.current,
                      props.componentSelection,
                      resolveComponent,
                    );
                  } else if (rig && props.rigSelection) {
                    draft.current = addRigTargetToTimeline(
                      runtime.current,
                      draft.current,
                      rig,
                      props.rigSelection,
                    );
                  } else {
                    if (!selection) return;
                    draft.current = addInstanceToTimeline(
                      runtime.current,
                      draft.current,
                      selection,
                      (id) =>
                        latest.current.instances.find((i) => i.id === id)
                          ?.transform,
                      clipsOf,
                      pathsOf,
                    );
                  }
                  viewRef.current?.refreshLabels();
                  showSelection(true);
                  preview();
                  refresh((v) => v + 1);
                } catch (error) {
                  setError(String(error));
                }
              }}
            >
              {t(
                present ? "animation.showSelection" : "animation.addSelection",
              )}
            </Button>
          }
          {(rig || importedBones.length > 0) && (
            <>
              <Button
                size="xs"
                data-tour="auto-key"
                variant={autoKey ? "primary" : "ghost"}
                aria-pressed={autoKey}
                title={t("animation.autoKeyHint")}
                onClick={() => setAutoKey((value) => !value)}
              >
                {t("animation.autoKey")}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                data-tour="insert-pose"
                disabled={!posing || !runtime.current}
                title={t(
                  posing
                    ? "animation.insertPoseHint"
                    : "animation.insertPoseNeedsPose",
                )}
                onClick={() => {
                  if (!rig) keyImported(importedBones, importedPose);
                  else if (props.rigPose)
                    keyRig(keyableRigTargets(rig), props.rigPose);
                }}
              >
                {t("animation.insertPose")}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                disabled={!posing}
                title={t("animation.copyPoseHint")}
                onClick={() => {
                  if (rig) copiedPose = structuredClone(props.rigPose!);
                  else
                    copiedImportedPose = copyImportedPose(
                      importedBones,
                      importedPose,
                    );
                  refresh((v) => v + 1);
                }}
              >
                {t("animation.copyPose")}
              </Button>
              {([false, true] as const).map((mirrored) => (
                <Button
                  key={String(mirrored)}
                  size="xs"
                  variant="ghost"
                  disabled={!posing || !(rig ? copiedPose : copiedImportedPose)}
                  title={t(
                    mirrored
                      ? "animation.pasteMirroredHint"
                      : "animation.pastePoseHint",
                  )}
                  onClick={() => {
                    if (!rig) return pasteImported(mirrored);
                    if (!copiedPose || !props.rigPose) return;
                    const source = mirrored
                      ? mirrorRigPose(rig, copiedPose)
                      : copiedPose;
                    // Only targets that still exist and can be keyed apply.
                    const targets = keyableRigTargets(rig).filter((target) =>
                      target.kind === "bone"
                        ? source.rotations[target.id]
                        : source.controls[target.id],
                    );
                    const pose = structuredClone(props.rigPose);
                    for (const target of targets)
                      if (target.kind === "bone")
                        pose.rotations[target.id] =
                          source.rotations[target.id]!;
                      else
                        pose.controls[target.id] = source.controls[target.id]!;
                    props.onRigPose?.(pose);
                    if (autoKey && targets.length) keyRig(targets, pose);
                  }}
                >
                  {t(
                    mirrored
                      ? "animation.pasteMirrored"
                      : "animation.pastePose",
                  )}
                </Button>
              ))}
            </>
          )}
          <Button
            size="xs"
            variant="ghost"
            data-tour="animation-save"
            aria-label={t("animation.save")}
            title={t("animation.save")}
            disabled={!dirty}
            onClick={() => {
              try {
                onSave(
                  isImportedClip(draft.current)
                    ? clipSnapshot(draft.current, runtime.current!)
                    : instanceClipSnapshot(draft.current, runtime.current!),
                );
                setError("");
              } catch (error) {
                setError(String(error));
              }
            }}
          >
            <Icon name="save" className="icon icon-16" />
          </Button>
          <Button
            size="xs"
            variant="ghost"
            aria-label={t("animation.discard")}
            title={t("animation.discard")}
            disabled={!dirty}
            onClick={onDiscard}
          >
            <Icon name="undo-2" className="icon icon-16" />
          </Button>
          <Button
            size="xs"
            variant="ghost"
            aria-label={t("imported.rest")}
            title={t("imported.rest")}
            onClick={() => {
              runtime.current?.player.pause();
              if (isImportedClip(clip)) props.onComponentMode?.("base");
              restore();
            }}
          >
            <Icon name="rotate-ccw" className="icon icon-16" />
          </Button>
          {dirty && (
            <span
              className="animation-dirty-indicator"
              title={t("animation.dirty")}
              aria-label={t("animation.dirty")}
            >
              ●
            </span>
          )}
        </>,
        toolbar,
      )}
      {error && (
        <p role="alert" className="animation-error">
          {error}
        </p>
      )}
      <div ref={host} className="animation-view" data-tour="timeline" />
    </>
  );
}
