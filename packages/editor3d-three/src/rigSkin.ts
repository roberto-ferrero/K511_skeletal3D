import {
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  Object3D,
  Vector3,
} from "three";
import type { AssemblyAsset, Rig } from "@k511/core";
import {
  bindRigPiece,
  emptyRigPose,
  evaluateRig,
  nodeRestMatrices,
} from "./rigMath";

/** Bone influences per vertex, as in glTF (JOINTS_0 / WEIGHTS_0). */
export const skinInfluences = 4;
/**
 * How fast a bone's influence fades with distance, relative to the nearest
 * bone: (nearest / distance) ^ falloff. Equal distances (at a joint) share
 * the vertex half and half; a bone twice as far keeps about 6 %.
 */
const falloff = 4;
const minimumWeight = 0.02;
/**
 * Distances are softened by a fifth of the typical bone length, so a bend
 * spreads along the limb instead of creasing right at the joint.
 */
const softness = 0.2;

export interface SkinWeights {
  /** Index into `rig.bones`, four per vertex. */
  joints: Uint16Array;
  /** Normalized, four per vertex. */
  weights: Float32Array;
}

/** Ids of the pieces deformed by the skeleton. */
export function skinnedPieceIds(asset: AssemblyAsset): Set<string> {
  return new Set(
    (asset.rig?.skins ?? []).flatMap((skin) =>
      skin.target.kind === "node" && !skin.target.occurrenceIds.length
        ? [skin.target.id]
        : [],
    ),
  );
}

/**
 * Binds a piece to the whole skeleton with automatic weights, or removes
 * the skin binding (`skinned` false). A rigid binding of the piece is
 * replaced: a piece either follows one bone or is deformed by all.
 */
export function bindRigSkin(
  asset: AssemblyAsset,
  pieceId: string,
  skinned: boolean,
): AssemblyAsset {
  if (!asset.rig) throw new Error("Create a rig first");
  if (skinned && !asset.rig.bones.length) throw new Error("Add a bone first");
  if (!asset.nodes.some((n) => n.id === pieceId))
    throw new Error("Missing piece");
  const isPiece = (target: { kind: string; id?: string }) =>
    target.kind === "node" && target.id === pieceId;
  // Unbinding a rigid piece leaves it where its bone had it at rest.
  const next = asset.rig.bindings.some((b) => isPiece(b.target))
      ? bindRigPiece(asset, pieceId, null)
      : structuredClone(asset),
    rig = next.rig!;
  rig.skins = (rig.skins ?? []).filter((s) => !isPiece(s.target));
  if (skinned)
    rig.skins.push({
      target: { kind: "node", occurrenceIds: [], id: pieceId },
    });
  if (!rig.skins.length) delete rig.skins;
  return next;
}

/**
 * Automatic weights: each vertex follows the bones whose segments (origin to
 * tip, at rest) are nearest, blending smoothly where segments meet. Positions
 * are in rig space; the result is deterministic for the same rest skeleton.
 */
export function computeSkinWeights(
  positions: ArrayLike<number>,
  rig: Rig,
): SkinWeights {
  const rest = evaluateRig(rig, emptyRigPose(), false).bones;
  const segments = rig.bones.map((bone) => {
    const start = new Vector3().setFromMatrixPosition(rest.get(bone.id)!);
    const end = new Vector3(0, bone.length, 0).applyMatrix4(rest.get(bone.id)!);
    return { start, axis: end.clone().sub(start) };
  });
  const count = Math.floor(positions.length / 3);
  const joints = new Uint16Array(count * skinInfluences);
  const weights = new Float32Array(count * skinInfluences);
  const point = new Vector3(),
    closest = new Vector3();
  const distances = new Float64Array(segments.length);
  const lengths = rig.bones.map((b) => b.length).sort((a, b) => a - b);
  const soft = softness * (lengths[Math.floor(lengths.length / 2)] ?? 1);
  const epsilon = 1e-4;
  for (let v = 0; v < count; v++) {
    point.set(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]);
    let nearest = Infinity;
    segments.forEach(({ start, axis }, i) => {
      const lengthSq = axis.lengthSq();
      const t =
        lengthSq > 1e-12
          ? Math.min(
              1,
              Math.max(0, point.clone().sub(start).dot(axis) / lengthSq),
            )
          : 0;
      closest.copy(start).addScaledVector(axis, t);
      distances[i] = Math.hypot(closest.distanceTo(point), soft) + epsilon;
      nearest = Math.min(nearest, distances[i]);
    });
    const ranked = segments
      .map((_, i) => ({ i, w: Math.pow(nearest / distances[i], falloff) }))
      .filter((entry) => entry.w >= minimumWeight)
      .sort((a, b) => b.w - a.w || a.i - b.i)
      .slice(0, skinInfluences);
    const sum = ranked.reduce((total, entry) => total + entry.w, 0) || 1;
    ranked.forEach((entry, k) => {
      joints[v * skinInfluences + k] = entry.i;
      weights[v * skinInfluences + k] = entry.w / sum;
    });
  }
  return { joints, weights };
}

/** Rest geometry of each deformed copy, for exporting the bind pose. */
const restGeometries = new WeakMap<BufferGeometry, BufferGeometry>();
export function restGeometryOf(geometry: BufferGeometry): BufferGeometry {
  return restGeometries.get(geometry) ?? geometry;
}
/** Weights of each deformed copy, for exporting the skin. */
const geometryWeights = new WeakMap<BufferGeometry, SkinWeights>();
export function skinWeightsOf(
  geometry: BufferGeometry,
): SkinWeights | undefined {
  return geometryWeights.get(geometry);
}

/**
 * One mesh deformed on the CPU: its geometry is replaced by a private copy
 * whose positions and normals follow the pose. Picking and bounds keep
 * working on the deformed shape, and the original shared geometry is put
 * back on dispose.
 */
class SkinnedPart {
  private readonly original: BufferGeometry;
  private readonly deformed: BufferGeometry;
  private readonly restPositions: Float32Array;
  private readonly restNormals?: Float32Array;
  readonly weights: SkinWeights;
  constructor(
    readonly mesh: Mesh,
    /** The mesh's rest matrix in rig space. */
    private readonly bind: Matrix4,
    rig: Rig,
  ) {
    this.original = mesh.geometry;
    const position = this.original.getAttribute("position");
    const normal = this.original.getAttribute("normal");
    this.restPositions = Float32Array.from(
      { length: position.count * 3 },
      (_, k) => position.getComponent(Math.floor(k / 3), k % 3),
    );
    this.restNormals = normal
      ? Float32Array.from({ length: normal.count * 3 }, (_, k) =>
          normal.getComponent(Math.floor(k / 3), k % 3),
        )
      : undefined;
    const rigSpace = new Float32Array(this.restPositions.length),
      p = new Vector3();
    for (let v = 0; v < position.count; v++) {
      p.fromArray(this.restPositions, v * 3).applyMatrix4(bind);
      p.toArray(rigSpace, v * 3);
    }
    this.weights = computeSkinWeights(rigSpace, rig);
    this.deformed = this.original.clone();
    this.deformed.setAttribute(
      "position",
      new BufferAttribute(this.restPositions.slice(), 3),
    );
    if (this.restNormals)
      this.deformed.setAttribute(
        "normal",
        new BufferAttribute(this.restNormals.slice(), 3),
      );
    restGeometries.set(this.deformed, this.original);
    geometryWeights.set(this.deformed, this.weights);
    mesh.geometry = this.deformed;
  }
  get attached() {
    return this.mesh.geometry === this.deformed;
  }
  /** `skin` holds bone pose × inverse bone rest, in rig space, per bone. */
  pose(skin: Matrix4[] | null) {
    const position = this.deformed.getAttribute("position") as BufferAttribute;
    const normal = this.deformed.getAttribute("normal") as
      | BufferAttribute
      | undefined;
    if (!skin) {
      (position.array as Float32Array).set(this.restPositions);
      if (normal && this.restNormals)
        (normal.array as Float32Array).set(this.restNormals);
    } else {
      const inverse = this.bind.clone().invert();
      // Per bone: mesh space → rig space → bone pose → back to mesh space.
      const local = skin.map((m) =>
        inverse.clone().multiply(m).multiply(this.bind),
      );
      const normalMatrices = local.map((m) => new Matrix3().getNormalMatrix(m));
      const out = position.array as Float32Array,
        outNormal = normal?.array as Float32Array | undefined;
      const rest = new Vector3(),
        sum = new Vector3(),
        term = new Vector3();
      const { joints, weights } = this.weights;
      for (let v = 0; v < position.count; v++) {
        rest.fromArray(this.restPositions, v * 3);
        sum.set(0, 0, 0);
        for (let k = 0; k < skinInfluences; k++) {
          const w = weights[v * skinInfluences + k];
          if (!w) continue;
          term
            .copy(rest)
            .applyMatrix4(local[joints[v * skinInfluences + k]])
            .multiplyScalar(w);
          sum.add(term);
        }
        sum.toArray(out, v * 3);
        if (outNormal && this.restNormals) {
          rest.fromArray(this.restNormals, v * 3);
          sum.set(0, 0, 0);
          for (let k = 0; k < skinInfluences; k++) {
            const w = weights[v * skinInfluences + k];
            if (!w) continue;
            term
              .copy(rest)
              .applyMatrix3(normalMatrices[joints[v * skinInfluences + k]])
              .multiplyScalar(w);
            sum.add(term);
          }
          sum.normalize().toArray(outNormal, v * 3);
        }
      }
    }
    position.needsUpdate = true;
    if (normal) normal.needsUpdate = true;
    this.deformed.computeBoundingBox();
    this.deformed.computeBoundingSphere();
  }
  dispose() {
    if (this.attached) this.mesh.geometry = this.original;
    this.deformed.dispose();
  }
}

/**
 * The skinned pieces of one rig occurrence. `sync` (re)builds them when the
 * skeleton, the skin bindings or the rendered pieces change; `pose` deforms
 * them from an evaluated skeleton.
 */
export class RigSkins {
  private parts: SkinnedPart[] = [];
  private signature = "";
  private placements: (Object3D | undefined)[] = [];
  sync(
    asset: AssemblyAsset,
    placement: (nodeId: string) => Object3D | undefined,
  ) {
    const rig = asset.rig;
    const ids = rig ? [...skinnedPieceIds(asset)] : [];
    const objects = ids.map((id) => placement(id));
    const signature = JSON.stringify([
      rig?.bones,
      ids,
      asset.nodes.filter((n) => ids.includes(n.id)).map((n) => n.transform),
    ]);
    const stale =
      signature !== this.signature ||
      objects.some((object, i) => object !== this.placements[i]) ||
      this.parts.some((part) => !part.attached);
    if (!stale) return;
    this.dispose();
    this.signature = signature;
    this.placements = objects;
    if (!rig || !ids.length) return;
    const rest = nodeRestMatrices(asset);
    // Child pieces have their own placement: they are not part of the skin.
    const pieces = new Set(
      asset.nodes.map((n) => placement(n.id)).filter(Boolean),
    );
    ids.forEach((id, i) => {
      const object = objects[i];
      if (!object) return;
      object.updateWorldMatrix(true, true);
      const toPiece = object.matrixWorld.clone().invert();
      const visit = (child: Object3D) => {
        if (child !== object && pieces.has(child)) return;
        if (child instanceof Mesh && child.geometry.getAttribute("position")) {
          const bind = rest
            .get(id)!
            .clone()
            .multiply(toPiece.clone().multiply(child.matrixWorld));
          this.parts.push(new SkinnedPart(child, bind, rig));
        }
        child.children.forEach(visit);
      };
      visit(object);
    });
  }
  /** Bone pose matrices in rig space, keyed by bone id; null is the rest. */
  pose(asset: AssemblyAsset, bones: Map<string, Matrix4> | null) {
    if (!this.parts.length) return;
    const rig = asset.rig!;
    let skin: Matrix4[] | null = null;
    if (bones) {
      const rest = evaluateRig(rig, emptyRigPose(), false).bones;
      skin = rig.bones.map((bone) =>
        bones
          .get(bone.id)!
          .clone()
          .multiply(rest.get(bone.id)!.clone().invert()),
      );
    }
    for (const part of this.parts) part.pose(skin);
  }
  get size() {
    return this.parts.length;
  }
  dispose() {
    for (const part of this.parts) part.dispose();
    this.parts = [];
    this.placements = [];
    this.signature = "";
  }
}
