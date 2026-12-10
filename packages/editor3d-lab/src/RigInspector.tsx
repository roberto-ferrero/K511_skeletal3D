import { useEffect, useState } from "react";
import { Button, Input, NumberInput, Select } from "@tmog/react";
import { HierarchyTree, PanelHeader, type HierarchyNode } from "@k511/ds";
import { useTranslation } from "react-i18next";
import {
  identityTransform,
  type AssemblyAsset,
  type Rig,
  type Transform,
} from "@k511/core";
import {
  bindRigPiece,
  bindRigSkin,
  skinnedPieceIds,
  changeTransformComponent,
  displayedTransform,
  emptyRigPose,
  evaluateRig,
  rebaseRigBindings,
  reparentRigBone,
  type RigPose,
  type RigSelection,
  autoBindPieces,
  connectBoneToParent,
  mirrorRigBones,
} from "@k511/three";
import { Vector3 } from "three";

type Bone = Rig["bones"][number];
type Vec3 = Transform["position"];
const copy = <T,>(v: T): T => structuredClone(v);
export function RigInspector({
  asset,
  selectedPieceId,
  selection,
  onSelect,
  pose,
  onPose,
  onChange,
  onPendingChange,
  pending,
  selectionLocked = pending,
  onPieceSelect,
  onExport,
}: {
  asset: AssemblyAsset;
  selectedPieceId: string | null;
  selection: RigSelection | null;
  onSelect(s: RigSelection | null): void;
  pose: RigPose | null;
  onPose(p: RigPose | null): void;
  onChange(asset: AssemblyAsset): void;
  onPendingChange(value: boolean): void;
  pending: boolean;
  /**
   * Whether choosing another bone is blocked. Unsaved keys of the open
   * animation do not block it: several bones can be keyed before saving.
   */
  selectionLocked?: boolean;
  onPieceSelect(id: string): void;
  onExport?(): Promise<void>;
}) {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const [bindingBone, setBindingBone] = useState<string | null>(null);
  const [rootId, setRootId] = useState<string | null>(null);
  const [midId, setMidId] = useState<string | null>(null);
  const rig = asset.rig,
    bone = rig?.bones.find(
      (b) => selection?.kind === "bone" && b.id === selection.id,
    );
  const control = rig?.controls.find(
    (c) => selection?.kind === "control" && c.id === selection.id,
  );
  const run = (operation: () => void) => {
    try {
      operation();
      setError("");
    } catch (e) {
      setError(String(e));
    }
  };
  const change = (next: AssemblyAsset) => {
    onChange(next);
  };
  const modify = (action: (rig: Rig) => void, rebase = false) => {
    const next = copy(asset);
    action(next.rig!);
    change(rebase ? rebaseRigBindings(next) : next);
  };
  const addBone = (parentId: string | null) =>
    run(() => {
      const parent = rig!.bones.find((b) => b.id === parentId);
      const id = "bone-" + crypto.randomUUID();
      let index = rig!.bones.length + 1;
      while (rig!.bones.some((b) => b.name === "Bone " + index)) index++;
      modify((r) =>
        r.bones.push({
          id,
          name: "Bone " + index,
          parentId,
          length: 1,
          rest: {
            ...identityTransform(),
            position: parent ? [0, parent.length, 0] : [0, 0, 0],
          },
        }),
      );
      // Select the new tip so it can be dragged into place right away.
      onSelect({ kind: "bone", id, part: "tip" });
    });
  const tree = (parentId: string | null): HierarchyNode[] =>
    rig!.bones
      .filter((b) => b.parentId === parentId)
      .map((b) => ({
        id: b.id,
        label: b.name,
        icon: "bone",
        children: tree(b.id),
      }));
  const root =
    rig?.bones.find(
      (b) => b.id === (rootId ?? (bone?.parentId ? bone.parentId : bone?.id)),
    ) ?? rig?.bones[0];
  const middle =
    rig?.bones.find((b) => b.id === midId && b.parentId === root?.id) ??
    rig?.bones.find((b) => b.parentId === root?.id);
  const piece = asset.nodes.find((n) => n.id === selectedPieceId);
  const bound = rig?.bindings.find(
    (b) => b.target.kind === "node" && b.target.id === piece?.id,
  );
  const skinned = Boolean(piece && skinnedPieceIds(asset).has(piece.id));
  const chosenBone =
    rig?.bones.find(
      (b) => b.id === (bindingBone ?? bone?.id ?? bound?.boneId),
    ) ?? rig?.bones[0];
  const evaluation = rig
    ? evaluateRig(rig, pose ?? emptyRigPose(), pose !== null)
    : null;
  return (
    <section className="rig-panel" aria-label={t("rig.title")}>
      <PanelHeader
        title={
          t("rig.title") +
          " · " +
          t(rig?.skins?.length ? "rigKind.skinned" : "rigKind.rigid")
        }
        level={3}
      />
      <div className="rig-body">
        {error && <p role="alert">{error}</p>}
        {!rig ? (
          <Button
            size="xs"
            data-tour="rig-create"
            disabled={pending}
            onClick={() =>
              run(() =>
                change({
                  ...asset,
                  rig: {
                    version: 1,
                    bones: [],
                    controls: [],
                    bindings: [],
                    chains: [],
                  },
                }),
              )
            }
          >
            {t("rig.create")}
          </Button>
        ) : (
          <>
            <div className="rig-actions">
              <Button
                size="xs"
                variant="ghost"
                aria-pressed={!pose}
                disabled={pending}
                onClick={() => onPose(null)}
              >
                {t("rig.structure")}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                data-tour="rig-pose"
                aria-pressed={Boolean(pose)}
                disabled={pending || !rig.bones.length}
                onClick={() => onPose(emptyRigPose())}
              >
                {t("rig.pose")}
              </Button>
              {pose && (
                <Button
                  data-tour="rig-reset-pose"
                  size="xs"
                  variant="ghost"
                  onClick={() => onPose(emptyRigPose())}
                >
                  {t("rig.reset")}
                </Button>
              )}
            </div>
            <p className="muted">{t(pose ? "rig.poseHint" : "rig.restHint")}</p>
            <div data-tour="rig-bones">
              <HierarchyTree
                nodes={tree(null)}
                selectedId={bone?.id ?? null}
                onSelect={(id) => {
                  if (!selectionLocked) onSelect({ kind: "bone", id });
                }}
                ariaLabel={t("rig.bones")}
                emptyLabel={t("rig.empty")}
              />
            </div>
            {!pose && (
              <div className="rig-actions">
                <Button
                  size="xs"
                  data-tour="rig-add-root"
                  disabled={pending}
                  onClick={() => addBone(null)}
                >
                  {t("rig.add")}
                </Button>
                <Button
                  size="xs"
                  data-tour="rig-add-child"
                  disabled={!bone || pending}
                  onClick={() => addBone(bone!.id)}
                >
                  {t("rig.addChild")}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!bone || pending}
                  onClick={() =>
                    run(() => {
                      if (
                        rig.bones.some((b) => b.parentId === bone!.id) ||
                        rig.bindings.some((b) => b.boneId === bone!.id) ||
                        rig.chains.some(
                          (c) =>
                            c.rootBoneId === bone!.id ||
                            c.midBoneId === bone!.id,
                        )
                      )
                        throw new Error(t("rig.referenceError"));
                      modify((r) => {
                        r.bones = r.bones.filter((b) => b.id !== bone!.id);
                      });
                      onSelect(null);
                    })
                  }
                >
                  {t("rig.remove")}
                </Button>
              </div>
            )}
            {!pose && (
              <div className="rig-actions">
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!bone?.parentId || pending}
                  title={t("rig.connectHint")}
                  onClick={() =>
                    run(() => change(connectBoneToParent(asset, bone!.id)))
                  }
                >
                  {t("rig.connect")}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!bone || pending}
                  data-tour="rig-mirror"
                  title={t("rig.mirrorHint")}
                  onClick={() =>
                    run(() => {
                      const result = mirrorRigBones(
                        asset,
                        bone!.id,
                        () => "bone-" + crypto.randomUUID(),
                      );
                      change(result.asset);
                      onSelect({ kind: "bone", id: result.ids.get(bone!.id)! });
                    })
                  }
                >
                  {t("rig.mirror")}
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!rig.bones.length || pending}
                  data-tour="rig-bind-loose"
                  title={t("rig.autoBindHint")}
                  onClick={() =>
                    run(() => {
                      const result = autoBindPieces(asset);
                      if (!result.bound.length)
                        throw new Error(t("rig.autoBindNone"));
                      change(result.asset);
                    })
                  }
                >
                  {t("rig.autoBind")}
                </Button>
                {onExport && (
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={!rig.bones.length || pending}
                    title={t("rig.exportHint")}
                    onClick={() =>
                      void onExport().then(
                        () => setError(""),
                        (e) => setError(String(e)),
                      )
                    }
                  >
                    {t("rig.export")}
                  </Button>
                )}
              </div>
            )}
            {bone && !pose && (
              <BoneForm
                key={JSON.stringify(bone)}
                bone={bone}
                asset={asset}
                onPendingChange={onPendingChange}
                onApply={(next) =>
                  run(() => {
                    const changed = reparentRigBone(
                      asset,
                      bone.id,
                      next.parentId,
                    );
                    changed.rig!.bones = changed.rig!.bones.map((b) => {
                      if (b.id === bone.id) return next;
                      if (
                        b.parentId === bone.id &&
                        b.rest.position.every(
                          (v, i) =>
                            Math.abs(v - (i === 1 ? bone.length : 0)) < 1e-7,
                        )
                      )
                        return {
                          ...b,
                          rest: { ...b.rest, position: [0, next.length, 0] },
                        };
                      return b;
                    });
                    change(rebaseRigBindings(changed));
                  })
                }
              />
            )}
            {bone &&
              pose &&
              (rig.chains.some(
                (c) =>
                  c.mode === "ik" &&
                  (c.rootBoneId === bone.id || c.midBoneId === bone.id),
              ) ? (
                <p role="status">{t("rig.ikOwned")}</p>
              ) : (
                <VectorForm
                  tour="pose-rotation"
                  key={bone.id + JSON.stringify(pose.rotations[bone.id])}
                  label={t("rig.poseRotation")}
                  action={t("rig.applyPose")}
                  values={
                    displayedTransform({
                      ...identityTransform(),
                      rotation: pose.rotations[bone.id] ?? [0, 0, 0, 1],
                    }).rotation
                  }
                  onApply={(values) => {
                    let transform = identityTransform();
                    values.forEach((v, i) => {
                      transform = changeTransformComponent(
                        transform,
                        "rotation",
                        i,
                        v,
                      );
                    });
                    onPose({
                      ...pose,
                      rotations: {
                        ...pose.rotations,
                        [bone.id]: transform.rotation,
                      },
                    });
                  }}
                />
              ))}
            {rig.controls.length > 0 && (
              <Select
                label={t("rig.control")}
                data={rig.controls.map((c) => ({ value: c.id, label: c.name }))}
                value={control?.id ?? null}
                allowDeselect={false}
                comboboxProps={{ withinPortal: false }}
                disabled={pending}
                onChange={(id) => {
                  if (id) onSelect({ kind: "control", id });
                }}
              />
            )}
            {control && (
              <VectorForm
                key={
                  control.id +
                  JSON.stringify(
                    pose?.controls[control.id] ?? control.transform.position,
                  )
                }
                onPendingChange={pose ? undefined : onPendingChange}
                label={t("rig.controlPosition")}
                action={t(pose ? "rig.applyPose" : "rig.applyControl")}
                values={
                  pose?.controls[control.id] ?? control.transform.position
                }
                onApply={(values) =>
                  run(() => {
                    if (pose)
                      onPose({
                        ...pose,
                        controls: { ...pose.controls, [control.id]: values },
                      });
                    else
                      modify((r) => {
                        r.controls = r.controls.map((c) =>
                          c.id === control.id
                            ? {
                                ...c,
                                transform: { ...c.transform, position: values },
                              }
                            : c,
                        );
                      });
                  })
                }
              />
            )}
            {!selection && <p className="muted">{t("rig.selectionHint")}</p>}
            {!pose && (
              <fieldset>
                <legend>{t("rig.bindings")}</legend>
                <Select
                  label={t("rig.selectedPiece")}
                  data={asset.nodes.map((n) => ({
                    value: n.id,
                    label: n.name,
                  }))}
                  value={piece?.id ?? null}
                  allowDeselect={false}
                  comboboxProps={{ withinPortal: false }}
                  disabled={pending}
                  onChange={(id) => {
                    if (id) onPieceSelect(id);
                  }}
                />
                <Select
                  label={t("rig.bindingBone")}
                  data={rig.bones.map((b) => ({ value: b.id, label: b.name }))}
                  value={chosenBone?.id ?? null}
                  allowDeselect={false}
                  comboboxProps={{ withinPortal: false }}
                  disabled={pending}
                  onChange={setBindingBone}
                />
                {bound && (
                  <p>{rig.bones.find((b) => b.id === bound.boneId)?.name}</p>
                )}
                <div className="rig-actions">
                  <Button
                    size="xs"
                    disabled={!piece || !chosenBone || pending}
                    onClick={() =>
                      run(() =>
                        change(bindRigPiece(asset, piece!.id, chosenBone!.id)),
                      )
                    }
                  >
                    {t("rig.bind")}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={!bound || pending}
                    onClick={() =>
                      run(() => change(bindRigPiece(asset, piece!.id, null)))
                    }
                  >
                    {t("rig.unbind")}
                  </Button>
                </div>
                <p className="muted">
                  {skinned ? t("rig.skinBound") : t("rig.skinHint")}
                </p>
                <div className="rig-actions">
                  <Button
                    size="xs"
                    data-tour="rig-bind-skin"
                    disabled={!piece || !rig.bones.length || pending}
                    onClick={() =>
                      run(() => change(bindRigSkin(asset, piece!.id, true)))
                    }
                  >
                    {t("rig.bindSkin")}
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={!skinned || pending}
                    onClick={() =>
                      run(() => change(bindRigSkin(asset, piece!.id, false)))
                    }
                  >
                    {t("rig.unbindSkin")}
                  </Button>
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>{t("rig.chains")}</legend>
              {!pose && (
                <>
                  <Select
                    label={t("rig.chainRoot")}
                    data={rig.bones.map((b) => ({
                      value: b.id,
                      label: b.name,
                    }))}
                    value={root?.id ?? null}
                    allowDeselect={false}
                    comboboxProps={{ withinPortal: false }}
                    disabled={pending}
                    onChange={(id) => {
                      setRootId(id);
                      setMidId(null);
                    }}
                  />
                  <Select
                    label={t("rig.chainMid")}
                    data={rig.bones
                      .filter((b) => b.parentId === root?.id)
                      .map((b) => ({ value: b.id, label: b.name }))}
                    value={middle?.id ?? null}
                    allowDeselect={false}
                    comboboxProps={{ withinPortal: false }}
                    disabled={pending}
                    onChange={setMidId}
                  />
                  {!middle && <p className="muted">{t("rig.noChildren")}</p>}
                  <Button
                    size="xs"
                    disabled={!root || !middle || pending}
                    onClick={() =>
                      run(() => {
                        const id = "chain-" + crypto.randomUUID(),
                          targetId = id + "-target",
                          poleId = id + "-pole";
                        const rest = evaluateRig(rig, emptyRigPose(), false);
                        const target = new Vector3(
                          0,
                          middle!.length,
                          0,
                        ).applyMatrix4(rest.bones.get(middle!.id)!);
                        const pole = new Vector3(
                          root!.length,
                          0,
                          0,
                        ).applyMatrix4(rest.bones.get(root!.id)!);
                        modify((r) => {
                          r.controls.push(
                            {
                              id: targetId,
                              name: root!.name + " · Target",
                              transform: {
                                ...identityTransform(),
                                position: target.toArray(),
                              },
                            },
                            {
                              id: poleId,
                              name: root!.name + " · Pole",
                              transform: {
                                ...identityTransform(),
                                position: pole.toArray(),
                              },
                            },
                          );
                          r.chains.push({
                            id,
                            rootBoneId: root!.id,
                            midBoneId: middle!.id,
                            targetControlId: targetId,
                            poleControlId: poleId,
                            mode: "ik",
                          });
                        });
                        onSelect({ kind: "control", id: targetId });
                      })
                    }
                  >
                    {t("rig.addChain")}
                  </Button>
                </>
              )}
              {rig.chains.map((chain) => (
                <div className="rig-chain" key={chain.id}>
                  <p>
                    {rig.bones.find((b) => b.id === chain.rootBoneId)?.name} →{" "}
                    {rig.bones.find((b) => b.id === chain.midBoneId)?.name}
                  </p>
                  <div className="rig-actions">
                    {(["fk", "ik"] as const).map((mode) => (
                      <Button
                        key={mode}
                        size="xs"
                        aria-pressed={chain.mode === mode}
                        disabled={pending}
                        variant="ghost"
                        onClick={() =>
                          run(() =>
                            modify((r) => {
                              r.chains = r.chains.map((c) =>
                                c.id === chain.id ? { ...c, mode } : c,
                              );
                            }),
                          )
                        }
                      >
                        {mode.toUpperCase()}
                      </Button>
                    ))}
                    {!pose && (
                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={pending}
                        onClick={() =>
                          run(() =>
                            modify((r) => {
                              r.chains = r.chains.filter(
                                (c) => c.id !== chain.id,
                              );
                              r.controls = r.controls.filter(
                                (c) =>
                                  c.id !== chain.targetControlId &&
                                  c.id !== chain.poleControlId,
                              );
                            }),
                          )
                        }
                      >
                        {t("rig.removeChain")}
                      </Button>
                    )}
                  </div>
                  {pose &&
                    evaluation?.feedback
                      .filter((f) => f.id === chain.id)
                      .map((f) => (
                        <p key={f.id} role="status">
                          {t(f.reachable ? "rig.reachable" : "rig.clamped")} ·{" "}
                          {t("rig.reach", {
                            distance: f.distance.toFixed(3),
                            minimum: f.minimum.toFixed(3),
                            maximum: f.maximum.toFixed(3),
                          })}
                        </p>
                      ))}
                </div>
              ))}
            </fieldset>
            {pose && <p className="muted">{t("rig.previewOnly")}</p>}
          </>
        )}
      </div>
    </section>
  );
}
function VectorInputs({
  label,
  values,
  onChange,
  tour,
}: {
  label: string;
  values: Vec3;
  onChange(v: Vec3): void;
  /** Tutorial marker prefix: each field gets `<tour>-x|y|z`. */
  tour?: string;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="rig-vector">
        {["X", "Y", "Z"].map((axis, i) => (
          <NumberInput
            key={axis}
            label={axis}
            aria-label={label + " " + axis}
            data-tour={tour ? tour + "-" + axis.toLowerCase() : undefined}
            value={Number.isFinite(values[i]) ? values[i] : ""}
            decimalScale={5}
            step={0.1}
            hideControls
            onChange={(n) => {
              const next = [...values] as Vec3;
              next[i] = typeof n === "number" ? n : NaN;
              onChange(next);
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}
export function VectorForm({
  label,
  values,
  action,
  onPendingChange,
  onApply,
  tour,
}: {
  tour?: string;
  label: string;
  values: Vec3;
  action: string;
  onApply(v: Vec3): void;
  onPendingChange?(pending: boolean): void;
}) {
  const [draft, setDraft] = useState<Vec3>(values);
  const dirty = JSON.stringify(draft) !== JSON.stringify(values);
  useEffect(() => {
    onPendingChange?.(dirty);
    return () => onPendingChange?.(false);
  }, [dirty, onPendingChange]);
  return (
    <form
      className="rig-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.every(Number.isFinite)) onApply(draft);
      }}
    >
      <VectorInputs
        label={label}
        values={draft}
        onChange={setDraft}
        tour={tour}
      />
      <Button
        type="submit"
        size="xs"
        data-tour={tour ? tour + "-apply" : undefined}
        disabled={!draft.every(Number.isFinite)}
      >
        {action}
      </Button>
    </form>
  );
}
function BoneForm({
  bone,
  asset,
  onApply,
  onPendingChange,
}: {
  bone: Bone;
  asset: AssemblyAsset;
  onApply(b: Bone): void;
  onPendingChange(v: boolean): void;
}) {
  const { t } = useTranslation(),
    [draft, setDraft] = useState(copy(bone));
  const [parentError, setParentError] = useState("");
  const [angles, setAngles] = useState<Vec3>(
    displayedTransform(bone.rest).rotation,
  );
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(bone) ||
    JSON.stringify(angles) !==
      JSON.stringify(displayedTransform(bone.rest).rotation);
  useEffect(() => {
    onPendingChange(dirty);
    return () => onPendingChange(false);
  }, [dirty, onPendingChange]);
  const values = displayedTransform(draft.rest);
  return (
    <form
      className="rig-form"
      onSubmit={(e) => {
        e.preventDefault();
        let rest = draft.rest;
        angles.forEach((n, i) => {
          rest = changeTransformComponent(rest, "rotation", i, n);
        });
        onApply({ ...draft, rest });
      }}
    >
      <Input
        data-tour="bone-name"
        label={t("rig.name")}
        value={draft.name}
        onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
      />
      <Select
        label={t("rig.parent")}
        data={[
          { value: "", label: t("rig.root") },
          ...asset
            .rig!.bones.filter((b) => b.id !== bone.id)
            .map((b) => ({ value: b.id, label: b.name })),
        ]}
        value={draft.parentId ?? ""}
        allowDeselect={false}
        comboboxProps={{ withinPortal: false }}
        onChange={(id) => {
          try {
            const changed = reparentRigBone(
              {
                ...asset,
                rig: {
                  ...asset.rig!,
                  bones: asset.rig!.bones.map((b) =>
                    b.id === bone.id ? draft : b,
                  ),
                },
              },
              bone.id,
              id || null,
            );
            const next = changed.rig!.bones.find((b) => b.id === bone.id)!;
            setDraft(next);
            setAngles(displayedTransform(next.rest).rotation);
            setParentError("");
          } catch (error) {
            setParentError(String(error));
          }
        }}
      />
      {parentError && <p role="alert">{parentError}</p>}
      <VectorInputs
        tour="bone-origin"
        label={t("rig.origin")}
        values={values.position}
        onChange={(v) =>
          setDraft({ ...draft, rest: { ...draft.rest, position: v } })
        }
      />
      <VectorInputs
        tour="bone-rotation"
        label={t("rig.rotation")}
        values={angles}
        onChange={setAngles}
      />
      <NumberInput
        data-tour="bone-length"
        label={t("rig.length")}
        value={Number.isFinite(draft.length) ? draft.length : ""}
        min={0.000001}
        step={0.1}
        onChange={(n) =>
          setDraft({ ...draft, length: typeof n === "number" ? n : NaN })
        }
      />
      <div className="rig-actions">
        <Button
          size="xs"
          type="submit"
          data-tour="bone-apply"
          disabled={
            !dirty ||
            !draft.name.trim() ||
            !Number.isFinite(draft.length) ||
            draft.length < 1e-6 ||
            !draft.rest.position.every(Number.isFinite) ||
            !angles.every(Number.isFinite)
          }
        >
          {t("rig.apply")}
        </Button>
        <Button
          size="xs"
          variant="ghost"
          disabled={!dirty}
          onClick={() => {
            setDraft(copy(bone));
            setAngles(displayedTransform(bone.rest).rotation);
            setParentError("");
          }}
        >
          {t("rig.cancel")}
        </Button>
      </div>
    </form>
  );
}
