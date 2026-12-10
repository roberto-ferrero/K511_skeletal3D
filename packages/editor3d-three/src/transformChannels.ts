import {
  ANIMATION_CHANNEL,
  NO_CLIP,
  NO_PATH,
  PATH_CHANNEL,
  PATH_FORWARD_AXES,
  PATH_FORWARD_CHANNEL,
  PATH_PROGRESS_CHANNEL,
  type Transform,
} from "@k511/core";
import {
  Timeline411,
  timelineTypes,
  registerTimelineObjectPropertyCatalog,
} from "@tmog/timeline411/core";

export function hasTransformChannel(
  timeline: Timeline411,
  sheetId: string,
  objectKey: string,
  channel: keyof Transform,
) {
  const sheet = timeline.document.sheetsById[sheetId];
  return (
    Object.hasOwn(sheet?.staticOverrides.byObject[objectKey] ?? {}, channel) ||
    Object.keys(
      sheet?.sequence?.tracksByObject[objectKey]?.trackIdByPropPath ?? {},
    ).some((path) => JSON.parse(path)[0] === channel)
  );
}
export function registerTransformObject(
  timeline: Timeline411,
  sheetId: string,
  key: string,
  rest: Transform,
  resolve?: () => Transform,
  channels: readonly (keyof Transform)[] = ["position", "rotation", "scale"],
  /** Clips of the placed asset; when present an "animation" channel is offered. */
  clips: readonly { id: string; name: string }[] = [],
  /** Paths placed next to the object; when present it can follow one. */
  paths: readonly { id: string; name: string }[] = [],
) {
  const vector = (v: number[]) => ({ x: v[0], y: v[1], z: v[2] });
  const values = (t: Transform) => ({
    position: vector(t.position),
    rotation: { ...vector(t.rotation), w: t.rotation[3] },
    scale: vector(t.scale),
  });
  const initial = values(rest);
  const choices: Record<string, string> = { [NO_CLIP]: "—" };
  for (const clip of clips) choices[clip.id] = clip.name;
  const pathChoices: Record<string, string> = { [NO_PATH]: "—" };
  for (const path of paths) pathChoices[path.id] = path.name;
  const axes = Object.fromEntries(PATH_FORWARD_AXES.map((a) => [a, a]));
  const object = timeline.composition(sheetId).object(key, {
    // One track per property: x, y, z share one set of keyframes.
    position: timelineTypes.vector3(initial.position),
    rotation: timelineTypes.quaternion(initial.rotation),
    scale: timelineTypes.vector3(initial.scale),
    ...(clips.length
      ? { [ANIMATION_CHANNEL]: timelineTypes.stringLiteral(NO_CLIP, choices) }
      : {}),
    ...(paths.length
      ? {
          [PATH_CHANNEL]: timelineTypes.stringLiteral(NO_PATH, pathChoices),
          [PATH_PROGRESS_CHANNEL]: timelineTypes.number(0, {
            range: [0, 1],
            nudgeMultiplier: 0.01,
          }),
          [PATH_FORWARD_CHANNEL]: timelineTypes.stringLiteral("+Z", axes),
        }
      : {}),
  });
  registerTimelineObjectPropertyCatalog(object, {
    objectType: "Object3D",
    initialKeyframe: true,
    properties: [
      ...channels.map((channel) => ({
        path: [channel],
        label: channel,
        category: "Transform",
        read: () => values(resolve?.() ?? rest)[channel] as unknown,
      })),
      ...(clips.length
        ? [
            {
              path: [ANIMATION_CHANNEL],
              label: ANIMATION_CHANNEL,
              category: "Animation",
              read: () => NO_CLIP as unknown,
            },
          ]
        : []),
      ...(paths.length
        ? [
            [PATH_CHANNEL, NO_PATH, "path"],
            [PATH_PROGRESS_CHANNEL, 0, "progress"],
            [PATH_FORWARD_CHANNEL, "+Z", "forward"],
          ].map(([path, value, label]) => ({
            path: [path as string],
            label: label as string,
            category: "Path",
            read: () => value as unknown,
          }))
        : []),
    ],
  });
  return object;
}
