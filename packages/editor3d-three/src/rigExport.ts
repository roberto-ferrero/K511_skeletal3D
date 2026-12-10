import {
  AnimationClip as ThreeClip,
  Bone,
  Float32BufferAttribute,
  Group,
  Mesh,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Matrix4,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
  type KeyframeTrack,
} from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { clipDuration, type AssemblyAsset } from "@k511/core";
import { createInstanceTimeline, sampleInstanceTimeline } from "./instanceClip";
import { threePoseAdapter } from "./index";
import { sampleRigTimeline } from "./rigClip";
import { emptyRigPose, evaluateRig } from "./rigMath";
import { restGeometryOf, skinWeightsOf } from "./rigSkin";

const FPS = 30;
/**
 * Builds a standard node hierarchy for an authored rig: one node per bone,
 * each bound piece under its bone, loose pieces under the root. Clips are
 * baked at 30 fps with IK solved, so any glTF player reproduces the motion
 * without knowing about the editor's controls. Skinned pieces become glTF
 * skins over the bone nodes, with their automatic weights, in the rest pose.
 */
export function buildRigExport(
  asset: AssemblyAsset,
  piece: (nodeId: string) => Object3D | undefined,
): { root: Group; animations: ThreeClip[] } {
  const rig = asset.rig;
  if (!rig) throw new Error("rig.exportNeedsRig");
  const root = new Group();
  root.name = asset.name;
  const bones = new Map<string, Bone>();
  for (const bone of rig.bones) {
    const object = new Bone();
    object.name = bone.name;
    threePoseAdapter.applyTransform(object, bone.rest);
    bones.set(bone.id, object);
  }
  for (const bone of rig.bones)
    (bone.parentId ? bones.get(bone.parentId)! : root).add(bones.get(bone.id)!);
  const loose = new Map<string, Object3D>();
  for (const node of asset.nodes) {
    // Children of a piece travel inside their parent's copy.
    if (node.parentId) continue;
    const source = piece(node.id);
    if (!source) continue;
    const copy = source.clone(true);
    copy.name = node.name;
    const binding = rig.bindings.find(
      (b) => b.target.kind === "node" && b.target.id === node.id,
    );
    if (binding) {
      threePoseAdapter.applyTransform(copy, binding.offset);
      bones.get(binding.boneId)!.add(copy);
    } else {
      threePoseAdapter.applyTransform(copy, node.transform);
      root.add(copy);
      loose.set(node.id, copy);
    }
  }
  skinExport(
    root,
    rig.bones.map((bone) => bones.get(bone.id)!),
  );
  const animations = asset.clips.map((clip) => {
    const rest = (id: string) =>
      asset.nodes.find((node) => node.id === id)?.transform;
    const timeline = createInstanceTimeline(clip, rest);
    try {
      const duration = clipDuration(clip),
        frames = Math.max(1, Math.ceil(duration * FPS));
      const times: number[] = [];
      const bonePositions = new Map<string, number[]>(),
        boneRotations = new Map<string, number[]>();
      const nodeValues = new Map<
        string,
        { position: number[]; rotation: number[]; scale: number[] }
      >();
      const position = new Vector3(),
        rotation = new Quaternion(),
        scale = new Vector3();
      for (let frame = 0; frame <= frames; frame++) {
        const time = Math.min(duration, frame / FPS);
        times.push(time);
        timeline.getPlayer(clip.sheetId).seek(time);
        const world = evaluateRig(
          rig,
          { ...emptyRigPose(), ...sampleRigTimeline(timeline, clip, time) },
          true,
        ).bones;
        for (const bone of rig.bones) {
          const local = bone.parentId
            ? new Matrix4()
                .copy(world.get(bone.parentId)!)
                .invert()
                .multiply(world.get(bone.id)!)
            : world.get(bone.id)!;
          local.decompose(position, rotation, scale);
          if (!bonePositions.has(bone.id)) {
            bonePositions.set(bone.id, []);
            boneRotations.set(bone.id, []);
          }
          bonePositions.get(bone.id)!.push(...position.toArray());
          boneRotations.get(bone.id)!.push(...rotation.toArray());
        }
        for (const pose of sampleInstanceTimeline(timeline, clip, rest)) {
          if (!loose.has(pose.instanceId)) continue;
          let values = nodeValues.get(pose.instanceId);
          if (!values)
            nodeValues.set(
              pose.instanceId,
              (values = { position: [], rotation: [], scale: [] }),
            );
          values.position.push(...pose.transform.position);
          values.rotation.push(...pose.transform.rotation);
          values.scale.push(...pose.transform.scale);
        }
      }
      const tracks: KeyframeTrack[] = [];
      for (const bone of rig.bones) {
        const id = bones.get(bone.id)!.uuid;
        tracks.push(
          new VectorKeyframeTrack(
            id + ".position",
            times,
            bonePositions.get(bone.id)!,
          ),
          new QuaternionKeyframeTrack(
            id + ".quaternion",
            times,
            boneRotations.get(bone.id)!,
          ),
        );
      }
      for (const [nodeId, values] of nodeValues) {
        if (values.position.length !== times.length * 3) continue;
        const id = loose.get(nodeId)!.uuid;
        tracks.push(
          new VectorKeyframeTrack(id + ".position", times, values.position),
          new QuaternionKeyframeTrack(
            id + ".quaternion",
            times,
            values.rotation,
          ),
          new VectorKeyframeTrack(id + ".scale", times, values.scale),
        );
      }
      return new ThreeClip(clip.name, duration, tracks);
    } finally {
      timeline.dispose();
    }
  });
  return { root, animations };
}
export async function exportRigGlb(
  asset: AssemblyAsset,
  piece: (nodeId: string) => Object3D | undefined,
): Promise<Uint8Array> {
  const { root, animations } = buildRigExport(asset, piece);
  const result = await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations,
    onlyVisible: false,
  });
  if (!(result instanceof ArrayBuffer)) throw new Error("rig.exportFailed");
  return new Uint8Array(result);
}

/** Replaces each skinned piece's meshes by glTF skins bound at rest. */
function skinExport(root: Group, joints: Bone[]) {
  const targets: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh && skinWeightsOf(object.geometry))
      targets.push(object);
  });
  if (!targets.length) return;
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(joints);
  for (const mesh of targets) {
    const weights = skinWeightsOf(mesh.geometry)!;
    const geometry = restGeometryOf(mesh.geometry).clone();
    geometry.setAttribute(
      "skinIndex",
      new Uint16BufferAttribute(weights.joints, 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new Float32BufferAttribute(weights.weights, 4),
    );
    const skinned = new SkinnedMesh(geometry, mesh.material);
    skinned.name = mesh.name;
    skinned.position.copy(mesh.position);
    skinned.quaternion.copy(mesh.quaternion);
    skinned.scale.copy(mesh.scale);
    const parent = mesh.parent!;
    parent.add(skinned);
    parent.remove(mesh);
    skinned.updateMatrixWorld(true);
    skinned.bind(skeleton, skinned.matrixWorld);
  }
}
