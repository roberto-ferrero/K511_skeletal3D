import {
  registerTransformObject,
  hasTransformChannel,
} from "./transformChannels";
import { hasTimelineObject } from "./instanceClip";
import { importedNodeId, type ImportedComponent } from "./importedComponents";
import { transformSchema, type Transform } from "@k511/core";
import {
  InterpolateDiscrete,
  InterpolateLinear,
  InterpolateSmooth,
  PropertyBinding,
  Quaternion,
  Object3D,
  type Interpolant,
} from "three";
import {
  importedClipSchema,
  type ImportedClip,
  type JsonValue,
} from "@k511/core";
import {
  Timeline411,
  timelineTypes,
  parseTheatreProjectState,
  type TimelineDocument,
  type SerializableMap,
  type TheatreKeyframe,
  timelineEventsObjectKey,
} from "@tmog/timeline411/core";
import type { ImportedNodePose } from "./importedAnimation";

export function importClip(
  root: Object3D,
  index: number,
  resourceId: string,
): ImportedClip {
  const source = root.animations[index];
  if (!source || source.duration <= 0)
    throw new Error("This clip has no positive duration.");
  const paths = new Map<Object3D, number[]>();
  const walk = (node: Object3D, path: number[]) => {
    paths.set(node, path);
    node.children.forEach((child, i) => walk(child, [...path, i]));
  };
  walk(root, []);
  const bindings = new Map<string, ImportedClip["bindings"][number]>();
  const tracks: NonNullable<
    TimelineDocument["sheetsById"][string]["sequence"]
  >["tracksByObject"] = {};
  let id = 0;
  const key = (
    position: number,
    value: number | SerializableMap,
    hold = false,
  ) => ({
    id: "key-" + ++id,
    position,
    value,
    handles: [0, 0, 1, 1] as [number, number, number, number],
    connectedRight: !hold,
    type: hold ? ("hold" as const) : ("bezier" as const),
    ...(position === 0 ? { initial: true } : {}),
  });
  for (const original of source.tracks) {
    const track = original as typeof original & {
      createInterpolant: (() => Interpolant) & {
        isInterpolantFactoryMethodGLTFCubicSpline?: boolean;
      };
    };
    // glTF CUBICSPLINE stores in-tangent, value and out-tangent per key.
    const gltfCubic = Boolean(
      (
        track.createInterpolant as unknown as {
          isInterpolantFactoryMethodGLTFCubicSpline?: boolean;
        }
      ).isInterpolantFactoryMethodGLTFCubicSpline,
    );
    const curved = gltfCubic || track.getInterpolation() === InterpolateSmooth;
    if (
      !["vector", "quaternion"].includes(track.ValueTypeName) ||
      !(
        curved ||
        track.getInterpolation() === InterpolateDiscrete ||
        track.getInterpolation() === InterpolateLinear
      )
    )
      throw new Error("This track type needs an additional authoring adapter.");
    const parsed = PropertyBinding.parseTrackName(track.name);
    if (
      parsed.objectName ||
      parsed.propertyIndex !== undefined ||
      !["position", "quaternion", "scale"].includes(parsed.propertyName)
    )
      throw new Error("Unsupported animation target: " + track.name);
    const node = PropertyBinding.findNode(root, parsed.nodeName);
    const path = node instanceof Object3D ? paths.get(node) : undefined;
    if (!(node instanceof Object3D) || !path)
      throw new Error("Animation target is outside the imported scene.");
    const objectKey = "node" + path.map((v) => "-" + v).join("");
    if (!bindings.has(objectKey)) {
      bindings.set(objectKey, {
        objectKey,
        nodePath: path,
        label: node.name || objectKey,
        rest: {
          position: node.position.toArray(),
          rotation: node.quaternion.clone().normalize().toArray(),
          scale: node.scale.toArray(),
        },
      });
      tracks[objectKey] = { trackIdByPropPath: {}, trackData: {} };
    }
    const object = tracks[objectKey],
      rotation = parsed.propertyName === "quaternion";
    const property = rotation ? "rotation" : parsed.propertyName;
    const size = rotation ? 4 : 3;
    if (track.getValueSize() !== (gltfCubic ? size * 3 : size))
      throw new Error("Invalid transform track size.");
    const keyed =
      track.times[0] > 0
        ? [0, ...Array.from(track.times)]
        : Array.from(track.times);
    // glTF CUBICSPLINE keeps its keys and tangents as Timeline411 spline
    // segments, so its curve stays exact and editable. Other smooth curves
    // become editable linear keys: the original keys plus one per frame
    // between them. The GLB itself is never changed.
    const first = curved && !gltfCubic ? resampleTimes(keyed) : keyed;
    const stride = size * 3;
    const cubicPart = (index: number, part: number, axis: number) => {
      const at = index * stride + part * size;
      if (!rotation) return track.values[at + axis]!;
      const [x, y, z, w] = Array.from(track.values.slice(at, at + 4));
      if (part !== 1) return { x: x!, y: y!, z: z!, w: w! };
      const q = new Quaternion(x, y, z, w).normalize();
      return { x: q.x, y: q.y, z: q.z, w: q.w };
    };
    const interpolant = track.createInterpolant();
    for (const axis of rotation ? [""] : ["x", "y", "z"]) {
      const propPath = axis ? [property, axis] : [property];
      const tid = objectKey + "-" + propPath.join("-");
      const encoded = JSON.stringify(propPath);
      if (object.trackIdByPropPath[encoded])
        throw new Error("Duplicate animation writer.");
      object.trackIdByPropPath[encoded] = tid;
      if (gltfCubic) {
        const axisIndex = ["x", "y", "z"].indexOf(axis);
        const keyframes: TheatreKeyframe[] = Array.from(track.times).map(
          (time, index) => ({
            ...key(time, cubicPart(index, 1, axisIndex)),
            type: "spline" as const,
            inTangent: cubicPart(index, 0, axisIndex),
            outTangent: cubicPart(index, 2, axisIndex),
          }),
        );
        // Before its first key a glTF channel holds the first value.
        if (track.times[0]! > 0)
          keyframes.unshift(key(0, cubicPart(0, 1, axisIndex), true));
        object.trackData[tid] = { type: "BasicKeyframedTrack", keyframes };
        continue;
      }
      object.trackData[tid] = {
        type: "BasicKeyframedTrack",
        keyframes: first.map((time) => {
          const data = interpolant.evaluate(time);
          const q = rotation
            ? new Quaternion(data[0], data[1], data[2], data[3]).normalize()
            : null;
          return key(
            time,
            q
              ? { x: q.x, y: q.y, z: q.z, w: q.w }
              : data[["x", "y", "z"].indexOf(axis)],
            track.getInterpolation() === InterpolateDiscrete,
          );
        }),
      };
    }
  }
  // Channels absent from the GLB remain available through the property catalog.
  const document: TimelineDocument = {
    definitionVersion: "0.4.0",
    revisionHistory: [],
    sheetsById: {
      clip: {
        staticOverrides: {
          byObject: Object.fromEntries(
            [...bindings.keys()].map((key) => [key, {}]),
          ),
        },
        sequence: {
          type: "PositionalSequence",
          length: source.duration,
          subUnitsPerUnit: 30,
          tracksByObject: tracks,
        },
      },
    },
  };
  parseTheatreProjectState(document);
  return importedClipSchema.parse({
    version: 1,
    id: "glb-clip-" + index,
    name: source.name || "Animation " + (index + 1),
    sourceIndex: index,
    resourceId,
    sheetId: "clip",
    bindings: [...bindings.values()],
    timeline: document,
  });
}

const RESAMPLE_FPS = 30;
function resampleTimes(keyed: number[]): number[] {
  const times = new Set(keyed);
  const end = keyed[keyed.length - 1]!;
  for (let frame = 0; frame / RESAMPLE_FPS < end; frame++)
    if (frame / RESAMPLE_FPS >= keyed[0]!) times.add(frame / RESAMPLE_FPS);
  const sorted = [...times].sort((a, b) => a - b);
  // Drop grid points that fall on top of an original key.
  return sorted.filter(
    (time, i) =>
      i === 0 || time - sorted[i - 1]! > 1e-6 || keyed.includes(time),
  );
}
function registerImported(
  timeline: Timeline411,
  clip: ImportedClip,
  resolve?: (path: number[]) => Transform | undefined,
) {
  for (const binding of clip.bindings) {
    if (!hasTimelineObject(timeline, clip.sheetId, binding.objectKey)) continue;
    registerTransformObject(
      timeline,
      clip.sheetId,
      binding.objectKey,
      binding.rest,
      () => resolve?.(binding.nodePath) ?? binding.rest,
    );
  }
}
export function createClipTimeline(
  clip: ImportedClip,
  resolve?: (path: number[]) => Transform | undefined,
) {
  const timeline = new Timeline411(clip.timeline, { id: clip.id });
  try {
    registerImported(timeline, clip, resolve);
    return timeline;
  } catch (error) {
    timeline.dispose();
    throw error;
  }
}
function withComponent(clip: ImportedClip, component: ImportedComponent) {
  const old = clip.bindings.find(
    (b) => importedNodeId(b.nodePath) === component.id,
  );
  if (old) return { clip, key: old.objectKey };
  let key = component.id;
  while (clip.bindings.some((b) => b.objectKey === key)) key += "-target";
  return {
    clip: {
      ...clip,
      bindings: [
        ...clip.bindings,
        {
          objectKey: key,
          nodePath: component.nodePath,
          label: component.name,
          rest: component.transform,
        },
      ],
    },
    key,
  };
}
export function addImportedComponent(
  timeline: Timeline411,
  clip: ImportedClip,
  component: ImportedComponent,
  resolve?: (path: number[]) => Transform | undefined,
) {
  const next = withComponent(clip, component);
  if (!hasTimelineObject(timeline, clip.sheetId, next.key))
    timeline.store.transaction("Add component to animation", (tx) =>
      tx.ensureObject({ sheetId: clip.sheetId, objectKey: next.key }),
    );
  registerImported(timeline, next.clip, resolve);
  return next.clip;
}
export function keyImportedComponent(
  timeline: Timeline411,
  clip: ImportedClip,
  component: ImportedComponent,
  channel: keyof Transform,
  input: Transform,
  resolve?: (path: number[]) => Transform | undefined,
) {
  return keyImportedComponents(
    timeline,
    clip,
    [{ component, channels: [channel], transform: input }],
    resolve,
    "Key component " + channel,
  );
}
/** Channels of a component that already have tracks in the clip. */
export function importedTrackedChannels(
  timeline: Timeline411,
  clip: ImportedClip,
  component: ImportedComponent,
): (keyof Transform)[] {
  const binding = clip.bindings.find(
    (b) => importedNodeId(b.nodePath) === component.id,
  );
  if (!binding || !hasTimelineObject(timeline, clip.sheetId, binding.objectKey))
    return [];
  return (["position", "rotation", "scale"] as const).filter((channel) =>
    hasTransformChannel(timeline, clip.sheetId, binding.objectKey, channel),
  );
}
/**
 * Keys several components at the playhead as one undoable step: each entry's
 * channels take the values of its transform.
 */
export function keyImportedComponents(
  timeline: Timeline411,
  clip: ImportedClip,
  entries: readonly {
    component: ImportedComponent;
    channels: readonly (keyof Transform)[];
    transform: Transform;
  }[],
  resolve?: (path: number[]) => Transform | undefined,
  label = "Key pose",
) {
  let next = clip;
  const keyed = entries.map((entry) => {
    const bound = withComponent(next, entry.component);
    next = bound.clip;
    return {
      ...entry,
      key: bound.key,
      // Poses may carry extra fields (a node path): keep the transform.
      transform: transformSchema.parse({
        position: entry.transform.position,
        rotation: entry.transform.rotation,
        scale: entry.transform.scale,
      }),
    };
  });
  const time = timeline.getPlayer(clip.sheetId).position;
  const vector = (v: number[]) => ({ x: v[0], y: v[1], z: v[2] });
  timeline.store.transaction(label, (tx) => {
    for (const { component, channels, transform, key } of keyed) {
      tx.ensureObject({ sheetId: clip.sheetId, objectKey: key });
      for (const channel of channels) {
        const value =
          channel === "rotation"
            ? { ...vector(transform.rotation), w: transform.rotation[3] }
            : vector(transform[channel]);
        const rest =
          channel === "rotation"
            ? {
                ...vector(component.transform.rotation),
                w: component.transform.rotation[3],
              }
            : vector(component.transform[channel]);
        for (const path of channel === "rotation"
          ? [[channel]]
          : ["x", "y", "z"].map((axis) => [channel, axis])) {
          const address = { sheetId: clip.sheetId, objectKey: key, path };
          const before =
            timeline.document.sheetsById[clip.sheetId].sequence?.tracksByObject[
              key
            ];
          const previousId = before?.trackIdByPropPath[JSON.stringify(path)];
          const trackId = tx.sequenceProperty(address);
          const currentValue =
            channel === "rotation"
              ? value
              : (value as Record<string, number>)[path[1]!];
          const restValue =
            channel === "rotation"
              ? rest
              : (rest as Record<string, number>)[path[1]!];
          if (!previousId && time > 0)
            tx.addKeyframe(
              { ...address, trackId },
              {
                position: 0,
                value: restValue,
                initial: true,
                connectedRight: true,
                type: "bezier",
                handles: [0, 0, 1, 1],
              },
            );
          const existing = previousId
            ? before!.trackData[previousId].keyframes.find(
                (k) => Math.abs(k.position - time) < 1e-6,
              )
            : undefined;
          if (existing)
            tx.updateKeyframe(
              { ...address, trackId, keyframeId: existing.id },
              { value: currentValue },
            );
          else
            tx.addKeyframe(
              { ...address, trackId },
              {
                position: time,
                value: currentValue,
                ...(time === 0 ? { initial: true } : {}),
                connectedRight: true,
                type: "bezier",
                handles: [0, 0, 1, 1],
              },
            );
        }
      }
    }
  });
  registerImported(timeline, next, resolve);
  return next;
}
export function clipSnapshot(
  clip: ImportedClip,
  timeline: Timeline411,
): ImportedClip {
  validateClipTimeline(clip, timeline.document);
  return importedClipSchema.parse({
    ...clip,
    bindings: clip.bindings.filter((b) =>
      hasTimelineObject(timeline, clip.sheetId, b.objectKey),
    ),
    timeline: timeline.serialize() as unknown as JsonValue,
  });
}
export function validateClipTimeline(
  clip: ImportedClip,
  document: TimelineDocument,
) {
  parseTheatreProjectState(document);
  const bindings = new Set(clip.bindings.map((b) => b.objectKey));
  const sheet = document.sheetsById[clip.sheetId];
  if (!sheet) throw new Error("Missing animation sheet.");
  for (const [objectKey, object] of Object.entries(
    sheet.sequence?.tracksByObject ?? {},
  )) {
    // Timeline events (cues that rules react to) are kept with the clip.
    if (objectKey === timelineEventsObjectKey) {
      for (const trackId of Object.values(object.trackIdByPropPath))
        for (const key of object.trackData[trackId].keyframes)
          if (typeof key.value !== "string")
            throw new Error("Invalid timeline event.");
      continue;
    }
    if (!bindings.has(objectKey))
      throw new Error("This timeline only supports bound transform tracks.");
    for (const [encoded, trackId] of Object.entries(object.trackIdByPropPath)) {
      const path = JSON.parse(encoded) as string[];
      const rotation = path.length === 1 && path[0] === "rotation";
      if (
        !rotation &&
        !(
          path.length === 2 &&
          ["position", "scale"].includes(path[0]) &&
          ["x", "y", "z"].includes(path[1])
        )
      )
        throw new Error("Unsupported transform channel.");
      for (const key of object.trackData[trackId].keyframes) {
        if (
          rotation
            ? !timelineTypes.quaternion().sanitize(key.value)
            : typeof key.value !== "number" || !Number.isFinite(key.value)
        )
          throw new Error("Invalid transform keyframe.");
      }
    }
  }
}
export function sampleClip(
  timeline: Timeline411,
  clip: ImportedClip,
  time = timeline.getPlayer(clip.sheetId).position,
  resolve?: (path: number[]) => Transform | undefined,
): ImportedNodePose[] {
  const values = timeline.evaluate(clip.sheetId, time).objects;
  return clip.bindings
    .filter((b) => hasTimelineObject(timeline, clip.sheetId, b.objectKey))
    .map((binding) => {
      const rest = resolve?.(binding.nodePath) ?? binding.rest;
      const value = values[binding.objectKey],
        read = (key: string, fallback: number[]) => {
          if (
            !hasTransformChannel(
              timeline,
              clip.sheetId,
              binding.objectKey,
              key as keyof Transform,
            )
          )
            return fallback as [number, number, number];
          const v = value?.[key] as SerializableMap | undefined;
          return ["x", "y", "z"].map((axis, i) =>
            typeof v?.[axis] === "number" ? (v[axis] as number) : fallback[i],
          ) as [number, number, number];
        };
      const rotation = (hasTransformChannel(
        timeline,
        clip.sheetId,
        binding.objectKey,
        "rotation",
      )
        ? timelineTypes.quaternion().sanitize(value?.rotation)
        : undefined) ?? {
        x: rest.rotation[0],
        y: rest.rotation[1],
        z: rest.rotation[2],
        w: rest.rotation[3],
      };
      return {
        nodePath: binding.nodePath,
        position: read("position", rest.position),
        rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
        scale: read("scale", rest.scale),
      };
    });
}
