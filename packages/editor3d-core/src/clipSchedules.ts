import type {
  AnimationClip,
  AssetDefinition,
  ClipSchedule,
  ImportedClip,
} from "./model";

export type ClipOption = { id: string; name: string; duration: number };

export function clipDuration(clip: AnimationClip | ImportedClip): number {
  const sheet = clip.timeline.sheetsById[clip.sheetId] as
    | { sequence?: { length?: unknown } }
    | undefined;
  const length = sheet?.sequence?.length;
  return typeof length === "number" && Number.isFinite(length) && length > 0
    ? length
    : 0;
}

/**
 * The clips a parent can schedule on an occurrence of this asset. It needs no
 * decoded GLB: source clips come from the import metadata, overlaid by edits.
 */
export function assetClipOptions(asset: AssetDefinition): ClipOption[] {
  if (asset.kind !== "assembly") return [];
  if (!asset.importedModel)
    return (asset.clips ?? []).map((clip) => ({
      id: clip.id,
      name: clip.name,
      duration: clipDuration(clip),
    }));
  const edited = new Map(
    (asset.importedClips ?? []).map((clip) => [clip.id, clip]),
  );
  const hidden = new Set(asset.hiddenImportedClips ?? []);
  const options: ClipOption[] = [];
  asset.importedModel.info.clips.forEach((source, index) => {
    if (hidden.has(index)) return;
    const id = "glb-clip-" + index,
      clip = edited.get(id);
    edited.delete(id);
    options.push(
      clip
        ? { id, name: clip.name, duration: clipDuration(clip) }
        : {
            id,
            name: source.name || "Animation " + (index + 1),
            duration: source.duration,
          },
    );
  });
  for (const clip of edited.values()) {
    const match = /^glb-clip-(\d+)$/.exec(clip.id);
    if (match && hidden.has(Number(match[1]))) continue;
    options.push({
      id: clip.id,
      name: clip.name,
      duration: clipDuration(clip),
    });
  }
  return options;
}

/**
 * Child time for a parent time. Before the start the child keeps its authored
 * pose (null). After the end it holds its last frame, or wraps when looping.
 */
export function scheduleLocalTime(
  schedule: Pick<ClipSchedule, "start" | "speed" | "loop">,
  parentTime: number,
  childDuration: number,
): number | null {
  if (!Number.isFinite(parentTime) || parentTime < schedule.start) return null;
  const local = (parentTime - schedule.start) * schedule.speed;
  if (!(childDuration > 0)) return 0;
  if (!schedule.loop) return Math.min(local, childDuration);
  const wrapped = local % childDuration;
  // A whole number of iterations shows the end frame, except at the start.
  return wrapped === 0 && local > 0 ? childDuration : wrapped;
}
