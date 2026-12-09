import {
  evaluateTrack,
  type SerializableMap,
  type TheatreKeyframe,
  type TimelineDocument,
} from "@tmog/timeline411/core";

const AXES = ["x", "y", "z"] as const;
const SAME_TIME = 1e-6;

/**
 * Timelines saved before position and scale became one vector track kept
 * one track per axis (["position", "x"], …). This merges each such group
 * into a single ["position"] track whose keys hold {x, y, z}: a key exists
 * wherever any axis had one, and the other axes take their value there.
 * Documents already in the new form are returned unchanged.
 */
export function mergeAxisTracks(document: TimelineDocument): TimelineDocument {
  const hasAxisTracks = Object.values(document.sheetsById).some((sheet) =>
    Object.values(sheet.sequence?.tracksByObject ?? {}).some((object) =>
      Object.keys(object.trackIdByPropPath).some((encoded) => {
        const path = JSON.parse(encoded) as string[];
        return path.length === 2 && (AXES as readonly string[]).includes(path[1]!);
      }),
    ),
  );
  if (!hasAxisTracks) return document;
  const next = structuredClone(document);
  for (const sheet of Object.values(next.sheetsById))
    for (const [objectKey, object] of Object.entries(
      sheet.sequence?.tracksByObject ?? {},
    )) {
      const groups = new Map<string, Partial<Record<string, string>>>();
      for (const [encoded, trackId] of Object.entries(
        object.trackIdByPropPath,
      )) {
        const path = JSON.parse(encoded) as string[];
        if (path.length !== 2 || !(AXES as readonly string[]).includes(path[1]!))
          continue;
        const group = groups.get(path[0]!) ?? {};
        group[path[1]!] = trackId;
        groups.set(path[0]!, group);
        delete object.trackIdByPropPath[encoded];
      }
      for (const [property, ids] of groups) {
        const fixed = sheet.staticOverrides.byObject[objectKey]?.[property] as
          | SerializableMap
          | undefined;
        const fallback = (axis: string) =>
          typeof fixed?.[axis] === "number"
            ? (fixed[axis] as number)
            : property === "scale"
              ? 1
              : 0;
        const tracks = AXES.map((axis) => {
          const id = ids[axis];
          return id ? object.trackData[id] : undefined;
        });
        const times: number[] = [];
        for (const track of tracks)
          for (const key of track?.keyframes ?? [])
            if (!times.some((t) => Math.abs(t - key.position) < SAME_TIME))
              times.push(key.position);
        times.sort((a, b) => a - b);
        const usedIds = new Set<string>();
        const keyframes = times.map((time) => {
          const at = tracks.map((track) =>
            track?.keyframes.find(
              (k) => Math.abs(k.position - time) < SAME_TIME,
            ),
          );
          const model = at.find(Boolean)!;
          const value: Record<string, number> = {};
          AXES.forEach((axis, i) => {
            const own = at[i]?.value;
            const sampled = tracks[i]
              ? evaluateTrack(tracks[i]!, time)
              : undefined;
            value[axis] =
              typeof own === "number"
                ? own
                : typeof sampled === "number"
                  ? sampled
                  : fallback(axis);
          });
          const tangent = (side: "inTangent" | "outTangent") =>
            at.every((k) => typeof k?.[side] === "number")
              ? Object.fromEntries(
                  AXES.map((axis, i) => [axis, at[i]![side] as number]),
                )
              : undefined;
          let id = model.id;
          while (usedIds.has(id)) id += "-v";
          usedIds.add(id);
          const key: TheatreKeyframe = {
            id,
            position: model.position,
            value,
            handles: [...model.handles] as TheatreKeyframe["handles"],
            connectedRight: model.connectedRight,
            ...(model.initial ? { initial: true } : {}),
            ...(model.type ? { type: model.type } : {}),
          };
          const incoming = tangent("inTangent"),
            outgoing = tangent("outTangent");
          if (incoming) key.inTangent = incoming;
          if (outgoing) key.outTangent = outgoing;
          return key;
        });
        const trackId = AXES.map((axis) => ids[axis]).find(Boolean)!;
        for (const axis of AXES)
          if (ids[axis] && ids[axis] !== trackId)
            delete object.trackData[ids[axis]!];
        object.trackData[trackId] = {
          type: "BasicKeyframedTrack",
          keyframes,
        };
        object.trackIdByPropPath[JSON.stringify([property])] = trackId;
      }
    }
  return next;
}
