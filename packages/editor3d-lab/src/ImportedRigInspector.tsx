import { useSyncExternalStore } from "react";
import { Button } from "@tmog/react";
import { HierarchyTree, PanelHeader, type HierarchyNode } from "@k511/ds";
import { useTranslation } from "react-i18next";
import { type ImportedComponentOverride, type Transform } from "@k511/core";
import {
  changeTransformComponent,
  displayedTransform,
  type ImportedComponent,
} from "@k511/three";
import { VectorForm } from "./RigInspector";
import type {
  ComponentAnimationController,
  ComponentAnimationSnapshot,
  ComponentEditMode,
} from "./importedComponentEditing";

const empty: ComponentAnimationSnapshot = { poses: new Map() };
const subscribeEmpty = () => () => {};

/**
 * The Rig panel for a skeleton that came in a GLB: the same Skeleton/Pose
 * modes, bone tree and FK rotation as a rig built in the editor. Skeleton
 * edits the bones' rest (an override saved with the asset); Pose poses them
 * over the open animation, keyed when Auto-key is on.
 */
export function ImportedRigInspector({
  components,
  selectedId,
  onSelect,
  mode,
  onMode,
  controller,
  onBaseChange,
}: {
  components: readonly ImportedComponent[];
  selectedId: string | null;
  onSelect(id: string): void;
  mode: ComponentEditMode;
  onMode(mode: ComponentEditMode): void;
  controller: ComponentAnimationController | null;
  onBaseChange(patch: Omit<ImportedComponentOverride, "nodePath">): void;
}) {
  const { t } = useTranslation();
  const snapshot = useSyncExternalStore(
    controller?.subscribe ?? subscribeEmpty,
    controller?.getSnapshot ?? (() => empty),
  );
  const bones = components.filter((c) => c.kind === "bone");
  const byId = new Map(components.map((c) => [c.id, c]));
  /** The nearest bone above a component, skipping groups between them. */
  const boneParent = (component: ImportedComponent) => {
    let parent = component.parentId ? byId.get(component.parentId) : undefined;
    while (parent && parent.kind !== "bone")
      parent = parent.parentId ? byId.get(parent.parentId) : undefined;
    return parent?.id ?? null;
  };
  const tree = (parentId: string | null): HierarchyNode[] =>
    bones
      .filter((bone) => boneParent(bone) === parentId)
      .map((bone) => ({
        id: bone.id,
        label: bone.name,
        icon: "bone-skin",
        children: tree(bone.id),
      }));
  const bone = bones.find((b) => b.id === selectedId) ?? null;
  const posing = mode === "animation";
  const transform =
    bone &&
    (posing ? (snapshot.poses.get(bone.id) ?? bone.transform) : bone.transform);
  const values = transform ? displayedTransform(transform) : null;
  function apply(next: Transform, channel: keyof Transform) {
    if (!bone) return;
    if (posing) controller?.edit(bone, channel, next);
    else onBaseChange({ transform: next });
  }
  return (
    <section
      className="rig-panel"
      aria-label={t("rig.title")}
      data-imported-rig
    >
      <PanelHeader
        title={t("rig.title") + " · " + t("rigKind.skinned")}
        level={3}
      />
      <div className="rig-body">
        <div className="rig-actions">
          <Button
            size="xs"
            variant="ghost"
            aria-pressed={!posing}
            onClick={() => onMode("base")}
          >
            {t("rig.structure")}
          </Button>
          <Button
            size="xs"
            variant="ghost"
            data-tour="rig-pose"
            aria-pressed={posing}
            onClick={() => onMode("animation")}
          >
            {t("rig.pose")}
          </Button>
          {posing && (
            <Button
              size="xs"
              variant="ghost"
              disabled={!controller}
              onClick={() => controller?.resetPose()}
            >
              {t("rig.reset")}
            </Button>
          )}
        </div>
        <p className="muted">
          {t(posing ? "rig.importedPoseHint" : "rig.importedRestHint")}
        </p>
        {posing && !controller && <p>{t("components.noClip")}</p>}
        <div data-tour="rig-bones">
          <HierarchyTree
            nodes={tree(null)}
            selectedId={bone?.id ?? null}
            onSelect={(id) => {
              if (id) onSelect(id);
            }}
            ariaLabel={t("rig.bones")}
            emptyLabel={t("rig.empty")}
          />
        </div>
        {bone && transform && values && (!posing || controller) ? (
          <>
            <VectorForm
              tour="pose-rotation"
              key={bone.id + mode + JSON.stringify(transform.rotation)}
              label={t(posing ? "rig.poseRotation" : "rig.rotation")}
              action={t(posing ? "rig.applyPose" : "rig.apply")}
              values={values.rotation}
              onApply={(angles) => {
                let next = { ...transform };
                angles.forEach((v, i) => {
                  next = changeTransformComponent(next, "rotation", i, v);
                });
                apply(next, "rotation");
              }}
            />
            {!boneParent(bone) && (
              <VectorForm
                tour="pose-position"
                key={bone.id + mode + JSON.stringify(transform.position)}
                label={t("rig.importedPosition")}
                action={t("rig.applyPosition")}
                values={values.position}
                onApply={(position) =>
                  apply({ ...transform, position }, "position")
                }
              />
            )}
          </>
        ) : (
          !bone && <p className="muted">{t("rig.selectionHint")}</p>
        )}
      </div>
    </section>
  );
}
export const importedHasBones = (components: readonly ImportedComponent[]) =>
  components.some((c) => c.kind === "bone");
