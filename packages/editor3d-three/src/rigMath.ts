import { Matrix4, Quaternion, Vector3 } from "three";
import {
  identityTransform,
  type AssemblyAsset,
  type Rig,
  type Transform,
} from "@k511/core";
import {
  matrixForTransform,
  representableTransform,
} from "./assemblyComposition";

export type RigPose = {
  rotations: Record<string, Transform["rotation"]>;
  controls: Record<string, Transform["position"]>;
};
export const emptyRigPose = (): RigPose => ({ rotations: {}, controls: {} });
/** `part` marks a click on a bone's tip, used when editing the skeleton. */
export type RigSelection = {
  kind: "bone" | "control";
  id: string;
  part?: "tip";
};
export interface ChainFeedback {
  id: string;
  reachable: boolean;
  distance: number;
  minimum: number;
  maximum: number;
  end: [number, number, number];
}
export interface RigEvaluation {
  bones: Map<string, Matrix4>;
  controls: Map<string, Vector3>;
  feedback: ChainFeedback[];
}
const yAxis = new Vector3(0, 1, 0);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const unit = (v: Vector3, fallback: Vector3) =>
  v.lengthSq() > 1e-16 ? v.normalize() : fallback.clone().normalize();

/** Recomputes from rest on every call: no dependency on previous frames or mutable scene objects. */
export function evaluateRig(
  rig: Rig,
  pose = emptyRigPose(),
  solve = true,
): RigEvaluation {
  const bones = new Map<string, Matrix4>();
  const writers = new Set(
    solve
      ? rig.chains
          .filter((c) => c.mode === "ik")
          .flatMap((c) => [c.rootBoneId, c.midBoneId])
      : [],
  );
  const local = new Map(
    rig.bones.map((b) => {
      const rest = clone(b.rest);
      if (pose.rotations[b.id] && !writers.has(b.id))
        rest.rotation = new Quaternion()
          .fromArray(rest.rotation)
          .multiply(new Quaternion().fromArray(pose.rotations[b.id]))
          .normalize()
          .toArray();
      return [b.id, matrixForTransform(rest)] as const;
    }),
  );
  const byId = new Map(rig.bones.map((b) => [b.id, b]));
  const world = (id: string): Matrix4 => {
    if (bones.has(id)) return bones.get(id)!;
    const b = byId.get(id)!;
    const value = b.parentId
      ? world(b.parentId).clone().multiply(local.get(id)!)
      : local.get(id)!.clone();
    bones.set(id, value);
    return value;
  };
  const rebuild = () => {
    bones.clear();
    rig.bones.forEach((b) => world(b.id));
  };
  rebuild();
  const controls = new Map(
    rig.controls.map((c) => [
      c.id,
      new Vector3().fromArray(pose.controls[c.id] ?? c.transform.position),
    ]),
  );
  const feedback: ChainFeedback[] = [];
  const depth = (id: string): number =>
    byId.get(id)!.parentId ? 1 + depth(byId.get(id)!.parentId!) : 0;
  if (solve)
    for (const chain of [...rig.chains]
      .filter((c) => c.mode === "ik")
      .sort(
        (a, b) =>
          depth(a.rootBoneId) - depth(b.rootBoneId) || a.id.localeCompare(b.id),
      )) {
      const root = byId.get(chain.rootBoneId)!,
        mid = byId.get(chain.midBoneId)!;
      const rootWorld = world(root.id).clone(),
        midWorld = world(mid.id).clone();
      const start = new Vector3().setFromMatrixPosition(rootWorld);
      const target = controls.get(chain.targetControlId)!;
      const pole = controls.get(chain.poleControlId)!;
      const l1 = root.length,
        l2 = mid.length;
      const distance = start.distanceTo(target),
        minimum = Math.abs(l1 - l2),
        maximum = l1 + l2;
      const restDirection = yAxis.clone().transformDirection(rootWorld);
      const direction = unit(target.clone().sub(start), restDirection);
      let bend = pole
        .clone()
        .sub(start)
        .addScaledVector(direction, -pole.clone().sub(start).dot(direction));
      if (bend.lengthSq() < 1e-14) {
        // A rest-derived fallback, independent of the previous pose/frame.
        bend = new Vector3(1, 0, 0).transformDirection(rootWorld);
        bend.addScaledVector(direction, -bend.dot(direction));
        if (bend.lengthSq() < 1e-14) {
          bend = new Vector3(0, 0, 1).transformDirection(rootWorld);
          bend.addScaledVector(direction, -bend.dot(direction));
        }
      }
      bend.normalize();
      const d = Math.min(maximum, Math.max(minimum, distance));
      let elbow: Vector3;
      if (d < 1e-10) elbow = start.clone().addScaledVector(bend, l1);
      else {
        const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
        elbow = start
          .clone()
          .addScaledVector(direction, along)
          .addScaledVector(
            bend,
            Math.sqrt(Math.max(0, l1 * l1 - along * along)),
          );
      }
      const end = start.clone().addScaledVector(direction, d);
      const orient = (matrix: Matrix4, origin: Vector3, tip: Vector3) => {
        const q = new Quaternion().setFromRotationMatrix(matrix);
        const currentDirection = yAxis.clone().applyQuaternion(q);
        q.premultiply(
          new Quaternion().setFromUnitVectors(
            currentDirection,
            unit(tip.clone().sub(origin), currentDirection),
          ),
        ).normalize();
        return new Matrix4().compose(origin, q, new Vector3(1, 1, 1));
      };
      const nextRoot = orient(rootWorld, start, elbow);
      const nextMid = orient(midWorld, elbow, end);
      local.set(
        root.id,
        (root.parentId
          ? world(root.parentId).clone().invert()
          : new Matrix4()
        ).multiply(nextRoot),
      );
      local.set(mid.id, nextRoot.clone().invert().multiply(nextMid));
      rebuild();
      feedback.push({
        id: chain.id,
        reachable: distance >= minimum - 1e-7 && distance <= maximum + 1e-7,
        distance,
        minimum,
        maximum,
        end: end.toArray(),
      });
    }
  return { bones, controls, feedback };
}
export function nodeRestMatrices(asset: AssemblyAsset): Map<string, Matrix4> {
  const result = new Map<string, Matrix4>();
  const get = (id: string): Matrix4 => {
    if (result.has(id)) return result.get(id)!;
    const n = asset.nodes.find((n) => n.id === id);
    if (!n) throw new Error("Missing piece");
    const m = (n.parentId ? get(n.parentId).clone() : new Matrix4()).multiply(
      matrixForTransform(n.transform),
    );
    result.set(id, m);
    return m;
  };
  asset.nodes.forEach((n) => get(n.id));
  return result;
}
/** Keeps semantic parenting intact, but supplies world-in-rig transforms for bound pieces. */
export function rigPieceMatrices(
  asset: AssemblyAsset,
  pose = emptyRigPose(),
  solve = true,
): Map<string, Matrix4> {
  const evaluation = asset.rig ? evaluateRig(asset.rig, pose, solve) : null;
  const bound = new Map(
    asset.rig?.bindings.map((b) => [
      b.target.kind === "node" ? b.target.id : "",
      b,
    ]) ?? [],
  );
  const result = new Map<string, Matrix4>();
  const get = (id: string): Matrix4 => {
    if (result.has(id)) return result.get(id)!;
    const node = asset.nodes.find((n) => n.id === id)!;
    const binding = bound.get(id);
    const value =
      binding && evaluation
        ? evaluation.bones
            .get(binding.boneId)!
            .clone()
            .multiply(matrixForTransform(binding.offset))
        : (node.parentId ? get(node.parentId).clone() : new Matrix4()).multiply(
            matrixForTransform(node.transform),
          );
    result.set(id, value);
    return value;
  };
  asset.nodes.forEach((n) => get(n.id));
  return result;
}
export function rigPieceLocalTransforms(
  asset: AssemblyAsset,
  pose = emptyRigPose(),
  solve = true,
) {
  const matrices = rigPieceMatrices(asset, pose, solve);
  return new Map(
    asset.nodes.map((n) => [
      n.id,
      representableTransform(
        (n.parentId
          ? matrices.get(n.parentId)!.clone().invert()
          : new Matrix4()
        ).multiply(matrices.get(n.id)!),
      ),
    ]),
  );
}
/** Structural rest edits keep authored pieces stationary by rebasing their offsets. */
export function rebaseRigBindings(asset: AssemblyAsset): AssemblyAsset {
  const next = clone(asset);
  if (!next.rig) return next;
  const rest = evaluateRig(next.rig, emptyRigPose(), false),
    pieces = nodeRestMatrices(next);
  for (const binding of next.rig.bindings) {
    if (binding.target.kind !== "node" || binding.target.occurrenceIds.length)
      throw new Error("Bind direct pieces in their owning assembly");
    const bone = rest.bones.get(binding.boneId),
      piece = pieces.get(binding.target.id);
    if (!bone || !piece)
      throw new Error(
        "Remove dependent bindings before removing their bone or piece",
      );
    binding.offset = representableTransform(
      bone.clone().invert().multiply(piece),
    );
  }
  return next;
}
export function bindRigPiece(
  asset: AssemblyAsset,
  pieceId: string,
  boneId: string | null,
): AssemblyAsset {
  if (!asset.rig) throw new Error("Create a rig first");
  const next = clone(asset),
    rig = next.rig!;
  const oldWorld = rigPieceMatrices(asset, emptyRigPose(), false);
  const piece = next.nodes.find((n) => n.id === pieceId);
  if (!piece) throw new Error("Missing piece");
  piece.transform = representableTransform(
    (piece.parentId
      ? oldWorld.get(piece.parentId)!.clone().invert()
      : new Matrix4()
    ).multiply(oldWorld.get(pieceId)!),
  );
  rig.bindings = rig.bindings.filter(
    (b) => b.target.kind !== "node" || b.target.id !== pieceId,
  );
  if (boneId && rig.skins) {
    // A piece either follows one bone or is deformed by the skeleton.
    rig.skins = rig.skins.filter(
      (s) => s.target.kind !== "node" || s.target.id !== pieceId,
    );
    if (!rig.skins.length) delete rig.skins;
  }
  if (boneId) {
    const bone = evaluateRig(rig, emptyRigPose(), false).bones.get(boneId);
    if (!bone) throw new Error("Missing bone");
    rig.bindings.push({
      target: { kind: "node", occurrenceIds: [], id: pieceId },
      boneId,
      offset: representableTransform(
        bone.clone().invert().multiply(oldWorld.get(pieceId)!),
      ),
    });
  }
  return next;
}
export function reparentRigBone(
  asset: AssemblyAsset,
  id: string,
  parentId: string | null,
): AssemblyAsset {
  if (!asset.rig) throw new Error("Missing rig");
  const next = clone(asset),
    bone = next.rig!.bones.find((b) => b.id === id);
  if (!bone) throw new Error("Missing bone");
  for (let parent = parentId; parent; ) {
    if (parent === id)
      throw new Error("A bone cannot be parented to its descendant");
    const b = asset.rig.bones.find((b) => b.id === parent);
    if (!b) throw new Error("Missing bone parent");
    parent = b.parentId;
  }
  const world = evaluateRig(asset.rig, emptyRigPose(), false).bones;
  bone.rest = representableTransform(
    (parentId ? world.get(parentId)!.clone().invert() : new Matrix4()).multiply(
      world.get(id)!,
    ),
  );
  bone.parentId = parentId;
  return rebaseRigBindings(next);
}
export function boneFromEndpoints(
  id: string,
  name: string,
  origin: Transform["position"],
  end: Transform["position"],
) {
  const direction = new Vector3()
    .fromArray(end)
    .sub(new Vector3().fromArray(origin));
  const length = direction.length();
  if (length < 1e-6) throw new Error("Bone endpoints must be different");
  return {
    id,
    name,
    parentId: null,
    rest: {
      ...identityTransform(),
      position: [...origin] as Transform["position"],
      rotation: new Quaternion()
        .setFromUnitVectors(yAxis, direction.normalize())
        .toArray(),
    },
    length,
  };
}

/** Rest frames in rig space, so bones can be edited like in an armature editor. */
function restFrames(rig: Rig) {
  const world = evaluateRig(rig, emptyRigPose(), false).bones;
  return new Map(
    rig.bones.map((bone) => {
      const origin = new Vector3(),
        rotation = new Quaternion(),
        scale = new Vector3();
      world.get(bone.id)!.decompose(origin, rotation, scale);
      return [bone.id, { origin, rotation, length: bone.length }] as const;
    }),
  );
}
type RestFrame = { origin: Vector3; rotation: Quaternion; length: number };
/** Writes rig-space frames back as parent-relative rest transforms. */
function writeFrames(
  asset: AssemblyAsset,
  frames: Map<string, RestFrame>,
): AssemblyAsset {
  const next = clone(asset);
  const matrix = (f: RestFrame) =>
    new Matrix4().compose(f.origin, f.rotation, new Vector3(1, 1, 1));
  for (const bone of next.rig!.bones) {
    const frame = frames.get(bone.id)!;
    const local = bone.parentId
      ? matrix(frames.get(bone.parentId)!).invert().multiply(matrix(frame))
      : matrix(frame);
    bone.rest = representableTransform(local);
    bone.length = frame.length;
  }
  return rebaseRigBindings(next);
}
const tipOf = (f: RestFrame) =>
  f.origin
    .clone()
    .add(yAxis.clone().applyQuaternion(f.rotation).multiplyScalar(f.length));
function aim(frame: RestFrame, origin: Vector3, tip: Vector3) {
  const direction = tip.clone().sub(origin),
    length = direction.length();
  if (length < 1e-4) throw new Error("Bone endpoints must be different");
  const before = yAxis.clone().applyQuaternion(frame.rotation);
  // The smallest turn from the old direction keeps the bone's roll.
  frame.rotation = new Quaternion()
    .setFromUnitVectors(before, direction.normalize())
    .multiply(frame.rotation)
    .normalize();
  frame.origin = origin.clone();
  frame.length = length;
}
/**
 * Moves one end of a bone in rig space. Every other bone stays where it is,
 * except children connected to a moved tip: their origin follows it and
 * their own tip stays, as when editing an armature. Bound pieces do not move.
 */
export function moveBoneEndpoint(
  asset: AssemblyAsset,
  boneId: string,
  part: "origin" | "tip",
  position: Transform["position"],
): AssemblyAsset {
  if (!asset.rig) throw new Error("Missing rig");
  const frames = restFrames(asset.rig),
    frame = frames.get(boneId);
  if (!frame) throw new Error("Missing bone");
  const target = new Vector3().fromArray(position),
    oldTip = tipOf(frame);
  if (part === "tip") {
    const connected = asset.rig.bones.filter(
      (bone) =>
        bone.parentId === boneId &&
        frames.get(bone.id)!.origin.distanceTo(oldTip) < 1e-6,
    );
    for (const child of connected) {
      const childFrame = frames.get(child.id)!;
      aim(childFrame, target, tipOf(childFrame));
    }
    aim(frame, frame.origin, target);
  } else aim(frame, target, oldTip);
  return writeFrames(asset, frames);
}
/** Puts a bone's origin on its parent's tip; its own tip stays in place. */
export function connectBoneToParent(
  asset: AssemblyAsset,
  boneId: string,
): AssemblyAsset {
  const bone = asset.rig?.bones.find((b) => b.id === boneId);
  if (!bone?.parentId) throw new Error("The bone has no parent");
  const frames = restFrames(asset.rig!);
  return moveBoneEndpoint(
    asset,
    boneId,
    "origin",
    tipOf(frames.get(bone.parentId)!).toArray(),
  );
}
export function mirroredBoneName(name: string): string {
  const match = /^(.*[._ -])([LlRr])$/.exec(name);
  if (!match) return name + ".R";
  const side = match[2]!;
  return match[1]! + ({ L: "R", R: "L", l: "r", r: "l" } as const)[side as "L"];
}
/**
 * Copies a bone and its descendants to the other side of the rig's YZ plane.
 * Names swap their side suffix. Pieces, bindings and IK chains are not copied.
 */
export function mirrorRigBones(
  asset: AssemblyAsset,
  boneId: string,
  newId: (sourceId: string) => string,
): { asset: AssemblyAsset; ids: Map<string, string> } {
  if (!asset.rig?.bones.some((b) => b.id === boneId))
    throw new Error("Missing bone");
  const frames = restFrames(asset.rig),
    next = clone(asset),
    ids = new Map<string, string>();
  const visit = (id: string) => {
    ids.set(id, newId(id));
    asset
      .rig!.bones.filter((b) => b.parentId === id)
      .forEach((b) => visit(b.id));
  };
  visit(boneId);
  const names = new Set(asset.rig.bones.map((b) => b.name));
  for (const [sourceId, id] of ids) {
    const source = asset.rig.bones.find((b) => b.id === sourceId)!,
      frame = frames.get(sourceId)!;
    let name = mirroredBoneName(source.name);
    while (names.has(name)) name += ".copy";
    names.add(name);
    frames.set(id, {
      origin: new Vector3(-frame.origin.x, frame.origin.y, frame.origin.z),
      rotation: new Quaternion(
        frame.rotation.x,
        -frame.rotation.y,
        -frame.rotation.z,
        frame.rotation.w,
      ),
      length: frame.length,
    });
    next.rig!.bones.push({
      ...clone(source),
      id,
      name,
      parentId:
        source.parentId && ids.has(source.parentId)
          ? ids.get(source.parentId)!
          : source.parentId,
    });
  }
  return { asset: writeFrames(next, frames), ids };
}
/** Binds every unbound top-level piece to the bone whose segment is nearest. */
export function autoBindPieces(asset: AssemblyAsset): {
  asset: AssemblyAsset;
  bound: { pieceId: string; boneId: string }[];
} {
  if (!asset.rig?.bones.length) throw new Error("Add a bone first");
  const frames = restFrames(asset.rig),
    pieces = nodeRestMatrices(asset),
    bound: { pieceId: string; boneId: string }[] = [];
  let next = asset;
  for (const piece of asset.nodes) {
    if (
      piece.parentId ||
      asset.rig.bindings.some(
        (b) => b.target.kind === "node" && b.target.id === piece.id,
      ) ||
      asset.rig.skins?.some(
        (s) => s.target.kind === "node" && s.target.id === piece.id,
      )
    )
      continue;
    const position = new Vector3().setFromMatrixPosition(pieces.get(piece.id)!);
    let best: string | undefined,
      distance = Infinity;
    for (const [id, frame] of frames) {
      const tip = tipOf(frame),
        axis = tip.clone().sub(frame.origin);
      const t = Math.min(
        1,
        Math.max(
          0,
          position.clone().sub(frame.origin).dot(axis) / axis.lengthSq(),
        ),
      );
      const d = frame.origin
        .clone()
        .addScaledVector(axis, t)
        .distanceTo(position);
      if (d < distance - 1e-9) {
        distance = d;
        best = id;
      }
    }
    next = bindRigPiece(next, piece.id, best!);
    bound.push({ pieceId: piece.id, boneId: best! });
  }
  return { asset: next, bound };
}

/**
 * The same pose seen in a mirror: each value moves to the bone or control of
 * the other side (matched by name, `.L` and `.R`) and is reflected across the
 * rig's YZ plane. Targets without a partner are reflected in place.
 */
export function mirrorRigPose(rig: Rig, pose: RigPose): RigPose {
  const partner = <T extends { id: string; name: string }>(
    items: readonly T[],
    id: string,
  ) => {
    const item = items.find((entry) => entry.id === id);
    if (!item || !/[._ -][LlRr]$/.test(item.name)) return id;
    const other = mirroredBoneName(item.name);
    return items.find((entry) => entry.name === other)?.id ?? id;
  };
  const next = emptyRigPose();
  for (const [id, q] of Object.entries(pose.rotations))
    next.rotations[partner(rig.bones, id)] = [q[0], -q[1], -q[2], q[3]];
  for (const [id, p] of Object.entries(pose.controls))
    next.controls[partner(rig.controls, id)] = [-p[0], p[1], p[2]];
  return next;
}
